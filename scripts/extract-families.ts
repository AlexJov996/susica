// Per-family extraction using Claude Opus 4.7 over precise half-page ranges.
// Each range contains exactly ONE family (tree diagram + descriptive prose).
// Output: data/families-claude/family-NN.json

import Anthropic from "@anthropic-ai/sdk";
import sharp from "sharp";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { FAMILY_RANGES, FamilyRange } from "./family-ranges";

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

if (!process.env.ANTHROPIC_API_KEY) {
  console.error("❌ ANTHROPIC_API_KEY missing in .env");
  process.exit(1);
}

const client = new Anthropic();
const MODEL = process.env.CLAUDE_MODEL ?? "claude-opus-4-7";
const HALVES_DIR = join(process.cwd(), ".cache", "half-pages");
const OUT_DIR = join(process.cwd(), "data", "families-claude");

// 5MB limit is on base64-encoded size; base64 grows raw by 4/3.
// Cap raw at ~3.7MB to leave margin.
const MAX_BYTES = 3_700_000;

async function loadHalfPage(halfId: string): Promise<{
  data: string;
  mediaType: "image/jpeg" | "image/png";
}> {
  const m = halfId.match(/^(\d{2,3})([lr])$/);
  if (!m) throw new Error(`bad half id: ${halfId}`);
  const padded = m[1].padStart(3, "0");
  const side = m[2];
  const path = join(HALVES_DIR, `p-${padded}-${side}.png`);
  if (!existsSync(path)) throw new Error(`missing half-page: ${path}`);
  const raw = readFileSync(path);
  if (raw.length <= MAX_BYTES) {
    return { data: raw.toString("base64"), mediaType: "image/png" };
  }
  let width = 1600;
  for (let attempt = 0; attempt < 5; attempt++) {
    const jpeg = await sharp(raw)
      .resize({ width, withoutEnlargement: true })
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer();
    if (jpeg.length <= MAX_BYTES) {
      return { data: jpeg.toString("base64"), mediaType: "image/jpeg" };
    }
    width = Math.floor(width * 0.85);
  }
  throw new Error(`cannot get ${halfId} under ${MAX_BYTES} bytes`);
}

const SYSTEM_PROMPT = `Ti si strukturni extrаktor једне породице из књиге „Сушица код Грачанице“ (Krsta Krstić, 1998).

Слике које шаљем су узастопне половине страна (свака „половина" = једна књижна страница). ОНЕ ПРИКАЗУЈУ ЈЕДНУ ПОРОДИЦУ — обично почињу визуелним диjагрaмом стабла (boxes/lines/arrows), па следи прозни наратив.

Користи алат "save_family" са:

- **name**: презиме (нпр. „Крстић", „Тодоровић", „Јовановић")
- **branch**: подгрaна ако је означена у наслову стабла (нпр. „Стојан", „Маркончева", „Иво", „Аксина") — иначе null
- **treeNumber**: број стабла из наслова дијаграма (нпр. „Породично стабло 4" → 4) или null
- **clan**: „RAJKOVCANI" | „MARKOVCANI" | „OTHER_SERBIAN" | „ALBANIAN" | „ROMA"
- **founderName**: име на врху дијаграма (родоначелник)
- **people**: ПУНИ списак свих особа које си прочитао У БОКСОВИМА ДИЈАГРАМА (не у прози ако нису у боксу). Користи визуелну hijerarhiju — горњи бокс = parent, доњи бокс са линијом ка горњем = дете.
  Сваки person:
  - **name**: тачно име из бокса
  - **nickname**: надимак или мали приказ испод имена у боксу (нпр. „Самвила", „Косара") — иначе null
  - **parentName**: тачно име из родитељског бокса који је повезан линијом изнад — null САМО за родоначелника
  - **birthYear** / **deathYear**: ако су видљиви испод/поред имена; иначе null
  - **spouseName**: ако је супружница у истом боксу или повезана хоризонталном линијом
  - **isCasualty**: true ако постоји ⚔ симбол, „погинуо", „жртва"
- **narrative**: кратак сажетак прозе после стабла, 2-5 пасуса (\\n\\n између), макс 1500 каракtера. Извуци кључне миграције, занимања, занимљивости. НЕ понављај имена из стабла, само контекст.

КРИТИЧНО:
- Извуци САМО особе чија имена видиш у дијаграму стабла. НЕ изMisli особе из прозе ако нису у диjагрaмy.
- Сваки "parentName" мора тачно одговарати неком другом "name" у листи особа.
- НЕ дуплирaj особе. НЕ понављaj реченице.
- Чувај ћирилицу нетранслитерисану.`;

const TOOL = {
  name: "save_family",
  description: "Save the single family extracted from this image range.",
  input_schema: {
    type: "object" as const,
    properties: {
      name: { type: "string" },
      branch: { type: ["string", "null"] },
      treeNumber: { type: ["integer", "null"] },
      clan: {
        type: "string",
        enum: ["RAJKOVCANI", "MARKOVCANI", "OTHER_SERBIAN", "ALBANIAN", "ROMA"],
      },
      founderName: { type: ["string", "null"] },
      narrative: { type: "string" },
      people: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            nickname: { type: ["string", "null"] },
            parentName: { type: ["string", "null"] },
            birthYear: { type: ["integer", "null"] },
            deathYear: { type: ["integer", "null"] },
            spouseName: { type: ["string", "null"] },
            spouseBirth: { type: ["integer", "null"] },
            spouseDeath: { type: ["integer", "null"] },
            isCasualty: { type: "boolean" },
            notes: { type: ["string", "null"] },
          },
          required: ["name", "isCasualty"],
        },
      },
    },
    required: ["name", "clan", "narrative", "people"],
  },
};

async function extractFamily(range: FamilyRange): Promise<unknown | null> {
  const images = await Promise.all(
    range.halfPages.map(async (hp) => {
      const { data, mediaType } = await loadHalfPage(hp);
      return {
        type: "image" as const,
        source: { type: "base64" as const, media_type: mediaType, data },
      };
    })
  );

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: "high" },
      system: [
        {
          type: "text",
          text: SYSTEM_PROMPT,
          cache_control: { type: "ephemeral" },
        },
      ],
      tools: [TOOL],
      tool_choice: { type: "tool", name: "save_family" },
      messages: [
        {
          role: "user",
          content: [
            ...images,
            {
              type: "text",
              text: `Породица обухвата half-pages: ${range.halfPages.join(", ")}. Прва половина обично почиње визуелним диjагрaмом стабла. Извуци према схеми.`,
            },
          ],
        },
      ],
    });

    const toolUse = response.content.find(
      (b): b is Anthropic.ToolUseBlock => b.type === "tool_use"
    );
    if (!toolUse) {
      console.error(
        `  ✗ family ${range.id}: no tool_use (stop_reason=${response.stop_reason})`
      );
      return null;
    }
    return toolUse.input;
  } catch (err) {
    if (err instanceof Anthropic.APIError) {
      console.error(`  ✗ family ${range.id}: HTTP ${err.status}: ${err.message.slice(0, 200)}`);
    } else {
      console.error(`  ✗ family ${range.id}:`, err);
    }
    return null;
  }
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  console.log(`🔍 Extracting ${FAMILY_RANGES.length} families via ${MODEL}\n`);

  // Optional: only process a specific id range from CLI args
  const start = process.argv[2] ? parseInt(process.argv[2], 10) : 1;
  const end = process.argv[3] ? parseInt(process.argv[3], 10) : 999;

  let made = 0;
  let skipped = 0;
  let failed = 0;

  for (const range of FAMILY_RANGES) {
    if (range.id < start || range.id > end) continue;

    const idPadded = String(range.id).padStart(2, "0");
    const outPath = join(OUT_DIR, `family-${idPadded}.json`);
    if (existsSync(outPath)) {
      skipped++;
      continue;
    }

    process.stdout.write(`  → family ${range.id} (${range.halfPages.join(",")})`);
    const data = await extractFamily(range);
    if (!data) {
      failed++;
      console.log();
      continue;
    }
    const enriched = { id: range.id, halfPages: range.halfPages, ...(data as object) };
    writeFileSync(outPath, JSON.stringify(enriched, null, 2));
    made++;
    const d = data as { name?: string; people?: unknown[] };
    console.log(`  ✓ ${d.name} (${d.people?.length ?? 0} people)`);
  }

  console.log(`\n✨ Done. Created ${made}, skipped ${skipped}, failed ${failed}.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
