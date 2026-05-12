// Call Claude Sonnet 4.5 (vision + tool use) on each PDF page PNG → structured JSON.
// Usage: pnpm tsx scripts/pdf-claude-extract.ts [startPage] [endPage]

import Anthropic from "@anthropic-ai/sdk";
import sharp from "sharp";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const MAX_BYTES = 4_800_000; // safety margin under 5MB API limit

// Manual .env loader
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
  console.error("   Get one at https://console.anthropic.com/settings/keys");
  process.exit(1);
}

const client = new Anthropic();
const MODEL = process.env.CLAUDE_MODEL ?? "claude-sonnet-4-5";

const PAGES_DIR = join(process.cwd(), ".cache", "pdf-pages");
const OUT_DIR = join(process.cwd(), "data", "extracted");

const SYSTEM_PROMPT = `Ti si strukturni ekstraktor srpske ćirilične knjige "Сушица код Грачанице" (Krsta Krstić, 1998).

Слика je скенирана страница (отворен спред две књижне стране). На њој могу се појавити: породични наратив текст, дијаграм породичног стабла, табеле становништва, или комбинација.

За СВАКУ ПОРОДИЦУ на овој страни позови алат "save_page_data" са:
- families: низ породица
  - name: презиме (нпр. "Крстић", "Јовановић")
  - branch: подгрaна (нпр. "Стојан", "Маркончева", "Алимчевини") иначе null
  - narrative: ЈАСАН САЖЕТАК породичног описа на ћирилици, 2–6 пасуса (\\n\\n), максимум 1500 каракtера укупно. Извуци: порекло, миграције, кључни датуми, занимања, документоване чињенице. Не понављај, не дуплирај, пиши концентрисано.
  - treeNumber: број стабла ако је видљив (нпр. "Породично стабло 16" → 16) иначе null
  - clan: "RAJKOVCANI" | "MARKOVCANI" | "OTHER_SERBIAN" | "ALBANIAN" | "ROMA" — погоди ако није експлицитно
  - people: низ свих особа са:
    - name, nickname, parentName (ако је јасно), birthYear, deathYear
    - spouseName, spouseBirth, spouseDeath
    - location, profession, isCasualty, bio (максимум 300 каракtера), notes
- tables: само називе уочених табела, не садржај

Ако нема породичних података, families: []. Очувај ћирилицу.`;

const TOOL = {
  name: "save_page_data",
  description: "Save structured extraction of one PDF page about Sušica.",
  input_schema: {
    type: "object" as const,
    properties: {
      families: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            branch: { type: ["string", "null"] },
            narrative: { type: "string" },
            treeNumber: { type: ["integer", "null"] },
            clan: {
              type: "string",
              enum: ["RAJKOVCANI", "MARKOVCANI", "OTHER_SERBIAN", "ALBANIAN", "ROMA"],
            },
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
                  location: { type: ["string", "null"] },
                  profession: { type: ["string", "null"] },
                  isCasualty: { type: "boolean" },
                  bio: { type: ["string", "null"] },
                  notes: { type: ["string", "null"] },
                },
                required: ["name", "isCasualty"],
              },
            },
          },
          required: ["name", "narrative", "clan", "people"],
        },
      },
      tables: { type: "array", items: { type: "string" } },
    },
    required: ["families", "tables"],
  },
};

interface ExtractedFamily {
  name: string;
  branch: string | null;
  narrative: string;
  treeNumber: number | null;
  clan: string;
  people: unknown[];
}

interface PageData {
  pageNumber: number;
  families: ExtractedFamily[];
  tables: string[];
}

async function loadAndResize(imgPath: string): Promise<{ data: string; mediaType: "image/jpeg" | "image/png" }> {
  const raw = readFileSync(imgPath);
  if (raw.length <= MAX_BYTES) {
    return { data: raw.toString("base64"), mediaType: "image/png" };
  }
  // Convert to JPEG at 85% quality and downscale until under limit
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
  throw new Error(`Could not get image under ${MAX_BYTES} bytes`);
}

async function extractPage(pageNum: number): Promise<PageData | null> {
  const padded = String(pageNum).padStart(3, "0");
  const imgPath = join(PAGES_DIR, `p-${padded}.png`);
  if (!existsSync(imgPath)) {
    console.error(`  ✗ ${pageNum}: missing image`);
    return null;
  }
  const { data: b64, mediaType } = await loadAndResize(imgPath);

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 16000,
      system: [
        {
          type: "text",
          text: SYSTEM_PROMPT,
          cache_control: { type: "ephemeral" },
        },
      ],
      tools: [TOOL],
      tool_choice: { type: "tool", name: "save_page_data" },
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: { type: "base64", media_type: mediaType, data: b64 },
            },
            { type: "text", text: "Извуци структуру ове стране." },
          ],
        },
      ],
    });

    const toolUse = response.content.find(
      (b): b is Anthropic.ToolUseBlock => b.type === "tool_use"
    );
    if (!toolUse) {
      console.error(`  ✗ ${pageNum}: no tool_use in response (stop_reason=${response.stop_reason})`);
      return null;
    }

    const input = toolUse.input as {
      families?: ExtractedFamily[];
      tables?: string[];
    };

    // Log cache stats
    const u = response.usage;
    const cacheHit = u.cache_read_input_tokens ?? 0;
    const cacheWrite = u.cache_creation_input_tokens ?? 0;
    const tag = cacheHit > 0 ? "💾" : cacheWrite > 0 ? "📝" : "  ";

    return {
      pageNumber: pageNum,
      families: input.families ?? [],
      tables: input.tables ?? [],
    };
  } catch (err) {
    if (err instanceof Anthropic.APIError) {
      console.error(`  ✗ ${pageNum}: HTTP ${err.status}: ${err.message.slice(0, 200)}`);
    } else {
      console.error(`  ✗ ${pageNum}:`, err);
    }
    return null;
  }
}

async function main() {
  const start = parseInt(process.argv[2] ?? "60", 10);
  const end = parseInt(process.argv[3] ?? "109", 10);

  mkdirSync(OUT_DIR, { recursive: true });
  console.log(`🔍 Extracting pages ${start}–${end} via ${MODEL}\n`);

  let made = 0;
  let skipped = 0;
  let failed = 0;
  let totalFamilies = 0;

  for (let p = start; p <= end; p++) {
    const padded = String(p).padStart(3, "0");
    const outPath = join(OUT_DIR, `page-${padded}.json`);
    if (existsSync(outPath)) {
      skipped++;
      continue;
    }

    process.stdout.write(`  → page ${p}`);
    const data = await extractPage(p);
    if (!data) {
      failed++;
      console.log();
      continue;
    }
    writeFileSync(outPath, JSON.stringify(data, null, 2));
    made++;
    totalFamilies += data.families.length;
    console.log(
      `  ✓ ${data.families.length} families${data.tables.length ? `, ${data.tables.length} tables` : ""}`
    );
  }

  console.log(
    `\n✨ Done. Created ${made}, skipped ${skipped}, failed ${failed}. ${totalFamilies} family records.`
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
