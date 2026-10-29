import Link from "next/link";
import { prisma } from "@/lib/db";
import HeroScene from "@/components/three/HeroSceneWrapper";

export default async function HomePage() {
  const [familyCount, peopleCount, keyFacts] = await Promise.all([
    prisma.family.count(),
    prisma.person.count(),
    prisma.keyFact.findMany({ orderBy: { orderIndex: "asc" }, take: 6 }),
  ]);

  return (
    <>
      {/* HERO */}
      <section className="relative h-[100svh] -mt-[65px] overflow-hidden grain">
        <div className="absolute inset-0">
          <HeroScene />
        </div>

        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-sepia-light/90 pointer-events-none" />

        <div className="relative h-full flex flex-col justify-center items-center text-center px-6">
          <p className="font-sans text-xs md:text-sm uppercase tracking-[0.3em] text-bark/60 mb-6 animate-fade-in">
            Хроника села
          </p>
          <h1 className="font-serif text-6xl md:text-8xl lg:text-9xl font-medium text-bark leading-[0.95] tracking-tight text-shadow-soft animate-fade-in">
            Сушица
          </h1>
          <p className="font-serif italic text-xl md:text-2xl text-bark/70 mt-6 max-w-xl text-balance animate-fade-in">
            Сећање на село код Грачанице — његове људе, ватре и корене.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 mt-12 animate-fade-in">
            <Link
              href="/porodice"
              className="px-8 py-3 bg-bark text-sepia-light font-sans text-sm uppercase tracking-wider hover:bg-bark-light transition-colors"
            >
              Породичне лозе
            </Link>
            <Link
              href="/istorija"
              className="px-8 py-3 border border-bark text-bark font-sans text-sm uppercase tracking-wider hover:bg-bark/5 transition-colors"
            >
              Историја
            </Link>
            <Link
              href="/monografija"
              className="px-8 py-3 border border-bark text-bark font-sans text-sm uppercase tracking-wider hover:bg-bark/5 transition-colors"
            >
              Монографија
            </Link>
          </div>
        </div>

        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-bark/40 font-sans text-xs uppercase tracking-widest animate-slow-pulse">
          ↓
        </div>
      </section>

      {/* INTRO */}
      <section className="py-20 md:py-32 grain">
        <div className="container-prose">
          <p className="font-sans text-xs uppercase tracking-[0.3em] text-bark/50 mb-6">
            О селу
          </p>
          <h2 className="font-serif text-4xl md:text-5xl mb-8 leading-tight text-balance">
            Прво у османском попису 1523. године,<br />
            данас тиха хроника {familyCount} лоза.
          </h2>
          <div className="font-serif text-lg md:text-xl leading-relaxed space-y-6 text-bark/80">
            <p>
              Сушица лежи у косовској равници код Грачанице, на надморској висини
              од око 560 метара. Њена прва писана помена сеже у 1523. годину,
              када је заведена у османским дефтерима.
            </p>
            <p>
              Кроз векове, село је било део Српске Деспотовине, преживело је
              Велику сеобу, османску владавину, два светска рата и масовно
              исељавање последњих деценија. Ова хроника чува сећање на његове
              житеље — {peopleCount.toLocaleString("sr-RS")} људи документованих
              у монографији Крсте Г. Крстића из 1998. године.
            </p>
          </div>
        </div>
      </section>

      {/* KEY FACTS */}
      <section className="py-20 md:py-24 bg-sepia/30">
        <div className="container-wide">
          <p className="font-sans text-xs uppercase tracking-[0.3em] text-bark/50 mb-3 text-center">
            Кључне чињенице
          </p>
          <h2 className="font-serif text-3xl md:text-4xl text-center mb-16">
            Хроника у бројкама
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {keyFacts.map((fact) => (
              <div
                key={fact.id}
                className="bg-sepia-light/60 border border-bark/10 p-6 hover:border-bark/30 transition-colors"
              >
                {fact.year && (
                  <div className="font-serif text-3xl md:text-4xl text-bark mb-2">
                    {fact.year}
                  </div>
                )}
                <p className="font-serif text-base text-bark/80 leading-snug">
                  {fact.fact}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 md:py-32">
        <div className="container-wide grid md:grid-cols-3 gap-12">
          <Link
            href="/porodice"
            className="group block p-10 border border-bark/15 hover:border-bark/40 hover:bg-sepia/20 transition-all"
          >
            <p className="font-sans text-xs uppercase tracking-[0.3em] text-bark/50 mb-4">
              Породичне лозе
            </p>
            <h3 className="font-serif text-3xl md:text-4xl mb-4 group-hover:text-bark-light transition-colors">
              {familyCount} лоза
            </h3>
            <p className="font-serif text-bark/70 leading-relaxed">
              Свака породица са својим стаблом — расте из семена у пуну круну,
              генерацију по генерацију. Кликом на име отварате причу о човеку.
            </p>
            <span className="inline-block mt-6 font-sans text-sm uppercase tracking-wider text-bark group-hover:translate-x-1 transition-transform">
              Истражи →
            </span>
          </Link>

          <Link
            href="/istorija"
            className="group block p-10 border border-bark/15 hover:border-bark/40 hover:bg-sepia/20 transition-all"
          >
            <p className="font-sans text-xs uppercase tracking-[0.3em] text-bark/50 mb-4">
              Историја
            </p>
            <h3 className="font-serif text-3xl md:text-4xl mb-4 group-hover:text-bark-light transition-colors">
              Шест векова
            </h3>
            <p className="font-serif text-bark/70 leading-relaxed">
              Од Деспотовине, преко Велике сеобе и оба светска рата, до тихог
              исељавања последњих деценија — путовање кроз време Сушице.
            </p>
            <span className="inline-block mt-6 font-sans text-sm uppercase tracking-wider text-bark group-hover:translate-x-1 transition-transform">
              Истражи →
            </span>
          </Link>

          <Link
            href="/monografija"
            className="group block p-10 border border-bark/15 hover:border-bark/40 hover:bg-sepia/20 transition-all"
          >
            <p className="font-sans text-xs uppercase tracking-[0.3em] text-bark/50 mb-4">
              Монографија
            </p>
            <h3 className="font-serif text-3xl md:text-4xl mb-4 group-hover:text-bark-light transition-colors">
              Крста Г. Крстић
            </h3>
            <p className="font-serif text-bark/70 leading-relaxed">
              Изворна монографија из 1998. године — поглавља о историји,
              географији, становништву и обичајима Сушице.
            </p>
            <span className="inline-block mt-6 font-sans text-sm uppercase tracking-wider text-bark group-hover:translate-x-1 transition-transform">
              Истражи →
            </span>
          </Link>
        </div>
      </section>
    </>
  );
}
