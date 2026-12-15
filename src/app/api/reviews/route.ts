import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { allowRequest, clientIp, escapeHtml, REVIEW_IMAGE_RE } from "@/lib/review-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Ürünü teslim alan / ödemesi alınmış sipariş durumları
const PURCHASED_STATUSES = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"];

const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Müşterinin bu ürünü gerçekten satın alıp almadığını sipariş e-postasından kontrol eder. */
async function isVerifiedBuyer(productId: string, email: string): Promise<boolean> {
  if (!email) return false;
  const orders = await prisma.order.findMany({
    where: { status: { in: PURCHASED_STATUSES }, items: { contains: productId }, email: { not: null } },
    select: { email: true },
    take: 200,
  });
  return orders.some((o) => o.email?.trim().toLowerCase() === email);
}

export async function POST(req: NextRequest) {
  try {
    const ip = clientIp(req);
    if (!allowRequest(`review:${ip}`, 10, 60 * 60 * 1000)) {
      return NextResponse.json({ error: "Çok fazla yorum gönderdiniz. Lütfen daha sonra tekrar deneyin." }, { status: 429 });
    }

    const data = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!data) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });

    // Bot tuzağı: gerçek kullanıcı bu gizli alanı görmez, doldurmaz
    if (str(data.website, 200)) return NextResponse.json({ success: true });

    const productId = str(data.productId, 64);
    const name = str(data.name, 60);
    const location = str(data.location, 40);
    const email = str(data.email, 120).toLowerCase();
    const title = str(data.title, 100);
    const body = typeof data.body === "string" ? data.body.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, 2000) : "";
    const rating = Number(data.rating);
    const images = Array.isArray(data.images)
      ? [...new Set(data.images.filter((u): u is string => typeof u === "string" && REVIEW_IMAGE_RE.test(u)))].slice(0, 3)
      : [];

    if (!productId || name.length < 2) return NextResponse.json({ error: "Lütfen adınızı girin." }, { status: 400 });
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return NextResponse.json({ error: "Lütfen 1-5 arası puan verin." }, { status: 400 });
    if (body.length < 10) return NextResponse.json({ error: "Yorumunuz en az 10 karakter olmalı." }, { status: 400 });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "E-posta adresi geçersiz." }, { status: 400 });
    if ((`${title} ${body}`.match(/https?:\/\/|www\./gi) ?? []).length > 1) {
      return NextResponse.json({ error: "Yorumda bağlantı paylaşılamaz." }, { status: 400 });
    }

    const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true, name: true, slug: true } });
    if (!product) return NextResponse.json({ error: "Ürün bulunamadı" }, { status: 404 });

    // Aynı kişi aynı ürüne art arda yorum gönderemesin
    const duplicate = await prisma.review.findFirst({
      where: { productId, body, createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
      select: { id: true },
    });
    if (duplicate) return NextResponse.json({ success: true });

    const verified = await isVerifiedBuyer(productId, email);

    // E-posta yayınlanmaz ve saklanmaz; yalnızca satın alma doğrulaması için kullanılır.
    await prisma.review.create({
      data: {
        productId,
        userId: null,
        authorName: name,
        authorLocation: location || null,
        rating,
        title: title || null,
        body,
        images: JSON.stringify(images),
        verified,
        status: "PENDING",
      },
    });

    const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cicekyapay.com";
    void sendEmail({
      to: "info@cicekyapay.com",
      subject: `Yeni ürün yorumu (${rating}★) — onay bekliyor`,
      html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#202010;max-width:600px">
        <h2 style="margin:0 0 12px">Yeni müşteri yorumu onay bekliyor</h2>
        <p><b>Ürün:</b> ${escapeHtml(product.name)}</p>
        <p><b>Puan:</b> ${"★".repeat(rating)}${"☆".repeat(5 - rating)} · <b>${escapeHtml(name)}</b>${location ? ` (${escapeHtml(location)})` : ""}${verified ? " · Doğrulanmış alıcı" : ""}</p>
        ${title ? `<p><b>${escapeHtml(title)}</b></p>` : ""}
        <p style="white-space:pre-line">${escapeHtml(body)}</p>
        ${images.length ? `<p>${images.length} fotoğraf eklendi.</p>` : ""}
        <p><a href="${site}/admin/yorumlar?status=PENDING" style="background:#2a2520;color:#f5ede0;padding:10px 20px;border-radius:20px;text-decoration:none">Onayla / Reddet</a></p>
      </div>`,
    }).catch(() => {});

    return NextResponse.json({ success: true, verified });
  } catch (err) {
    console.error("Yorum oluşturma hatası:", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
