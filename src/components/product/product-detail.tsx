"use client";

import { useState, useEffect, useRef } from "react";
import {
  ShoppingBag,
  Heart,
  Minus,
  Plus,
  Check,
  MessageCircle,
  Building2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useCart } from "@/stores/cart";
import { trackViewItem, trackAddToCart, trackWhatsAppClick } from "@/lib/analytics";
import { formatPrice, cn } from "@/lib/utils";
import { ProductReviews, Stars } from "@/components/product/product-reviews";
import { TrustSeals } from "@/components/marketing/trust-seals";
import type { ProductWithRelations } from "@/lib/types";

export function ProductDetail({
  product,
  onVariantImageChange,
}: {
  product: ProductWithRelations;
  onVariantImageChange?: (url: string | null) => void;
}) {
  const [quantity, setQuantity] = useState(1);
  const [tab, setTab] = useState("description");
  const openReviews = () => {
    setTab("reviews");
    requestAnimationFrame(() => document.getElementById("urun-sekmeler")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  // /urun/x#yorumlar bağlantısı yorumlar sekmesini açar
  useEffect(() => {
    if (window.location.hash === "#yorumlar") openReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const buyRowRef = useRef<HTMLDivElement>(null);
  const [showSticky, setShowSticky] = useState(false);

  useEffect(() => {
    const el = buyRowRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowSticky(!e.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (showSticky) document.body.dataset.stickyCart = "1";
    else delete document.body.dataset.stickyCart;
    return () => {
      delete document.body.dataset.stickyCart;
    };
  }, [showSticky]);

  // Varyant tiplerini grupla
  const variantGroups = product.variants.reduce<Record<string, typeof product.variants>>((acc, v) => {
    if (!acc[v.type]) acc[v.type] = [];
    acc[v.type].push(v);
    return acc;
  }, {});

  // Varsayılan olarak her grubun ilk seçeneğini seçili getir
  const initialSelected: Record<string, string> = {};
  for (const [type, list] of Object.entries(variantGroups)) {
    if (list[0]) initialSelected[type] = list[0].name;
  }

  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>(initialSelected);
  const addItem = useCart((s) => s.addItem);

  const price = product.discountPrice ?? product.basePrice;

  // Her varyant grubundan seçili olan varyant nesnelerini bul
  const selectedVariantObjs = Object.entries(selectedVariants)
    .map(([type, name]) => product.variants.find((v) => v.type === type && v.name === name))
    .filter((v): v is NonNullable<typeof v> => Boolean(v));

  const primarySelectedVariant = selectedVariantObjs[0];
  const selectedImage = [...selectedVariantObjs].reverse().find((v) => v.image)?.image ?? null;

  useEffect(() => {
    onVariantImageChange?.(selectedImage);
  }, [selectedImage, onVariantImageChange]);
  const variantPriceDelta = selectedVariantObjs.reduce((sum, v) => sum + (v.priceDelta ?? 0), 0);
  const finalPrice = Math.max(0, price + variantPriceDelta);
  const variantStock =
    selectedVariantObjs.length > 0
      ? Math.min(...selectedVariantObjs.map((v) => v.stock))
      : product.stock;
  const variantDesc = Object.entries(selectedVariants)
    .map(([type, name]) => `${type === "color" ? "Renk" : type === "size" ? "Boy / Ölçü" : type}: ${name}`)
    .join(" · ");

  useEffect(() => {
    trackViewItem({
      id: product.id,
      name: product.name,
      price: finalPrice,
      category: product.category?.name,
      sku: product.sku,
    });
  }, [product.id, product.name, finalPrice, product.category?.name, product.sku]);

  const handleAddToCart = () => {
    addItem(
      {
        id: product.id,
        variantId: primarySelectedVariant?.id,
        sku: product.sku,
        slug: product.slug,
        name: product.name,
        price: finalPrice,
        basePrice: product.basePrice,
        image: selectedImage ?? product.images[0]?.url ?? "",
        variant: variantDesc || undefined,
        maxStock: variantStock,
      },
      quantity
    );
    trackAddToCart({
      id: product.id,
      sku: product.sku,
      name: product.name,
      price: finalPrice,
      quantity,
    });
    toast.success("Sepete eklendi!", { description: `${quantity} adet ${product.name}` });
  };

  const productUrl = `https://cicekyapay.com/urun/${product.slug}`;
  const whatsappProductMsg = encodeURIComponent(
    `Merhaba, "${product.name}" (${productUrl}) ürünü hakkında bilgi almak istiyorum.`
  );
  const whatsappBulkMsg = encodeURIComponent(
    `Merhaba, "${product.name}" (${productUrl}) ürünü için kurumsal / toplu alım fiyat teklifi almak istiyorum.`
  );

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      {/* İsim (marka etiketi kaldırıldı: tüm ürünler "Çiçek Yapay", gereksiz satır ve boşluk yapıyordu) */}
      <h1 className="font-serif text-xl font-semibold leading-snug sm:text-3xl lg:text-4xl text-balance">
        {product.name}
      </h1>

      {/* Puan: yalnızca onaylı gerçek yorumlardan; tıklayınca yorumlar sekmesi açılır */}
      <button type="button" onClick={openReviews} className="group flex items-center gap-2 text-sm">
        {product.rating > 0 && product.reviewCount > 0 ? (
          <>
            <Stars value={product.rating} />
            <span className="text-muted group-hover:text-ink group-hover:underline">
              {product.rating.toFixed(1)} ({product.reviewCount} yorum)
            </span>
          </>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-muted group-hover:text-accent group-hover:underline">
            <Stars value={0} className="h-3.5 w-3.5" /> İlk yorumu siz yazın
          </span>
        )}
      </button>

      {/* Fiyat */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <span className="font-price text-2xl sm:text-3xl font-extrabold text-ink">{formatPrice(finalPrice)}</span>
        <span className="rounded-full bg-primary/8 px-2.5 py-1 text-[11px] sm:text-xs font-medium text-ink/75">
          KDV Dahil
        </span>
      </div>

      {/* Kısa açıklama */}
      <p className="text-sm sm:text-base text-muted leading-relaxed">{product.shortDesc}</p>

      {/* Stok durumu — P0-8: Yapay kıtlık mesajı kaldırıldı */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm">
        {variantStock > 0 ? (
          <>
            <Check className="h-4 w-4 text-accent shrink-0" />
            <span className="text-ink font-medium">Stokta mevcut</span>
            <span className="text-muted">· İstanbul 1-3, tüm Türkiye 2-5 iş günü teslim</span>
          </>
        ) : (
          <span className="text-red-500 font-medium">Tükendi</span>
        )}
      </div>

      {/* Varyantlar — P2-3: Özel varyasyon başlığı ve fiyat farkı gösterimi */}
      {Object.entries(variantGroups).map(([type, variants]) => {
        const displayType = type === "color" ? "Renk" : type === "size" ? "Boy / Ölçü" : type;
        const hasImages = variants.some((x) => x.image);
        return (
          <div key={type} className="space-y-2">
            <h3 className="text-sm font-medium">
              {displayType}:{" "}
              <span className="text-muted font-semibold">{selectedVariants[type] ?? "Seçiniz"}</span>
            </h3>
            <div
              className={
                hasImages
                  ? "-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0"
                  : "flex flex-wrap gap-2"
              }
            >
              {variants.map((v) => {
                const isSelected = selectedVariants[type] === v.name;
                const optPrice = Math.max(0, price + (v.priceDelta ?? 0));
                const showPriceBadge = variants.some((x) => (x.priceDelta ?? 0) !== 0);
                if (hasImages) {
                  const full = v.image ?? product.images[0]?.url;
                  const thumb = v.image ? v.image.replace(/(\/saksi-\d)\.(jpg|webp)/, "$1-k.$2") : full;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariants((s) => ({ ...s, [type]: v.name }))}
                      aria-pressed={isSelected}
                      className={cn(
                        "group flex w-[92px] shrink-0 flex-col overflow-hidden rounded-xl border-2 bg-white text-left transition-all sm:w-auto sm:min-w-0",
                        isSelected ? "border-accent shadow-sm ring-2 ring-accent/20" : "border-primary/15 hover:border-accent"
                      )}
                    >
                      <span className="relative block aspect-square w-full bg-[#f4f3ef]">
                        {thumb && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumb}
                            alt={v.name}
                            loading="lazy"
                            onError={(e) => {
                              if (full && e.currentTarget.src !== new URL(full, location.href).href) e.currentTarget.src = full;
                            }}
                            className={cn(
                              "absolute inset-0 h-full w-full object-cover",
                              thumb === full && "object-[50%_88%]"
                            )}
                          />
                        )}
                        {isSelected && (
                          <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-white">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                      </span>
                      <span className="px-1.5 py-1.5">
                        <span className="block truncate text-[11px] font-semibold leading-tight text-ink sm:text-xs">{v.name}</span>
                        {showPriceBadge && (
                          <span className="font-price text-[11px] font-bold text-accent">{formatPrice(optPrice)}</span>
                        )}
                      </span>
                    </button>
                  );
                }
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariants((s) => ({ ...s, [type]: v.name }))}
                    className={cn(
                      "rounded-full border px-4 py-2 text-xs sm:text-sm transition-all flex items-center gap-1.5",
                      isSelected
                        ? "border-accent bg-accent text-white font-semibold shadow-xs"
                        : "border-primary/20 bg-white hover:border-accent"
                    )}
                  >
                    <span>{v.name}</span>
                    {showPriceBadge && (
                      <span
                        className={cn(
                          "font-price text-[11px] font-bold",
                          isSelected ? "text-white/90" : "text-accent"
                        )}
                      >
                        ({formatPrice(optPrice)})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Miktar + Sepete ekle */}
      <div ref={buyRowRef} className="flex items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-1 sm:gap-2 rounded-full border border-primary/20 p-1">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="flex h-9 w-8 sm:w-9 items-center justify-center rounded-full hover:bg-primary/5"
            aria-label="Adedi azalt"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-7 sm:w-10 text-center text-sm font-medium">{quantity}</span>
          <button
            type="button"
            onClick={() => setQuantity((q) => q + 1)}
            className="flex h-9 w-8 sm:w-9 items-center justify-center rounded-full hover:bg-primary/5"
            aria-label="Adedi artır"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <Button size="lg" className="flex-1 min-w-0 px-4 text-sm sm:text-base" onClick={handleAddToCart} disabled={variantStock === 0}>
          <ShoppingBag className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" /> <span className="truncate">Sepete Ekle</span>
        </Button>
        <Button
          type="button"
          size="lg"
          variant="outline"
          className="px-3 sm:px-4 shrink-0"
          onClick={() => toast.info("Favorilere eklendi")}
          aria-label="Favorilere ekle"
        >
          <Heart className="h-4 w-4 sm:h-5 sm:w-5" />
        </Button>
      </div>

      {/* Mobil sabit Sepete Ekle çubuğu */}
      {showSticky && (
        <div className="fixed inset-x-0 bottom-16 z-40 border-t border-primary/10 bg-white/95 px-3 py-2 shadow-[0_-6px_20px_rgba(0,0,0,0.08)] backdrop-blur lg:hidden">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] text-muted">{selectedVariants[Object.keys(variantGroups)[0]] ?? product.name}</p>
              <p className="font-price text-lg font-extrabold leading-tight text-ink">{formatPrice(finalPrice)}</p>
            </div>
            <Button size="lg" className="shrink-0 px-5 text-sm" onClick={handleAddToCart} disabled={variantStock === 0}>
              <ShoppingBag className="h-4 w-4" /> Sepete Ekle
            </Button>
          </div>
        </div>
      )}

      {/* P3-2 & P3-3: Ürün Bazlı Hazır Mesajlı WhatsApp + Kurumsal / Toplu Alım Teklif Yolu */}
      <div className="grid gap-3 sm:grid-cols-2">
        <a
          href={`https://wa.me/905078846603?text=${whatsappProductMsg}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackWhatsAppClick(`urun:${product.slug}`)}
          className="flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-4 py-3 text-xs font-bold text-white shadow-sm transition-all hover:brightness-95"
        >
          <MessageCircle className="h-4 w-4 shrink-0" />
          <span>WhatsApp ile Bilgi ve Sipariş</span>
        </a>

        <a
          href={`https://wa.me/905078846603?text=${whatsappBulkMsg}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackWhatsAppClick(`toplu-teklif:${product.slug}`)}
          className="flex items-center justify-center gap-2 rounded-2xl border border-primary/20 bg-cream-dark px-4 py-3 text-xs font-semibold text-ink transition-all hover:border-accent hover:text-accent"
        >
          <Building2 className="h-4 w-4 text-accent shrink-0" />
          <span>Mekanınız İçin Toplu Teklif Alın</span>
        </a>
      </div>
      <p className="text-[11px] text-muted">
        * Otel, ofis, kafe, restoran ve proje alımlarında kurumsal fatura düzenlenir; çoklu adetlerde özel proje iskontosu uygulanır.
      </p>

      {/* Güven rozetleri */}
      <TrustSeals />

      {/* Sekmeler */}
      <Tabs id="urun-sekmeler" value={tab} onValueChange={setTab} className="mt-8 scroll-mt-28">
        <TabsList className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="description">Açıklama</TabsTrigger>
          <TabsTrigger value="specs">Özellikler</TabsTrigger>
          <TabsTrigger value="shipping">Kargo ve İade</TabsTrigger>
          <TabsTrigger value="reviews">Yorumlar ({product.reviews.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="description" className="prose prose-sm max-w-none">
          <p className="text-ink/80 leading-relaxed whitespace-pre-line">
            {product.description
              .split("\n")
              .filter((l) => !/ürün kodu\s*\/\s*grup/i.test(l))
              .join("\n")
              .trim()}
          </p>
        </TabsContent>

        <TabsContent value="specs">
          <ul className="space-y-2 text-sm">
            <li className="flex justify-between border-b border-primary/10 pb-2">
              <span className="text-muted">Stok Kodu (SKU)</span>
              <span className="font-medium">{product.sku}</span>
            </li>
            <li className="flex justify-between border-b border-primary/10 pb-2">
              <span className="text-muted">Marka</span>
              <span className="font-medium">Çiçek Yapay</span>
            </li>
            <li className="flex justify-between border-b border-primary/10 pb-2">
              <span className="text-muted">Fatura Tipi</span>
              <span className="font-medium">Bireysel / Kurumsal E-Fatura</span>
            </li>
          </ul>
        </TabsContent>

        <TabsContent value="shipping">
          <div className="space-y-3 text-sm text-ink/80">
            <p>• Tüm ürünlerimizde Türkiye geneli <strong>kargo ücretsizdir</strong>.</p>
            <p>• Siparişleriniz özenli korumalı ambalajla 1-3 iş günü içinde kargoya teslim edilir.</p>
            <p>• Teslimat süresi İstanbul içi 1-3 iş günü, diğer iller için 2-5 iş günüdür.</p>
            <p>• iyzico 3D Secure güvencesiyle kredi kartına 12 taksite kadar ödeme imkanı sunulmaktadır.</p>
            <p>• Teslimattan itibaren 14 gün içinde gerekçe göstermeden cayma/iade hakkınız bulunmaktadır; ürünü incelemeniz bu hakkı ortadan kaldırmaz.</p>
          </div>
        </TabsContent>

        <TabsContent value="reviews">
          <ProductReviews productId={product.id} reviews={product.reviews} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
