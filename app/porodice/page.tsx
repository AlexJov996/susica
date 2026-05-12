import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "Породице",
  description: "Породичне лозе Сушице — преко 90 документованих стабала.",
};

const CLAN_LABELS: Record<string, { title: string; subtitle: string }> = {
  RAJKOVCANI: {
    title: "Рајковчани",
    subtitle: "Крстићи и њихови огранци — главни клан Сушице",
  },
  MARKOVCANI: {
    title: "Марковчани",
    subtitle: "Стабла 16–18, са огранцима по целој Југославији",
  },
  OTHER_SERBIAN: {
    title: "Остале српске породице",
    subtitle: "Породице из других делова Косова и Србије",
  },
  ALBANIAN: {
    title: "Албанске породице",
    subtitle: "Породице 5.6 — Стабла 34–35",
  },
  ROMA: { title: "Ромске породице", subtitle: "Породице 5.7" },
  UNKNOWN: { title: "Остале", subtitle: "" },
};

const CLAN_ORDER = ["RAJKOVCANI", "MARKOVCANI", "OTHER_SERBIAN", "ALBANIAN", "ROMA", "UNKNOWN"];

export default async function PorodicePage() {
  const families = await prisma.family.findMany({
    orderBy: [{ clan: "asc" }, { surname: "asc" }],
    include: { _count: { select: { people: true } } },
  });

  const byClan = new Map<string, typeof families>();
  for (const f of families) {
    const list = byClan.get(f.clan) ?? [];
    list.push(f);
    byClan.set(f.clan, list);
  }

  return (
    <article className="container-wide py-20 md:py-28 grain">
      <p className="font-sans text-xs uppercase tracking-[0.3em] text-bark/50 mb-4">
        Породице
      </p>
      <h1 className="font-serif text-5xl md:text-6xl mb-6 leading-tight">
        Породичне лозе Сушице
      </h1>
      <p className="font-serif text-xl text-bark/70 max-w-2xl mb-16 leading-relaxed">
        {families.length} лоза, организованих по клановима. Свака се може отворити
        и видети како расте из семена, генерацију по генерацију.
      </p>

      {CLAN_ORDER.filter((clan) => byClan.has(clan)).map((clan) => {
        const list = byClan.get(clan)!;
        const meta = CLAN_LABELS[clan];
        return (
          <section key={clan} className="mb-20">
            <div className="mb-8 max-w-3xl">
              <h2 className="font-serif text-3xl md:text-4xl mb-2">{meta.title}</h2>
              {meta.subtitle && (
                <p className="font-serif italic text-lg text-bark/60">
                  {meta.subtitle}
                </p>
              )}
              <p className="font-sans text-xs uppercase tracking-wider text-bark/50 mt-2">
                {list.length} {list.length === 1 ? "лоза" : list.length < 5 ? "лозе" : "лоза"}
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {list.map((f) => (
                <Link
                  key={f.id}
                  href={`/porodice/${f.slug}`}
                  className="group block p-5 border border-bark/15 hover:border-bark/40 hover:bg-sepia/30 transition-all"
                >
                  <h3 className="font-serif text-xl text-bark group-hover:text-bark-light leading-tight mb-1">
                    {f.surname}
                    {f.branch && (
                      <span className="text-bark/50"> · {f.branch}</span>
                    )}
                  </h3>
                  <div className="flex items-center gap-3 mt-3 text-xs font-sans uppercase tracking-wider text-bark/60">
                    <span>{f._count.people} {f._count.people === 1 ? "члан" : "чланова"}</span>
                    {f.pdfPages && <span className="text-bark/40">·</span>}
                    {f.pdfPages && <span className="text-bark/40">{f.pdfPages}</span>}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </article>
  );
}
