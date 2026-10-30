import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { blobSha } from "@/lib/admin/file";
import { ConflictError, githubContents } from "@/lib/admin/github";

// a GitHub that keeps main's files in memory and records every call
type Call = { method: string; path: string; body?: Record<string, unknown> };
let calls: Call[];
let files: Map<string, string>;
let refUpdate: number;

beforeEach(() => {
  calls = [];
  files = new Map([["wiki/zivot/skola.md", "стари текст\n"], ["wiki/photos.md", "| file |\n"]]);
  refUpdate = 200;
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    const method = init.method ?? "GET";
    const path = decodeURIComponent(new URL(url).pathname.replace("/repos/o/r", ""));
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ method, path, body });
    const json = (status: number, b: unknown) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });
    if (path === "/git/ref/heads/main") return json(200, { object: { sha: "head" } });
    if (path === "/git/commits/head") return json(200, { tree: { sha: "tree0" } });
    if (path.startsWith("/contents/")) {
      const f = files.get(path.slice("/contents/".length));
      return f === undefined ? json(404, {}) : json(200, { sha: blobSha(f), content: Buffer.from(f).toString("base64") });
    }
    if (path === "/git/blobs") return json(201, { sha: `blob${calls.filter((c) => c.path === "/git/blobs").length}` });
    if (path === "/git/trees") return json(201, { sha: "tree1" });
    if (path === "/git/commits") return json(201, { sha: "commit1" });
    if (path === "/git/refs/heads/main") return json(refUpdate, {});
    return json(500, { path });
  });
});
afterEach(() => vi.unstubAllGlobals());

const gh = () => githubContents("o/r", "t");
const author = { name: "Ђорђе Јевтић", email: "d@primer.rs" };

test("one commit carries the page, a new picture and the register", async () => {
  const r = await gh().commit(
    [
      { path: "wiki/zivot/skola.md", content: "нови текст\n", baseSha: blobSha("стари текст\n") },
      { path: "public/photos/admin/kuca-abc123.webp", content: Buffer.from([1, 2, 3]), baseSha: null },
      { path: "wiki/photos.md", content: "| file |\n| admin/kuca-abc123.webp |\n" },
    ],
    { message: "Садржај: Школа", author },
  );
  expect(r).toEqual({ commitSha: "commit1" });
  const tree = calls.find((c) => c.path === "/git/trees")!.body!;
  expect(tree.base_tree).toBe("tree0");
  expect((tree.tree as { path: string }[]).map((t) => t.path)).toEqual(["wiki/zivot/skola.md", "public/photos/admin/kuca-abc123.webp", "wiki/photos.md"]);
  const blobs = calls.filter((c) => c.path === "/git/blobs").map((c) => c.body!);
  expect(blobs[1]).toEqual({ content: Buffer.from([1, 2, 3]).toString("base64"), encoding: "base64" });
  expect(calls.find((c) => c.path === "/git/commits")!.body).toMatchObject({ message: "Садржај: Школа", tree: "tree1", parents: ["head"], author });
  expect(calls.find((c) => c.path === "/git/refs/heads/main")!.body).toEqual({ sha: "commit1", force: false });
});

test("a page that changed on main stops the commit before anything is written", async () => {
  files.set("wiki/zivot/skola.md", "неко други је мењао\n");
  await expect(gh().commit([{ path: "wiki/zivot/skola.md", content: "x", baseSha: blobSha("стари текст\n") }], { message: "m", author })).rejects.toBeInstanceOf(ConflictError);
  expect(calls.some((c) => c.method === "POST" || c.method === "PATCH")).toBe(false);
});

test("a picture name that already exists on main is a conflict", async () => {
  files.set("public/photos/admin/kuca-abc123.webp", "x");
  await expect(gh().commit([{ path: "public/photos/admin/kuca-abc123.webp", content: Buffer.from([1]), baseSha: null }], { message: "m", author })).rejects.toBeInstanceOf(ConflictError);
  expect(calls.some((c) => c.method === "POST")).toBe(false);
});

test("main moving between the check and the ref update is a conflict", async () => {
  refUpdate = 422;
  await expect(gh().commit([{ path: "wiki/zivot/skola.md", content: "x", baseSha: blobSha("стари текст\n") }], { message: "m", author })).rejects.toBeInstanceOf(ConflictError);
});

test("a path with Cyrillic letters is sent as is inside the tree", async () => {
  await gh().commit([{ path: "wiki/families/Јевтић-Јевтић.md", content: "x", baseSha: undefined }], { message: "m", author });
  expect((calls.find((c) => c.path === "/git/trees")!.body!.tree as { path: string }[])[0].path).toBe("wiki/families/Јевтић-Јевтић.md");
});
