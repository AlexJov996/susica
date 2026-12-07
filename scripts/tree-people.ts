// Every person of a house with the URL slug the site gives them, to link records and lists to the right person.
//   pnpm tree:people danic-danic        → danic-danic/blagoje  Благоје (1894–1971) × Борка  родитељ: Кита
//   pnpm tree:people all                → every house
// Slugs are computed at read time (lib/data/people.ts): a changed name or birth year changes the slug.
import { loadHouses } from "../lib/data/houses";

(async () => {
  const want = process.argv[2];
  if (!want) throw new Error("usage: pnpm tree:people <house slug | all>");
  const houses = (await loadHouses()).filter((h) => want === "all" || h.slug === want);
  if (!houses.length) throw new Error(`no house ${want}`);
  for (const h of houses) {
    const byId = new Map(h.people.map((p) => [p.id, p]));
    for (const p of h.people) {
      const par = p.parentId ? byId.get(p.parentId) : null;
      const years = p.birthYear || p.deathYear ? ` (${p.birthYear ?? ""}–${p.deathYear ?? ""})` : "";
      console.log(`${h.slug}/${p.slug}\t${p.name}${years}${p.spouseName ? ` × ${p.spouseName}` : ""}\tродитељ: ${par ? `${par.name}${par.birthYear ? ` ${par.birthYear}` : ""}` : "—"}`);
    }
  }
})();
