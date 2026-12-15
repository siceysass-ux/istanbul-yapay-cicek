import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { publishedWhere } from "@/lib/blog";
import { getSellerInfo } from "@/lib/seller-server";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cicekyapay.com";

export const revalidate = 3600;

export async function GET() {
  const seller = await getSellerInfo();
  const [categories, products, posts] = await Promise.all([
    prisma.category.findMany({ orderBy: { order: "asc" } }),
    prisma.product.findMany({
      where: { isActive: true },
      include: { category: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.blogPost.findMany({ where: publishedWhere(), orderBy: { publishedAt: "desc" }, select: { slug: true, title: true, summary: true } }),
  ]);

  const lines: string[] = [
    "# Çiçek Yapay (cicekyapay.com)",
    "",
    "> Çiçek Yapay: 2022 yılından bu yana İstanbul Zeytinburnu atölyesinde gerçek doğal ahşap gövdeli yapay ağaç, tasarım saksılı bitki, kıvrımlı bonsai ve dev ayaklı vitrin çiçekleri üreten Türkiye geneli e-ticaret markası.",
    "",
    "## İşletme ve İletişim Bilgileri",
    `- **Satıcı:** ${seller.displayName}`,
    `- **Vergi Dairesi / VKN:** ${seller.taxOffice} / ${seller.vkn}`,
    ...(seller.mersis ? [`- **MERSİS No:** ${seller.mersis}`] : []),
    "- **Web Sitesi:** https://cicekyapay.com",
    "- **Kurumsal Dikey Bahçe Proje Sitesi:** https://dikeyyapaybahce.com",
    `- **Atölye ve Mağaza Adresi:** ${seller.address}`,
    "- **Telefon / WhatsApp:** +90 507 884 66 03",
    "- **E-posta:** info@cicekyapay.com",
    "- **Çalışma Saatleri:** Pazartesi – Cumartesi 09:00 – 18:00",
    "- **Kargo ve Teslimat:** Tüm ürünlerde Türkiye geneli ücretsiz kargo; İstanbul içi 1-3 iş günü, Türkiye geneli 2-5 iş günü teslimat.",
    "- **Ödeme Seçenekleri:** iyzico 3D Secure güvencesiyle Kredi / Banka Kartı (Tek Çekim ve 12 Taksite Kadar).",
    "- **İade Politikası:** Teslimattan itibaren 14 gün içinde gerekçe göstermeden cayma ve iade hakkı.",
    "",
    "## Ana Kategoriler",
    ...categories.map((c) => `- [${c.name}](${SITE_URL}/kategori/${c.slug})`),
    "",
    "## Kurumsal ve Yasal Sayfalar",
    `- [Teslimat ve Kargo](${SITE_URL}/teslimat-ve-kargo): 81 ile ücretsiz kargo, İstanbul 1-3, diğer iller 2-5 iş günü`,
    `- [Hakkımızda](${SITE_URL}/hakkimizda)`,
    `- [İletişim](${SITE_URL}/iletisim)`,
    `- [Mesafeli Satış Sözleşmesi](${SITE_URL}/sayfalar/mesafeli-satis-sozlesmesi)`,
    `- [İade ve Değişim Koşulları](${SITE_URL}/sayfalar/iade-kosullari)`,
    `- [KVKK Aydınlatma Metni](${SITE_URL}/sayfalar/kvkk-aydinlatma)`,
    `- [Gizlilik Politikası](${SITE_URL}/sayfalar/gizlilik-politikasi)`,
    `- [Çerez Politikası](${SITE_URL}/sayfalar/cerez-politikasi)`,
    `- [Google Merchant Ürün Feed (XML)](${SITE_URL}/feed/google.xml)`,
    ...(posts.length ? ["", "## Blog ve Rehberler", `- [Tüm blog yazıları](${SITE_URL}/blog)`, ...posts.map((b) => `- [${b.title}](${SITE_URL}/blog/${b.slug}): ${b.summary}`)] : []),
    "",
    `## Ürün Kataloğu (${products.length} Aktif Stüdyo Ürünü)`,
    ...products.map(
      (p) =>
        `- [${p.name}](${SITE_URL}/urun/${p.slug}) — ${(p.discountPrice ?? p.basePrice).toLocaleString("tr-TR")} TL (${p.category.name}, SKU: ${p.sku}): ${p.shortDesc}`
    ),
  ];

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
