import type { Tabela } from "@/lib/content/types";
import { BarChart } from "./BarChart";
import { DataTable } from "./DataTable";
import { LineChart } from "./LineChart";
import { Pyramid } from "./Pyramid";

const CHARTS = { line: LineChart, bar: BarChart, pyramid: Pyramid };

/** One table of /brojevi: heading, chart, the table itself, the book's notes and words, its sources. */
export function TableBlock({ table, html }: { table: Tabela; html: string }) {
  const Chart = table.chart ? CHARTS[table.chart.kind] : null;
  return (
    <section id={table.slug} aria-labelledby={`${table.slug}-h`} className="mt-24 scroll-mt-32">
      <h2 id={`${table.slug}-h`} className="max-w-[24ch] text-[clamp(2rem,3.4vw,3rem)]">
        {table.title}
      </h2>
      <p className="mt-4 max-w-[60ch] text-[1.125rem] leading-relaxed">{table.summary}</p>
      {Chart && (
        <div className="mt-10 max-w-[34rem]">
          <Chart table={table} />
        </div>
      )}
      <div className="mt-10 max-w-4xl">
        <DataTable table={table} />
      </div>
      {table.notes && table.notes.length > 0 && (
        <ul className="mt-4 max-w-[64ch] list-disc space-y-1 pl-5 text-base leading-relaxed text-film-muted">
          {table.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
      {html && <div className="prose-film mt-8" dangerouslySetInnerHTML={{ __html: html }} />}
      {/* one source line per table: the page's Sources block carries a fixed id, so it is used once, below all tables */}
      <p className="meta mt-6 max-w-[64ch]">Извор: {table.sources.join("; ")}</p>
    </section>
  );
}
