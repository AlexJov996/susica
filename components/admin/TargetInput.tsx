"use client";

import { useEffect, useState } from "react";
import type { LinkChoice } from "@/lib/admin/links";
import type { Target } from "@/lib/admin/schema";

const PLACEHOLDER: Record<Target, string> = { place: "Тражи место у атару…", document: "Тражи документ…", person: "Тражи особу по имену…", page: "Тражи страну…" };

/** One link value (a place, a document, a tree person or any page), chosen by searching titles. */
export function TargetInput({ of, value, onChange, label }: { of: Target; value: string; onChange: (v: string) => void; label: string }) {
  const [title, setTitle] = useState("");
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<LinkChoice[]>([]);
  useEffect(() => {
    if (!value) return setTitle("");
    fetch(`/api/admin/veze?of=${of}&resolve=${encodeURIComponent(value)}`).then(async (r) => r.ok && setTitle(((await r.json()) as { label?: string }).label ?? ""));
  }, [of, value]);
  useEffect(() => {
    const t = setTimeout(async () => {
      if (q.trim().length < 2) return setHits([]);
      const r = await fetch(`/api/admin/veze?of=${of}&q=${encodeURIComponent(q)}`);
      if (r.ok) setHits(await r.json());
    }, 200);
    return () => clearTimeout(t);
  }, [q, of]);
  if (value)
    return (
      <span className="tg-chosen">
        <span>{title || value} <small>{title ? value : "не постоји на сајту"}</small></span>
        <button type="button" className="adm-btn small" onClick={() => onChange("")} aria-label={`Уклони: ${label}`}>×</button>
      </span>
    );
  return (
    <span className="tg-pick">
      <input className="adm-field" value={q} onChange={(e) => setQ(e.target.value)} placeholder={PLACEHOLDER[of]} aria-label={label} />
      {hits.length > 0 && (
        <ul className="ed-hits">
          {hits.map((h) => (
            <li key={h.target}>
              <button type="button" onClick={() => (onChange(h.target), setQ(""), setHits([]))}>{h.label} <small>{h.kind}</small></button>
            </li>
          ))}
        </ul>
      )}
    </span>
  );
}
