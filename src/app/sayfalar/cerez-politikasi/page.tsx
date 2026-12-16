import type { Metadata } from "next";
import { LegalLayout } from "@/components/legal/legal-layout";
import { CookiePreferencesLink } from "@/components/legal/cookie-preferences-link";
import { getSellerInfo } from "@/lib/seller-server";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cicekyapay.com";

export const metadata: Metadata = {
  title: "Çerez (Cookie) Politikası",
  description:
    "cicekyapay.com üzerinde kullanılan zorunlu, analitik ve pazarlama çerezlerinin adları, saklama süreleri ve Consent Mode v2 tercih yönetimi.",
  alternates: { canonical: `${SITE_URL}/sayfalar/cerez-politikasi` },
  openGraph: {
    title: "Çerez (Cookie) Politikası — Çiçek Yapay",
    description:
      "cicekyapay.com üzerinde kullanılan çerezlerin adları, saklama süreleri ve tercih yönetimi.",
    url: `${SITE_URL}/sayfalar/cerez-politikasi`,
  },
};

export default async function CookiePolicyPage() {
  const seller = await getSellerInfo();
  return (
    <LegalLayout title="Çerez (Cookie) Politikası" updatedAt="Aralık 2026">
      <h2>1. Çerez Nedir?</h2>
      <p>
        Çerezler ve yerel depolama anahtarları, <strong>cicekyapay.com</strong> web sitemizi
        ziyaret ettiğinizde tarayıcınızda saklanan küçük veri kayıtlarıdır. Alışveriş sepetinizin
        korunması ve çerez onay tercihlerinizin hatırlanması için kullanılır. Bu politika kapsamındaki
        veri sorumlusu <strong>{seller.displayName}</strong> (Vergi Dairesi: {seller.taxOffice}, VKN:{" "}
        {seller.vkn}; {seller.address}).
      </p>

      <h2>2. Sitemizde Kullanılan Çerezler ve Saklama Süreleri</h2>
      <ul>
        <li>
          <strong>dyc-cart (Zorunlu — Kalıcı Yerel Depolama):</strong> Sepete eklediğiniz ürünleri
          ve kupon kodunu saklar. Siz sepeti temizleyene kadar tarayıcınızda kalır.
        </li>
        <li>
          <strong>dyc-cookie-consent (Zorunlu — 1 Yıl):</strong> Çerez bandında verdiğiniz
          tercihi (analitik ve reklam çerezlerine onay verip vermediğinizi) ve tarihini saklar. 12 ay
          sonra tercihiniz yeniden sorulur.
        </li>
        <li>
          <strong>dyc_src (Birinci Taraf — 30 Gün):</strong> Sitemize bir reklam bağlantısıyla
          geldiyseniz, bağlantıdaki kampanya bilgisini (ör. &ldquo;instagram&rdquo;, kampanya adı) ve
          tıklama tarihini saklar. Sipariş verirseniz bu bilgi, hangi reklamların satış getirdiğini görmek
          için yalnızca kendi sipariş kaydımıza eklenir; Meta, Google veya başka bir üçüncü tarafla
          paylaşılmaz. Sizi tanıtan bir kimlik içermez.
        </li>
        <li>
          <strong>_ga, _ga_* (Analitik — Google Analytics 4 — 2 Yıl):</strong> Yalnızca çerez
          onayı verdiğinizde ziyaretçi trafiğini anonim olarak ölçümlemek için kullanılır.
        </li>
        <li>
          <strong>_gcl_au (Pazarlama — Google Ads — 90 Gün):</strong> Yalnızca çerez onayı
          verdiğinizde Google Ads reklam dönüşümlerini ölçümlemek için kullanılır.
        </li>
        <li>
          <strong>_fbp, _fbc (Pazarlama — Meta Pixel — 90 Gün):</strong> Yalnızca reklam
          çerezlerine onay verdiğinizde Instagram ve Facebook reklam performansını ölçümlemek için kullanılır.
        </li>
        <li>
          <strong>dyc_eid (Pazarlama — 1 Yıl):</strong> Yalnızca reklam çerezlerine onay verdiğinizde,
          reklam dönüşümlerinin aynı tarayıcıyla eşleştirilmesi için rastgele bir kimlik saklar.
        </li>
      </ul>

      <h2>3. Rıza Yönetimi (Google Consent Mode v2)</h2>
      <p>
        Siz seçim yapana kadar Google (Consent Mode v2: <code>ad_storage</code>,{" "}
        <code>ad_user_data</code>, <code>ad_personalization</code>, <code>analytics_storage</code>) ve
        Meta Pixel izinleri <code>denied</code> / kapalı başlar; reklam ve analitik çerezleri yerleştirilmez.
        Sitemize ilk girişinizde sunulan çerez bandından <strong>&ldquo;Tümünü Kabul Et&rdquo;</strong>,{" "}
        <strong>&ldquo;Reddet&rdquo;</strong> veya <strong>&ldquo;Tercihler&rdquo;</strong> seçeneğiyle
        analitik ve reklam çerezlerini ayrı ayrı seçebilirsiniz.
      </p>
      <p>
        Tercihinizi istediğiniz zaman sayfanın altındaki &ldquo;Çerez Tercihleri&rdquo; bağlantısından ya da
        buradan değiştirebilirsiniz:{" "}
        <CookiePreferencesLink className="font-semibold text-accent underline underline-offset-2" />.
        Onayınızı geri aldığınızda sitemizin yazdığı reklam/analitik çerezleri tarayıcınızdan silinir.
      </p>

      <h2>4. İletişim</h2>
      <p>
        Çerez politikamız hakkında sorularınız için <strong>info@cicekyapay.com</strong> adresinden
        bizimle iletişime geçebilirsiniz.
      </p>
    </LegalLayout>
  );
}
