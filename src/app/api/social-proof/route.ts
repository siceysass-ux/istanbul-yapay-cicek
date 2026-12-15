import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * "Son siparişler" bildirimi için YALNIZCA gerçek siparişler.
 *
 * - Sadece ödemesi alınmış / hazırlanan / kargolanan / teslim edilen siparişler (son 30 gün).
 * - Müşterinin adı, e-postası, telefonu gönderilmez (KVKK); yalnız il, ürün ve sipariş zamanı.
 * - Gerçek sipariş yoksa liste boş döner ve sitede bildirim hiç gösterilmez.
 */

const REAL_ORDER_STATUSES = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"];
const WINDOW_DAYS = 30;

type OrderItem = { productId?: string; quantity?: number };

/** "Zeytinburnu / İstanbul" → "İstanbul"; yalnız il adı gösterilir. */
function provinceOf(city: string | null): string | null {
  if (!city) return null;
  const last = city.split("/").pop()?.trim() ?? "";
  if (!last || last.length > 30 || /\d/.test(last)) return null;
  return last.charAt(0).toLocaleUpperCase("tr") + last.slice(1).toLocaleLowerCase("tr");
}

export async function GET() {
  try {
    const since = new Date(Date.now() - WINDOW_DAYS * 24 * 60 * 60 * 1000);
    const orders = await prisma.order.findMany({
      where: { status: { in: REAL_ORDER_STATUSES }, createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
      take: 12,
      select: { items: true, city: true, createdAt: true },
    });

    const firstItems = orders.map((o) => {
      let items: OrderItem[] = [];
      try {
        items = JSON.parse(o.items) as OrderItem[];
      } catch {}
      const first = items.find((i) => i.productId);
      return { order: o, productId: first?.productId, quantity: first?.quantity ?? 1 };
    });

    const ids = [...new Set(firstItems.map((x) => x.productId).filter((x): x is string => !!x))];
    const products = ids.length
      ? await prisma.product.findMany({
          where: { id: { in: ids }, isActive: true },
          select: {
            id: true,
            name: true,
            slug: true,
            images: { orderBy: { order: "asc" }, take: 1, select: { url: true } },
          },
        })
      : [];
    const byId = new Map(products.map((p) => [p.id, p]));

    const items = firstItems
      .map(({ order, productId, quantity }) => {
        const p = productId ? byId.get(productId) : undefined;
        if (!p) return null;
        return {
          name: p.name,
          slug: p.slug,
          image: p.images[0]?.url || `/products/${p.slug}/1.webp`,
          quantity: Math.max(1, Math.floor(quantity)),
          province: provinceOf(order.city),
          orderedAt: order.createdAt.toISOString(),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return NextResponse.json({ items });
  } catch {
    return NextResponse.json({ items: [] });
  }
}
