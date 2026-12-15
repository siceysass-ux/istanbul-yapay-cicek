"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, ZoomIn, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ProductImage } from "@prisma/client";

interface ProductGalleryProps {
  images: ProductImage[];
  productName?: string;
  model3dUrl?: string | null;
  overrideUrl?: string | null;
  onManualSelect?: () => void;
}

export function ProductGallery({
  images: baseImages,
  productName,
  overrideUrl,
  onManualSelect,
}: ProductGalleryProps) {
  // Kullanıcının küçük görsel/ok ile seçtiği görsel (null = seçili varyantın görseli ya da ilk görsel).
  // Varyant seçimi değişince sıfırlanır; küçük görsel seçmek varyant seçimini bozmaz.
  const [manualIndex, setManualIndex] = useState<number | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const srcOf = (u: string) => (failed[u] ? "/placeholder.svg" : u);
  const markFailed = (u: string) => setFailed((f) => (f[u] ? f : { ...f, [u]: true }));
  useEffect(() => setManualIndex(null), [overrideUrl]);
  void onManualSelect;
  const overridden = Boolean(overrideUrl) && !baseImages.some((i) => i.url === overrideUrl);
  const images = overridden
    ? [{ ...baseImages[0], id: "__variant", url: overrideUrl as string, alt: productName ?? baseImages[0]?.alt ?? "" }, ...baseImages]
    : baseImages;
  const autoIndex = overrideUrl ? Math.max(0, images.findIndex((i) => i.url === overrideUrl)) : 0;
  const shownIndex = manualIndex !== null && manualIndex < images.length ? manualIndex : autoIndex;
  const goTo = (target: number) => setManualIndex((target + images.length) % images.length);

  if (images.length === 0) {
    return (
      <div className="aspect-[4/5] sm:aspect-[3/5] rounded-2xl sm:rounded-3xl bg-primary/5 flex items-center justify-center">
        <p className="text-muted">Görsel yok</p>
      </div>
    );
  }

  return (
    <div className="min-w-0 flex flex-col gap-3 sm:flex-row-reverse sm:items-start sm:justify-center sm:gap-4">
      {/* Ana görsel: telefonda ekranın ~yarısı; tablet/masaüstünde yüksekliği ekrana göre ayarlanır
          (duyuru şeridi + header + breadcrumb sığsın, görseli görmek için kaydırma gerekmesin).
          Küçük görseller sm+ solda dikey durur. lg altında alttaki sabit menü ve "Sepete Ekle" çubuğu için pay bırakılır.
          Arka plan ürün fotoğraflarının zemin rengiyle aynı: object-contain boşlukları bant gibi görünmez. */}
      <div
        className="relative mx-auto w-full aspect-[4/5] max-h-[52vh] sm:mx-0 sm:w-auto sm:min-w-0 sm:max-w-[calc(100%-5rem)] sm:aspect-[3/5] sm:max-h-none sm:h-[max(20rem,calc(100svh-21.5rem))] lg:h-[max(20rem,calc(100svh-13.5rem))] xl:h-[max(20rem,calc(100svh-16.5rem))] overflow-hidden rounded-2xl sm:rounded-3xl bg-[#f1f0ec] border border-primary/8 cursor-zoom-in group"
        onClick={() => setZoomOpen(true)}
      >
        {/* initial={false}: ana görsel sunucudan görünür gelir (LCP), geçiş animasyonu yalnızca değişimde */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={shownIndex}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="h-full w-full"
          >
            <Image
              src={srcOf(images[shownIndex].url)}
              onError={() => markFailed(images[shownIndex].url)}
              alt={images[shownIndex].alt}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-contain"
              priority
            />
          </motion.div>
        </AnimatePresence>

        {/* Zoom hint */}
        <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 flex items-center gap-1 rounded-full bg-ink/65 px-2.5 py-1 text-[11px] text-cream backdrop-blur-xs sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
          <ZoomIn className="h-3 w-3" /> Büyüt
        </div>

        {/* Navigasyon okları */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goTo(shownIndex - 1);
              }}
              aria-label="Önceki görsel"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white/90 text-ink shadow-md backdrop-blur sm:opacity-0 transition-opacity sm:group-hover:opacity-100"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goTo(shownIndex + 1);
              }}
              aria-label="Sonraki görsel"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white/90 text-ink shadow-md backdrop-blur sm:opacity-0 transition-opacity sm:group-hover:opacity-100"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Thumbnail galeri */}
      {images.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar sm:flex-col sm:overflow-x-visible sm:overflow-y-auto sm:pb-0 sm:pr-1 sm:max-h-[max(20rem,calc(100svh-21.5rem))] lg:max-h-[max(20rem,calc(100svh-13.5rem))] xl:max-h-[max(20rem,calc(100svh-16.5rem))]">
          {images.map((img, i) => (
            <button
              key={img.id}
              type="button"
              onClick={() => goTo(i)}
              className={cn(
                "relative h-16 w-14 sm:h-20 sm:w-16 shrink-0 overflow-hidden rounded-xl border-2 transition-all",
                shownIndex === i
                  ? "border-accent ring-2 ring-accent/20"
                  : "border-transparent opacity-65 hover:opacity-100"
              )}
            >
              <Image src={srcOf(img.url)} alt={img.alt} fill sizes="80px" className="object-cover" onError={() => markFailed(img.url)} />
            </button>
          ))}
        </div>
      )}

      {/* Zoom modal */}
      <AnimatePresence>
        {zoomOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/95 p-3 sm:p-4"
          >
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Görseli kapat"
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur"
            >
              <X className="h-5 w-5" />
            </button>
            <motion.div
              initial={{ scale: 0.92 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.92 }}
              className="relative h-full max-h-[88vh] w-full max-w-4xl"
              onClick={(e) => e.stopPropagation()}
            >
              <Image
                src={srcOf(images[shownIndex].url)}
              onError={() => markFailed(images[shownIndex].url)}
                alt={images[shownIndex].alt}
                fill
                sizes="95vw"
                className="object-contain"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
