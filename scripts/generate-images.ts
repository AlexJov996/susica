// Generate AI images via Google Gemini 2.5 Flash Image API.
// Usage: GEMINI_API_KEY=... pnpm gen:images
// Idempotent: skips images that already exist on disk.

import { mkdirSync, existsSync, writeFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import sharp from "sharp";
import { IMAGE_REGISTRY, type ImagePrompt } from "./image-prompts";

// Tiny manual .env loader (avoid dotenv version churn with tsx).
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
const PUBLIC_DIR = join(process.cwd(), "public", "generated");

if (!API_KEY) {
  console.error("❌ GEMINI_API_KEY env var is not set. Get one at https://aistudio.google.com/apikey");
  process.exit(1);
}

const MODEL = "gemini-2.5-flash-image";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

interface GenerateResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        inlineData?: { mimeType: string; data: string };
        text?: string;
      }>;
    };
    finishReason?: string;
  }>;
  error?: { message: string; code: number };
}

async function generateOne(spec: ImagePrompt): Promise<Buffer | null> {
  const requestBody = {
    contents: [
      {
        role: "user",
        parts: [{ text: spec.prompt }],
      },
    ],
    generationConfig: {
      responseModalities: ["IMAGE"],
    },
  };

  const res = await fetch(`${API_URL}?key=${API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(requestBody),
  });

  if (!res.ok) {
    const text = await res.text();
    console.error(`  HTTP ${res.status}: ${text.slice(0, 300)}`);
    return null;
  }

  const data = (await res.json()) as GenerateResponse;
  if (data.error) {
    console.error(`  API error: ${data.error.message}`);
    return null;
  }
  const parts = data.candidates?.[0]?.content?.parts ?? [];
  for (const part of parts) {
    if (part.inlineData?.data) {
      return Buffer.from(part.inlineData.data, "base64");
    }
  }
  console.error("  No image returned in response.");
  return null;
}

const ASPECT_DIMS: Record<ImagePrompt["aspect"], { w: number; h: number }> = {
  "16:9": { w: 1792, h: 1024 },
  "4:3": { w: 1280, h: 960 },
  "1:1": { w: 1024, h: 1024 },
  "3:4": { w: 960, h: 1280 },
};

async function processImage(spec: ImagePrompt): Promise<"created" | "skipped" | "failed"> {
  const outPath = join(PUBLIC_DIR, `${spec.slug}.webp`);
  if (existsSync(outPath)) return "skipped";

  console.log(`  → ${spec.slug}`);
  const raw = await generateOne(spec);
  if (!raw) return "failed";

  const target = ASPECT_DIMS[spec.aspect];
  mkdirSync(dirname(outPath), { recursive: true });

  let pipeline = sharp(raw).resize(target.w, target.h, { fit: "cover", position: "center" });
  if (spec.texture) {
    pipeline = pipeline.sharpen(0.5);
  }

  const webp = await pipeline.webp({ quality: 88, effort: 5 }).toBuffer();
  writeFileSync(outPath, webp);
  console.log(`    ✓ ${outPath} (${(webp.length / 1024).toFixed(0)}KB)`);
  return "created";
}

async function main() {
  console.log(`🎨 Generating ${IMAGE_REGISTRY.length} images via Gemini…\n`);
  mkdirSync(PUBLIC_DIR, { recursive: true });

  let created = 0;
  let skipped = 0;
  let failed = 0;

  for (const spec of IMAGE_REGISTRY) {
    const result = await processImage(spec);
    if (result === "created") created++;
    else if (result === "skipped") skipped++;
    else failed++;

    // Rate-limit politely
    if (result === "created") await new Promise((r) => setTimeout(r, 1500));
  }

  console.log(`\n✨ Done. Created: ${created}, skipped: ${skipped}, failed: ${failed}`);
  if (failed > 0) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
