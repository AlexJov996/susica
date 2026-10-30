"use client";

import { EditorContent, useEditor, useEditorState, type Editor as TiptapEditor } from "@tiptap/react";
import { useEffect, useRef, useState } from "react";
import type { DocNode } from "@/lib/admin/doc";
import type { LinkChoice } from "@/lib/admin/links";
import { wikiExtensions } from "./editor/extensions";

type Props = {
  value: DocNode;
  onChange: (doc: DocNode) => void;
  /** Register captions and a draft's own picture addresses; the form adds to them as pictures are uploaded. */
  captions?: Record<string, string>;
  srcs?: Record<string, string>;
  /** „🖼 Слика“: the form opens its picture picker. */
  onPhoto?: () => void;
  onReady?: (editor: TiptapEditor) => void;
};

/** The Word-like editor of a wiki body. It reads and gives back the document of lib/admin/doc.ts. */
export function Editor({ value, onChange, captions = {}, srcs = {}, onPhoto, onReady }: Props) {
  const editor = useEditor({
    extensions: wikiExtensions({ captions, srcs }),
    onCreate: ({ editor }) => onReady?.(editor as TiptapEditor),
    content: value,
    immediatelyRender: false,
    editorProps: { attributes: { class: "ed-text", "aria-label": "Текст стране", role: "textbox", "aria-multiline": "true" } },
    onUpdate: ({ editor }) => onChange(editor.getJSON() as DocNode),
  });
  if (!editor) return <div className="ed"><div className="ed-text ed-loading">Учитава се…</div></div>;
  return (
    <div className="ed">
      <Toolbar editor={editor} onPhoto={onPhoto} />
      <EditorContent editor={editor} />
    </div>
  );
}

function Toolbar({ editor, onPhoto }: { editor: TiptapEditor; onPhoto?: () => void }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      heading: e.isActive("heading", { level: 2 }),
      quote: e.isActive("blockquote"),
      cite: (e.getAttributes("blockquote").cite as string | null) ?? "",
      list: e.isActive("bulletList"),
      table: e.isActive("table"),
      link: e.isActive("wikilink") || e.isActive("link"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const [picking, setPicking] = useState(false);
  const run = () => editor.chain().focus();
  const B = ({ on, label, title, act, disabled }: { on?: boolean; label: React.ReactNode; title: string; act: () => void; disabled?: boolean }) => (
    <button type="button" className="ed-tool" aria-pressed={on} title={title} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={act}>
      {label}
    </button>
  );
  return (
    <div className="ed-bar" role="toolbar" aria-label="Обликовање текста">
      <B on={s.bold} title="Подебљано (Ctrl+B)" label={<><b>Б</b> Подебљано</>} act={() => run().toggleBold().run()} />
      <B on={s.italic} title="Курзив (Ctrl+I)" label={<><i>К</i> Курзив</>} act={() => run().toggleItalic().run()} />
      <B on={s.heading} title="Наслов одељка" label="Наслов одељка" act={() => run().toggleHeading({ level: 2 }).run()} />
      <B on={s.quote} title="Цитат из књиге" label="❝ Цитат" act={() => run().toggleBlockquote().run()} />
      <B on={s.link || picking} title="Веза ка страни, кући или особи" label="🔗 Веза" act={() => setPicking((p) => !p)} />
      <B on={s.list} title="Листа" label="• Листа" act={() => run().toggleBulletList().run()} />
      {onPhoto && <B title="Слика из регистра или нова" label="🖼 Слика" act={onPhoto} />}
      <B on={s.table} title="Табела" label="▦ Табела" act={() => (s.table ? run().deleteTable().run() : run().insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run())} />
      <span className="ed-sep" />
      <B title="Поништи (Ctrl+Z)" label="↶ Поништи" disabled={!s.canUndo} act={() => run().undo().run()} />
      <B title="Понови (Ctrl+Shift+Z)" label="↷ Понови" disabled={!s.canRedo} act={() => run().redo().run()} />
      {s.table && (
        <div className="ed-sub">
          <B title="Додај ред" label="+ ред" act={() => run().addRowAfter().run()} />
          <B title="Додај колону" label="+ колона" act={() => run().addColumnAfter().run()} />
          <B title="Обриши ред" label="− ред" act={() => run().deleteRow().run()} />
          <B title="Обриши колону" label="− колона" act={() => run().deleteColumn().run()} />
        </div>
      )}
      {s.quote && (
        <div className="ed-sub">
          <label className="ed-cite">
            Извор цитата
            <input
              className="adm-field"
              value={s.cite}
              placeholder="нпр. Јевтић, 2020"
              onChange={(e) => editor.chain().updateAttributes("blockquote", { cite: e.target.value || null }).run()}
            />
          </label>
        </div>
      )}
      {picking && <LinkPicker editor={editor} active={s.link} onDone={() => setPicking(false)} />}
    </div>
  );
}

function LinkPicker({ editor, active, onDone }: { editor: TiptapEditor; active: boolean; onDone: () => void }) {
  const [q, setQ] = useState(() => {
    const { from, to } = editor.state.selection;
    return editor.state.doc.textBetween(from, to, " ").slice(0, 60);
  });
  const [hits, setHits] = useState<LinkChoice[]>([]);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  useEffect(() => {
    const t = setTimeout(async () => {
      if (q.trim().length < 2) return setHits([]);
      const res = await fetch(`/api/admin/veze?q=${encodeURIComponent(q)}`);
      if (res.ok) setHits(await res.json());
    }, 200);
    return () => clearTimeout(t);
  }, [q]);
  const choose = (c: LinkChoice) => {
    const mark = { target: c.target, bare: false };
    const chain = editor.chain().focus();
    if (editor.state.selection.empty) chain.insertContent({ type: "text", text: c.label.split(" · ")[0].replace(/, \d+\.$/, ""), marks: [{ type: "wikilink", attrs: mark }] }).run();
    else chain.extendMarkRange("wikilink").setMark("wikilink", mark).run();
    onDone();
  };
  return (
    <div className="ed-sub ed-links">
      <label className="ed-cite">
        Тражи страну, кућу или особу
        <input ref={input} className="adm-field" value={q} onChange={(e) => setQ(e.target.value)} placeholder="нпр. црква, Крстић, 1455" onKeyDown={(e) => e.key === "Escape" && onDone()} />
      </label>
      {hits.length > 0 && (
        <ul className="ed-hits">
          {hits.map((h) => (
            <li key={h.target}>
              <button type="button" onClick={() => choose(h)}>
                {h.label} <small>{h.kind}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
      {q.trim().length >= 2 && hits.length === 0 && <p className="ed-none">Ништа није нађено.</p>}
      {active && (
        <button type="button" className="adm-btn small danger" onClick={() => (editor.chain().focus().extendMarkRange("wikilink").unsetMark("wikilink").extendMarkRange("link").unsetMark("link").run(), onDone())}>
          Уклони везу
        </button>
      )}
    </div>
  );
}
