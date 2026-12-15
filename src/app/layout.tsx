import type { Metadata } from "next";
import { Playfair_Display, Inter } from "next/font/google";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-playfair",
  display: "optional",
});

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-inter",
  display: "optional",
});

import { prisma } from "@/lib/prisma";
import { StorefrontChrome } from "@/components/layout/storefront-chrome";
import { getHeaderNavItems, type HeaderNavItem } from "@/lib/header-nav";
import { ViewTransitions } from "@/components/shared/view-transitions";
import { CartHydration } from "@/components/shared/cart-hydration";
import { LocalBusinessJsonLd } from "@/components/seo/json-ld";
import { AnalyticsScripts } from "@/components/seo/analytics-scripts";
import { Toaster } from "sonner";
import { sellerFromSettings } from "@/lib/seller";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cicekyapay.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Çiçek Yapay — Yapay Ağaç, Saksılı Bitki ve Yapay Çiçek Koleksiyonu",
    template: "%s — Çiçek Yapay",
  },
  description:
    "Doğal ahşap gövdeli yapay ağaçlar, tasarım saksılı bitkiler, bonsai modelleri ve dev dekoratif çiçekler. Tüm ürünlerde ücretsiz kargo ve 14 gün iade hakkı.",
  openGraph: {
    title: "Çiçek Yapay — Yapay Ağaç ve Bitki Koleksiyonu",
    description:
      "Doğal ahşap gövdeli yapay ağaçlar, tasarım saksılı bitkiler, bonsai modelleri ve dev dekoratif çiçekler.",
    type: "website",
    locale: "tr_TR",
    siteName: "Çiçek Yapay",
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "Çiçek Yapay" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Çiçek Yapay — Yapay Ağaç ve Bitki Koleksiyonu",
    description:
      "Doğal ahşap gövdeli yapay ağaçlar, tasarım saksılı bitkiler ve dev dekoratif çiçekler.",
    images: ["/og-image.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  alternates: { canonical: "./" },
  // Google Search Console sahiplik doğrulaması (HTML etiketi yöntemi)
  // Meta Business Manager alan adı doğrulaması: etiket sunucu HTML'inde <head> içinde basılır
  // (JavaScript ile sonradan eklenirse Meta göremez).
  verification: {
    google: "1fP3Nkwp37Mi2W_RUvE2dPAdkelOPBV_AsESVz1BjRE",
    other: {
      "facebook-domain-verification": "w19mxojc9f9baagiy8z6y8laqoyun4",
      "business-profile-verification": "L4OAstsxh3c07qjulwYdKGVO0_xnPiufGVTEq0PV0vY",
    },
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon.png", sizes: "64x64", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  let settingsMap: Record<string, string> = {};
  try {
    const rows = await prisma.setting.findMany();
    for (const r of rows) settingsMap[r.key] = r.value;
  } catch {
    settingsMap = {};
  }

  const socialProofEnabled = (settingsMap.social_proof_enabled ?? "true") !== "false";
  const seller = sellerFromSettings(settingsMap);

  let headerNavItems: HeaderNavItem[] = [];
  try {
    headerNavItems = await getHeaderNavItems();
  } catch {
    headerNavItems = [];
  }

  return (
    <html lang="tr" className={`${playfair.variable} ${inter.variable} overflow-x-clip`} suppressHydrationWarning>
      <body className="antialiased overflow-x-clip" suppressHydrationWarning>
        <AnalyticsScripts
          config={{
            googleAdsId: settingsMap.google_ads_id || "AW-4312107150",
            googleAdsPurchaseLabel: settingsMap.google_ads_purchase_label,
            googleAdsWhatsappLabel: settingsMap.google_ads_whatsapp_label,
            ga4Id: settingsMap.ga4_id,
            metaPixelId: settingsMap.meta_pixel_id,
          }}
        />
        <LocalBusinessJsonLd seller={seller} />
        <CartHydration />
        <StorefrontChrome
          socialProofEnabled={socialProofEnabled}
          headerNavItems={headerNavItems}
          seller={seller}
        >
          {children}
        </StorefrontChrome>
        <ViewTransitions />
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: "#ffffff",
              border: "1px solid rgba(242,104,22,0.25)",
              color: "#1e2426",
            },
          }}
        />
      </body>
    </html>
  );
}
