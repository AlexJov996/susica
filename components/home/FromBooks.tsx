import Image from "next/image";
import type { PhotoInfo } from "@/lib/content/photos";

/** The three books the site is made from, with one sentence from each (spec §5, home). */
export function FromBooks({ krstic, jevtic, milic }: { krstic: PhotoInfo | null; jevtic: PhotoInfo | null; milic: PhotoInfo | null }) {
  return (
    <section aria-labelledby="knjige" className="bg-film-surface px-[var(--margin)] py-28">
      <h2 id="knjige" data-in-item className="text-[clamp(2.25rem,4vw,3.75rem)]">Из три књиге</h2>
      <div className="mt-14 grid gap-14 md:grid-cols-2 xl:grid-cols-3">
        {[
          { photo: krstic, title: "Сушица код Грачанице", meta: "Крста Г. Крстић · Београд, 1998 · Библиотека „Хроника села“, бр. 98", text: "Родом из Сушице, учитељ и историчар, записао је родослове скоро свих сушичких кућа, пописе становништва и живот села до 1998. године." },
          { photo: jevtic, title: "Седам векова опстанка", meta: "Ђорђе и Небојша Јевтић · „Сушица код Грачанице – седам векова опстанка“ · Дом културе Грачаница, 2020", text: "Повод за књигу била је обнова цркве Светог Димитрија; истраживање је прерасло у хронику села од Грачаничке повеље до данас." },
          { photo: milic, title: "Записи о српским породицама", meta: "Радован С. Милић · „Записи о српским породицама из Добротина и Сушице“ · Београд, 2024", text: "Кућу по кућу, човек по човек: где је ко рођен, чиме се бавио, где су му деца и где почива, из разговора са мештанима и њиховим потомцима." },
        ].map((b) => (
          <article key={b.title} data-in-item className="grid grid-cols-[7rem_1fr] gap-6 sm:grid-cols-[9rem_1fr]">
            {b.photo ? <Image src={b.photo.src} unoptimized={b.photo.unoptimized} width={b.photo.width} height={b.photo.height} alt={b.photo.caption} sizes="9rem" className="h-auto w-full" /> : <span />}
            <div>
              <h3 className="font-display text-xl leading-tight sm:text-2xl">{b.title}</h3>
              <p className="meta mt-2">{b.meta}</p>
              <p className="mt-4 max-w-[44ch]">{b.text}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
