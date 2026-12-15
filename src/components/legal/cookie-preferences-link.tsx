"use client";

import { openCookiePreferences } from "@/lib/consent";

/** Footer'daki "Çerez Tercihleri" bağlantısı: çerez banner'ını tercihler ekranıyla açar. */
export function CookiePreferencesLink({ className }: { className?: string }) {
  return (
    <button type="button" onClick={openCookiePreferences} className={className}>
      Çerez Tercihleri
    </button>
  );
}
