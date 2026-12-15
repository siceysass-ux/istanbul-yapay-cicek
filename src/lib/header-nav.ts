import { prisma } from "@/lib/prisma";

/** Setting anahtarı: header menüsünde gösterilecek kategori id'leri (JSON dizi, sıralı). */
export const HEADER_NAV_SETTING_KEY = "header_nav_category_ids";

/** Ayar hiç kaydedilmemişse kullanılan varsayılan menü (eski sabit menü). */
const DEFAULT_HEADER_NAV_SLUGS = [
  "yapay-agac",
  "saksisiz-agac",
  "yapay-cicek",
  "dev-cicekler",
  "yesil-bitkiler",
  "kaktus-sukulent",
  "saksi",
];

const KNOWN_DESCRIPTIONS: Record<string, string> = {
  "yapay-agac": "Zeytin, bambu, benjamin ve tropikal ağaçlar",
  "saksisiz-agac": "Kendi saksınıza uygun ekonomik saksısız ağaçlar",
  "yapay-cicek": "Sakura, begonvil, salkım ve çiçekli ağaçlar",
  "dev-cicekler": "Dev ayaklı şakayık, lotus ve vitrin çiçekleri",
  "yesil-bitkiler": "Yaprak, eğrelti, sarmaşık ve kütük saksılı bitkiler",
  "kaktus-sukulent": "Saksılı kaktüs, agav ve sukulent modelleri",
  saksi: "Ağaç ve bitkiler için dekoratif saksı modelleri",
};

export interface HeaderNavItem {
  id: string;
  slug: string;
  label: string;
  href: string;
  desc: string;
}

function parseIds(raw: string | null | undefined): string[] | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : null;
  } catch {
    return null;
  }
}

/** Kayıtlı menü sırasını döndürür; ayar yoksa varsayılan kategorilerin id'lerini çözer. */
export async function getHeaderNavCategoryIds(): Promise<string[]> {
  const row = await prisma.setting.findUnique({ where: { key: HEADER_NAV_SETTING_KEY } });
  const saved = parseIds(row?.value);
  if (saved) return saved;

  const defaults = await prisma.category.findMany({
    where: { slug: { in: DEFAULT_HEADER_NAV_SLUGS } },
    select: { id: true, slug: true },
  });
  return DEFAULT_HEADER_NAV_SLUGS.map((s) => defaults.find((c) => c.slug === s)?.id).filter(
    (id): id is string => Boolean(id)
  );
}

export async function saveHeaderNavCategoryIds(ids: string[]) {
  const value = JSON.stringify(Array.from(new Set(ids)));
  await prisma.setting.upsert({
    where: { key: HEADER_NAV_SETTING_KEY },
    create: { key: HEADER_NAV_SETTING_KEY, value },
    update: { value },
  });
}

export async function getHeaderNavItems(): Promise<HeaderNavItem[]> {
  const ids = await getHeaderNavCategoryIds();
  if (ids.length === 0) return [];
  const categories = await prisma.category.findMany({
    where: { id: { in: ids } },
    select: { id: true, slug: true, name: true },
  });
  return ids
    .map((id) => categories.find((c) => c.id === id))
    .filter((c): c is { id: string; slug: string; name: string } => Boolean(c))
    .map((c) => ({
      id: c.id,
      slug: c.slug,
      label: c.name,
      href: `/kategori/${c.slug}`,
      desc: KNOWN_DESCRIPTIONS[c.slug] ?? `${c.name} modelleri`,
    }));
}
