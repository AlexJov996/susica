import type { Overlay } from "@/lib/content/wikiFs";
import { canPreview, type Actor } from "./rules";
import { unsafeMarkup } from "./safety";

type DraftRow = { id: string; path: string; content: string; authorId: string; status: string };

/**
 * The draft a request shows in place of its wiki file: only in draft mode, only with the draft cookie, and only
 * to the draft's author or the owner. Anything else is no overlay: the visitor sees the published site.
 */
export async function overlayFor(
  req: { enabled: boolean; cookie: string | undefined; actor: Actor | null },
  deps: { getDraft: (id: string) => Promise<DraftRow | null> },
): Promise<Overlay> {
  if (!req.enabled || !req.cookie || !req.actor) return new Map();
  const draft = await deps.getDraft(req.cookie);
  if (!draft || !canPreview(req.actor, draft)) return new Map();
  // a draft that could run script is never put on a page, not even for its author or the owner
  if (unsafeMarkup(draft.content).length) return new Map();
  return new Map([[draft.path, draft.content]]);
}
