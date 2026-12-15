import { NextRequest, NextResponse } from "next/server";
import { saveUploadAsWebp, UploadImageError } from "@/lib/image-webp";
import { allowRequest, clientIp } from "@/lib/review-guard";

// Müşteri yorum fotoğrafı: giriş gerekmez, IP başına sınırlıdır; webp'ye çevrilip /products/yorum/ altına kaydedilir.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 10 * 1024 * 1024;

export async function POST(req: NextRequest) {
  if (!allowRequest(`review-upload:${clientIp(req)}`, 12, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Çok fazla fotoğraf yüklendi. Lütfen daha sonra tekrar deneyin." }, { status: 429 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  }

  const file = form.get("file");
  if (!file || typeof file !== "object" || !("arrayBuffer" in file)) {
    return NextResponse.json({ error: "Fotoğraf seçilmedi" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Fotoğraf 10 MB'tan büyük olamaz." }, { status: 413 });

  try {
    const saved = await saveUploadAsWebp(Buffer.from(await file.arrayBuffer()), "yorum");
    return NextResponse.json({ url: saved.url });
  } catch (err) {
    if (err instanceof UploadImageError) return NextResponse.json({ error: err.message }, { status: 400 });
    console.error("[yorum-foto] kaydetme hatası:", err);
    return NextResponse.json({ error: "Fotoğraf kaydedilemedi" }, { status: 500 });
  }
}
