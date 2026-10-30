"use client";

import { useEffect, useRef, useState } from "react";
import { uploadImageAction } from "@/app/admin/actions";
import type { PhotoChoice } from "@/app/api/admin/slike/route";
import { MAX_UPLOAD, shrinkImage } from "./shrink";

type Props = {
  path: string;
  title: string;
  /** Saves the page's draft if it has none yet; false when that failed (the form shows why). */
  ensureDraft: () => Promise<boolean>;
  onPick: (p: { file: string; caption: string; src: string }) => void;
  onClose: () => void;
};

/** Choose a picture: one of the register, or a new one uploaded into the draft. */
export function PhotoPicker({ path, title, ensureDraft, onPick, onClose }: Props) {
  const [tab, setTab] = useState<"registar" | "nova">("registar");
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<PhotoChoice[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [source, setSource] = useState("Јевтић 2020");
  const [author, setAuthor] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => dialog.current?.showModal(), []);
  useEffect(() => {
    if (tab !== "registar") return;
    const t = setTimeout(async () => {
      const res = await fetch(`/api/admin/slike?q=${encodeURIComponent(q)}&path=${encodeURIComponent(path)}`);
      if (res.ok) setHits(await res.json());
    }, 200);
    return () => clearTimeout(t);
  }, [q, tab, path]);

  async function upload() {
    if (!file) return setError("Изаберите слику.");
    if (!caption.trim() || !source.trim()) return setError("Упишите натпис и извор.");
    setBusy(true);
    setError("");
    try {
      if (!(await ensureDraft())) return setError("Нацрт није сачуван; погледајте поруку испод форме.");
      const form = new FormData();
      const small = await shrinkImage(file);
      // the server would refuse a body this large before it could answer in Serbian
      if (small.size > MAX_UPLOAD) return setError("Слика је превелика и не може да се смањи у овом прегледачу. Сачувајте је као JPEG (на iPhone-у: Подешавања → Камера → Формати → „Најкомпатибилније“) па покушајте поново.");
      form.set("slika", new File([small], file.name, { type: small.type || file.type }));
      form.set("caption", caption);
      form.set("source", source);
      form.set("author", author);
      const r = await uploadImageAction(path, form);
      if (!r.ok || !r.file || !r.id) return setError(r.message);
      onPick({ file: r.file, caption, src: r.src ?? `/api/admin/slika/${r.id}` });
    } catch {
      setError("Слање слике није успело. Проверите везу са интернетом и покушајте поново; ако се понови, сачувајте слику као JPEG.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} className="pp" onClose={onClose} aria-label={title}>
      <div className="pp-head">
        <h2>{title}</h2>
        <button type="button" className="adm-btn small" onClick={() => dialog.current?.close()}>Затвори</button>
      </div>
      <div className="pp-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "registar"} onClick={() => setTab("registar")}>Из регистра</button>
        <button type="button" role="tab" aria-selected={tab === "nova"} onClick={() => setTab("nova")}>Нова слика</button>
      </div>
      {tab === "registar" ? (
        <>
          <input className="adm-field" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Тражи по натпису… нпр. црква, Велетин" autoFocus />
          <ul className="pp-grid">
            {hits.map((h) => (
              <li key={h.file}>
                <button type="button" onClick={() => onPick(h)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={h.src} alt="" loading="lazy" />
                  <span>{h.own ? "Ваша нова слика · " : ""}{h.caption || h.file}</span>
                </button>
              </li>
            ))}
          </ul>
          {!hits.length && <p className="adm-sub">Ниједна слика не одговара претрази.</p>}
        </>
      ) : (
        <div>
          <label htmlFor="pp-file">Слика са рачунара или телефона</label>
          <input id="pp-file" className="adm-field" type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <label htmlFor="pp-cap">Натпис <small>— шта се види на слици</small></label>
          <input id="pp-cap" className="adm-field" value={caption} onChange={(e) => setCaption(e.target.value)} />
          <label htmlFor="pp-src">Извор</label>
          <input id="pp-src" className="adm-field" value={source} onChange={(e) => setSource(e.target.value)} />
          <label htmlFor="pp-aut">Аутор фотографије <small>— ако се зна</small></label>
          <input id="pp-aut" className="adm-field" value={author} onChange={(e) => setAuthor(e.target.value)} />
          <div className="adm-actions">
            <button type="button" className="adm-btn main" disabled={busy} onClick={upload}>{busy ? "Шаље се…" : "Додај слику"}</button>
            <span className="hint">Слика се смањује и чисти од података о месту снимања. Видећете је само ви и уредник док се не одобри.</span>
          </div>
        </div>
      )}
      {error && <p className="adm-note err" role="alert">{error}</p>}
    </dialog>
  );
}
