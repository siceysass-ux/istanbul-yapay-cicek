"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { clearMetaSettingsCache } from "@/lib/meta-capi";

export async function updateSettingsAction(
  formData: FormData
): Promise<{ ok?: boolean; error?: string }> {
  try {
    await requireAdmin();
  } catch {
    return { error: "Yetkisiz işlem." };
  }

  const keys = [
    "site_name",
    "phone",
    "email",
    "address",
    "whatsapp",
    "seller_legal_name",
    "seller_tax_office",
    "seller_vkn",
    "seller_mersis",
    "google_ads_id",
    "google_ads_purchase_label",
    "google_ads_whatsapp_label",
    "ga4_id",
    "meta_pixel_id",
    "meta_test_event_code",
    "social_proof_enabled",
  ];

  try {
    for (const key of keys) {
      const raw = formData.get(key);
      if (raw !== null) {
        const value = String(raw).trim();
        await prisma.setting.upsert({
          where: { key },
          update: { value },
          create: { key, value },
        });
      }
    }

    // CAPI erişim anahtarı: panelde geri gösterilmez; alan boş bırakılırsa mevcut değer korunur.
    const capiToken = String(formData.get("meta_capi_token") ?? "").trim();
    const clearCapi = formData.get("meta_capi_token_clear") === "on";
    if (clearCapi) {
      await prisma.setting.deleteMany({ where: { key: "meta_capi_token" } });
    } else if (capiToken) {
      await prisma.setting.upsert({
        where: { key: "meta_capi_token" },
        update: { value: capiToken },
        create: { key: "meta_capi_token", value: capiToken },
      });
    }
    clearMetaSettingsCache();

    const newPassword = (formData.get("new_admin_password") as string)?.trim() ?? "";
    if (newPassword) {
      if (newPassword.length < 6) {
        return { error: "Yeni yönetici şifresi en az 6 karakter olmalıdır." };
      }
      const passwordHash = await hashPassword(newPassword);
      await prisma.user.updateMany({
        where: { role: "ADMIN" },
        data: { passwordHash },
      });
    }

    revalidatePath("/admin/ayarlar");
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    console.error(err);
    return { error: "Ayarlar güncellenemedi." };
  }
}
