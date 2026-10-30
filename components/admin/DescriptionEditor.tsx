"use client";

import type { Block } from "@/lib/admin/tree";
import { moveItem, removeItem } from "@/lib/admin/records";

/** The house description: paragraphs and the book's subheadings (the sub-houses), as plain text. */
export function DescriptionEditor({ value, onChange }: { value: Block[]; onChange: (b: Block[]) => void }) {
  const set = (i: number, text: string) => onChange(value.map((b, j) => (j === i ? { ...b, text } : b)));
  return (
    <div className="de">
      {value.map((b, i) => (
        <div key={i} className={`de-block ${b.kind === "h" ? "de-h" : ""}`}>
          {b.kind === "h" ? (
            <input className="adm-field" value={b.text} onChange={(e) => set(i, e.target.value)} aria-label="Наслов дела" placeholder="Наслов дела, на пример: Породице Петковић" />
          ) : (
            <textarea className="adm-field" rows={Math.min(12, Math.max(3, Math.ceil(b.text.length / 80)))} value={b.text} onChange={(e) => set(i, e.target.value)} aria-label={`Пасус ${i + 1}`} />
          )}
          <span className="de-tools">
            <button type="button" onClick={() => onChange(moveItem(value, i, -1))} disabled={i === 0} aria-label="Помери горе">↑</button>
            <button type="button" onClick={() => onChange(moveItem(value, i, 1))} disabled={i === value.length - 1} aria-label="Помери доле">↓</button>
            <button type="button" onClick={() => (b.text.trim() === "" || confirm("Уклонити овај пасус?")) && onChange(removeItem(value, i))} aria-label="Уклони">×</button>
          </span>
        </div>
      ))}
      <div className="adm-actions" style={{ marginTop: 8, paddingTop: 8, borderTop: 0 }}>
        <button type="button" className="adm-btn small" onClick={() => onChange([...value, { kind: "p", text: "" }])}>+ Пасус</button>
        <button type="button" className="adm-btn small" onClick={() => onChange([...value, { kind: "h", text: "" }])}>+ Наслов дела</button>
        <span className="hint">Празан ред између пасуса није потребан: сваки пасус има своје поље.</span>
      </div>
    </div>
  );
}
