import Link from "next/link";
import type { AtarIntro } from "@/lib/content/types";
import type { MapPlace } from "./AtarMap";
import { KINDS } from "./kinds";

/** Every place under the map, by kind, then the names the books give no more than a line. */
export function PlaceList({ places, names }: { places: MapPlace[]; names: AtarIntro["names"] }) {
  return (
    <div className="atar-list">
      {KINDS.map(({ kind, plural }) => {
        const group = places.filter((p) => p.kind === kind).sort((a, b) => a.title.localeCompare(b.title, "sr-Cyrl"));
        if (!group.length) return null;
        return (
          <section key={kind} aria-labelledby={`k-${kind}`}>
            <h3 id={`k-${kind}`}>{plural}</h3>
            <ul>
              {group.map((p) => (
                <li key={p.slug}>
                  <Link href={p.href}>{p.title}</Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {names.length > 0 && (
        <section aria-labelledby="jos-imena" className="atar-names">
          <h3 id="jos-imena">Још имена са атара</h3>
          <dl>
            {names.map((n) => (
              <div key={n.name}>
                <dt>{n.name}</dt>
                <dd>
                  {n.text} <span className="meta">({n.source})</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
