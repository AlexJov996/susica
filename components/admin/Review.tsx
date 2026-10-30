"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { approveAction, returnAction } from "@/app/admin/actions";

/** The owner's two answers to a request: approve and publish, or return with a comment. */
export function Review({ id, blocked }: { id: string; blocked: boolean }) {
  const router = useRouter();
  const [comment, setComment] = useState("");
  const [returning, setReturning] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string; errors?: string[] } | null>(null);
  const [pending, start] = useTransition();
  const approve = () =>
    confirm("Објавити ову измену на сајту?") &&
    start(async () => {
      const r = await approveAction(id);
      setResult(r);
      if (r.ok) router.push("/admin/zahtevi?odobreno=1");
    });
  const send = () =>
    start(async () => {
      const r = await returnAction(id, comment);
      setResult(r);
      if (r.ok) router.push("/admin/zahtevi?vraceno=1");
    });
  return (
    <div>
      {result && (
        <div className={`adm-note ${result.ok ? "ok" : "err"}`} role="status">
          {result.message}
          {result.errors && <ul>{result.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
        </div>
      )}
      {returning && (
        <>
          <label htmlFor="komentar">Шта аутор треба да промени</label>
          <textarea id="komentar" className="adm-field" rows={4} value={comment} onChange={(e) => setComment(e.target.value)} autoFocus />
        </>
      )}
      <div className="adm-actions">
        {!returning && <button type="button" className="adm-btn main" disabled={pending || blocked} onClick={approve}>Одобри и објави</button>}
        {!returning && <button type="button" className="adm-btn" disabled={pending} onClick={() => setReturning(true)}>Врати са коментаром</button>}
        {returning && <button type="button" className="adm-btn main" disabled={pending || !comment.trim()} onClick={send}>Врати аутору</button>}
        {returning && <button type="button" className="adm-btn" disabled={pending} onClick={() => setReturning(false)}>Одустани</button>}
        <span className="hint">{pending ? "Ради се…" : blocked ? "Измена не може да се објави док се грешке не исправе." : ""}</span>
      </div>
    </div>
  );
}
