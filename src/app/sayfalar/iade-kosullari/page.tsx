import type { Metadata } from "next";
import { LegalLayout } from "@/components/legal/legal-layout";
import { getSellerInfo } from "@/lib/seller-server";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cicekyapay.com";

export const metadata: Metadata = {
  title: "İade ve Değişim Koşulları",
  description:
    "Çiçek Yapay 14 gün iade ve değişim koşulları, iade adresi, kargo süreci ve iyzico kredi/banka kartı geri ödeme prosedürleri.",
  alternates: { canonical: `${SITE_URL}/sayfalar/iade-kosullari` },
  openGraph: {
    title: "İade ve Değişim Koşulları — Çiçek Yapay",
    description:
      "Çiçek Yapay 14 gün iade ve değişim koşulları, iade adresi ve geri ödeme prosedürleri.",
    url: `${SITE_URL}/sayfalar/iade-kosullari`,
  },
};

export default async function IadeKosullariPage() {
  const seller = await getSellerInfo();
  return (
    <LegalLayout title="İade ve Değişim Koşulları" updatedAt="Kasım 2026">
      <h2>1. 14 Gün Cayma ve İade Hakkı</h2>
      <p>
        6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği
        kapsamında, satın aldığınız ürünü teslim aldığınız tarihten itibaren{" "}
        <strong>14 gün içinde</strong> cayma ve iade hakkınızı kullanabilirsiniz.
      </p>

      <h2>2. İade Kabul Şartları</h2>
      <ul>
        <li>Ürünü kutusundan çıkarıp incelemeniz ve denemeniz cayma hakkınızı ortadan kaldırmaz. Yalnızca ürünün olağan kullanımı dışındaki kullanımdan kaynaklanan değişiklik ve bozulmalardan (Mesafeli Sözleşmeler Yönetmeliği m.13) tüketici sorumludur.</li>
        <li>Ürünün mümkünse saksısı ve koruyucu ambalajıyla birlikte gönderilmesini rica ederiz; kurumsal (faturalı) alımlarda iade faturası düzenlenmelidir.</li>
        <li>Müşterinin özel ölçü veya mekana özel üretim talebiyle hazırlanan projeli ürünlerde cayma hakkı kapsamı dışındadır.</li>
      </ul>

      <h2>3. İade Adresi ve Başvuru Süreci</h2>
      <ul>
        <li>
          <strong>Başvuru:</strong> İade talebinizi sipariş numaranızla birlikte{" "}
          <strong>info@cicekyapay.com</strong> e-posta adresine veya{" "}
          <strong>0(507) 884 66 03</strong> WhatsApp destek hattımıza iletebilirsiniz.
        </li>
        <li>
          <strong>İade Gönderim Adresi:</strong>{" "}
          <em>{seller.displayName} — {seller.address}</em>
        </li>
      </ul>

      <h2>4. Geri Ödeme Süreci</h2>
      <ul>
        <li>
          <strong>Kredi / Banka Kartı ile Ödemeler:</strong> Cayma bildiriminizin bize ulaştığı tarihten
          itibaren en geç <strong>14 gün</strong> içinde, ürünün iade için kargoya teslim edildiğinin
          tarafımıza ulaşmasıyla birlikte, ödenen tutarın tamamı iyzico üzerinden ödemeyi yaptığınız karta
          iade edilir. Banka süreçlerine bağlı olarak ekstrenize yansıması birkaç iş günü sürebilir.
        </li>
      </ul>

      <h2>5. Kargo Ücreti ve Hasarlı Teslimat</h2>
      <p>
        Cayma hakkı kapsamındaki iadelerde, iade başvurunuz sonrasında tarafımızca bildirilen anlaşmalı
        kargo firması ve iade kodu ile gönderilen ürünlerin iade kargo bedeli <strong>Satıcı tarafından
        karşılanır</strong>; Alıcı&apos;dan ek bir ücret talep edilmez. Ayıplı, kusurlu veya kargoda hasar görmüş
        ürünlerde de gidiş-dönüş kargo ücreti Satıcı&apos;ya aittir ve yasal seçimlik haklarınız çerçevesinde
        ürün değişimi, onarım, bedel indirimi veya tam ücret iadesi yapılır. Hasarlı teslimatlarda sürecin
        hızlı ilerlemesi için durumu fotoğrafla en kısa sürede bize bildirmenizi rica ederiz.
      </p>
    </LegalLayout>
  );
}
