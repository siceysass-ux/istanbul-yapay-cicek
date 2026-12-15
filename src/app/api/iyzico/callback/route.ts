import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { completeIyzico3DSPayment, verifyIyzicoCallbackSignature } from "@/lib/iyzico";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { sendOrderSms } from "@/lib/sms";

export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cicekyapay.com";

/**
 * İmza uyuşmazlığında ödemeyi reddet. Varsayılan kapalı: uyuşmazlık yalnızca loglanır ve
 * siparişe not düşülür. İlk gerçek siparişlerde "[iyzico] imza doğrulandı" logu görülünce
 * sunucuya IYZICO_ENFORCE_SIGNATURE=1 eklenerek zorunlu hale getirilir.
 */
const ENFORCE_SIGNATURE = process.env.IYZICO_ENFORCE_SIGNATURE === "1";

function htmlRedirect(targetUrl: string) {
  const safeUrl = targetUrl.replace(/"/g, "&quot;");
  const html = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <meta http-equiv="refresh" content="0;url=${safeUrl}" />
  <title>Yönlendiriliyor...</title>
</head>
<body style="font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#fff;color:#1e2426;">
  <p>Ödeme sonucu işleniyor, lütfen bekleyin...</p>
  <script>window.top.location.href = ${JSON.stringify(targetUrl)};</script>
</body>
</html>`;
  return new NextResponse(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

/**
 * iyzico 3D Secure Callback Endpoint (/api/iyzico/callback)
 * Banka 3D doğrulaması tamamlandığında iyzico bu adrese application/x-www-form-urlencoded POST gönderir.
 */
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const status = String(formData.get("status") ?? "");
    const paymentId = String(formData.get("paymentId") ?? "");
    const conversationId = String(formData.get("conversationId") ?? "");
    const conversationData = String(formData.get("conversationData") ?? "");
    const mdStatus = String(formData.get("mdStatus") ?? "");
    const signature = formData.get("signature");

    // Callback formunun iyzico'dan geldiğini imzayla doğrula
    const callbackSigValid = verifyIyzicoCallbackSignature({
      conversationData,
      conversationId,
      mdStatus,
      paymentId,
      status,
      signature: typeof signature === "string" ? signature : null,
    });
    if (callbackSigValid === false) {
      console.error("[iyzico] Callback imzası uyuşmuyor", { conversationId, paymentId });
      if (ENFORCE_SIGNATURE) {
        const msg = encodeURIComponent("Ödeme doğrulanamadı. Lütfen tekrar deneyin.");
        return htmlRedirect(`${SITE_URL}/odeme?error=${msg}`);
      }
    }

    const orderNumber = conversationId.split("-")[0] || conversationId;

    if (status !== "success" || mdStatus !== "1" || !paymentId) {
      const msg = encodeURIComponent(
        "3D Secure banka doğrulaması tamamlanamadı veya iptal edildi. Lütfen tekrar deneyin."
      );
      return htmlRedirect(`${SITE_URL}/odeme?error=${msg}`);
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber },
    });

    if (!order) {
      const msg = encodeURIComponent("Sipariş kaydı bulunamadı.");
      return htmlRedirect(`${SITE_URL}/odeme?error=${msg}`);
    }

    if (order.status !== "PENDING") {
      // Yalnızca ödeme bekleyen sipariş "ödendi" yapılabilir. İptal/iade edilmiş ya da
      // zaten işlenmiş bir sipariş yeni bir banka dönüşüyle tekrar ödendi sayılmaz.
      if (order.status !== "CANCELLED" && order.status !== "REFUNDED") {
        return htmlRedirect(`${SITE_URL}/siparis/${order.orderNumber}`);
      }
      console.error("[iyzico] Kapanmış siparişe ödeme dönüşü", { orderNumber, status: order.status, paymentId });
      const msg = encodeURIComponent(
        "Bu sipariş iptal edilmiş. Lütfen 0(507) 884 66 03 numaralı WhatsApp hattımızdan bize ulaşın."
      );
      return htmlRedirect(`${SITE_URL}/odeme?error=${msg}`);
    }

    // Adım 5: iyzico /payment/3dsecure/auth çağrısı ile tahsilatı resmileştir
    const authResult = await completeIyzico3DSPayment({
      paymentId,
      conversationId,
      conversationData: conversationData || undefined,
    });

    if (authResult.status !== "success") {
      const msg = encodeURIComponent(
        authResult.errorMessage ?? "Ödeme banka tarafından onaylanmadı."
      );
      return htmlRedirect(`${SITE_URL}/odeme?error=${msg}`);
    }

    // Gelen ödemenin bu siparişe ait olduğunu ve tutarın tuttuğunu doğrula.
    // (Başka bir siparişin ucuz ödemesiyle pahalı bir sipariş "ödendi" yapılamasın.)
    const paidAmount = Number(authResult.paidPrice);
    const basketMismatch = Boolean(authResult.basketId) && authResult.basketId !== order.orderNumber;
    const amountMismatch = !Number.isFinite(paidAmount) || paidAmount + 0.01 < order.total;
    const reusedPayment = await prisma.order.findFirst({
      where: { paymentRef: authResult.paymentId ?? paymentId, NOT: { id: order.id } },
      select: { id: true },
    });
    const sigNotes: string[] = [];
    if (callbackSigValid === false) sigNotes.push("callback imzası uyuşmadı");
    if (authResult.signatureValid === false) sigNotes.push("yanıt imzası uyuşmadı");
    if (authResult.signatureValid === true && callbackSigValid !== false) {
      console.log("[iyzico] imza doğrulandı", { orderNumber: order.orderNumber });
    }
    const signatureRejected = ENFORCE_SIGNATURE && authResult.signatureValid === false;
    if (basketMismatch || amountMismatch || reusedPayment || signatureRejected) {
      console.error("[iyzico] Ödeme-sipariş uyuşmazlığı", {
        orderNumber: order.orderNumber,
        basketId: authResult.basketId,
        paidAmount,
        orderTotal: order.total,
        reused: Boolean(reusedPayment),
        signature: sigNotes,
      });
      await prisma.order
        .update({
          where: { id: order.id },
          data: {
            notes: `${order.notes ? `${order.notes} — ` : ""}[ÖDEME UYUŞMAZLIĞI: iyzico ${authResult.paymentId ?? paymentId}, ödenen ${paidAmount}, kontrol edin]`,
          },
        })
        .catch(() => {});
      const msg = encodeURIComponent(
        "Ödemeniz siparişle eşleştirilemedi. Lütfen 0(507) 884 66 03 numaralı WhatsApp hattımızdan bize ulaşın."
      );
      return htmlRedirect(`${SITE_URL}/odeme?error=${msg}`);
    }

    let orderItems: Array<{
      productId: string;
      variantId?: string;
      name: string;
      price: number;
      quantity: number;
      variant?: string;
    }> = [];
    try {
      orderItems = JSON.parse(order.items);
    } catch {
      orderItems = [];
    }

    // Siparişi PAID olarak güncelle ve stokları düş
    const marked = await prisma.$transaction(async (tx) => {
      // Koşullu güncelleme: aynı anda gelen iki dönüşten yalnızca biri siparişi ödendi yapar
      // ve stok yalnızca bir kez düşer.
      const updated = await tx.order.updateMany({
        where: { id: order.id, status: "PENDING" },
        data: {
          status: "PAID",
          paymentRef: authResult.paymentId ?? paymentId,
          // Tutar yukarıda doğrulandı (ödenen ≥ sipariş); taksit farkı varsa tahsil edilen tutar yazılır
          total: paidAmount,
          ...(sigNotes.length
            ? { notes: `${order.notes ? `${order.notes} — ` : ""}[İMZA KONTROLÜ: ${sigNotes.join(", ")}]` }
            : {}),
        },
      });
      if (updated.count !== 1) return false;

      for (const item of orderItems) {
        if (item.variantId) {
          await tx.variant.update({
            where: { id: item.variantId },
            data: { stock: { decrement: item.quantity } },
          });
        }
        if (item.productId) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { decrement: item.quantity } },
          });
        }
      }

      // Kartla ödenen siparişte kupon kullanım sayacını artır (maxUses sınırı çalışsın)
      if (order.couponCode) {
        await tx.coupon.updateMany({
          where: { code: order.couponCode },
          data: { usedCount: { increment: 1 } },
        });
      }
      return true;
    });

    if (!marked) {
      // Başka bir istek siparişi bu arada işledi: bildirimleri tekrar gönderme.
      return htmlRedirect(`${SITE_URL}/siparis/${order.orderNumber}`);
    }

    // Bildirim e-postası ve SMS
    if (order.email) {
      sendOrderConfirmationEmail(
        order.email,
        order.orderNumber,
        authResult.paidPrice ? Number(authResult.paidPrice) : order.total,
        orderItems,
        order.preInfo
      ).catch((err) => console.error("E-posta gönderilemedi:", err));
    }
    if (order.phone) {
      sendOrderSms(
        order.phone,
        order.orderNumber,
        authResult.paidPrice ? Number(authResult.paidPrice) : order.total
      ).catch((err) => console.error("SMS gönderilemedi:", err));
    }

    return htmlRedirect(`${SITE_URL}/siparis/${order.orderNumber}`);
  } catch (err) {
    console.error("iyzico 3DS callback hatası:", err);
    const msg = encodeURIComponent("Ödeme doğrulaması sırasında bir hata oluştu.");
    return htmlRedirect(`${SITE_URL}/odeme?error=${msg}`);
  }
}
