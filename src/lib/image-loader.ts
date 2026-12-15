/**
 * next/image yükleyicisi. Next.js'in görsel optimizasyon sunucusu kullanılmıyor (Hostinger
 * süreç limitleri); bunun yerine site içi ürün/hero webp'lerinin önceden üretilmiş 480px
 * genişlikteki sürümü (`-480w.webp`) küçük gösterimlerde (ürün kartı, küçük resimler) verilir.
 * Eksik bir sürüm istenirse /products ve /hero route'ları onu anında üretir.
 */
export const SMALL_VARIANT_WIDTH = 480;

const VARIANT_SOURCE_RE = /^\/(?:products|hero)\/.+(?<!-\d{2,4}w)\.webp(\?.*)?$/;

export default function cicekImageLoader({ src, width }: { src: string; width: number; quality?: number }): string {
  if (width <= SMALL_VARIANT_WIDTH && VARIANT_SOURCE_RE.test(src)) {
    return src.replace(/\.webp(\?.*)?$/, `-${SMALL_VARIANT_WIDTH}w.webp$1`);
  }
  return src;
}
