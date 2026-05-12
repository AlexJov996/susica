// Convert PDF pages → PNG via pdftoppm. Idempotent: skips existing.
// Usage: pnpm tsx scripts/pdf-to-images.ts [startPage] [endPage]

import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const PDF = join(process.cwd(), "Susica.pdf");
const OUT_DIR = join(process.cwd(), ".cache", "pdf-pages");
const DPI = 250;

const START = parseInt(process.argv[2] ?? "60", 10);
const END = parseInt(process.argv[3] ?? "109", 10);

function pageFile(n: number) {
  return join(OUT_DIR, `p-${String(n).padStart(3, "0")}.png`);
}

async function main() {
  if (!existsSync(PDF)) {
    console.error(`❌ ${PDF} not found`);
    process.exit(1);
  }
  mkdirSync(OUT_DIR, { recursive: true });

  console.log(`📄 Converting pages ${START}-${END} at ${DPI} DPI → ${OUT_DIR}\n`);

  let made = 0;
  let skipped = 0;

  for (let p = START; p <= END; p++) {
    if (existsSync(pageFile(p))) {
      skipped++;
      continue;
    }
    const padded = String(p).padStart(3, "0");
    const prefix = join(OUT_DIR, `p-${padded}-tmp`);
    try {
      execSync(`pdftoppm -r ${DPI} -png -f ${p} -l ${p} "${PDF}" "${prefix}"`, { stdio: "ignore" });
      // pdftoppm names it prefix-1.png — rename
      const tmpName = readdirSync(OUT_DIR).find((f) => f.startsWith(`p-${padded}-tmp`));
      if (!tmpName) {
        console.error(`  ✗ ${p}: no output produced`);
        continue;
      }
      execSync(`mv "${join(OUT_DIR, tmpName)}" "${pageFile(p)}"`);
      made++;
      if (made % 5 === 0) console.log(`  …${made} pages converted`);
    } catch (err) {
      console.error(`  ✗ ${p}: ${err}`);
    }
  }

  console.log(`\n✓ Made ${made}, skipped ${skipped}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
