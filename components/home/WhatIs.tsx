import Link from "next/link";

// Four short answers to "what is Sušica", each with a way into the timeline (spec §5, home).
export function WhatIs() {
  return (
    <section aria-labelledby="sta-je" className="px-[var(--margin)] py-32">
      <h2 id="sta-je" data-in-item className="max-w-[16ch] text-[clamp(2.25rem,4vw,3.75rem)]">Шта је Сушица</h2>
      <div className="mt-14 grid gap-x-12 gap-y-12 md:grid-cols-2">
        <div data-in-item className="max-w-[46ch]">
          <h3 className="text-2xl text-film-gold">Где је</h3>
          <p className="mt-2">
          На ободу Косовског поља, на ивици Широког поља, испод Велетина, вулканског брда од око 900 метара. Грачаница је на пар километара, Јањево на четири.
          </p>
        </div>
        <div data-in-item className="max-w-[46ch]">
          <h3 className="text-2xl text-film-gold">Ко у њој живи</h3>
          <p className="mt-2">
          Две старе лозе, Рајковчани и Марковчани, и куће које су се доселиле током векова. Највише житеља село је имало{" "}
          <Link href="/letopis/1961-vrhunac" className="underline decoration-film-gold/60 underline-offset-4 hover:text-film-gold">1961. године: 757</Link>.
          </p>
        </div>
        <div data-in-item className="max-w-[46ch]">
          <h3 className="text-2xl text-film-gold">Шта је остало</h3>
          <p className="mt-2">
          Црква Светог Димитрија из 14. века, срушена и{" "}
          <Link href="/letopis/1991-otkrice" className="underline decoration-film-gold/60 underline-offset-4 hover:text-film-gold">поново откривена 1991.</Link>, данас манастир; извори испод Велетина, Лековити поток, куће чатмаре и каменоломи на Чуки.
          </p>
        </div>
        <div data-in-item className="max-w-[46ch]">
          <h3 className="text-2xl text-film-gold">Одакле знамо</h3>
          <p className="mt-2">
          Из три књиге: „Сушица код Грачанице“ Крсте Г. Крстића (1998), „Сушица код Грачанице – седам векова опстанка“ Ђорђа и Небојше Јевтића (2020) и „Записи о српским породицама из Добротина и Сушице“ Радована С. Милића (2024). Први писани помен је{" "}
          <Link href="/letopis/1321-povelja" className="underline decoration-film-gold/60 underline-offset-4 hover:text-film-gold">Грачаничка повеља</Link>.
          </p>
        </div>
      </div>
    </section>
  );
}
