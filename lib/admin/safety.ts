/**
 * What the site must not publish from an admin's draft: raw HTML (only the book's <cite> is allowed) and links
 * whose address is not a web, site, anchor or mail address. Pages render Markdown as HTML, so either would run
 * in a reader's (or the owner's) browser.
 */
const SAFE_HREF = /^(https?:\/\/|\/(?!\/)|#|mailto:)/i;

export function unsafeMarkup(md: string): string[] {
  const out: string[] = [];
  for (const m of md.matchAll(/(?<!\\)<(?!\/?cite>)([a-zA-Z/!?][^>\n]{0,60})/g)) out.push(`Текст садржи HTML ознаку „<${m[1]}…“; дозвољен је само обичан текст.`);
  for (const m of md.matchAll(/\]\(\s*([^)\s]*)/g)) if (!SAFE_HREF.test(m[1])) out.push(`Веза води на „${m[1]}“; дозвољене су само адресе сајтова (https://…) и страна овог сајта.`);
  return out;
}
