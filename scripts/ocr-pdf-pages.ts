// OCR every half-page PNG via Gemini 2.5 vision and save as markdown.
// Idempotent: skips half-pages that already have an output file.
// Usage:  GEMINI_API_KEY=... pnpm tsx scripts/ocr-pdf-pages.ts [--from N] [--to M] [--concurrency K]

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

function loadDotEnv() {
  try {
    const raw = readFileSync(join(process.cwd(), ".env"), "utf-8");
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*"?([^"\n]*)"?\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
    }
  } catch {}
}
loadDotEnv();

const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) {
  console.error("❌ GEMINI_API_KEY not set");
  process.exit(1);
}

const MODEL = "gemini-2.5-flash";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

const RASTER_DIR = join(process.cwd(), "pdf-extract", "raster");
const TEXT_DIR = join(process.cwd(), "pdf-extract", "text");
mkdirSync(TEXT_DIR, { recursive: true });

const args = process.argv.slice(2);
function argVal(name: string, def: number): number {
  const idx = args.indexOf(name);
  if (idx === -1 || idx + 1 >= args.length) return def;
  return Number(args[idx + 1]);
}
const FROM = argVal("--from", 1);
const TO = argVal("--to", 109);
const CONCURRENCY = argVal("--concurrency", 4);

const OCR_PROMPT = `You are transcribing one half of a scanned page from a Serbian Cyrillic book titled "Сушица код Грачанице" by Крста Г. Крстић (Belgrade, 1998). This is a single book page (left or right half of an A4 spread) — text is in Serbian Cyrillic with some Latin loan-words.

TRANSCRIBE the text EXACTLY as it appears. Preserve:
- All Serbian Cyrillic diacritics (ћ, ђ, ј, љ, њ, џ, ш, ч).
- Paragraph breaks.
- Bold/italic if visible (use markdown ** and *).
- Headings — render as markdown H3 (###) for biographical entry titles like "КРСТИЋ ИВАН (НАДИМАК)", H2 (##) for section titles like "5.1 РАЈКОВЧАНИ", H1 (#) for major part titles like "5. ПЕТИ ДЕО - СТАНОВНИЦИ СУШИЦЕ".
- Tables — render as proper markdown tables.
- Page-number footers (e.g., "126") — at bottom, render as: \`<!-- book_page: 126 -->\`
- Running headers at top (e.g., "5. ПЕТИ ДЕО - СТАНОВНИЦИ СУШИЦЕ" or "ХРОНИКА СЕЛА СУШИЦЕ") — SKIP these, do not transcribe.

For FIGURES (photos, hand-drawn family trees, illustrations):
- Insert a marker on its own line: \`<!-- FIGURE: type=photo|tree|table|illustration, caption="...", bbox_estimate="x%,y%,w%,h%" -->\`
- type=photo for portraits/scenes
- type=tree for hand-drawn family tree diagrams
- type=illustration for other graphics
- bbox_estimate uses percentages of THIS half-page image (e.g., "20%,30%,40%,35%" = left 20%, top 30%, width 40%, height 35%)

If the page is mostly empty / blank / a divider, output just: \`<!-- blank or near-blank page -->\`

Output ONLY the markdown content. No preamble, no explanation, no code fences. Start directly with the first content of the page.`;

interface GenerateResponse {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  error?: { message: string; code: number };
}

async function ocrHalfPage(pngPath: string, label: string): Promise<string | null> {
  const buf = readFileSync(pngPath);
  const meta = await sharp(buf).metadata();
  let inputBuf: Buffer = buf;
  // Gemini accepts large PNGs but to be safe and fast, resize if width > 1800
  if ((meta.width ?? 0) > 1800) {
    inputBuf = await sharp(buf).resize({ width: 1800 }).png().toBuffer();
  }
  const b64 = inputBuf.toString("base64");

  const body = {
    contents: [
      {
        role: "user",
        parts: [
          { text: OCR_PROMPT },
          { inlineData: { mimeType: "image/png", data: b64 } },
        ],
      },
    ],
    generationConfig: { temperature: 0.1, maxOutputTokens: 8192 },
  };

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(`${API_URL}?key=${API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.status === 429) {
        const wait = 8 * attempt;
        console.warn(`  ${label} 429 rate-limited, sleeping ${wait}s (attempt ${attempt})`);
        await new Promise(r => setTimeout(r, wait * 1000));
        continue;
      }
      if (!res.ok) {
        const text = await res.text();
        console.error(`  ${label} HTTP ${res.status}: ${text.slice(0, 200)}`);
        if (attempt < 3) {
          await new Promise(r => setTimeout(r, 3000));
          continue;
        }
        return null;
      }
      const data = (await res.json()) as GenerateResponse;
      if (data.error) {
        console.error(`  ${label} API error: ${data.error.message}`);
        return null;
      }
      const text = data.candidates?.[0]?.content?.parts?.map(p => p.text ?? "").join("") ?? "";
      return text.trim();
    } catch (err) {
      console.error(`  ${label} fetch error attempt ${attempt}: ${err}`);
      if (attempt < 3) await new Promise(r => setTimeout(r, 3000));
    }
  }
  return null;
}

async function ensureHalves(pageNum: number): Promise<boolean> {
  const num = String(pageNum).padStart(3, "0");
  // pdftoppm output may be page-N or page-NN or page-NNN — normalize
  const candidates = [`page-${num}.png`, `page-${pageNum}.png`, `page-${String(pageNum).padStart(2,'0')}.png`];
  let src: string | null = null;
  for (const c of candidates) {
    if (existsSync(join(RASTER_DIR, c))) { src = join(RASTER_DIR, c); break; }
  }
  if (!src) {
    // Maybe pdftoppm uses page-001 padding with -%03d which is default behavior
    const files = readdirSync(RASTER_DIR).filter(f => f.match(new RegExp(`^page-0*${pageNum}\\.png$`)));
    if (files.length > 0) src = join(RASTER_DIR, files[0]);
  }
  if (!src) return false;
  const dstL = join(RASTER_DIR, `page-${num}-L.png`);
  const dstR = join(RASTER_DIR, `page-${num}-R.png`);
  if (existsSync(dstL) && existsSync(dstR)) return true;
  const meta = await sharp(src).metadata();
  const w = meta.width!;
  const h = meta.height!;
  const halfW = Math.floor(w / 2);
  await sharp(src).extract({ left: 0, top: 0, width: halfW, height: h }).toFile(dstL);
  await sharp(src).extract({ left: halfW, top: 0, width: w - halfW, height: h }).toFile(dstR);
  return true;
}

async function processPage(pageNum: number) {
  const num = String(pageNum).padStart(3, "0");
  const ok = await ensureHalves(pageNum);
  if (!ok) {
    console.error(`  page ${num}: source PNG not found in ${RASTER_DIR}`);
    return;
  }
  for (const side of ["L", "R"] as const) {
    const out = join(TEXT_DIR, `page-${num}-${side}.md`);
    if (existsSync(out)) continue;
    const src = join(RASTER_DIR, `page-${num}-${side}.png`);
    const label = `${num}-${side}`;
    const t0 = Date.now();
    const text = await ocrHalfPage(src, label);
    if (text === null) {
      console.error(`  ${label} FAILED — skipping`);
      continue;
    }
    const front = `---\npdf_page: ${pageNum}\nhalf: ${side}\nocr_model: ${MODEL}\nocr_at: ${new Date().toISOString()}\n---\n\n`;
    writeFileSync(out, front + text + "\n");
    console.log(`  ✓ ${label}  (${Date.now() - t0}ms, ${text.length} chars)`);
  }
}

async function pool<T>(items: T[], n: number, fn: (item: T) => Promise<void>) {
  const queue = items.slice();
  const workers: Promise<void>[] = [];
  for (let i = 0; i < n; i++) {
    workers.push((async () => {
      while (queue.length > 0) {
        const item = queue.shift();
        if (item === undefined) break;
        await fn(item);
      }
    })());
  }
  await Promise.all(workers);
}

async function main() {
  const pages = Array.from({ length: TO - FROM + 1 }, (_, i) => FROM + i);
  console.log(`OCR pages ${FROM}..${TO} (${pages.length} pages = ${pages.length * 2} halves), concurrency=${CONCURRENCY}`);
  const t0 = Date.now();
  await pool(pages, CONCURRENCY, processPage);
  const dt = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`done in ${dt}s`);
}

main().catch(e => { console.error(e); process.exit(1); });
