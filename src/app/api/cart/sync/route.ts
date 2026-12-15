import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

interface SyncReq {
  id: string;
  variantId?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { items?: SyncReq[] };
    const items = (Array.isArray(body.items) ? body.items : []).slice(0, 50);
    if (items.length === 0) return NextResponse.json({ items: [] });

    const products = await prisma.product.findMany({
      where: { id: { in: items.map((i) => String(i.id)) } },
      include: { variants: true, images: { orderBy: { order: "asc" }, take: 1 } },
    });

    const result = items.map((i) => {
      const p = products.find((x) => x.id === i.id);
      if (!p || !p.isActive) return { id: i.id, variantId: i.variantId, available: false };
      const v = i.variantId ? p.variants.find((x) => x.id === i.variantId) : undefined;
      if (i.variantId && !v) return { id: i.id, variantId: i.variantId, available: false };
      return {
        id: p.id,
        variantId: i.variantId,
        available: true,
        slug: p.slug,
        sku: p.sku,
        name: p.name,
        basePrice: p.basePrice,
        price: (p.discountPrice ?? p.basePrice) + (v?.priceDelta ?? 0),
        image: v?.image ?? p.images[0]?.url ?? "",
        maxStock: v ? v.stock : p.stock,
      };
    });

    return NextResponse.json({ items: result }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ items: [] }, { status: 400 });
  }
}
