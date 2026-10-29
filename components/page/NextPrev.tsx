import Link from "next/link";

type Item = { href: string; label: string; title: string } | undefined;

export function NextPrev({ prev, next }: { prev: Item; next: Item }) {
  if (!prev && !next) return null;
  return (
    <nav aria-label="Претходна и следећа" className="mt-20 flex flex-wrap justify-between gap-6">
      {prev ? (
        <Link href={prev.href} className="no-underline hover:text-film-gold">
          <span className="meta block">← {prev.label}</span>
          <span className="font-display text-xl">{prev.title}</span>
        </Link>
      ) : <span />}
      {next && (
        <Link href={next.href} className="text-right no-underline hover:text-film-gold">
          <span className="meta block">{next.label} →</span>
          <span className="font-display text-xl">{next.title}</span>
        </Link>
      )}
    </nav>
  );
}
