import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/db";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const era = await prisma.historicalEra.findUnique({ where: { slug } });
  if (!era) return {};
  return { title: era.title, description: era.summary.slice(0, 160) };
}

export async function generateStaticParams() {
  const eras = await prisma.historicalEra.findMany({ select: { slug: true } });
  return eras.map((e) => ({ slug: e.slug }));
}

export default async function EraPage({ params }: PageProps) {
  const { slug } = await params;
  const era = await prisma.historicalEra.findUnique({ where: { slug } });
  if (!era) notFound();

  const allEras = await prisma.historicalEra.findMany({
    orderBy: { orderIndex: "asc" },
    select: { slug: true, title: true, orderIndex: true },
  });
  const currentIdx = allEras.findIndex((e) => e.slug === slug);
  const prev = currentIdx > 0 ? allEras[currentIdx - 1] : null;
  const next = currentIdx < allEras.length - 1 ? allEras[currentIdx + 1] : null;

  return (
    <article className="grain">
      {era.heroImage && (
        <div className="relative w-full h-[50vh] md:h-[60vh] overflow-hidden">
          <Image
            src={era.heroImage}
            alt={era.title}
            fill
            sizes="100vw"
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-b from-bark/30 via-transparent to-sepia-light" />
        </div>
      )}

      <div className="container-prose py-12 md:py-16">
      <Link
        href="/istorija"
        className="inline-block mb-8 font-sans text-xs uppercase tracking-[0.3em] text-bark/60 hover:text-bark transition-colors"
      >
        ← Историја
      </Link>

      <p className="font-sans text-xs uppercase tracking-[0.3em] text-bark/50 mb-4">
        {era.startYear && era.endYear
          ? `${era.startYear}–${era.endYear}`
          : era.startYear ?? ""}
      </p>
      <h1 className="font-serif text-5xl md:text-6xl mb-8 leading-tight text-balance">
        {era.title}
      </h1>

      <div className="font-serif text-lg md:text-xl leading-relaxed space-y-6 text-bark/85 prose-content">
        {era.body.split("\n\n").map((para, idx) => {
          if (para.startsWith("# ")) return null; // skip H1
          if (para.startsWith("## ")) {
            return (
              <h2 key={idx} className="font-serif text-2xl md:text-3xl mt-12 mb-4 text-bark">
                {para.replace(/^##\s+/, "")}
              </h2>
            );
          }
          if (para.startsWith("### ")) {
            return (
              <h3 key={idx} className="font-serif text-xl md:text-2xl mt-8 mb-2 text-bark">
                {para.replace(/^###\s+/, "")}
              </h3>
            );
          }
          if (para.startsWith("- ") || para.startsWith("* ")) {
            const items = para.split("\n").map((l) => l.replace(/^[-*]\s+/, ""));
            return (
              <ul key={idx} className="list-disc list-inside space-y-1">
                {items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            );
          }
          return <p key={idx}>{para}</p>;
        })}
      </div>

      <nav className="mt-16 pt-8 border-t border-bark/15 flex justify-between gap-4">
        {prev ? (
          <Link
            href={`/istorija/${prev.slug}`}
            className="group flex-1 text-left"
          >
            <p className="font-sans text-xs uppercase tracking-[0.3em] text-bark/50 mb-1">
              ← Претходно
            </p>
            <p className="font-serif text-lg text-bark group-hover:text-bark-light transition-colors">
              {prev.title}
            </p>
          </Link>
        ) : <div />}
        {next ? (
          <Link
            href={`/istorija/${next.slug}`}
            className="group flex-1 text-right"
          >
            <p className="font-sans text-xs uppercase tracking-[0.3em] text-bark/50 mb-1">
              Следеће →
            </p>
            <p className="font-serif text-lg text-bark group-hover:text-bark-light transition-colors">
              {next.title}
            </p>
          </Link>
        ) : <div />}
      </nav>
      </div>
    </article>
  );
}
