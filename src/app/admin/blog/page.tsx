import Link from "next/link";
import { Plus, ExternalLink, Pencil } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { BlogDeleteButton } from "@/components/admin/blog-delete-button";

export const dynamic = "force-dynamic";

function statusOf(p: { isPublished: boolean; publishedAt: Date | null }) {
  if (!p.isPublished) return { label: "Taslak", cls: "bg-gray-100 text-gray-600" };
  if (p.publishedAt && p.publishedAt > new Date()) return { label: "Zamanlandı", cls: "bg-blue-100 text-blue-700" };
  return { label: "Yayında", cls: "bg-green-100 text-green-700" };
}

const fmt = (d: Date | null) => (d ? d.toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" }) : "—");

export default async function AdminBlogPage() {
  const posts = await prisma.blogPost.findMany({
    orderBy: [{ updatedAt: "desc" }],
    select: { id: true, slug: true, title: true, isPublished: true, publishedAt: true, updatedAt: true, coverImage: true },
  });
  const live = posts.filter((p) => statusOf(p).label === "Yayında").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold">Blog</h1>
          <p className="text-sm text-muted">
            {posts.length} yazı · {live} yayında
          </p>
        </div>
        <Link
          href="/admin/blog/yeni"
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-accent/90"
        >
          <Plus className="h-4 w-4" /> Yeni Yazı
        </Link>
      </div>

      {posts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-primary/20 bg-white p-12 text-center">
          <p className="font-medium">Henüz blog yazısı yok.</p>
          <p className="mt-1 text-sm text-muted">
            Başlık ve metni yazıp &quot;Yayınla&quot;ya basmanız yeterli; URL, açıklama, site haritası ve Google için gerekli her şey otomatik hazırlanır.
          </p>
          <Link href="/admin/blog/yeni" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white">
            <Plus className="h-4 w-4" /> İlk yazıyı oluştur
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-primary/10 bg-white">
          {posts.map((p) => {
            const s = statusOf(p);
            return (
              <div key={p.id} className="flex items-center gap-4 border-b border-primary/5 px-4 py-3 last:border-0">
                {p.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.coverImage} alt="" className="h-12 w-16 shrink-0 rounded-lg object-cover" />
                ) : (
                  <div className="h-12 w-16 shrink-0 rounded-lg bg-primary/5" />
                )}
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/blog/${p.id}`} className="block truncate font-medium hover:text-accent">
                    {p.title}
                  </Link>
                  <p className="truncate text-xs text-muted">
                    /blog/{p.slug} · güncellendi {fmt(p.updatedAt)}
                    {p.publishedAt ? ` · yayın ${fmt(p.publishedAt)}` : ""}
                  </p>
                </div>
                <span className={`hidden sm:inline rounded-full px-2.5 py-0.5 text-xs font-medium ${s.cls}`}>{s.label}</span>
                <div className="flex items-center gap-1">
                  {s.label === "Yayında" && (
                    <Link href={`/blog/${p.slug}`} target="_blank" className="rounded-lg p-2 text-muted hover:bg-primary/5 hover:text-accent" aria-label="Sitede gör">
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  )}
                  <Link href={`/admin/blog/${p.id}`} className="rounded-lg p-2 text-muted hover:bg-primary/5 hover:text-accent" aria-label="Düzenle">
                    <Pencil className="h-4 w-4" />
                  </Link>
                  <BlogDeleteButton id={p.id} title={p.title} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="rounded-2xl border border-primary/10 bg-white p-4 text-sm text-muted">
        <p className="font-medium text-ink">Google&apos;da hızlı çıkmak için (bir kez yapılır)</p>
        <p className="mt-1">
          Google Search Console&apos;da <span className="font-mono text-ink">cicekyapay.com/sitemap.xml</span> site haritasını ekleyin. Yeni yazılar
          site haritasına, RSS akışına (<span className="font-mono">/blog/rss.xml</span>) ve ana sayfaya otomatik eklenir; Bing ve Yandex&apos;e
          yayınlandığı anda bildirilir. Acil bir yazı için Search Console → URL denetimi → &quot;Dizine eklenmesini iste&quot;.
        </p>
      </div>
    </div>
  );
}
