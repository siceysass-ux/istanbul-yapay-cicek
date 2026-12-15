"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { BACKUP_NAME_RE, getRestoreStatus, runScript } from "@/lib/backup";

export async function createBackupAction(): Promise<{ ok?: boolean; error?: string }> {
  try {
    await requireAdmin();
  } catch {
    return { error: "Yetkisiz işlem." };
  }
  if ((await getRestoreStatus()).state === "running") return { error: "Geri yükleme sürüyor." };
  runScript("cicek-backup.sh", ["manual"]);
  revalidatePath("/admin/yedekler");
  return { ok: true };
}

export async function restoreBackupAction(
  name: string,
  confirmText: string
): Promise<{ ok?: boolean; error?: string }> {
  try {
    await requireAdmin();
  } catch {
    return { error: "Yetkisiz işlem." };
  }
  if (!BACKUP_NAME_RE.test(name)) return { error: "Geçersiz yedek." };
  if (confirmText.trim().toLocaleUpperCase("tr-TR") !== "GERİ YÜKLE") return { error: "Onay metni hatalı." };
  if ((await getRestoreStatus()).state === "running") return { error: "Zaten bir geri yükleme sürüyor." };
  runScript("cicek-restore.sh", [name]);
  revalidatePath("/admin/yedekler");
  return { ok: true };
}
