/**
 * Satıcı (yasal) bilgileri — tek kaynak.
 *
 * Mesafeli Sözleşmeler Yönetmeliği esnaf için ad soyad, vergi kimlik numarası ve merkez
 * adresini; tacir için ticaret unvanı, MERSİS numarası ve merkez adresini ister. İşletme
 * Anıl Semih Ekren adına şahıs olarak kayıtlı olduğundan satıcı adı gerçek ad soyaddır;
 * "Çiçek Yapay" yalnızca marka adıdır.
 *
 * Değerler admin paneldeki Ayarlar sayfasından (Setting tablosu) okunur; alan boşsa
 * aşağıdaki varsayılanlar kullanılır. Bu dosya istemci bileşenlerinde de kullanılabilir
 * (veritabanına erişmez); sunucu tarafı okuma için `seller-server.ts`.
 */

export interface SellerInfo {
  /** Gerçek kişi ad soyad (vergi levhasındaki gibi) */
  legalName: string;
  /** Marka / işletme adı */
  brand: string;
  /** "Anıl Semih Ekren – Çiçek Yapay" */
  displayName: string;
  taxOffice: string;
  vkn: string;
  /** Varsa MERSİS numarası (şahıs işletmesinde genelde yok) */
  mersis: string;
  /** Tek satır tam adres */
  address: string;
  /** Sokak/cadde + kapı no (şema için) */
  streetAddress: string;
  postalCode: string;
  district: string;
  city: string;
  phone: string;
  email: string;
  /** Vergi levhasındaki işe başlama yılı */
  foundingYear: string;
}

export const DEFAULT_SELLER_ADDRESS = "Nuripaşa Mah. Merv Cad. No:73/A, 34025 Zeytinburnu / İstanbul";

export const DEFAULT_SELLER: SellerInfo = {
  legalName: "Anıl Semih Ekren",
  brand: "Çiçek Yapay",
  displayName: "Anıl Semih Ekren – Çiçek Yapay",
  taxOffice: "Zeytinburnu",
  vkn: "3300465209",
  mersis: "",
  address: DEFAULT_SELLER_ADDRESS,
  streetAddress: "Nuripaşa Mah. Merv Cad. No:73/A",
  postalCode: "34025",
  district: "Zeytinburnu",
  city: "İstanbul",
  phone: "0(507) 884 66 03",
  email: "info@cicekyapay.com",
  foundingYear: "2022",
};

/** Ayar tablosundaki değerlerden satıcı bilgisini üretir (boş alanlarda varsayılan). */
export function sellerFromSettings(map: Record<string, string | undefined>): SellerInfo {
  const pick = (key: string, fallback: string) => {
    const v = (map[key] ?? "").trim();
    return v || fallback;
  };
  const legalName = pick("seller_legal_name", DEFAULT_SELLER.legalName);
  const brand = pick("site_name", DEFAULT_SELLER.brand);
  const address = pick("address", DEFAULT_SELLER.address);
  const streetAddress = address.split(",")[0]?.trim() || DEFAULT_SELLER.streetAddress;
  const postalCode = address.match(/\b\d{5}\b/)?.[0] ?? DEFAULT_SELLER.postalCode;
  return {
    legalName,
    brand,
    displayName: `${legalName} – ${brand}`,
    taxOffice: pick("seller_tax_office", DEFAULT_SELLER.taxOffice),
    vkn: pick("seller_vkn", DEFAULT_SELLER.vkn),
    mersis: (map.seller_mersis ?? "").trim(),
    address,
    streetAddress,
    postalCode,
    district: DEFAULT_SELLER.district,
    city: DEFAULT_SELLER.city,
    phone: pick("phone", DEFAULT_SELLER.phone),
    email: pick("email", DEFAULT_SELLER.email),
    foundingYear: DEFAULT_SELLER.foundingYear,
  };
}

/** Google Haritalar gömme adresi için sorgu */
export function mapsEmbedUrl(address: string) {
  return `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`;
}
