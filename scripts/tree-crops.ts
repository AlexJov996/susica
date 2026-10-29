// Upright, high-resolution crops of a tree's book pages for reading by eye.
//   pnpm tree:crops 16        → pdf-extract/trees/16/page-090.png (the whole scan, upright),
//                               page-090-L.png / -R.png (the two book pages), tree-090-L-r1c1.png … (2×2 per
//                               book page, 12% overlap)
//   pnpm tree:crops all
// The book is printed sideways in most scans; 270° puts it upright. Uses pdftoppm and sharp.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, renameSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { TREES, UPSIDE_DOWN, treeByNumber, type TreeRow } from "./trees-table";

const ROOT = process.cwd();
const PDF = join(ROOT, "knjige", "Susica.pdf");
const OUT = join(ROOT, "pdf-extract", "trees");
const DPI = 250;
const OVERLAP = 0.12;

export async function cropTree(t: TreeRow): Promise<string[]> {
  const dir = join(OUT, String(t.n));
  mkdirSync(dir, { recursive: true });
  const [cols, rows] = t.grid ?? [2, 2];
  const files: string[] = [];
  for (const p of t.pages) {
    const pp = String(p).padStart(3, "0");
    execFileSync("pdftoppm", ["-r", String(DPI), "-png", "-f", String(p), "-l", String(p), PDF, join(dir, "raw")]);
    const raw = readdirSync(dir).find((f) => f.startsWith("raw") && f.endsWith(".png"))!;
    const page = join(dir, `page-${pp}.png`);
    renameSync(join(dir, raw), join(dir, "raw.png"));
    // most scans are portrait with the book sideways (270° puts it upright); a few are already landscape
    const rawMeta = await sharp(join(dir, "raw.png")).metadata();
    const deg = (rawMeta.height ?? 0) > (rawMeta.width ?? 0) ? 270 : UPSIDE_DOWN.has(p) ? 180 : 0;
    await sharp(join(dir, "raw.png")).rotate(deg).toFile(page);
    const { width: W = 0, height: H = 0 } = await sharp(page).metadata();
    files.push(page);
    // the scan holds two book pages side by side
    for (const [side, x0] of [
      ["L", 0],
      ["R", Math.floor(W / 2)],
    ] as const) {
      const half = join(dir, `page-${pp}-${side}.png`);
      const hw = side === "L" ? Math.floor(W / 2) : W - x0;
      await sharp(page).extract({ left: x0, top: 0, width: hw, height: H }).toFile(half);
      files.push(half);
      const cw = Math.ceil(hw / cols);
      const ch = Math.ceil(H / rows);
      const ow = Math.round(cw * OVERLAP);
      const oh = Math.round(ch * OVERLAP);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const left = Math.max(0, c * cw - ow);
          const top = Math.max(0, r * ch - oh);
          const out = join(dir, `tree-${pp}-${side}-r${r + 1}c${c + 1}.png`);
          await sharp(half)
            .extract({ left, top, width: Math.min(hw - left, cw + 2 * ow), height: Math.min(H - top, ch + 2 * oh) })
            .toFile(out);
          files.push(out);
        }
      }
    }
  }
  execFileSync("rm", ["-f", join(dir, "raw.png")]);
  return files;
}

if (require.main === module) {
  const arg = process.argv[2];
  const list = arg === "all" ? TREES : [treeByNumber(Number(arg))].filter((t): t is TreeRow => !!t);
  if (!list.length) {
    console.error("usage: pnpm tree:crops <n>|all");
    process.exit(1);
  }
  (async () => {
    for (const t of list) {
      const files = await cropTree(t);
      console.log(`tree ${t.n} (${t.file}): ${files.length} files in pdf-extract/trees/${t.n}/`);
    }
  })();
}
