// Split each PDF-page PNG into LEFT (first book page) + RIGHT (second book page).
// Some pages are scanned upside down — pass them in INVERTED_PAGES to rotate 180°
// before splitting. Output: .cache/half-pages/p-NNN-{l,r}.png

import sharp from "sharp";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const PAGES_DIR = join(process.cwd(), ".cache", "pdf-pages");
const HALVES_DIR = join(process.cwd(), ".cache", "half-pages");

// PDF pages with inverted (180° rotated) scans. From user-provided breakdown.
const INVERTED_PAGES = new Set<number>([78, 79, 94, 95, 97]);

async function main() {
  if (!existsSync(PAGES_DIR)) {
    console.error(`❌ ${PAGES_DIR} missing; run scripts/pdf-to-images.ts first`);
    process.exit(1);
  }
  mkdirSync(HALVES_DIR, { recursive: true });

  const files = readdirSync(PAGES_DIR)
    .filter((f) => /^p-\d{3}\.png$/.test(f))
    .sort();
  console.log(`📄 Splitting ${files.length} pages → halves`);

  let made = 0;
  for (const file of files) {
    const m = file.match(/^p-(\d{3})\.png$/);
    if (!m) continue;
    const pageNum = parseInt(m[1], 10);
    const inverted = INVERTED_PAGES.has(pageNum);
    const inPath = join(PAGES_DIR, file);
    const padded = m[1];
    const leftPath = join(HALVES_DIR, `p-${padded}-l.png`);
    const rightPath = join(HALVES_DIR, `p-${padded}-r.png`);

    if (existsSync(leftPath) && existsSync(rightPath)) continue;

    let pipeline = sharp(inPath);
    if (inverted) pipeline = pipeline.rotate(180);
    const meta = await pipeline.metadata();
    const W = meta.width ?? 0;
    const H = meta.height ?? 0;
    const halfW = Math.floor(W / 2);

    // Re-create pipeline because metadata() consumed the stream
    const baseImg = inverted ? sharp(inPath).rotate(180) : sharp(inPath);
    await baseImg
      .clone()
      .extract({ left: 0, top: 0, width: halfW, height: H })
      .toFile(leftPath);
    await baseImg
      .clone()
      .extract({ left: halfW, top: 0, width: W - halfW, height: H })
      .toFile(rightPath);

    made++;
    if (made % 10 === 0) console.log(`  …${made} pages split`);
  }
  console.log(`✓ Done. Output: ${HALVES_DIR}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
