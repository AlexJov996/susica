// Every house of Krstić's book in one export, for reading and printing outside the site.
//   pnpm loze:export        → pdf-extract/export/loze/
//     NN-<slug>/strane/page-XXX.jpg   the PDF pages the tree and its prose sit on (upright)
//     NN-<slug>/stablo.md             the house's wiki file: description, the tree as text, reading notes
//     NN-<slug>/dijagram.svg          the tree drawn as a diagram (left to right, one column per generation)
//     NN-<slug>/index.html            all three on one page
//     index.html, loze.pdf            every house in book order (the PDF is printed by headless Chrome)
// Page scans come from pdf-extract/trees/<n>/ (pnpm tree:crops) and are made when missing.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { marked } from "marked";
import sharp from "sharp";
import { parseFamilyMarkdown, type ParsedPerson } from "../lib/parser/parseFamily";
import { cropTree } from "./tree-crops";
import { TREES, type TreeRow } from "./trees-table";

const ROOT = process.cwd();
const OUT = join(ROOT, "pdf-extract", "export", "loze");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const years = (b: number | null, d: number | null) => (b == null && d == null ? "" : `${b ?? ""}–${d ?? ""}`);

/** The markdown of one `## ` section (heading excluded), or "" */
function section(body: string, heading: RegExp): string {
  const lines = body.split("\n");
  const i = lines.findIndex((l) => /^## /.test(l) && heading.test(l));
  if (i < 0) return "";
  const end = lines.findIndex((l, j) => j > i && /^## /.test(l));
  return lines.slice(i + 1, end < 0 ? undefined : end).join("\n").trim();
}

// ── diagram ──────────────────────────────────────────────────────────────────────────────────────────────
const COL = 230; // column width per generation
const BOX = 205;
const ROW1 = 30; // a box with one line
const ROW2 = 44; // a box with the spouse line
const GAP = 8;
const PAD = 20;

interface Laid {
  p: ParsedPerson;
  x: number;
  y: number;
  h: number;
  kids: Laid[];
}

function diagram(people: ParsedPerson[], title: string): string {
  const kids = new Map<number | null, ParsedPerson[]>();
  for (const p of people) kids.set(p.parentTempId, [...(kids.get(p.parentTempId) ?? []), p]);
  for (const list of kids.values()) list.sort((a, b) => a.siblingOrder - b.siblingOrder);
  let cursor = PAD + 30;
  let depth = 0;
  // leaves stack top to bottom; a parent sits at the middle of its children
  const lay = (p: ParsedPerson, d: number): Laid => {
    depth = Math.max(depth, d);
    const h = p.spouseName ? ROW2 : ROW1;
    const children = (kids.get(p.tempId) ?? []).map((c) => lay(c, d + 1));
    let y: number;
    if (children.length) {
      const top = children[0].y + children[0].h / 2;
      const last = children[children.length - 1];
      y = (top + last.y + last.h / 2) / 2 - h / 2;
      cursor = Math.max(cursor, y + h + GAP);
    } else {
      y = cursor;
      cursor += h + GAP;
    }
    return { p, x: PAD + d * COL, y, h, kids: children };
  };
  const roots = (kids.get(null) ?? []).map((r) => lay(r, 0));
  const W = PAD * 2 + depth * COL + BOX;
  const H = cursor + PAD;
  const out: string[] = [];
  const draw = (n: Laid) => {
    const cy = n.y + n.h / 2;
    for (const c of n.kids) {
      const mx = n.x + BOX + (COL - BOX) / 2;
      out.push(`<path d="M${n.x + BOX} ${cy}H${mx}V${c.y + c.h / 2}H${c.x}" class="l"/>`);
      draw(c);
    }
    const y = years(n.p.birthYear, n.p.deathYear);
    const name = `${n.p.name}${n.p.nickname ? ` (${n.p.nickname})` : ""}`;
    out.push(`<rect x="${n.x}" y="${n.y}" width="${BOX}" height="${n.h}" rx="5" class="${n.p.isCasualty ? "b c" : "b"}"/>`);
    out.push(
      `<text x="${n.x + 8}" y="${n.y + 19}"><tspan class="n">${esc(name)}</tspan>${y ? `<tspan class="y"> ${y}</tspan>` : ""}</text>`,
    );
    if (n.p.spouseName) {
      const sy = years(n.p.spouseBirth, n.p.spouseDeath);
      out.push(`<text x="${n.x + 8}" y="${n.y + 35}" class="s">× ${esc(n.p.spouseName)}${sy ? ` ${sy}` : ""}</text>`);
    }
  };
  roots.forEach(draw);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Georgia, 'Times New Roman', serif">
<style>.l{fill:none;stroke:#8a7a66;stroke-width:1.2}.b{fill:#fbf8f2;stroke:#5b4a36;stroke-width:1}.c{fill:#f6e3df;stroke:#8c2f22}
.n{font-size:13px;font-weight:bold;fill:#2b2118}.y{font-size:11px;fill:#6d5f50}.s{font-size:11px;fill:#4d4034}.t{font-size:18px;font-weight:bold;fill:#2b2118}</style>
<rect width="100%" height="100%" fill="#fff"/>
<text x="${PAD}" y="${PAD + 10}" class="t">${esc(title)} — ${people.length} особа</text>
${out.join("\n")}
</svg>`;
}

// ── one house ────────────────────────────────────────────────────────────────────────────────────────────
interface House {
  t: TreeRow;
  dir: string;
  title: string;
  people: number;
  html: string;
}

async function pagesOf(t: TreeRow): Promise<string[]> {
  const src = (p: number) => join(ROOT, "pdf-extract", "trees", String(t.n), `page-${String(p).padStart(3, "0")}.png`);
  if (t.pages.some((p) => !existsSync(src(p)))) await cropTree(t);
  return t.pages.map(src);
}

async function house(t: TreeRow): Promise<House> {
  const raw = readFileSync(join(ROOT, "wiki", "families", `${t.file}.md`), "utf-8");
  const f = parseFamilyMarkdown(`${t.file}.md`, raw);
  const body = raw.replace(/^---[\s\S]*?\n---\n/, "");
  const title = (body.match(/^# (.+)$/m)?.[1] ?? t.file).trim();
  const dirName = `${String(t.n).padStart(2, "0")}-${t.slug}`;
  const dir = join(OUT, dirName);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(join(dir, "strane"), { recursive: true });

  const pages: string[] = [];
  for (const png of await pagesOf(t)) {
    const name = png.split("/").pop()!.replace(/\.png$/, ".jpg");
    await sharp(png).resize({ width: 2200, withoutEnlargement: true }).jpeg({ quality: 82 }).toFile(join(dir, "strane", name));
    pages.push(name);
  }
  copyFileSync(join(ROOT, "wiki", "families", `${t.file}.md`), join(dir, "stablo.md"));
  writeFileSync(join(dir, "dijagram.svg"), diagram(f.people, title));

  const md = (s: string) => marked.parse(s, { async: false }) as string;
  const desc = section(body, /Опис/);
  const tree = section(body, /Породично стабло/);
  const notes = section(body, /Напомене/);
  const others = body
    .split(/\n(?=## )/)
    .filter((s) => /^## /.test(s) && !/^## (Опис|Породично стабло|Напомене)/.test(s));
  const figure = (p: string, prefix: string) =>
    `<figure><img src="${prefix}strane/${p}" alt="PDF страна ${Number(p.match(/\d+/)?.[0])}"><figcaption>PDF страна ${Number(p.match(/\d+/)?.[0])}</figcaption></figure>`;
  // in print every scan and the diagram get a sheet of their own; the text flows in between
  const html = (prefix: string) => `<section class="house" id="${t.slug}">
<div class="sheet first">
<h1><span class="no">Стабло ${t.n}</span> ${esc(title)}</h1>
<p class="meta">${esc(f.clan ?? "")} · ${f.people.length} особа · PDF стр. ${t.pages.join(", ")} · ${esc((raw.match(/^sources:\s*\[?"?([^"\]\n]+)/m)?.[1] ?? "").trim())}</p>
<h2 class="screen">Стране књиге</h2>
${figure(pages[0], prefix)}
</div>
${pages.slice(1).map((p) => `<div class="sheet">${figure(p, prefix)}</div>`).join("\n")}
<div class="text">
${desc ? `<h2>Опис</h2>\n${md(desc)}` : ""}
${others.map((s) => md(s)).join("\n")}
<h2>Породично стабло (текст)</h2>
<div class="tree">${md(tree)}</div>
${notes ? `<h2>Напомене о читању</h2>\n${md(notes)}` : ""}
</div>
<div class="sheet diagram"><h2 class="screen">Дијаграм стабла</h2><img src="${prefix}dijagram.svg" alt="Дијаграм стабла ${esc(title)}"></div>
</section>`;
  writeFileSync(join(dir, "index.html"), page(title, html("")));
  return { t, dir: dirName, title, people: f.people.length, html: html(`${dirName}/`) };
}

const CSS = `body{font:15px/1.55 Georgia,'Times New Roman',serif;color:#2b2118;max-width:62rem;margin:2rem auto;padding:0 1.2rem}
h1{font-size:1.7rem;margin:0 0 .3rem}.no{display:block;font-size:.85rem;color:#8a7a66;letter-spacing:.08em;text-transform:uppercase}
h2{font-size:1.15rem;margin:1.8rem 0 .6rem;border-bottom:1px solid #d9cfc2;padding-bottom:.2rem}
.meta{color:#6d5f50;font-size:.9rem}figure{margin:0 0 1rem}figure img{width:100%;border:1px solid #d9cfc2}
figcaption{font-size:.8rem;color:#6d5f50}.tree ul{list-style:none;padding-left:1.2rem;border-left:1px solid #d9cfc2;margin:.1rem 0}
.tree>ul{padding-left:0;border:0}.tree li{margin:.15rem 0}.diagram{overflow-x:auto}.diagram img{max-width:none;display:block}
.house+.house{margin-top:3rem}.toc{columns:2}.toc li{margin:.2rem 0}
@page{size:A4 landscape;margin:1cm}
@media print{body{max-width:none;margin:0}.screen{display:none}h2{break-after:avoid}
.sheet,.text{break-before:page}.sheet{height:18.9cm;overflow:hidden;display:flex;flex-direction:column}
.sheet figure{flex:1;min-height:0;display:flex;flex-direction:column;margin:0}
.sheet figure img{flex:1;min-height:0;width:100%;object-fit:contain;border:0}
.diagram img{flex:1;min-height:0;width:100%;max-width:100%;object-fit:contain}}`;

const page = (title: string, body: string) =>
  `<!doctype html><html lang="sr-Cyrl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${CSS}</style></head><body>${body}</body></html>`;

(async () => {
  mkdirSync(OUT, { recursive: true });
  const houses: House[] = [];
  for (const t of TREES) {
    const h = await house(t);
    houses.push(h);
    console.log(`${t.n}. ${h.title}: ${h.people} особа, ${t.pages.length} стр.`);
  }
  const toc = `<h1>Лозе Сушице</h1><p class="meta">Крста Г. Крстић, <i>Сушица код Грачанице</i> (1998) — ${houses.length} породичних стабала, ${houses.reduce((s, h) => s + h.people, 0)} особа. Извезено ${new Date().toISOString().slice(0, 10)}.</p>
<ol class="toc">${houses.map((h) => `<li><a href="#${h.t.slug}">${esc(h.title)}</a> — ${h.people}</li>`).join("")}</ol>`;
  writeFileSync(join(OUT, "index.html"), page("Лозе Сушице", toc + houses.map((h) => h.html).join("\n")));
  if (existsSync(CHROME)) {
    execFileSync(CHROME, [
      "--headless",
      "--disable-gpu",
      "--no-pdf-header-footer",
      `--print-to-pdf=${join(OUT, "loze.pdf")}`,
      `file://${join(OUT, "index.html")}`,
    ], { stdio: "ignore" });
    console.log(join(OUT, "loze.pdf"));
  }
  console.log(join(OUT, "index.html"));
})();
