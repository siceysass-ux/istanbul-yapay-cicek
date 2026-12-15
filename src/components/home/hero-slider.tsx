"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, ChevronLeft, ChevronRight } from "lucide-react";

export interface HeroSlide {
  id: string;
  number: string;
  tabLabel: string;
  tabSub: string;
  eyebrow: string;
  titleStart: string;
  titleHighlight: string;
  description: string;
  specs: string[];
  primaryCta: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  bgClass?: string;
  accentColor?: string;
  mainImage: string;
  mainImageAlt?: string;
  subImage?: string;
  subImageAlt?: string;
  subCaption?: string;
  spotlightProduct?: { badge: string; name: string; meta: string; price: string; image: string; href: string };
}

const INTERVAL = 7000;

function gradientOf(bgClass?: string) {
  const colors = bgClass?.match(/#[0-9a-fA-F]{3,8}/g) ?? [];
  return colors.length >= 2 ? `linear-gradient(135deg, ${colors.join(", ")})` : "linear-gradient(135deg, #f6f3ec, #eae4d7)";
}

export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const slide = slides[index];
  const accent = slide.accentColor ?? "#233b2e";
  const go = useCallback((i: number) => setIndex((i + slides.length) % slides.length), [slides.length]);

  useEffect(() => {
    if (paused || slides.length < 2) return;
    const t = setTimeout(() => go(index + 1), INTERVAL);
    return () => clearTimeout(t);
  }, [index, paused, go, slides.length]);

  return (
    <section
      className="relative overflow-hidden transition-[background] duration-700"
      style={{ background: gradientOf(slide.bgClass) }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
    >
      <div className="relative mx-auto max-w-7xl px-4 pt-7 pb-4 sm:pt-10 lg:px-8 lg:pt-12">
        {/* initial={false}: ilk slayt sunucudan görünür gelir (LCP), animasyon yalnızca slayt değişince */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={slide.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="grid items-center gap-7 lg:grid-cols-12 lg:gap-10"
          >
            {/* Metin */}
            <div className="space-y-4 sm:space-y-5 lg:col-span-6">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] sm:text-xs" style={{ color: accent }}>
                {slide.eyebrow}
              </p>
              {index === 0 ? (
                <h1 className="font-serif text-[28px] font-bold leading-[1.12] tracking-tight text-ink sm:text-4xl lg:text-[46px] text-balance">
                  {slide.titleStart} <span className="text-accent">{slide.titleHighlight}</span>
                </h1>
              ) : (
                <h2 className="font-serif text-[28px] font-bold leading-[1.12] tracking-tight text-ink sm:text-4xl lg:text-[46px] text-balance">
                  {slide.titleStart} <span className="text-accent">{slide.titleHighlight}</span>
                </h2>
              )}
              <p className="max-w-xl text-sm leading-relaxed text-ink/70 sm:text-base">{slide.description}</p>
              <ul className="flex flex-wrap gap-x-4 gap-y-2">
                {slide.specs.map((s) => (
                  <li key={s} className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink/80 sm:text-sm">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full text-white" style={{ background: accent }}>
                      <Check className="h-3 w-3" />
                    </span>
                    {s}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href={slide.primaryCta.href}
                  className="group inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-bold text-white shadow-lg shadow-accent/25 transition-colors hover:bg-[#d9560b]"
                >
                  {slide.primaryCta.label}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
                {slide.secondaryCta && (
                  <Link
                    href={slide.secondaryCta.href}
                    className="inline-flex items-center gap-2 rounded-full border px-6 py-3 text-sm font-semibold transition-colors hover:bg-white/60"
                    style={{ borderColor: `${accent}55`, color: accent }}
                  >
                    {slide.secondaryCta.label}
                  </Link>
                )}
              </div>
            </div>

            {/* Görseller */}
            <div className="relative lg:col-span-6">
              <div className="relative ml-auto aspect-[4/3] w-full overflow-hidden rounded-3xl shadow-[0_24px_50px_rgba(30,36,38,0.18)] sm:w-[88%]">
                <Image
                  src={slide.mainImage}
                  alt={slide.mainImageAlt ?? slide.titleHighlight}
                  fill
                  priority={index === 0}
                  sizes="(max-width: 1024px) 100vw, 600px"
                  className="object-cover"
                />
              </div>

              {slide.subImage && (
                <div className="absolute -bottom-4 left-0 hidden w-[34%] overflow-hidden rounded-2xl border-4 border-white bg-white shadow-xl sm:block">
                  <div className="relative aspect-[3/4]">
                    <Image src={slide.subImage} alt={slide.subImageAlt ?? ""} fill sizes="220px" className="object-cover" />
                  </div>
                  {slide.subCaption && (
                    <p className="px-2 py-1.5 text-center text-[10px] font-bold uppercase tracking-wider" style={{ color: accent }}>
                      {slide.subCaption}
                    </p>
                  )}
                </div>
              )}

              {slide.spotlightProduct && (
                <Link
                  href={slide.spotlightProduct.href}
                  className="group absolute right-3 top-3 flex w-[58%] max-w-[270px] items-center gap-2.5 rounded-2xl bg-white/95 p-2 shadow-xl backdrop-blur transition-transform hover:-translate-y-0.5 sm:right-4 sm:top-4"
                >
                  <span className="relative h-16 w-12 shrink-0 overflow-hidden rounded-xl bg-[#f4f3ef]">
                    <Image src={slide.spotlightProduct.image} alt={slide.spotlightProduct.name} fill sizes="48px" className="object-cover" />
                  </span>
                  <span className="min-w-0">
                    <span className="inline-block rounded-full px-2 py-0.5 text-[9px] font-bold tracking-wider text-white" style={{ background: accent }}>
                      {slide.spotlightProduct.badge}
                    </span>
                    <span className="mt-0.5 block truncate text-xs font-semibold text-ink">{slide.spotlightProduct.name}</span>
                    <span className="block truncate text-[10px] text-muted">{slide.spotlightProduct.meta}</span>
                    <span className="font-price text-sm font-extrabold text-accent">{slide.spotlightProduct.price}</span>
                  </span>
                </Link>
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Sekmeler */}
        <div className="relative mt-9 flex items-stretch gap-2 sm:mt-12">
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Önceki"
            className="hidden h-auto w-10 shrink-0 items-center justify-center rounded-xl bg-white/70 text-ink shadow-sm hover:bg-white sm:flex"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="grid flex-1 gap-2" style={{ gridTemplateColumns: `repeat(${slides.length}, minmax(0, 1fr))` }}>
            {slides.map((s, i) => {
              const active = i === index;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => go(i)}
                  aria-current={active}
                  className={`relative overflow-hidden rounded-xl px-2 py-2.5 text-left transition-all sm:px-4 sm:py-3 ${
                    active ? "bg-white shadow-md" : "bg-white/45 hover:bg-white/70"
                  }`}
                >
                  <span className="flex items-baseline gap-2">
                    <span className="font-serif text-base font-bold sm:text-xl" style={{ color: active ? s.accentColor : "#9aa0a0" }}>
                      {s.number}
                    </span>
                    <span className="truncate text-[11px] font-bold text-ink sm:text-sm">{s.tabLabel}</span>
                  </span>
                  <span className="mt-0.5 hidden truncate text-[11px] text-muted md:block">{s.tabSub}</span>
                  {active &&
                    (paused ? (
                      <span className="absolute bottom-0 left-0 h-[3px] w-full bg-accent/40" />
                    ) : (
                      <motion.span
                        key={`${s.id}-${index}`}
                        className="absolute bottom-0 left-0 h-[3px] bg-accent"
                        initial={{ width: "0%" }}
                        animate={{ width: "100%" }}
                        transition={{ duration: INTERVAL / 1000, ease: "linear" }}
                      />
                    ))}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Sonraki"
            className="hidden h-auto w-10 shrink-0 items-center justify-center rounded-xl bg-white/70 text-ink shadow-sm hover:bg-white sm:flex"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </section>
  );
}
