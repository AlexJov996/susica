import Link from "next/link";
import type { SpomenGrupa } from "@/lib/content/types";

/** One memorial list: heading, the years, the book's own words about it, the names in the book's order. */
export function SpomenGroup({ group, html, names }: { group: SpomenGrupa; html: string; names: { name: string; note?: string; href?: string }[] }) {
  return (
    <section id={group.slug} aria-labelledby={`${group.slug}-h`} className="mt-24 scroll-mt-32">
      <span className="nums block font-display text-2xl text-film-gold">{group.years}</span>
      <h2 id={`${group.slug}-h`} className="mt-1 max-w-[22ch] text-[clamp(2rem,3.4vw,3rem)]">
        {group.title}
      </h2>
      <div className="prose-film mt-6" dangerouslySetInnerHTML={{ __html: html }} />
      <ol className="spomen-names nums mt-8">
        {names.map((n, i) => (
          <li key={`${n.name}-${i}`}>
            {n.href ? <Link href={n.href}>{n.name}</Link> : n.name}
            {n.note && <span className="meta"> · {n.note}</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}
