"use client";

import { useActionState } from "react";
import { Loader2, Lock, CheckCircle2, BarChart2, BellRing } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateSettingsAction } from "@/app/admin/ayarlar/actions";
import { DEFAULT_SELLER } from "@/lib/seller";

export function SettingsForm({ initial }: { initial: Record<string, string> }) {
  const [state, formAction, pending] = useActionState(
    async (_prev: { ok?: boolean; error?: string } | null, formData: FormData) => {
      const result = await updateSettingsAction(formData);
      if (result?.error) {
        toast.error(result.error);
        return result;
      }
      toast.success("Ayarlar başarıyla kaydedildi!");
      return { ok: true };
    },
    null
  );

  return (
    <form action={formAction} className="max-w-2xl space-y-6">
      <div className="rounded-2xl border border-primary/10 bg-white p-6 shadow-2xs space-y-4">
        <h2 className="font-serif text-lg font-semibold">Genel Mağaza Bilgileri</h2>
        <div>
          <label className="block text-sm font-medium mb-1.5">Site Adı</label>
          <Input name="site_name" defaultValue={initial.site_name || "Çiçek Yapay"} placeholder="Çiçek Yapay" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium mb-1.5">Telefon</label>
            <Input name="phone" defaultValue={initial.phone || "0(507) 884 66 03"} placeholder="0(507) 884 66 03" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">E-posta</label>
            <Input name="email" type="email" defaultValue={initial.email || "info@cicekyapay.com"} placeholder="info@cicekyapay.com" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5">Adres</label>
          <Input
            name="address"
            defaultValue={initial.address || DEFAULT_SELLER.address}
            placeholder={DEFAULT_SELLER.address}
          />
          <p className="mt-1 text-xs text-muted">
            Footer, iletişim, hakkımızda, sözleşmeler ve Google şemasında bu adres kullanılır (vergi levhasıyla aynı yazılmalı).
          </p>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5">WhatsApp Numarası (Ülke Kodu ile)</label>
          <Input name="whatsapp" defaultValue={initial.whatsapp || "905078846603"} placeholder="905078846603" />
        </div>
      </div>

      {/* Satıcı (yasal) bilgileri — Mesafeli Sözleşmeler Yönetmeliği */}
      <div className="rounded-2xl border border-primary/10 bg-white p-6 shadow-2xs space-y-4">
        <h2 className="font-serif text-lg font-semibold">Satıcı Bilgileri (Yasal)</h2>
        <p className="text-xs text-muted">
          Mesafeli satış sözleşmesi, KVKK, gizlilik, iade sayfaları, footer ve iletişim sayfasında
          &quot;Satıcı: Ad Soyad – Site Adı&quot; olarak gösterilir. Vergi levhasındaki bilgilerle aynı olmalıdır.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium mb-1.5">Satıcı Ad Soyad / Ticaret Unvanı</label>
            <Input name="seller_legal_name" defaultValue={initial.seller_legal_name || DEFAULT_SELLER.legalName} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">Vergi Dairesi</label>
            <Input name="seller_tax_office" defaultValue={initial.seller_tax_office || DEFAULT_SELLER.taxOffice} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">Vergi Kimlik No (VKN)</label>
            <Input name="seller_vkn" inputMode="numeric" defaultValue={initial.seller_vkn || DEFAULT_SELLER.vkn} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">MERSİS No (varsa)</label>
            <Input name="seller_mersis" defaultValue={initial.seller_mersis || ""} placeholder="Boş bırakılırsa gösterilmez" />
          </div>
        </div>
      </div>

      {/* Reklam ve Dönüşüm Takip Kodları (Google Ads, GA4, Meta Pixel) */}
      <div className="rounded-2xl border border-accent/25 bg-white p-6 shadow-2xs space-y-4">
        <div className="flex items-center gap-2">
          <BarChart2 className="h-5 w-5 text-accent" />
          <h2 className="font-serif text-lg font-semibold">
            Reklam ve Dönüşüm Takip Kodları (Google Ads, GA4, Meta Pixel)
          </h2>
        </div>
        <p className="text-xs text-muted">
          Buraya girdiğiniz kimlik ve dönüşüm etiketleri anında tüm sitede aktif olur.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium mb-1">Google Ads Hesap ID</label>
            <Input
              name="google_ads_id"
              defaultValue={initial.google_ads_id || "AW-4312107150"}
              placeholder="AW-4312107150"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Google Analytics 4 (GA4) ID</label>
            <Input
              name="ga4_id"
              defaultValue={initial.ga4_id || ""}
              placeholder="G-XXXXXXXXXX"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Google Ads Satın Alma Dönüşüm Etiketi (Conversion Label)
            </label>
            <Input
              name="google_ads_purchase_label"
              defaultValue={initial.google_ads_purchase_label || ""}
              placeholder="Örn: AbCdEfGhIjKlMnOpQr"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Google Ads WhatsApp Tıklama Dönüşüm Etiketi
            </label>
            <Input
              name="google_ads_whatsapp_label"
              defaultValue={initial.google_ads_whatsapp_label || ""}
              placeholder="Örn: XyZaBcDeFgHiJkLmNo"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1">
              Meta (Facebook / Instagram) Pixel ID
            </label>
            <Input
              name="meta_pixel_id"
              defaultValue={initial.meta_pixel_id || ""}
              placeholder="Örn: 123456789012345"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1">
              Meta Conversions API (CAPI) Erişim Anahtarı
            </label>
            <Input
              name="meta_capi_token"
              type="password"
              autoComplete="new-password"
              defaultValue=""
              placeholder={
                initial.__has_capi_token
                  ? "Kayıtlı ✓ — değiştirmek için yenisini yapıştırın, boş bırakırsanız korunur"
                  : "Events Manager > Pixel > Ayarlar > Erişim anahtarı oluştur"
              }
            />
            <p className="mt-1 text-[11px] text-muted">
              Sunucu tarafı ölçüm içindir; yalnızca sunucuda saklanır, sitede veya bu formda görünmez.
            </p>
            {initial.__has_capi_token && (
              <label className="mt-2 flex items-center gap-2 text-[11px] text-muted">
                <input type="checkbox" name="meta_capi_token_clear" /> Kayıtlı anahtarı sil
              </label>
            )}
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1">
              Meta Test Olay Kodu (yalnızca test sırasında)
            </label>
            <Input
              name="meta_test_event_code"
              defaultValue={initial.meta_test_event_code || ""}
              placeholder="Örn: TEST12345 — test bitince boşaltın"
            />
          </div>
        </div>
      </div>

      {/* Sol Alt Satın Alma Bildirimleri Ayarı */}
      <div className="rounded-2xl border border-primary/10 bg-white p-6 shadow-2xs space-y-3">
        <div className="flex items-center gap-2">
          <BellRing className="h-4 w-4 text-accent" />
          <h2 className="font-serif text-lg font-semibold">Sol Alt Satın Alma Bildirimleri</h2>
        </div>
        <div>
          <select
            name="social_proof_enabled"
            defaultValue={initial.social_proof_enabled ?? "true"}
            className="h-11 w-full rounded-xl border border-primary/15 bg-white px-4 text-sm font-medium focus:border-accent focus:outline-none"
          >
            <option value="true">Açık (Sitede Sol Altta Göster)</option>
            <option value="false">Kapalı (Reklam İnceleme Sürecinde Gizle)</option>
          </select>
        </div>
      </div>

      {/* Yönetici Şifresi Güncelleme */}
      <div className="rounded-2xl border border-primary/10 bg-white p-6 shadow-2xs space-y-4">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-accent" />
          <h2 className="font-serif text-lg font-semibold">Admin Panel Şifresini Değiştir</h2>
        </div>
        <p className="text-xs text-muted">
          Şifrenizi değiştirmek istemiyorsanız bu alanı boş bırakabilirsiniz.
        </p>
        <div>
          <label className="block text-sm font-medium mb-1.5">Yeni Yönetici Şifresi</label>
          <Input
            name="new_admin_password"
            type="password"
            autoComplete="new-password"
            placeholder="En az 6 karakterli yeni şifre (opsiyonel)"
          />
        </div>
      </div>

      {state?.error && (
        <p className="rounded-xl bg-red-500/10 px-4 py-2.5 text-sm text-red-600">{state.error}</p>
      )}
      {state?.ok && (
        <p className="flex items-center gap-2 rounded-xl bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4" /> Değişiklikler veritabanına kaydedildi.
        </p>
      )}

      <Button type="submit" disabled={pending} size="lg">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Ayarları Kaydet"}
      </Button>
    </form>
  );
}
