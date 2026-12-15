import type { SellerInfo } from "@/lib/seller";

/**
 * Mesafeli Sözleşmeler Yönetmeliği m.5 — siparişe özel Ön Bilgilendirme Formu.
 * Hem ödeme sayfasında (onaydan önce gösterim) hem sunucuda (siparişle birlikte
 * saklanan ve e-postayla gönderilen nüsha) aynı fonksiyonla üretilir.
 */
export interface PreInfoInput {
  seller: SellerInfo;
  buyer: { name: string; email: string; phone: string; address: string };
  items: { name: string; variant?: string; price: number; quantity: number }[];
  subtotal: number;
  discount: number;
  total: number;
  installment?: number;
  date?: Date;
}

const tl = (n: number) =>
  `${n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TL`;

export function buildPreInfoText(input: PreInfoInput): string {
  const { seller, buyer, items } = input;
  const date = (input.date ?? new Date()).toLocaleDateString("tr-TR");
  const lines: string[] = [];

  lines.push(`ÖN BİLGİLENDİRME FORMU (${date})`, "");
  lines.push("1. SATICI");
  lines.push(`Unvan: ${seller.displayName}`);
  lines.push(`Vergi Dairesi / VKN: ${seller.taxOffice} / ${seller.vkn}`);
  if (seller.mersis) lines.push(`MERSİS: ${seller.mersis}`);
  lines.push(`Adres: ${seller.address}`);
  lines.push(`Telefon: ${seller.phone}  E-posta: ${seller.email}`, "");

  lines.push("2. ALICI");
  lines.push(`Ad Soyad: ${buyer.name || "-"}`);
  lines.push(`Teslimat Adresi: ${buyer.address || "-"}`);
  lines.push(`Telefon: ${buyer.phone || "-"}  E-posta: ${buyer.email || "-"}`, "");

  lines.push("3. ÜRÜNLER (fiyatlara KDV dahildir)");
  for (const i of items) {
    const name = i.variant ? `${i.name} (${i.variant})` : i.name;
    lines.push(`- ${name} — ${i.quantity} adet × ${tl(i.price)} = ${tl(i.price * i.quantity)}`);
  }
  lines.push(`Ara Toplam: ${tl(input.subtotal)}`);
  if (input.discount > 0) lines.push(`İndirim: -${tl(input.discount)}`);
  lines.push("Kargo: Ücretsiz");
  lines.push(`TOPLAM (KDV dahil): ${tl(input.total)}`);
  if (input.installment && input.installment > 1) {
    lines.push(`Ödeme: Kredi kartı, ${input.installment} taksit (taksit farkı toplam tutara dahildir)`);
  } else {
    lines.push("Ödeme: Kredi / banka kartı (iyzico 3D Secure)");
  }
  lines.push("");

  lines.push("4. TESLİMAT");
  lines.push(
    "Ürünler ödemenin onaylanmasından itibaren 1-3 iş günü içinde kargoya verilir; teslimat İstanbul içi 1-3, diğer iller 2-5 iş günüdür. Yasal azami teslim süresi 30 gündür.",
    ""
  );

  lines.push("5. CAYMA HAKKI");
  lines.push(
    "Ürünü teslim aldığınız tarihten itibaren 14 gün içinde hiçbir gerekçe göstermeden ve cezai şart ödemeden cayma hakkınızı kullanabilirsiniz. Ürünü incelemeniz bu hakkı ortadan kaldırmaz; yalnızca olağan kullanım dışındaki kullanımdan doğan değer kaybından sorumlu olursunuz.",
    `Cayma bildirimi: ${seller.email} veya ${seller.phone} (WhatsApp). İade kargo bedeli Satıcı'ya aittir. Bedel, bildirimin ulaşmasından itibaren 14 gün içinde ödeme yaptığınız karta iade edilir.`,
    "İstisna: Alıcının özel ölçü veya kişisel istekleri doğrultusunda hazırlanan ürünlerde cayma hakkı yoktur.",
    ""
  );

  lines.push("6. ŞİKAYET VE İTİRAZ");
  lines.push(
    "Talep ve şikayetlerinizi yukarıdaki iletişim kanallarından iletebilirsiniz. Uyuşmazlıklarda, Ticaret Bakanlığı'nca ilan edilen parasal sınırlar dahilinde yerleşim yerinizdeki Tüketici Hakem Heyeti'ne veya Tüketici Mahkemesi'ne başvurabilirsiniz."
  );

  return lines.join("\n");
}
