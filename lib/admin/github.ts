import { readFile, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { blobSha } from "./file";

export class ConflictError extends Error {}

export interface GitHub {
  getFile(path: string): Promise<{ sha: string; text: string }>;
  putFile(path: string, text: string, o: { baseSha: string; message: string; author: { name: string; email: string } }): Promise<{ commitSha: string }>;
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
    async putFile(path, text, { baseSha, message, author }) {
      const res = await fetch(`${API}/repos/${repo}/contents/${encode(path)}`, {
        method: "PUT",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ message, content: Buffer.from(text, "utf-8").toString("base64"), sha: baseSha, branch, author }),
      });
      // 409: the branch moved; 422: the sha is not the file's current one
      if (res.status === 409 || res.status === 422) throw new ConflictError(await res.text());
      if (!res.ok) throw new Error(`GitHub: ${path} could not be written (${res.status} ${await res.text()})`);
      return { commitSha: ((await res.json()) as { commit: { sha: string } }).commit.sha };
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
    async putFile(path, text, { message, author }) {
      await mkdir(dir, { recursive: true });
      const sha = blobSha(text + message);
      await writeFile(join(dir, `${Date.now()}-${path.replace(/\//g, "__")}`), `# ${message}\n# author: ${author.name} <${author.email}>\n${text}`);
      return { commitSha: sha };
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
