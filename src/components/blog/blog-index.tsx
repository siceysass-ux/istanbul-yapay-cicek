import Link from "next/link";
import { ChevronRight, Rss } from "lucide-react";
import { getPublishedPosts, SITE_URL, absoluteUrl } from "@/lib/blog";
import { PostCard } from "@/components/blog/post-card";
import { BreadcrumbJsonLd } from "@/components/seo/json-ld";

export const BLOG_TITLE = "Blog — Yapay Ağaç, Bitki ve Dekorasyon Rehberi";
export const BLOG_DESCRIPTION =
  "Yapay ağaç ve bitki seçimi, bakım ve temizlik ipuçları, ev ve ofis dekorasyon fikirleri. Çiçek Yapay uzmanlarından güncel rehberler.";

export async function BlogIndex({ page }: { page: number }) {
  const { items, total, pages } = await getPublishedPosts(page);
  const pageUrl = page > 1 ? `${SITE_URL}/blog/sayfa/${page}` : `${SITE_URL}/blog`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${SITE_URL}/blog#blog`,
    name: "Çiçek Yapay Blog",
    description: BLOG_DESCRIPTION,
    url: pageUrl,
    inLanguage: "tr-TR",
    publisher: { "@type": "Organization", name: "Çiçek Yapay", url: SITE_URL, logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.webp` } },
    blogPost: items.map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      url: `${SITE_URL}/blog/${p.slug}`,
      datePublished: (p.publishedAt ?? p.createdAt).toISOString(),
      dateModified: p.updatedAt.toISOString(),
      ...(p.coverImage ? { image: absoluteUrl(p.coverImage) } : {}),
    })),
  };

  return (
    <div className="mx-auto max-w-7xl px-3.5 py-6 sm:px-4 sm:py-10 lg:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <BreadcrumbJsonLd items={[{ name: "Anasayfa", url: SITE_URL }, { name: "Blog", url: `${SITE_URL}/blog` }]} />

      <nav className="mb-4 flex items-center gap-1 text-xs text-muted sm:text-sm" aria-label="Sayfa yolu">
        <Link href="/" className="hover:text-accent">Anasayfa</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-ink">Blog</span>
      </nav>

      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-serif text-3xl font-semibold sm:text-4xl">Blog</h1>
          <p className="mt-2 text-muted">{BLOG_DESCRIPTION}</p>
        </div>
        <a href="/blog/rss.xml" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-accent">
          <Rss className="h-4 w-4" /> RSS
        </a>
      </header>

      {total === 0 ? (
        <p className="rounded-2xl border border-dashed border-primary/20 p-12 text-center text-muted">Yakında yeni yazılarla buradayız.</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p, i) => (
            <PostCard key={p.slug} post={p} priority={page === 1 && i < 3} />
          ))}
        </div>
      )}

      {pages > 1 && (
        <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="Sayfalar">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <Link
              key={n}
              href={n === 1 ? "/blog" : `/blog/sayfa/${n}`}
              aria-current={n === page ? "page" : undefined}
              className={`flex h-10 min-w-10 items-center justify-center rounded-full px-3 text-sm font-semibold ${
                n === page ? "bg-accent text-white" : "border border-primary/15 hover:border-accent hover:text-accent"
              }`}
            >
              {n}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
