import type { Metadata } from "next";
import { LegalLayout } from "@/components/legal/legal-layout";
import { SellerDetails } from "@/components/legal/seller-details";
import { getSellerInfo } from "@/lib/seller-server";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cicekyapay.com";

export const metadata: Metadata = {
  title: "Mesafeli Satış Sözleşmesi",
  description:
    "Çiçek Yapay üzerinden yapılan alışverişlere ilişkin 6502 sayılı Tüketicinin Korunması Hakkında Kanun kapsamındaki Mesafeli Satış Sözleşmesi hükümleri.",
  alternates: { canonical: `${SITE_URL}/sayfalar/mesafeli-satis-sozlesmesi` },
  openGraph: {
    title: "Mesafeli Satış Sözleşmesi — Çiçek Yapay",
    description:
      "Çiçek Yapay üzerinden yapılan alışverişlere ilişkin Mesafeli Satış Sözleşmesi hükümleri.",
    url: `${SITE_URL}/sayfalar/mesafeli-satis-sozlesmesi`,
  },
};

export default async function MesafeliSatisPage() {
  const seller = await getSellerInfo();
  return (
    <LegalLayout title="Mesafeli Satış Sözleşmesi" updatedAt="Ekim 2026">
      <h2>1. Taraflar</h2>
      <p>
        İşbu Mesafeli Satış Sözleşmesi (&ldquo;Sözleşme&rdquo;), aşağıda bilgileri yer alan
        Satıcı ile <strong>cicekyapay.com</strong> web sitesi üzerinden sipariş veren Alıcı
        arasında elektronik ortamda akdedilmiştir.
      </p>
      <SellerDetails seller={seller} />

      <h2>2. Konu</h2>
      <p>
        Sözleşme, Satıcı&apos;nın <strong>cicekyapay.com</strong> web sitesi üzerinden sunduğu yapay çiçek,
        yapay ağaç, saksılı bitki ve ilgili dekorasyon ürünlerinin Alıcı tarafından satın alınmasına
        ilişkin 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği
        kapsamındaki hak ve yükümlülükleri düzenler.
      </p>

      <h2>3. Teslimat ve Kargo Hükümleri</h2>
      <ul>
        <li>Alıcı, siparişini web sitesi üzerinden elektronik ortamda onaylar.</li>
        <li>Satıcı, sipariş onayını Alıcı&apos;nın bildirdiği e-posta ve/veya SMS adresine iletir.</li>
        <li>Ürünler, ödemenin onaylanmasından itibaren 1-3 iş günü içinde anlaşmalı kargo firmasına teslim edilir.</li>
        <li>Teslimat süresi İstanbul içi 1-3 iş günü, Türkiye genelindeki diğer iller için 2-5 iş günüdür.</li>
        <li>Tüm ürün ve siparişlerde Türkiye geneli standart kargo ücretsizdir.</li>
      </ul>

      <h2>4. Ödeme ve Taksit Koşulları</h2>
      <ul>
        <li>
          <strong>Kredi / Banka Kartı (iyzico 3D Secure Güvencesi):</strong> Ödemeler 256-bit SSL şifreli iyzico
          altyapısı üzerinden tek çekim veya anlaşmalı banka kredi kartlarına 12 taksite kadar
          yapılabilir. Kart bilgileri sitemizde saklanmaz.
        </li>
        <li>
          <strong>Fatura:</strong> Alıcı&apos;nın ödeme adımında seçtiği fatura tipine göre Bireysel (TCKN)
          veya Kurumsal (Firma Unvanı, Vergi Dairesi ve VKN) e-fatura/e-arşiv fatura düzenlenir.
        </li>
      </ul>

      <h2>5. Cayma Hakkı (14 Gün İade Hakkı)</h2>
      <p>
        Alıcı, ürünü teslim aldığı tarihten itibaren <strong>14 gün içinde</strong> herhangi bir gerekçe
        göstermeksizin cayma hakkını kullanabilir. Cayma bildiriminin ardından ürün, Satıcı&apos;nın bildirdiği
        anlaşmalı kargo firması ve iade kodu ile Satıcı&apos;nın iade adresine
        (<em>{seller.address}</em>) gönderilir; bu durumda iade kargo
        bedeli Satıcı tarafından karşılanır. Satıcı, cayma bildiriminin kendisine ulaşmasından itibaren 14 gün
        içinde ödenen tutarın tamamını Alıcı&apos;ya iade eder.
        Alıcı&apos;nın özel ölçü veya kişiselleştirme talebiyle özel üretilen ürünlerde cayma hakkı kullanılamaz.
      </p>

      <h2>6. Garanti ve Sorumluluk</h2>
      <p>
        Üretim ve kargo kaynaklı hasarlı veya ayıplı ürünlerde Alıcı, 6502 sayılı Kanun&apos;daki seçimlik
        haklarını (ücretsiz değişim, onarım, bedel indirimi veya tam iade) kullanabilir; bu durumda kargo
        masrafları Satıcı&apos;ya aittir. Sürecin hızlı ilerlemesi için hasarın fotoğrafla en kısa sürede
        bildirilmesi rica olunur.
      </p>

      <h2>7. Uyuşmazlık Çözümü</h2>
      <p>
        İşbu sözleşmeden doğan uyuşmazlıklarda Ticaret Bakanlığı&apos;nca ilan edilen parasal sınırlar
        dahilinde Alıcı&apos;nın yerleşim yerindeki veya İstanbul (Bakırköy) Tüketici Hakem Heyetleri ve
        Tüketici Mahkemeleri yetkilidir.
      </p>
    </LegalLayout>
  );
}
