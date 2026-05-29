// scripts/check-sections.ts
// Validates the section registry. Exit non-zero on any violation.
import { sections, sectionBySlug } from "../content/sections/registry";

const errors: string[] = [];
const seen = new Set<string>();
for (const s of sections) {
  if (seen.has(s.slug)) errors.push(`duplicate slug: ${s.slug}`);
  seen.add(s.slug);
  if (!s.slug || !s.title || !s.kicker || !s.part || !s.summary) errors.push(`missing required field on ${s.slug}`);
  if (s.parent && !sectionBySlug.has(s.parent)) errors.push(`${s.slug}: unknown parent ${s.parent}`);
  if (!s.hero?.alt) errors.push(`${s.slug}: hero.alt missing`);
}
const orders = sections.map((s) => s.order);
if (new Set(orders).size !== orders.length) errors.push("duplicate order values");

if (errors.length) {
  console.error("✗ section registry invalid:\n" + errors.map((e) => "  - " + e).join("\n"));
  process.exit(1);
}
console.log(`✓ ${sections.length} sections valid`);
