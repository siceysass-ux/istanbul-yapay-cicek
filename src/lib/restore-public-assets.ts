import { copyFile, mkdir, readdir, realpath, stat, utimes, writeFile } from "fs/promises";
import os from "os";
import path from "path";
import { userHome } from "./user-home";

/**
 * Hostinger her deploy'da yeni bir hbuilds/<sürüm>/nodejs klasörü açar ve `public`
 * sadece yüklenen paketten gelir. Sunucuda sonradan eklenmiş görseller bu yüzden
 * yeni sürümde kaybolur. Buradaki fonksiyonlar eksik dosyaları gece yedeklerinden ve
 * eski sürüm klasörlerinden bulur / kopyalar. Var olan dosyaya dokunmaz, hiçbir şey silmez.
 */

const BACKUP_NAME_RE = /^\d{8}-\d{6}-(auto|manual|pre-restore)$/;

async function isDir(p: string) {
  try {
    return (await stat(p)).isDirectory();
  } catch {
    return false;
  }
}

async function isFile(p: string) {
  try {
    return (await stat(p)).isFile();
  } catch {
    return false;
  }
}

async function appDir() {
  return realpath(process.cwd()).catch(() => process.cwd());
}

/** Sitenin kök klasörü (…/domains/cicekyapay.com) ve yedek klasörü adayları. */
function roots(currentAppDir: string) {
  // currentAppDir = …/domains/cicekyapay.com/hbuilds/versions/<sürüm>/nodejs
  const norm = currentAppDir.split(path.sep).join("/");
  const hb = norm.indexOf("/hbuilds/");
  const siteFromCwd = hb > 0 ? norm.slice(0, hb) : undefined;
  const home = userHome();
  const sites = Array.from(
    new Set(
      [process.env.CICEK_SITE, siteFromCwd, path.join(home, "domains", "cicekyapay.com")].filter(Boolean) as string[]
    )
  );
  const backups = Array.from(
    new Set(
      [
        process.env.CICEK_BACKUP_ROOT,
        path.join(home, "backups", "cicekyapay"),
        path.join(os.homedir(), "backups", "cicekyapay"),
      ].filter(Boolean) as string[]
    )
  );
  return { sites, backups };
}

let sourcesCache: { at: number; list: string[] } | null = null;

/** Eksik dosyaların aranacağı public klasörleri: önce yedekler, sonra eski sürümler (en yeni önce). */
export async function listAssetSources(): Promise<string[]> {
  if (sourcesCache && Date.now() - sourcesCache.at < 10 * 60_000) return sourcesCache.list;
  const current = await appDir();
  const { sites, backups } = roots(current);
  const list: string[] = [];

  for (const root of backups) {
    try {
      const names = (await readdir(root)).filter((n) => BACKUP_NAME_RE.test(n)).sort().reverse();
      for (const n of names) {
        const p = path.join(root, n, "public");
        if (await isDir(p)) list.push(p);
      }
    } catch {}
  }

  for (const site of sites) {
    for (const hbuilds of [path.join(site, "hbuilds", "versions"), path.join(site, "hbuilds")]) {
    try {
      const dirs: { p: string; m: number }[] = [];
      for (const n of await readdir(hbuilds)) {
        if (n === "current" || n === "versions") continue;
        const app = path.join(hbuilds, n, "nodejs");
        const pub = path.join(app, "public");
        if (!(await isDir(pub))) continue;
        const real = await realpath(app).catch(() => app);
        if (real === current) continue;
        dirs.push({ p: pub, m: (await stat(pub)).mtimeMs });
      }
      dirs.sort((a, b) => b.m - a.m);
      list.push(...dirs.map((d) => d.p));
    } catch {}
    }
  }

  const unique = Array.from(new Set(list));
  sourcesCache = { at: Date.now(), list: unique };
  return unique;
}

/**
 * public altındaki göreli bir dosyayı (ör. "products/x/1.jpg") önce mevcut sürümde,
 * sonra yedeklerde arar. Yedekte bulursa mevcut sürüme de kopyalar.
 */
export async function findPublicAsset(relPath: string): Promise<string | null> {
  const clean = path.posix.normalize(relPath).replace(/^\/+/, "");
  if (!clean || clean.startsWith("..") || clean.includes("\0")) return null;

  const target = path.join(await appDir(), "public", clean);
  if (await isFile(target)) return target;

  for (const src of await listAssetSources()) {
    const candidate = path.join(src, clean);
    if (!candidate.startsWith(src)) continue;
    if (await isFile(candidate)) {
      try {
        await mkdir(path.dirname(target), { recursive: true });
        await copyFile(candidate, target);
        return target;
      } catch {
        return candidate;
      }
    }
  }
  return null;
}

/** src altındaki, dst'de olmayan dosyaları kopyalar; kopyalanan dosya sayısını döner. */
async function copyMissing(src: string, dst: string): Promise<number> {
  let copied = 0;
  let entries;
  try {
    entries = await readdir(src, { withFileTypes: true });
  } catch {
    return 0;
  }
  for (const e of entries) {
    const s = path.join(src, e.name);
    const d = path.join(dst, e.name);
    if (e.isDirectory()) {
      copied += await copyMissing(s, d);
    } else if (e.isFile() && !(await isFile(d))) {
      await mkdir(dst, { recursive: true });
      await copyFile(s, d);
      copied++;
    }
  }
  return copied;
}

export async function restoreMissingPublicAssets() {
  if (process.env.NODE_ENV !== "production" || process.env.CICEK_DISABLE_ASSET_HEAL === "1") return;

  const current = await appDir();
  const target = path.join(current, "public");
  if (!(await isDir(target))) {
    console.log("[assets] public klasörü yok, atlandı");
    return;
  }

  const sources = await listAssetSources();
  console.log(`[assets] başlangıç kontrolü: ${sources.length} kaynak bulundu`);
  if (sources.length === 0) {
    // Teşhis: hangi klasörlere bakıldı, ne hata alındı
    const { sites, backups } = roots(current);
    console.log(`[assets] cwd=${process.cwd()} real=${current} home=${os.homedir()} uid=${process.getuid?.()}`);
    for (const p of [...backups, ...sites.map((s) => path.join(s, "hbuilds")), path.dirname(current), path.dirname(path.dirname(current))]) {
      try {
        const names = await readdir(p);
        console.log(`[assets] ${p}: ${names.length} öğe [${names.slice(0, 8).join(", ")}]`);
      } catch (err) {
        console.log(`[assets] ${p}: ${(err as NodeJS.ErrnoException).code ?? String(err)}`);
      }
    }
  }
  if (sources.length === 0) return;

  let total = 0;
  for (const src of sources) {
    try {
      total += await copyMissing(src, target);
    } catch (err) {
      console.error("[assets] kopyalama hatası:", err);
    }
  }
  console.log(`[assets] ${total} eksik dosya geri yüklendi`);

  if (total > 0) {
    // Next.js public dosya listesini açılışta okur: yeni dosyaların doğrudan servis
    // edilmesi için Passenger'a yeniden başlatma sinyali ver. Sonraki açılışta eksik
    // kalmadığı için tekrar etmez. (Bu arada /products/… route'u eksikleri sunar.)
    try {
      const tmp = path.join(current, "tmp");
      await mkdir(tmp, { recursive: true });
      const restartFile = path.join(tmp, "restart.txt");
      await writeFile(restartFile, new Date().toISOString());
      const now = new Date();
      await utimes(restartFile, now, now);
    } catch (err) {
      console.error("[assets] yeniden başlatma sinyali verilemedi:", err);
    }
  }
}
