import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { BlogIndex, BLOG_TITLE, BLOG_DESCRIPTION } from "@/components/blog/blog-index";
import { getPublishedPosts, SITE_URL } from "@/lib/blog";

export const revalidate = 600;

export async function generateStaticParams() {
  return [];
}

async function parse(params: Promise<{ n: string }>) {
  const { n } = await params;
  const page = Number(n);
  if (!Number.isInteger(page) || page < 1) notFound();
  if (page === 1) permanentRedirect("/blog");
  return page;
}

export async function generateMetadata({ params }: { params: Promise<{ n: string }> }): Promise<Metadata> {
  const page = await parse(params);
  return {
    title: { absolute: `${BLOG_TITLE} — Sayfa ${page} | Çiçek Yapay` },
    description: BLOG_DESCRIPTION,
    alternates: { canonical: `${SITE_URL}/blog/sayfa/${page}` },
  };
}

export default async function BlogPagedPage({ params }: { params: Promise<{ n: string }> }) {
  const page = await parse(params);
  const { items } = await getPublishedPosts(page);
  if (items.length === 0) notFound();
  return <BlogIndex page={page} />;
}
