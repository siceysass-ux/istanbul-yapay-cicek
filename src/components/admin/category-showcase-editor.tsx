"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, ArrowDown, Upload, Wand2, X, Loader2, LayoutGrid } from "lucide-react";
import { toast } from "sonner";
import {
  updateCategoryAction,
  setCategoryImageFromProductAction,
  moveCategoryOrderAction,
} from "@/app/admin/kategoriler/actions";

interface ShowcaseCategory {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  _count: { products: number };
}

/** Anasayfadaki yuvarlak kategori vitrini: görsel ve sıra buradan ayarlanır. */
export function CategoryShowcaseEditor({ categories }: { categories: ShowcaseCategory[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const uploadFor = useRef<string | null>(null); // hangi kategori için dosya seçildiği (render beklemeden okunur)

  const run = async (id: string, fn: () => Promise<{ error?: string }>, ok: string) => {
    setBusy(id);
    const res = await fn();
    setBusy(null);
    if (res.error) toast.error(res.error);
    else {
      toast.success(ok, { duration: 1800 });
      router.refresh();
    }
  };

  const onFile = async (files: FileList | null) => {
    const id = uploadFor.current;
    if (!id || !files?.[0]) return;
    setBusy(id);
    try {
      const body = new FormData();
      body.append("file", files[0]);
      body.append("folder", "kategori");
      const res = await fetch("/api/admin/upload", { method: "POST", body });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.files?.[0]?.url) throw new Error(json.error || "Görsel yüklenemedi");
      await run(id, () => updateCategoryAction(id, { image: json.files[0].url }), "Kategori görseli güncellendi");
    } catch (e) {
      setBusy(null);
      toast.error(e instanceof Error ? e.message : "Görsel yüklenemedi");
    } finally {
      uploadFor.current = null;
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="rounded-2xl border border-primary/10 bg-white p-6 shadow-2xs">
      <h2 className="mb-1 flex items-center gap-2 font-serif text-lg font-semibold">
        <LayoutGrid className="h-4 w-4 text-accent" /> Anasayfa Kategori Vitrini
      </h2>
      <p className="mb-4 text-xs text-muted">
        Anasayfadaki yuvarlak kategori görselleri bu sırayla görünür. Görsel yoksa yerine simge çıkar. Kare ya da dikey, ürünün
        ortada olduğu bir fotoğraf en iyi sonucu verir.
      </p>
      <input ref={fileRef} type="file" accept="image/*,.heic,.heif" className="sr-only" onChange={(e) => void onFile(e.target.files)} />
      <ol className="space-y-2">
        {categories.map((c, i) => (
          <li key={c.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/10 p-2.5">
            <span className="w-5 text-center text-xs font-bold text-muted">{i + 1}</span>
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full bg-primary/10 ring-2 ring-primary/10">
              {c.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.image} alt={c.name} className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-[10px] font-semibold text-muted">Görsel yok</span>
              )}
              {busy === c.id && (
                <span className="absolute inset-0 flex items-center justify-center bg-white/70">
                  <Loader2 className="h-4 w-4 animate-spin text-accent" />
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{c.name}</p>
              <p className="text-xs text-muted">{c._count.products} ürün</p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => {
                  uploadFor.current = c.id;
                  fileRef.current?.click();
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-accent/90 disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" /> Görsel yükle
              </button>
              <button
                type="button"
                disabled={busy !== null || c._count.products === 0}
                onClick={() => run(c.id, () => setCategoryImageFromProductAction(c.id), "Ürün görseli kullanıldı")}
                className="inline-flex items-center gap-1 rounded-lg border border-primary/15 px-2.5 py-1.5 text-xs font-medium hover:border-accent hover:text-accent disabled:opacity-40"
                title="Bu kategorideki öne çıkan ürünün görselini kullan"
              >
                <Wand2 className="h-3.5 w-3.5" /> Üründen al
              </button>
              {c.image && (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => run(c.id, () => updateCategoryAction(c.id, { image: null }), "Görsel kaldırıldı")}
                  className="rounded-lg p-1.5 text-muted hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                  title="Görseli kaldır"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                disabled={busy !== null || i === 0}
                onClick={() => run(c.id, () => moveCategoryOrderAction(c.id, "up"), "Sıra güncellendi")}
                className="rounded-lg p-1.5 text-muted hover:bg-accent/10 hover:text-accent disabled:opacity-30"
                title="Sola / yukarı taşı"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={busy !== null || i === categories.length - 1}
                onClick={() => run(c.id, () => moveCategoryOrderAction(c.id, "down"), "Sıra güncellendi")}
                className="rounded-lg p-1.5 text-muted hover:bg-accent/10 hover:text-accent disabled:opacity-30"
                title="Sağa / aşağı taşı"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
