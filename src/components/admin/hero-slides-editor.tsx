"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ExternalLink, ImagePlus, Loader2, Plus, RotateCcw, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import type { HeroSlide } from "@/components/home/hero-slider";
import { resetHeroSlidesAction, saveHeroSlidesAction } from "@/app/admin/anasayfa-banner/actions";

const MAX_SLIDES = 5;
const DEFAULT_BG = ["#f6f3ec", "#eae4d7"];

type ImageField = "mainImage" | "subImage";

function newSlide(): HeroSlide {
  return {
    id: `slide-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    number: "",
    tabLabel: "",
    tabSub: "",
    eyebrow: "",
    titleStart: "",
    titleHighlight: "",
    description: "",
    specs: [],
    primaryCta: { label: "Ürünleri İncele", href: "/#urunler" },
    accentColor: "#233b2e",
    bgClass: `from-[${DEFAULT_BG[0]}] to-[${DEFAULT_BG[1]}]`,
    mainImage: "",
  };
}

function bgColors(bgClass?: string): [string, string] {
  const c = bgClass?.match(/#[0-9a-fA-F]{6}/g) ?? [];
  return [c[0] ?? DEFAULT_BG[0], c[c.length - 1] ?? DEFAULT_BG[1]];
}

const inputCls =
  "w-full rounded-lg border border-primary/15 bg-white px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/15";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-semibold text-ink/80">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-muted">{hint}</span>}
    </label>
  );
}

export function HeroSlidesEditor({ initialSlides }: { initialSlides: HeroSlide[] }) {
  const router = useRouter();
  const [slides, setSlides] = useState<HeroSlide[]>(initialSlides);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const uploadTarget = useRef<{ index: number; field: ImageField } | null>(null);

  const update = (i: number, patch: Partial<HeroSlide>) => {
    setSlides((prev) => prev.map((s, k) => (k === i ? { ...s, ...patch } : s)));
    setDirty(true);
  };

  const move = (i: number, dir: -1 | 1) => {
    setSlides((prev) => {
      const j = i + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    setDirty(true);
  };

  const remove = (i: number) => {
    if (!confirm(`${i + 1}. slayt silinsin mi? (Kaydet'e basana kadar canlı site değişmez.)`)) return;
    setSlides((prev) => prev.filter((_, k) => k !== i));
    setDirty(true);
  };

  const add = () => {
    if (slides.length >= MAX_SLIDES) return;
    setSlides((prev) => [...prev, newSlide()]);
    setDirty(true);
  };

  const pickImage = (index: number, field: ImageField) => {
    uploadTarget.current = { index, field };
    fileRef.current?.click();
  };

  const onFile = async (files: FileList | null) => {
    const target = uploadTarget.current;
    if (!target || !files?.[0]) return;
    const key = `${target.index}-${target.field}`;
    setUploading(key);
    try {
      const body = new FormData();
      body.append("file", files[0]);
      body.append("folder", "hero");
      const res = await fetch("/api/admin/upload", { method: "POST", body });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.files?.[0]?.url) throw new Error(json.error || "Görsel yüklenemedi");
      update(target.index, { [target.field]: json.files[0].url } as Partial<HeroSlide>);
      toast.success("Görsel yüklendi — yayına almak için Kaydet'e basın", { duration: 2500 });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Görsel yüklenemedi");
    } finally {
      setUploading(null);
      uploadTarget.current = null;
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const save = async () => {
    setSaving(true);
    const res = await saveHeroSlidesAction(slides);
    setSaving(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Banner kaydedildi, canlı sitede güncellendi");
    setDirty(false);
    router.refresh();
  };

  const reset = async () => {
    if (
      !confirm(
        "Tüm slaytlar kaldırılsın ve anasayfa sabit (koyu, 'Çok Satanlar' kartlı) banner'a dönsün mü? Yüklenen görsel dosyaları silinmez."
      )
    )
      return;
    setSaving(true);
    const res = await resetHeroSlidesAction();
    setSaving(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    setSlides([]);
    setDirty(false);
    toast.success("Slaytlar kaldırıldı, sabit banner gösteriliyor");
    router.refresh();
  };

  const renderImageSlot = ({ i, field, label, hint, aspect }: { i: number; field: ImageField; label: string; hint: string; aspect: string }) => {
    const url = slides[i][field];
    const busy = uploading === `${i}-${field}`;
    return (
      <div className="space-y-1.5">
        <span className="text-xs font-semibold text-ink/80">{label}</span>
        <div className={`relative ${aspect} w-full overflow-hidden rounded-xl border border-dashed border-primary/25 bg-primary/5`}>
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-xs text-muted">Görsel yok</span>
          )}
          {busy && (
            <span className="absolute inset-0 flex items-center justify-center bg-white/70">
              <Loader2 className="h-5 w-5 animate-spin text-accent" />
            </span>
          )}
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            disabled={uploading !== null || saving}
            onClick={() => pickImage(i, field)}
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-accent px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-accent/90 disabled:opacity-50"
          >
            <ImagePlus className="h-3.5 w-3.5" /> {url ? "Değiştir" : "Yükle"}
          </button>
          {url && field === "subImage" && (
            <button
              type="button"
              onClick={() => update(i, { subImage: undefined })}
              className="rounded-lg border border-primary/15 p-1.5 text-muted hover:border-red-300 hover:text-red-600"
              title="Küçük görseli kaldır"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <span className="block text-[11px] text-muted">{hint}</span>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <input ref={fileRef} type="file" accept="image/*,.heic,.heif" className="sr-only" onChange={(e) => void onFile(e.target.files)} />

      {/* Üst çubuk */}
      <div className="sticky top-16 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-primary/10 bg-white/95 p-3 shadow-sm backdrop-blur">
        <span className="text-sm text-muted">
          {slides.length === 0 ? "Slayt yok — anasayfada sabit banner görünüyor." : `${slides.length} slayt`}
          {dirty && <span className="ml-2 font-semibold text-amber-600">· Kaydedilmemiş değişiklik var</span>}
        </span>
        <div className="ml-auto flex flex-wrap gap-2">
          <a
            href="/"
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-1.5 rounded-lg border border-primary/15 px-3 py-2 text-xs font-medium hover:border-accent hover:text-accent"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Anasayfayı aç
          </a>
          {initialSlides.length > 0 && (
            <button
              type="button"
              onClick={reset}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg border border-primary/15 px-3 py-2 text-xs font-medium text-muted hover:border-red-300 hover:text-red-600 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Sabit banner&apos;a dön
            </button>
          )}
          <button
            type="button"
            onClick={save}
            disabled={saving || uploading !== null || slides.length === 0 || !dirty}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-accent/90 disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Kaydet ve Yayınla
          </button>
        </div>
      </div>

      {slides.map((s, i) => {
        const [bg1, bg2] = bgColors(s.bgClass);
        return (
          <section key={s.id} className="rounded-2xl border border-primary/10 bg-white p-5 shadow-2xs">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="font-serif text-xl font-bold" style={{ color: s.accentColor ?? "#233b2e" }}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <h2 className="flex-1 truncate font-semibold">{s.tabLabel || s.titleHighlight || "Yeni slayt"}</h2>
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="rounded-lg border border-primary/15 p-1.5 hover:border-accent disabled:opacity-30" title="Yukarı taşı">
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === slides.length - 1} className="rounded-lg border border-primary/15 p-1.5 hover:border-accent disabled:opacity-30" title="Aşağı taşı">
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => remove(i)} className="rounded-lg border border-primary/15 p-1.5 text-muted hover:border-red-300 hover:text-red-600" title="Slaytı sil">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Sekme adı" hint="Banner altındaki sekmede görünür (kısa tutun).">
                  <input className={inputCls} value={s.tabLabel} maxLength={40} onChange={(e) => update(i, { tabLabel: e.target.value })} />
                </Field>
                <Field label="Sekme alt yazısı">
                  <input className={inputCls} value={s.tabSub} maxLength={80} onChange={(e) => update(i, { tabSub: e.target.value })} />
                </Field>
                <Field label="Üst etiket" hint="Başlığın üstündeki küçük büyük harfli yazı.">
                  <input className={inputCls} value={s.eyebrow} maxLength={80} onChange={(e) => update(i, { eyebrow: e.target.value })} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Başlık (düz)">
                    <input className={inputCls} value={s.titleStart} maxLength={120} onChange={(e) => update(i, { titleStart: e.target.value })} />
                  </Field>
                  <Field label="Başlık (turuncu)">
                    <input className={inputCls} value={s.titleHighlight} maxLength={120} onChange={(e) => update(i, { titleHighlight: e.target.value })} />
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Field label="Açıklama">
                    <textarea className={`${inputCls} min-h-[70px]`} value={s.description} maxLength={600} onChange={(e) => update(i, { description: e.target.value })} />
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Field label="Özellik maddeleri" hint="Her satıra bir madde (en fazla 6). Tik işaretiyle listelenir.">
                    <textarea
                      className={`${inputCls} min-h-[70px]`}
                      value={s.specs.join("\n")}
                      onChange={(e) => update(i, { specs: e.target.value.split("\n").slice(0, 6) })}
                    />
                  </Field>
                </div>
                <Field label="Ana buton yazısı">
                  <input
                    className={inputCls}
                    value={s.primaryCta.label}
                    maxLength={60}
                    onChange={(e) => update(i, { primaryCta: { ...s.primaryCta, label: e.target.value } })}
                  />
                </Field>
                <Field label="Ana buton bağlantısı" hint="Örn. /kategori/yapay-agac veya /#urunler">
                  <input
                    className={inputCls}
                    value={s.primaryCta.href}
                    onChange={(e) => update(i, { primaryCta: { ...s.primaryCta, href: e.target.value } })}
                  />
                </Field>
                <Field label="İkinci buton yazısı (isteğe bağlı)">
                  <input
                    className={inputCls}
                    value={s.secondaryCta?.label ?? ""}
                    maxLength={60}
                    onChange={(e) => update(i, { secondaryCta: { label: e.target.value, href: s.secondaryCta?.href ?? "" } })}
                  />
                </Field>
                <Field label="İkinci buton bağlantısı">
                  <input
                    className={inputCls}
                    value={s.secondaryCta?.href ?? ""}
                    onChange={(e) => update(i, { secondaryCta: { label: s.secondaryCta?.label ?? "", href: e.target.value } })}
                  />
                </Field>
                <div className="flex flex-wrap items-end gap-4 sm:col-span-2">
                  <Field label="Vurgu rengi">
                    <input type="color" className="h-9 w-14 cursor-pointer rounded border border-primary/15" value={s.accentColor ?? "#233b2e"} onChange={(e) => update(i, { accentColor: e.target.value })} />
                  </Field>
                  <Field label="Arka plan (geçiş)">
                    <span className="flex gap-1.5">
                      <input type="color" className="h-9 w-14 cursor-pointer rounded border border-primary/15" value={bg1} onChange={(e) => update(i, { bgClass: `from-[${e.target.value}] to-[${bg2}]` })} />
                      <input type="color" className="h-9 w-14 cursor-pointer rounded border border-primary/15" value={bg2} onChange={(e) => update(i, { bgClass: `from-[${bg1}] to-[${e.target.value}]` })} />
                    </span>
                  </Field>
                  <span className="h-9 flex-1 rounded-lg border border-primary/10" style={{ background: `linear-gradient(135deg, ${bg1}, ${bg2})` }} />
                </div>
                {s.spotlightProduct && (
                  <div className="flex items-center gap-2 rounded-xl border border-primary/10 bg-primary/5 p-2.5 text-xs sm:col-span-2">
                    <span className="flex-1">
                      Bu slaytta öne çıkan ürün kartı var: <b>{s.spotlightProduct.name}</b>. Fiyatı ürünün güncel fiyatından otomatik
                      alınır; ürün pasifse kart gizlenir.
                    </span>
                    <button type="button" onClick={() => update(i, { spotlightProduct: undefined })} className="rounded-lg border border-primary/15 px-2 py-1 hover:border-red-300 hover:text-red-600">
                      Kartı kaldır
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {renderImageSlot({ i, field: "mainImage", label: "Ana görsel (zorunlu)", hint: "Yatay, 4:3 oranında; en az 1200px genişlik önerilir.", aspect: "aspect-[4/3]" })}
                <Field label="Ana görsel açıklaması (alt metin)">
                  <input className={inputCls} value={s.mainImageAlt ?? ""} maxLength={160} onChange={(e) => update(i, { mainImageAlt: e.target.value })} />
                </Field>
                <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-3">
                  {renderImageSlot({ i, field: "subImage", label: "Küçük görsel", hint: "Dikey 3:4, isteğe bağlı.", aspect: "aspect-[3/4]" })}
                  <div className="space-y-3 pt-5">
                    <Field label="Küçük görsel yazısı">
                      <input className={inputCls} value={s.subCaption ?? ""} maxLength={60} onChange={(e) => update(i, { subCaption: e.target.value })} />
                    </Field>
                    <Field label="Küçük görsel alt metni">
                      <input className={inputCls} value={s.subImageAlt ?? ""} maxLength={160} onChange={(e) => update(i, { subImageAlt: e.target.value })} />
                    </Field>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      })}

      <button
        type="button"
        onClick={add}
        disabled={slides.length >= MAX_SLIDES}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/20 p-5 text-sm font-semibold text-muted hover:border-accent hover:text-accent disabled:opacity-40"
      >
        <Plus className="h-4 w-4" /> {slides.length >= MAX_SLIDES ? `En fazla ${MAX_SLIDES} slayt` : "Yeni slayt ekle"}
      </button>
    </div>
  );
}
