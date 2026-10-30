import { Extension, Mark, Node, mergeAttributes, type Editor } from "@tiptap/core";
import { TableKit } from "@tiptap/extension-table";
import StarterKit from "@tiptap/starter-kit";

/**
 * The editor's schema: exactly what lib/admin/doc.ts reads and writes. Attributes the wiki needs to come back
 * byte for byte (a quote's source, a list's marker, a table's alignment row) ride on the standard nodes.
 */

const WikiAttributes = Extension.create({
  name: "wikiAttributes",
  addGlobalAttributes() {
    return [
      {
        types: ["blockquote"],
        attributes: {
          // shown under the quote as „— source“ (admin.css)
          cite: { default: null, renderHTML: (a) => (a.cite ? { "data-cite": a.cite } : {}), parseHTML: (el) => el.getAttribute("data-cite") },
          citeLine: { default: false, renderHTML: () => ({}) },
        },
      },
      { types: ["bulletList"], attributes: { marker: { default: "-" } } },
      { types: ["table"], attributes: { align: { default: "" } } },
    ];
  },
});

/** A link to a page, house or person of the site: `[[target|label]]` (target "!" keeps the text unlinked). */
export const Wikilink = Mark.create({
  name: "wikilink",
  priority: 1100,
  inclusive: false,
  addAttributes() {
    return { target: { default: "" }, bare: { default: false } };
  },
  parseHTML() {
    return [{ tag: "a[data-wiki]", getAttrs: (el) => ({ target: (el as HTMLElement).getAttribute("data-wiki") ?? "", bare: false }) }];
  },
  renderHTML({ mark, HTMLAttributes }) {
    const plain = mark.attrs.target === "!";
    return ["a", mergeAttributes(HTMLAttributes, { "data-wiki": mark.attrs.target, class: plain ? "wl wl-plain" : "wl", title: plain ? "без везе" : mark.attrs.target }), 0];
  },
});

/** An ordinary web link `[text](href)`. */
export const WebLink = Mark.create({
  name: "link",
  inclusive: false,
  addAttributes() {
    return { href: { default: "" } };
  },
  parseHTML() {
    // only web, site and mail addresses become links (a pasted javascript: link stays plain text)
    return [{ tag: "a[href]:not([data-wiki])", getAttrs: (el) => (/^(https?:\/\/|\/(?!\/)|#|mailto:)/i.test((el as HTMLElement).getAttribute("href") ?? "") ? { href: (el as HTMLElement).getAttribute("href") } : false) }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["a", mergeAttributes(HTMLAttributes, { class: "wl wl-web", rel: "noopener" }), 0];
  },
});

/** A photo of the register on its own line: `![[jevtic/1-08.webp]]`. Shown with its caption, moved or removed whole. */
export const Photo = Node.create<{ caption: (file: string) => string | undefined; src: (file: string) => string | undefined }>({
  name: "photo",
  group: "block",
  atom: true,
  draggable: true,
  addOptions() {
    // functions, not maps: Tiptap copies its options, and a picture uploaded later must still find its address;
    // a draft's own picture is not under /photos yet, so `src` gives its private address
    return { caption: () => undefined, src: () => undefined };
  },
  addAttributes() {
    return { file: { default: "" } };
  },
  parseHTML() {
    return [{ tag: "figure[data-photo]", getAttrs: (el) => ({ file: (el as HTMLElement).getAttribute("data-photo") }) }];
  },
  renderHTML({ node }) {
    const file = String(node.attrs.file);
    const caption = this.options.caption(file) || file;
    return ["figure", { "data-photo": file, class: "ed-photo" }, ["img", { src: this.options.src(file) ?? `/photos/${file}`, alt: caption, loading: "lazy" }], ["figcaption", {}, caption]];
  },
});

/** A picture on its own line after the block the cursor is in (`![[file]]`). */
export function insertPhoto(editor: Editor, file: string) {
  const { $from } = editor.state.selection;
  const at = $from.depth ? $from.after(1) : editor.state.doc.content.size;
  editor.chain().focus().insertContentAt(at, { type: "photo", attrs: { file } }).run();
}

export function wikiExtensions({ captions = {}, srcs = {} }: { captions?: Record<string, string>; srcs?: Record<string, string> } = {}) {
  return [
    StarterKit.configure({ codeBlock: false, strike: false, horizontalRule: false, underline: false, link: false, trailingNode: false, heading: { levels: [1, 2, 3, 4] } }),
    TableKit.configure({ table: { resizable: false } }),
    WikiAttributes,
    Wikilink,
    WebLink,
    Photo.configure({ caption: (f) => captions[f], src: (f) => srcs[f] }),
  ];
}
