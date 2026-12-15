"use client";

import { readConsent, type ConsentState } from "@/lib/consent";

declare global {
  interface Window {
    dataLayer: Record<string, unknown>[];
    gtag: (...args: unknown[]) => void;
    fbq: (...args: unknown[]) => void;
    __DYC_TRACKING__?: {
      googleAdsId?: string;
      googleAdsPurchaseLabel?: string;
      googleAdsWhatsappLabel?: string;
      ga4Id?: string;
      metaPixelId?: string;
    };
  }
}

export const GOOGLE_ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID ?? "AW-4312107150";
export const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID ?? "";
export const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID ?? "";
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "";

/**
 * Cicekyapay Google Ads hesabındaki "Satın alma" dönüşümü. Yalnız sipariş onay sayfasında
 * (PurchaseTracker → trackPurchase) siparişin toplam tutarı ve sipariş numarasıyla gönderilir;
 * transaction_id sayesinde sayfa yenilense de aynı sipariş iki kez sayılmaz.
 */
export const CICEKYAPAY_ADS_PURCHASE_SEND_TO = "AW-18615240381/2i6fCPy-3cUdEL2NuKxF";

function getTrackingConfig() {
  if (typeof window !== "undefined" && window.__DYC_TRACKING__) {
    return window.__DYC_TRACKING__;
  }
  return {};
}

// ---------------- Meta Pixel + Conversions API (CAPI) yardımcıları ----------------

const CAPI_ENDPOINT = "/api/meta/event";

/** Pazarlama (reklam) çerezlerine onay verildi mi? Meta Pixel/CAPI ve birinci taraf kimlikleri buna bağlı. */
export function hasTrackingConsent() {
  return readConsent()?.marketing === true;
}

export function newEventId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function getCookie(name: string) {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(new RegExp(`(?:^|; )${name.replace(/[.$?*|{}()[\]\\/+^]/g, "\\$&")}=([^;]*)`));
  return m ? decodeURIComponent(m[1]) : null;
}

function setCookie(name: string, value: string, days: number) {
  if (typeof document === "undefined") return;
  const secure = location.protocol === "https:" ? "; Secure" : "";
  // Meta Pixel _fbp/_fbc çerezlerini ana alan adına (.cicekyapay.com) yazar; aynı çerezi
  // güncellemek (ikinci bir kopya oluşturmamak) için aynı domain'i kullan.
  const host = location.hostname;
  const isIp = /^[\d.]+$/.test(host) || host.includes(":");
  const domain = host === "localhost" || isIp ? "" : `; Domain=.${host.replace(/^www\./, "")}`;
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${days * 86400}; Path=/${domain}; SameSite=Lax${secure}`;
}

/** Reklam tıklamasından gelen fbclid'i, onay verilene kadar yalnızca oturumda tutar. */
export function rememberFbclid() {
  if (typeof window === "undefined") return;
  try {
    const fbclid = new URL(window.location.href).searchParams.get("fbclid");
    if (fbclid) sessionStorage.setItem("dyc_fbclid", fbclid);
  } catch {}
}

/** Onay varsa birinci taraf kimlik çerezlerini (dyc_eid, _fbc) ayarlar. */
export function ensureFirstPartyIds() {
  if (typeof window === "undefined" || !hasTrackingConsent()) return;
  try {
    if (!getCookie("dyc_eid")) {
      const id =
        typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : newEventId("u");
      setCookie("dyc_eid", id, 365);
    }
    let fbclid = new URL(window.location.href).searchParams.get("fbclid");
    if (!fbclid) fbclid = sessionStorage.getItem("dyc_fbclid");
    if (fbclid) {
      const current = getCookie("_fbc");
      if (!current || !current.endsWith(`.${fbclid}`)) {
        setCookie("_fbc", `fb.1.${Date.now()}.${fbclid}`, 90);
      }
      sessionStorage.removeItem("dyc_fbclid");
    }
  } catch {}
}

function metaEnabled() {
  const cfg = getTrackingConfig();
  // Ayarlar henüz yüklenmediyse (ilk render) olayı kaçırmamak için gönder; sunucu yapılandırma yoksa atlar.
  if (typeof window !== "undefined" && window.__DYC_TRACKING__ && !cfg.metaPixelId && !META_PIXEL_ID) return false;
  return true;
}

function sendCapi(
  eventName: string,
  eventId: string,
  customData?: Record<string, unknown>,
  extra?: Record<string, unknown>
) {
  if (typeof window === "undefined" || !hasTrackingConsent() || !metaEnabled()) return;
  ensureFirstPartyIds();
  const payload = JSON.stringify({
    event_name: eventName,
    event_id: eventId,
    event_source_url: window.location.href,
    custom_data: customData,
    ...extra,
  });
  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      if (navigator.sendBeacon(CAPI_ENDPOINT, new Blob([payload], { type: "application/json" }))) return;
    }
  } catch {}
  fetch(CAPI_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
    credentials: "same-origin",
  }).catch(() => {});
}

const TR_CHARS: Record<string, string> = {
  ç: "c", ğ: "g", ı: "i", İ: "i", ö: "o", ş: "s", ü: "u", Ç: "c", Ğ: "g", Ö: "o", Ş: "s", Ü: "u",
};

/** Pixel'in manuel gelişmiş eşleştirme alanları (CAPI ile aynı normalleştirme). */
function buildAdvancedMatching(u: { email?: string; phone?: string; city?: string }) {
  const out: Record<string, string> = {};
  const em = (u.email ?? "").trim().toLowerCase();
  if (em.includes("@")) out.em = em;
  let ph = (u.phone ?? "").replace(/\D/g, "");
  if (ph.startsWith("00")) ph = ph.slice(2);
  if (ph.length === 11 && ph.startsWith("0")) ph = `9${ph}`;
  else if (ph.length === 10 && ph.startsWith("5")) ph = `90${ph}`;
  if (ph.length >= 11) out.ph = ph;
  const ct = (u.city ?? "")
    .replace(/[çğıİöşüÇĞÖŞÜ]/g, (c) => TR_CHARS[c] ?? c)
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  if (ct) out.ct = ct;
  if (Object.keys(out).length) out.country = "tr";
  const eid = getCookie("dyc_eid");
  if (eid) out.external_id = eid;
  return out;
}

/** Pixel + CAPI'ye aynı event_id ile gönderir (Meta tekilleştirir). */
function metaTrack(
  eventName: string,
  customData: Record<string, unknown>,
  opts: { eventId?: string; extra?: Record<string, unknown> } = {}
) {
  if (typeof window === "undefined" || !metaEnabled()) return;
  const eventId = opts.eventId ?? newEventId(eventName.toLowerCase());
  if (typeof window.fbq === "function") {
    window.fbq("track", eventName, customData, { eventID: eventId });
  }
  sendCapi(eventName, eventId, customData, opts.extra);
}

/** Sayfa görüntüleme (SPA geçişleri dahil). */
export function trackPageView(eventId?: string) {
  if (typeof window === "undefined") return;
  const id = eventId ?? newEventId("pv");
  metaTrack("PageView", {}, { eventId: id });
}

/** İlk yükleme PageView'ının (init script'te Pixel'e gitti) sunucu kopyası. */
export function sendInitialPageViewToCapi() {
  if (typeof window === "undefined") return;
  const w = window as unknown as { __dycInitialPv?: string; __dycInitialPvSent?: boolean };
  if (!w.__dycInitialPv || w.__dycInitialPvSent) return;
  if (!hasTrackingConsent()) return;
  w.__dycInitialPvSent = true;
  sendCapi("PageView", w.__dycInitialPv, {});
}

const recentClicks = new Map<string, number>();
/** Aynı tıklama hem bileşen onClick'i hem genel dinleyiciden gelirse ikinciyi yok say. */
function isDuplicateClick(key: string, windowMs = 1500) {
  const now = Date.now();
  const last = recentClicks.get(key);
  recentClicks.set(key, now);
  return last !== undefined && now - last < windowMs;
}

export function pushDataLayer(event: string, params: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...params });
}

/** Onay geri alındığında bu sitenin yazdığı reklam/analitik çerezlerini temizle. */
function deleteCookies(match: (name: string) => boolean) {
  if (typeof document === "undefined") return;
  const host = location.hostname;
  const base = host.replace(/^www\./, "");
  const names = document.cookie
    .split(";")
    .map((c) => c.split("=")[0]?.trim())
    .filter((n): n is string => !!n && match(n));
  for (const name of names) {
    for (const domain of ["", `; Domain=${host}`, `; Domain=.${base}`]) {
      document.cookie = `${name}=; Max-Age=0; Path=/${domain}`;
    }
  }
}

/** Banner'daki seçimi Google Consent Mode v2 ve Meta Pixel'e uygular. */
export function applyConsent(state: ConsentState) {
  if (typeof window === "undefined") return;
  const ads = state.marketing ? "granted" : "denied";
  const analytics = state.analytics ? "granted" : "denied";
  if (typeof window.gtag === "function") {
    window.gtag("consent", "update", {
      ad_storage: ads,
      ad_user_data: ads,
      ad_personalization: ads,
      analytics_storage: analytics,
    });
  }
  if (typeof window.fbq === "function") {
    window.fbq("consent", state.marketing ? "grant" : "revoke");
  }
  pushDataLayer("consent_update", { ad_consent: ads, analytics_consent: analytics });
  if (state.marketing) {
    ensureFirstPartyIds();
    // Onaydan önce açılan sayfanın PageView'ını aynı event_id ile sunucudan da bildir
    sendInitialPageViewToCapi();
  } else {
    deleteCookies((n) => n === "_fbp" || n === "_fbc" || n === "dyc_eid" || n.startsWith("_gcl_"));
  }
  if (!state.analytics) {
    deleteCookies((n) => n === "_ga" || n.startsWith("_ga_") || n === "_gid");
  }
}

/** Geriye dönük uyumluluk: hepsini aç / hepsini kapat. */
export function updateConsentMode(granted: boolean) {
  applyConsent({ analytics: granted, marketing: granted });
}

export function trackViewItem(item: {
  id: string;
  name: string;
  price: number;
  category?: string;
  sku?: string;
}) {
  if (typeof window === "undefined") return;
  const payload = {
    currency: "TRY",
    value: item.price,
    items: [
      {
        item_id: item.sku || item.id,
        item_name: item.name,
        item_category: item.category || "Yapay Bitki",
        price: item.price,
        quantity: 1,
      },
    ],
  };
  if (typeof window.gtag === "function") {
    window.gtag("event", "view_item", payload);
  }
  metaTrack("ViewContent", {
    content_ids: [item.sku || item.id],
    contents: [{ id: item.sku || item.id, quantity: 1, item_price: item.price }],
    content_name: item.name,
    content_type: "product",
    value: item.price,
    currency: "TRY",
  });
  pushDataLayer("view_item", { ecommerce: payload });
}

export function trackAddToCart(item: {
  id: string;
  sku?: string;
  name: string;
  price: number;
  quantity?: number;
}) {
  if (typeof window === "undefined") return;
  const qty = item.quantity ?? 1;
  const value = item.price * qty;
  const payload = {
    currency: "TRY",
    value,
    items: [
      {
        item_id: item.sku || item.id,
        item_name: item.name,
        price: item.price,
        quantity: qty,
      },
    ],
  };
  if (typeof window.gtag === "function") {
    window.gtag("event", "add_to_cart", payload);
  }
  metaTrack("AddToCart", {
    content_ids: [item.sku || item.id],
    contents: [{ id: item.sku || item.id, quantity: qty, item_price: item.price }],
    content_name: item.name,
    content_type: "product",
    value,
    currency: "TRY",
  });
  pushDataLayer("add_to_cart", { ecommerce: payload });
}

export function trackBeginCheckout(
  items: { id: string; sku?: string; name: string; price: number; quantity: number }[],
  totalValue: number
) {
  if (typeof window === "undefined") return;
  const payload = {
    currency: "TRY",
    value: totalValue,
    items: items.map((i) => ({
      item_id: i.sku || i.id,
      item_name: i.name,
      price: i.price,
      quantity: i.quantity,
    })),
  };
  if (typeof window.gtag === "function") {
    window.gtag("event", "begin_checkout", payload);
  }
  metaTrack("InitiateCheckout", {
    content_ids: items.map((i) => i.sku || i.id),
    contents: items.map((i) => ({ id: i.sku || i.id, quantity: i.quantity, item_price: i.price })),
    content_type: "product",
    num_items: items.reduce((s, i) => s + i.quantity, 0),
    value: totalValue,
    currency: "TRY",
  });
  pushDataLayer("begin_checkout", { ecommerce: payload });
}

export function trackPurchase(order: {
  orderNumber: string;
  total: number;
  shipping: number;
  email?: string;
  phone?: string;
  city?: string;
  items: { name: string; price: number; quantity: number; sku?: string }[];
}) {
  if (typeof window === "undefined") return;
  const cfg = getTrackingConfig();
  const adsId = cfg.googleAdsId || GOOGLE_ADS_ID;
  const sendTo = cfg.googleAdsPurchaseLabel
    ? cfg.googleAdsPurchaseLabel.includes("/")
      ? cfg.googleAdsPurchaseLabel
      : `${adsId}/${cfg.googleAdsPurchaseLabel}`
    : adsId;

  const payload = {
    transaction_id: order.orderNumber,
    currency: "TRY",
    value: order.total,
    shipping: order.shipping,
    items: order.items.map((i, idx) => ({
      item_id: i.sku || `${order.orderNumber}-${idx + 1}`,
      item_name: i.name,
      price: i.price,
      quantity: i.quantity,
    })),
  };
  if (typeof window.gtag === "function") {
    if (order.email || order.phone) {
      window.gtag("set", "user_data", {
        email: order.email,
        phone_number: order.phone,
        address: order.city ? { city: order.city, country: "TR" } : undefined,
      });
    }
    window.gtag("event", "purchase", payload);
    // Google Ads satın alma dönüşümleri: Cicekyapay hesabı + (varsa) paneldeki etiket.
    // Aynı hedef iki kez listelenirse bir kez gönderilir.
    const targets = new Set([CICEKYAPAY_ADS_PURCHASE_SEND_TO]);
    if (cfg.googleAdsPurchaseLabel) targets.add(sendTo);
    for (const target of targets) {
      window.gtag("event", "conversion", {
        send_to: target,
        value: Math.round(order.total * 100) / 100,
        currency: "TRY",
        transaction_id: order.orderNumber,
      });
    }
  }
  // Pixel manuel gelişmiş eşleştirme: sipariş sahibinin e-posta/telefon/şehir bilgisini
  // Pixel'e de ver (Pixel bunları tarayıcıda SHA-256 ile özetler). Sunucu (CAPI) kopyası zaten
  // aynı bilgileri gönderiyor; iki tarafın eşleşmesi olay eşleştirme puanını yükseltir.
  // Onay yoksa fbq('consent','revoke') nedeniyle hiçbir şey gönderilmez.
  const pixelId = cfg.metaPixelId || META_PIXEL_ID;
  if (pixelId && typeof window.fbq === "function") {
    const am = buildAdvancedMatching({ email: order.email, phone: order.phone, city: order.city });
    if (Object.keys(am).length) window.fbq("init", pixelId, am);
  }
  // Pixel + CAPI: sipariş numarasına bağlı sabit event_id → yenilemede/çift kaynakta tek sayım.
  // CAPI tarafı tutarı ve müşteri bilgilerini veritabanından alır (istemciye güvenmez).
  const skuItems = order.items.filter((i) => i.sku);
  metaTrack(
    "Purchase",
    {
      value: order.total,
      currency: "TRY",
      order_id: order.orderNumber,
      content_type: "product",
      content_ids: skuItems.map((i) => i.sku as string),
      contents: skuItems.map((i) => ({ id: i.sku as string, quantity: i.quantity, item_price: i.price })),
      num_items: order.items.reduce((s, i) => s + i.quantity, 0),
    },
    { eventId: `purchase_${order.orderNumber}`, extra: { order_number: order.orderNumber } }
  );
  pushDataLayer("purchase", {
    ecommerce: payload,
    user_data: { email: order.email, phone_number: order.phone, city: order.city },
  });
}

export function trackWhatsAppClick(context = "genel") {
  if (typeof window === "undefined") return;
  if (isDuplicateClick("whatsapp")) return;
  const cfg = getTrackingConfig();
  const adsId = cfg.googleAdsId || GOOGLE_ADS_ID;
  if (typeof window.gtag === "function") {
    window.gtag("event", "whatsapp_click", { event_category: "engagement", event_label: context });
    if (cfg.googleAdsWhatsappLabel) {
      const sendTo = cfg.googleAdsWhatsappLabel.includes("/")
        ? cfg.googleAdsWhatsappLabel
        : `${adsId}/${cfg.googleAdsWhatsappLabel}`;
      window.gtag("event", "conversion", { send_to: sendTo });
    }
  }
  metaTrack("Contact", { content_name: `WhatsApp: ${context}` });
  pushDataLayer("whatsapp_click", { context });
}

export function trackPhoneClick(context = "genel") {
  if (typeof window === "undefined") return;
  if (isDuplicateClick("phone")) return;
  if (typeof window.gtag === "function") {
    window.gtag("event", "phone_click", { event_category: "engagement", event_label: context });
  }
  metaTrack("Contact", { content_name: `Telefon: ${context}` });
  pushDataLayer("phone_click", { context });
}

export function trackLeadForm(formName = "iletisim") {
  if (typeof window === "undefined") return;
  if (typeof window.gtag === "function") {
    window.gtag("event", "generate_lead", { form_name: formName });
  }
  metaTrack("Lead", { content_name: formName });
  pushDataLayer("generate_lead", { form_name: formName });
}
