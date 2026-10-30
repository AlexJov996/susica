import { toMarkdown, type DocNode } from "./doc";
import { joinFile, type Fields } from "./file";
import type { Spec } from "./schema";

/**
 * The file text an edit produces: `raw` (the draft so far, or the published file) with the form's fields and body.
 * Null when that text is the published file itself: nothing to save.
 */
export function contentFor(raw: string, published: string, fields: Fields, doc: DocNode, data?: { values: Record<string, unknown>; specs: Spec[] }): string | null {
  const content = joinFile(raw, { fields, body: toMarkdown(doc), ...data });
  return content === published ? null : content;
}
