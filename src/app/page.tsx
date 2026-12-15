import { Hero } from "@/components/home/hero";
import { HeroSlider, type HeroSlide } from "@/components/home/hero-slider";
import { CategoryGrid } from "@/components/home/category-grid";
import { ProductShowcase } from "@/components/home/product-showcase";
import { LatestPosts } from "@/components/home/latest-posts";
import { getCategories, getAllProducts } from "@/lib/queries";
import { prisma } from "@/lib/prisma";
import { getHeroShowcaseCards, withLiveSpotlightPrices } from "@/lib/hero-live-products";

export const revalidate = 60;

async function getHeroSlides(): Promise<HeroSlide[]> {
  try {
    const row = await prisma.setting.findUnique({ where: { key: "hero_slides_json" } });
    const slides = row ? (JSON.parse(row.value) as HeroSlide[]) : [];
    const valid = Array.isArray(slides) ? slides.filter((s) => s?.id && s.mainImage && s.primaryCta) : [];
    // Ürün kartı fiyatları kayıttaki sabit metinden değil, ürünün güncel fiyatından gelir
    return valid.length > 0 ? await withLiveSpotlightPrices(valid) : [];
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const [categories, allProducts, slides] = await Promise.all([
    getCategories(),
    getAllProducts(),
    getHeroSlides(),
  ]);

  return (
    <>
      {slides.length > 0 ? <HeroSlider slides={slides} /> : <Hero showcaseCards={await getHeroShowcaseCards()} />}
      <CategoryGrid categories={categories} />
      <ProductShowcase products={allProducts} categories={categories} />
      <LatestPosts />
    </>
  );
}
