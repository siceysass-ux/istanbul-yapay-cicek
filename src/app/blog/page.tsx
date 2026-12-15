import type { Metadata } from "next";
import { BlogIndex, BLOG_TITLE, BLOG_DESCRIPTION } from "@/components/blog/blog-index";
import { SITE_URL } from "@/lib/blog";

export const revalidate = 600;

export const metadata: Metadata = {
  title: { absolute: `${BLOG_TITLE} | Çiçek Yapay` },
  description: BLOG_DESCRIPTION,
  alternates: {
    canonical: `${SITE_URL}/blog`,
    types: { "application/rss+xml": [{ url: `${SITE_URL}/blog/rss.xml`, title: "Çiçek Yapay Blog" }] },
  },
  openGraph: {
    title: BLOG_TITLE,
    description: BLOG_DESCRIPTION,
    url: `${SITE_URL}/blog`,
    type: "website",
    images: [{ url: `${SITE_URL}/og-image.jpg`, width: 1200, height: 630 }],
  },
};

export default function BlogPage() {
  return <BlogIndex page={1} />;
}
