"use client";

import Link from "next/link";
import { useState } from "react";

export type ListRow = { path: string; section: string; title: string; state: string; label: string; locked: string | null; who?: string };

const PILL: Record<string, string> = { pub: "pub", draft: "draft", wait: "wait", ret: "ret", publishing: "wait" };

/** The pages by section, filtered as the admin types. */
export function PageList({ rows }: { rows: ListRow[] }) {
  const [q, setQ] = useState("");
  const needle = q.trim().toLocaleLowerCase("sr");
  const shown = needle ? rows.filter((r) => `${r.title} ${r.section}`.toLocaleLowerCase("sr").includes(needle)) : rows;
  const sections = [...new Set(shown.map((r) => r.section))];
  return (
    <>
      <label className="sr-only" htmlFor="trazi">Тражи страну</label>
      <input id="trazi" className="adm-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Тражи страну…  на пример: црква, 1455, школа" />
      {sections.map((s) => (
        <section key={s} className="adm-group">
          <h3>{s}</h3>
          {shown.filter((r) => r.section === s).map((r) => (
            <div key={r.path} className="adm-row">
              <Link className="t" href={`/admin/strane/${r.path.replace(/^wiki\//, "")}`}>{r.title}</Link>
              {r.locked && <span className="when">{r.locked.includes("чека") ? "🔒 " : ""}{r.locked}</span>}
              {!r.locked && r.who && <span className="when">{r.who}</span>}
              <span className={`adm-pill ${PILL[r.state]}`}>{r.label}</span>
              <Link className="adm-btn small" href={`/admin/strane/${r.path.replace(/^wiki\//, "")}`}>{r.locked ? "Погледај" : "Измени"}</Link>
            </div>
          ))}
        </section>
      ))}
      {!shown.length && <p className="adm-sub">Ниједна страна не одговара претрази.</p>}
    </>
  );
}
