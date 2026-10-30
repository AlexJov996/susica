"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { discardDraftAction, saveDraftAction, submitDraftAction, type Result } from "@/app/admin/actions";
import type { DocNode } from "@/lib/admin/doc";
import type { Fields } from "@/lib/admin/file";
import { Editor } from "./Editor";

type Props = { path: string; fields: Fields; doc: DocNode; draftId?: string; captions: Record<string, string> };

/** Title, short description, text and sources of one page, with the three steps of the draft flow. */
export function PageForm({ path, fields: initial, doc: initialDoc, draftId: initialId, captions }: Props) {
  const router = useRouter();
  const [fields, setFields] = useState(initial);
  const [doc, setDoc] = useState(initialDoc);
  const [dirty, setDirty] = useState(false);
  const [draftId, setDraftId] = useState(initialId);
  const [result, setResult] = useState<Result | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (patch: Partial<Fields>) => (setFields((f) => ({ ...f, ...patch })), setDirty(true));

  async function save(): Promise<Result> {
    const r = await saveDraftAction(path, { fields, doc: JSON.stringify(doc) });
    if (r.ok) {
      setDirty(false);
      if (r.id) setDraftId(r.id);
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
  const onDiscard = () => {
    if (!draftId || !confirm("Одбацити нацрт? Ваше измене ове стране биће обрисане, а страна остаје каква је на сајту.")) return;
    start(async () => {
      const r = await discardDraftAction(draftId);
      setResult(r);
      if (r.ok) (setDirty(false), router.push("/admin/strane"));
    });
  };

  return (
    <div className="adm-grid">
      <div>
        {fields.title !== undefined && (
          <>
            <label htmlFor="title">Наслов</label>
            <input id="title" className="adm-field" value={fields.title} onChange={(e) => set({ title: e.target.value })} />
          </>
        )}
        {fields.summary !== undefined && (
          <>
            <label htmlFor="summary">Кратак опис <small>— види се у списку страна и када неко подели страну</small></label>
            <textarea id="summary" className="adm-field" rows={3} value={fields.summary} onChange={(e) => set({ summary: e.target.value })} />
          </>
        )}
        <span className="label" id="tekst">Текст</span>
        <div aria-labelledby="tekst">
          <Editor value={doc} captions={captions} onChange={(d) => (setDoc(d), setDirty(true))} />
        </div>
        {fields.sources !== undefined && (
          <>
            <label htmlFor="sources">Извори <small>— сваки у свом реду</small></label>
            <textarea
              id="sources"
              className="adm-field"
              rows={Math.max(3, fields.sources.length + 1)}
              value={fields.sources.join("\n")}
              onChange={(e) => set({ sources: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) })}
            />
          </>
        )}
        {result && <p className={`adm-note ${result.ok ? "ok" : "err"}`} role="status" style={{ marginTop: 20 }}>{result.message}</p>}
        <div className="adm-actions">
          <button type="button" className="adm-btn" disabled={pending} onClick={onSave}>Сачувај нацрт</button>
          <button type="button" className="adm-btn" disabled={pending} onClick={onPreview}>👁 Погледај како ће изгледати</button>
          <button type="button" className="adm-btn main" disabled={pending} onClick={onSubmit}>Пошаљи на одобрење</button>
          {draftId && <button type="button" className="adm-btn danger small" disabled={pending} onClick={onDiscard}>Одбаци нацрт</button>}
          <span className="hint">{pending ? "Чува се…" : dirty ? "Има несачуваних измена." : "Сајт се не мења док уредник не одобри."}</span>
        </div>
      </div>
      <aside className="adm-side">
        <h4>Како ово ради</h4>
        <p><b>Сачувај нацрт</b> — ваша измена се чува, али је на сајту и даље стари текст.</p>
        <p><b>Погледај</b> — отвара праву страну сајта са вашом изменом, само за вас.</p>
        <p><b>Пошаљи на одобрење</b> — уредник добија мејл. Ви добијате мејл када одобри или врати.</p>
        <p><span className="wl-sample">Плаве речи</span> воде на друге стране. Имена, године и места сајт повезује сам, па везу додајете само кад треба.</p>
      </aside>
    </div>
  );
}
