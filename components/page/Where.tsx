import Link from "next/link";

/** „Где“: the places of the land a page is about (spec §5, letopis point and church act). */
export function Where({ places }: { places: { slug: string; title: string }[] }) {
  if (!places.length) return null;
  return (
    <section aria-labelledby="gde" className="mt-14 max-w-[64ch]">
      <h2 id="gde" className="text-[clamp(1.5rem,2.5vw,1.875rem)]">Где</h2>
      <ul className="mt-4 flex flex-wrap gap-2">
        {places.map((p) => (
          <li key={p.slug}>
            <Link href={`/atar/${p.slug}`} className="inline-block rounded-full bg-film-surface px-4 py-2 text-base no-underline transition-colors hover:bg-[#2a231b]">
              {p.title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
