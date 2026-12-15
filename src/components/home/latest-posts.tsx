import Link from "next/link";
import { getPublishedPosts } from "@/lib/blog";
import { PostCard } from "@/components/blog/post-card";

/** Ana sayfada son blog yazıları: yeni yazılar ana sayfadan iç bağlantı alır, hızlı keşfedilir. */
export async function LatestPosts() {
  const { items } = await getPublishedPosts(1, 3);
  if (items.length === 0) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 className="font-serif text-2xl font-semibold sm:text-3xl">Blogdan Son Yazılar</h2>
        <Link href="/blog" className="shrink-0 text-sm font-semibold text-accent hover:underline">
          Tüm yazılar →
        </Link>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((p) => (
          <PostCard key={p.slug} post={p} />
        ))}
      </div>
    </section>
  );
}
