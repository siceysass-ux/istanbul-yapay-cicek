import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { BlogEditor } from "@/components/admin/blog-editor";

export const dynamic = "force-dynamic";

export default async function EditBlogPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await prisma.blogPost.findUnique({ where: { id } });
  if (!p) notFound();

  return (
    <div className="space-y-4">
      <Link href="/admin/blog" className="inline-flex items-center gap-1 text-sm text-muted hover:text-accent">
        <ChevronLeft className="h-4 w-4" /> Blog yazıları
      </Link>
      <BlogEditor
        key={p.id}
        post={{
          id: p.id,
          title: p.title,
          slug: p.slug,
          content: p.content,
          summary: p.summary,
          coverImage: p.coverImage,
          coverAlt: p.coverAlt,
          seoTitle: p.seoTitle,
          seoDescription: p.seoDescription,
          tags: p.tags,
          isPublished: p.isPublished,
          publishedAt: p.publishedAt?.toISOString() ?? null,
          updatedAt: p.updatedAt.toISOString(),
        }}
      />
    </div>
  );
}
