import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";

/**
 * Meta Conversions API (CAPI) — sunucu tarafı olay gönderimi.
 *
 * Tarayıcıdaki Pixel olaylarıyla aynı `event_id` kullanılır; Meta ikisini
 * tekilleştirir (deduplication). Böylece reklam engelleyici / iOS kısıtları
 * yüzünden Pixel'in kaçırdığı olaylar da ölçülür, çift sayım olmaz.
 *
 * Pixel ID, erişim anahtarı ve test kodu Admin > Ayarlar'dan okunur.
 * Erişim anahtarı yalnızca sunucuda kullanılır, tarayıcıya hiç gönderilmez.
 */

const GRAPH_VERSION = "v21.0";
const SETTINGS_TTL_MS = 60_000;

type MetaSettings = { pixelId: string; token: string; testCode: string };

let settingsCache: { at: number; value: MetaSettings } | null = null;

async function getMetaSettings(): Promise<MetaSettings> {
  if (settingsCache && Date.now() - settingsCache.at < SETTINGS_TTL_MS) {
    return settingsCache.value;
  }
  const rows = await prisma.setting.findMany({
    where: { key: { in: ["meta_pixel_id", "meta_capi_token", "meta_test_event_code"] } },
  });
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = (r.value ?? "").trim();
  const value = {
    pixelId: map.meta_pixel_id ?? "",
    token: map.meta_capi_token ?? "",
    testCode: map.meta_test_event_code ?? "",
  };
  settingsCache = { at: Date.now(), value };
  return value;
}

export function clearMetaSettingsCache() {
  settingsCache = null;
}

// ---------- Normalizasyon + SHA-256 (Meta gereksinimleri) ----------

const TR_MAP: Record<string, string> = {
  ç: "c", ğ: "g", ı: "i", İ: "i", ö: "o", ş: "s", ü: "u",
  Ç: "c", Ğ: "g", Ö: "o", Ş: "s", Ü: "u",
};

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function hashed(value: string | null | undefined): string[] | undefined {
  if (!value) return undefined;
  return [sha256(value)];
}

export function normalizeEmail(email?: string | null) {
  const v = (email ?? "").trim().toLowerCase();
  return v.includes("@") ? v : "";
}

/** Türkiye numaralarını 90XXXXXXXXXX biçimine çevirir (yalnız rakam). */
export function normalizePhone(phone?: string | null) {
  let d = (phone ?? "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = `9${d}`;
  else if (d.length === 10 && d.startsWith("5")) d = `90${d}`;
  return d.length >= 11 ? d : "";
}

export function normalizeCity(city?: string | null) {
  return (city ?? "")
    .replace(/[çğıİöşüÇĞÖŞÜ]/g, (c) => TR_MAP[c] ?? c)
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

// ---------- Tipler ----------

export type MetaUserInput = {
  ip?: string | null;
  userAgent?: string | null;
  fbp?: string | null;
  fbc?: string | null;
  email?: string | null;
  phone?: string | null;
  city?: string | null;
  externalId?: string | null;
};

export type MetaEventInput = {
  eventName: string;
  eventId: string;
  eventSourceUrl?: string | null;
  eventTime?: number;
  user: MetaUserInput;
  customData?: Record<string, unknown>;
};

function buildUserData(u: MetaUserInput) {
  const data: Record<string, unknown> = {};
  if (u.ip) data.client_ip_address = u.ip;
  if (u.userAgent) data.client_user_agent = u.userAgent;
  if (u.fbp) data.fbp = u.fbp;
  if (u.fbc) data.fbc = u.fbc;
  const em = normalizeEmail(u.email);
  const ph = normalizePhone(u.phone);
  const ct = normalizeCity(u.city);
  if (em) data.em = hashed(em);
  if (ph) data.ph = hashed(ph);
  if (ct) data.ct = hashed(ct);
  if (em || ph || ct) data.country = hashed("tr");
  if (u.externalId) data.external_id = hashed(u.externalId.trim().toLowerCase());
  return data;
}

/**
 * Olayı Meta'ya gönderir. Ayarlar eksikse sessizce atlar.
 * Hata fırlatmaz; sonucu döndürür (loglama için).
 */
export async function sendMetaEvent(input: MetaEventInput): Promise<{ ok: boolean; skipped?: string; error?: string }> {
  let settings: MetaSettings;
  try {
    settings = await getMetaSettings();
  } catch (e) {
    return { ok: false, error: `settings: ${String(e)}` };
  }
  if (!settings.pixelId || !settings.token) return { ok: false, skipped: "not-configured" };
  if (!/^\d{6,20}$/.test(settings.pixelId)) return { ok: false, skipped: "invalid-pixel-id" };

  const event: Record<string, unknown> = {
    event_name: input.eventName,
    event_time: input.eventTime ?? Math.floor(Date.now() / 1000),
    event_id: input.eventId,
    action_source: "website",
    user_data: buildUserData(input.user),
  };
  if (input.eventSourceUrl) event.event_source_url = input.eventSourceUrl;
  if (input.customData && Object.keys(input.customData).length) event.custom_data = input.customData;

  const body: Record<string, unknown> = { data: [event] };
  if (settings.testCode) body.test_event_code = settings.testCode;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${settings.pixelId}/events?access_token=${encodeURIComponent(settings.token)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
        cache: "no-store",
      }
    );
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.error(`[meta-capi] ${input.eventName} ${res.status}: ${text.slice(0, 300)}`);
      return { ok: false, error: `http ${res.status}` };
    }
    return { ok: true };
  } catch (e) {
    console.error(`[meta-capi] ${input.eventName} gönderilemedi:`, e);
    return { ok: false, error: String(e) };
  } finally {
    clearTimeout(timer);
  }
}
