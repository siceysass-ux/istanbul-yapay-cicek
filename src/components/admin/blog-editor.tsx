"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Bold, Italic, Underline, Heading2, Heading3, Pilcrow, List, ListOrdered, Quote, Link2, Unlink,
  ImagePlus, Table2, Youtube, Code2, Eraser, Undo2, Redo2, Loader2, CheckCircle2, AlertCircle,
  Circle, ExternalLink, ChevronDown, Upload, X, Eye, Send, Save, Minus,
} from "lucide-react";
import { cn, slugify } from "@/lib/utils";
import { saveBlogPostAction, type BlogSaveResult } from "@/app/admin/blog/actions";

export interface BlogEditorPost {
  id: string;
  title: string;
  slug: string;
  content: string;
  summary: string;
  coverImage: string | null;
  coverAlt: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  tags: string;
  isPublished: boolean;
  publishedAt: string | null;
  updatedAt: string;
}

const SITE = "cicekyapay.com";

// ───────────── yardımcılar ─────────────

function textOf(html: string) {
  if (typeof window === "undefined") return html.replace(/<[^>]+>/g, " ");
  const d = document.createElement("div");
  d.innerHTML = html;
  return (d.textContent ?? "").replace(/\s+/g, " ").trim();
}

function excerptOf(html: string, max = 155) {
  if (typeof window === "undefined") return "";
  const d = document.createElement("div");
  d.innerHTML = html;
  const p = [...d.querySelectorAll("p")].map((x) => x.textContent?.trim() ?? "").find((t) => t.length > 40) ?? d.textContent ?? "";
  const t = p.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max * 0.6))}…`;
}

function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const ALLOWED: Record<string, string[]> = {
  P: [], H2: ["id"], H3: ["id"], H4: [], STRONG: [], EM: [], U: [], S: [], A: ["href", "title"], UL: [], OL: [], LI: [],
  BLOCKQUOTE: [], IMG: ["src", "alt", "width", "height", "title"], TABLE: [], THEAD: [], TBODY: [], TR: [], TH: ["colspan", "rowspan"],
  TD: ["colspan", "rowspan"], BR: [], HR: [], FIGURE: [], FIGCAPTION: [], IFRAME: ["src", "title", "allow"], CODE: [], PRE: [], SUB: [], SUP: [],
};
const RENAME: Record<string, string> = { B: "STRONG", I: "EM", H1: "H2", H5: "H4", H6: "H4", DIV: "P", SECTION: "P", ARTICLE: "P" };

/** Word / Google Docs / web sitelerinden yapıştırılan HTML'i sade, temiz HTML'e çevirir. */
function cleanPastedHtml(html: string) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const walk = (node: Node, out: Node) => {
    node.childNodes.forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        out.appendChild(document.createTextNode(child.textContent ?? ""));
        return;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) return;
      const el = child as HTMLElement;
      let tag = el.tagName;
      if (["SCRIPT", "STYLE", "META", "LINK", "TITLE", "XML", "O:P"].includes(tag)) return;
      // Google Docs tüm içeriği <b id="docs-internal-guid-…" style="font-weight:normal"> ile sarar: kalın değil
      if (tag === "B" && (/docs-internal-guid/.test(el.id) || /font-weight:\s*(normal|400)/.test(el.getAttribute("style") ?? ""))) {
        walk(el, out);
        return;
      }
      // Google Docs kalın yazıyı span style ile verir
      if (tag === "SPAN") {
        const st = el.getAttribute("style") ?? "";
        if (/font-weight:\s*(700|bold)/.test(st)) tag = "STRONG";
        else if (/font-style:\s*italic/.test(st)) tag = "EM";
      }
      tag = RENAME[tag] ?? tag;
      const attrs = ALLOWED[tag];
      if (!attrs) {
        walk(el, out); // bilinmeyen etiket: içeriğini koru, etiketi at
        return;
      }
      const n = document.createElement(tag);
      for (const a of attrs) {
        const v = el.getAttribute(a);
        if (v && !/^\s*javascript:/i.test(v)) n.setAttribute(a, v);
      }
      walk(el, n);
      if (tag === "P" && !n.textContent?.trim() && !n.querySelector("img,iframe")) return;
      out.appendChild(n);
    });
  };
  const frag = document.createElement("div");
  walk(doc.body, frag);
  return frag.innerHTML;
}

async function uploadFiles(files: File[]): Promise<{ url: string; width: number; height: number; name: string }[]> {
  const body = new FormData();
  files.forEach((f) => body.append("file", f));
  body.append("folder", "blog");
  const res = await fetch("/api/admin/upload", { method: "POST", body });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Görsel yüklenemedi");
  return json.files;
}

function altFromName(name: string, fallback: string) {
  const base = name.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").trim();
  return /^(img|image|dsc|photo|screenshot|ekran|whatsapp|\d)/i.test(base) || base.length < 4 ? fallback : base;
}

function youtubeEmbed(url: string) {
  const id = url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/)?.[1];
  return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
}

// ───────────── bileşen ─────────────

export function BlogEditor({ post }: { post: BlogEditorPost | null }) {
  const router = useRouter();
  const editorRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);
  const draftKey = `blog-taslak-${post?.id ?? "yeni"}`;

  const [id, setId] = useState<string | null>(post?.id ?? null);
  const [title, setTitle] = useState(post?.title ?? "");
  const [html, setHtml] = useState(post?.content ?? "");
  const [cover, setCover] = useState<string | null>(post?.coverImage ?? null);
  const [coverAlt, setCoverAlt] = useState(post?.coverAlt ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(post?.slug));
  const [summary, setSummary] = useState(post?.summary ?? "");
  const [seoTitle, setSeoTitle] = useState(post?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(post?.seoDescription ?? "");
  const [tags, setTags] = useState(post?.tags ?? "");
  const [publishedAt, setPublishedAt] = useState(toLocalInput(post?.publishedAt ?? null));
  const [isPublished, setIsPublished] = useState(post?.isPublished ?? false);
  const [publicSlug, setPublicSlug] = useState(post?.slug ?? "");

  const [htmlMode, setHtmlMode] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [busy, setBusy] = useState<null | "save" | "publish" | "upload">(null);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string; url?: string } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [restore, setRestore] = useState<null | Record<string, string>>(null);

  // İlk içerik
  useEffect(() => {
    if (editorRef.current) editorRef.current.innerHTML = post?.content ?? "";
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const d = JSON.parse(raw);
        const serverTime = post ? new Date(post.updatedAt).getTime() : 0;
        if (d.savedAt > serverTime && (d.html !== (post?.content ?? "") || d.title !== (post?.title ?? ""))) setRestore(d);
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Otomatik URL
  useEffect(() => {
    if (!slugTouched) setSlug(slugify(title).slice(0, 90));
  }, [title, slugTouched]);

  // Tarayıcıya otomatik taslak (elektrik/sekme kapanması kaybı olmasın)
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(draftKey, JSON.stringify({ title, html, cover, coverAlt, tags, summary, seoTitle, seoDescription, savedAt: Date.now() }));
      } catch {}
    }, 800);
    return () => clearTimeout(t);
  }, [dirty, draftKey, title, html, cover, coverAlt, tags, summary, seoTitle, seoDescription]);

  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const markDirty = () => setDirty(true);
  const syncFromEditor = useCallback(() => {
    if (editorRef.current) setHtml(editorRef.current.innerHTML);
    setDirty(true);
  }, []);

  // ───── editör komutları ─────
  const exec = (cmd: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
    syncFromEditor();
  };
  const block = (tag: string) => exec("formatBlock", `<${tag}>`);
  const insertHtml = (h: string) => exec("insertHTML", h);

  const addLink = () => {
    const sel = window.getSelection()?.toString();
    const url = window.prompt("Bağlantı adresi (site içi için /urun/... veya tam adres):", "https://");
    if (!url || url === "https://") return;
    if (sel) exec("createLink", url);
    else insertHtml(`<a href="${url}">${url}</a>&nbsp;`);
  };

  const addTable = () => {
    const cols = Number(window.prompt("Kaç sütun?", "3")) || 3;
    const rows = Number(window.prompt("Kaç satır (başlık hariç)?", "3")) || 3;
    const th = Array.from({ length: cols }, (_, i) => `<th>Başlık ${i + 1}</th>`).join("");
    const tr = Array.from({ length: rows }, () => `<tr>${Array.from({ length: cols }, () => "<td>&nbsp;</td>").join("")}</tr>`).join("");
    insertHtml(`<table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table><p><br></p>`);
  };

  const addEmbed = () => {
    const v = window.prompt("YouTube adresi ya da gömme (iframe) kodu yapıştırın:");
    if (!v) return;
    const yt = youtubeEmbed(v);
    if (yt) insertHtml(`<iframe src="${yt}" title="${title || "Video"}" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"></iframe><p><br></p>`);
    else if (/<iframe/i.test(v)) insertHtml(`${v}<p><br></p>`);
    else window.alert("Tanınmayan adres. YouTube linki ya da iframe kodu yapıştırın.");
  };

  const insertImages = async (files: File[]) => {
    const imgs = files.filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name));
    if (imgs.length === 0) return;
    setBusy("upload");
    setMsg(null);
    try {
      const up = await uploadFiles(imgs);
      const h = up
        .map((u) => `<p><img src="${u.url}" alt="${altFromName(u.name, title)}" width="${u.width}" height="${u.height}"></p>`)
        .join("");
      insertHtml(`${h}<p><br></p>`);
      if (!cover && up[0]) setCover(up[0].url);
    } catch (e) {
      setMsg({ type: "err", text: e instanceof Error ? e.message : "Görsel yüklenemedi" });
    } finally {
      setBusy(null);
    }
  };

  /** Yapıştırılan içerikteki data: görselleri sunucuya yükleyip kalıcı adrese çevirir. */
  const uploadInlineDataImages = async () => {
    const el = editorRef.current;
    if (!el) return;
    const imgs = [...el.querySelectorAll<HTMLImageElement>('img[src^="data:"]')];
    if (imgs.length === 0) return;
    setBusy("upload");
    try {
      for (const img of imgs) {
        const blob = await (await fetch(img.src)).blob();
        const [u] = await uploadFiles([new File([blob], "gorsel.png", { type: blob.type })]);
        img.src = u.url;
        img.setAttribute("width", String(u.width));
        img.setAttribute("height", String(u.height));
        if (!img.alt) img.alt = title;
      }
      syncFromEditor();
    } catch {
      setMsg({ type: "err", text: "Yapıştırılan bazı görseller yüklenemedi." });
    } finally {
      setBusy(null);
    }
  };

  const onPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const files = [...e.clipboardData.files];
    if (files.length) {
      e.preventDefault();
      void insertImages(files);
      return;
    }
    const pastedHtml = e.clipboardData.getData("text/html");
    if (pastedHtml) {
      e.preventDefault();
      document.execCommand("insertHTML", false, cleanPastedHtml(pastedHtml));
      syncFromEditor();
      setTimeout(() => void uploadInlineDataImages(), 50);
      return;
    }
    const text = e.clipboardData.getData("text/plain");
    if (/^\s*(#{2,3}\s|[-*]\s|\d+\.\s)/m.test(text) && text.includes("\n")) {
      // basit markdown → HTML
      e.preventDefault();
      const h = text
        .split(/\n{2,}/)
        .map((b) => {
          const t = b.trim();
          const m = t.match(/^(#{2,3})\s+(.+)/);
          if (m) return `<h${m[1].length}>${m[2]}</h${m[1].length}>`;
          if (/^[-*]\s/.test(t)) return `<ul>${t.split("\n").map((l) => `<li>${l.replace(/^[-*]\s+/, "")}</li>`).join("")}</ul>`;
          if (/^\d+\.\s/.test(t)) return `<ol>${t.split("\n").map((l) => `<li>${l.replace(/^\d+\.\s+/, "")}</li>`).join("")}</ol>`;
          return `<p>${t.replace(/\n/g, "<br>")}</p>`;
        })
        .join("");
      document.execCommand("insertHTML", false, h);
      syncFromEditor();
    }
  };

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    const files = [...e.dataTransfer.files];
    if (files.length) {
      e.preventDefault();
      void insertImages(files);
    }
  };

  const toggleHtml = () => {
    if (htmlMode) {
      if (editorRef.current) editorRef.current.innerHTML = html;
    } else if (editorRef.current) {
      setHtml(editorRef.current.innerHTML);
    }
    setHtmlMode((v) => !v);
  };

  const uploadCover = async (files: File[]) => {
    if (!files[0]) return;
    setBusy("upload");
    try {
      const [u] = await uploadFiles([files[0]]);
      setCover(u.url);
      markDirty();
    } catch (e) {
      setMsg({ type: "err", text: e instanceof Error ? e.message : "Kapak yüklenemedi" });
    } finally {
      setBusy(null);
    }
  };

  // ───── kaydet / yayınla ─────
  const save = async (publish: boolean) => {
    const content = htmlMode ? html : editorRef.current?.innerHTML ?? html;
    setBusy(publish ? "publish" : "save");
    setMsg(null);
    let res: BlogSaveResult;
    try {
      res = await saveBlogPostAction({
        id,
        title,
        slug: slugTouched ? slug : "",
        content,
        coverImage: cover,
        coverAlt,
        summary,
        seoTitle,
        seoDescription,
        tags,
        publishedAt: publishedAt ? new Date(publishedAt).toISOString() : null,
        publish,
      });
    } catch {
      res = { error: "Bağlantı hatası, tekrar deneyin." };
    }
    setBusy(null);
    if (res.error || !res.id) {
      setMsg({ type: "err", text: res.error ?? "Kaydedilemedi." });
      return;
    }
    setDirty(false);
    try {
      localStorage.removeItem(draftKey);
    } catch {}
    setIsPublished(Boolean(res.published));
    setSlug(res.slug!);
    setPublicSlug(res.slug!);
    setSlugTouched(true);
    setMsg({
      type: "ok",
      text: res.published
        ? `Yayında! Sayfa, site haritası ve RSS güncellendi${res.indexNow ? "; Bing/Yandex'e anında bildirildi" : ""}.`
        : "Taslak kaydedildi (sitede görünmez).",
      url: res.published ? res.url : undefined,
    });
    if (!id) {
      // Sayfayı yeniden yüklemeden adresi düzenleme sayfasına çevir (mesaj ve editör durumu korunur)
      setId(res.id);
      window.history.replaceState(null, "", `/admin/blog/${res.id}`);
    } else {
      router.refresh();
    }
  };

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void save(isPublished);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  // ───── SEO analizi ─────
  const words = useMemo(() => (textOf(html) ? textOf(html).split(/\s+/).length : 0), [html]);
  const autoDesc = useMemo(() => excerptOf(html), [html]);
  const desc = seoDescription || summary || autoDesc;
  const shownTitle = seoTitle || `${title || "Yazı başlığı"} — Çiçek Yapay`;
  const checks = useMemo(() => {
    const h2 = (html.match(/<h2[\s>]/gi) ?? []).length;
    const imgCount = (html.match(/<img\s/gi) ?? []).length + (cover ? 1 : 0);
    const internal = /href="(\/(?!\/)|https?:\/\/(www\.)?cicekyapay\.com)/i.test(html);
    const tLen = (seoTitle || title).length;
    return [
      { ok: tLen >= 25 && tLen <= 65, warn: tLen > 0, label: `Başlık uzunluğu ${tLen} karakter (ideal 25–65)` },
      { ok: desc.length >= 70 && desc.length <= 160, warn: desc.length > 0, label: `Açıklama ${desc.length} karakter (otomatik oluşur, ideal 70–160)` },
      { ok: words >= 600, warn: words >= 300, label: `${words} kelime (Google için 600+ önerilir)` },
      { ok: h2 >= 2, warn: h2 === 1, label: `${h2} ara başlık (H2) — konuyu bölümlere ayırın` },
      { ok: imgCount > 0, warn: false, label: imgCount ? `${imgCount} görsel` : "Görsel yok — en az bir görsel ekleyin" },
      { ok: internal, warn: false, label: internal ? "Site içi bağlantı var" : "Bir ürüne/kategoriye bağlantı verin (ilgili ürünler yine de otomatik eklenir)" },
      { ok: slug.length > 0 && slug.length <= 75, warn: slug.length > 75, label: `Kısa URL: /blog/${slug || "…"}` },
    ];
  }, [html, cover, seoTitle, title, desc, words, slug]);
  const score = Math.round((checks.reduce((s, c) => s + (c.ok ? 1 : c.warn ? 0.5 : 0), 0) / checks.length) * 100);

  const Tool = ({ onClick, title: t, children, active }: { onClick: () => void; title: string; children: React.ReactNode; active?: boolean }) => (
    <button
      type="button"
      title={t}
      aria-label={t}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn("flex h-8 min-w-8 items-center justify-center rounded-lg px-1.5 text-ink/75 hover:bg-accent/10 hover:text-accent", active && "bg-accent/15 text-accent")}
    >
      {children}
    </button>
  );

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      {/* ───── Sol: yazı ───── */}
      <div className="min-w-0 space-y-4">
        {restore && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            <span className="flex-1">Bu yazının kaydedilmemiş bir sürümü bulundu.</span>
            <button
              type="button"
              className="font-semibold text-accent"
              onClick={() => {
                setTitle(restore.title ?? "");
                setHtml(restore.html ?? "");
                if (editorRef.current) editorRef.current.innerHTML = restore.html ?? "";
                setCover(restore.cover || null);
                setCoverAlt(restore.coverAlt ?? "");
                setTags(restore.tags ?? "");
                setSummary(restore.summary ?? "");
                setSeoTitle(restore.seoTitle ?? "");
                setSeoDescription(restore.seoDescription ?? "");
                setRestore(null);
                setDirty(true);
              }}
            >
              Geri yükle
            </button>
            <button type="button" className="text-muted" onClick={() => { setRestore(null); try { localStorage.removeItem(draftKey); } catch {} }}>
              Yoksay
            </button>
          </div>
        )}

        <input
          value={title}
          onChange={(e) => { setTitle(e.target.value); markDirty(); }}
          placeholder="Yazı başlığı (ör. Yapay Ağaç Nasıl Temizlenir? 7 Pratik Yöntem)"
          className="w-full rounded-2xl border border-primary/15 bg-white px-5 py-4 font-serif text-2xl font-semibold outline-none focus:border-accent"
          maxLength={160}
        />

        {/* Kapak */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); void uploadCover([...e.dataTransfer.files]); }}
          className="rounded-2xl border border-dashed border-primary/20 bg-white p-3"
        >
          {cover ? (
            <div className="flex flex-wrap items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cover} alt="" className="h-24 w-40 rounded-xl object-cover" />
              <div className="flex-1 min-w-[180px] space-y-2">
                <p className="text-sm font-medium">Kapak görseli</p>
                <input
                  value={coverAlt}
                  onChange={(e) => { setCoverAlt(e.target.value); markDirty(); }}
                  placeholder="Görsel açıklaması (boş kalırsa başlık kullanılır)"
                  className="w-full rounded-lg border border-primary/15 px-3 py-1.5 text-sm outline-none focus:border-accent"
                />
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => coverRef.current?.click()} className="rounded-lg border border-primary/15 px-3 py-1.5 text-sm hover:border-accent">Değiştir</button>
                <button type="button" onClick={() => { setCover(null); markDirty(); }} className="rounded-lg border border-primary/15 p-1.5 text-muted hover:text-red-600" aria-label="Kapağı kaldır"><X className="h-4 w-4" /></button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => coverRef.current?.click()} className="flex w-full items-center justify-center gap-2 py-5 text-sm text-muted hover:text-accent">
              <Upload className="h-4 w-4" /> Kapak görseli seç veya buraya sürükle <span className="text-xs">(boş kalırsa yazıdaki ilk görsel kullanılır)</span>
            </button>
          )}
          <input ref={coverRef} type="file" accept="image/*,.heic,.heif" className="sr-only" onChange={(e) => { void uploadCover([...(e.target.files ?? [])]); e.target.value = ""; }} />
        </div>

        {/* Editör */}
        <div className="overflow-hidden rounded-2xl border border-primary/15 bg-white">
          <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-primary/10 bg-white/95 px-2 py-1.5 backdrop-blur">
            {!htmlMode && (
              <>
                <Tool title="Paragraf" onClick={() => block("p")}><Pilcrow className="h-4 w-4" /></Tool>
                <Tool title="Ara başlık (H2)" onClick={() => block("h2")}><Heading2 className="h-4 w-4" /></Tool>
                <Tool title="Alt başlık (H3)" onClick={() => block("h3")}><Heading3 className="h-4 w-4" /></Tool>
                <span className="mx-1 h-5 w-px bg-primary/15" />
                <Tool title="Kalın (Ctrl+B)" onClick={() => exec("bold")}><Bold className="h-4 w-4" /></Tool>
                <Tool title="İtalik (Ctrl+I)" onClick={() => exec("italic")}><Italic className="h-4 w-4" /></Tool>
                <Tool title="Altı çizili" onClick={() => exec("underline")}><Underline className="h-4 w-4" /></Tool>
                <span className="mx-1 h-5 w-px bg-primary/15" />
                <Tool title="Madde listesi" onClick={() => exec("insertUnorderedList")}><List className="h-4 w-4" /></Tool>
                <Tool title="Numaralı liste" onClick={() => exec("insertOrderedList")}><ListOrdered className="h-4 w-4" /></Tool>
                <Tool title="Alıntı" onClick={() => block("blockquote")}><Quote className="h-4 w-4" /></Tool>
                <Tool title="Ayırıcı çizgi" onClick={() => insertHtml("<hr><p><br></p>")}><Minus className="h-4 w-4" /></Tool>
                <span className="mx-1 h-5 w-px bg-primary/15" />
                <Tool title="Bağlantı ekle" onClick={addLink}><Link2 className="h-4 w-4" /></Tool>
                <Tool title="Bağlantıyı kaldır" onClick={() => exec("unlink")}><Unlink className="h-4 w-4" /></Tool>
                <Tool title="Görsel ekle" onClick={() => fileRef.current?.click()}><ImagePlus className="h-4 w-4" /></Tool>
                <Tool title="Tablo ekle" onClick={addTable}><Table2 className="h-4 w-4" /></Tool>
                <Tool title="YouTube / gömme kodu" onClick={addEmbed}><Youtube className="h-4 w-4" /></Tool>
                <span className="mx-1 h-5 w-px bg-primary/15" />
                <Tool title="Biçimi temizle" onClick={() => { exec("removeFormat"); block("p"); }}><Eraser className="h-4 w-4" /></Tool>
                <Tool title="Geri al" onClick={() => exec("undo")}><Undo2 className="h-4 w-4" /></Tool>
                <Tool title="Yinele" onClick={() => exec("redo")}><Redo2 className="h-4 w-4" /></Tool>
              </>
            )}
            <div className="ml-auto flex items-center gap-2">
              {busy === "upload" && <span className="flex items-center gap-1 text-xs text-muted"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Görsel yükleniyor…</span>}
              <Tool title={htmlMode ? "Görsel düzenleyiciye dön" : "HTML kodu ile düzenle"} onClick={toggleHtml} active={htmlMode}>
                <Code2 className="h-4 w-4" /><span className="ml-1 text-xs font-semibold">HTML</span>
              </Tool>
            </div>
          </div>
          <input ref={fileRef} type="file" accept="image/*,.heic,.heif" multiple className="sr-only" onChange={(e) => { void insertImages([...(e.target.files ?? [])]); e.target.value = ""; }} />

          {htmlMode && (
            <textarea
              value={html}
              onChange={(e) => { setHtml(e.target.value); markDirty(); }}
              spellCheck={false}
              className="block min-h-[520px] w-full resize-y bg-[#1e2426] p-5 font-mono text-[13px] leading-relaxed text-[#e6e6e6] outline-none"
              placeholder="<h2>Başlık</h2><p>Metin…</p>"
            />
          )}
          {/* Görsel düzenleyici HTML modunda da DOM'da kalır (yalnız gizlenir): böylece HTML'den
              geri dönerken içerik bu öğeye yazılabilir. Kaldırılırsa geri dönüşte editör boş açılır. */}
          <div
            ref={editorRef}
            contentEditable={!htmlMode}
            suppressContentEditableWarning
            hidden={htmlMode}
            aria-hidden={htmlMode}
            onInput={syncFromEditor}
            onBlur={syncFromEditor}
            onPaste={onPaste}
            onDrop={onDrop}
            data-placeholder="Yazmaya başlayın… Word / Google Docs'tan kopyalayıp yapıştırabilir, görselleri sürükleyip bırakabilirsiniz."
            className={`blog-content blog-editor min-h-[520px] px-6 py-5 outline-none ${htmlMode ? "hidden" : ""}`}
          />
          <div className="flex flex-wrap justify-between gap-2 border-t border-primary/10 px-4 py-2 text-xs text-muted">
            <span>{words} kelime · ~{Math.max(1, Math.round(words / 200))} dk okuma</span>
            <span>İpucu: Ara başlığı soru olarak yazarsanız (ör. &quot;Yapay ağaç kaç yıl dayanır?&quot;) Google için SSS otomatik oluşur.</span>
          </div>
        </div>
      </div>

      {/* ───── Sağ: yayın + SEO ───── */}
      <aside className="space-y-4 xl:sticky xl:top-4 xl:self-start">
        <div className="space-y-3 rounded-2xl border border-primary/10 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Durum</span>
            <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", isPublished ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600")}>
              {isPublished ? (publishedAt && new Date(publishedAt) > new Date() ? "Zamanlandı" : "Yayında") : "Taslak"}
            </span>
          </div>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void save(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-accent/90 disabled:opacity-60"
          >
            {busy === "publish" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {isPublished ? "Güncelle" : "Yayınla"}
          </button>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void save(false)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-primary/15 px-4 py-2.5 text-sm font-medium hover:border-accent disabled:opacity-60"
          >
            {busy === "save" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {isPublished ? "Yayından kaldır (taslağa al)" : "Taslak olarak kaydet"}
          </button>
          {isPublished && publicSlug && (
            <Link href={`/blog/${publicSlug}`} target="_blank" className="flex items-center justify-center gap-1.5 text-sm text-accent hover:underline">
              <Eye className="h-4 w-4" /> Sitede görüntüle <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
          {msg && (
            <div className={cn("rounded-xl px-3 py-2 text-sm", msg.type === "ok" ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700")}>
              {msg.text}
              {msg.url && (
                <a href={msg.url} target="_blank" rel="noreferrer" className="mt-1 block break-all font-medium underline">{msg.url}</a>
              )}
            </div>
          )}
          {dirty && !msg && <p className="text-center text-xs text-muted">Kaydedilmemiş değişiklik var (Ctrl+S)</p>}
        </div>

        {/* Google önizleme */}
        <div className="space-y-1 rounded-2xl border border-primary/10 bg-white p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Google&apos;da böyle görünecek</p>
          <p className="truncate text-xs text-[#4d5156]">{SITE} › blog › {slug || "…"}</p>
          <p className="line-clamp-2 text-[17px] leading-snug text-[#1a0dab]">{shownTitle}</p>
          <p className="line-clamp-3 text-[13px] leading-snug text-[#4d5156]">{desc || "Yazının ilk paragrafından otomatik açıklama oluşturulur."}</p>
        </div>

        {/* SEO kontrol */}
        <div className="space-y-2 rounded-2xl border border-primary/10 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">SEO puanı</span>
            <span className={cn("text-lg font-bold", score >= 80 ? "text-green-600" : score >= 55 ? "text-amber-600" : "text-red-600")}>{score}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-primary/10">
            <div className={cn("h-full", score >= 80 ? "bg-green-500" : score >= 55 ? "bg-amber-500" : "bg-red-500")} style={{ width: `${score}%` }} />
          </div>
          <ul className="space-y-1.5 pt-1">
            {checks.map((c) => (
              <li key={c.label} className="flex items-start gap-2 text-xs">
                {c.ok ? <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green-600" /> : c.warn ? <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" /> : <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />}
                <span className="text-ink/80">{c.label}</span>
              </li>
            ))}
          </ul>
          <p className="pt-1 text-[11px] leading-relaxed text-muted">
            Otomatik: URL, açıklama, içindekiler, okuma süresi, SSS, yapılandırılmış veri (BlogPosting), site haritası, RSS, ilgili ürünler ve arama motoru bildirimi.
          </p>
        </div>

        {/* Gelişmiş */}
        <div className="rounded-2xl border border-primary/10 bg-white">
          <button type="button" onClick={() => setAdvanced((v) => !v)} className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold">
            Gelişmiş ayarlar <span className="text-xs font-normal text-muted">(isteğe bağlı)</span>
            <ChevronDown className={cn("h-4 w-4 transition-transform", advanced && "rotate-180")} />
          </button>
          {advanced && (
            <div className="space-y-3 border-t border-primary/10 p-4">
              <Field label="URL (adres)">
                <div className="flex items-center rounded-lg border border-primary/15 focus-within:border-accent">
                  <span className="pl-3 text-xs text-muted">/blog/</span>
                  <input value={slug} onChange={(e) => { setSlug(slugify(e.target.value)); setSlugTouched(true); markDirty(); }} className="w-full bg-transparent px-1 py-1.5 text-sm outline-none" />
                </div>
                {isPublished && slug !== publicSlug && <p className="text-[11px] text-amber-600">Yayındaki yazının adresini değiştirmek mevcut Google sıralamasını sıfırlayabilir.</p>}
              </Field>
              <Field label="Etiketler (virgülle)">
                <input value={tags} onChange={(e) => { setTags(e.target.value); markDirty(); }} placeholder="yapay ağaç, bakım, dekorasyon" className="w-full rounded-lg border border-primary/15 px-3 py-1.5 text-sm outline-none focus:border-accent" />
              </Field>
              <Field label="Kısa özet (liste ve sosyal medya)">
                <textarea value={summary} onChange={(e) => { setSummary(e.target.value); markDirty(); }} placeholder={autoDesc || "Otomatik"} rows={3} className="w-full rounded-lg border border-primary/15 px-3 py-1.5 text-sm outline-none focus:border-accent" />
              </Field>
              <Field label={`Google başlığı (${(seoTitle || "").length}/65)`}>
                <input value={seoTitle} onChange={(e) => { setSeoTitle(e.target.value); markDirty(); }} placeholder={`${title || "Başlık"} — Çiçek Yapay`} className="w-full rounded-lg border border-primary/15 px-3 py-1.5 text-sm outline-none focus:border-accent" />
              </Field>
              <Field label={`Google açıklaması (${(seoDescription || "").length}/160)`}>
                <textarea value={seoDescription} onChange={(e) => { setSeoDescription(e.target.value); markDirty(); }} placeholder={summary || autoDesc || "Otomatik"} rows={3} className="w-full rounded-lg border border-primary/15 px-3 py-1.5 text-sm outline-none focus:border-accent" />
              </Field>
              <Field label="Yayın tarihi (ileri tarih = zamanlanmış yayın)">
                <input type="datetime-local" value={publishedAt} onChange={(e) => { setPublishedAt(e.target.value); markDirty(); }} className="w-full rounded-lg border border-primary/15 px-3 py-1.5 text-sm outline-none focus:border-accent" />
              </Field>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-ink/70">{label}</span>
      {children}
    </label>
  );
}
