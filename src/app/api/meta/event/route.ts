import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendMetaEvent } from "@/lib/meta-capi";

export const dynamic = "force-dynamic";

/**
 * Tarayıcıdaki Pixel olaylarının sunucu (CAPI) kopyası.
 * Tarayıcı bu uca yalnızca ziyaretçi çerezlere onay verdiyse istek atar.
 *
 * Purchase olayında tutar/ürünler istemciden DEĞİL veritabanından alınır;
 * böylece dışarıdan sahte satış gönderilemez.
 */

const ALLOWED = new Set([
  "PageView",
  "ViewContent",
  "AddToCart",
  "InitiateCheckout",
  "Contact",
  "Lead",
  "Purchase",
]);

const PAID_STATUSES = new Set(["PAID", "PROCESSING", "SHIPPED", "DELIVERED"]);
const sentPurchases = new Map<string, number>();
const PURCHASE_TTL_MS = 48 * 60 * 60 * 1000;

function rememberPurchase(id: string) {
  const now = Date.now();
  for (const [k, t] of sentPurchases) if (now - t > PURCHASE_TTL_MS) sentPurchases.delete(k);
  if (sentPurchases.has(id)) return false;
  sentPurchases.set(id, now);
  return true;
}

function clientIp(req: NextRequest) {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]?.trim() || null;
  return req.headers.get("x-real-ip") || req.headers.get("cf-connecting-ip") || null;
}

function str(v: unknown, max = 200) {
  return typeof v === "string" ? v.slice(0, max) : undefined;
}

function num(v: unknown) {
  return typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.round(v * 100) / 100 : undefined;
}

/** İstemciden gelen custom_data'yı yalnızca bilinen alanlarla sınırla. */
function sanitizeCustomData(raw: unknown) {
  if (!raw || typeof raw !== "object") return {};
  const r = raw as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  const value = num(r.value);
  if (value !== undefined) out.value = value;
  out.currency = "TRY";
  const name = str(r.content_name);
  if (name) out.content_name = name;
  const type = str(r.content_type, 20);
  if (type) out.content_type = type;
  if (Array.isArray(r.content_ids)) {
    const ids = r.content_ids.filter((x): x is string => typeof x === "string").map((x) => x.slice(0, 100)).slice(0, 50);
    if (ids.length) out.content_ids = ids;
  }
  if (Array.isArray(r.contents)) {
    const contents = r.contents
      .filter((c): c is Record<string, unknown> => !!c && typeof c === "object")
      .slice(0, 50)
      .map((c) => ({
        id: str(c.id, 100),
        quantity: typeof c.quantity === "number" ? Math.max(1, Math.floor(c.quantity)) : 1,
        item_price: num(c.item_price),
      }))
      .filter((c) => c.id);
    if (contents.length) out.contents = contents;
  }
  const numItems = num(r.num_items);
  if (numItems !== undefined) out.num_items = Math.floor(numItems);
  return out;
}

async function buildPurchase(orderNumber: string) {
  const order = await prisma.order.findUnique({ where: { orderNumber } });
  if (!order) return null;
  if (order.status === "CANCELLED" || order.status === "REFUNDED") return null;
  // Kartla ödemede yalnız tahsil edilmiş siparişler satış sayılır
  if (order.paymentMethod === "card" && !PAID_STATUSES.has(order.status)) return null;

  let items: { productId?: string; name?: string; price?: number; quantity?: number }[] = [];
  try {
    items = JSON.parse(order.items);
  } catch {
    items = [];
  }
  const ids = items.map((i) => i.productId).filter((x): x is string => !!x);
  const products = ids.length
    ? await prisma.product.findMany({ where: { id: { in: ids } }, select: { id: true, sku: true } })
    : [];
  const skuOf = (pid?: string) => products.find((p) => p.id === pid)?.sku || pid || "";

  const contents = items
    .map((i) => ({ id: skuOf(i.productId), quantity: i.quantity ?? 1, item_price: i.price }))
    .filter((c) => c.id);

  return {
    order,
    customData: {
      value: Math.round(order.total * 100) / 100,
      currency: "TRY",
      order_id: order.orderNumber,
      content_type: "product",
      content_ids: contents.map((c) => c.id),
      contents,
      num_items: contents.reduce((s, c) => s + c.quantity, 0),
    },
  };
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    const text = await req.text();
    if (text.length > 8000) return new NextResponse(null, { status: 413 });
    body = JSON.parse(text);
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  const eventName = str(body.event_name, 40) ?? "";
  const eventId = str(body.event_id, 100) ?? "";
  if (!ALLOWED.has(eventName) || !eventId) return new NextResponse(null, { status: 400 });

  const ua = req.headers.get("user-agent");
  // Basit bot filtresi: Meta'ya bot trafiği göndermeyelim
  if (!ua || /bot|crawl|spider|slurp|headless|lighthouse|preview/i.test(ua)) {
    return new NextResponse(null, { status: 204 });
  }

  let sourceUrl = str(body.event_source_url, 500);
  if (sourceUrl && !/^https?:\/\//.test(sourceUrl)) sourceUrl = undefined;

  const user = {
    ip: clientIp(req),
    userAgent: ua,
    fbp: req.cookies.get("_fbp")?.value ?? null,
    fbc: req.cookies.get("_fbc")?.value ?? null,
    externalId: req.cookies.get("dyc_eid")?.value ?? null,
  };

  if (eventName === "Purchase") {
    const orderNumber = str(body.order_number, 40);
    if (!orderNumber || eventId !== `purchase_${orderNumber}`) {
      return new NextResponse(null, { status: 400 });
    }
    const built = await buildPurchase(orderNumber);
    if (!built) return new NextResponse(null, { status: 204 });
    if (!rememberPurchase(eventId)) return new NextResponse(null, { status: 204 });
    const res = await sendMetaEvent({
      eventName,
      eventId,
      eventSourceUrl: sourceUrl,
      user: {
        ...user,
        email: built.order.email,
        phone: built.order.phone,
        city: built.order.city,
        externalId: user.externalId || built.order.email,
      },
      customData: built.customData,
    });
    if (!res.ok) sentPurchases.delete(eventId);
    return new NextResponse(null, { status: 204 });
  }

  await sendMetaEvent({
    eventName,
    eventId,
    eventSourceUrl: sourceUrl,
    user,
    customData: sanitizeCustomData(body.custom_data),
  });
  return new NextResponse(null, { status: 204 });
}
