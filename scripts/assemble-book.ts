// Concatenate all per-half markdown files, extract figures, build HTML, render PDF.
// Usage:  pnpm tsx scripts/assemble-book.ts

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { execSync } from "node:child_process";
import sharp from "sharp";
import matter from "gray-matter";
import { marked } from "marked";

const ROOT = process.cwd();
const TEXT_DIR = join(ROOT, "pdf-extract", "text");
const RASTER_DIR = join(ROOT, "pdf-extract", "raster");
const IMAGES_DIR = join(ROOT, "pdf-extract", "images");
const OUT_HTML = join(ROOT, "pdf-extract", "book.html");
const OUT_PDF = join(ROOT, "pdf-extract", "Susica-reprint.pdf");

mkdirSync(IMAGES_DIR, { recursive: true });

interface PageDoc { page: number; side: "L" | "R"; markdown: string; }

// Identify pages that are landscape-rotated tree spreads (trees on BOTH halves).
// For these, we embed the full PDF page rotated 90° rather than two half-crops.
function findLandscapeTreePages(): Set<number> {
  const result = new Set<number>();
  const files = readdirSync(TEXT_DIR).filter(f => f.match(/^page-\d{3}-[LR]\.md$/));
  const byPage = new Map<number, { L: boolean; R: boolean }>();
  for (const f of files) {
    const m = f.match(/^page-(\d{3})-([LR])\.md$/);
    if (!m) continue;
    const page = Number(m[1]);
    const side = m[2] as "L" | "R";
    const md = readFileSync(join(TEXT_DIR, f), "utf-8");
    const hasTree = /type=tree/.test(md);
    if (!byPage.has(page)) byPage.set(page, { L: false, R: false });
    byPage.get(page)![side] = hasTree;
  }
  for (const [page, halves] of byPage) {
    if (halves.L && halves.R) result.add(page);
  }
  return result;
}

// Crop and rotate a full PDF page raster for landscape tree spreads.
async function extractLandscapeTreeSpread(pdfPage: number): Promise<string | null> {
  const num = String(pdfPage).padStart(3, "0");
  const src = join(RASTER_DIR, `page-${num}.png`);
  if (!existsSync(src)) return null;
  const outName = `tree-spread-${num}.webp`;
  const out = join(IMAGES_DIR, outName);
  // Rotate 90° clockwise so the previously-landscape content becomes portrait-ish wide.
  // Resize to max 1600 wide for size control.
  await sharp(src).rotate(-90).resize({ width: 1800, withoutEnlargement: true }).webp({ quality: 78 }).toFile(out);
  return outName;
}

function loadAllPages(): PageDoc[] {
  const files = readdirSync(TEXT_DIR)
    .filter(f => f.match(/^page-\d{3}-[LR]\.md$/))
    .sort();
  const docs: PageDoc[] = [];
  for (const f of files) {
    const raw = readFileSync(join(TEXT_DIR, f), "utf-8");
    const { content, data } = matter(raw);
    const page = data.pdf_page as number;
    // Skip OCR text for PDF pages 1-3 (cover, title verso, copyright/library)
    // — we render a custom title page + colophon in HTML.
    if (page <= 3) continue;
    docs.push({
      page,
      side: data.half as "L" | "R",
      markdown: content.trim(),
    });
  }
  return docs;
}

// Extract a single figure from a half-page PNG by bbox-percentage.
async function extractFigure(
  pdfPage: number,
  side: "L" | "R",
  idx: number,
  bbox: { x: number; y: number; w: number; h: number },
): Promise<string | null> {
  const num = String(pdfPage).padStart(3, "0");
  const src = join(RASTER_DIR, `page-${num}-${side}.png`);
  if (!existsSync(src)) return null;
  const meta = await sharp(src).metadata();
  const W = meta.width!, H = meta.height!;
  const left = Math.max(0, Math.floor((bbox.x / 100) * W));
  const top = Math.max(0, Math.floor((bbox.y / 100) * H));
  const width = Math.min(W - left, Math.floor((bbox.w / 100) * W));
  const height = Math.min(H - top, Math.floor((bbox.h / 100) * H));
  if (width < 50 || height < 50) return null;
  const outName = `figure-${num}${side}-${idx}.webp`;
  const out = join(IMAGES_DIR, outName);
  const MAX_W = 1400;
  let pipeline = sharp(src).extract({ left, top, width, height });
  if (width > MAX_W) pipeline = pipeline.resize({ width: MAX_W });
  await pipeline.webp({ quality: 78 }).toFile(out);
  return outName;
}

// Replace FIGURE markers in markdown with HTML <figure> tags.
// Marker format: <!-- FIGURE: type=photo|tree|table|illustration, caption="...", bbox_estimate="x%,y%,w%,h%" -->
async function processFigures(doc: PageDoc): Promise<string> {
  const re = /<!--\s*FIGURE:\s*([^>]*?)-->/g;
  let out = doc.markdown;
  let m: RegExpExecArray | null;
  const replacements: Array<{ orig: string; html: string }> = [];
  let idx = 0;
  while ((m = re.exec(doc.markdown)) !== null) {
    const attrs = m[1];
    const typeMatch = attrs.match(/type=([a-z]+)/);
    const captionMatch = attrs.match(/caption="([^"]*)"/);
    const bboxMatch = attrs.match(/bbox_estimate="([^"]*)"/);
    const type = typeMatch?.[1] ?? "figure";
    const caption = captionMatch?.[1] ?? "";

    let imgHtml = "";
    if (bboxMatch) {
      const parts = bboxMatch[1].replace(/%/g, "").split(",").map(s => Number(s.trim()));
      if (parts.length === 4 && parts.every(n => Number.isFinite(n))) {
        const filename = await extractFigure(doc.page, doc.side, idx, { x: parts[0], y: parts[1], w: parts[2], h: parts[3] });
        if (filename) {
          imgHtml = `<img src="images/${filename}" alt="${caption}">`;
        }
      }
    }
    const figClass = type === "tree" ? "figure-tree" : type === "table" ? "figure-table" : "figure-photo";
    const html = `<figure class="${figClass}">${imgHtml}${caption ? `<figcaption>${caption}</figcaption>` : ""}</figure>`;
    replacements.push({ orig: m[0], html });
    idx++;
  }
  for (const r of replacements) out = out.replace(r.orig, `<!--FIGHTML-->${r.html}<!--FIGHTMLEND-->`);
  return out;
}

function buildHtml(pages: Array<{ page: number; side: "L" | "R"; markdownProcessed: string }>): string {
  // Configure marked
  marked.setOptions({ gfm: true, breaks: false });

  let body = "";
  let lastH1 = "";

  for (const p of pages) {
    let md = p.markdownProcessed;
    // marked will escape our FIGHTML markers; protect them by extracting first
    const figs: string[] = [];
    md = md.replace(/<!--FIGHTML-->([\s\S]*?)<!--FIGHTMLEND-->/g, (_, h) => {
      figs.push(h);
      return `@@FIG${figs.length - 1}@@`;
    });
    // Also protect <!-- book_page: N --> markers
    md = md.replace(/<!--\s*book_page:\s*(\d+)\s*-->/g, (_, n) => `\n\n<div class="book-page">— стр. ${n} —</div>\n\n`);
    md = md.replace(/<!--\s*blank.*?-->/g, "");

    // Handle FIGURE-SPREAD markers (full-page landscape tree spreads)
    md = md.replace(/<!--\s*FIGURE-SPREAD:\s*ref="([^"]+)"\s*caption="([^"]*)"\s*-->/g,
      (_, ref, caption) => {
        const idx = figs.length;
        figs.push(`<figure class="figure-spread"><img src="images/${ref}" alt="${caption}"><figcaption>${caption}</figcaption></figure>`);
        return `@@FIG${idx}@@`;
      });

    let html = marked.parse(md) as string;
    // Unwrap any <p>@@FIG…@@</p> wrappers so figures can use page-break correctly.
    html = html.replace(/<p>(\s*@@FIG\d+@@\s*)<\/p>/g, "$1");
    // Restore figures
    html = html.replace(/@@FIG(\d+)@@/g, (_, i) => figs[Number(i)] ?? "");
    body += html + "\n";
  }

  return `<!DOCTYPE html>
<html lang="sr-Cyrl">
<head>
<meta charset="UTF-8">
<title>Сушица код Грачанице — Крста Г. Крстић</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&family=Inter:wght@400;500;600&display=swap&subset=cyrillic,cyrillic-ext,latin" rel="stylesheet">
<style>
  @page { size: A4; margin: 25mm 22mm 24mm 22mm; }
  html, body { margin: 0; padding: 0; }
  body {
    font-family: 'Cormorant Garamond', 'Times New Roman', serif;
    font-size: 11.5pt;
    line-height: 1.45;
    color: #1a1a1a;
    text-rendering: optimizeLegibility;
    font-feature-settings: "kern", "liga", "onum";
  }
  /* Title page */
  .title-page { page-break-after: always; text-align: center; padding-top: 28mm; }
  .title-page .imprint { font-family: 'Inter', sans-serif; font-size: 9pt; letter-spacing: 0.1em; text-transform: uppercase; color: #6a5b48; margin-bottom: 16mm; }
  .title-page h1 { font-family: 'Cormorant Garamond', serif; font-weight: 600; font-size: 40pt; letter-spacing: 0.03em; line-height: 1.1; margin: 0 0 12mm; color: #2b1c0e; page-break-before: avoid; border-bottom: none; padding-bottom: 0; }
  .title-page .subtitle { font-style: italic; font-weight: 500; font-size: 16pt; color: #4a3a26; margin-bottom: 22mm; }
  .title-page .author { font-family: 'Inter', sans-serif; font-size: 11pt; letter-spacing: 0.08em; text-transform: uppercase; color: #2b1c0e; }
  .title-page .imprint-bottom { position: absolute; bottom: 30mm; left: 0; right: 0; font-family: 'Inter', sans-serif; font-size: 8.5pt; color: #6a5b48; letter-spacing: 0.06em; }

  h1 { font-family: 'Cormorant Garamond', serif; font-weight: 700; font-size: 22pt; letter-spacing: 0.06em; text-align: center; border-bottom: 1.5pt solid #6a5b48; padding-bottom: 4mm; margin: 14mm 0 8mm; color: #2b1c0e; page-break-before: always; }
  h2 { font-family: 'Cormorant Garamond', serif; font-weight: 600; font-size: 17pt; text-align: center; margin: 10mm 0 5mm; color: #2b1c0e; letter-spacing: 0.04em; }
  h3 { font-family: 'Cormorant Garamond', serif; font-weight: 600; font-size: 13pt; margin: 8mm 0 3mm; color: #2b1c0e; text-decoration: underline; text-underline-offset: 2pt; text-decoration-thickness: 0.4pt; }
  h4 { font-family: 'Inter', sans-serif; font-weight: 600; font-size: 10.5pt; letter-spacing: 0.04em; text-transform: uppercase; margin: 6mm 0 3mm; color: #3a2a18; }
  p { margin: 0 0 3mm; text-align: justify; hyphens: auto; text-indent: 5mm; }
  h1 + p, h2 + p, h3 + p, h4 + p, table + p, figure + p, .book-page + p, ul + p, ol + p { text-indent: 0; }
  ul, ol { margin: 0 0 4mm 10mm; padding: 0; }
  li { margin: 1mm 0; }

  table { border-collapse: collapse; width: 100%; font-family: 'Inter', sans-serif; font-size: 9pt; margin: 4mm 0 6mm; page-break-inside: avoid; }
  th, td { border: 0.4pt solid #8a7556; padding: 1.5mm 2mm; vertical-align: middle; }
  th { background: #f3ebd9; font-weight: 600; color: #2b1c0e; }

  figure { margin: 5mm auto; text-align: center; page-break-inside: avoid; max-width: 130mm; }
  figure img { max-width: 100%; max-height: 110mm; height: auto; width: auto; border: 0.4pt solid #6a5b48; box-shadow: 0 0.5mm 1.5mm rgba(0,0,0,0.18); }
  figure.figure-tree img { max-height: 150mm; }
  figure.figure-spread { break-before: page; break-after: page; page-break-before: always; page-break-after: always; max-width: 100%; margin: 0 auto; text-align: center; }
  figure.figure-spread img { max-width: 100%; width: 100%; height: auto; max-height: 245mm; object-fit: contain; }
  figure.figure-spread figcaption { font-family: 'Inter', sans-serif; font-size: 9pt; color: #5a4a32; margin-top: 3mm; }
  figcaption { font-family: 'Inter', sans-serif; font-size: 8.5pt; font-style: italic; color: #5a4a32; margin-top: 2mm; }

  .book-page { font-family: 'Inter', sans-serif; font-size: 8pt; color: #b09870; text-align: center; letter-spacing: 0.1em; margin: 6mm 0 4mm; border-top: 0.3pt dashed #c8b896; padding-top: 2mm; text-indent: 0; }

  blockquote { font-family: 'Inter', sans-serif; font-size: 8.5pt; font-style: italic; background: #fdf4e7; border-left: 2pt solid #c08a45; padding: 2mm 3mm; margin: 3mm 0 4mm; color: #6a4a24; text-indent: 0; }

  /* Front-matter colophon */
  .colophon-page { page-break-before: always; padding-top: 20mm; }
  .colophon-page h1 { font-size: 18pt; page-break-before: avoid; }
  .colophon-page p { text-indent: 0; margin-bottom: 4mm; font-family: 'Inter', sans-serif; font-size: 10pt; line-height: 1.5; }
</style>
</head>
<body>

<section class="title-page">
  <div class="imprint">Хроника села Сушице</div>
  <h1>СУШИЦА<br>КОД ГРАЧАНИЦЕ</h1>
  <div class="subtitle">Историјско-етнографска монографија</div>
  <div class="author">Крста Г. Крстић</div>
  <div class="imprint-bottom">Београд 1998 · ре-типографско издање 2026</div>
</section>

<section class="colophon-page">
<h1>О овом издању</h1>
<p>Ово ре-типографско издање обнавља монографију <em>Сушица код Грачанице</em> Крсте Г. Крстића (Београд, 1998) у савременој дигиталној типографији уз сачуване фотографије из оригиналне књиге.</p>
<p>Текст је дигитализован машинским визуелним препознавањем са скенираног отиска оригинала уз делимичну ручну корекцију. Заглавља, имена, датуми и табеле прочитани су са високим повјерењем. У местима где машинска обрада није могла поуздано препознати реч, сачуван је најближи могући транскрипт. Препоручује се корисницима да за озбиљне историјске или генеалошке навода унакрсно провере оригинал.</p>
<p>Фотографије, табеле постављене као оригинални скен, и хан-цртани породични родослови су исечени директно из скениране оригиналне књиге и уметнути у нови распоред. Дугмад текстуални садржај поново је сложен у Cormorant Garamond (српски ћирилични пресек) и Inter (за табеле и техничке наслове).</p>
<p style="font-style:italic; color:#6a5b48; font-size:9pt; margin-top:8mm;">Сва ауторска права остају са изворним аутором и његовим наследницима. Ово издање је направљено као лично архивско репроиздање.</p>
</section>

${body}

</body>
</html>
`;
}

async function main() {
  console.log("loading per-half markdown files…");
  const docs = loadAllPages();
  console.log(`  ${docs.length} half-pages loaded`);

  const landscapePages = process.env.SKIP_SPREADS ? new Set<number>() : findLandscapeTreePages();
  console.log(`  ${landscapePages.size} landscape tree-spread pages detected`);

  console.log("processing figures (cropping from raster sources)…");
  const processed: Array<{ page: number; side: "L" | "R"; markdownProcessed: string }> = [];
  const landscapeEmitted = new Set<number>();
  for (const d of docs) {
    let md = d.markdown;
    if (landscapePages.has(d.page)) {
      // Strip per-half FIGURE markers — we'll emit one full-page spread instead.
      md = md.replace(/<!--\s*FIGURE:[^>]*?-->/g, "");
      // On the L half only, prepend the full-spread image.
      if (d.side === "L" && !landscapeEmitted.has(d.page)) {
        const name = await extractLandscapeTreeSpread(d.page);
        if (name) {
          md = `<!-- FIGURE-SPREAD: ref="${name}" caption="Породично стабло (страница ${d.page})" -->\n\n` + md;
          landscapeEmitted.add(d.page);
        }
      }
    }
    const doc = { ...d, markdown: md };
    const processedMd = await processFigures(doc);
    processed.push({ page: d.page, side: d.side, markdownProcessed: processedMd });
  }
  console.log(`  ${processed.length} pages processed`);

  console.log("rendering HTML…");
  const html = buildHtml(processed);
  writeFileSync(OUT_HTML, html);
  console.log(`  wrote ${OUT_HTML}  (${(html.length / 1024).toFixed(1)} KB)`);

  console.log("rendering PDF via Chrome headless (split-render to avoid Chrome's content limit)…");
  await renderSplit(html);
  console.log(`  wrote ${OUT_PDF}`);
}

async function renderSplit(html: string): Promise<void> {
  const chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  // Split HTML at the deepest <body> child boundary close to the middle.
  // Chrome silently drops content past ~64 pages with many images, so render the book in two halves.
  const splitMarker = "<!-- SPLIT-HERE -->";
  const bodyOpen = html.indexOf("<body>");
  const bodyEnd = html.lastIndexOf("</body>");
  if (bodyOpen === -1 || bodyEnd === -1) throw new Error("malformed HTML");

  // Find a clean boundary near the middle: prefer a heading or page-break boundary.
  const middle = Math.floor((bodyOpen + bodyEnd) / 2);
  let splitIdx = html.indexOf("<h1>5. ПЕТИ ДЕО", bodyOpen);
  if (splitIdx === -1 || splitIdx >= bodyEnd) splitIdx = middle;

  const headEnd = html.indexOf("</head>") + "</head>".length;
  const headHtml = html.slice(0, headEnd);
  const bodyStart = html.indexOf("<body>");
  const bodyContent1 = html.slice(bodyStart + "<body>".length, splitIdx);
  const bodyContent2 = html.slice(splitIdx, bodyEnd);

  const part1 = `${headHtml}<body>${bodyContent1}</body></html>`;
  const part2 = `${headHtml}<body>${bodyContent2}</body></html>`;

  const p1 = OUT_HTML.replace(/\.html$/, ".part1.html");
  const p2 = OUT_HTML.replace(/\.html$/, ".part2.html");
  const pdf1 = OUT_PDF.replace(/\.pdf$/, ".part1.pdf");
  const pdf2 = OUT_PDF.replace(/\.pdf$/, ".part2.pdf");
  writeFileSync(p1, part1);
  writeFileSync(p2, part2);

  for (const [src, out] of [[p1, pdf1], [p2, pdf2]] as const) {
    execSync(
      `"${chrome}" --headless=new --disable-gpu --no-pdf-header-footer --print-to-pdf="${out}" --print-to-pdf-no-header --virtual-time-budget=60000 "file://${src}" 2>/dev/null`,
      { stdio: "inherit" },
    );
  }

  // Merge with pdfunite
  execSync(`pdfunite "${pdf1}" "${pdf2}" "${OUT_PDF}"`, { stdio: "inherit" });
}

main().catch(e => { console.error(e); process.exit(1); });
