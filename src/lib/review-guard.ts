import type { NextRequest } from "next/server";

/** Müşteri yorumları için basit, bellek içi istek sınırı (tek Node süreci için yeterli). */
const buckets = new Map<string, number[]>();

export function clientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "bilinmiyor"
  );
}

/** `windowMs` içinde `limit` isteği aşan anahtar için false döner. */
export function allowRequest(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const list = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= limit) {
    buckets.set(key, list);
    return false;
  }
  list.push(now);
  buckets.set(key, list);
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k);
  }
  return true;
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Yorum fotoğrafları yalnızca yorum yükleme klasöründen gelebilir. */
export const REVIEW_IMAGE_RE = /^\/products\/yorum\/[a-z0-9]+-[a-f0-9]{8}\.webp$/;
