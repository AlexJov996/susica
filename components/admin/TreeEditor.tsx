"use client";

import { useRef, useState } from "react";
import type { TreePerson } from "@/lib/admin/tree";
import { addChild, addRoot, indent, moveDown, moveUp, outdent, remove, subtreeEnd } from "@/lib/admin/treeOps";

type Props = { value: TreePerson[]; onChange: (people: TreePerson[]) => void };

const blank = (key: string): TreePerson => ({ key, depth: 0, name: "", nickname: "", birth: null, death: null, spouse: "", spouseBirth: null, spouseDeath: null, fallen: false, note: "" });

const yearsText = (b: number | null, d: number | null) => (b === null && d === null ? "" : `${b ?? "?"}–${d ?? ""}`);

/** A year field: digits only; empty is no year. */
function Year({ label, value, onChange }: { label: string; value: number | null; onChange: (y: number | null) => void }) {
  return (
    <label className="tr-f">
      <span>{label}</span>
      <input className="adm-field" inputMode="numeric" aria-label={label} value={value ?? ""} onChange={(e) => /^\d{0,4}$/.test(e.target.value) && onChange(e.target.value ? Number(e.target.value) : null)} />
    </label>
  );
}

function Text({ label, value, onChange, wide }: { label: string; value: string; onChange: (s: string) => void; wide?: boolean }) {
  return (
    <label className={`tr-f${wide ? " wide" : ""}`}>
      <span>{label}</span>
      <input className="adm-field" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

/** One house's people as an indented list: each row opens its form; buttons add a child and move people. */
export function TreeEditor({ value, onChange }: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const counter = useRef(0);
  const newKey = () => `n${Date.now().toString(36)}${counter.current++}`;
  const needle = q.trim().toLocaleLowerCase("sr");
  const set = (i: number, patch: Partial<TreePerson>) => onChange(value.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const add = (i: number | null) => {
    const p = blank(newKey());
    onChange(i === null ? addRoot(value, p) : addChild(value, i, p));
    setOpen(p.key);
  };
  const drop = (i: number) => {
    const under = subtreeEnd(value, i) - i - 1;
    const name = value[i].name || "ову особу";
    if (!confirm(under ? `Уклонити ${name} и ${under} ${under === 1 ? "особу" : "особа"} испод?` : `Уклонити ${name}?`)) return;
    onChange(remove(value, i));
  };

  return (
    <div className="tr">
      <label className="sr-only" htmlFor="tr-trazi">Тражи особу</label>
      <input id="tr-trazi" className="adm-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Тражи особу по имену…" />
      <ol className="tr-list">
        {value.map((p, i) => {
          const hit = needle && `${p.name} ${p.nickname} ${p.spouse}`.toLocaleLowerCase("sr").includes(needle);
          const years = yearsText(p.birth, p.death);
          return (
            <li key={p.key} className={`tr-row${hit ? " tr-hit" : ""}${open === p.key ? " tr-open" : ""}`} style={{ "--d": Math.min(p.depth, 12) } as React.CSSProperties}>
              <div className="tr-line">
                <button type="button" className="tr-name" onClick={() => setOpen(open === p.key ? null : p.key)} aria-expanded={open === p.key}>
                  {p.name || "(без имена)"}
                </button>
                <span className="tr-sum">
                  {p.nickname && ` „${p.nickname}“`}
                  {years && ` ${years}`}
                  {p.spouse && ` · супружник ${p.spouse}${yearsText(p.spouseBirth, p.spouseDeath) ? ` ${yearsText(p.spouseBirth, p.spouseDeath)}` : ""}`}
                  {p.fallen && " · погинуо/ла у рату"}
                </span>
                <span className="tr-tools">
                  <button type="button" onClick={() => onChange(moveUp(value, i))} aria-label="Помери горе" title="Помери горе (међу браћом и сестрама)">↑</button>
                  <button type="button" onClick={() => onChange(moveDown(value, i))} aria-label="Помери доле" title="Помери доле (међу браћом и сестрама)">↓</button>
                  <button type="button" onClick={() => onChange(outdent(value, i))} disabled={p.depth === 0} aria-label="Помери улево" title="Нека буде брат/сестра свог родитеља">←</button>
                  <button type="button" onClick={() => onChange(indent(value, i))} aria-label="Помери удесно" title="Нека буде дете брата/сестре изнад">→</button>
                  <button type="button" className="adm-btn small" onClick={() => add(i)} aria-label="Додај дете">+ дете</button>
                  <button type="button" className="adm-btn small danger" onClick={() => drop(i)} aria-label="Уклони">Уклони</button>
                </span>
              </div>
              {p.note && open !== p.key && <p className="tr-note">{p.note}</p>}
              {open === p.key && (
                <div className="tr-form">
                  <Text label="Име" value={p.name} onChange={(name) => set(i, { name })} />
                  <Text label="Надимак" value={p.nickname} onChange={(nickname) => set(i, { nickname })} />
                  <Year label="Рођен(а)" value={p.birth} onChange={(birth) => set(i, { birth })} />
                  <Year label="Умро/ла" value={p.death} onChange={(death) => set(i, { death })} />
                  <Text label="Супружник" value={p.spouse} onChange={(spouse) => set(i, { spouse })} />
                  <Year label="Супружник рођен(а)" value={p.spouseBirth} onChange={(spouseBirth) => set(i, { spouseBirth })} />
                  <Year label="Супружник умро/ла" value={p.spouseDeath} onChange={(spouseDeath) => set(i, { spouseDeath })} />
                  <label className="tr-f tr-check">
                    <input type="checkbox" className="df-check" aria-label="Погинуо/ла у рату" checked={p.fallen} onChange={(e) => set(i, { fallen: e.target.checked })} />
                    <span>Погинуо/ла у рату</span>
                  </label>
                  <Text label="Белешка" value={p.note} onChange={(note) => set(i, { note })} wide />
                  <button type="button" className="adm-btn small" onClick={() => setOpen(null)}>Готово</button>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <button type="button" className="adm-btn small" onClick={() => add(null)}>+ Особа без родитеља (нови корен)</button>
    </div>
  );
}
