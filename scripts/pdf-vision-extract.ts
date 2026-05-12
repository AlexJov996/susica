// Call Gemini 2.5 Flash on each PDF page PNG → structured JSON.
// Usage: pnpm tsx scripts/pdf-vision-extract.ts [startPage] [endPage]

import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

// Load .env manually (avoid dotenv churn under tsx)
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
  console.error("❌ GEMINI_API_KEY missing in .env");
  process.exit(1);
}

const MODEL = process.env.GEMINI_MODEL ?? "gemini-2.5-pro";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

const PAGES_DIR = join(process.cwd(), ".cache", "pdf-pages");
const OUT_DIR = join(process.cwd(), "data", "extracted");

const SYSTEM_PROMPT = `Ti si strukturni ekstraktor srpske ćirilične knjige "Сушица код Грачанице" (Krsta Krstić, 1998).

Слика je скенирана страница (отворен спред две књижне стране). На њој су могу се појавити: породични наратив текст, дијаграм породичног стабла, табеле становништва, или комбинација.

За СВАКУ ПОРОДИЦУ на овој страни извуци:
- "name": презиме (нпр. "Крстић", "Јовановић")
- "branch": подгрaна ако постоји (нпр. "Стојан", "Маркончева", "Алимчевини") иначе null
- "narrative": ЈАСАН САЖЕТАК породичног описа на ћирилици, 2–6 пасуса (раздвојених са \\n\\n), максимум 1500 каракtера укупно. Извуци: порекло, миграције, кључни датуми, занимања, доcумент дате чињенице. Не понављај информације, не петљај, не дуплирај реченице. Пиши коцентрисано и читко.
- "treeNumber": број стабла ако је видљив (нпр. "Породично стабло 16" → 16) иначе null
- "clan": "RAJKOVCANI" | "MARKOVCANI" | "OTHER_SERBIAN" | "ALBANIAN" | "ROMA" — погоди ако није експлицитно
- "people": низ свих особа које можеш да идентификујеш са:
  - "name": име
  - "nickname": надимак или прецизирајући назив (у заградама) иначе null
  - "parentName": име родитеља ако је јасно иначе null
  - "birthYear", "deathYear": бројеви иначе null
  - "spouseName", "spouseBirth", "spouseDeath"
  - "location": ако се помиње
  - "profession": ако се помиње
  - "isCasualty": true ако је погинуо у рату или има крст ⚔
  - "bio": кратак пасус о тој особи (максимум 300 каракtера) ако постоји специфична прича, иначе null
  - "notes": остале забелешке

Игнориши популационе ТАБЕЛЕ (Табела 14, 15...) — не извлачи никакве податке из њих. У "tables" низ упиши само називе уочених табела.

Ако нема породичних података на страни, врати "families": [].

Очувај ћирилицу. Не транслитерирај. КРИТИЧНО: не понављај реченице, фрагменте, или људе. Ако је нешто нечитко, изостави, не пиши „nečitko" или празан string — користи null. Не превазилази 1500 каракtера по "narrative".`;

interface Person {
  name: string;
  nickname: string | null;
  parentName: string | null;
  birthYear: number | null;
  deathYear: number | null;
  spouseName: string | null;
  spouseBirth: number | null;
  spouseDeath: number | null;
  location: string | null;
  profession: string | null;
  isCasualty: boolean;
  bio: string | null;
  notes: string | null;
}

interface ExtractedFamily {
  name: string;
  branch: string | null;
  narrative: string;
  treeNumber: number | null;
  clan: "RAJKOVCANI" | "MARKOVCANI" | "OTHER_SERBIAN" | "ALBANIAN" | "ROMA";
  people: Person[];
}

interface PageData {
  pageNumber: number;
  families: ExtractedFamily[];
  tables: string[];
}

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    families: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          branch: { type: "STRING", nullable: true },
          narrative: { type: "STRING" },
          treeNumber: { type: "INTEGER", nullable: true },
          clan: { type: "STRING" },
          people: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                name: { type: "STRING" },
                nickname: { type: "STRING", nullable: true },
                parentName: { type: "STRING", nullable: true },
                birthYear: { type: "INTEGER", nullable: true },
                deathYear: { type: "INTEGER", nullable: true },
                spouseName: { type: "STRING", nullable: true },
                spouseBirth: { type: "INTEGER", nullable: true },
                spouseDeath: { type: "INTEGER", nullable: true },
                location: { type: "STRING", nullable: true },
                profession: { type: "STRING", nullable: true },
                isCasualty: { type: "BOOLEAN" },
                bio: { type: "STRING", nullable: true },
                notes: { type: "STRING", nullable: true },
              },
              required: ["name", "isCasualty"],
            },
          },
        },
        required: ["name", "narrative", "clan", "people"],
      },
    },
    tables: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
  },
  required: ["families", "tables"],
};

async function extractPage(pageNum: number): Promise<PageData | null> {
  const padded = String(pageNum).padStart(3, "0");
  const imgPath = join(PAGES_DIR, `p-${padded}.png`);
  if (!existsSync(imgPath)) {
    console.error(`  ✗ ${pageNum}: missing image`);
    return null;
  }
  const b64 = readFileSync(imgPath).toString("base64");

  const body = {
    contents: [
      {
        role: "user",
        parts: [
          { text: SYSTEM_PROMPT },
          { inlineData: { mimeType: "image/png", data: b64 } },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
      temperature: 0.1,
      maxOutputTokens: 32768,
    },
  };

  // Retry on 503 / 429 with exponential backoff
  const maxAttempts = 5;
  let res: Response | null = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    res = await fetch(`${API_URL}?key=${API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) break;
    if (res.status !== 503 && res.status !== 429) break;
    const wait = Math.min(60_000, 2000 * Math.pow(2, attempt - 1));
    console.error(`  ⏳ HTTP ${res.status}, retry in ${wait}ms (attempt ${attempt}/${maxAttempts})`);
    await new Promise((r) => setTimeout(r, wait));
  }
  if (!res || !res.ok) {
    const text = res ? await res.text() : "no response";
    console.error(`  ✗ HTTP ${res?.status}: ${text.slice(0, 300)}`);
    return null;
  }

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
      finishReason?: string;
    }>;
    error?: { message: string };
  };
  if (data.error) {
    console.error(`  ✗ API error: ${data.error.message}`);
    return null;
  }

  const cand = data.candidates?.[0];
  if (cand?.finishReason && cand.finishReason !== "STOP") {
    console.error(`  ⚠ finishReason=${cand.finishReason} — response may be truncated`);
  }

  const textPart = cand?.content?.parts?.find((p) => p.text)?.text;
  if (!textPart) {
    console.error(`  ✗ no text in response`);
    return null;
  }
  try {
    const parsed = JSON.parse(textPart);
    return {
      pageNumber: pageNum,
      families: parsed.families ?? [],
      tables: parsed.tables ?? [],
    };
  } catch (err) {
    console.error(`  ✗ JSON parse: ${err}`);
    // Save raw for debugging
    const debugPath = join(OUT_DIR, `page-${String(pageNum).padStart(3, "0")}.raw.txt`);
    writeFileSync(debugPath, textPart);
    console.error(`  raw saved to ${debugPath}`);
    return null;
  }
}

async function main() {
  const start = parseInt(process.argv[2] ?? "60", 10);
  const end = parseInt(process.argv[3] ?? "109", 10);

  mkdirSync(OUT_DIR, { recursive: true });
  console.log(`🔍 Extracting pages ${start}–${end} via Gemini Vision\n`);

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

    console.log(`  → page ${p}`);
    const data = await extractPage(p);
    if (!data) {
      failed++;
      continue;
    }
    writeFileSync(outPath, JSON.stringify(data, null, 2));
    made++;
    totalFamilies += data.families.length;
    console.log(`    ✓ ${data.families.length} families${data.tables.length ? `, ${data.tables.length} tables` : ""}`);

    // Rate limit (free tier: ~10 RPM safe)
    await new Promise((r) => setTimeout(r, 1500));
  }

  console.log(
    `\n✨ Done. Created ${made}, skipped ${skipped}, failed ${failed}. ${totalFamilies} family records found.`
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
