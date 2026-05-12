import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "О селу",
  description: "Географија, аутор монографије и извор података о Сушици.",
};

export default function OseluPage() {
  return (
    <article className="container-prose py-20 md:py-28 grain">
      <p className="font-sans text-xs uppercase tracking-[0.3em] text-bark/50 mb-4">
        О селу
      </p>
      <h1 className="font-serif text-5xl md:text-6xl mb-12 leading-tight">
        Сушица
      </h1>

      <section className="mb-16">
        <h2 className="font-serif text-2xl md:text-3xl mb-6 text-bark">
          Географија
        </h2>
        <dl className="grid grid-cols-2 gap-y-3 gap-x-8 font-serif text-bark/80">
          <dt className="text-bark/60 font-sans text-xs uppercase tracking-wider">Координате</dt>
          <dd>43°47′ С, 21°17′ И</dd>
          <dt className="text-bark/60 font-sans text-xs uppercase tracking-wider">Надморска висина</dt>
          <dd>≈ 560 м</dd>
          <dt className="text-bark/60 font-sans text-xs uppercase tracking-wider">Површина</dt>
          <dd>≈ 47 ha</dd>
          <dt className="text-bark/60 font-sans text-xs uppercase tracking-wider">Регија</dt>
          <dd>Косово и Метохија (Грачаница)</dd>
          <dt className="text-bark/60 font-sans text-xs uppercase tracking-wider">Прво помињање</dt>
          <dd>1523. (османски попис)</dd>
        </dl>
      </section>

      <section className="mb-16">
        <h2 className="font-serif text-2xl md:text-3xl mb-6 text-bark">
          Аутор монографије
        </h2>
        <div className="grid md:grid-cols-[200px_1fr] gap-6 items-start">
          <div className="relative aspect-[3/4] overflow-hidden">
            <Image
              src="/generated/author/krsta-portrait.webp"
              alt="Крста Г. Крстић"
              fill
              sizes="200px"
              className="object-cover"
            />
          </div>
          <p className="font-serif text-lg leading-relaxed text-bark/80">
            <strong className="text-bark">Крста (Гавила) Г. Крстић</strong>,
            историчар, рођен је у Сушици 29. фебруара 1928. године. Цео век је
            провео бележећи усмена казивања, црквене књиге, османске пописе и
            сећања суграђана. Његова монографија <em>Сушица код Грачанице</em>,
            објављена 1998. у библиотеци „Хроника села“ Српске академије наука
            и уметности, садржи 109 страна и преко 90 породичних лоза.
          </p>
        </div>
      </section>

      <section className="mb-16">
        <h2 className="font-serif text-2xl md:text-3xl mb-6 text-bark">Извор</h2>
        <div className="border-l-2 border-bark/30 pl-6 py-2 bg-sepia/30">
          <p className="font-serif italic text-lg leading-relaxed text-bark/80">
            Сушица код Грачанице
          </p>
          <p className="font-sans text-sm text-bark/60 mt-2">
            Крста Г. Крстић · Библиотека „Хроника Села“ бр. 98 · Београд, 1998.
            <br />
            UDK: 908 (497.11 Сушица) · ISBN: 952-6491-111
          </p>
        </div>
      </section>

      <section>
        <h2 className="font-serif text-2xl md:text-3xl mb-6 text-bark">
          О овом сајту
        </h2>
        <p className="font-serif text-lg leading-relaxed text-bark/80">
          Ова дигитална хроника настала је као омаж селу и његовом летописцу.
          Подаци су извучени из скениране монографије и структурирани у базу
          података. Породична стабла визуализована су као живо дрво које расте
          из семена — генерацију по генерацију — у нади да тако оживљавамо
          сећање на људе чија су имена тамо записана.
        </p>
      </section>
    </article>
  );
}
