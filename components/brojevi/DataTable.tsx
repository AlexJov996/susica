import type { Tabela } from "@/lib/content/types";

const cell = (v: string | number | null | undefined) => (v === null || v === undefined || v === "" ? "—" : String(v));

/** The table as the book prints it; the sum row is the book's. On a phone each row becomes a card (CSS, data-label). */
export function DataTable({ table }: { table: Tabela }) {
  const cls = (num?: boolean) => (num ? "num" : undefined);
  return (
    <table className="data-table nums">
      <caption className="sr-only">{table.title}</caption>
      <thead>
        <tr>
          {table.columns.map((c) => (
            <th key={c.key} scope="col" className={cls(c.num)}>
              {c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map((r, i) => (
          <tr key={i}>
            {table.columns.map((c) => (
              <td key={c.key} data-label={c.label} className={cls(c.num)}>
                {cell(r[c.key])}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
      {table.total && (
        <tfoot>
          <tr>
            {table.columns.map((c) => (
              <td key={c.key} data-label={c.label} className={cls(c.num)}>
                {cell(table.total![c.key])}
              </td>
            ))}
          </tr>
        </tfoot>
      )}
    </table>
  );
}
