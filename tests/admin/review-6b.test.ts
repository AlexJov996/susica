import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { encodeWithin } from "@/components/admin/shrink";
import { blobSha } from "@/lib/admin/file";
import { githubContents } from "@/lib/admin/github";
import { publish, type PublishDeps } from "@/lib/admin/publish";
import { getPhoto } from "@/lib/content/photos";
import { withOverlay } from "@/lib/content/wikiFs";

process.env.SITE_DATA = "wiki";

// ── I-1: a phone photo always goes up small enough, or not at all ─────────

const fake = (type: string, size: number) => new Blob([new Uint8Array(size)], { type });

test("a browser that cannot write WebP sends JPEG instead of a large PNG", async () => {
  const calls: string[] = [];
  const blob = await encodeWithin(async (type, q) => (calls.push(`${type}@${q}`), type === "image/webp" ? fake("image/png", 7_000_000) : fake("image/jpeg", 900_000)), 4 * 1024 * 1024);
  expect(blob?.type).toBe("image/jpeg");
  expect(calls).toEqual(["image/webp@0.85", "image/jpeg@0.85"]);
});

test("a picture still too large lowers its quality until it fits, and gives up below that", async () => {
  const sizes: Record<string, number> = { "0.85": 6_000_000, "0.7": 5_000_000, "0.55": 3_000_000 };
  const fits = await encodeWithin(async (type, q) => fake("image/jpeg", sizes[String(q)] ?? 9_000_000), 4 * 1024 * 1024);
  expect(fits?.size).toBe(3_000_000);
  const never = await encodeWithin(async () => fake("image/jpeg", 9_000_000), 4 * 1024 * 1024);
  expect(never).toBeNull();
});

// ── I-2: the same picture in two drafts ───────────────────────────────────

let calls: { method: string; path: string; body?: Record<string, unknown> }[];
beforeEach(() => {
  calls = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    const method = init.method ?? "GET";
    const path = decodeURIComponent(new URL(url).pathname.replace("/repos/o/r", ""));
    calls.push({ method, path, body: init.body ? JSON.parse(String(init.body)) : undefined });
    const json = (s: number, b: unknown) => new Response(JSON.stringify(b), { status: s });
    if (path === "/git/ref/heads/main") return json(200, { object: { sha: "head" } });
    if (path === "/git/commits/head") return json(200, { tree: { sha: "t0" } });
    if (path === "/contents/public/photos/admin/x-abc123.webp") return json(200, { sha: blobSha(Buffer.from([1, 2, 3]) as unknown as string) });
    if (path.startsWith("/contents/")) return json(404, {});
    if (path === "/git/blobs") return json(201, { sha: "b" });
    if (path === "/git/trees") return json(201, { sha: "t1" });
    if (path === "/git/commits") return json(201, { sha: "c1" });
    return json(200, {});
  });
});
afterEach(() => vi.unstubAllGlobals());

test("a picture already on main with the same bytes is left out of the commit, not a conflict", async () => {
  await githubContents("o/r", "t").commit(
    [
      { path: "wiki/zivot/skola.md", content: "x" },
      { path: "public/photos/admin/x-abc123.webp", content: Buffer.from([1, 2, 3]), baseSha: null, same: true },
    ],
    { message: "m", author: { name: "a", email: "e" } },
  );
  expect((calls.find((c) => c.path === "/git/trees")!.body!.tree as { path: string }[]).map((t) => t.path)).toEqual(["wiki/zivot/skola.md"]);
});

// ── I-3: only pictures the page uses are published ────────────────────────

test("a picture removed from the page before approval is not committed", async () => {
  vi.unstubAllGlobals();
  const PATH = "wiki/zivot/dom-kulture.md";
  const disk = readFileSync(PATH, "utf-8");
  const committed: string[] = [];
  const deps: PublishDeps = {
    getDraft: async () => ({ id: "1", path: PATH, baseSha: blobSha(disk), content: disk.replace("младићи.", "младићи.\n\n![[admin/koristi-aaaaaa.webp]]\n"), authorId: "d", status: "WAITING", author: { name: "Ђ", email: "d@p.rs" } }),
    setStatus: async () => undefined,
    github: { getFile: async (p) => (p === "wiki/photos.md" ? { sha: "r", text: readFileSync("wiki/photos.md", "utf-8") } : { sha: blobSha(disk), text: disk }), commit: async (files) => (committed.push(...files.map((f) => f.path)), { commitSha: "c" }) },
    sendMail: async () => undefined,
    validate: async () => [],
    today: () => "2026-11-02",
    origin: "https://susica.rs",
    images: async () => [
      { file: "admin/koristi-aaaaaa.webp", data: Buffer.from([1]), caption: "К", source: "И", author: "" },
      { file: "admin/pogresna-bbbbbb.webp", data: Buffer.from([2]), caption: "П", source: "И", author: "" },
    ],
    dropImages: async () => undefined,
  };
  await publish("1", { id: "o", role: "OWNER", name: "У", email: "u@p.rs" }, deps);
  expect(committed).toContain("public/photos/admin/koristi-aaaaaa.webp");
  expect(committed).not.toContain("public/photos/admin/pogresna-bbbbbb.webp");
});

// ── I-4: a draft picture never goes through the image optimizer ───────────

test("a draft picture says it must not be optimized", async () => {
  const photo = await withOverlay({ files: new Map(), images: new Map([["admin/x.webp", { src: "/api/admin/slika/i1", width: 10, height: 10 }]]) }, () => getPhoto("admin/x.webp"));
  expect(photo?.unoptimized).toBe(true);
});

test("every next/image showing a register photo passes on its unoptimized flag", () => {
  const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : f.endsWith(".tsx") ? [join(d, f)] : []));
  const missing = [...walk("app/(novi)"), ...walk("components")].flatMap((f) => {
    const src = readFileSync(f, "utf-8");
    return [...src.matchAll(/<Image\b[^>]*?src=\{([\w.!]+)\.src\}[^>]*?>/gs)].filter((m) => !/unoptimized=/.test(m[0])).map(() => f);
  });
  expect(missing).toEqual([]);
});
