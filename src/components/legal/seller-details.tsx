import type { SellerInfo } from "@/lib/seller";

/**
 * Yasal sayfalarda kullanılan satıcı bilgisi listesi (Mesafeli Sözleşmeler Yönetmeliği
 * md. 5: ad soyad, vergi kimlik numarası, merkez adresi, iletişim).
 */
export function SellerDetails({
  seller,
  nameLabel = "Satıcı",
  addressLabel = "Merkez ve İade Adresi",
}: {
  seller: SellerInfo;
  nameLabel?: string;
  addressLabel?: string;
}) {
  return (
    <ul>
      <li>
        <strong>{nameLabel}:</strong> {seller.displayName}
      </li>
      <li>
        <strong>Vergi Dairesi / VKN:</strong> {seller.taxOffice} / {seller.vkn}
      </li>
      {seller.mersis && (
        <li>
          <strong>MERSİS No:</strong> {seller.mersis}
        </li>
      )}
      <li>
        <strong>{addressLabel}:</strong> {seller.address}
      </li>
      <li>
        <strong>Telefon / WhatsApp:</strong> {seller.phone}
      </li>
      <li>
        <strong>E-posta:</strong> {seller.email}
      </li>
    </ul>
  );
}
