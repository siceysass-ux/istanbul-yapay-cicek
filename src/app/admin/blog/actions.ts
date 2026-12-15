"use server";

import { requireAdmin } from "@/lib/auth";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import { processContent, notifyIndexNow, truncateWords, SITE_URL } from "@/lib/blog";

export interface BlogPostInput {
  id?: string | null;
  title: string;
  slug?: string;
  content: string;
  coverImage?: string | null;
  coverAlt?: string;
  summary?: string;
  seoTitle?: string;
  seoDescription?: string;
  tags?: string;
  publishedAt?: string | null; // yyyy-mm-ddThh:mm (yerel) — boşsa şimdi
  publish: boolean;
}

export interface BlogSaveResult {
  ok?: boolean;
  error?: string;
  id?: string;
  slug?: string;
  url?: string;
  published?: boolean;
  indexNow?: boolean;
}

async function uniqueSlug(base: string, excludeId?: string | null) {
  const root = !base ? "yazi" : ["sayfa", "rss"].includes(base) ? `${base}-yazisi` : base;
  let slug = root;
  for (let i = 2; i < 200; i++) {
    const hit = await prisma.blogPost.findUnique({ where: { slug }, select: { id: true } });
    if (!hit || hit.id === excludeId) return slug;
    slug = `${root}-${i}`;
  }
  return `${root}-${Date.now().toString(36)}`;
}

function revalidateBlog(slug: string, oldSlug?: string) {
  revalidatePath("/blog");
  revalidatePath(`/blog/${slug}`);
  if (oldSlug && oldSlug !== slug) revalidatePath(`/blog/${oldSlug}`);
  revalidatePath("/blog/rss.xml");
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");
  revalidatePath("/");
  revalidatePath("/admin/blog");
}

export async function saveBlogPostAction(input: BlogPostInput): Promise<BlogSaveResult> {
  await requireAdmin();
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return { error: "Oturum süresi doldu, tekrar giriş yapın." };

  const title = input.title?.trim();
  if (!title) return { error: "Başlık yazın." };
  const rawContent = input.content?.trim() ?? "";
  if (input.publish && rawContent.replace(/<[^>]+>/g, "").trim().length < 50) {
    return { error: "Yayınlamak için içerik çok kısa (en az birkaç cümle yazın)." };
  }

  const existing = input.id ? await prisma.blogPost.findUnique({ where: { id: input.id } }) : null;
  if (input.id && !existing) return { error: "Yazı bulunamadı (silinmiş olabilir)." };

  // Otomatik alanlar
  const processed = processContent(rawContent, title);
  const slug = await uniqueSlug(slugify(input.slug?.trim() || title).slice(0, 90).replace(/-+$/, ""), input.id);
  const summary = truncateWords(input.summary?.trim() || processed.excerpt || title, 300);
  const coverImage = input.coverImage?.trim() || processed.firstImage || null;
  const tags = (input.tags ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .filter((t, i, a) => a.findIndex((x) => x.toLocaleLowerCase("tr") === t.toLocaleLowerCase("tr")) === i)
    .slice(0, 12)
    .join(", ");

  let publishedAt: Date | null = existing?.publishedAt ?? null;
  if (input.publishedAt) {
    const d = new Date(input.publishedAt);
    if (!Number.isNaN(d.getTime())) publishedAt = d;
  }
  if (input.publish && !publishedAt) publishedAt = new Date();

  const data = {
    title,
    slug,
    content: rawContent,
    summary,
    coverImage,
    coverAlt: input.coverAlt?.trim() || null,
    seoTitle: input.seoTitle?.trim() || null,
    seoDescription: input.seoDescription?.trim() || null,
    tags,
    isPublished: input.publish,
    publishedAt,
    authorId: existing?.authorId ?? session.userId ?? null,
  };

  try {
    const saved = existing
      ? await prisma.blogPost.update({ where: { id: existing.id }, data })
      : await prisma.blogPost.create({ data });

    revalidateBlog(saved.slug, existing?.slug);

    let indexNow = false;
    const live = saved.isPublished && (!saved.publishedAt || saved.publishedAt <= new Date());
    if (live) {
      const urls = [`/blog/${saved.slug}`, "/blog"];
      if (existing?.slug && existing.slug !== saved.slug) urls.push(`/blog/${existing.slug}`);
      indexNow = (await notifyIndexNow(urls)).ok;
    }

    return {
      ok: true,
      id: saved.id,
      slug: saved.slug,
      url: `${SITE_URL}/blog/${saved.slug}`,
      published: saved.isPublished,
      indexNow,
    };
  } catch (e) {
    console.error("[blog] kaydetme hatası:", e);
    return { error: "Kaydedilemedi, tekrar deneyin." };
  }
}

export async function deleteBlogPostAction(id: string): Promise<{ ok?: boolean; error?: string }> {
  await requireAdmin();
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return { error: "Oturum süresi doldu." };
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) return { ok: true };
  await prisma.blogPost.delete({ where: { id } });
  revalidateBlog(post.slug);
  if (post.isPublished) await notifyIndexNow([`/blog/${post.slug}`]); // kaldırıldığını bildir (404)
  return { ok: true };
}
