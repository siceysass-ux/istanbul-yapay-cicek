import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { publishedWhere, processContent } from "@/lib/blog";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cicekyapay.com";
const STATIC_LAST_MODIFIED = new Date("2026-10-21T12:00:00Z");

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories, posts] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true },
      select: {
        slug: true,
        updatedAt: true,
        images: { orderBy: { order: "asc" }, take: 5, select: { url: true } },
      },
    }),
    prisma.category.findMany({ select: { slug: true } }),
    prisma.blogPost.findMany({
      where: publishedWhere(),
      orderBy: { publishedAt: "desc" },
      select: { slug: true, title: true, content: true, coverImage: true, updatedAt: true },
    }),
  ]);

  const abs = (u: string) => (u.startsWith("http") ? u : `${SITE_URL}${u}`);
  const blogRoutes: MetadataRoute.Sitemap = posts.length
    ? [
        { url: `${SITE_URL}/blog`, lastModified: posts[0].updatedAt, changeFrequency: "daily", priority: 0.8 },
        ...posts.map((p) => {
          const imgs = [p.coverImage, ...processContent(p.content, p.title).images].filter((x): x is string => Boolean(x));
          return {
            url: `${SITE_URL}/blog/${p.slug}`,
            lastModified: p.updatedAt,
            changeFrequency: "weekly" as const,
            priority: 0.7,
            images: [...new Set(imgs.map(abs))].slice(0, 10),
          };
        }),
      ]
    : [];

  const latestProductDate =
    products.length > 0
      ? new Date(Math.max(...products.map((p) => p.updatedAt.getTime())))
      : STATIC_LAST_MODIFIED;

  // P1-4 & P1-5: Yalnızca cicekyapay.com'a ait gerçek sayfalar ve gerçek güncelleme tarihleri
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: latestProductDate, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/teslimat-ve-kargo`, lastModified: new Date("2026-12-15T12:00:00Z"), changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/hakkimizda`, lastModified: STATIC_LAST_MODIFIED, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/iletisim`, lastModified: STATIC_LAST_MODIFIED, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/sayfalar/mesafeli-satis-sozlesmesi`, lastModified: STATIC_LAST_MODIFIED, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/sayfalar/gizlilik-politikasi`, lastModified: STATIC_LAST_MODIFIED, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/sayfalar/iade-kosullari`, lastModified: STATIC_LAST_MODIFIED, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/sayfalar/kvkk-aydinlatma`, lastModified: STATIC_LAST_MODIFIED, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/sayfalar/cerez-politikasi`, lastModified: STATIC_LAST_MODIFIED, changeFrequency: "yearly", priority: 0.3 },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((c) => ({
    url: `${SITE_URL}/kategori/${c.slug}`,
    lastModified: latestProductDate,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${SITE_URL}/urun/${p.slug}`,
    lastModified: p.updatedAt,
    changeFrequency: "weekly",
    priority: 0.9,
    // Google görsel site haritası: ürün görselleri (webp)
    images: p.images.map((i) => (i.url.startsWith("http") ? i.url : `${SITE_URL}${i.url}`)),
  }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes, ...blogRoutes];
}
