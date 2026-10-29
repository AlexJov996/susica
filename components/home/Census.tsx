import Link from "next/link";

export interface Popis {
  godina: number;
  kuce: number | null;
  zitelji: number | null;
  napomena: string;
}

/** The census table (`wiki/brojevi/popisi.md`) as the home counter reads it. */
export function censusRows(t: { rows: Record<string, string | number | null>[] }): Popis[] {
  return t.rows.map((r) => ({ godina: Number(r.godina), kuce: (r.kuce as number | null) ?? null, zitelji: (r.zitelji as number | null) ?? null, napomena: String(r.napomena ?? "") }));
}

/** The three census figures that tell the village's last century, linked to the timeline (spec §5). */
export function Census({ popisi, istaknuto }: { popisi: Popis[]; istaknuto: number[] }) {
  const shown = popisi.filter((p) => istaknuto.includes(p.godina) && p.zitelji);
  return (
    <section aria-labelledby="popisi" className="px-[var(--margin)] py-32">
      <h2 id="popisi" data-in-item className="text-[clamp(2.25rem,4vw,3.75rem)]">Пописи</h2>
      <p data-in-item className="mt-5 max-w-[52ch]">
        После рата село је расло до 1961, а затим су млади одлазили у градове. Деведесет девет породица иселило се из Сушице до 1998. године.
      </p>
      <dl className="mt-14 grid gap-10 sm:grid-cols-3">
        {shown.map((p) => (
          <div key={p.godina} data-in-item>
            <dd className="nums font-display text-[clamp(4rem,9vw,8rem)] leading-[0.9] tracking-[-0.04em] text-film-gold">{p.zitelji}</dd>
            <dt className="mt-3 text-base">
              <b className="font-medium">{p.godina}.</b> житеља{p.kuce ? `, ${p.kuce} кућа` : ""}
              {p.napomena && <span className="meta block">{p.napomena}</span>}
            </dt>
          </div>
        ))}
      </dl>
      <p data-in-item className="mt-12">
        <Link href="/letopis/1961-vrhunac" className="underline decoration-film-gold/60 underline-offset-4 hover:text-film-gold">Како је село расло и како се празнило →</Link>
      </p>
    </section>
  );
}
