// Generate per-section hero media:
//   1. image  — Nano Banana (Gemini 2.5 Flash Image) from the section's imagePrompt
//   2. video  — Higgsfield image2video/dop from that image + the section's motionPrompt
// Poster = the still image (webp). Idempotent: skips slugs already produced.
// Working files go to pdf-extract/section-media/ (gitignored); final web assets to
// public/sections/<slug>/. Updates content/sections/media-manifest.json.
//
// Requires .env: GEMINI_API_KEY, HIGGSFIELD_API_KEY_ID, HIGGSFIELD_API_KEY_SECRET
// Usage: pnpm gen:section-media [slug ...]   (no args = all)

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { HiggsfieldClient } from "@higgsfield/client";
import { sections } from "../content/sections/registry";
import { indexHero } from "../content/sections/_index";

// ---- env (read .env then .env.local) ----
function loadDotEnv() {
  for (const f of [".env", ".env.local"]) {
    try {
      for (const line of readFileSync(join(process.cwd(), f), "utf-8").split(/\r?\n/)) {
        const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*"?([^"\n]*)"?\s*$/);
        if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
      }
    } catch {}
  }
}
loadDotEnv();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const HF_ID = process.env.HIGGSFIELD_API_KEY_ID;
const HF_SECRET = process.env.HIGGSFIELD_API_KEY_SECRET;
const VIDEO_MODEL = process.env.HF_VIDEO_MODEL || "dop-turbo"; // dop-lite | dop-turbo | dop-preview
if (!GEMINI_API_KEY) { console.error("❌ GEMINI_API_KEY missing"); process.exit(1); }
if (!HF_ID || !HF_SECRET) { console.error("❌ HIGGSFIELD_API_KEY_ID / _SECRET missing"); process.exit(1); }

const ROOT = process.cwd();
const WORK = join(ROOT, "pdf-extract", "section-media");
const PUBLIC = join(ROOT, "public", "sections");
const MANIFEST = join(ROOT, "content", "sections", "media-manifest.json");
mkdirSync(WORK, { recursive: true });

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent";

const hf = new HiggsfieldClient({
  apiKey: HF_ID,
  apiSecret: HF_SECRET,
  maxPollTime: 600_000,
  pollInterval: 5_000,
});

interface GeminiResp {
  candidates?: Array<{ content?: { parts?: Array<{ inlineData?: { data: string } }> } }>;
  error?: { message: string };
}

async function generateImage(prompt: string): Promise<Buffer> {
  const body = {
    contents: [{ role: "user", parts: [{ text: prompt + " 16:9 widescreen cinematic framing." }] }],
    generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "16:9" } },
  };
  const res = await fetch(`${GEMINI_URL}?key=${GEMINI_API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const json = (await res.json()) as GeminiResp;
  const b64 = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData?.data;
  if (!b64) throw new Error(`Gemini returned no image: ${json.error?.message ?? "unknown"}`);
  return Buffer.from(b64, "base64");
}

async function generateVideo(imageUrl: string, motionPrompt: string): Promise<string> {
  const jobSet = await hf.generate(
    "/v1/image2video/dop",
    {
      model: VIDEO_MODEL,
      prompt: motionPrompt,
      input_images: [{ type: "image_url", image_url: imageUrl }],
    },
    { withPolling: true },
  );
  if (!jobSet.isCompleted) {
    throw new Error(
      `video not completed (failed=${jobSet.isFailed} nsfw=${jobSet.isNsfw}) jobset=${jobSet.id}`,
    );
  }
  const url = jobSet.jobs[0]?.results?.raw?.url;
  if (!url) throw new Error("completed jobset has no result url");
  return url;
}

async function download(url: string, dest: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download HTTP ${res.status} for ${url}`);
  writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
}

function hasFfmpeg(): boolean {
  try { execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }); return true; } catch { return false; }
}

type Job = { slug: string; imagePrompt: string; motionPrompt: string };

async function main() {
  const jobs: Job[] = [
    { slug: "_index", imagePrompt: indexHero.imagePrompt, motionPrompt: indexHero.motionPrompt },
    ...sections.map((s) => ({ slug: s.slug, imagePrompt: s.hero.imagePrompt, motionPrompt: s.hero.motionPrompt })),
  ];
  const only = process.argv.slice(2);
  const selected = only.length ? jobs.filter((j) => only.includes(j.slug)) : jobs;
  if (!selected.length) { console.error(`No matching slugs. Known: ${jobs.map((j) => j.slug).join(", ")}`); process.exit(1); }

  const ffmpeg = hasFfmpeg();
  if (!ffmpeg) console.log("⚠ ffmpeg not found — will save raw mp4 without webm/optimization");
  const ready = new Set<string>(JSON.parse(readFileSync(MANIFEST, "utf-8")).ready);

  for (const j of selected) {
    const outDir = join(PUBLIC, j.slug);
    const poster = join(outDir, "hero-poster.webp");
    const mp4 = join(outDir, "hero.mp4");
    if (existsSync(poster) && existsSync(mp4)) {
      console.log(`✓ ${j.slug}: already done, skipping`);
      ready.add(j.slug);
      continue;
    }
    if (!j.imagePrompt || j.imagePrompt.startsWith("TODO")) {
      console.log(`⚠ ${j.slug}: prompt not filled — skipping`);
      continue;
    }
    mkdirSync(outDir, { recursive: true });
    try {
      console.log(`→ ${j.slug}: image (Nano Banana)…`);
      const img = await generateImage(j.imagePrompt);
      writeFileSync(join(WORK, `${j.slug}.png`), img);
      await sharp(img).resize(1600).webp({ quality: 80 }).toFile(poster);

      console.log(`→ ${j.slug}: uploading image to Higgsfield…`);
      const imageUrl = await hf.uploadImage(img, "png");

      console.log(`→ ${j.slug}: video (${VIDEO_MODEL})…`);
      const videoUrl = await generateVideo(imageUrl, j.motionPrompt);
      const rawVid = join(WORK, `${j.slug}.mp4`);
      await download(videoUrl, rawVid);

      if (ffmpeg) {
        execFileSync("ffmpeg", ["-y", "-i", rawVid, "-an", "-movflags", "+faststart",
          "-vf", "scale=1280:-2", "-c:v", "libx264", "-crf", "26", mp4], { stdio: "ignore" });
        execFileSync("ffmpeg", ["-y", "-i", rawVid, "-an",
          "-vf", "scale=1280:-2", "-c:v", "libvpx-vp9", "-crf", "34", "-b:v", "0",
          join(outDir, "hero.webm")], { stdio: "ignore" });
      } else {
        execFileSync("cp", [rawVid, mp4]);
      }

      ready.add(j.slug);
      writeFileSync(MANIFEST, JSON.stringify({ ready: [...ready].sort() }, null, 2) + "\n");
      console.log(`✓ ${j.slug}: done`);
    } catch (err) {
      console.error(`✗ ${j.slug}: ${(err as Error).message}`);
    }
  }
  hf.close();
  console.log(`\nManifest ready: ${[...ready].sort().join(", ") || "(none)"}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
