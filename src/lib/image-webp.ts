import { randomBytes } from "crypto";
import { mkdir, rename, writeFile } from "fs/promises";
import path from "path";
import { findPublicAsset } from "./restore-public-assets";

/**
 * Site görselleri webp olarak servis edilir. Eski jpg/png dosyaları silinmez (eski
 * linkler 404 vermesin diye), ama veritabanına ve sayfalara her zaman webp adresi yazılır.
 */

const RASTER_RE = /\.(jpe?g|png)(\?.*)?$/i;
const LOCAL_PREFIXES = ["/products/", "/hero/"];

/** "/products/x/1.jpg?v=3" → "/products/x/1.webp?v=3" (yalnızca site içi jpg/png adresleri). */
export function webpCandidate(url: string): string | null {
  if (!url || !LOCAL_PREFIXES.some((p) => url.startsWith(p)) || !RASTER_RE.test(url)) return null;
  return url.replace(RASTER_RE, ".webp$2");
}

/** Aynı adda .webp dosyası sunucuda varsa webp adresini, yoksa adresin kendisini döner. */
export async function preferWebpUrl(url: string): Promise<string> {
  const candidate = webpCandidate(url?.trim() ?? "");
  if (!candidate) return url;
  const file = await findPublicAsset(candidate.split("?")[0]);
  return file ? candidate : url;
}

// Dikey Yapay Bahçe yükleyicisiyle aynı ayarlar
const MAX_SIDE = 1920;
const MAX_PIXELS = 40_000_000;
const WEBP_OPTIONS = { quality: 76, alphaQuality: 90, effort: 6 } as const;

/** Kullanıcıya gösterilebilecek yükleme hatası. */
export class UploadImageError extends Error {}

type ImageKind = "jpeg" | "png" | "webp" | "gif" | "heif";

/** Dosyanın gerçek türünü ilk baytlarından (imzasından) belirler; tarayıcının bildirdiği türe güvenmez. */
export function detectImageKind(buf: Buffer): ImageKind | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.subarray(0, 4).toString("latin1") === "RIFF" && buf.subarray(8, 12).toString("latin1") === "WEBP") return "webp";
  if (/^GIF8[79]a$/.test(buf.subarray(0, 6).toString("latin1"))) return "gif";
  // HEIC/HEIF (iPhone) ve AVIF: ISO-BMFF "ftyp" kutusu ve marka
  if (
    buf.subarray(4, 8).toString("latin1") === "ftyp" &&
    /^(heic|heix|hevc|hevx|heim|heis|mif1|msf1|avif|avis)$/.test(buf.subarray(8, 12).toString("latin1"))
  ) {
    return "heif";
  }
  return null;
}

type HeicDecode = (o: { buffer: Buffer }) => Promise<{ width: number; height: number; data: Uint8ClampedArray }>;

/**
 * Görseli webp'ye çevirir: en uzun kenar en fazla 1920px, EXIF yönü uygulanır.
 * iPhone HEIC (HEVC) dosyalarını sharp'ın hazır paketi açamaz; onlar libheif (wasm) ile
 * ham piksele çözülüp sharp'a verilir. AVIF zaten sharp ile açılır.
 */
export async function convertToWebp(buf: Buffer): Promise<{ data: Buffer; width: number; height: number }> {
  const kind = detectImageKind(buf);
  if (!kind) throw new UploadImageError("Yalnızca JPEG, PNG, WebP, GIF veya HEIC görsel yükleyebilirsiniz.");

  const sharp = (await import("sharp")).default;
  sharp.concurrency(1);

  let meta: { width?: number; height?: number; format?: string; compression?: string } | null = null;
  try {
    // Sadece başlık okunur; piksel sınırı aşağıda açık mesajla kontrol edilir
    meta = await sharp(buf, { limitInputPixels: false }).metadata();
  } catch {}

  const needsHeicDecode = kind === "heif" && (!meta || (meta.format === "heif" && meta.compression !== "av1"));
  let input: Buffer = buf;
  let raw: { width: number; height: number; channels: 4 } | undefined;
  if (needsHeicDecode) {
    if (meta?.width && meta?.height && meta.width * meta.height > MAX_PIXELS) {
      throw new UploadImageError("Görsel çözünürlüğü çok yüksek.");
    }
    try {
      const mod = (await import("heic-decode")) as unknown as { default?: HeicDecode } & HeicDecode;
      const decode = (mod.default ?? mod) as HeicDecode;
      const img = await decode({ buffer: buf });
      input = Buffer.from(img.data.buffer, img.data.byteOffset, img.data.byteLength);
      raw = { width: img.width, height: img.height, channels: 4 };
      meta = { width: img.width, height: img.height };
    } catch (err) {
      console.error("[upload] HEIC çözülemedi:", err instanceof Error ? err.message : err);
      throw new UploadImageError(
        'HEIC fotoğrafı açılamadı. Telefonda "Ayarlar › Kamera › Biçimler › En Uyumlu" seçip tekrar deneyin veya JPEG olarak gönderin.'
      );
    }
  }
  if (!meta?.width || !meta?.height) throw new UploadImageError("Görsel içeriği geçersiz veya desteklenmiyor.");
  if (meta.width * meta.height > MAX_PIXELS) throw new UploadImageError("Görsel çözünürlüğü çok yüksek.");

  try {
    let img = sharp(input, { limitInputPixels: MAX_PIXELS, ...(raw ? { raw } : {}) });
    img = raw ? img.removeAlpha() : img.rotate(); // libheif çıktısı zaten doğru yönde gelir
    const { data, info } = await img
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .webp(WEBP_OPTIONS)
      .toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height };
  } catch (err) {
    console.error("[upload] dönüştürme hatası:", err instanceof Error ? err.message : err);
    throw new UploadImageError("Görsel dönüştürülemedi (dosya bozuk veya desteklenmeyen biçim). JPEG/PNG olarak tekrar deneyin.");
  }
}

/**
 * Yüklenen görseli webp'ye çevirip public/products/<klasör>/ altına kaydeder ve
 * site adresini döner. Next.js sonradan eklenen public dosyalarını açılışta görmediği
 * için bu dosyalar /products/[...path] route'u üzerinden servis edilir.
 * Dosya adı zaman + rastgele ek olduğu için var olan bir dosyanın üzerine yazılmaz.
 */
export async function saveUploadAsWebp(
  input: Buffer,
  folder: string
): Promise<{ url: string; width: number; height: number; size: number }> {
  const { data, width, height } = await convertToWebp(input);

  const safeFolder = folder.replace(/[^a-z0-9-]/g, "").slice(0, 120) || "yuklenen";
  const name = `${Date.now().toString(36)}-${randomBytes(4).toString("hex")}.webp`;
  const dir = path.join(process.cwd(), "public", "products", safeFolder);
  await mkdir(dir, { recursive: true });

  const target = path.join(dir, name);
  await writeFile(`${target}.tmp`, data, { flag: "wx" });
  await rename(`${target}.tmp`, target);

  return { url: `/products/${safeFolder}/${name}`, width, height, size: data.length };
}
