"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { applyConsent } from "@/lib/analytics";
import {
  OPEN_PREFERENCES_EVENT,
  readConsent,
  saveConsent,
  type ConsentState,
} from "@/lib/consent";

/**
 * KVKK çerez onayı: ziyaretçi seçim yapana kadar Google ve Meta çerezleri kapalıdır
 * (Consent Mode varsayılanı "denied", Meta Pixel "revoke"). Üç seçenek eşit görünür.
 * Footer'daki "Çerez Tercihleri" bağlantısı banner'ı tercihler ekranıyla yeniden açar.
 */

const BUTTON =
  "inline-flex min-h-10 flex-1 basis-0 items-center justify-center whitespace-nowrap rounded-full border border-ink/80 bg-white px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-ink hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:text-sm";

export function CookieBanner() {
  const [open, setOpen] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    if (!readConsent()) setOpen(true);
    const onOpen = () => {
      const current = readConsent();
      setAnalytics(current?.analytics ?? false);
      setMarketing(current?.marketing ?? false);
      setShowPrefs(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_PREFERENCES_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_PREFERENCES_EVENT, onOpen);
  }, []);

  const decide = (state: ConsentState) => {
    saveConsent(state);
    applyConsent(state);
    setOpen(false);
    setShowPrefs(false);
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-banner-title"
      className="fixed inset-x-0 bottom-16 z-[60] px-2 pb-2 lg:bottom-0 lg:px-4 lg:pb-3"
    >
      <div className="mx-auto max-w-3xl rounded-2xl border border-primary/15 bg-white p-4 shadow-xl sm:p-5">
        <h2 id="cookie-banner-title" className="sr-only">
          Çerez tercihleri
        </h2>
        <p className="text-xs leading-relaxed text-ink/85 sm:text-sm">
          Sitemizde zorunlu çerezlerin yanı sıra, onay vermeniz halinde Google ve Meta&apos;nın reklam ve
          ölçüm çerezlerini kullanıyoruz. Ayrıntılar için{" "}
          <Link href="/sayfalar/cerez-politikasi" className="font-semibold text-accent underline-offset-2 hover:underline">
            Çerez Politikası
          </Link>
          &apos;na bakabilirsiniz.
        </p>

        {showPrefs && (
          <fieldset className="mt-4 space-y-2 border-t border-primary/10 pt-4">
            <legend className="sr-only">Çerez kategorileri</legend>
            <PrefRow
              title="Zorunlu çerezler"
              desc="Sepet, oturum ve çerez tercihinizin saklanması. Site bunlarsız çalışmaz."
              checked
              disabled
            />
            <PrefRow
              title="Analitik çerezler"
              desc="Google Analytics ile ziyaret istatistikleri."
              checked={analytics}
              onChange={setAnalytics}
            />
            <PrefRow
              title="Reklam çerezleri"
              desc="Google Ads ve Meta (Facebook/Instagram) Pixel ile reklam ölçümü ve kişiselleştirme."
              checked={marketing}
              onChange={setMarketing}
            />
          </fieldset>
        )}

        <div className="mt-4 flex gap-2">
          <button type="button" className={BUTTON} onClick={() => decide({ analytics: true, marketing: true })}>
            Tümünü Kabul Et
          </button>
          <button type="button" className={BUTTON} onClick={() => decide({ analytics: false, marketing: false })}>
            Reddet
          </button>
          {showPrefs ? (
            <button type="button" className={BUTTON} onClick={() => decide({ analytics, marketing })}>
              Seçimi Kaydet
            </button>
          ) : (
            <button type="button" className={BUTTON} onClick={() => setShowPrefs(true)}>
              Tercihler
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function PrefRow({
  title,
  desc,
  checked,
  disabled,
  onChange,
}: {
  title: string;
  desc: string;
  checked: boolean;
  disabled?: boolean;
  onChange?: (v: boolean) => void;
}) {
  return (
    <label
      className={`flex items-start justify-between gap-4 rounded-xl bg-cream/60 px-3 py-2.5 ${disabled ? "cursor-default" : "cursor-pointer"}`}
    >
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-ink">
          {title}
          {disabled && <span className="ml-2 text-[11px] font-medium text-muted">Her zaman açık</span>}
        </span>
        <span className="block text-xs text-ink/70">{desc}</span>
      </span>
      <input
        type="checkbox"
        className="mt-1 h-5 w-5 shrink-0 accent-accent"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.checked)}
      />
    </label>
  );
}
