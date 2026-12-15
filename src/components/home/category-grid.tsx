"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import type { Category } from "@prisma/client";

const iconMap: Record<string, string> = {
  "yapay-cicek": "🌸",
  "yapay-agac": "🌳",
  "demet-cicek": "💐",
  "gelin-buketi": "👰",
  "kuru-cicek": "🌾",
  "sarmasik": "🌿",
  "dikey-bahce": "🧱",
  "saksi": "🪴",
  "yapay-guller": "🌹",
  "dev-cicekler": "🌺",
  "yapay-duvar-panelleri": "🟫",
};

export function CategoryGrid({ categories }: { categories: Category[] }) {
  return (
    <section className="cv-auto [--cv-h:360px] mx-auto max-w-7xl px-4 pt-8 pb-4 lg:px-8">
      {/* Yuvarlak ikon vitrini — wrap, ortalanmış */}
      <div className="flex flex-wrap justify-center gap-5 sm:gap-7 lg:gap-10">
          {categories.map((cat, i) => (
            <div
              key={cat.id}
              data-index={i}
              className="shrink-0"
            >
              <Link href={`/kategori/${cat.slug}`} className="group flex flex-col items-center gap-2">
                {/* Yuvarlak ikon */}
                <div className="relative h-16 w-16 overflow-hidden rounded-full ring-2 ring-primary/10 transition-all duration-500 group-hover:ring-accent/50 group-hover:scale-110 sm:h-20 sm:w-20 lg:h-24 lg:w-24">
                  {cat.image ? (
                    <Image
                      src={cat.image}
                      alt={cat.name}
                      fill
                      sizes="96px"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-125"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-primary/10 text-2xl sm:text-3xl">
                      {iconMap[cat.slug] ?? "🌿"}
                    </div>
                  )}
                  {/* Gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/40 to-transparent opacity-60 transition-opacity group-hover:opacity-40" />
                </div>

                {/* İsim */}
                <div className="text-center">
                  <h3 className="font-serif text-[11px] font-semibold transition-colors group-hover:text-primary sm:text-xs lg:text-sm">
                    {cat.name}
                  </h3>
                </div>
              </Link>
            </div>
          ))}
      </div>
    </section>
  );
}
