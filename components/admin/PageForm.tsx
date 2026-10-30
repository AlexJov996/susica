"use client";

import type { Editor as TiptapEditor } from "@tiptap/react";
import { useRef, useState } from "react";
import { saveDraftAction } from "@/app/admin/actions";
import type { DocNode } from "@/lib/admin/doc";
import type { Fields } from "@/lib/admin/file";
import type { Spec } from "@/lib/admin/schema";
import { DataForm } from "./DataForm";
import { Editor } from "./Editor";
import { insertPhoto } from "./editor/extensions";
import { PhotoPicker } from "./PhotoPicker";
import { useDraftFlow } from "./useDraftFlow";

type Props = {
  path: string;
  fields: Fields;
  doc: DocNode;
  draftId?: string;
  captions: Record<string, string>;
  /** Private addresses of the draft's own pictures. */
  srcs: Record<string, string>;
  /** Whether this page shows a main picture (letopis, atar, crkva, zivot, ljudi). */
  heroAllowed: boolean;
  /** The page type's own data (6c): its schema and the values the form starts from. */
  specs: Spec[];
  values: Record<string, unknown>;
  /** A place of the land: the other places, for the position picker. */
  map?: { title: string; others: { slug: string; title: string; coords: [number, number] }[] };
};

/** Title, short description, text and sources of one page, with the three steps of the draft flow. */
export function PageForm({ path, fields: initial, doc: initialDoc, draftId: initialId, captions: initialCaptions, srcs: initialSrcs, heroAllowed, specs, values: initialValues, map }: Props) {
  const [values, setValues] = useState(initialValues);
  const [photoFor, setPhotoFor] = useState<((file: string) => void) | null>(null);
  const [fields, setFields] = useState(initial);
  const [doc, setDoc] = useState(initialDoc);
  const keepNext = useRef(false);
  const flow = useDraftFlow({
    initialId,
    save: () => {
      const keep = keepNext.current;
      keepNext.current = false;
      return saveDraftAction(path, { fields, doc: JSON.stringify(doc), ...(specs.length ? { values: JSON.stringify(values) } : {}) }, { keep });
    },
  });
  const { draftId, draftIdRef, result, pending, dirty, setDirty, onSave, onPreview, onSubmit } = flow;
  const editorRef = useRef<TiptapEditor | null>(null);
  // the editor's photo nodes read these objects; an upload adds to them before the node is inserted
  const captions = useRef({ ...initialCaptions }).current;
  const srcs = useRef({ ...initialSrcs }).current;
  const [picking, setPicking] = useState<"text" | "hero" | "data" | null>(null);
  const heroSrc = (file: string) => srcs[file] ?? `/photos/${file}`;

  const set = (patch: Partial<Fields>) => (setFields((f) => ({ ...f, ...patch })), setDirty(true));

  // a picture is uploaded into the draft, so the draft must exist (and hold the latest text) first
  const ensureDraft = async () => ((keepNext.current = true), (await flow.save()).ok && !!draftIdRef.current);
  const onDiscard = () => flow.onDiscard();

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
        {specs.length > 0 && (
          <section className="df-section" aria-labelledby="podaci">
            <h2 id="podaci">Подаци</h2>
            <DataForm
              specs={specs}
              map={map}
              values={values}
              onChange={(v) => (setValues(v), setDirty(true))}
              photoSrc={(f) => srcs[f] ?? `/photos/${f}`}
              onPhoto={(pick) => (setPhotoFor(() => pick), setPicking("data"))}
            />
          </section>
        )}
        {heroAllowed && (
          <>
            <span className="label" id="hero">Главна слика <small>— на врху стране и када се страна дели</small></span>
            <div className="hero-pick" aria-labelledby="hero">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {fields.hero ? <img src={heroSrc(fields.hero)} alt={captions[fields.hero] ?? ""} /> : <span className="adm-sub" style={{ margin: 0 }}>Страна нема главну слику.</span>}
              <button type="button" className="adm-btn small" onClick={() => setPicking("hero")}>{fields.hero ? "Промени" : "Изабери"}</button>
              {fields.hero && <button type="button" className="adm-btn small danger" onClick={() => set({ hero: null })}>Уклони</button>}
            </div>
          </>
        )}
        <span className="label" id="tekst">Текст</span>
        <div aria-labelledby="tekst">
          <Editor value={doc} captions={captions} srcs={srcs} onPhoto={() => setPicking("text")} onReady={(e) => (editorRef.current = e)} onChange={(d) => (setDoc(d), setDirty(true))} />
        </div>
        {picking && (
          <PhotoPicker
            path={path}
            title={picking === "hero" ? "Главна слика стране" : picking === "data" ? "Слика" : "Слика у тексту"}
            ensureDraft={ensureDraft}
            onClose={() => setPicking(null)}
            onPick={(p) => {
              captions[p.file] = p.caption;
              if (p.src.startsWith("/api/")) srcs[p.file] = p.src;
              if (picking === "hero") set({ hero: p.file });
              else if (picking === "data") photoFor?.(p.file);
              else if (editorRef.current) insertPhoto(editorRef.current, p.file);
              setPicking(null);
            }}
          />
        )}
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
