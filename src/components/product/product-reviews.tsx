"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Star, Calendar, MapPin, ThumbsUp, BadgeCheck, X, PenLine } from "lucide-react";
import type { Review } from "@prisma/client";
import { ReviewForm } from "@/components/product/review-form";
import { cn } from "@/lib/utils";

function parseImages(raw: string): string[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((u): u is string => typeof u === "string") : [];
  } catch {
    return [];
  }
}

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <div className="flex" {...(value > 0 ? { role: "img", "aria-label": `5 üzerinden ${value.toFixed(1)} puan` } : { "aria-hidden": true })}>
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={cn(
            "h-4 w-4",
            s <= Math.round(value) ? "fill-accent text-accent" : "fill-primary/10 text-primary/10",
            className
          )}
        />
      ))}
    </div>
  );
}

/** Ürün sayfası yorum bölümü: puan özeti, dağılım, müşteri fotoğrafları, liste ve yorum formu. */
export function ProductReviews({ productId, reviews }: { productId: string; reviews: Review[] }) {
  const [filter, setFilter] = useState<number | null>(null);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(reviews.length === 0);

  const stats = useMemo(() => {
    const dist = [0, 0, 0, 0, 0];
    for (const r of reviews) dist[r.rating - 1]++;
    const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
    return { dist, avg };
  }, [reviews]);

  const visible = filter ? reviews.filter((r) => r.rating === filter) : reviews;

  const openForm = () => {
    setShowForm(true);
    requestAnimationFrame(() => document.getElementById("yorum-yaz")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <div className="space-y-6">
      {reviews.length > 0 && (
        <div className="grid gap-5 rounded-2xl border border-primary/10 bg-white p-5 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-8">
          <div className="text-center sm:px-4">
            <p className="font-price text-4xl font-extrabold text-ink">{stats.avg.toFixed(1)}</p>
            <div className="mt-1 flex justify-center">
              <Stars value={stats.avg} />
            </div>
            <p className="mt-1 text-xs text-muted">{reviews.length} değerlendirme</p>
          </div>
          <div className="space-y-1.5">
            {[5, 4, 3, 2, 1].map((n) => {
              const count = stats.dist[n - 1];
              const pct = reviews.length ? (count / reviews.length) * 100 : 0;
              return (
                <button
                  key={n}
                  type="button"
                  disabled={count === 0}
                  onClick={() => setFilter(filter === n ? null : n)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg px-1.5 py-0.5 text-xs transition-colors enabled:hover:bg-primary/5 disabled:opacity-50",
                    filter === n && "bg-accent/10"
                  )}
                >
                  <span className="flex w-7 items-center gap-0.5 font-medium">
                    {n} <Star className="h-3 w-3 fill-accent text-accent" />
                  </span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-primary/8">
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                  </span>
                  <span className="w-6 text-right text-muted">{count}</span>
                </button>
              );
            })}
          </div>
          <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 border-t border-primary/10 pt-4">
            <p className="text-xs text-muted">
              {filter ? (
                <>
                  {filter} yıldızlı yorumlar gösteriliyor ·{" "}
                  <button type="button" className="font-medium text-accent underline" onClick={() => setFilter(null)}>
                    tümünü göster
                  </button>
                </>
              ) : (
                "Yorumlar gerçek müşterilerimiz tarafından yazılır ve yayından önce kontrol edilir."
              )}
            </p>
            <button
              type="button"
              onClick={openForm}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-cream hover:bg-primary/90"
            >
              <PenLine className="h-3.5 w-3.5" /> Yorum yaz
            </button>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {reviews.length === 0 ? (
          <div className="rounded-2xl border border-primary/10 bg-cream-dark/50 p-8 text-center">
            <p className="text-sm font-medium text-ink">Bu ürünü ilk siz değerlendirin.</p>
            <p className="mt-1 text-xs text-muted">
              Ürünü aldıysanız deneyiminizi ve fotoğrafınızı paylaşın; diğer müşterilere çok yardımcı olur.
            </p>
          </div>
        ) : (
          visible.map((review) => {
            const images = parseImages(review.images);
            return (
              <article key={review.id} className="rounded-2xl border border-primary/10 bg-white p-5">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary font-serif text-sm font-bold text-white">
                      {(review.authorName ?? "M").charAt(0).toLocaleUpperCase("tr-TR")}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-medium">{review.authorName ?? "Müşteri"}</span>
                        {review.verified && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            <BadgeCheck className="h-3 w-3" /> Doğrulanmış Alıcı
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-muted">
                        {review.authorLocation && (
                          <span className="flex items-center gap-0.5">
                            <MapPin className="h-3 w-3" /> {review.authorLocation}
                          </span>
                        )}
                        <span className="flex items-center gap-0.5">
                          <Calendar className="h-3 w-3" />
                          {new Date(review.createdAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Stars value={review.rating} />
                </div>
                {review.title && <h4 className="mb-1.5 text-sm font-medium">{review.title}</h4>}
                <p className="whitespace-pre-line text-sm leading-relaxed text-muted">{review.body}</p>
                {images.length > 0 && (
                  <div className="mt-3 flex gap-2">
                    {images.map((src) => (
                      <button
                        key={src}
                        type="button"
                        onClick={() => setLightbox(src)}
                        className="relative h-20 w-20 overflow-hidden rounded-xl border border-primary/10"
                        aria-label="Müşteri fotoğrafını büyüt"
                      >
                        <Image src={src} alt={`${review.authorName ?? "Müşteri"} fotoğrafı`} fill sizes="80px" className="object-cover" />
                      </button>
                    ))}
                  </div>
                )}
                {review.helpfulCount > 0 && (
                  <div className="mt-3 flex items-center gap-1.5 text-[11px] text-muted">
                    <ThumbsUp className="h-3 w-3" /> {review.helpfulCount} kişi faydalı buldu
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      <div id="yorum-yaz" className="scroll-mt-28">
        {showForm ? (
          <ReviewForm productId={productId} />
        ) : (
          <button
            type="button"
            onClick={openForm}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/20 p-5 text-sm font-semibold text-ink hover:border-accent hover:text-accent"
          >
            <PenLine className="h-4 w-4" /> Siz de yorum yazın
          </button>
        )}
      </div>

      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setLightbox(null)}
        >
          <button type="button" className="absolute right-4 top-4 rounded-full bg-white/90 p-2" aria-label="Kapat">
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={lightbox} alt="Müşteri fotoğrafı" className="max-h-[90vh] max-w-full rounded-xl object-contain" />
        </div>
      )}
    </div>
  );
}
