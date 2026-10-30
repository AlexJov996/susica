"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { discardDraftAction } from "@/app/admin/actions";

/** The owner's way to free a page from someone's draft. */
export function DiscardButton({ id, label = "Одбаци нацрт" }: { id: string; label?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="adm-btn danger"
      disabled={pending}
      onClick={() => confirm("Одбацити овај нацрт? Измене ће бити обрисане, а страна остаје каква је на сајту.") && start(async () => {
        const r = await discardDraftAction(id);
        if (r.ok) router.refresh();
        else alert(r.message);
      })}
    >
      {label}
    </button>
  );
}
