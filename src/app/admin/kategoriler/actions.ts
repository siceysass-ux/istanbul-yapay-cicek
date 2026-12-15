"use server";

import { requireAdmin } from "@/lib/auth";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";
import { getHeaderNavCategoryIds, saveHeaderNavCategoryIds } from "@/lib/header-nav";

function revalidateStorefront() {
  revalidatePath("/", "layout");
  revalidatePath("/admin/kategoriler");
}

export async function createCategoryAction(formData: FormData): Promise<{ error?: string }> {
  await requireAdmin();
  const name = (formData.get("name") as string)?.trim();
  if (!name) return { error: "Kategori adı gerekli." };
  const slug = (formData.get("slug") as string)?.trim() || slugify(name);
  const parentId = (formData.get("parentId") as string) || null;

  try {
    const created = await prisma.category.create({
      data: { name, slug, parentId: parentId || null },
    });
    if (formData.get("showInHeader") === "on") {
      const ids = await getHeaderNavCategoryIds();
      await saveHeaderNavCategoryIds([...ids, created.id]);
      revalidateStorefront();
    }
    revalidatePath("/");
    revalidatePath("/kategori/[slug]", "page");
    revalidatePath("/admin/kategoriler");
    revalidatePath("/admin/urunler");
    return {};
  } catch (err) {
    console.error(err);
    return { error: "Kategori oluşturulamadı (slug çakışması olabilir)." };
  }
}

export async function updateCategoryAction(
  id: string,
  patch: { name?: string; slug?: string; order?: number; image?: string | null }
): Promise<{ error?: string }> {
  await requireAdmin();
  try {
    await prisma.category.update({
      where: { id },
      data: {
        ...(patch.name?.trim() ? { name: patch.name.trim() } : {}),
        ...(patch.slug?.trim() ? { slug: slugify(patch.slug.trim()) } : {}),
        ...(patch.order !== undefined ? { order: Number(patch.order) } : {}),
        ...(patch.image !== undefined ? { image: patch.image?.trim() || null } : {}),
      },
    });
    revalidatePath("/");
    revalidatePath("/kategori/[slug]", "page");
    revalidatePath("/admin/kategoriler");
    revalidatePath("/admin/urunler");
    return {};
  } catch (err) {
    console.error(err);
    return { error: "Kategori güncellenemedi." };
  }
}

export async function deleteCategoryAction(id: string): Promise<{ error?: string }> {
  await requireAdmin();
  try {
    await prisma.category.delete({ where: { id } });
    const ids = await getHeaderNavCategoryIds();
    if (ids.includes(id)) {
      await saveHeaderNavCategoryIds(ids.filter((x) => x !== id));
      revalidateStorefront();
    }
    revalidatePath("/");
    revalidatePath("/kategori/[slug]", "page");
    revalidatePath("/admin/kategoriler");
    revalidatePath("/admin/urunler");
    return {};
  } catch (err) {
    console.error(err);
    return { error: "Kategori silinemedi (bu kategoriye bağlı ürünler var)." };
  }
}

/** Kategoriyi header menüsüne ekler / menüden çıkarır. */
export async function setCategoryInHeaderAction(
  id: string,
  show: boolean
): Promise<{ error?: string; ids?: string[] }> {
  await requireAdmin();
  try {
    const ids = await getHeaderNavCategoryIds();
    const next = show ? (ids.includes(id) ? ids : [...ids, id]) : ids.filter((x) => x !== id);
    await saveHeaderNavCategoryIds(next);
    revalidateStorefront();
    return { ids: next };
  } catch (err) {
    console.error(err);
    return { error: "Menü güncellenemedi." };
  }
}

/** Header menüsündeki kategoriyi bir sıra yukarı / aşağı taşır. */
export async function moveCategoryInHeaderAction(
  id: string,
  direction: "up" | "down"
): Promise<{ error?: string; ids?: string[] }> {
  await requireAdmin();
  try {
    const ids = await getHeaderNavCategoryIds();
    const i = ids.indexOf(id);
    const j = direction === "up" ? i - 1 : i + 1;
    if (i === -1 || j < 0 || j >= ids.length) return { ids };
    const next = [...ids];
    [next[i], next[j]] = [next[j], next[i]];
    await saveHeaderNavCategoryIds(next);
    revalidateStorefront();
    return { ids: next };
  } catch (err) {
    console.error(err);
    return { error: "Menü sırası güncellenemedi." };
  }
}

/** Kategorinin anasayfa yuvarlak görselini, o kategorideki öne çıkan/ilk aktif ürünün ilk görselinden ayarlar. */
export async function setCategoryImageFromProductAction(id: string): Promise<{ error?: string; image?: string }> {
  await requireAdmin();
  const product = await prisma.product.findFirst({
    where: { categoryId: id, isActive: true, images: { some: {} } },
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
    select: { images: { orderBy: { order: "asc" }, take: 1, select: { url: true } } },
  });
  const image = product?.images[0]?.url;
  if (!image) return { error: "Bu kategoride görselli ürün yok; bilgisayardan yükleyin." };
  const res = await updateCategoryAction(id, { image });
  return res.error ? res : { image };
}

/** Anasayfadaki kategori sırasını değiştirir (komşusuyla yer değiştirir). */
export async function moveCategoryOrderAction(id: string, direction: "up" | "down"): Promise<{ error?: string }> {
  await requireAdmin();
  const all = await prisma.category.findMany({ where: { parentId: null }, orderBy: [{ order: "asc" }, { name: "asc" }], select: { id: true } });
  const ids = all.map((c) => c.id);
  const i = ids.indexOf(id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return {};
  [ids[i], ids[j]] = [ids[j], ids[i]];
  await prisma.$transaction(ids.map((cid, k) => prisma.category.update({ where: { id: cid }, data: { order: k + 1 } })));
  revalidatePath("/");
  revalidatePath("/admin/kategoriler");
  return {};
}
