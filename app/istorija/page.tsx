import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "Историја",
  description: "Историја Сушице од Српске Деспотовине до савременог доба.",
};

export default async function IstorijaPage() {
  const eras = await prisma.historicalEra.findMany({
    orderBy: { orderIndex: "asc" },
  });

  return (
    <article className="container-wide py-20 md:py-28 grain">
      <p className="font-sans text-xs uppercase tracking-[0.3em] text-bark/50 mb-4">
        Историја
      </p>
      <h1 className="font-serif text-5xl md:text-6xl mb-6 leading-tight">
        Шест векова Сушице
      </h1>
      <p className="font-serif text-xl text-bark/70 max-w-2xl mb-16 leading-relaxed">
        Од средњовековне Деспотовине до савременог исељавања — лента кроз
        преломне тренутке једног косовског села.
      </p>

      <div className="relative max-w-4xl mx-auto">
        <div className="absolute left-4 md:left-1/2 top-0 bottom-0 w-px bg-bark/20" />

        {eras.map((era, idx) => {
          const isEven = idx % 2 === 0;
          return (
            <Link
              key={era.id}
              href={`/istorija/${era.slug}`}
              className="group relative grid md:grid-cols-2 gap-8 mb-16 items-center"
            >
              <div className={`relative pl-12 md:pl-0 ${isEven ? "md:order-2 md:pl-16" : "md:order-1 md:pr-16 md:text-right"}`}>
                <div className="absolute left-4 md:left-1/2 w-2.5 h-2.5 rounded-full bg-bark -translate-x-1/2 mt-3" />
                <p className="font-sans text-xs uppercase tracking-[0.3em] text-bark/50 mb-2">
                  {era.startYear && era.endYear ? `${era.startYear}–${era.endYear}` : era.startYear ?? ""}
                </p>
                <h2 className="font-serif text-3xl md:text-4xl mb-4 group-hover:text-bark-light transition-colors">
                  {era.title}
                </h2>
                <p className="font-serif text-bark/70 leading-relaxed line-clamp-4">
                  {era.summary}
                </p>
                <span className="inline-block mt-4 font-sans text-sm uppercase tracking-wider text-bark group-hover:translate-x-1 transition-transform">
                  Више →
                </span>
              </div>
              {era.heroImage && (
                <div className={`relative aspect-[16/10] overflow-hidden ${isEven ? "md:order-1" : "md:order-2"} ml-12 md:ml-0`}>
                  <Image
                    src={era.heroImage}
                    alt={era.title}
                    fill
                    sizes="(min-width: 768px) 40vw, 90vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-bark/5 group-hover:bg-transparent transition-colors" />
                </div>
              )}
            </Link>
          );
        })}
      </div>
    </article>
  );
}
