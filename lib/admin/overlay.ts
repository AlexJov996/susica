import { cookies, draftMode } from "next/headers";
import { cache } from "react";
import { setOverlayProvider } from "@/lib/content/wikiFs";
import { currentActor } from "./auth";
import { overlayFor } from "./overlay-core";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { draftImages, getDraft } from "./store";

export const DRAFT_COOKIE = "susica-nacrt";

/**
 * Imported by the site layout: in draft mode, the loaders read the previewed draft. Static renders never get here.
 * Once per request: a page reads a hundred wiki files, and each would otherwise look the draft up again.
 */
const currentOverlay = cache(async () => {
  let enabled = false;
  try {
    enabled = (await draftMode()).isEnabled;
  } catch {
    return new Map(); // outside a request (build, scripts)
  }
  if (!enabled) return new Map();
  return overlayFor({ enabled, cookie: (await cookies()).get(DRAFT_COOKIE)?.value, actor: await currentActor() }, { getDraft, draftImages, register: () => readFile(join(process.cwd(), "wiki/photos.md"), "utf-8") });
});

setOverlayProvider(currentOverlay);
