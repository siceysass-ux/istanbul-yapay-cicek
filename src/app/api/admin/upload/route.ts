import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";
import { saveUploadAsWebp, UploadImageError } from "@/lib/image-webp";
import { slugify } from "@/lib/utils";

// Admin panelden görsel yükleme: her dosya webp'ye çevrilip /products/<klasör>/ altına kaydedilir.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 15 * 1024 * 1024;

export async function POST(req: NextRequest) {
  const session = await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  }

  const folder = slugify(String(form.get("folder") ?? "")) || "yuklenen";
  const files = form.getAll("file").filter((f): f is File => typeof f === "object" && f !== null && "arrayBuffer" in f);
  if (files.length === 0) return NextResponse.json({ error: "Dosya seçilmedi" }, { status: 400 });

  const uploaded: { url: string; name: string; size: number; width: number; height: number }[] = [];
  for (const file of files) {
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: `${file.name}: dosya 15 MB'tan büyük` }, { status: 413 });
    }
    // Tür kontrolü dosyanın kendi imzasıyla (magic bytes) saveUploadAsWebp içinde yapılır.
    try {
      const saved = await saveUploadAsWebp(Buffer.from(await file.arrayBuffer()), folder);
      uploaded.push({ url: saved.url, name: file.name, size: saved.size, width: saved.width, height: saved.height });
    } catch (err) {
      if (err instanceof UploadImageError) {
        return NextResponse.json({ error: `${file.name}: ${err.message}` }, { status: 400 });
      }
      console.error("[upload] kaydetme hatası:", err);
      return NextResponse.json({ error: `${file.name}: görsel kaydedilemedi` }, { status: 500 });
    }
  }

  return NextResponse.json({ files: uploaded });
}
