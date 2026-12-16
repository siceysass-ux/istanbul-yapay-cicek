import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";
import {
  ATTRIBUTION_COOKIE,
  ATTRIBUTION_MAX_AGE_DAYS,
  attributionFromUrl,
  serializeAttribution,
} from "@/lib/attribution";

/**
 * Reklam bağlantısıyla (utm_source / gclid) açılan sayfada kaynağı 30 günlük birinci taraf
 * çereze yazar; sipariş oluşturulurken okunur (bkz. src/lib/attribution.ts).
 */
function rememberAdClick(request: NextRequest, response: NextResponse) {
  if (request.method !== "GET" || request.nextUrl.pathname.startsWith("/api/")) return;
  const attribution = attributionFromUrl(request.nextUrl);
  if (!attribution) return;
  response.cookies.set(ATTRIBUTION_COOKIE, serializeAttribution(attribution), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: ATTRIBUTION_MAX_AGE_DAYS * 24 * 60 * 60,
    path: "/",
  });
}

// Yan alan adları: her birinin kendi statik tanıtım sayfası var (public/landings/<alan-adı>/).
// Ana sayfa ve SEO dosyaları oradan servis edilir; başka her adres ana siteye 301 ile gider.
const LANDING_DOMAINS = new Set([
  "yapaycicekdepo.com",
  "yapaycicekdeposu.net",
  "yapaybitki.net",
  "sarmasikyapay.com",
  "cicekyapay.com.tr",
  "agacyapay.com",
]);

const LANDING_FILES: Record<string, string> = {
  "/": "index.html",
  "/robots.txt": "robots.txt",
  "/sitemap.xml": "sitemap.xml",
  "/favicon.ico": "favicon.ico",
  "/favicon.svg": "favicon.svg",
};

function landingFile(pathname: string): string | null {
  if (LANDING_FILES[pathname]) return LANDING_FILES[pathname];
  // Sayfanın kendi görselleri/dosyaları: /assets/<dosya> (alt klasör yok, ".." yok)
  const m = pathname.match(/^\/assets\/([A-Za-z0-9._-]+)$/);
  if (m && !m[1].includes("..")) return `assets/${m[1]}`;
  return null;
}

export async function middleware(request: NextRequest) {
  // CVE-2025-29927 savunması: dışarıdan gelen x-middleware-subrequest başlığını reddet
  if (request.headers.get("x-middleware-subrequest")) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const { pathname, search } = request.nextUrl;

  // Yan alan adları: tanıtım sayfası dosyalarını göster, gerisini ana siteye 301 ile yönlendir
  const rawHost = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "")
    .split(",")[0]
    .trim()
    .split(":")[0]
    .toLowerCase();
  // www.cicekyapay.com → cicekyapay.com (tek kanonik alan adı; kopya site olmasın)
  if (rawHost === "www.cicekyapay.com") {
    return NextResponse.redirect(`https://cicekyapay.com${pathname}${search}`, 301);
  }
  const host = rawHost.replace(/^www\./, "");
  if (LANDING_DOMAINS.has(host)) {
    const file = landingFile(pathname);
    if (file) {
      return NextResponse.rewrite(new URL(`/landings/${host}/${file}`, request.url));
    }
    return NextResponse.redirect(`https://cicekyapay.com${pathname}${search}`, 301);
  }

  // Tanıtım sayfası dosyaları ana alan adında doğrudan açılmasın (kopya içerik olmasın)
  if (pathname.startsWith("/landings/")) {
    return new NextResponse("Not Found", { status: 404 });
  }

  // Yalnızca /admin altındaki rotaları koru
  if (!pathname.startsWith("/admin")) {
    const response = NextResponse.next();
    rememberAdClick(request, response);
    return response;
  }

  // Login sayfası herkese açık
  if (pathname === "/admin/login") {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);

  if (!session || session.role !== "ADMIN") {
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  // Tüm sayfalarda çalışır (yan alan adı yönlendirmesi için); Next.js'in kendi statik dosyaları hariç
  matcher: ["/((?!_next/static|_next/image).*)"],
};
