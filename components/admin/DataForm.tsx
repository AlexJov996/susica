"use client";

import { useState } from "react";
import { addRecord, moveItem, removeItem } from "@/lib/admin/records";
import type { ScalarSpec, Spec } from "@/lib/admin/schema";
import { TableEditor } from "./TableEditor";
import { TargetInput } from "./TargetInput";

type Values = Record<string, unknown>;
type Props = { specs: Spec[]; values: Values; onChange: (v: Values) => void; onPhoto?: (pick: (file: string) => void) => void; photoSrc?: (file: string) => string };

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));

/** One scalar field: text, number, year, yes/no, a choice, a link, a picture. */
function Scalar({ spec, value, set, onPhoto, photoSrc, id }: { spec: ScalarSpec; value: unknown; set: (v: unknown) => void; id: string } & Pick<Props, "onPhoto" | "photoSrc">) {
  switch (spec.kind) {
    case "bool":
      return <input id={id} type="checkbox" className="df-check" checked={value === true || (spec.defaultOn === true && value !== false)} onChange={(e) => set(e.target.checked)} />;
    case "longtext":
      return <textarea id={id} className="adm-field" rows={3} value={str(value)} onChange={(e) => set(e.target.value)} />;
    case "number":
    case "year":
      return <input id={id} className="adm-field df-short" inputMode={spec.kind === "number" ? "numeric" : "text"} value={str(value)} onChange={(e) => set(e.target.value)} />;
    case "select":
      return (
        <select id={id} className="adm-field df-short" value={str(value)} onChange={(e) => set(e.target.value)}>
          <option value="">—</option>
          {spec.options.map(([v, l]) => <option key={String(v)} value={String(v)}>{l}</option>)}
        </select>
      );
    case "target":
      return <TargetInput of={spec.of} value={str(value)} onChange={set} label={spec.label} />;
    case "photo":
      return (
        <span className="hero-pick">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {str(value) ? <img src={photoSrc?.(str(value)) ?? `/photos/${str(value)}`} alt="" /> : <span className="adm-sub" style={{ margin: 0 }}>Нема слике.</span>}
          {onPhoto && <button type="button" className="adm-btn small" onClick={() => onPhoto((file) => set(file))}>{str(value) ? "Промени" : "Изабери"}</button>}
          {str(value) && !spec.required && <button type="button" className="adm-btn small danger" onClick={() => set("")}>Уклони</button>}
        </span>
      );
    default:
      return <input id={id} className="adm-field" value={str(value)} onChange={(e) => set(e.target.value)} />;
  }
}

/** A list of scalars as chips with ×, and a box to add one. */
function List({ spec, value, set, ...rest }: { spec: Extract<Spec, { kind: "list" }>; value: unknown[]; set: (v: unknown[]) => void } & Pick<Props, "onPhoto" | "photoSrc">) {
  const [draft, setDraft] = useState<unknown>("");
  const add = (v: unknown) => v !== "" && v !== null && (set([...value, v]), setDraft(""));
  return (
    <div className="df-list">
      {value.map((v, i) => (
        <span key={`${str(v)}-${i}`} className="df-chip">
          {spec.item.kind === "target" ? <TargetInput of={spec.item.of} value={str(v)} onChange={(x) => set(x ? value.map((y, k) => (k === i ? x : y)) : removeItem(value, i))} label={spec.label} /> : <>{str(v)} <button type="button" onClick={() => set(removeItem(value, i))} aria-label={`Уклони ${str(v)}`}>×</button></>}
        </span>
      ))}
      <span className="df-add">
        {spec.item.kind === "target" ? (
          <TargetInput of={spec.item.of} value="" onChange={add} label={`Додај: ${spec.label}`} />
        ) : spec.item.kind === "photo" ? (
          rest.onPhoto && <button type="button" className="adm-btn small" onClick={() => rest.onPhoto!((file) => add(file))}>+ Слика</button>
        ) : (
          <>
            <input className="adm-field df-short" value={str(draft)} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add(draft))} aria-label={`Додај: ${spec.label}`} />
            <button type="button" className="adm-btn small" onClick={() => add(draft)}>Додај</button>
          </>
        )}
      </span>
    </div>
  );
}

/** A list of small records, one card each, with ↑ ↓ × and „Додај“. */
function Records({ spec, value, set, ...rest }: { spec: Extract<Spec, { kind: "records" }>; value: Record<string, unknown>[]; set: (v: Record<string, unknown>[]) => void } & Pick<Props, "onPhoto" | "photoSrc">) {
  return (
    <div className="df-records">
      {value.map((r, i) => (
        <div key={i} className="df-record">
          <div className="df-record-fields">
            {spec.fields.map((f) => (
              <label key={f.key} className="df-field">
                <span>{f.label}{f.required ? "" : " (није обавезно)"}</span>
                <Scalar spec={f} value={r[f.key]} id={`${spec.key}-${i}-${f.key}`} set={(v) => set(value.map((x, k) => (k === i ? { ...x, [f.key]: v } : x)))} {...rest} />
              </label>
            ))}
          </div>
          <div className="df-record-tools">
            <button type="button" className="adm-btn small" disabled={i === 0} onClick={() => set(moveItem(value, i, -1))} aria-label="Помери горе">↑</button>
            <button type="button" className="adm-btn small" disabled={i === value.length - 1} onClick={() => set(moveItem(value, i, 1))} aria-label="Помери доле">↓</button>
            <button type="button" className="adm-btn small danger" onClick={() => set(removeItem(value, i))} aria-label="Уклони">×</button>
          </div>
        </div>
      ))}
      <button type="button" className="adm-btn small" onClick={() => set(addRecord(value, spec) as Record<string, unknown>[])}>+ Додај</button>
    </div>
  );
}

/** Every field of a page's data, by its schema (lib/admin/schema.ts). */
export function DataForm({ specs, values, onChange, onPhoto, photoSrc }: Props) {
  const set = (key: string) => (v: unknown) => onChange({ ...values, [key]: v });
  return (
    <div className="df">
      {specs.map((s) => (
        <div key={s.key} className="df-row">
          <label className="label" htmlFor={`df-${s.key}`}>
            {s.label}
            {s.hint && <small> — {s.hint}</small>}
          </label>
          {s.kind === "list" ? (
            <List spec={s} value={(values[s.key] as unknown[]) ?? []} set={set(s.key)} onPhoto={onPhoto} photoSrc={photoSrc} />
          ) : s.kind === "records" ? (
            <Records spec={s} value={(values[s.key] as Record<string, unknown>[]) ?? []} set={set(s.key)} onPhoto={onPhoto} photoSrc={photoSrc} />
          ) : s.kind === "coords" ? (
            <span className="df-coords">
              {[0, 1].map((k) => (
                <label key={k}>
                  {k ? "одозго" : "слева"} %
                  <input className="adm-field df-short" inputMode="decimal" value={str((values[s.key] as unknown[] | null)?.[k])} onChange={(e) => set(s.key)([0, 1].map((j) => (j === k ? e.target.value : ((values[s.key] as unknown[] | null)?.[j] ?? ""))))} />
                </label>
              ))}
            </span>
          ) : s.kind === "table" ? (
            <TableEditor value={(values.table as Record<string, unknown>) ?? {}} onChange={set("table")} />
          ) : (
            <Scalar spec={s} value={values[s.key]} id={`df-${s.key}`} set={set(s.key)} onPhoto={onPhoto} photoSrc={photoSrc} />
          )}
        </div>
      ))}
    </div>
  );
}
