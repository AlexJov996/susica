import Link from "next/link";
import type { PersonView, Ref } from "@/lib/tree/person";

const PersonLink = ({ r }: { r: Ref }) => (
  <Link href={r.href} className="underline decoration-film-gold/60 underline-offset-4 hover:text-film-gold">
    {r.name}
    {r.years && <span className="meta nums"> {r.years}</span>}
  </Link>
);

const List = ({ refs }: { refs: Ref[] }) => (
  <ul className="space-y-1">
    {refs.map((r) => (
      <li key={r.href}>
        <PersonLink r={r} />
      </li>
    ))}
  </ul>
);

/** What the family tree says about one person (years are in the page heading); rows with nothing in them are left out. */
export function PersonFacts({ view }: { view: PersonView }) {
  const rows: [string, React.ReactNode][] = [];
  if (view.spouse) rows.push(["Супружник", view.spouse]);
  if (view.parent) rows.push(["Родитељ", <PersonLink r={view.parent} />]);
  if (view.children.length) rows.push(["Деца", <List refs={view.children} />]);
  if (view.siblings.length) rows.push(["Браћа и сестре", <List refs={view.siblings} />]);
  rows.push(["Колено", <span className="nums">{view.generation}</span>]);
  if (view.line.length > 1)
    rows.push([
      "Лоза",
      <span>
        {view.line.map((r, i) => (
          <span key={r.href}>
            {i > 0 && " ← "}
            <PersonLink r={{ href: r.href, name: r.name }} />
          </span>
        ))}
      </span>,
    ]);
  if (view.person.isCasualty) rows.push(["Страдање", view.person.casualtyNote || "забележено у књизи"]);
  // the parser copies a casualty's note into casualtyNote; do not print it twice
  if (view.person.notes && !(view.person.isCasualty && view.person.notes === view.person.casualtyNote)) rows.push(["Белешка", view.person.notes]);
  return (
    <dl className="grid max-w-[64ch] grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-[10rem_minmax(0,1fr)]">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="meta pt-1">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
