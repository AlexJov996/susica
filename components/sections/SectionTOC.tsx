// components/sections/SectionTOC.tsx
import Link from "next/link";
import { topLevelSections, childrenOf } from "@/content/sections/registry";
import { Reveal } from "./Reveal";

export function SectionTOC() {
  return (
    <div className="mx-auto max-w-3xl grid gap-6">
      {topLevelSections.map((s, i) => {
        const kids = childrenOf(s.slug);
        return (
          <Reveal key={s.slug} delay={i * 60}>
            <Link href={`/monografija/${s.slug}`}
              className="group block border-b border-bark/15 pb-5 hover:border-ember/50 transition-colors">
              <span className="font-sans text-xs uppercase tracking-[0.3em] text-bark/50">{s.kicker}</span>
              <h2 className="font-serif text-3xl md:text-4xl text-bark group-hover:text-ember transition-colors">{s.title}</h2>
              <p className="font-serif text-lg text-bark/70 mt-1">{s.summary}</p>
            </Link>
            {kids.length ? (
              <div className="pl-5 mt-3 flex flex-wrap gap-x-6 gap-y-1">
                {kids.map((k) => (
                  <Link key={k.slug} href={`/monografija/${k.slug}`}
                    className="font-sans text-sm text-bark/55 hover:text-ember transition-colors">
                    {k.title}
                  </Link>
                ))}
              </div>
            ) : null}
          </Reveal>
        );
      })}
    </div>
  );
}
