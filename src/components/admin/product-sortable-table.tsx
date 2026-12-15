"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { reorderProductsAction } from "@/app/admin/urunler/actions";
import {
  ProductInlineRow,
  type CategoryOption,
  type ProductRowData,
} from "@/components/admin/product-inline-row";

const SAVE_DELAY_MS = 600;

export function ProductSortableTable({
  products,
  categories,
}: {
  products: ProductRowData[];
  categories: CategoryOption[];
}) {
  const [items, setItems] = useState(products);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Son başarıyla kaydedilen sıra (hata olursa buna geri dönülür)
  const savedRef = useRef(products);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sunucudan yeni liste gelirse (filtre, yeni ürün vb.) senkronla
  useEffect(() => {
    setItems(products);
    savedRef.current = products;
  }, [products]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const scheduleSave = (next: ProductRowData[]) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      setSaving(true);
      const res = await reorderProductsAction(next.map((p) => p.id));
      setSaving(false);
      if (res.error) {
        toast.error(res.error);
        setItems(savedRef.current);
      } else {
        savedRef.current = next;
        toast.success("Sıralama kaydedildi", { duration: 1500 });
      }
    }, SAVE_DELAY_MS);
  };

  const applyOrder = (next: ProductRowData[]) => {
    setItems(next);
    scheduleSave(next);
  };

  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    applyOrder(next);
  };

  const handleDrop = (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    const from = items.findIndex((p) => p.id === dragId);
    const to = items.findIndex((p) => p.id === targetId);
    if (from < 0 || to < 0) return;
    move(from, to);
  };

  const resetDrag = () => {
    setDragId(null);
    setOverId(null);
  };

  if (items.length === 0) {
    return (
      <tbody>
        <tr>
          <td colSpan={7} className="p-8 text-center text-muted">
            Ürün bulunamadı.
          </td>
        </tr>
      </tbody>
    );
  }

  return (
    <tbody>
      {items.map((p, index) => (
        <ProductInlineRow
          key={p.id}
          product={p}
          categories={categories}
          sort={{
            index,
            total: items.length,
            saving,
            isDragging: dragId === p.id,
            isDragOver: overId === p.id && dragId !== null && dragId !== p.id,
            onMoveUp: () => move(index, index - 1),
            onMoveDown: () => move(index, index + 1),
            onMoveTop: () => move(index, 0),
            onDragStart: () => setDragId(p.id),
            onDragEnter: () => setOverId(p.id),
            onDrop: () => {
              handleDrop(p.id);
              resetDrag();
            },
            onDragEnd: resetDrag,
          }}
        />
      ))}
    </tbody>
  );
}
