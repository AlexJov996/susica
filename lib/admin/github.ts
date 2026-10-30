import { readFile, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { blobSha } from "./file";

export class ConflictError extends Error {}

/**
 * One file of a commit. `baseSha` a string: the file must still have that blob on main; `null`: it must not exist
 * yet; `undefined`: written as is (the register, merged just before the commit).
 */
export type CommitFile = { path: string; content: string | Buffer; baseSha?: string | null; /** with baseSha null: the same bytes already there are fine (the file is left out) */ same?: boolean };
export type Author = { name: string; email: string };

export interface GitHub {
  getFile(path: string): Promise<{ sha: string; text: string }>;
  commit(files: CommitFile[], o: { message: string; author: Author }): Promise<{ commitSha: string }>;
}

const API = "https://api.github.com";
// a path's segments are encoded one by one, so Cyrillic file names (wiki/families) survive
const encode = (path: string) => path.split("/").map(encodeURIComponent).join("/");

/** The GitHub Contents API on `main` of GITHUB_REPO, authorised by GITHUB_TOKEN. */
export function githubContents(repo: string, token: string, branch = "main"): GitHub {
  const headers = { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
  return {
    async getFile(path) {
      const res = await fetch(`${API}/repos/${repo}/contents/${encode(path)}?ref=${branch}`, { headers, cache: "no-store" });
      if (!res.ok) throw new Error(`GitHub: ${path} could not be read (${res.status})`);
      const body = (await res.json()) as { sha: string; content: string };
      return { sha: body.sha, text: Buffer.from(body.content, "base64").toString("utf-8") };
    },
    // Git Data API: check the guards against main's head, then blobs → tree → commit → move main (never forced)
    async commit(files, { message, author }) {
      const call = async (path: string, init?: { method: string; body: unknown }) => {
        const res = await fetch(`${API}/repos/${repo}${path}`, init ? { method: init.method, headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify(init.body) } : { headers, cache: "no-store" });
        return res;
      };
      const json = async (res: Response, what: string) => {
        if (!res.ok) throw new Error(`GitHub: ${what} failed (${res.status} ${await res.text()})`);
        return res.json();
      };
      const head = ((await json(await call(`/git/ref/heads/${branch}`), "reading main")) as { object: { sha: string } }).object.sha;
      const tree = ((await json(await call(`/git/commits/${head}`), "reading the head commit")) as { tree: { sha: string } }).tree.sha;
      const skip = new Set<string>();
      for (const f of files) {
        if (f.baseSha === undefined) continue;
        const res = await call(`/contents/${encode(f.path)}?ref=${head}`);
        if (res.status === 404) {
          if (f.baseSha === null) continue;
          throw new ConflictError(`${f.path} no longer exists on ${branch}`);
        }
        const current = ((await json(res, `reading ${f.path}`)) as { sha: string }).sha;
        if (f.baseSha === null) {
          // a picture published before with exactly these bytes (same name = same hash): nothing to write
          if (f.same && current === blobSha(typeof f.content === "string" ? Buffer.from(f.content, "utf-8") : f.content)) {
            skip.add(f.path);
            continue;
          }
          throw new ConflictError(`${f.path} already exists on ${branch}`);
        }
        if (current !== f.baseSha) throw new ConflictError(`${f.path} changed on ${branch}`);
      }
      const entries = [];
      for (const f of files.filter((x) => !skip.has(x.path))) {
        const content = (typeof f.content === "string" ? Buffer.from(f.content, "utf-8") : f.content).toString("base64");
        const blob = (await json(await call("/git/blobs", { method: "POST", body: { content, encoding: "base64" } }), `uploading ${f.path}`)) as { sha: string };
        entries.push({ path: f.path, mode: "100644", type: "blob", sha: blob.sha });
      }
      const newTree = (await json(await call("/git/trees", { method: "POST", body: { base_tree: tree, tree: entries } }), "writing the tree")) as { sha: string };
      const commit = (await json(await call("/git/commits", { method: "POST", body: { message, tree: newTree.sha, parents: [head], author } }), "writing the commit")) as { sha: string };
      const moved = await call(`/git/refs/heads/${branch}`, { method: "PATCH", body: { sha: commit.sha, force: false } });
      // 422: main moved since the head was read (not a fast-forward)
      if (moved.status === 422 || moved.status === 409) throw new ConflictError(await moved.text());
      await json(moved, "moving main");
      return { commitSha: commit.sha };
    },
  };
}

/** Local runs: read the checkout, write each "commit" into a directory instead of GitHub. */
export function githubStub(dir: string): GitHub {
  return {
    async getFile(path) {
      const text = await readFile(join(process.cwd(), path), "utf-8");
      return { sha: blobSha(text), text };
    },
    async commit(files, { message, author }) {
      const id = `${Date.now()}`;
      const at = join(dir, id);
      await mkdir(at, { recursive: true });
      await writeFile(join(dir, `${id}.txt`), `# ${message}\n# author: ${author.name} <${author.email}>\n${files.map((f) => f.path).join("\n")}\n`);
      for (const f of files) await writeFile(join(at, f.path.replace(/\//g, "__")), f.content);
      return { commitSha: blobSha(id + message) };
    },
  };
}

export function github(): GitHub {
  const repo = process.env.GITHUB_REPO;
  const token = process.env.GITHUB_TOKEN;
  if (repo && token) return githubContents(repo, token);
  if (process.env.GITHUB_STUB_DIR) return githubStub(process.env.GITHUB_STUB_DIR);
  throw new Error("publishing is not configured: set GITHUB_REPO and GITHUB_TOKEN (or GITHUB_STUB_DIR locally)");
}
