import { prisma } from "@/lib/prisma";
import { ReviewActions } from "@/components/admin/review-actions";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const where = status ? { status } : { status: { in: ["PENDING", "APPROVED"] } };

  const reviews = await prisma.review.findMany({
    where,
    include: { product: { select: { name: true, slug: true } } },
    orderBy: { createdAt: "desc" },
  });

  const counts = await prisma.review.groupBy({
    by: ["status"],
    _count: true,
  });
  const countMap: Record<string, number> = {};
  for (const c of counts) countMap[c.status] = c._count;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold">Yorumlar</h1>
        <p className="text-xs text-muted">
          Müşteriler ürün sayfasından yorum yazar; burada onayladığınız yorumlar sitede yayınlanır. &quot;Doğrulanmış Alıcı&quot; rozeti
          yalnızca müşterinin yazdığı e-posta bir siparişle eşleşirse otomatik verilir.
        </p>
        <p className="text-sm text-muted">
          Bekleyen: {countMap.PENDING ?? 0} · Onaylı: {countMap.APPROVED ?? 0} · Reddedilen: {countMap.REJECTED ?? 0}
        </p>
      </div>

      <div className="flex gap-2">
        {[
          { value: "", label: "Hepsi" },
          { value: "PENDING", label: "Bekleyen" },
          { value: "APPROVED", label: "Onaylı" },
          { value: "REJECTED", label: "Reddedilen" },
        ].map((f) => (
          <a
            key={f.value}
            href={`/admin/yorumlar${f.value ? `?status=${f.value}` : ""}`}
            className={`rounded-full px-4 py-2 text-sm ${status === f.value || (!status && !f.value) ? "bg-primary text-cream" : "border border-primary/15 hover:bg-primary/5"}`}
          >
            {f.label}
          </a>
        ))}
      </div>

      <div className="space-y-3">
        {reviews.length === 0 ? (
          <p className="rounded-2xl border border-primary/10 bg-white/60 p-8 text-center text-muted">
            Yorum bulunamadı.
          </p>
        ) : (
          reviews.map((r) => (
            <div key={r.id} className="rounded-2xl border border-primary/10 bg-white/60 p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <a href={`/urun/${r.product.slug}#yorumlar`} target="_blank" rel="noreferrer" className="font-medium text-sm hover:text-accent hover:underline">
                      {r.product.name}
                    </a>
                    <span className={`rounded-full px-2 py-0.5 text-xs ${
                      r.status === "PENDING" ? "bg-accent/20 text-accent" :
                      r.status === "APPROVED" ? "bg-primary/10 text-primary" :
                      "bg-red-100 text-red-700"
                    }`}>
                      {r.status === "PENDING" ? "Bekleyen" : r.status === "APPROVED" ? "Onaylı" : "Reddedilen"}
                    </span>
                    <span className="text-xs font-semibold text-accent">{"★".repeat(r.rating)}<span className="text-primary/20">{"★".repeat(5 - r.rating)}</span></span>
                    {r.verified && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">Doğrulanmış Alıcı</span>
                    )}
                  </div>
                  {r.title && <p className="font-medium text-sm mb-1">{r.title}</p>}
                  <p className="whitespace-pre-line text-sm text-ink/80">{r.body}</p>
                  {(() => {
                    let imgs: string[] = [];
                    try { imgs = JSON.parse(r.images); } catch {}
                    return Array.isArray(imgs) && imgs.length > 0 ? (
                      <div className="mt-2 flex gap-2">
                        {imgs.map((src) => (
                          <a key={src} href={src} target="_blank" rel="noreferrer" className="block h-20 w-20 overflow-hidden rounded-lg border border-primary/10">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={src} alt="Müşteri fotoğrafı" className="h-full w-full object-cover" />
                          </a>
                        ))}
                      </div>
                    ) : null;
                  })()}
                  <p className="text-xs text-muted mt-2">
                    <strong className="text-ink/80">{r.authorName ?? "İsimsiz"}</strong>
                    {r.authorLocation ? ` · ${r.authorLocation}` : ""} · {new Date(r.createdAt).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                </div>
                <ReviewActions id={r.id} status={r.status} />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
