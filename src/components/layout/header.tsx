"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import {
  Menu,
  ShoppingBag,
  Search,
  X,
  ChevronRight,
  Phone,
  MessageCircle,
  Sparkles,
  Trees,
  Flower2,
  Sprout,
  Leaf,
  Package,
  ArrowUpRight,
  Building2,
  Crown,
  type LucideIcon,
} from "lucide-react";
import { useCart } from "@/stores/cart";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/shared/brand-logo";
import { SearchBar } from "@/components/layout/search-bar";
import type { HeaderNavItem } from "@/lib/header-nav";

const ICON_BY_SLUG: Record<string, LucideIcon> = {
  "yapay-agac": Trees,
  "saksisiz-agac": Trees,
  "yapay-cicek": Flower2,
  "dev-cicekler": Sparkles,
  "yesil-bitkiler": Leaf,
  "kaktus-sukulent": Sprout,
  saksi: Package,
};

function iconFor(slug: string): LucideIcon {
  if (ICON_BY_SLUG[slug]) return ICON_BY_SLUG[slug];
  if (/(^|-)tac(lar)?(-|$)/.test(slug)) return Crown;
  return Sparkles;
}

const B2B_SITE_URL = "https://dikeyyapaybahce.com/";

export function Header({ navItems = [] }: { navItems?: HeaderNavItem[] }) {
  const categoryNavItems = navItems.map((item) => ({ ...item, icon: iconFor(item.slug) }));
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const count = useCart((s) => s.items.reduce((a, i) => a + i.quantity, 0));
  const toggleCart = useCart((s) => s.toggleCart);

  useEffect(() => {
    setMobileOpen(false);
    setMobileSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
      {/* Announcement bar */}
      <div className="bg-[#1e2426] text-white border-b border-accent/30 overflow-hidden">
        <p className="py-2 text-center text-[11px] font-semibold tracking-wide sm:hidden">
          Ücretsiz kargo · 14 gün iade · 12 taksit
        </p>
        <div className="hidden whitespace-nowrap marquee py-2 text-xs font-medium tracking-wide sm:flex">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="flex items-center gap-8 px-4">
              <span>🚚 Tüm Ürünlerde Türkiye Geneli Ücretsiz Kargo</span>
              <span>⚡ İstanbul 1-3, Diğer İller 2-5 İş Gününde Teslim</span>
              <span>🔒 iyzico 3D Secure Güvenli Ödeme ve 12 Taksit İmkanı</span>
              <span className="text-accent-light">✦ Doğal Gövdeli ve Gerçek Dokulu Koleksiyon</span>
              <span>🚚 Tüm Ürünlerde Türkiye Geneli Ücretsiz Kargo</span>
              <span>⚡ İstanbul 1-3, Diğer İller 2-5 İş Gününde Teslim</span>
              <span>🔒 iyzico 3D Secure Güvenli Ödeme ve 12 Taksit İmkanı</span>
              <span className="text-accent-light">✦ Doğal Gövdeli ve Gerçek Dokulu Koleksiyon</span>
            </div>
          ))}
        </div>
      </div>

      {/* Ana header */}
      <header className="sticky top-0 z-40 border-b border-primary/10 bg-white/95 backdrop-blur-md shadow-xs">
        <div className="mx-auto flex h-18 sm:h-20 max-w-7xl items-center justify-between gap-3 px-3.5 sm:px-4 lg:px-8">
          {/* Logo */}
          <Link
            href="/"
            aria-label="Çiçek Yapay Ana Sayfa"
            className="flex items-center shrink-0 pr-2 xl:pr-5 xl:border-r xl:border-primary/10 py-1 z-50"
          >
            <BrandLogo variant="light" size="md" />
          </Link>

          {/* Masaüstü Arama Çubuğu (Ürün veya kategori ara) — üst satırda ortada, esnek genişlik */}
          <div className="hidden md:block min-w-0 flex-1 max-w-xl">
            <SearchBar />
          </div>

          {/* Sağ Aksiyonlar: Kurumsal & Yüksek Metraj Dikey Bahçe Yönlendirmesi + Mobil Arama + Sepet */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <a
              href={B2B_SITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group hidden lg:inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-accent/40 bg-[#1e2426] px-3.5 py-2 text-xs font-medium text-white shadow-sm transition-all hover:bg-accent hover:border-accent hover:shadow-md"
              title="İşletme ve yüksek metraj dikey bahçe projeleri için kurumsal sitemiz"
            >
              <Building2 className="h-3.5 w-3.5 text-accent group-hover:text-white shrink-0" />
              <span>Dikey Bahçe Projeleri</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-accent group-hover:text-white transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
            </a>

            {/* Mobil Arama Aç/Kapat Butonu */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileSearchOpen((v) => !v)}
              className="md:hidden h-10 w-10 rounded-full hover:bg-accent/10"
              aria-label="Ürün Ara"
            >
              {mobileSearchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={toggleCart}
              className="relative h-10 w-10 rounded-full hover:bg-accent/10"
              aria-label="Sepet"
              id="cart-button"
            >
              <ShoppingBag className="h-5 w-5" />
              {count > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-white">
                  {count}
                </span>
              )}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="xl:hidden h-10 w-10 rounded-full border border-primary/15 bg-white/60"
              onClick={() => setMobileOpen(true)}
              aria-label="Menüyü Aç"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Kategori menüsü — masaüstünde ayrı satır: kategori sayısı ne olursa olsun üst satır taşmaz */}
        <nav aria-label="Kategoriler" className="hidden xl:block border-t border-primary/8">
          <div className="mx-auto flex max-w-7xl items-center justify-center gap-1 overflow-x-auto whitespace-nowrap px-8 py-1.5 no-scrollbar">
            {categoryNavItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-all",
                    active
                      ? "bg-accent text-white shadow-sm"
                      : "text-ink/85 hover:bg-accent/10 hover:text-accent"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}

            <Link
              href="/blog"
              className={cn(
                "shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-all",
                pathname.startsWith("/blog")
                  ? "bg-accent text-white"
                  : "text-ink/75 hover:bg-accent/10 hover:text-accent"
              )}
            >
              Blog
            </Link>

            <Link
              href="/iletisim"
              className={cn(
                "shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-all",
                pathname === "/iletisim"
                  ? "bg-accent text-white"
                  : "text-ink/75 hover:bg-accent/10 hover:text-accent"
              )}
            >
              İletişim
            </Link>
          </div>
        </nav>

        {/* Mobil Açılır Arama Çubuğu */}
        {mobileSearchOpen && (
          <div className="md:hidden border-t border-primary/10 bg-white px-3.5 py-2.5">
            <SearchBar
              autoFocus
              onNavigate={() => setMobileSearchOpen(false)}
            />
          </div>
        )}
      </header>

      {/* Mobil Yan Çekmece Menü — P2-10: overflow-hidden ile mobilde yatay taşma önlenir */}
      <div
        className={cn(
          "fixed inset-0 z-50 overflow-hidden xl:hidden transition-all duration-300",
          mobileOpen ? "visible pointer-events-auto" : "invisible pointer-events-none"
        )}
        aria-hidden={!mobileOpen}
      >
        {/* Karartma Arka Planı */}
        <div
          onClick={() => setMobileOpen(false)}
          className={cn(
            "absolute inset-0 bg-ink/60 backdrop-blur-xs transition-opacity duration-300",
            mobileOpen ? "opacity-100" : "opacity-0"
          )}
        />

        {/* Çekmece Paneli */}
        <div
          className={cn(
            "absolute right-0 top-0 flex h-full w-[88%] max-w-sm flex-col bg-cream shadow-2xl transition-transform duration-300 ease-out",
            mobileOpen ? "translate-x-0" : "translate-x-full"
          )}
        >
          {/* Çekmece Üst Başlık */}
          <div className="flex items-center justify-between border-b border-primary/10 px-5 py-4">
            <BrandLogo variant="light" size="sm" showTagline={false} />
            <button
              onClick={() => setMobileOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-primary/15 bg-white/70 text-ink transition-colors hover:bg-primary hover:text-cream"
              aria-label="Menüyü Kapat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Çekmece İçeriği */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
            {/* Çekmece İçi Arama Çubuğu */}
            <div>
              <SearchBar onNavigate={() => setMobileOpen(false)} />
            </div>

            {/* Kategoriler */}
            <div>
              <p className="px-2 mb-2.5 text-[10px] font-bold uppercase tracking-[0.2em] text-muted">
                Ürün Kategorileri
              </p>
              <div className="space-y-1.5">
                {categoryNavItems.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-3.5 rounded-2xl p-3 transition-all",
                        active
                          ? "bg-accent text-white shadow-sm"
                          : "bg-cream-dark text-ink hover:bg-accent/5 border border-primary/8"
                      )}
                    >
                      <div
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                          active ? "bg-white/20 text-white" : "bg-accent/10 text-accent"
                        )}
                      >
                        <item.icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold leading-tight">{item.label}</div>
                        <div
                          className={cn(
                            "mt-0.5 truncate text-[11px]",
                            active ? "text-white/85" : "text-muted"
                          )}
                        >
                          {item.desc}
                        </div>
                      </div>
                      <ChevronRight
                        className={cn("h-4 w-4 shrink-0", active ? "text-white" : "text-muted")}
                      />
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* İşletme & Yüksek Metraj Dikey Bahçe Yönlendirme Kartı */}
            <div className="rounded-2xl border border-accent/30 bg-gradient-to-br from-[#1b2123] to-[#14181a] p-4 text-white shadow-lg">
              <div className="flex items-center gap-2 text-xs font-semibold text-accent">
                <Building2 className="h-4 w-4" />
                <span>İşletme ve Kurumsal Projeler</span>
              </div>
              <p className="mt-1.5 font-serif text-base font-semibold leading-snug">
                Dikey Yapay Bahçe ve Yosun Duvar Uygulamaları
              </p>
              <p className="mt-1 text-xs leading-relaxed text-white/75">
                Otel, ofis, restoran, AVM ve kurumsal mekanlarda yüksek metrajlı dikey bahçe projeleri için kurumsal sitemizi ziyaret edin.
              </p>
              <a
                href={B2B_SITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileOpen(false)}
                className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-xs font-bold text-white transition-transform active:scale-98"
              >
                dikeyyapaybahce.com&apos;a Git
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>

            {/* Hızlı Bağlantılar */}
            <div className="grid grid-cols-3 gap-2">
              <Link
                href="/hakkimizda"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center rounded-xl border border-primary/10 bg-white/60 p-3 text-xs font-semibold text-ink/85 hover:bg-white"
              >
                Hakkımızda
              </Link>
              <Link
                href="/blog"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center rounded-xl border border-primary/10 bg-white/60 p-3 text-xs font-semibold text-ink/85 hover:bg-white"
              >
                Blog
              </Link>
              <Link
                href="/iletisim"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center rounded-xl border border-primary/10 bg-white/60 p-3 text-xs font-semibold text-ink/85 hover:bg-white"
              >
                İletişim
              </Link>
            </div>
          </div>

          {/* Çekmece Alt Hızlı İletişim */}
          <div className="border-t border-primary/10 bg-white/60 p-4">
            <div className="grid grid-cols-2 gap-2.5">
              <a
                href="tel:+905078846603"
                className="flex items-center justify-center gap-2 rounded-xl border border-primary/15 bg-white py-2.5 text-xs font-semibold text-ink transition-colors hover:bg-primary/5"
              >
                <Phone className="h-4 w-4 text-primary" />
                Hemen Ara
              </a>
              <a
                href="https://wa.me/905078846603"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] py-2.5 text-xs font-semibold text-white shadow-sm"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
