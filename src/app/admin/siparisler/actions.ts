"use server";

import { requireAdmin } from "@/lib/auth";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { sendShippingEmail, sendReviewRequestEmail } from "@/lib/email";
import { sendShippingSms } from "@/lib/sms";
import { getCargoProviderName } from "@/lib/cargo";

export async function updateOrderStatusAction(
  orderNumber: string,
  status: string
): Promise<{ error?: string }> {
  await requireAdmin();
  try {
    const before = await prisma.order.findUnique({ where: { orderNumber }, select: { status: true } });
    const order = await prisma.order.update({
      where: { orderNumber },
      data: { status },
    });
    // Teslim edildi olarak işaretlendiğinde (ilk kez) müşteriden yorum iste
    if (status === "DELIVERED" && before?.status !== "DELIVERED" && order.email) {
      reviewLinksForOrder(order.items)
        .then((products) => sendReviewRequestEmail(order.email!, orderNumber, products))
        .catch((e) => console.error("Yorum isteği e-postası:", e));
    }
    revalidatePath(`/admin/siparisler/${orderNumber}`);
    revalidatePath("/admin/siparisler");
    revalidatePath("/admin");
    return {};
  } catch (err) {
    console.error(err);
    return { error: "Durum güncellenemedi." };
  }
}

export async function updateCargoTrackingAction(
  orderNumber: string,
  cargoProvider: string,
  cargoCode: string
): Promise<{ error?: string }> {
  await requireAdmin();
  try {
    const order = await prisma.order.update({
      where: { orderNumber },
      data: { cargoProvider, cargoCode, status: "SHIPPED" },
    });

    revalidatePath(`/admin/siparisler/${orderNumber}`);
    revalidatePath("/admin/siparisler");
    revalidatePath("/admin/kargo");

    // Kargo bildirimi (async, engellemez)
    const providerName = getCargoProviderName(cargoProvider);
    if (order.email) {
      sendShippingEmail(order.email, orderNumber, providerName, cargoCode).catch((e) =>
        console.error("Kargo e-posta:", e)
      );
    }
    if (order.phone) {
      sendShippingSms(order.phone, orderNumber, providerName, cargoCode).catch((e) =>
        console.error("Kargo SMS:", e)
      );
    }

    return {};
  } catch (err) {
    console.error(err);
    return { error: "Kargo bilgisi güncellenemedi." };
  }
}

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cicekyapay.com";

async function reviewLinksForOrder(itemsJson: string): Promise<{ name: string; url: string }[]> {
  let items: { productId?: string; name?: string }[] = [];
  try {
    items = JSON.parse(itemsJson);
  } catch {
    return [];
  }
  const ids = [...new Set(items.map((i) => i.productId).filter((id): id is string => Boolean(id)))];
  if (ids.length === 0) return [];
  const products = await prisma.product.findMany({
    where: { id: { in: ids }, isActive: true },
    select: { name: true, slug: true },
  });
  return products.map((p) => ({ name: p.name, url: `${SITE_URL}/urun/${p.slug}` }));
}
