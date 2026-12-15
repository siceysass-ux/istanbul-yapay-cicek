import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { DEFAULT_SELLER, sellerFromSettings, type SellerInfo } from "@/lib/seller";

/** Satıcı bilgilerini admin paneldeki ayarlardan okur (istek başına bir kez). */
export const getSellerInfo = cache(async (): Promise<SellerInfo> => {
  try {
    const rows = await prisma.setting.findMany({
      where: {
        key: { in: ["seller_legal_name", "seller_tax_office", "seller_vkn", "seller_mersis", "address", "site_name", "phone", "email"] },
      },
    });
    const map: Record<string, string> = {};
    for (const r of rows) map[r.key] = r.value;
    return sellerFromSettings(map);
  } catch {
    return DEFAULT_SELLER;
  }
});
