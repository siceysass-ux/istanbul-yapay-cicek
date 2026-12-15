"use client";

import { useState } from "react";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductDetail } from "@/components/product/product-detail";
import type { ProductWithRelations } from "@/lib/types";

export function ProductHero({ product }: { product: ProductWithRelations }) {
  const [variantImage, setVariantImage] = useState<string | null>(null);

  return (
    <>
      <ProductGallery
        images={product.images}
        productName={product.name}
        model3dUrl={product.model3dUrl}
        overrideUrl={variantImage}
        onManualSelect={() => setVariantImage(null)}
      />
      <ProductDetail product={product} onVariantImageChange={setVariantImage} />
    </>
  );
}
