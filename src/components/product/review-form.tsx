"use client";

import { useRef, useState } from "react";
import { Star, Loader2, Check, BadgeCheck, Camera, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ReviewFormProps {
  productId: string;
}

const RATING_LABELS = ["", "Hiç beğenmedim", "Beğenmedim", "Fena değil", "Beğendim", "Çok beğendim"];
const MAX_PHOTOS = 3;

export function ReviewForm({ productId }: ReviewFormProps) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [website, setWebsite] = useState(""); // bot tuzağı
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<{ verified: boolean } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files).slice(0, MAX_PHOTOS - photos.length);
    if (list.length === 0) {
      toast.error(`En fazla ${MAX_PHOTOS} fotoğraf ekleyebilirsiniz.`);
      return;
    }
    setUploading(true);
    try {
      for (const file of list) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/reviews/upload", { method: "POST", body: fd });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.url) throw new Error(json.error || "Fotoğraf yüklenemedi");
        setPhotos((p) => [...p, json.url].slice(0, MAX_PHOTOS));
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Fotoğraf yüklenemedi");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) return toast.error("Lütfen yıldızlara tıklayarak puan verin.");
    if (name.trim().length < 2) return toast.error("Lütfen adınızı girin.");
    if (body.trim().length < 10) return toast.error("Yorumunuz en az 10 karakter olmalı.");
    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, name, location, email, title, body, rating, images: photos, website }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Yorum gönderilemedi");
      setSubmitted({ verified: Boolean(json.verified) });
      setName(""); setLocation(""); setEmail(""); setTitle(""); setBody(""); setRating(0); setPhotos([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Yorum gönderilemedi. Lütfen tekrar deneyin.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-cream">
          <Check className="h-6 w-6" />
        </div>
        <h4 className="font-serif text-lg font-semibold">Teşekkürler!</h4>
        <p className="mt-1 text-sm text-muted">Yorumunuz alındı, kontrol edildikten sonra bu sayfada yayınlanacak.</p>
        {submitted.verified && (
          <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <BadgeCheck className="h-3.5 w-3.5" /> Siparişiniz bulundu: yorumunuz &quot;Doğrulanmış Alıcı&quot; rozetiyle görünecek
          </p>
        )}
        <div>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => setSubmitted(null)}>
            Başka yorum yaz
          </Button>
        </div>
      </div>
    );
  }

  const shown = hover || rating;

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-primary/10 bg-white/60 p-5 sm:p-6">
      <h4 className="mb-1 font-serif text-lg font-semibold">Yorum Yaz</h4>
      <p className="mb-4 flex items-center gap-1 text-xs text-muted">
        <BadgeCheck className="h-3.5 w-3.5 text-primary" />
        Yorumunuz kontrol edildikten sonra yayınlanır
      </p>

      {/* Bot tuzağı: ekranda görünmez */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Web siteniz
          <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </div>

      <div className="mb-4">
        <label className="mb-1.5 block text-sm font-medium">Puanınız *</label>
        <div className="flex flex-wrap items-center gap-1">
          {[1, 2, 3, 4, 5].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setRating(s)}
              onMouseEnter={() => setHover(s)}
              onMouseLeave={() => setHover(0)}
              className="rounded p-0.5 transition-transform hover:scale-110"
              aria-label={`${s} yıldız`}
              aria-pressed={rating === s}
            >
              <Star
                className={cn(
                  "h-8 w-8 transition-colors",
                  s <= shown ? "fill-accent text-accent" : "fill-primary/10 text-primary/15"
                )}
              />
            </button>
          ))}
          <span className="ml-2 text-sm font-medium text-ink/80">{shown ? RATING_LABELS[shown] : "Puan seçin"}</span>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-medium">Adınız *</label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Örn. Ayşe K." maxLength={60} required />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium">Şehir</label>
          <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Örn. İstanbul" maxLength={40} />
        </div>
      </div>

      <div className="mt-3">
        <label className="mb-1.5 block text-sm font-medium">Sipariş e-postanız</label>
        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ornek@mail.com" maxLength={120} />
        <p className="mt-1 text-[11px] text-muted">
          İsteğe bağlı. Siparişte kullandığınız e-postayı yazarsanız yorumunuz &quot;Doğrulanmış Alıcı&quot; rozetiyle görünür. E-posta yayınlanmaz.
        </p>
      </div>

      <div className="mt-3">
        <label className="mb-1.5 block text-sm font-medium">Başlık</label>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Kısa özet" maxLength={100} />
      </div>

      <div className="mt-3">
        <label className="mb-1.5 block text-sm font-medium">Yorumunuz *</label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Ürün beklediğiniz gibi miydi? Kalitesi, boyu, paketlemesi, kargo süresi..."
          rows={4}
          maxLength={2000}
          required
          className="w-full rounded-xl border border-primary/15 bg-white px-4 py-2.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10"
        />
        <p className={cn("mt-0.5 text-right text-[11px]", body.trim().length < 10 ? "text-muted" : "text-emerald-700")}>
          {body.trim().length < 10 ? `En az 10 karakter (${body.trim().length}/10)` : `${body.length}/2000`}
        </p>
      </div>

      <div className="mt-2">
        <label className="mb-1.5 block text-sm font-medium">Fotoğraf ekle (en fazla {MAX_PHOTOS})</label>
        <input
          ref={fileRef}
          type="file"
          accept="image/*,.heic,.heif"
          multiple
          className="sr-only"
          onChange={(e) => void onFiles(e.target.files)}
        />
        <div className="flex flex-wrap gap-2">
          {photos.map((src) => (
            <div key={src} className="relative h-20 w-20 overflow-hidden rounded-xl border border-primary/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="Eklenen fotoğraf" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => setPhotos((p) => p.filter((x) => x !== src))}
                className="absolute right-1 top-1 rounded-full bg-white/90 p-0.5 shadow"
                aria-label="Fotoğrafı kaldır"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-primary/20 text-[11px] text-muted hover:border-accent hover:text-accent disabled:opacity-60"
            >
              {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
              {uploading ? "Yükleniyor" : "Ekle"}
            </button>
          )}
        </div>
      </div>

      <Button type="submit" disabled={submitting || uploading} className="mt-5 w-full">
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Gönderiliyor...
          </>
        ) : (
          "Yorumu Gönder"
        )}
      </Button>
      <p className="mt-2 text-center text-[11px] text-muted">
        Gönder&apos;e basarak adınızın, şehrinizin ve fotoğraflarınızın yorumla birlikte yayınlanmasını kabul edersiniz.
      </p>
    </form>
  );
}
