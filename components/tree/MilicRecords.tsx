import type { Registry } from "@/lib/links/registry";
import { MILIC_BOOK, parseRecords, renderRecord } from "@/lib/tree/records";

/** A house's records from Милић 2024, verbatim, under the book's own headings; each with the page it starts on. */
export function MilicRecords({ records, registry }: { records: string | null; registry: Registry }) {
  const blocks = parseRecords(records);
  if (!blocks.some((b) => b.kind === "r")) return null;
  return (
    <section aria-labelledby="zapisi" className="mt-20 max-w-[64ch]">
      <h2 id="zapisi" className="text-[clamp(1.75rem,3vw,2.25rem)]">Из записа Радована Милића</h2>
      <p className="meta mt-3">
        Дословно из књиге: {MILIC_BOOK}. Име које води на страну особе значи да је то особа из стабла; звездице и правопис су као у књизи.
      </p>
      <div className="prose-film mt-8">
        {blocks.map((b, i) =>
          b.kind === "h" ? (
            <h3 key={i}>{b.text}</h3>
          ) : (
            <Record key={i} html={renderRecord(b, registry).html} page={b.page} />
          ),
        )}
      </div>
    </section>
  );
}

function Record({ html, page }: { html: string; page: number | null }) {
  return (
    <div className="mt-5">
      <div dangerouslySetInnerHTML={{ __html: html }} />
      {page && <p className="meta nums !mt-1">стр. {page}</p>}
    </div>
  );
}

/** The one record of this person, for the person page. */
export function PersonRecord({ records, person, registry }: { records: string | null; person: string; registry: Registry }) {
  const r = parseRecords(records).find((b) => b.kind === "r" && b.person === person);
  if (!r || r.kind !== "r") return null;
  const { html, page } = renderRecord(r, registry);
  return (
    <section aria-labelledby="zapis" className="mt-12 max-w-[64ch]">
      <h2 id="zapis" className="!font-text text-base font-medium text-film-muted">
        Запис Радована Милића{page ? `, стр. ${page}` : ""}
      </h2>
      <div className="prose-film mt-3" dangerouslySetInnerHTML={{ __html: html }} />
    </section>
  );
}
