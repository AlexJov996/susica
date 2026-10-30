"use client";

import { useState } from "react";
import { cellText, fromGridLenient, nextColumnKey, parseCell, removeColumn, toGrid, type Cell, type Column, type Table } from "@/lib/admin/cells";
import { moveItem, removeItem } from "@/lib/admin/records";

type Props = { value: Record<string, unknown>; onChange: (v: Record<string, unknown>) => void };

/** A number table: columns, rows as a grid, the book's sum, notes, chart and highlighted years. */
export function TableEditor({ value, onChange }: Props) {
  const t = value as unknown as Table;
  const [grid, setGrid] = useState(() => toGrid(t));
  const [bad, setBad] = useState<Record<string, string>>({});
  const columns = t.columns ?? [];
  const emit = (next: Table) => onChange(next as unknown as Record<string, unknown>);

  // every edit sends the whole grid; a wrong cell keeps its old value and is marked, the rest goes through
  const apply = (g: string[][], base: Table) => {
    const { table, errors } = fromGridLenient(g, base);
    setGrid(g);
    setBad(errors);
    emit(table);
  };
  const setCell = (i: number, k: number, text: string) => apply(grid.map((r, ri) => (ri === i ? r.map((c, ci) => (ci === k ? text : c)) : r)), t);
  const setRows = (g: string[][], rows: Table["rows"]) => apply(g, { ...t, rows });
  const addRow = () => setRows([...grid, columns.map(() => "")], [...t.rows, {}]);
  const moveRow = (i: number, d: -1 | 1) => setRows(moveItem(grid, i, d), moveItem(t.rows, i, d));
  const dropRow = (i: number) => setRows(removeItem(grid, i), removeItem(t.rows, i));
  const setColumn = (k: number, patch: Partial<Column>) => emit({ ...t, columns: columns.map((c, ci) => (ci === k ? { ...c, ...patch } : c)) });
  const addColumn = () => {
    const key = nextColumnKey(columns);
    setGrid(grid.map((r) => [...r, ""]));
    emit({ ...t, columns: [...columns, { key, label: "Нова колона" }] });
  };
  const dropColumn = (k: number) => {
    if (!confirm(`Уклонити колону „${columns[k].label}“ и све њене вредности?`)) return;
    setGrid(grid.map((r) => removeItem(r, k)));
    emit(removeColumn(t, columns[k].key));
  };
  const moveColumn = (k: number, d: -1 | 1) => (setGrid(grid.map((r) => moveItem(r, k, d))), emit({ ...t, columns: moveItem(columns, k, d) }));
  const setTotal = (k: number, text: string) => {
    try {
      const v: Cell = parseCell(text, columns[k].num);
      emit({ ...t, total: { ...(t.total ?? {}), [columns[k].key]: v } });
    } catch {
      /* the cell shows the text; a bad sum is caught by the check before approval */
    }
  };
  const numeric = columns.filter((c) => c.num);
  // notes are typed as free text; the list is cut from it only when sent (spaces and new lines stay while typing)
  const [notes, setNotes] = useState(() => (t.notes ?? []).join("\n"));

  return (
    <div className="te">
      <div className="te-scroll">
        <table className="te-grid">
          <thead>
            <tr>
              {columns.map((c, k) => (
                <th key={c.key}>
                  <input className="adm-field" value={c.label} onChange={(e) => setColumn(k, { label: e.target.value })} aria-label="Назив колоне" />
                  <span className="te-col-tools">
                    <label><input type="checkbox" checked={!!c.num} onChange={(e) => setColumn(k, { num: e.target.checked || undefined })} /> број</label>
                    <button type="button" onClick={() => moveColumn(k, -1)} disabled={k === 0} aria-label="Колона лево">←</button>
                    <button type="button" onClick={() => moveColumn(k, 1)} disabled={k === columns.length - 1} aria-label="Колона десно">→</button>
                    <button type="button" onClick={() => dropColumn(k)} aria-label="Уклони колону">×</button>
                  </span>
                </th>
              ))}
              <th><button type="button" className="adm-btn small" onClick={addColumn}>+ Колона</button></th>
            </tr>
          </thead>
          <tbody>
            {grid.map((r, i) => (
              <tr key={i}>
                {r.map((cell, k) => (
                  <td key={k}>
                    <input className={`adm-field${bad[`${i}:${k}`] ? " te-bad" : ""}`} value={cell} inputMode={columns[k]?.num ? "decimal" : "text"} title={bad[`${i}:${k}`]} onChange={(e) => setCell(i, k, e.target.value)} />
                  </td>
                ))}
                <td className="te-row-tools">
                  <button type="button" onClick={() => moveRow(i, -1)} disabled={i === 0} aria-label="Ред горе">↑</button>
                  <button type="button" onClick={() => moveRow(i, 1)} disabled={i === grid.length - 1} aria-label="Ред доле">↓</button>
                  <button type="button" onClick={() => dropRow(i)} aria-label="Уклони ред">×</button>
                </td>
              </tr>
            ))}
          </tbody>
          {t.total && (
            <tfoot>
              <tr>
                {columns.map((c, k) => (
                  <td key={c.key}><input className="adm-field" defaultValue={cellText(t.total?.[c.key])} onChange={(e) => setTotal(k, e.target.value)} aria-label={`Збир: ${c.label}`} /></td>
                ))}
                <td className="te-row-tools"><button type="button" onClick={() => emit({ ...t, total: undefined })} aria-label="Уклони збир">×</button></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {Object.values(bad)[0] && <p className="adm-note err">{Object.values(bad)[0]}</p>}
      <div className="adm-actions" style={{ marginTop: 10, paddingTop: 10 }}>
        <button type="button" className="adm-btn small" onClick={addRow}>+ Ред</button>
        {!t.total && <button type="button" className="adm-btn small" onClick={() => emit({ ...t, total: {} })}>+ Збир</button>}
        <span className="hint">Збир је онај који књига штампа; сајт га не рачуна.</span>
      </div>

      <label className="label">Белешке испод табеле</label>
      <textarea className="adm-field" rows={3} value={notes} onChange={(e) => (setNotes(e.target.value), emit({ ...t, notes: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) }))} />

      <label className="label">График</label>
      <div className="te-chart">
        <select className="adm-field df-short" value={t.chart?.kind ?? ""} onChange={(e) => emit({ ...t, chart: e.target.value ? { kind: e.target.value, x: t.chart?.x ?? columns[0]?.key, y: t.chart?.y ?? numeric.slice(0, 1).map((c) => c.key) } : undefined })} aria-label="Врста графика">
          <option value="">без графика</option>
          <option value="line">линија</option>
          <option value="bar">стубићи</option>
          <option value="pyramid">пирамида</option>
        </select>
        {t.chart && (
          <>
            <select className="adm-field df-short" value={t.chart.x} onChange={(e) => emit({ ...t, chart: { ...t.chart!, x: e.target.value } })} aria-label="Колона по којој се црта">
              {columns.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
            </select>
            {numeric.map((c) => (
              <label key={c.key} className="reg-skip">
                <input type="checkbox" checked={t.chart!.y.includes(c.key)} onChange={(e) => emit({ ...t, chart: { ...t.chart!, y: e.target.checked ? [...t.chart!.y, c.key] : t.chart!.y.filter((k) => k !== c.key) } })} /> {c.label}
              </label>
            ))}
          </>
        )}
      </div>

      <label className="label">Истакнуте године <small>— одвојене зарезом</small></label>
      <input className="adm-field df-short" defaultValue={(t.istaknuto ?? []).join(", ")} onChange={(e) => emit({ ...t, istaknuto: e.target.value.split(/[,\s]+/).map(Number).filter((n) => Number.isInteger(n) && n > 0) })} />
    </div>
  );
}
