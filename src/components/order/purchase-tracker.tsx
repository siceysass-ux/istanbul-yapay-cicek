"use client";

import { useEffect, useRef } from "react";
import { useCart } from "@/stores/cart";
import { trackPurchase } from "@/lib/analytics";

interface PurchaseTrackerProps {
  orderNumber: string;
  total: number;
  shipping: number;
  email?: string | null;
  phone?: string | null;
  city?: string | null;
  items: { name: string; price: number; quantity: number; sku?: string }[];
}

export function PurchaseTracker({
  orderNumber,
  total,
  shipping,
  email,
  phone,
  city,
  items,
}: PurchaseTrackerProps) {
  const clear = useCart((s) => s.clear);
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current) return;
    firedRef.current = true;
    clear();
    const key = "dyc-purchase-tracked";
    try {
      const done: string[] = JSON.parse(localStorage.getItem(key) || "[]");
      if (done.includes(orderNumber)) return;
      localStorage.setItem(key, JSON.stringify([...done.slice(-19), orderNumber]));
    } catch {}
    const send = () =>
      trackPurchase({
        orderNumber,
        total,
        shipping,
        email: email ?? undefined,
        phone: phone ?? undefined,
        city: city ?? undefined,
        items,
      });
    // Ödeme dönüşü tam sayfa yüklemesinde gtag/fbq başlatıcısı bu efektten sonra çalışabilir;
    // dönüşüm kaybolmasın diye (en fazla ~6 sn) hazır olmasını bekle.
    if (typeof window.gtag === "function") {
      send();
      return;
    }
    let tries = 0;
    const timer = window.setInterval(() => {
      if (typeof window.gtag === "function" || ++tries > 30) {
        window.clearInterval(timer);
        send();
      }
    }, 200);
  }, [orderNumber, total, shipping, email, phone, city, items, clear]);

  return null;
}
