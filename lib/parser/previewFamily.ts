// A plain HTML page of one house's tree, straight from the wiki file, so the owner can check a re-read house
// before anything reaches the database (spec §5.5).
import type { ParsedFamily, ParsedPerson } from "./parseFamily";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const years = (b: number | null, d: number | null) => (b == null && d == null ? "" : `${b ?? ""}–${d ?? ""}`);

function person(p: ParsedPerson): string {
  const parts = [`<b>${esc(p.name)}</b>`];
  if (p.nickname) parts.push(`(${esc(p.nickname)})`);
  const y = years(p.birthYear, p.deathYear);
  if (y) parts.push(`<span class="y">${y}</span>`);
  if (p.spouseName) {
    const sy = years(p.spouseBirth, p.spouseDeath);
    parts.push(`× ${esc(p.spouseName)}${sy ? ` (${sy})` : ""}`);
  }
  if (p.isCasualty) parts.push("⚔️");
  if (p.notes) parts.push(`<i>— ${esc(p.notes)}</i>`);
  return parts.join(" ");
}

export function previewFamily(f: ParsedFamily): string {
  const kids = new Map<number | null, ParsedPerson[]>();
  for (const p of f.people) kids.set(p.parentTempId, [...(kids.get(p.parentTempId) ?? []), p]);
  const list = (parent: number | null): string => {
    const c = (kids.get(parent) ?? []).sort((a, b) => a.siblingOrder - b.siblingOrder);
    if (!c.length) return "";
    return `<ul>${c.map((p) => `<li>${person(p)}${list(p.tempId)}</li>`).join("")}</ul>`;
  };
  const title = f.branch ? `${f.surname} — ${f.branch}` : f.surname;
  return `<!doctype html><html lang="sr-Cyrl"><meta charset="utf-8"><title>${esc(title)}</title>
<style>body{font:17px/1.5 system-ui;max-width:60rem;margin:2rem auto;padding:0 1rem}ul{list-style:none;padding-left:1.4rem;border-left:1px solid #ccc;margin:.2rem 0}li{margin:.3rem 0}.y{color:#777;font-variant-numeric:tabular-nums}i{color:#555}</style>
<h1>${esc(title)}</h1><p>${f.people.length} особа</p>${list(null)}
<h2>Опис</h2>${(f.description ?? "").split(/\n\s*\n/).map((p) => `<p>${esc(p)}</p>`).join("")}</html>`;
}
