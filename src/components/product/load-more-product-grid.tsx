"use client";

import { useState, useEffect, useMemo } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { ProductCard } from "@/components/product/product-card";
import { cn } from "@/lib/utils";
import type { ProductListItem } from "@/lib/types";

type SortKey = "onerilen" | "fiyat-artan" | "fiyat-azalan" | "boy";

const SIZE_FILTERS = [
  { key: "all", label: "Tüm boylar", test: () => true },
  { key: "s", label: "100 cm altı", test: (h: number | null) => h !== null && h < 100 },
  { key: "m", label: "100–150 cm", test: (h: number | null) => h !== null && h >= 100 && h <= 150 },
  { key: "l", label: "150 cm üzeri", test: (h: number | null) => h !== null && h > 150 },
] as const;

const PRICE_FILTERS = [
  { key: "all", label: "Tüm fiyatlar", test: () => true },
  { key: "1", label: "3.000 ₺ altı", test: (p: number) => p < 3000 },
  { key: "2", label: "3.000–6.000 ₺", test: (p: number) => p >= 3000 && p <= 6000 },
  { key: "3", label: "6.000 ₺ üzeri", test: (p: number) => p > 6000 },
] as const;

function heightOf(name: string): number | null {
  const m = name.match(/(\d{2,3})\s?cm/i);
  return m ? Number(m[1]) : null;
}

const priceOf = (p: ProductListItem) => p.discountPrice ?? p.basePrice;

export function LoadMoreProductGrid({
  products,
  step = 12,
  filterable = false,
}: {
  products: ProductListItem[];
  step?: number;
  filterable?: boolean;
}) {
  const [visibleCount, setVisibleCount] = useState(step);
  const [sort, setSort] = useState<SortKey>("onerilen");
  const [size, setSize] = useState<string>("all");
  const [price, setPrice] = useState<string>("all");

  const list = useMemo(() => {
    if (!filterable) return products;
    const sf = SIZE_FILTERS.find((f) => f.key === size) ?? SIZE_FILTERS[0];
    const pf = PRICE_FILTERS.find((f) => f.key === price) ?? PRICE_FILTERS[0];
    const out = products.filter((p) => sf.test(heightOf(p.name)) && pf.test(priceOf(p)));
    if (sort === "fiyat-artan") out.sort((a, b) => priceOf(a) - priceOf(b));
    else if (sort === "fiyat-azalan") out.sort((a, b) => priceOf(b) - priceOf(a));
    else if (sort === "boy") out.sort((a, b) => (heightOf(b.name) ?? 0) - (heightOf(a.name) ?? 0));
    // "Önerilen": admin panelde belirlenen sıra (sunucudan geldiği gibi)
    return out;
  }, [products, filterable, sort, size, price]);

  useEffect(() => {
    setVisibleCount(step);
  }, [list, step]);

  const hasHeights = useMemo(() => products.some((p) => heightOf(p.name) !== null), [products]);
  const visibleProducts = list.slice(0, visibleCount);
  const remaining = Math.max(0, list.length - visibleProducts.length);
  const progressPct = list.length > 0 ? Math.min(100, Math.round((visibleProducts.length / list.length) * 100)) : 100;

  const chip = (active: boolean) =>
    cn(
      "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
      active ? "border-accent bg-accent text-white" : "border-primary/15 bg-white text-ink hover:border-accent"
    );

  return (
    <div>
      {filterable && (
        <div className="mb-5 space-y-2.5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-muted" />
            <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto">
              {hasHeights &&
                SIZE_FILTERS.map((f) => (
                  <button key={f.key} type="button" onClick={() => setSize(f.key)} className={chip(size === f.key)}>
                    {f.label}
                  </button>
                ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="no-scrollbar flex gap-2 overflow-x-auto">
              {PRICE_FILTERS.map((f) => (
                <button key={f.key} type="button" onClick={() => setPrice(f.key)} className={chip(price === f.key)}>
                  {f.label}
                </button>
              ))}
            </div>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              aria-label="Sıralama"
              className="h-9 rounded-full border border-primary/15 bg-white px-3 text-xs font-medium focus:border-accent focus:outline-none"
            >
              <option value="onerilen">Önerilen</option>
              <option value="fiyat-artan">Fiyat: Düşükten yükseğe</option>
              <option value="fiyat-azalan">Fiyat: Yüksekten düşüğe</option>
              {hasHeights && <option value="boy">Boy: Büyükten küçüğe</option>}
            </select>
          </div>
          <p className="text-xs text-muted">{list.length} ürün</p>
        </div>
      )}

      {list.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted">Bu filtrelere uygun ürün bulunamadı.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
          {visibleProducts.map((product, i) => (
            <ProductCard key={product.id} product={product} index={i} imagePriority={i < 8} />
          ))}
        </div>
      )}

      {list.length > step && (
        <div className="mt-10 flex flex-col items-center gap-3">
          <div className="w-48 overflow-hidden rounded-full bg-primary/10 h-1.5">
            <div className="h-full rounded-full bg-accent transition-all duration-300" style={{ width: `${progressPct}%` }} />
          </div>
          <p className="text-xs text-muted">
            Toplam <strong className="text-ink">{list.length}</strong> üründen{" "}
            <strong className="text-ink">{visibleProducts.length}</strong> tanesi gösteriliyor
          </p>

          {remaining > 0 && (
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => Math.min(list.length, prev + step))}
              className="mt-1 inline-flex items-center gap-2 rounded-full border-2 border-accent bg-white px-7 py-3 text-sm font-bold text-accent shadow-xs transition-all hover:bg-accent hover:text-white active:scale-98 cursor-pointer"
            >
              <span>Daha Fazla Ürün Göster (+{Math.min(step, remaining)})</span>
              <ChevronDown className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
