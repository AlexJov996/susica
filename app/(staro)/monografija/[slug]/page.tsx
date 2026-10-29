// app/monografija/[slug]/page.tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  sectionBySlug, sections, isMediaReady, heroPaths, childrenOf,
} from "@/content/sections/registry";
import { SectionHero } from "@/components/sections/SectionHero";
import { SectionBlocks } from "@/components/sections/SectionBlocks";
import { Reveal } from "@/components/sections/Reveal";

export function generateStaticParams() {
  return sections.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await params;
  const s = sectionBySlug.get(slug);
  if (!s) return {};
  return {
    title: s.title,
    description: s.summary,
    openGraph: isMediaReady(slug)
      ? { images: [heroPaths(slug).poster] }
      : undefined,
  };
}

export default async function SectionPageRoute(
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const s = sectionBySlug.get(slug);
  if (!s) return notFound();

  const paths = heroPaths(slug);
  const kids = childrenOf(slug);

  return (
    <article>
      <SectionHero
        kicker={s.kicker}
        title={s.title}
        summary={s.summary}
        ready={isMediaReady(slug)}
        mp4={paths.mp4}
        webm={paths.webm}
        poster={paths.poster}
        alt={s.hero.alt}
      />

      <div className="container-wide py-16 md:py-24 grain">
        <SectionBlocks blocks={s.blocks} />

        {s.links?.length ? (
          <div className="mx-auto max-w-2xl mt-10 flex flex-wrap gap-4">
            {s.links.map((l) => (
              <Link key={l.href} href={l.href}
                className="font-sans text-sm uppercase tracking-wider text-ember hover:text-bark transition-colors">
                {l.label}
              </Link>
            ))}
          </div>
        ) : null}

        {kids.length ? (
          <div className="mx-auto max-w-2xl mt-16 border-t border-bark/15 pt-10">
            <p className="font-sans text-xs uppercase tracking-[0.3em] text-bark/50 mb-6">У овом делу</p>
            <div className="grid gap-4">
              {kids.map((k) => (
                <Reveal key={k.slug}>
                  <Link href={`/monografija/${k.slug}`}
                    className="group block border border-bark/15 rounded-sm p-5 hover:border-ember/50 transition-colors">
                    <span className="font-sans text-xs uppercase tracking-wider text-bark/50">{k.kicker}</span>
                    <h3 className="font-serif text-2xl text-bark group-hover:text-ember transition-colors">{k.title}</h3>
                    <p className="font-serif text-bark/70 mt-1">{k.summary}</p>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </article>
  );
}
