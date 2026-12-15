"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { DatabaseBackup, History, Loader2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createBackupAction, restoreBackupAction } from "@/app/admin/yedekler/actions";
import type { BackupInfo, RestoreStatus } from "@/lib/backup";

const TAG_LABEL: Record<BackupInfo["tag"], string> = {
  auto: "Otomatik",
  manual: "Manuel",
  "pre-restore": "Geri yükleme öncesi",
};

function fmtSize(kb: number) {
  return kb > 1024 ? `${(kb / 1024).toFixed(0)} MB` : `${kb} KB`;
}

export function BackupPanel({ backups, status }: { backups: BackupInfo[]; status: RestoreStatus }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [target, setTarget] = useState<string | null>(null);
  const [confirmText, setConfirmText] = useState("");
  const [waiting, setWaiting] = useState(false);
  const running = status.state === "running" || waiting;

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => router.refresh(), 3000);
    const stop = setTimeout(() => setWaiting(false), 20000);
    return () => {
      clearInterval(t);
      clearTimeout(stop);
    };
  }, [running, router]);

  const createBackup = () =>
    startTransition(async () => {
      const res = await createBackupAction();
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Yedekleme başlatıldı, birkaç saniye içinde listede görünecek.");
      setWaiting(true);
    });

  const restore = () =>
    startTransition(async () => {
      if (!target) return;
      const res = await restoreBackupAction(target, confirmText);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Geri yükleme başlatıldı. Site birkaç saniye yeniden başlayabilir.");
      setTarget(null);
      setConfirmText("");
      setWaiting(true);
    });

  return (
    <div className="space-y-5">
      {status.state === "running" && (
        <div className="flex items-center gap-2 rounded-2xl border border-accent/30 bg-accent/5 p-4 text-sm">
          <Loader2 className="h-4 w-4 animate-spin text-accent" /> Geri yükleme sürüyor: {status.name}
        </div>
      )}
      {status.state === "done" && (
        <div className="rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
          Son geri yükleme tamamlandı: {status.name}
        </div>
      )}
      {status.state === "failed" && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Son geri yükleme başarısız oldu: {status.name}. Önceki durum &quot;Geri yükleme öncesi&quot; yedeğinde saklıdır.
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={createBackup} disabled={pending || running}>
          {pending || waiting ? <Loader2 className="h-4 w-4 animate-spin" /> : <DatabaseBackup className="h-4 w-4" />} Şimdi Yedek Al
        </Button>
        <p className="text-xs text-muted">Son 14 otomatik, 20 manuel ve 10 geri yükleme öncesi yedek saklanır.</p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-primary/10 bg-white">
        {backups.length === 0 ? (
          <p className="p-6 text-sm text-muted">Henüz yedek yok.</p>
        ) : (
          <ul className="divide-y divide-primary/8">
            {backups.map((b) => (
              <li key={b.name} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">
                    {new Date(b.createdAt).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" })}{" "}
                    <span className="ml-1 rounded-full bg-primary/8 px-2 py-0.5 text-[11px] font-medium">{TAG_LABEL[b.tag]}</span>
                  </p>
                  <p className="text-xs text-muted">
                    {b.products} ürün · {b.orders} sipariş · {b.publicFiles} dosya · {fmtSize(b.sizeKb)}
                  </p>
                </div>
                <Button variant="outline" size="sm" disabled={running} onClick={() => { setTarget(b.name); setConfirmText(""); }}>
                  <History className="h-4 w-4" /> Bu ana dön
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {target && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4" onClick={() => setTarget(null)}>
          <div className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 text-red-600">
              <ShieldAlert className="h-5 w-5" />
              <h2 className="font-serif text-lg font-semibold">Siteyi geri yükle</h2>
            </div>
            <p className="text-sm text-muted">
              Veritabanı, görseller ve site kodu seçilen yedeğin anına döner. <strong>Bu yedekten sonra gelen siparişler,
              müşteri kayıtları ve ürün değişiklikleri kaybolur.</strong> İşlemden önce otomatik bir güvenlik yedeği alınır.
            </p>
            <p className="text-xs font-mono text-muted">{target}</p>
            <Input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder="Onaylamak için GERİ YÜKLE yazın" />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setTarget(null)}>Vazgeç</Button>
              <Button onClick={restore} disabled={pending || confirmText.trim().toLocaleUpperCase("tr-TR") !== "GERİ YÜKLE"}>
                {pending && <Loader2 className="h-4 w-4 animate-spin" />} Geri Yükle
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
