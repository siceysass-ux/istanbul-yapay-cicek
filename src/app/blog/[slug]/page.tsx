import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ChevronRight, Clock, CalendarDays, RefreshCw, ListTree } from "lucide-react";
import {
  getPostBySlug,
  getRelatedPosts,
  getRelatedProductsForPost,
  getLinkedProductsForPost,
  processContent,
  parseTags,
  absoluteUrl,
  SITE_URL,
} from "@/lib/blog";
import { ProductCard } from "@/components/product/product-card";
import { PostCard, formatBlogDate } from "@/components/blog/post-card";
import { ShareButtons } from "@/components/blog/share-buttons";
import { BreadcrumbJsonLd, FaqJsonLd } from "@/components/seo/json-ld";

export const revalidate = 600;

// Sayfalar ilk ziyarette üretilip önbelleğe alınır; yayın/güncellemede anında yenilenir (revalidatePath).
export async function generateStaticParams() {
  return [];
}

async function load(slug: string) {
  const post = await getPostBySlug(decodeURIComponent(slug));
  if (!post) notFound();
  return post;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await load(slug);
  const url = `${SITE_URL}/blog/${post.slug}`;
  const description = post.seoDescription || post.summary;
  const image = post.coverImage ? absoluteUrl(post.coverImage) : `${SITE_URL}/og-image.jpg`;
  const tags = parseTags(post.tags);
  return {
    title: post.seoTitle ? { absolute: post.seoTitle } : post.title,
    description,
    keywords: tags.length ? tags : undefined,
    alternates: {
      canonical: url,
      types: { "application/rss+xml": [{ url: `${SITE_URL}/blog/rss.xml`, title: "Çiçek Yapay Blog" }] },
    },
    authors: [{ name: "Çiçek Yapay", url: SITE_URL }],
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
    openGraph: {
      type: "article",
      url,
      title: post.seoTitle || post.title,
      description,
      siteName: "Çiçek Yapay",
      locale: "tr_TR",
      publishedTime: (post.publishedAt ?? post.createdAt).toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      authors: ["Çiçek Yapay"],
      tags,
      images: [{ url: image, alt: post.coverAlt || post.title }],
    },
    twitter: { card: "summary_large_image", title: post.seoTitle || post.title, description, images: [image] },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await load(slug);
  const tags = parseTags(post.tags);
  const content = processContent(post.content, post.title);
  const url = `${SITE_URL}/blog/${post.slug}`;
  const published = post.publishedAt ?? post.createdAt;
  const modified = post.updatedAt;
  const showUpdated = modified.getTime() - published.getTime() > 24 * 3600 * 1000;

  // Kapak, içerikteki ilk görselle aynıysa ikinci kez gösterme
  let html = content.html;
  if (post.coverImage && content.firstImage === post.coverImage) {
    html = html.replace(/<p>\s*<img\b[^>]*>\s*<\/p>|<img\b[^>]*>/i, "");
  }

  const [relatedPosts, linkedProducts, keywordProducts] = await Promise.all([
    getRelatedPosts(post.id, tags, 3),
    // Yazının içinde link verilen ürünler (kutu bunlardan dolar)
    getLinkedProductsForPost(post.content),
    getRelatedProductsForPost(post.title, tags, content.text, 4),
  ]);
  // Alttaki "İlgili Ürünler": önce yazıda linklenenler, kalan yer kelime eşleşmesiyle dolar
  const linkedIds = new Set(linkedProducts.map((p) => p.id));
  const relatedProducts = [
    ...linkedProducts,
    ...keywordProducts.filter((p) => !linkedIds.has(p.id)),
  ].slice(0, Math.max(4, linkedProducts.length));
  // Yan kutu: yazıda link varsa yalnız onlar; yoksa kelime eşleşmesi "İlgili ürünler" başlığıyla
  const sideProducts = linkedProducts.length ? linkedProducts.slice(0, 6) : keywordProducts.slice(0, 3);
  const sideTitle = linkedProducts.length ? "Bu yazıda bahsedilen ürünler" : "İlgili ürünler";

  const images = [post.coverImage, ...content.images].filter((x): x is string => Boolean(x)).map(absoluteUrl);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    headline: post.title.slice(0, 110),
    description: post.seoDescription || post.summary,
    ...(images.length ? { image: [...new Set(images)].slice(0, 5) } : {}),
    datePublished: published.toISOString(),
    dateModified: modified.toISOString(),
    inLanguage: "tr-TR",
    wordCount: content.wordCount,
    timeRequired: `PT${content.readingMinutes}M`,
    ...(tags.length ? { keywords: tags.join(", ") } : {}),
    articleSection: "Blog",
    author: { "@type": "Organization", name: "Çiçek Yapay", url: SITE_URL },
    publisher: { "@type": "Organization", name: "Çiçek Yapay", url: SITE_URL, logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.webp` } },
    isPartOf: { "@type": "Blog", "@id": `${SITE_URL}/blog#blog`, name: "Çiçek Yapay Blog" },
    ...(linkedProducts.length
      ? { mentions: linkedProducts.map((p) => ({ "@type": "WebPage", name: p.name, url: `${SITE_URL}/urun/${p.slug}` })) }
      : {}),
  };

  const toc = content.toc.length >= 3 ? content.toc : [];

  return (
    <div className="mx-auto max-w-7xl px-3.5 py-6 sm:px-4 sm:py-10 lg:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <BreadcrumbJsonLd
        items={[
          { name: "Anasayfa", url: SITE_URL },
          { name: "Blog", url: `${SITE_URL}/blog` },
          { name: post.title, url },
        ]}
      />
      {content.faqs.length >= 2 && <FaqJsonLd faqs={content.faqs} />}

      <nav className="mb-4 flex min-w-0 items-center gap-1 text-xs text-muted sm:text-sm" aria-label="Sayfa yolu">
        <Link href="/" className="shrink-0 hover:text-accent">Anasayfa</Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" />
        <Link href="/blog" className="shrink-0 hover:text-accent">Blog</Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate font-medium text-ink">{post.title}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_280px]">
        <article className="min-w-0">
          <header className="max-w-3xl">
            {tags.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-1.5">
                {tags.slice(0, 4).map((t) => (
                  <span key={t} className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-medium text-accent">{t}</span>
                ))}
              </div>
            )}
            <h1 className="font-serif text-3xl font-semibold leading-tight text-balance sm:text-4xl lg:text-[2.6rem]">{post.title}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
              <span className="font-medium text-ink">Çiçek Yapay</span>
              <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" /><time dateTime={published.toISOString()}>{formatBlogDate(published)}</time></span>
              {showUpdated && (
                <span className="inline-flex items-center gap-1.5"><RefreshCw className="h-3.5 w-3.5" />Güncellendi: <time dateTime={modified.toISOString()}>{formatBlogDate(modified)}</time></span>
              )}
              <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" />{content.readingMinutes} dk okuma</span>
            </div>
          </header>

          {post.coverImage && (
            <div className="relative mt-6 aspect-[16/9] max-w-3xl overflow-hidden rounded-2xl bg-[#f1f0ec] sm:rounded-3xl">
              <Image src={post.coverImage} alt={post.coverAlt || post.title} fill priority sizes="(max-width: 1024px) 100vw, 768px" className="object-cover" />
            </div>
          )}

          {toc.length > 0 && (
            <details className="mt-6 max-w-3xl rounded-2xl border border-primary/10 bg-white p-4 lg:hidden" open>
              <summary className="flex cursor-pointer items-center gap-2 font-semibold"><ListTree className="h-4 w-4 text-accent" /> İçindekiler</summary>
              <ol className="mt-3 space-y-1.5 text-sm">
                {toc.map((t) => (
                  <li key={t.id} className={t.level === 3 ? "pl-4" : ""}>
                    <a href={`#${t.id}`} className="text-ink/80 hover:text-accent">{t.text}</a>
                  </li>
                ))}
              </ol>
            </details>
          )}

          <div className="blog-content mt-8 max-w-3xl" dangerouslySetInnerHTML={{ __html: html }} />

          <div className="mt-10 max-w-3xl space-y-6 border-t border-primary/10 pt-6">
            <ShareButtons url={url} title={post.title} />
            <div className="rounded-2xl bg-[#1e2426] p-6 text-white sm:p-8">
              <p className="font-serif text-xl font-semibold">Mekânınız için doğru yapay ağacı birlikte seçelim</p>
              <p className="mt-2 text-sm text-white/75">Ölçü, saksı ve renk seçiminde ücretsiz destek; İstanbul 1–3, tüm Türkiye 2–5 iş günü teslim.</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link href="/kategori/yapay-agac" className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold hover:bg-accent-light">Yapay Ağaçları İncele</Link>
                <Link href="/iletisim" className="rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold hover:border-white">Bize Ulaşın</Link>
              </div>
            </div>
          </div>
        </article>

        <aside className="hidden lg:block">
          <div className="sticky top-40 space-y-6">
            {toc.length > 0 && (
              <nav className="rounded-2xl border border-primary/10 bg-white p-5" aria-label="İçindekiler">
                <p className="mb-3 flex items-center gap-2 text-sm font-semibold"><ListTree className="h-4 w-4 text-accent" /> İçindekiler</p>
                <ol className="max-h-[60vh] space-y-2 overflow-y-auto text-sm">
                  {toc.map((t) => (
                    <li key={t.id} className={t.level === 3 ? "pl-3" : ""}>
                      <a href={`#${t.id}`} className="text-ink/75 hover:text-accent">{t.text}</a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            {sideProducts[0] && (
              <div className="rounded-2xl border border-primary/10 bg-white p-5">
                <p className="mb-3 text-sm font-semibold">{sideTitle}</p>
                <ul className="space-y-3">
                  {sideProducts.map((p) => (
                    <li key={p.id}>
                      <Link href={`/urun/${p.slug}`} className="flex items-center gap-3 hover:text-accent">
                        {p.images[0] && (
                          <Image src={p.images[0].url} alt={p.images[0].alt || p.name} width={48} height={64} className="h-16 w-12 shrink-0 rounded-lg bg-[#f1f0ec] object-cover" />
                        )}
                        <span className="line-clamp-2 text-sm leading-snug">{p.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>
      </div>

      {relatedProducts.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 font-serif text-2xl font-semibold">İlgili Ürünler</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-4">
            {relatedProducts.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </section>
      )}

      {relatedPosts.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 font-serif text-2xl font-semibold">Bunları da Okuyun</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {relatedPosts.map((p) => (
              <PostCard key={p.slug} post={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
