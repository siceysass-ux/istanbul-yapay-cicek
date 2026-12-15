"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Loader2 } from "lucide-react";
import { deleteBlogPostAction } from "@/app/admin/blog/actions";

export function BlogDeleteButton({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-label="Sil"
      className="rounded-lg p-2 text-muted hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
      onClick={() => {
        if (!window.confirm(`"${title}" kalıcı olarak silinsin mi? Bu işlem geri alınamaz.`)) return;
        start(async () => {
          const r = await deleteBlogPostAction(id);
          if (r.error) window.alert(r.error);
          router.refresh();
        });
      }}
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
    </button>
  );
}
