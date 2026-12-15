/**
 * Çerez rızası (KVKK): ziyaretçinin seçimi tarayıcıda saklanır.
 *
 * Kayıt biçimi (localStorage "dyc-cookie-consent"):
 *   {"v":2,"analytics":true|false,"marketing":true|false,"ts":<ms>}
 * Eski banner'dan kalan "accepted" / "rejected" değerleri de okunur.
 * 12 aydan eski seçimler geçersiz sayılır ve banner yeniden gösterilir.
 *
 * Aynı okuma mantığı `analytics-scripts.tsx` içindeki satır içi başlatıcıda da var
 * (sayfa ilk açılırken, React yüklenmeden önce çalışması için); ikisi birlikte güncellenmeli.
 */

export const CONSENT_KEY = "dyc-cookie-consent";
export const CONSENT_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;
/** Footer'daki "Çerez Tercihleri" bağlantısı bu olayı tetikler; banner tercihler ekranıyla açılır. */
export const OPEN_PREFERENCES_EVENT = "dyc:open-cookie-preferences";

export interface ConsentState {
  /** Google Analytics (analytics_storage) */
  analytics: boolean;
  /** Google Ads + Meta Pixel (ad_storage, ad_user_data, ad_personalization, fbq consent) */
  marketing: boolean;
}

export function parseConsent(raw: string | null): ConsentState | null {
  if (!raw) return null;
  if (raw === "accepted") return { analytics: true, marketing: true };
  if (raw === "rejected") return { analytics: false, marketing: false };
  try {
    const o = JSON.parse(raw) as { analytics?: unknown; marketing?: unknown; ts?: unknown };
    if (typeof o.ts === "number" && Date.now() - o.ts > CONSENT_MAX_AGE_MS) return null;
    return { analytics: o.analytics === true, marketing: o.marketing === true };
  } catch {
    return null;
  }
}

export function readConsent(): ConsentState | null {
  if (typeof window === "undefined") return null;
  try {
    return parseConsent(localStorage.getItem(CONSENT_KEY));
  } catch {
    return null;
  }
}

export function saveConsent(state: ConsentState) {
  try {
    localStorage.setItem(
      CONSENT_KEY,
      JSON.stringify({ v: 2, analytics: state.analytics, marketing: state.marketing, ts: Date.now() })
    );
  } catch {}
}

export function openCookiePreferences() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_PREFERENCES_EVENT));
}
