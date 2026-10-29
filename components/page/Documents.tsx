import Link from "next/link";

/** „Документ“: the documents a letopis point rests on (spec §5). */
export function Documents({ items }: { items: { href: string; title: string; year: string }[] }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby="dokument" className="mt-14 max-w-[64ch]">
      <h2 id="dokument" className="text-[clamp(1.5rem,2.5vw,1.875rem)]">{items.length > 1 ? "Документи" : "Документ"}</h2>
      <ul className="mt-4 space-y-2">
        {items.map((d) => (
          <li key={d.href}>
            <Link href={d.href}>{d.title}</Link>
            <span className="meta nums ml-2">{d.year}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
