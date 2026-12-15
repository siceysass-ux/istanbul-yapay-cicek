import type { NextConfig } from "next";

/**
 * Eski Shopify ürün/sayfa adreslerinin 301 yönlendirmeleri (Search Console 404 raporu, Aralık 2026).
 * Sorgu parametreleri (?variant=, ?_pos= …) eşleşmeyi etkilemez, hedefe taşınır.
 * DİKKAT: /products/ altındaki ürün görselleri (/products/<klasör>/<dosya>.webp) etkilenmesin diye
 * yedek kural yalnızca TEK parçalı ve nokta içermeyen adresleri yakalar; en sonda kalmalı.
 */
const SHOPIFY_PRODUCT_MAP: [string, string][] = [
  ["yapay-bitki-kutuk-saksida-sikas-chikas-palmiyesi-dogal-gorunumlu-dekoratif-salon-ofis-bitkisi-1", "/urun/dogal-kutuk-saksida-yapay-sikas-cycas-palmiye-bitkisi-palmiye-kutuk-saksili"],
  ["yapay-mor-akasya-mor-salkim-demeti", "/urun/sarkik-mor-salkim-akasya-wisteria-yapay-cicek-demeti-mor-salkim-cicek"],
  ["yapay-simsir-duvar-paneli-dekoratif-panel-40x60", "/urun/dekoratif-yapay-simsir-ve-cim-duvar-paneli-40x60-cm-cim-panel"],
  ["180-cm-yapay-alacali-yaprakli-agac-gercekci-ficus-benjamina-metal-saksili-ev-ofis", "/urun/metal-saksida-dogal-govdeli-alacali-yapay-ficus-benjamina-agaci-ficus-agaci-alacali"],
  ["195-cm-yapay-dev-yaprakli-muz-agaci-tropikal-salon-dekoru-metal-saksili-gercekci", "/urun/metal-saksida-dev-yaprakli-tropikal-yapay-muz-agaci-muz-agaci"],
  ["180-cm-yapay-bambu-dar-yaprakli-agac-gercekci-govde-metal-saksili-ev-dekoru", "/urun/metal-saksida-dogal-govdeli-sarkik-yaprakli-yapay-bambu-ve-sogut-agaci-sarkik-yaprakli-agac-3"],
  ["1-80-m-pembe-bahar-dali-yapay-agac-gercek-gorunumlu-salon-dekorasyonu-:rest([^/]*)", "/urun/dogal-govdeli-pudra-pembe-sarkik-sakura-yapay-agac-180-cm"],
  ["205-cm-buyuk-boy-dekoratif-yapay-zeytin-agaci-gercekci-govde-ve-meyveli-yapraklar", "/urun/dogal-ahsap-govdeli-meyveli-yapay-zeytin-agaci-185-cm"],
  ["yapay-lila-sumbul-70-cm", "/urun/uzun-dalli-lila-yapay-bahar-dali-ve-sumbul-cicegi-model-1-lila-cicek-dali"],
  ["yapay-cicek-bahar-dali-japon-kiraz-cicegi-9-dalli-40-cm-pembe", "/urun/ipek-dokulu-pembe-yapay-bahar-dali-japon-kiraz-cicegi-pembe-cicekli-dal"],
  ["yapay-opuntia-kaktus-65-cm-saksili-dekoratif-yapay-bitki", "/urun/dekoratif-saksida-yapay-opuntia-kulakli-kaktus-bitkisi-kulakli-kaktus-saksili"],
  ["yapay-uv-korumali-dekoratif-bitki", "/urun/uv-dayanimli-yogun-yesil-yapay-cali-ve-bitki-demeti-yesil-cali-demeti"],
  ["175-cm-yapay-ucuz-palmiye-agaci-tropikal-salon-dekoru-gercekci-govde-metal-saksi", "/kategori/yapay-agac"],
  ["yapay-islak-lale", "/kategori/yapay-cicek"],
  ["yapay-yildiz-cicegi-12-yaprakli-gercekci-doku", "/kategori/yapay-cicek"],
  ["yapay-yildiz-cicegi-beyaz-desenli", "/kategori/yapay-cicek"],
  ["kutuk-saksida-yildiz-cicegi-dekoratif-yapay-cicek", "/kategori/yapay-cicek"],
  ["yapay-papatya-sarmasik-demeti", "/kategori/yapay-cicek"],
  ["yapay-meyve-demeti", "/kategori/yapay-cicek"],
  ["tekli-starlice-yaprak-gercekci-doku", "/kategori/yesil-bitkiler"],
  ["yapay-cicek-koyu-acik-yesil-yaprakli", "/kategori/yesil-bitkiler"],
  ["beyaz-buyuk-bitki-45-cm", "/kategori/yesil-bitkiler"],
  ["yapay-egrelti-cicegi-fujer-50-cm", "/kategori/yesil-bitkiler"],
  ["mor-uv-korumali-yapay-bitki-gunese-dayanimli", "/kategori/yesil-bitkiler"],
];

const SHOPIFY_PRODUCT_REDIRECTS = [
  ...SHOPIFY_PRODUCT_MAP.map(([handle, destination]) => ({ source: `/products/${handle}`, destination, permanent: true })),
  { source: "/home", destination: "/", permanent: true },
  { source: "/customer_authentication/:path*", destination: "/", permanent: true },
  { source: "/search", destination: "/arama", permanent: true }, // ?q= korunur
  { source: "/search/:path*", destination: "/arama", permanent: true },
  // Shopify'ın diğer adres kalıpları
  { source: "/collections/:c/products/:handle([^/.]+)", destination: "/products/:handle", permanent: true }, // → yukarıdaki ürün kurallarına düşer
  { source: "/collections", destination: "/kategori/yapay-agac", permanent: true },
  { source: "/products", destination: "/", permanent: true },
  { source: "/blogs/:path*", destination: "/blog", permanent: true },
  { source: "/policies/refund-policy", destination: "/sayfalar/iade-kosullari", permanent: true },
  { source: "/policies/shipping-policy", destination: "/sayfalar/iade-kosullari", permanent: true },
  { source: "/policies/terms-of-service", destination: "/sayfalar/mesafeli-satis-sozlesmesi", permanent: true },
  { source: "/policies/:path*", destination: "/sayfalar/gizlilik-politikasi", permanent: true },
  { source: "/account", destination: "/", permanent: true },
  { source: "/account/:path*", destination: "/", permanent: true },
  { source: "/checkout", destination: "/sepet", permanent: true },
  { source: "/checkouts/:path*", destination: "/sepet", permanent: true },
  // Listede olmayan eski Shopify ürünü → ana sayfa (görselleri yakalamaz: tek parça, nokta yok)
  { source: "/products/:handle([^/.]+)", destination: "/", permanent: true },
];

const nextConfig: NextConfig = {
  output: "standalone",
  // HEIC çözücü wasm içerir: paketlenmeden node_modules'tan yüklenir (standalone çıktıya kopyalanır)
  serverExternalPackages: ["heic-decode", "libheif-js"],
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    // Optimizasyon sunucusu yok; küçük gösterimlerde önceden üretilmiş -480w.webp kullanılır
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "cdn.jsdelivr.net" },
    ],
  },
  experimental: {
    cpus: 1,
    workerThreads: false,
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
      {
        source: "/products/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
      {
        source: "/hero/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
    ];
  },
  async rewrites() {
    return ["/feed.xml", "/google-feed.xml", "/products.xml", "/merchant.xml"].map((source) => ({
      source,
      destination: "/feed/google.xml",
    }));
  },
  async redirects() {
    return [
      // P2-5: Dev Çiçekler kategori adresi uyumu
      {
        source: "/kategori/yapay-guller",
        destination: "/kategori/dev-cicekler",
        permanent: true,
      },
      // P1-2: Eski Shopify URL'lerinin 301 yönlendirmeleri
      {
        source: "/cart",
        destination: "/sepet",
        permanent: true,
      },
      {
        source: "/collections/all",
        destination: "/kategori/yapay-agac",
        permanent: true,
      },
      {
        source: "/collections/yapay-agac",
        destination: "/kategori/yapay-agac",
        permanent: true,
      },
      {
        source: "/collections/yapay-cicekler",
        destination: "/kategori/yapay-cicek",
        permanent: true,
      },
      {
        source: "/collections/yapay-guller",
        destination: "/kategori/dev-cicekler",
        permanent: true,
      },
      {
        source: "/collections/saksili-bitkiler",
        destination: "/kategori/saksi",
        permanent: true,
      },
      {
        source: "/collections/:slug",
        destination: "/kategori/yapay-agac",
        permanent: true,
      },
      {
        source: "/pages/iletisim",
        destination: "/iletisim",
        permanent: true,
      },
      {
        source: "/pages/contact",
        destination: "/iletisim",
        permanent: true,
      },
      {
        source: "/pages/hakkimizda",
        destination: "/hakkimizda",
        permanent: true,
      },
      {
        source: "/pages/about-us",
        destination: "/hakkimizda",
        permanent: true,
      },
      {
        source: "/pages/:slug",
        destination: "/hakkimizda",
        permanent: true,
      },
      // P1-4: Kurumsal dikey bahçe sayfalarının sunucu taraflı 301 yönlendirmeleri
      {
        source: "/projeler",
        destination: "https://dikeyyapaybahce.com/projeler",
        permanent: true,
      },
      {
        source: "/projeler/:slug",
        destination: "https://dikeyyapaybahce.com/projeler/:slug",
        permanent: true,
      },
      {
        source: "/galeri",
        destination: "https://dikeyyapaybahce.com/projeler",
        permanent: true,
      },
      {
        source: "/uygulamalar",
        destination: "https://dikeyyapaybahce.com/",
        permanent: true,
      },
      {
        source: "/uygulamalar/:slug",
        destination: "https://dikeyyapaybahce.com/",
        permanent: true,
      },
      {
        source: "/kesif-talebi",
        destination: "https://dikeyyapaybahce.com/",
        permanent: true,
      },
      ...SHOPIFY_PRODUCT_REDIRECTS,
    ];
  },
};

export default nextConfig;
