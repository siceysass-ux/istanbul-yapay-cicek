"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import {
  GOOGLE_ADS_ID,
  GA4_ID,
  GTM_ID,
  META_PIXEL_ID,
  CICEKYAPAY_ADS_PURCHASE_SEND_TO,
  trackWhatsAppClick,
  trackPhoneClick,
  trackPageView,
  rememberFbclid,
  ensureFirstPartyIds,
  sendInitialPageViewToCapi,
} from "@/lib/analytics";

export interface TrackingConfigProps {
  googleAdsId?: string;
  googleAdsPurchaseLabel?: string;
  googleAdsWhatsappLabel?: string;
  ga4Id?: string;
  metaPixelId?: string;
}

export function AnalyticsScripts({ config }: { config?: TrackingConfigProps }) {
  const adsId = config?.googleAdsId || GOOGLE_ADS_ID;
  const ga4Id = config?.ga4Id || GA4_ID;
  const rawPixelId = (config?.metaPixelId || META_PIXEL_ID || "").trim();
  // Script içine gömüldüğü için yalnız rakamlardan oluşan ID kabul edilir
  const pixelId = /^\d{6,20}$/.test(rawPixelId) ? rawPixelId : "";
  const primaryGtagId = ga4Id || adsId;
  // Dönüşüm etiketleri başka bir Ads hesabına ("AW-xxx/etiket") gidiyorsa o hesap da
  // yapılandırılmalı; aksi halde gtag o hedefe olay göndermez.
  const extraAdsIds = Array.from(
    new Set(
      [config?.googleAdsPurchaseLabel, config?.googleAdsWhatsappLabel, CICEKYAPAY_ADS_PURCHASE_SEND_TO]
        .map((l) => (l ?? "").trim().match(/^(AW-\d{6,15})\//)?.[1])
        .filter((id): id is string => !!id && id !== adsId)
    )
  );

  useEffect(() => {
    window.__DYC_TRACKING__ = {
      googleAdsId: adsId,
      googleAdsPurchaseLabel: config?.googleAdsPurchaseLabel,
      googleAdsWhatsappLabel: config?.googleAdsWhatsappLabel,
      ga4Id,
      metaPixelId: pixelId,
    };

    const handleClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest("a");
      if (!target) return;
      const href = target.getAttribute("href") || "";
      if (href.includes("wa.me/")) {
        trackWhatsAppClick(window.location.pathname);
      } else if (href.startsWith("tel:")) {
        trackPhoneClick(window.location.pathname);
      }
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [adsId, ga4Id, pixelId, config?.googleAdsPurchaseLabel, config?.googleAdsWhatsappLabel]);

  // İlk açılış: fbclid'i sakla, onay varsa birinci taraf çerezleri ayarla ve
  // init script'teki PageView'ın sunucu (CAPI) kopyasını aynı event_id ile gönder.
  useEffect(() => {
    if (!pixelId) return;
    rememberFbclid();
    ensureFirstPartyIds();
    let tries = 0;
    const timer = window.setInterval(() => {
      const w = window as unknown as { __dycInitialPv?: string };
      if (w.__dycInitialPv || ++tries > 20) {
        window.clearInterval(timer);
        sendInitialPageViewToCapi();
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [pixelId]);

  // Next.js sayfa geçişleri tam yenileme yapmadığı için PageView'ı elle gönder
  const pathname = usePathname();
  const firstPathRef = useRef<string | null>(null);
  useEffect(() => {
    if (firstPathRef.current === null) {
      firstPathRef.current = pathname;
      return;
    }
    if (!pixelId) return;
    trackPageView();
  }, [pathname, pixelId]);

  return (
    <>
      {/* Consent Mode v2 + dataLayer + gtag + fbq temel başlatıcı */}
      <Script id="consent-mode-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          window.gtag = gtag;

          // KVKK: onay alınana kadar tüm reklam/analitik depolama izinleri kapalı başlar.
          gtag('consent', 'default', {
            'ad_storage': 'denied',
            'ad_user_data': 'denied',
            'ad_personalization': 'denied',
            'analytics_storage': 'denied',
            'wait_for_update': 500
          });
          gtag('set', 'ads_data_redaction', true);

          // Daha önce verilmiş seçim varsa geri yükle (biçim: src/lib/consent.ts)
          var __c = null;
          try {
            var __raw = localStorage.getItem('dyc-cookie-consent');
            if (__raw === 'accepted') { __c = { analytics: true, marketing: true }; }
            else if (__raw && __raw.charAt(0) === '{') {
              var __o = JSON.parse(__raw);
              if (typeof __o.ts !== 'number' || Date.now() - __o.ts <= ${365 * 24 * 60 * 60 * 1000}) {
                __c = { analytics: __o.analytics === true, marketing: __o.marketing === true };
              }
            }
          } catch(e) {}
          if (__c && (__c.analytics || __c.marketing)) {
            gtag('consent', 'update', {
              'ad_storage': __c.marketing ? 'granted' : 'denied',
              'ad_user_data': __c.marketing ? 'granted' : 'denied',
              'ad_personalization': __c.marketing ? 'granted' : 'denied',
              'analytics_storage': __c.analytics ? 'granted' : 'denied'
            });
          }

          gtag('js', new Date());
          ${adsId ? `gtag('config', '${adsId}', { 'allow_enhanced_conversions': true });` : ""}
          ${extraAdsIds.map((id) => `gtag('config', '${id}', { 'allow_enhanced_conversions': true });`).join(" ")}
          ${ga4Id ? `gtag('config', '${ga4Id}');` : ""}

          !function(f,b,e,v,n,t,s)
          {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
          n.callMethod.apply(n,arguments):n.queue.push(arguments)};
          if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
          n.queue=[];t=b.createElement(e);t.async=!0;
          t.src=v;s=b.getElementsByTagName(e)[0];
          var load=function(){s.parentNode.insertBefore(t,s)};
          var idle=function(){(f.requestIdleCallback||setTimeout)(load,{timeout:3000})};
          if(b.readyState==='complete'){idle()}else{f.addEventListener('load',idle,{once:true})}
          }(window, document,'script',
          'https://connect.facebook.net/en_US/fbevents.js');
          // Meta Pixel: init'ten önce izin geri çekilir; yalnız pazarlama onayı varsa verilir.
          fbq('consent', 'revoke');
          if (__c && __c.marketing) { fbq('consent', 'grant'); }
          ${
            pixelId
              ? `var __eid = (document.cookie.match(/(?:^|; )dyc_eid=([^;]*)/) || [])[1];
          fbq('init', '${pixelId}', __eid ? { external_id: decodeURIComponent(__eid) } : {});
          window.__dycInitialPv = 'pv_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
          fbq('track', 'PageView', {}, { eventID: window.__dycInitialPv });`
              : ""
          }
        `}
      </Script>

      {/* Google Tag (gtag.js) */}
      {primaryGtagId && (
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${primaryGtagId}`}
          strategy="lazyOnload"
        />
      )}

      {/* Google Tag Manager */}
      {GTM_ID && (
        <Script id="gtm-init" strategy="lazyOnload">
          {`
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','${GTM_ID}');
          `}
        </Script>
      )}
    </>
  );
}
