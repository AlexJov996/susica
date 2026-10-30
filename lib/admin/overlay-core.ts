import type { PreviewOverlay } from "@/lib/content/wikiFs";
import { appendRows } from "./register";
import { canPreview, type Actor } from "./rules";
import { unsafeMarkup } from "./safety";

type DraftRow = { id: string; path: string; content: string; authorId: string; status: string };

/**
 * The draft a request shows in place of its wiki file: only in draft mode, only with the draft cookie, and only
 * to the draft's author or the owner. Anything else is no overlay: the visitor sees the published site.
 */
type ImageRow = { id: string; file: string; width: number; height: number; caption: string; source: string; author: string };

export async function overlayFor(
  req: { enabled: boolean; cookie: string | undefined; actor: Actor | null },
  deps: { getDraft: (id: string) => Promise<DraftRow | null>; draftImages?: (draftId: string) => Promise<ImageRow[]>; register?: () => Promise<string> },
): Promise<PreviewOverlay> {
  const none: PreviewOverlay = { files: new Map(), images: new Map() };
  if (!req.enabled || !req.cookie || !req.actor) return none;
  const draft = await deps.getDraft(req.cookie);
  if (!draft || !canPreview(req.actor, draft)) return none;
  // a draft that could run script is never put on a page, not even for its author or the owner
  if (unsafeMarkup(draft.content).length) return none;
  const files = new Map<string, string | null>([[draft.path, draft.content]]);
  const imgs = (await deps.draftImages?.(draft.id)) ?? [];
  if (imgs.length && deps.register) {
    // the draft's pictures join the register as approval will add them (a register draft already holds its rows)
    const base = files.get("wiki/photos.md") ?? (await deps.register());
    files.set("wiki/photos.md", appendRows(base, imgs.map((i) => ({ file: i.file, caption: i.caption, source: i.source, author: i.author, skip: false }))));
  }
  return { files, images: new Map(imgs.map((i) => [i.file, { src: `/api/admin/slika/${i.id}`, width: i.width, height: i.height }])) };
}
