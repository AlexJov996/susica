"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { discardDraftAction, submitDraftAction, type Result } from "@/app/admin/actions";

/** The three steps every editor shares (save, preview, send for approval) and discarding, around its own `save`. */
export function useDraftFlow({ save: saveEdit, initialId }: { save: () => Promise<Result>; initialId?: string }) {
  const router = useRouter();
  const [dirty, setDirty] = useState(false);
  const [draftId, setDraftId] = useState(initialId);
  const draftIdRef = useRef(initialId);
  const [result, setResult] = useState<Result | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function save(): Promise<Result> {
    const r = await saveEdit();
    if (r.ok) {
      setDirty(false);
      if (r.id) (setDraftId(r.id), (draftIdRef.current = r.id));
    }
    setResult(r);
    return r;
  }

  const onSave = () => start(async () => void (await save(), router.refresh()));
  const onPreview = () => {
    // open the tab now (a popup after an await is blocked), point it at the draft once it is saved
    const tab = window.open("about:blank", "_blank");
    start(async () => {
      const r = await save();
      if (r.ok && (r.id ?? draftId)) tab?.location.assign(`/api/admin/pregled?d=${r.id ?? draftId}`);
      else tab?.close();
    });
  };
  const onSubmit = () =>
    start(async () => {
      const r = await save();
      const id = r.id ?? draftId;
      if (!r.ok || !id) return;
      const s = await submitDraftAction(id);
      setResult(s);
      if (s.ok) router.push("/admin/moje?poslato=1");
    });
  const onDiscard = (back = "/admin/strane") => {
    if (!draftId || !confirm("Одбацити нацрт? Ваше измене ове стране биће обрисане, а страна остаје каква је на сајту.")) return;
    start(async () => {
      const r = await discardDraftAction(draftId);
      setResult(r);
      if (r.ok) (setDirty(false), router.push(back));
    });
  };

  return { draftId, draftIdRef, result, pending, dirty, setDirty, save, onSave, onPreview, onSubmit, onDiscard };
}
