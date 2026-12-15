import Link from "next/link";
import Image from "next/image";
import { Clock } from "lucide-react";

export interface PostCardData {
  slug: string;
  title: string;
  summary: string;
  coverImage: string | null;
  coverAlt: string | null;
  publishedAt: Date | null;
  createdAt: Date;
  readingMinutes?: number;
}

export const formatBlogDate = (d: Date) => d.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });

export function PostCard({ post, priority = false }: { post: PostCardData; priority?: boolean }) {
  const date = post.publishedAt ?? post.createdAt;
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-primary/8 bg-white transition-shadow hover:shadow-lg">
      <Link href={`/blog/${post.slug}`} className="relative block aspect-[16/10] overflow-hidden bg-[#f1f0ec]" tabIndex={-1} aria-hidden>
        {post.coverImage ? (
          <Image
            src={post.coverImage}
            alt={post.coverAlt || post.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            priority={priority}
          />
        ) : (
          <div className="flex h-full items-center justify-center font-serif text-2xl text-primary/20">Çiçek Yapay</div>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-center gap-2 text-xs text-muted">
          <time dateTime={date.toISOString()}>{formatBlogDate(date)}</time>
          {post.readingMinutes ? (
            <>
              <span aria-hidden>·</span>
              <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {post.readingMinutes} dk</span>
            </>
          ) : null}
        </div>
        <h2 className="font-serif text-lg font-semibold leading-snug text-balance">
          <Link href={`/blog/${post.slug}`} className="hover:text-accent">
            {post.title}
          </Link>
        </h2>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">{post.summary}</p>
        <Link href={`/blog/${post.slug}`} className="mt-auto pt-4 text-sm font-semibold text-accent hover:underline">
          Devamını oku →
        </Link>
      </div>
    </article>
  );
}
