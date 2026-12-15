"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { useCart } from "@/stores/cart";

async function syncCartWithServer() {
  const items = useCart.getState().items;
  if (items.length === 0) return;
  try {
    const res = await fetch("/api/cart/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: items.map((i) => ({ id: i.id, variantId: i.variantId })) }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as { items: Parameters<ReturnType<typeof useCart.getState>["syncItems"]>[0] };
    if (useCart.getState().syncItems(data.items)) {
      toast.info("Sepetinizdeki ürün fiyatları ve stok bilgileri güncellendi.");
    }
  } catch {}
}

/**
 * Cart store'u mount'tan sonra manuel rehydrate eder.
 * skipHydration: true ile hydration mismatch önlenir,
 * bu component ise localStorage'dan sepeti güvenli şekilde yükler,
 * ardından fiyat/ad/stok bilgisini sunucu ile eşitler.
 */
export function CartHydration() {
  useEffect(() => {
    Promise.resolve(useCart.persist.rehydrate()).then(syncCartWithServer);
    const onVisible = () => document.visibilityState === "visible" && syncCartWithServer();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  return null;
}
