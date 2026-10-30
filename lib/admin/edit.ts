import { toMarkdown, type DocNode } from "./doc";
import { joinFile, type Fields } from "./file";

/**
 * The file text an edit produces: `raw` (the draft so far, or the published file) with the form's fields and body.
 * Null when that text is the published file itself: nothing to save.
 */
export function contentFor(raw: string, published: string, fields: Fields, doc: DocNode): string | null {
  const content = joinFile(raw, { fields, body: toMarkdown(doc) });
  return content === published ? null : content;
}
