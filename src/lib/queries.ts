import { prisma } from "@/lib/prisma";
import type { ProductWithRelations, ProductListItem } from "@/lib/types";

export const productListSelect = {
  id: true,
  slug: true,
  name: true,
  shortDesc: true,
  basePrice: true,
  discountPrice: true,
  stock: true,
  rating: true,
  reviewCount: true,
  isNew: true,
  isFeatured: true,
  arEnabled: true,
  categoryId: true,
  sku: true,
  createdAt: true,
  brand: { select: { name: true } },
  images: { orderBy: { order: "asc" as const }, take: 1, select: { id: true, url: true, alt: true } },
};

export async function getCategories() {
  return prisma.category.findMany({
    where: { parentId: null },
    orderBy: { order: "asc" },
  });
}

export async function getCategoryBySlug(slug: string) {
  return prisma.category.findUnique({
    where: { slug },
    include: { children: true, parent: true },
  });
}

export async function getProductsByCategory(categoryIds: string[], _page = 1, _pageSize = 200) {
  const where = { categoryId: { in: categoryIds }, isActive: true };
  const products = (await prisma.product.findMany({
    where,
    select: productListSelect,
    orderBy: [{ sortOrder: "asc" as const }, { createdAt: "desc" as const }],
  })) as ProductListItem[];

  return { products, total: products.length };
}

export async function getFeaturedProducts(limit = 8) {
  return prisma.product.findMany({
    where: { isFeatured: true, isActive: true },
    select: productListSelect,
    take: limit,
    orderBy: [{ sortOrder: "asc" as const }, { createdAt: "desc" as const }],
  }) as Promise<ProductListItem[]>;
}

export async function getNewProducts(limit = 8) {
  return prisma.product.findMany({
    where: { isNew: true, isActive: true },
    select: productListSelect,
    take: limit,
    orderBy: [{ sortOrder: "asc" as const }, { createdAt: "desc" as const }],
  }) as Promise<ProductListItem[]>;
}

export async function getProductBySlug(slug: string) {
  return prisma.product.findUnique({
    where: { slug },
    include: {
      category: { include: { parent: true } },
      brand: true,
      images: { orderBy: { order: "asc" } },
      variants: true,
      reviews: {
        where: { status: "APPROVED" },
        orderBy: { createdAt: "desc" },
        take: 100,
      },
    },
  }) as Promise<ProductWithRelations | null>;
}

export async function getRelatedProducts(categoryId: string, excludeId: string, limit = 4) {
  // Aynı kategorideki ürünler arasında, bu ürünün sırasından sonra gelenler gösterilir
  // (halka şeklinde). Böylece her ürün sayfası farklı ürünlere link verir ve kategorideki
  // tüm ürünler en az bir ürün sayfasından iç link alır.
  const all = (await prisma.product.findMany({
    where: { categoryId, isActive: true },
    select: productListSelect,
    orderBy: [{ sortOrder: "asc" as const }, { createdAt: "desc" as const }],
  })) as ProductListItem[];
  const idx = all.findIndex((p) => p.id === excludeId);
  const others = all.filter((p) => p.id !== excludeId);
  if (idx < 0 || others.length <= limit) return others.slice(0, limit);
  const start = idx % others.length;
  return Array.from({ length: limit }, (_, i) => others[(start + i) % others.length]);
}

export async function getProjects() {
  return prisma.project.findMany({ orderBy: { createdAt: "desc" } });
}

export async function getProjectBySlug(slug: string) {
  return prisma.project.findUnique({ where: { slug } });
}

export async function getAllProducts() {
  return prisma.product.findMany({
    where: { isActive: true },
    select: productListSelect,
    orderBy: [{ sortOrder: "asc" as const }, { createdAt: "desc" as const }],
  }) as Promise<ProductListItem[]>;
}

export async function searchProducts(query: string) {
  return prisma.product.findMany({
    where: {
      isActive: true,
      OR: [
        { name: { contains: query } },
        { shortDesc: { contains: query } },
        { description: { contains: query } },
      ],
    },
    select: productListSelect,
    take: 20,
  }) as Promise<ProductListItem[]>;
}
