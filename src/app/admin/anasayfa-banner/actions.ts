"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import type { HeroSlide } from "@/components/home/hero-slider";

const KEY = "hero_slides_json";
const MAX_SLIDES = 5; // "use server" dosyası yalnızca async fonksiyon dışa aktarabilir; editördeki sınırla aynı

const str = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const HEX_RE = /^#[0-9a-fA-F]{3,8}$/;

/** Site içi adres ("/..." veya "#...") ya da https bağlantısı kabul edilir. */
function safeHref(v: unknown): string {
  const s = str(v, 500);
  if (s.startsWith("/") && !s.startsWith("//")) return s;
  if (s.startsWith("#")) return s;
  if (/^https:\/\/[^\s]+$/i.test(s)) return s;
  return "";
}

/** Görseller yalnızca site içinden (/hero/..., /products/...) gelir: next/image dış adresleri açmaz. */
function safeImage(v: unknown): string {
  const s = str(v, 500);
  return s.startsWith("/") && !s.startsWith("//") && !/\s/.test(s) ? s : "";
}

function cleanSlide(raw: Partial<HeroSlide>, i: number): HeroSlide | string {
  const n = i + 1;
  const mainImage = safeImage(raw.mainImage);
  if (!mainImage) return `${n}. slaytın ana görseli yok.`;
  const primaryHref = safeHref(raw.primaryCta?.href);
  const primaryLabel = str(raw.primaryCta?.label, 60);
  if (!primaryLabel || !primaryHref) return `${n}. slaytın ana buton yazısı veya bağlantısı eksik/geçersiz.`;
  const titleStart = str(raw.titleStart, 120);
  const titleHighlight = str(raw.titleHighlight, 120);
  if (!titleStart && !titleHighlight) return `${n}. slaytın başlığı boş.`;

  const secondaryLabel = str(raw.secondaryCta?.label, 60);
  const secondaryHref = safeHref(raw.secondaryCta?.href);
  const accent = str(raw.accentColor, 9);
  const bgColors = (str(raw.bgClass, 200).match(/#[0-9a-fA-F]{3,8}/g) ?? []).slice(0, 3);
  const subImage = safeImage(raw.subImage);

  const slide: HeroSlide = {
    id: str(raw.id, 64) || `slide-${Date.now().toString(36)}-${n}`,
    number: String(n).padStart(2, "0"),
    tabLabel: str(raw.tabLabel, 40) || titleHighlight || `Slayt ${n}`,
    tabSub: str(raw.tabSub, 80),
    eyebrow: str(raw.eyebrow, 80),
    titleStart,
    titleHighlight,
    description: str(raw.description, 600),
    specs: (Array.isArray(raw.specs) ? raw.specs : []).map((s) => str(s, 60)).filter(Boolean).slice(0, 6),
    primaryCta: { label: primaryLabel, href: primaryHref },
    mainImage,
    mainImageAlt: str(raw.mainImageAlt, 160) || undefined,
  };
  if (secondaryLabel && secondaryHref) slide.secondaryCta = { label: secondaryLabel, href: secondaryHref };
  if (HEX_RE.test(accent)) slide.accentColor = accent;
  if (bgColors.length >= 2) slide.bgClass = `bg-gradient-to-br ${bgColors.map((c, k) => `${k === 0 ? "from" : k === bgColors.length - 1 ? "to" : "via"}-[${c}]`).join(" ")}`;
  if (subImage) {
    slide.subImage = subImage;
    slide.subImageAlt = str(raw.subImageAlt, 160) || undefined;
    slide.subCaption = str(raw.subCaption, 60) || undefined;
  }
  // Öne çıkan ürün kartı bu ekrandan düzenlenmez; varsa olduğu gibi korunur (ya da kaldırılır).
  const sp = raw.spotlightProduct;
  if (sp && safeImage(sp.image) && safeHref(sp.href) && str(sp.name)) {
    slide.spotlightProduct = {
      badge: str(sp.badge, 30),
      name: str(sp.name, 120),
      meta: str(sp.meta, 120),
      price: str(sp.price, 30),
      image: safeImage(sp.image),
      href: safeHref(sp.href),
    };
  }
  return slide;
}

export async function saveHeroSlidesAction(input: Partial<HeroSlide>[]): Promise<{ ok?: boolean; error?: string }> {
  try {
    await requireAdmin();
  } catch {
    return { error: "Yetkisiz işlem." };
  }
  if (!Array.isArray(input) || input.length === 0) return { error: "En az bir slayt olmalı." };
  if (input.length > MAX_SLIDES) return { error: `En fazla ${MAX_SLIDES} slayt eklenebilir.` };

  const slides: HeroSlide[] = [];
  for (let i = 0; i < input.length; i++) {
    const res = cleanSlide(input[i] ?? {}, i);
    if (typeof res === "string") return { error: res };
    slides.push(res);
  }

  const value = JSON.stringify(slides);
  await prisma.setting.upsert({ where: { key: KEY }, update: { value }, create: { key: KEY, value } });
  revalidatePath("/");
  revalidatePath("/admin/anasayfa-banner");
  return { ok: true };
}

/** Slaytları kaldırır: anasayfa sabit (koyu) banner tasarımına döner. */
export async function resetHeroSlidesAction(): Promise<{ ok?: boolean; error?: string }> {
  try {
    await requireAdmin();
  } catch {
    return { error: "Yetkisiz işlem." };
  }
  await prisma.setting.deleteMany({ where: { key: KEY } });
  revalidatePath("/");
  revalidatePath("/admin/anasayfa-banner");
  return { ok: true };
}
