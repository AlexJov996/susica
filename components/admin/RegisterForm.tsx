"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { discardDraftAction, saveRegisterAction, submitDraftAction, type Result } from "@/app/admin/actions";
import type { Row } from "@/lib/admin/register";

type Props = { rows: Row[]; draftId?: string };
type Edit = Partial<Omit<Row, "file">>;

/** Every picture of the register with its caption, source, author and „hidden“; saved as a draft like a page. */
export function RegisterForm({ rows, draftId: initialId }: Props) {
  const router = useRouter();
  const [edits, setEdits] = useState(new Map<string, Edit>());
  const [q, setQ] = useState("");
  const [draftId, setDraftId] = useState(initialId);
  const [result, setResult] = useState<Result | null>(null);
  const [pending, start] = useTransition();
  const dirty = edits.size > 0;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const needle = q.trim().toLocaleLowerCase("sr");
  const shown = useMemo(() => (needle ? rows.filter((r) => `${r.file} ${r.caption} ${r.source} ${r.author}`.toLocaleLowerCase("sr").includes(needle)) : rows), [rows, needle]);
  const value = (r: Row): Row => ({ ...r, ...edits.get(r.file) });
  const edit = (file: string, patch: Edit) => setEdits((m) => new Map(m).set(file, { ...m.get(file), ...patch }));

  async function save(): Promise<Result> {
    const r = await saveRegisterAction([...edits]);
    if (r.ok) {
      setEdits(new Map());
      if (r.id) setDraftId(r.id);
    }
    setResult(r);
    return r;
  }
  const onSave = () => start(async () => void (await save(), router.refresh()));
  const onPreview = () => {
    const tab = window.open("about:blank", "_blank");
    start(async () => {
      const r = await save();
      const id = r.id ?? draftId;
      if (r.ok && id) tab?.location.assign(`/api/admin/pregled?d=${id}`);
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
  const onDiscard = () =>
    draftId && confirm("Одбацити све ваше измене регистра?") && start(async () => {
      const r = await discardDraftAction(draftId);
      setResult(r);
      if (r.ok) (setEdits(new Map()), setDraftId(undefined), router.refresh());
    });

  return (
    <>
      <label className="sr-only" htmlFor="trazi-slike">Тражи слику</label>
      <input id="trazi-slike" className="adm-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Тражи по натпису, извору или имену фајла…" />
      <ul className="reg-list">
        {shown.map((r) => {
          const v = value(r);
          return (
            <li key={r.file} className={`reg-row${edits.has(r.file) ? " changed" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/photos/${r.file}`} alt="" loading="lazy" />
              <div className="reg-fields">
                <p className="reg-file">{r.file}</p>
                <label>Натпис<input className="adm-field" value={v.caption} onChange={(e) => edit(r.file, { caption: e.target.value })} /></label>
                <div className="reg-two">
                  <label>Извор<input className="adm-field" value={v.source} onChange={(e) => edit(r.file, { source: e.target.value })} /></label>
                  <label>Аутор<input className="adm-field" value={v.author} onChange={(e) => edit(r.file, { author: e.target.value })} /></label>
                </div>
                <label className="reg-skip"><input type="checkbox" checked={v.skip} onChange={(e) => edit(r.file, { skip: e.target.checked })} /> Не приказуј на сајту</label>
              </div>
            </li>
          );
        })}
      </ul>
      {result && <p className={`adm-note ${result.ok ? "ok" : "err"}`} role="status">{result.message}</p>}
      <div className="adm-actions reg-bar">
        <button type="button" className="adm-btn" disabled={pending} onClick={onSave}>Сачувај нацрт</button>
        <button type="button" className="adm-btn" disabled={pending} onClick={onPreview}>👁 Погледај галерију</button>
        <button type="button" className="adm-btn main" disabled={pending} onClick={onSubmit}>Пошаљи на одобрење</button>
        {draftId && <button type="button" className="adm-btn danger small" disabled={pending} onClick={onDiscard}>Одбаци нацрт</button>}
        <span className="hint">{pending ? "Чува се…" : dirty ? `Измењено слика: ${edits.size}` : "Сајт се не мења док уредник не одобри."}</span>
      </div>
    </>
  );
}
