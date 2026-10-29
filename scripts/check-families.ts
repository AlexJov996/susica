// pnpm check:families — the count gate over every house in the tree table. Exits 1 on any error.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { checkFamily } from "../lib/parser/checkFamily";
import { NEW_FILES, TREES } from "./trees-table";

let failed = 0;
let skipped = 0;
for (const t of TREES) {
  const path = join(process.cwd(), "wiki", "families", `${t.file}.md`);
  if (!existsSync(path)) {
    if (NEW_FILES.has(t.file)) {
      skipped++;
      console.log(`${String(t.n).padStart(2)} ${t.slug}: not written yet`);
      continue;
    }
    failed++;
    console.log(`${String(t.n).padStart(2)} ${t.slug}: FILE MISSING`);
    continue;
  }
  const r = checkFamily(`${t.file}.md`, readFileSync(path, "utf-8"), t);
  if (r.status === "skipped") {
    skipped++;
    console.log(`${String(t.n).padStart(2)} ${t.slug}: not re-read yet (${r.count})`);
  } else if (r.status === "ok") {
    console.log(`${String(t.n).padStart(2)} ${t.slug}: ok (${r.count})`);
  } else {
    failed++;
    console.log(`${String(t.n).padStart(2)} ${t.slug}: ${r.errors.length} error(s)`);
    for (const e of r.errors) console.log(`     ${e}`);
  }
}
console.log(`check-families: ${TREES.length} houses, ${TREES.length - failed - skipped} ok, ${skipped} skipped, ${failed} failed`);
process.exit(failed ? 1 : 0);
