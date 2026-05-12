import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { prisma } from "@/lib/db";
import { FamilyTreeView } from "@/components/ui/FamilyTreeView";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const f = await prisma.family.findUnique({ where: { slug } });
  if (!f) return {};
  return {
    title: `Породица ${f.surname}${f.branch ? ` — ${f.branch}` : ""}`,
    description: f.story?.slice(0, 160) ?? `Породично стабло ${f.surname}.`,
  };
}

export async function generateStaticParams() {
  const families = await prisma.family.findMany({ select: { slug: true } });
  return families.map((f) => ({ slug: f.slug }));
}

export default async function FamilyPage({ params }: PageProps) {
  const { slug } = await params;
  const family = await prisma.family.findUnique({
    where: { slug },
    include: {
      people: {
        orderBy: [{ generation: "asc" }, { siblingOrder: "asc" }],
      },
    },
  });
  if (!family) notFound();

  return (
    <article className="grain">
      <div className="container-wide pt-12 md:pt-16 pb-6">
        <Link
          href="/porodice"
          className="inline-block mb-8 font-sans text-xs uppercase tracking-[0.3em] text-bark/60 hover:text-bark transition-colors"
        >
          ← Породице
        </Link>
        <p className="font-sans text-xs uppercase tracking-[0.3em] text-bark/50 mb-3">
          Породична лоза
        </p>
        <h1 className="font-serif text-5xl md:text-7xl leading-[0.95] tracking-tight">
          {family.surname}
          {family.branch && (
            <span className="block text-3xl md:text-4xl text-bark/50 italic mt-2">
              {family.branch}
            </span>
          )}
        </h1>
        <p className="font-sans text-sm text-bark/60 mt-4">
          {family.people.length} {family.people.length === 1 ? "члан" : "чланова"} ·{" "}
          {Math.max(...family.people.map((p) => p.generation), 0) + 1}{" "}
          генерација
          {family.pdfPages && ` · ${family.pdfPages}`}
        </p>
      </div>

      <FamilyTreeView family={family} />

      {family.story && (
        <section className="container-prose py-16">
          <h2 className="font-serif text-2xl md:text-3xl mb-6">
            О породици
          </h2>
          <div className="font-serif text-lg leading-relaxed space-y-4 text-bark/85">
            {family.story.split("\n\n").map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
        </section>
      )}

      {family.notes && (
        <section className="container-prose pb-20">
          <h2 className="font-serif text-xl md:text-2xl mb-4 text-bark/70">
            Напомене
          </h2>
          <div className="font-serif text-base leading-relaxed text-bark/70 italic">
            {family.notes.split("\n").map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
