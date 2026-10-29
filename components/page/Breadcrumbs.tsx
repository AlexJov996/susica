import Link from "next/link";

export function Breadcrumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Мрвице" className="meta mb-8">
      <ol className="flex flex-wrap gap-x-2">
        {items.map((i, n) => (
          <li key={n} className="flex gap-x-2">
            {n > 0 && <span aria-hidden="true">›</span>}
            {i.href ? (
              <Link href={i.href} className="no-underline hover:text-film-gold">{i.label}</Link>
            ) : (
              <span aria-current="page" className="text-film-ink">{i.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
