import { prisma } from "@/lib/prisma";
import type { HeroSlide } from "@/components/home/hero-slider";
import { HeroSlidesEditor } from "@/components/admin/hero-slides-editor";

export const dynamic = "force-dynamic";

export default async function AdminHeroBannerPage() {
  const row = await prisma.setting.findUnique({ where: { key: "hero_slides_json" } });
  let slides: HeroSlide[] = [];
  let parseError = false;
  if (row) {
    try {
      const parsed = JSON.parse(row.value);
      slides = Array.isArray(parsed) ? parsed : [];
    } catch {
      parseError = true;
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold">Anasayfa Banner (Hero Slaytları)</h1>
        <p className="text-sm text-muted">
          Anasayfanın en üstündeki değişen slaytlar. Kaydettiğiniz anda canlı sitede güncellenir.
        </p>
      </div>
      {parseError && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          Kayıtlı slayt verisi okunamadı; anasayfa şu an sabit banner&apos;ı gösteriyor. Aşağıdan yeni slaytlar kaydedebilirsiniz.
        </p>
      )}
      <HeroSlidesEditor initialSlides={slides} />
    </div>
  );
}
