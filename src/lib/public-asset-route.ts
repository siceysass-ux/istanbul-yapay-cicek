import { mkdir, readFile, rename, writeFile } from "fs/promises";
import path from "path";
import { findPublicAsset } from "@/lib/restore-public-assets";

/**
 * public altında bulunmayan dosyalar için ortak servis: önce yedeklerden bulur
 * (restore-public-assets), `-480w.webp` gibi küçük bir sürüm eksikse ana webp'den
 * anında üretip kaydeder. Next.js var olan public dosyalarını doğrudan servis eder;
 * bu kod yalnızca eksik dosyalarda çalışır.
 */

const TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
  ".glb": "model/gltf-binary",
  ".mp4": "video/mp4",
};

const VARIANT_RE = /^(.+)-(\d{2,4})w\.webp$/;
const ALLOWED_VARIANT_WIDTHS = new Set([480]);

const CACHE = "public, max-age=604800, stale-while-revalidate=86400";

async function createVariant(relPath: string): Promise<string | null> {
  const m = relPath.match(VARIANT_RE);
  if (!m || !ALLOWED_VARIANT_WIDTHS.has(Number(m[2]))) return null;
  const source = await findPublicAsset(`${m[1]}.webp`);
  if (!source) return null;

  const sharp = (await import("sharp")).default;
  sharp.concurrency(1);
  const data = await sharp(await readFile(source), { limitInputPixels: 40_000_000 })
    .resize({ width: Number(m[2]), withoutEnlargement: true })
    .webp({ quality: 70, alphaQuality: 88, effort: 4 })
    .toBuffer();

  const target = path.join(path.dirname(source), path.basename(relPath));
  try {
    await mkdir(path.dirname(target), { recursive: true });
    const tmp = `${target}.${process.pid}.tmp`;
    await writeFile(tmp, data);
    await rename(tmp, target);
  } catch (err) {
    console.error("[assets] varyant kaydedilemedi:", relPath, err);
  }
  return target;
}

export async function servePublicAsset(prefix: "products" | "hero", segments: string[] | undefined): Promise<Response> {
  if (!segments?.length || segments.some((s) => s === ".." || s.includes("/") || s.includes("\\"))) {
    return new Response("Not found", { status: 404 });
  }
  const ext = path.extname(segments[segments.length - 1]).toLowerCase();
  const type = TYPES[ext];
  if (!type) return new Response("Not found", { status: 404 });

  const rel = [prefix, ...segments].join("/");
  let file = await findPublicAsset(rel);
  if (!file) {
    try {
      file = await createVariant(rel);
    } catch (err) {
      console.error("[assets] varyant üretilemedi:", rel, err);
    }
  }
  if (!file) return new Response("Not found", { status: 404 });

  const body = await readFile(file);
  return new Response(new Uint8Array(body), {
    headers: { "Content-Type": type, "Cache-Control": CACHE },
  });
}
