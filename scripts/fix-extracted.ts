import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const DIR = join(process.cwd(), "data", "extracted");
const files = readdirSync(DIR).filter((f) => f.endsWith(".json")).sort();

let fixed = 0;
let bad = 0;
for (const file of files) {
  const path = join(DIR, file);
  const data = JSON.parse(readFileSync(path, "utf-8"));
  let changed = false;
  if (typeof data.families === "string") {
    try {
      data.families = JSON.parse(data.families);
      changed = true;
    } catch (err) {
      console.error(`✗ ${file}: cannot parse families string`, err);
      bad++;
      continue;
    }
  }
  if (typeof data.tables === "string") {
    try {
      data.tables = JSON.parse(data.tables);
      changed = true;
    } catch {}
  }
  if (changed) {
    writeFileSync(path, JSON.stringify(data, null, 2));
    fixed++;
    console.log(`✓ fixed ${file}`);
  }
}
console.log(`\nFixed ${fixed}, bad ${bad}`);
