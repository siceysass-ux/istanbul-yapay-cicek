import { prisma } from "@/lib/prisma";
import { productListSelect } from "@/lib/queries";
import type { ProductListItem } from "@/lib/types";
import { slugify } from "@/lib/utils";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cicekyapay.com";
export const BLOG_PAGE_SIZE = 12;

/** IndexNow anahtarı (gizli değildir; doğrulama dosyası public/<anahtar>.txt olarak yayında). */
export const INDEXNOW_KEY = "72b9416c968f5a90aeba40fa3340b612";

// ───────────────────────────── Metin yardımcıları ─────────────────────────────

const ENTITIES: Record<string, string> = {
  "&nbsp;": " ", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&apos;": "'",
  "&rsquo;": "’", "&lsquo;": "‘", "&rdquo;": "”", "&ldquo;": "“", "&hellip;": "…", "&ndash;": "–", "&mdash;": "—",
};

export function decodeEntities(s: string) {
  return s
    .replace(/&(nbsp|amp|lt|gt|quot|#39|apos|rsquo|lsquo|rdquo|ldquo|hellip|ndash|mdash);/g, (m) => ENTITIES[m] ?? m)
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
}

export function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** HTML'den düz metin. */
export function htmlToText(html: string) {
  return decodeEntities(
    html
      .replace(/<(script|style|iframe|noscript)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|h[1-6]|li|blockquote|tr|div)>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/[ \t ]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
}

/** Kelime sınırında kısaltma (meta açıklama için ~155 karakter). */
export function truncateWords(text: string, max = 155) {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const at = cut.lastIndexOf(" ");
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,.;:–-]+$/, "")}…`;
}

// ───────────────────────────── İçerik işleme ─────────────────────────────

/**
 * HTML etiketi içermeyen içerik (düz metin / basit markdown) → HTML.
 * "## Başlık", "### Alt başlık", "- madde", "1. madde", boş satırla paragraf.
 */
function plainToHtml(src: string) {
  const blocks = src.replace(/\r\n/g, "\n").split(/\n{2,}/);
  const inline = (s: string) =>
    escapeHtml(s)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1<em>$2</em>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g, '<a href="$2">$1</a>')
      .replace(/\n/g, "<br>");
  return blocks
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b) => {
      const h = b.match(/^(#{2,4})\s+(.+)$/);
      if (h && !b.includes("\n")) return `<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`;
      const lines = b.split("\n");
      if (lines.every((l) => /^[-*•]\s+/.test(l))) return `<ul>${lines.map((l) => `<li>${inline(l.replace(/^[-*•]\s+/, ""))}</li>`).join("")}</ul>`;
      if (lines.every((l) => /^\d+[.)]\s+/.test(l))) return `<ol>${lines.map((l) => `<li>${inline(l.replace(/^\d+[.)]\s+/, ""))}</li>`).join("")}</ol>`;
      if (lines.every((l) => /^>\s?/.test(l))) return `<blockquote><p>${inline(lines.map((l) => l.replace(/^>\s?/, "")).join("\n"))}</p></blockquote>`;
      return `<p>${inline(b)}</p>`;
    })
    .join("\n");
}

/** Yöneticinin girdiği HTML'de çalıştırılabilir/zararlı kısımları temizler (yazım biçimi korunur). */
export function sanitizeHtml(html: string) {
  return html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|object|embed|form|meta|link|base)\b[\s\S]*?(<\/\1>|\/?>)/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(["']?)\s*(javascript|vbscript|data:text\/html)[^"'\s>]*\2/gi, '$1="#"')
    .replace(/<h1(\s[^>]*)?>/gi, "<h2$1>")
    .replace(/<\/h1>/gi, "</h2>");
}

export interface TocItem { id: string; text: string; level: 2 | 3 }
export interface FaqItem { q: string; a: string }

export interface ProcessedContent {
  html: string;
  text: string;
  toc: TocItem[];
  faqs: FaqItem[];
  wordCount: number;
  readingMinutes: number;
  images: string[];
  firstImage: string | null;
  excerpt: string;
}

/**
 * Yayın için içeriği hazırlar: başlıklara bağlantı kimliği (içindekiler), görsellere lazy-load + alt,
 * dış bağlantılara güvenli rel, tabloları yatay kaydırılabilir kutuya alma, YouTube vb. iframe'leri
 * duyarlı yapma. Ayrıca soru biçimli başlıklardan SSS (FAQPage) çıkarır.
 */
export function processContent(raw: string, title: string): ProcessedContent {
  let html = /<[a-z][\s\S]*>/i.test(raw) ? raw : plainToHtml(raw);
  html = sanitizeHtml(html)
    .replace(/<p>(\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, "") // editörden kalan boş paragraflar
    .replace(/<(span|font)\b[^>]*>([\s\S]*?)<\/\1>/gi, "$2"); // anlamsız stil sarmalayıcıları

  const toc: TocItem[] = [];
  const used = new Set<string>();
  html = html.replace(/<h([23])(\s[^>]*)?>([\s\S]*?)<\/h\1>/gi, (_m, lvl: string, attrs = "", inner: string) => {
    const text = htmlToText(inner);
    if (!text) return "";
    let id = (attrs.match(/\sid\s*=\s*["']([^"']+)["']/i)?.[1] ?? slugify(text).slice(0, 70)) || "bolum";
    while (used.has(id)) id = `${id}-${used.size}`;
    used.add(id);
    toc.push({ id, text, level: Number(lvl) as 2 | 3 });
    const cleanAttrs = String(attrs).replace(/\sid\s*=\s*["'][^"']*["']/i, "");
    return `<h${lvl} id="${id}"${cleanAttrs}>${inner}</h${lvl}>`;
  });

  const images: string[] = [];
  html = html.replace(/<img\b([^>]*?)\/?>/gi, (_m, attrs: string) => {
    const src = attrs.match(/\ssrc\s*=\s*["']([^"']+)["']/i)?.[1];
    if (!src) return "";
    images.push(src);
    let a = attrs;
    const alt = a.match(/\salt\s*=\s*["']([^"']*)["']/i)?.[1];
    if (!alt) a = `${a.replace(/\salt\s*=\s*["'][^"']*["']/i, "")} alt="${escapeHtml(title)}"`;
    if (!/\sloading\s*=/i.test(a)) a += images.length === 1 ? ' loading="eager" fetchpriority="high"' : ' loading="lazy"';
    if (!/\sdecoding\s*=/i.test(a)) a += ' decoding="async"';
    return `<img${a}>`;
  });

  html = html.replace(/<a\b([^>]*)>/gi, (_m, attrs: string) => {
    const href = attrs.match(/\shref\s*=\s*["']([^"']+)["']/i)?.[1] ?? "";
    const external = /^https?:\/\//i.test(href) && !href.startsWith(SITE_URL) && !/\/\/(www\.)?cicekyapay\.com/i.test(href);
    if (!external) return `<a${attrs}>`;
    let a = attrs.replace(/\s(rel|target)\s*=\s*["'][^"']*["']/gi, "");
    a += ' target="_blank" rel="noopener noreferrer"';
    return `<a${a}>`;
  });

  html = html.replace(/<table\b[\s\S]*?<\/table>/gi, (t) => `<div class="blog-table">${t}</div>`);
  html = html.replace(/<iframe\b([^>]*)>\s*<\/iframe>/gi, (_m, attrs: string) => {
    let a = attrs.replace(/\s(width|height)\s*=\s*["']?\d+%?["']?/gi, "");
    if (!/\sloading\s*=/i.test(a)) a += ' loading="lazy"';
    if (!/\stitle\s*=/i.test(a)) a += ` title="${escapeHtml(title)}"`;
    return `<div class="blog-embed"><iframe${a} allowfullscreen></iframe></div>`;
  });

  // SSS: "?" ile biten H2/H3 başlıkları ve hemen ardından gelen metin
  const faqs: FaqItem[] = [];
  const faqRe = /<h[23][^>]*>([\s\S]*?)<\/h[23]>([\s\S]*?)(?=<h[23][^>]*>|$)/gi;
  let fm: RegExpExecArray | null;
  while ((fm = faqRe.exec(html)) && faqs.length < 10) {
    const q = htmlToText(fm[1]);
    const a = htmlToText(fm[2]);
    if (q.endsWith("?") && a.length >= 20) faqs.push({ q, a: truncateWords(a.replace(/\n+/g, " "), 600) });
  }

  const text = htmlToText(html);
  const wordCount = text ? text.split(/\s+/).length : 0;
  const firstPara = htmlToText(html.match(/<p[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? "") || text;

  return {
    html,
    text,
    toc,
    faqs,
    wordCount,
    readingMinutes: Math.max(1, Math.round(wordCount / 200)),
    images,
    firstImage: images[0] ?? null,
    excerpt: truncateWords(firstPara.replace(/\n+/g, " "), 155),
  };
}

export function absoluteUrl(u: string) {
  return u.startsWith("http") ? u : `${SITE_URL}${u.startsWith("/") ? "" : "/"}${u}`;
}

export function parseTags(tags: string) {
  return tags.split(",").map((t) => t.trim()).filter(Boolean);
}

// ───────────────────────────── Sorgular ─────────────────────────────

const now = () => new Date();
export const publishedWhere = () => ({ isPublished: true, OR: [{ publishedAt: null }, { publishedAt: { lte: now() } }] });

export async function getPublishedPosts(page = 1, pageSize = BLOG_PAGE_SIZE) {
  const where = publishedWhere();
  const [items, total] = await Promise.all([
    prisma.blogPost.findMany({
      where,
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: { id: true, slug: true, title: true, summary: true, coverImage: true, coverAlt: true, tags: true, publishedAt: true, createdAt: true, updatedAt: true, content: true },
    }),
    prisma.blogPost.count({ where }),
  ]);
  return {
    items: items.map(({ content, ...p }) => ({ ...p, readingMinutes: Math.max(1, Math.round(htmlToText(content).split(/\s+/).length / 200)) })),
    total,
    pages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getPostBySlug(slug: string) {
  return prisma.blogPost.findFirst({ where: { slug, ...publishedWhere() } });
}

export async function getRelatedPosts(id: string, tags: string[], limit = 3) {
  const others = await prisma.blogPost.findMany({
    where: { ...publishedWhere(), id: { not: id } },
    orderBy: { publishedAt: "desc" },
    take: 40,
    select: { id: true, slug: true, title: true, summary: true, coverImage: true, coverAlt: true, tags: true, publishedAt: true, createdAt: true },
  });
  const lower = tags.map((t) => t.toLocaleLowerCase("tr"));
  return others
    .map((p, i) => ({ p, score: parseTags(p.tags).filter((t) => lower.includes(t.toLocaleLowerCase("tr"))).length * 10 - i * 0.01 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.p);
}

/**
 * Yazının içinde link verilen ürünlerin slug'ları (görünme sırasıyla, tekrarsız).
 * Hem "/urun/slug" hem "https://cicekyapay.com/urun/slug" biçimi kabul edilir.
 */
export function extractLinkedProductSlugs(html: string): string[] {
  const out: string[] = [];
  const re = /href\s*=\s*["'](?:https?:\/\/(?:www\.)?cicekyapay\.com)?\/urun\/([^"'?#/\s]+)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    let slug = m[1];
    try {
      slug = decodeURIComponent(slug);
    } catch {}
    slug = slug.toLowerCase();
    if (!out.includes(slug)) out.push(slug);
  }
  return out;
}

/** "Bu yazıda bahsedilen ürünler": yazının içindeki /urun/ linklerinden, yazıdaki sırayla. */
export async function getLinkedProductsForPost(html: string, limit = 8): Promise<ProductListItem[]> {
  const slugs = extractLinkedProductSlugs(html).slice(0, limit);
  if (slugs.length === 0) return [];
  const rows = (await prisma.product.findMany({
    where: { slug: { in: slugs }, isActive: true },
    select: productListSelect,
  })) as ProductListItem[];
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  return slugs.map((s) => bySlug.get(s)).filter((p): p is ProductListItem => Boolean(p));
}

const STOP = new Set("ve ile için bir bu da de en çok daha gibi nasıl nedir ne neden olan olarak her ya veya mı mi mu mü ki ise kadar sonra önce yapay".split(" "));

/** Yazının başlık + etiket + içeriğindeki kelimelere göre ilgili ürünler (iç bağlantı ve satış için). */
export async function getRelatedProductsForPost(title: string, tags: string[], text: string, limit = 4): Promise<ProductListItem[]> {
  const words = new Map<string, number>();
  const add = (s: string, w: number) => {
    for (const raw of s.toLocaleLowerCase("tr").split(/[^a-zçğıöşü0-9]+/)) {
      if (raw.length < 4 || STOP.has(raw)) continue;
      const k = raw.slice(0, 6); // kök: "ağaçları" → "ağaçla", "zeytin" → "zeytin"
      words.set(k, (words.get(k) ?? 0) + w);
    }
  };
  add(title, 5);
  tags.forEach((t) => add(t, 4));
  add(text.slice(0, 4000), 1);
  if (words.size === 0) return [];

  const products = (await prisma.product.findMany({
    where: { isActive: true },
    select: { ...productListSelect, tags: true, category: { select: { name: true } } },
  })) as (ProductListItem & { tags: string; category: { name: string } })[];

  return products
    .map((p) => {
      const hay = `${p.name} ${p.tags} ${p.category.name}`.toLocaleLowerCase("tr");
      let score = 0;
      for (const [k, w] of words) if (hay.includes(k)) score += w;
      return { p, score };
    })
    .filter((x) => x.score >= 5)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.p);
}

// ───────────────────────────── Hızlı indeksleme ─────────────────────────────

/** Bing, Yandex, Seznam vb. arama motorlarına IndexNow ile anında bildirim (Google sitemap + iç bağlantılarla bulur). */
export async function notifyIndexNow(urls: string[]) {
  const list = urls.map(absoluteUrl).filter((u) => u.startsWith("https://"));
  if (list.length === 0) return { ok: false, status: 0 };
  try {
    const host = new URL(SITE_URL).host;
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`, urlList: list }),
      signal: AbortSignal.timeout(6000),
    });
    return { ok: res.ok, status: res.status };
  } catch (e) {
    console.error("[indexnow]", e);
    return { ok: false, status: 0 };
  }
}
