import { servePublicAsset } from "@/lib/public-asset-route";

// public/products altında bulunan dosyaları Next.js doğrudan servis eder; bu route
// sadece yeni sürümde EKSİK olan görseller için devreye girer: yedekten sunar, eksik
// küçük sürümü (-480w.webp) ana webp'den üretir.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;
  return servePublicAsset("products", segments);
}
