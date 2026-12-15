import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/utils";
import type { HeroSlide } from "@/components/home/hero-slider";

/**
 * Anasayfa banner'ındaki ürün kartları fiyatı kendisi saklamaz: kart yalnızca ürüne
 * (/urun/<slug>) bağlanır, fiyat her gösterimde ürünün güncel kaydından okunur. Böylece
 * banner ile ürün sayfası her zaman aynı fiyatı gösterir. Ürün kaydedildiğinde anasayfa
 * zaten yeniden oluşturulur (revalidatePath("/")).
 */

export function productSlugFromHref(href: string | undefined): string | null {
  const m = href?.trim().match(/^\/urun\/([^/?#]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

type LiveProduct = { slug: string; name: string; price: number; image: string | null };

export async function getLiveProducts(slugs: string[]): Promise<Map<string, LiveProduct>> {
  const unique = [...new Set(slugs.filter(Boolean))];
  if (unique.length === 0) return new Map();
  const rows = await prisma.product.findMany({
    where: { slug: { in: unique }, isActive: true },
    select: {
      slug: true,
      name: true,
      basePrice: true,
      discountPrice: true,
      images: { orderBy: { order: "asc" }, take: 1, select: { url: true } },
    },
  });
  return new Map(
    rows.map((p) => [
      p.slug,
      { slug: p.slug, name: p.name, price: p.discountPrice ?? p.basePrice, image: p.images[0]?.url ?? null },
    ])
  );
}

/** Slaytlardaki öne çıkan ürün kartlarının fiyatını canlı fiyatla değiştirir; ürün yoksa/pasifse kartı kaldırır. */
export async function withLiveSpotlightPrices(slides: HeroSlide[]): Promise<HeroSlide[]> {
  const slugs = slides.map((s) => productSlugFromHref(s.spotlightProduct?.href)).filter((s): s is string => !!s);
  const live = await getLiveProducts(slugs);
  return slides.map((s) => {
    if (!s.spotlightProduct) return s;
    const slug = productSlugFromHref(s.spotlightProduct.href);
    const p = slug ? live.get(slug) : undefined;
    if (!p) {
      const { spotlightProduct: _removed, ...rest } = s;
      return rest;
    }
    return {
      ...s,
      spotlightProduct: {
        ...s.spotlightProduct,
        price: formatPrice(p.price),
        image: s.spotlightProduct.image || p.image || "",
      },
    };
  });
}

/** Slayt yokken görünen sabit banner'daki "Çok Satanlar" kartları. Fiyat ürünün kaydından gelir. */
const SHOWCASE = [
  { slug: "dogal-ahsap-govdeli-meyveli-yapay-zeytin-agaci-185-cm", title: "Meyveli Yapay Zeytin Ağacı", badge: "185 cm · Doğal Gövde", image: "/hero/card-1.webp" },
  { slug: "gri-tas-saksida-kivrimli-govdeli-yapay-cam-bonsai-agaci-155-cm", title: "Kıvrımlı Çam Bonsai Ağacı", badge: "155 cm · Taş Saksılı", image: "/hero/card-2.webp" },
  { slug: "dogal-govdeli-pudra-pembe-sarkik-sakura-yapay-agac-180-cm", title: "Pudra Pembe Sarkık Sakura", badge: "180 cm · Doğal Gövde", image: "/hero/card-3.webp" },
];

export type HeroShowcaseCard = { title: string; badge: string; price: string; image: string; href: string };

export async function getHeroShowcaseCards(): Promise<HeroShowcaseCard[]> {
  const live = await getLiveProducts(SHOWCASE.map((c) => c.slug));
  return SHOWCASE.flatMap((c) => {
    const p = live.get(c.slug);
    return p ? [{ title: c.title, badge: c.badge, image: c.image, href: `/urun/${c.slug}`, price: formatPrice(p.price) }] : [];
  });
}
