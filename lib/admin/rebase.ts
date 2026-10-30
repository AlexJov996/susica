import { applyPatch, structuredPatch } from "diff";

/**
 * The author's change (base → draft) carried onto the page as it is now (disk). Line by line, with no context
 * lines, so changes elsewhere in the file do not stop it; null when the same lines changed on both sides.
 */
export function rebase(base: string, draft: string, disk: string): string | null {
  if (base === disk) return draft;
  const patch = structuredPatch("a", "b", base, draft, "", "", { context: 0 });
  const out = applyPatch(disk, patch, { fuzzFactor: 0 });
  return out === false ? null : out;
}
