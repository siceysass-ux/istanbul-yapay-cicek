import { BackupPanel } from "@/components/admin/backup-panel";
import { getRestoreStatus, listBackups } from "@/lib/backup";

export const dynamic = "force-dynamic";

export default async function AdminBackupsPage() {
  const [backups, status] = await Promise.all([listBackups(), getRestoreStatus()]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold">Yedekler ve Geri Yükleme</h1>
        <p className="text-sm text-muted">
          Veritabanı, ürün görselleri ve site kodu her gece 03:00&apos;te otomatik yedeklenir. Hatalı bir değişiklik,
          çökme veya saldırı durumunda siteyi seçtiğiniz ana döndürebilirsiniz.
        </p>
      </div>
      <BackupPanel backups={backups} status={status} />
    </div>
  );
}
