// Page images of „Записи о српским породицама из Добротина и Сушице“ (Београд 2024) for reading by eye.
//   pnpm zapisi:pages   → pdf-extract/zapisi/scan-NNN.png (the whole phone scan, JPEG-sized PNG)
//                          scan-NNN-L.png / -R.png (left and right book page, 8% overlap at the gutter)
// knjige/Zapisi.pdf is the five phone scans joined in order (pdfunite); it is gitignored like Susica.pdf.
// Scan 1 is the cover (portrait, one page); every other scan is an open spread of two book pages.
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const PDF = join(ROOT, "knjige", "Zapisi.pdf");
const OUT = join(ROOT, "pdf-extract", "zapisi");
const DPI = 110; // the phone scans are ~1800 pt wide, so this gives ~2700 px per spread
const OVERLAP = 0.08;

(async () => {
  mkdirSync(OUT, { recursive: true });
  const pages = Number(/Pages:\s+(\d+)/.exec(execFileSync("pdfinfo", [PDF]).toString())![1]);
  for (let p = 1; p <= pages; p++) {
    const pp = String(p).padStart(3, "0");
    const raw = join(OUT, "raw");
    execFileSync("pdftoppm", ["-r", String(DPI), "-png", "-singlefile", "-f", String(p), "-l", String(p), PDF, raw]);
    const scan = join(OUT, `scan-${pp}.png`);
    await sharp(`${raw}.png`).toFile(scan);
    rmSync(`${raw}.png`);
    const { width: W = 0, height: H = 0 } = await sharp(scan).metadata();
    if (W > H) {
      const half = Math.floor(W / 2);
      const pad = Math.floor(W * OVERLAP / 2);
      await sharp(scan).extract({ left: 0, top: 0, width: half + pad, height: H }).toFile(join(OUT, `scan-${pp}-L.png`));
      await sharp(scan).extract({ left: half - pad, top: 0, width: W - half + pad, height: H }).toFile(join(OUT, `scan-${pp}-R.png`));
    }
    process.stdout.write(`${pp} `);
  }
  console.log(`\n${pages} scans → ${OUT}`);
})();
