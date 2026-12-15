import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getCategoryBySlug, getProductsByCategory } from "@/lib/queries";
import { LoadMoreProductGrid } from "@/components/product/load-more-product-grid";
import { BreadcrumbJsonLd, FaqJsonLd } from "@/components/seo/json-ld";
import { CATEGORY_SEO } from "@/lib/category-seo";

const CATEGORY_PILLS = [
  { label: "Yapay Ağaçlar", slug: "yapay-agac" },
  { label: "Yapay Çiçekler", slug: "yapay-cicek" },
  { label: "Dev Çiçekler", slug: "dev-cicekler" },
  { label: "Yeşil Bitkiler", slug: "yesil-bitkiler" },
  { label: "Kaktüs ve Sukulent", slug: "kaktus-sukulent" },
  { label: "Saksısız Ağaçlar", slug: "saksisiz-agac" },
  { label: "Dekoratif Saksılar", slug: "saksi" },
  { label: "Gelin Tacı", slug: "gelin-taci" },
];

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cicekyapay.com";

export const revalidate = 300;

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}): Promise<Metadata> {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const category = await getCategoryBySlug(slug);
  // P1-3: Olmayan kategoride gerçek HTTP 404 döndür
  if (!category) {
    notFound();
  }

  // Kategori sayfası tüm ürünleri tek sayfada listeler; ?page=N aynı içeriği verdiği için
  // her zaman parametresiz kategori adresine canonical verilir (kopya sayfa oluşmaz).
  void query;
  const canonicalUrl = `${SITE_URL}/kategori/${category.slug}`;

  const seoInfo = CATEGORY_SEO[category.slug];
  const description =
    seoInfo?.metaDesc ??
    `${category.name} koleksiyonundaki doğal gövdeli yapay ağaç, saksılı bitki ve dekoratif yapay çiçek modelleri. Tüm ürünlerde ücretsiz kargo.`;
  const pageTitle = `${category.name} Modelleri ve Fiyatları`;

  const ogImage = category.image
    ? category.image.startsWith("http")
      ? category.image
      : `${SITE_URL}${category.image}`
    : `${SITE_URL}/og-image.jpg`;

  return {
    title: pageTitle,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: `${pageTitle} — Çiçek Yapay`,
      description,
      url: canonicalUrl,
      type: "website",
      images: [{ url: ogImage, alt: category.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${pageTitle} — Çiçek Yapay`,
      description,
      images: [ogImage],
    },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  const requestedPage = Number(query.page ?? "1");
  const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const categoryIds = [category.id, ...category.children.map((child) => child.id)];
  const { products, total } = await getProductsByCategory(categoryIds, page);
  const totalPages = Math.ceil(total / 12);
  const seoInfo = CATEGORY_SEO[category.slug];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8">
      <BreadcrumbJsonLd
        items={[
          { name: "Anasayfa", url: SITE_URL },
          { name: category.name, url: `${SITE_URL}/kategori/${category.slug}` },
        ]}
      />
      {seoInfo && <FaqJsonLd faqs={seoInfo.faqs} />}

      {/* Kompakt Üst Başlık & Breadcrumb */}
      <div className="mb-6 flex flex-col gap-3 border-b border-primary/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <nav className="mb-1.5 flex items-center gap-1 text-xs text-muted">
            <Link href="/" className="hover:text-accent transition-colors">Anasayfa</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-ink font-medium">{category.name}</span>
          </nav>
          <div className="flex items-baseline gap-3">
            <h1 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
              {category.name}
            </h1>
            <span className="rounded-full bg-primary/8 px-3 py-0.5 text-xs font-medium text-ink">
              {total} ürün
            </span>
          </div>
        </div>

        {/* Hızlı kategori geçiş hapları — Mobilde yatay kaydırılabilir */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap">
          {CATEGORY_PILLS.map((cat) => {
            const isCurrent = cat.slug === slug;
            return (
              <Link
                key={cat.slug}
                href={`/kategori/${cat.slug}`}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                  isCurrent
                    ? "bg-accent text-white shadow-xs"
                    : "border border-primary/15 bg-white text-ink/80 hover:border-accent hover:text-accent"
                }`}
              >
                {cat.label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Ürünler — Daha Fazla Göster destekli 4 sütun vitrin */}
      <div>
        {products.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-primary/20 py-20 text-center">
            <p className="font-serif text-xl">Bu kategoride ürün bulunamadı</p>
            <p className="mt-2 text-sm text-muted">Yakında yeni ürünler eklenecek</p>
          </div>
        ) : (
          <LoadMoreProductGrid products={products} step={12} filterable />
        )}
      </div>

      {/* Tüm ürünlere sunucuda üretilen düz bağlantılar: "Daha fazla göster" arkasında kalan
          ürünler de kategori sayfasından link alsın (iç linkleme / taranabilirlik). */}
      {products.length > 12 && (
        <nav aria-label={`Tüm ${category.name} ürünleri`} className="mt-12 rounded-2xl border border-primary/10 bg-cream-dark/30 p-5">
          <h2 className="mb-3 font-serif text-base font-semibold text-ink">
            Tüm {category.name} ürünleri ({products.length})
          </h2>
          <ul className="grid gap-x-6 gap-y-1.5 text-xs sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <li key={p.id}>
                <Link href={`/urun/${p.slug}`} className="text-ink/75 hover:text-accent hover:underline">
                  {p.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {/* P3-4: Kategori Rehber İçeriği & Sıkça Sorulan Sorular (GEO/AEO & SEO Bölümü) */}
      {seoInfo && (
        <section className="cv-auto [--cv-h:1400px] mt-16 space-y-10 border-t border-primary/10 pt-12">
          <div className="max-w-4xl space-y-3">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              {seoInfo.introTitle}
            </h2>
            {seoInfo.sections.map((section, sIdx) => (
              <div key={sIdx} className="space-y-3">
                {section.title && (
                  <h3 className="pt-2 font-serif text-lg font-semibold text-ink">{section.title}</h3>
                )}
                {section.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-sm leading-relaxed text-ink/75">
                    {p}
                  </p>
                ))}
              </div>
            ))}
          </div>

          <div>
            <h2 className="font-serif text-xl font-semibold text-ink mb-4">
              {category.name} Hakkında Sıkça Sorulan Sorular
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              {seoInfo.faqs.map((faq) => (
                <div
                  key={faq.q}
                  className="rounded-2xl border border-primary/10 bg-cream-dark/50 p-5"
                >
                  <h3 className="font-serif text-base font-semibold text-ink">
                    {faq.q}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-ink/75">
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
