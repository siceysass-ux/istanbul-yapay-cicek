"use client";

import { useState } from "react";
import { Link2, Check } from "lucide-react";

export function ShareButtons({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const enc = encodeURIComponent;
  const links = [
    { label: "WhatsApp", href: `https://wa.me/?text=${enc(`${title} ${url}`)}`, cls: "bg-[#25D366] text-white" },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`, cls: "bg-[#1877F2] text-white" },
    { label: "X", href: `https://twitter.com/intent/tweet?url=${enc(url)}&text=${enc(title)}`, cls: "bg-black text-white" },
    { label: "Pinterest", href: `https://pinterest.com/pin/create/button/?url=${enc(url)}&description=${enc(title)}`, cls: "bg-[#E60023] text-white" },
  ];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-medium text-ink/80">Paylaş:</span>
      {links.map((l) => (
        <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer nofollow" className={`rounded-full px-3 py-1.5 text-xs font-semibold ${l.cls}`}>
          {l.label}
        </a>
      ))}
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard?.writeText(url).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          });
        }}
        className="inline-flex items-center gap-1 rounded-full border border-primary/15 px-3 py-1.5 text-xs font-semibold hover:border-accent"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Link2 className="h-3.5 w-3.5" />}
        {copied ? "Kopyalandı" : "Bağlantıyı kopyala"}
      </button>
    </div>
  );
}
