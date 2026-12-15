"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, X } from "lucide-react";

/**
 * "Son siparişler" bildirimi — yalnızca GERÇEK siparişlerden (/api/social-proof).
 * Uydurma isim, şehir, ürün veya zaman kullanılmaz; gerçek sipariş yoksa hiç görünmez.
 * Müşteri adı gösterilmez (KVKK); yalnız il, ürün ve siparişin gerçek zamanı.
 */

type RecentOrder = {
  name: string;
  slug: string;
  image: string;
  quantity: number;
  province: string | null;
  orderedAt: string;
};

const MAX_PER_VISIT = 4;

function relativeTime(iso: string) {
  const diffMin = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 2) return "Az önce";
  if (diffMin < 60) return `${diffMin} dakika önce`;
  const h = Math.round(diffMin / 60);
  if (h < 24) return `${h} saat önce`;
  const d = Math.round(h / 24);
  if (d <= 1) return "Dün";
  return `${d} gün önce`;
}

export function SocialProof() {
  const pathname = usePathname();
  const [orders, setOrders] = useState<RecentOrder[]>([]);
  const [index, setIndex] = useState(-1);
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const shownRef = useRef(0);

  const hidden =
    pathname?.startsWith("/odeme") || pathname?.startsWith("/sepet") || pathname?.startsWith("/admin");

  useEffect(() => {
    fetch("/api/social-proof")
      .then((res) => res.json())
      .then((data: { items?: RecentOrder[] }) => {
        if (Array.isArray(data.items)) setOrders(data.items);
      })
      .catch(() => {});
  }, []);

  // Sırayla, her siparişi bir kez ve ziyaret başına en fazla birkaç kez göster
  useEffect(() => {
    if (dismissed || orders.length === 0) return;
    const limit = Math.min(orders.length, MAX_PER_VISIT);
    let showTimer: ReturnType<typeof setTimeout>;
    let hideTimer: ReturnType<typeof setTimeout>;
    const showNext = () => {
      if (shownRef.current >= limit) return;
      setIndex(shownRef.current);
      shownRef.current += 1;
      setVisible(true);
      hideTimer = setTimeout(() => {
        setVisible(false);
        showTimer = setTimeout(showNext, 20000 + Math.random() * 8000);
      }, 6000);
    };
    showTimer = setTimeout(showNext, 8000);
    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, [orders, dismissed]);

  const current = index >= 0 ? orders[index] : undefined;
  if (dismissed || hidden || !current) return null;

  return (
    <div className="fixed bottom-20 left-2.5 z-30 lg:bottom-4 lg:left-4">
      <AnimatePresence mode="wait">
        {visible && (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: -40, y: 10 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: -40, y: 10 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-[calc(100vw-5rem)] max-w-[310px] overflow-hidden rounded-2xl border border-primary/15 bg-white/95 p-2.5 shadow-2xl shadow-primary/15 backdrop-blur-lg sm:p-3"
          >
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full text-muted transition-colors hover:bg-primary/5 hover:text-ink"
              aria-label="Bildirimleri kapat"
            >
              <X className="h-3 w-3" />
            </button>

            <Link href={`/urun/${current.slug}`} className="group flex items-center gap-3 pr-4">
              <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-xl border border-primary/15 bg-cream-dark shadow-2xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={current.image}
                  alt={current.name}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] leading-snug text-ink">
                  <span className="font-semibold">Bir müşteri</span>{" "}
                  {current.quantity > 1 ? `${current.quantity} adet sipariş verdi` : "sipariş verdi"}
                </p>
                <p className="mt-0.5 truncate text-xs font-semibold text-accent group-hover:underline">
                  {current.name}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-[10px] text-muted">
                  <CheckCircle2 className="h-3 w-3 shrink-0 text-green-600" />
                  <span>
                    {relativeTime(current.orderedAt)}
                    {current.province ? ` · ${current.province}` : ""}
                  </span>
                </p>
              </div>
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
