/**
 * Siparişin reklam kaynağı (UTM) — yalnızca sitenin kendi veritabanı ve admin raporları için.
 *
 * Ziyaretçi bir reklam bağlantısıyla gelirse (utm_source=... ya da Google Ads'in gclid'i)
 * middleware kaynağı birinci taraf `dyc_src` çerezine yazar (30 gün). Sipariş oluşturulurken
 * bu çerez okunur ve siparişe kaydedilir. Meta'ya veya Google'a hiçbir şey gönderilmez; çerezde
 * kişiyi tanıtan bir kimlik yoktur, yalnızca reklamın kaynağı/kampanya adı vardır.
 *
 * Son tıklama kuralı: yeni bir reklam bağlantısıyla gelinirse eski kaynak üzerine yazılır;
 * reklamsız ziyaretler (direkt, Google organik vb.) çereze dokunmaz.
 *
 * Middleware (Edge) içinde de kullanıldığı için Node'a özgü API kullanmaz.
 */

export const ATTRIBUTION_COOKIE = "dyc_src";
export const ATTRIBUTION_MAX_AGE_DAYS = 30;
const MAX_AGE_MS = ATTRIBUTION_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;

export interface Attribution {
  source: string;
  medium: string | null;
  campaign: string | null;
  content: string | null;
  term: string | null;
  landingPage: string | null;
  clickedAt: Date;
}

function clean(v: string | null | undefined, max = 150): string | null {
  if (!v) return null;
  const t = v
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, max);
  return t || null;
}

/** Adresteki reklam parametrelerinden kaynak çıkarır; reklam bağlantısı değilse null döner. */
export function attributionFromUrl(url: URL, now = new Date()): Attribution | null {
  const p = url.searchParams;
  const landingPage = clean(url.pathname, 200);
  const source = clean(p.get("utm_source"))?.toLowerCase();
  if (source) {
    return {
      source,
      medium: clean(p.get("utm_medium"))?.toLowerCase() ?? null,
      campaign: clean(p.get("utm_campaign")),
      content: clean(p.get("utm_content")),
      term: clean(p.get("utm_term")),
      landingPage,
      clickedAt: now,
    };
  }
  // Google Ads otomatik etiketleme: UTM olmadan yalnızca gclid/gbraid/wbraid ile gelir
  if (p.get("gclid") || p.get("gbraid") || p.get("wbraid")) {
    return {
      source: "google",
      medium: "cpc",
      campaign: null,
      content: null,
      term: null,
      landingPage,
      clickedAt: now,
    };
  }
  return null;
}

/** Çerez değeri: yalnız URL-güvenli karakterler (Türkçe karakterli reklam adları da korunur). */
export function serializeAttribution(a: Attribution): string {
  const p = new URLSearchParams();
  p.set("s", a.source);
  if (a.medium) p.set("m", a.medium);
  if (a.campaign) p.set("c", a.campaign);
  if (a.content) p.set("n", a.content);
  if (a.term) p.set("k", a.term);
  if (a.landingPage) p.set("l", a.landingPage);
  p.set("t", String(a.clickedAt.getTime()));
  return p.toString();
}

/** Çerezi okur; bozuk, 30 günden eski ya da gelecekteki kayıtları yok sayar. */
export function parseAttribution(raw: string | null | undefined, now = Date.now()): Attribution | null {
  if (!raw) return null;
  try {
    const p = new URLSearchParams(raw);
    const source = clean(p.get("s"))?.toLowerCase();
    const t = Number(p.get("t"));
    if (!source || !Number.isFinite(t) || t <= 0) return null;
    if (now - t > MAX_AGE_MS || t > now + 60_000) return null;
    return {
      source,
      medium: clean(p.get("m"))?.toLowerCase() ?? null,
      campaign: clean(p.get("c")),
      content: clean(p.get("n")),
      term: clean(p.get("k")),
      landingPage: clean(p.get("l"), 200),
      clickedAt: new Date(t),
    };
  } catch {
    return null;
  }
}

/** Order tablosundaki karşılık gelen alanlar (kaynak yoksa boş nesne). */
export function attributionOrderFields(a: Attribution | null) {
  if (!a) return {};
  return {
    utmSource: a.source,
    utmMedium: a.medium,
    utmCampaign: a.campaign,
    utmContent: a.content,
    utmTerm: a.term,
    landingPage: a.landingPage,
    adClickAt: a.clickedAt,
  };
}

/** Admin'de gösterim: "instagram · paid" */
export function sourceLabel(source: string | null, medium: string | null): string {
  if (!source) return "";
  return medium ? `${source} · ${medium}` : source;
}
