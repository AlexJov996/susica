import Link from "next/link";
import { AtarMap, type MapPlace } from "@/components/atar/AtarMap";

/** Eight places for the home map: the ones the letopis names, in the order it names them, then waters and hills. */
// on a phone the sketch is about 360px wide (and 0.74 of that high); two points closer than this overlap under a finger
const MAP_PX = 360;
const MIN_PX = 32;
const apart = (a: MapPlace, b: MapPlace) => Math.hypot(((a.coords[0] - b.coords[0]) * MAP_PX) / 100, ((a.coords[1] - b.coords[1]) * MAP_PX * 0.74) / 100) >= MIN_PX;

export function homePlaces(places: MapPlace[], named: string[][], n = 8): MapPlace[] {
  const out: MapPlace[] = [];
  const add = (p?: MapPlace) => p && !out.includes(p) && out.length < n && out.every((o) => apart(o, p)) && out.push(p);
  for (const slugs of named) for (const s of slugs) add(places.find((p) => p.slug === s));
  for (const kind of ["voda", "brdo"] as const) for (const p of places.filter((x) => x.kind === kind)) add(p);
  for (const p of places) add(p);
  return out;
}

/** The land on the home page: the sketch with eight places, and the way to all of them. */
export function Atar({ places, summary }: { places: MapPlace[]; summary: string }) {
  if (!places.length) return null;
  return (
    <section aria-labelledby="atar" className="px-[var(--margin)] pt-32">
      <h2 id="atar" data-in-item className="text-[clamp(2.25rem,4vw,3.75rem)]">Атар</h2>
      <p data-in-item className="mt-5 max-w-[52ch]">{summary}</p>
      <div className="mt-10 max-w-5xl">
        <AtarMap places={places} route={[]} compact />
      </div>
      <p className="mt-6">
        <Link href="/atar" className="underline decoration-film-gold/60 underline-offset-4 hover:text-film-gold">Сва места атара</Link>
      </p>
    </section>
  );
}
