import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { BlogEditor } from "@/components/admin/blog-editor";

export const dynamic = "force-dynamic";

export default function NewBlogPostPage() {
  return (
    <div className="space-y-4">
      <Link href="/admin/blog" className="inline-flex items-center gap-1 text-sm text-muted hover:text-accent">
        <ChevronLeft className="h-4 w-4" /> Blog yazıları
      </Link>
      <BlogEditor post={null} />
    </div>
  );
}
