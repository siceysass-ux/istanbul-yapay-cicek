import type { Metadata } from "next";
import Link from "next/link";
import { Truck, PackageCheck, MapPin, ShieldCheck, Clock } from "lucide-react";
import { BreadcrumbJsonLd, FaqJsonLd } from "@/components/seo/json-ld";
import { getSellerInfo } from "@/lib/seller-server";
import { REFERENCES } from "@/lib/references";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cicekyapay.com";
const PAGE_URL = `${SITE_URL}/teslimat-ve-kargo`;

export const metadata: Metadata = {
  title: "Teslimat ve Kargo — Tüm Türkiye'ye Ücretsiz Kargo",
  description:
    "Yapay ağaç, yapay çiçek ve saksılı bitkileri 81 ile ücretsiz kargoyla gönderiyoruz. İstanbul 1-3, diğer iller 2-5 iş günü. Paketleme, takip ve hasarlı teslimat.",
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "Teslimat ve Kargo — Çiçek Yapay",
    description:
      "81 ile ücretsiz kargo. İstanbul 1-3, diğer iller 2-5 iş günü teslim. Zeytinburnu / İstanbul'dan gönderim.",
    url: PAGE_URL,
    images: [{ url: `${SITE_URL}/og-image.jpg`, width: 1200, height: 630 }],
  },
};

const FAQS = [
  {
    q: "Hangi şehirlere gönderim yapıyorsunuz?",
    a: "Türkiye'nin 81 iline gönderim yapıyoruz. Kargo tüm siparişlerde ücretsizdir; il, ilçe veya ürün boyuna göre ek ücret alınmaz.",
  },
  {
    q: "Siparişim ne zaman elime ulaşır?",
    a: "Ürünler ödeme onayından sonra 1-3 iş günü içinde kargoya verilir. Kargoya verildikten sonra İstanbul içi 1-3, diğer iller 2-5 iş gününde teslim edilir. Yasal azami teslim süresi 30 gündür.",
  },
  {
    q: "Büyük boy yapay ağaçlar nasıl paketleniyor?",
    a: "Ağaçlar saksısıyla birlikte, dalları gövdeye doğru toplanarak korumalı koliye yerleştirilir. Kutudan çıkardıktan sonra dalları elle açıp şekillendirmeniz yeterlidir.",
  },
  {
    q: "Ürün kargoda hasar görürse ne yapmalıyım?",
    a: "Kargo görevlisi yanındayken paketi kontrol edin; hasar varsa tutanak tutturun ve fotoğrafını WhatsApp hattımıza gönderin. Değişim, onarım veya ücret iadesi yapılır; masraflar bize aittir.",
  },
  {
    q: "Kargo takibini nasıl yapabilirim?",
    a: "Siparişiniz kargoya verildiğinde takip numarası size iletilir. Sipariş numaranızla WhatsApp hattımızdan da güncel durumu sorabilirsiniz.",
  },
  {
    q: "Kurumsal ve çok adetli siparişlerde teslimat nasıl planlanıyor?",
    a: "Otel, ofis, mağaza ve kafe gibi çok adetli siparişlerde teslim tarihini birlikte planlıyoruz. Adet ve adres bilgisiyle WhatsApp hattımızdan teklif alabilirsiniz.",
  },
];

export default async function TeslimatVeKargoPage() {
  const seller = await getSellerInfo();
  const waNumber = seller.phone.replace(/\D/g, "").replace(/^0/, "90");

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 lg:px-8">
      <BreadcrumbJsonLd
        items={[
          { name: "Anasayfa", url: SITE_URL },
          { name: "Teslimat ve Kargo", url: PAGE_URL },
        ]}
      />
      <FaqJsonLd faqs={FAQS} />

      <h1 className="font-serif text-3xl font-semibold text-ink sm:text-4xl">
        Teslimat ve Kargo
      </h1>
      <p className="mt-4 text-base leading-relaxed text-ink/80">
        Tüm siparişleri <strong>Türkiye&apos;nin 81 iline ücretsiz kargoyla</strong> gönderiyoruz.
        Ürünler ödeme onayından sonra 1-3 iş günü içinde Zeytinburnu / İstanbul&apos;dan kargoya
        verilir; İstanbul içi 1-3, diğer iller 2-5 iş gününde teslim edilir.
      </p>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-semibold text-ink">Teslim süreleri</h2>
        <div className="mt-4 overflow-hidden rounded-2xl border border-primary/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream-dark/60 text-ink">
              <tr>
                <th className="px-4 py-3 font-semibold">Teslimat yeri</th>
                <th className="px-4 py-3 font-semibold">Kargoya veriliş</th>
                <th className="px-4 py-3 font-semibold">Kargoda geçen süre</th>
                <th className="px-4 py-3 font-semibold">Kargo ücreti</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-primary/10 text-ink/80">
              <tr>
                <td className="px-4 py-3 font-medium text-ink">İstanbul (Avrupa ve Anadolu yakası)</td>
                <td className="px-4 py-3">1-3 iş günü</td>
                <td className="px-4 py-3">1-3 iş günü</td>
                <td className="px-4 py-3">Ücretsiz</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-ink">Diğer 80 il</td>
                <td className="px-4 py-3">1-3 iş günü</td>
                <td className="px-4 py-3">2-5 iş günü</td>
                <td className="px-4 py-3">Ücretsiz</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted">
          Gönderimler Yurtiçi Kargo veya Aras Kargo ile yapılır. Resmî tatiller ve kampanya
          dönemlerinde süreler 1-2 iş günü uzayabilir; yasal azami teslim süresi 30 gündür.
        </p>
      </section>

      <section className="mt-12 grid gap-5 sm:grid-cols-2">
        <div className="rounded-2xl border border-primary/10 bg-cream-dark/40 p-5">
          <PackageCheck className="h-6 w-6 text-accent" />
          <h2 className="mt-3 font-serif text-lg font-semibold text-ink">Paketleme</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/75">
            Yapay ağaçlar saksısı ve taban dolgusuyla birlikte gönderilir. Dallar kargoda zarar
            görmemesi için gövdeye doğru toplanır ve korumalı koliye yerleştirilir. Kutudan
            çıkardıktan sonra dalları elle açıp şekillendirmeniz yeterlidir.
          </p>
        </div>
        <div className="rounded-2xl border border-primary/10 bg-cream-dark/40 p-5">
          <ShieldCheck className="h-6 w-6 text-accent" />
          <h2 className="mt-3 font-serif text-lg font-semibold text-ink">Hasarlı teslimat</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/75">
            Paketi kargo görevlisi yanındayken kontrol edin. Hasar varsa tutanak tutturun ve
            fotoğrafını WhatsApp hattımıza gönderin; değişim, onarım veya ücret iadesi yapılır,
            masraflar bize aittir. Ayrıntılar{" "}
            <Link href="/sayfalar/iade-kosullari" className="text-accent underline">
              İade Koşulları
            </Link>{" "}
            sayfasındadır.
          </p>
        </div>
        <div className="rounded-2xl border border-primary/10 bg-cream-dark/40 p-5">
          <Truck className="h-6 w-6 text-accent" />
          <h2 className="mt-3 font-serif text-lg font-semibold text-ink">Kargo takibi</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/75">
            Siparişiniz kargoya verildiğinde takip numarası size iletilir. Sipariş numaranızla
            WhatsApp hattımızdan güncel durumu sorabilirsiniz.
          </p>
        </div>
        <div className="rounded-2xl border border-primary/10 bg-cream-dark/40 p-5">
          <Clock className="h-6 w-6 text-accent" />
          <h2 className="mt-3 font-serif text-lg font-semibold text-ink">Ödeme ve taksit</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/75">
            Ödemeler iyzico altyapısıyla 3D Secure korumalı alınır; kredi kartına 12 taksite kadar
            seçenek sunulur. Teslim aldıktan sonra 14 gün içinde gerekçe göstermeden cayma
            hakkınız vardır.
          </p>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">İstanbul&apos;dan gönderim</h2>
        <div className="mt-4 flex gap-3 rounded-2xl border border-primary/10 p-5">
          <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
          <div className="text-sm leading-relaxed text-ink/80">
            <p>
              Tüm siparişler İstanbul Zeytinburnu&apos;ndaki adresimizden hazırlanıp kargoya verilir:{" "}
              <strong>{seller.address}</strong>.
            </p>
            <p className="mt-2">
              İstanbul içindeki siparişler kargoya verildikten sonra genellikle 1-3 iş gününde
              teslim edilir. Kafe, otel, ofis ve mağaza gibi kurumsal alımlarda teslim gününü
              birlikte planlıyoruz.
            </p>
          </div>
        </div>
        <h3 className="mt-6 font-serif text-lg font-semibold text-ink">
          İstanbul&apos;daki referanslarımızdan bazıları
        </h3>
        <ul className="mt-3 grid gap-2 text-sm text-ink/80 sm:grid-cols-2">
          {REFERENCES.map((r) => (
            <li key={r} className="rounded-xl bg-cream-dark/40 px-4 py-2">
              {r}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">Ürünlere göz atın</h2>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          {[
            ["Yapay Ağaçlar", "/kategori/yapay-agac"],
            ["Dev Çiçekler", "/kategori/dev-cicekler"],
            ["Yapay Çiçekler", "/kategori/yapay-cicek"],
            ["Yeşil Bitkiler", "/kategori/yesil-bitkiler"],
            ["Saksısız Ağaçlar", "/kategori/saksisiz-agac"],
            ["Kaktüs ve Sukulent", "/kategori/kaktus-sukulent"],
            ["Saksılar", "/kategori/saksi"],
            ["Gelin Tacı", "/kategori/gelin-taci"],
          ].map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="rounded-full border border-primary/15 px-4 py-1.5 text-ink/80 hover:border-accent hover:text-accent"
            >
              {label}
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">Sık sorulan sorular</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {FAQS.map((f) => (
            <div key={f.q} className="rounded-2xl border border-primary/10 bg-cream-dark/50 p-5">
              <h3 className="font-serif text-base font-semibold text-ink">{f.q}</h3>
              <p className="mt-2 text-xs leading-relaxed text-ink/75">{f.a}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-sm text-ink/80">
          Sorunuz mu var?{" "}
          <a
            href={`https://wa.me/${waNumber}`}
            className="font-medium text-accent underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            WhatsApp hattımızdan ({seller.phone})
          </a>{" "}
          bize yazabilirsiniz.
        </p>
      </section>
    </div>
  );
}
