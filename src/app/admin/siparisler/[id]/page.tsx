import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Layers } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/utils";
import { sourceLabel } from "@/lib/attribution";
import { OrderStatusUpdater } from "@/components/admin/order-status-updater";

export const dynamic = "force-dynamic";

interface OrderItem {
  productId?: string;
  variantId?: string;
  name: string;
  price: number;
  quantity: number;
  variant?: string;
}

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { orderNumber: id },
  });

  if (!order) notFound();

  let items: OrderItem[] = [];
  try {
    items = JSON.parse(order.items) as OrderItem[];
  } catch {
    items = [];
  }

  // Teslim edilen siparişte müşteriden WhatsApp ile yorum isteme bağlantısı
  const productIds = [...new Set(items.map((i) => i.productId).filter((x): x is string => Boolean(x)))];
  const reviewProducts = productIds.length
    ? await prisma.product.findMany({
        where: { id: { in: productIds }, isActive: true },
        select: { name: true, slug: true },
      })
    : [];
  const waDigits = (order.phone ?? "").replace(/\D/g, "").replace(/^0/, "");
  const waNumber = waDigits.length === 10 ? `90${waDigits}` : waDigits;
  const reviewWhatsappUrl =
    order.status === "DELIVERED" && waNumber && reviewProducts.length
      ? `https://wa.me/${waNumber}?text=${encodeURIComponent(
          [
            `Merhaba, ${order.orderNumber} numaralı Çiçek Yapay siparişiniz teslim edildi. Ürünü nasıl buldunuz?`,
            "Birkaç cümlelik yorumunuz ve bir fotoğrafınız diğer müşterilerimize çok yardımcı olur:",
            ...reviewProducts.map((p) => `• ${p.name}: https://cicekyapay.com/urun/${p.slug}#yorum-yaz`),
            "Teşekkür ederiz!",
          ].join("\n")
        )}`
      : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link href="/admin/siparisler" className="mb-4 flex items-center gap-1 text-sm text-muted hover:text-primary">
          <ArrowLeft className="h-4 w-4" /> Siparişlere Dön
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-2xl font-semibold">Sipariş #{order.orderNumber}</h1>
            <p className="text-sm text-muted">
              {new Date(order.createdAt).toLocaleString("tr-TR")}
            </p>
          </div>
          <OrderStatusUpdater
            orderNumber={order.orderNumber}
            currentStatus={order.status}
            currentCargoProvider={order.cargoProvider}
            currentCargoCode={order.cargoCode}
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Ürünler & Seçilen Varyasyonlar */}
        <div className="lg:col-span-2 rounded-2xl border border-primary/10 bg-white p-6 shadow-2xs">
          <h2 className="font-serif text-lg font-semibold mb-4">Sipariş Edilen Ürünler ve Varyasyonlar</h2>
          <div className="space-y-3.5">
            {items.map((item, i) => (
              <div
                key={`${item.name}-${i}`}
                className="flex items-start justify-between gap-4 rounded-xl border border-primary/8 bg-cream-dark/30 p-3.5"
              >
                <div className="space-y-1">
                  <p className="font-medium text-ink">{item.name}</p>
                  {item.variant ? (
                    <div className="inline-flex items-center gap-1.5 rounded-lg bg-accent/15 px-2.5 py-1 text-xs font-bold text-accent">
                      <Layers className="h-3.5 w-3.5" />
                      <span>Seçilen Varyasyon: {item.variant}</span>
                    </div>
                  ) : (
                    <p className="text-xs text-muted">Standart (Varyasyonsuz)</p>
                  )}
                  <p className="text-xs text-muted font-price">
                    {item.quantity} adet × {formatPrice(item.price)}
                  </p>
                </div>
                <span className="font-price text-base font-extrabold text-ink shrink-0">
                  {formatPrice(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 space-y-2 text-sm border-t border-primary/10 pt-4">
            <div className="flex justify-between">
              <span className="text-muted">Ara toplam</span>
              <span className="font-price font-semibold">{formatPrice(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-accent">
                <span>İndirim</span>
                <span className="font-price font-semibold">-{formatPrice(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted">Kargo</span>
              <span className="font-price font-semibold">
                {order.shipping === 0 ? "Ücretsiz" : formatPrice(order.shipping)}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold border-t border-primary/10 pt-2">
              <span>Toplam</span>
              <span className="font-price text-xl font-extrabold text-ink">{formatPrice(order.total)}</span>
            </div>
          </div>
        </div>

        {/* Müşteri & Teslimat */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-primary/10 bg-white p-6 shadow-2xs">
            <h2 className="font-serif text-lg font-semibold mb-4">Müşteri Bilgileri</h2>
            <div className="space-y-2 text-sm">
              <div><span className="text-muted">Ad Soyad:</span> {order.customerName ?? "-"}</div>
              <div><span className="text-muted">E-posta:</span> {order.email ?? "-"}</div>
              <div><span className="text-muted">Telefon:</span> {order.phone ?? "-"}</div>
            </div>
            {reviewWhatsappUrl && (
              <a
                href={reviewWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center rounded-xl bg-[#25D366] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                WhatsApp ile yorum iste
              </a>
            )}
          </div>

          <div className="rounded-2xl border border-primary/10 bg-white p-6 shadow-2xs">
            <h2 className="font-serif text-lg font-semibold mb-2">Reklam Kaynağı</h2>
            {order.utmSource ? (
              <div className="space-y-1 text-sm">
                <div>
                  <span className="text-muted">Kaynak:</span> {sourceLabel(order.utmSource, order.utmMedium)}
                </div>
                {order.utmCampaign && (
                  <div>
                    <span className="text-muted">Kampanya:</span> {order.utmCampaign}
                  </div>
                )}
                {order.utmContent && (
                  <div>
                    <span className="text-muted">Reklam:</span> {order.utmContent}
                  </div>
                )}
                {order.utmTerm && (
                  <div>
                    <span className="text-muted">Anahtar kelime:</span> {order.utmTerm}
                  </div>
                )}
                {order.landingPage && (
                  <div className="break-all">
                    <span className="text-muted">İlk açılan sayfa:</span> {order.landingPage}
                  </div>
                )}
                {order.adClickAt && (
                  <div>
                    <span className="text-muted">Reklama tıklama:</span>{" "}
                    {new Date(order.adClickAt).toLocaleString("tr-TR")}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-muted">
                Müşteri son 30 günde bir reklam bağlantısıyla gelmemiş (direkt, Google aramasından ya da
                bu kayıt tutulmaya başlamadan önce verilmiş sipariş).
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-primary/10 bg-white p-6 shadow-2xs">
            <h2 className="font-serif text-lg font-semibold mb-2">Sözleşme Onay Kaydı</h2>
            {order.contractAcceptedAt ? (
              <div className="space-y-1 text-sm">
                <div>
                  <span className="text-muted">Onay zamanı:</span>{" "}
                  {new Date(order.contractAcceptedAt).toLocaleString("tr-TR")}
                </div>
                <div><span className="text-muted">IP:</span> {order.contractIp ?? "-"}</div>
                {order.preInfo && (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs font-semibold text-accent">
                      Ön Bilgilendirme Formu nüshası
                    </summary>
                    <pre className="mt-2 max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl bg-cream-dark/30 p-3 font-sans text-[11px] leading-relaxed">
                      {order.preInfo}
                    </pre>
                  </details>
                )}
              </div>
            ) : (
              <p className="text-xs text-muted">Bu sipariş, onay kaydı tutulmaya başlanmadan önce verilmiş.</p>
            )}
          </div>

          <div className="rounded-2xl border border-primary/10 bg-white p-6 shadow-2xs">
            <h2 className="font-serif text-lg font-semibold mb-4">Teslimat ve Fatura</h2>
            <div className="space-y-2 text-sm">
              <div className="font-medium">{order.address}</div>
              <div>{order.city} {order.postalCode}</div>
              <div className="mt-2 pt-2 border-t border-primary/10 space-y-1">
                <div><span className="text-muted">Kargo:</span> {order.cargoProvider ?? "Standart"}</div>
                <div><span className="text-muted">Ödeme Yöntemi:</span> {order.paymentMethod === "card" ? "Kredi Kartı (iyzico 3D Secure)" : "Kapıda Ödeme"}</div>
                {order.paymentRef && <div><span className="text-muted">iyzico Ödeme No:</span> {order.paymentRef}</div>}
                {order.cargoCode && <div><span className="text-muted">Kargo Takip No:</span> {order.cargoCode}</div>}
              </div>
              {order.notes && (
                <div className="mt-2 pt-2 border-t border-primary/10 text-xs leading-relaxed">
                  <span className="font-semibold text-ink block mb-0.5">Fatura / Sipariş Notu:</span>
                  <span className="text-ink/80">{order.notes}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
