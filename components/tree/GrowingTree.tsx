"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { LaidNode } from "@/lib/tree/layout";
import type { TreeNode } from "@/lib/tree/types";
import { useScene } from "@/lib/motion/useScene";
import { GrowingTree as Engine } from "./engine";

/**
 * The house tree as a scroll scene (mockups/tree/1-drvo.html): it grows generation by generation while the
 * stage is held, then stays free to zoom, drag and search. Every person is a button; the card leads to
 * their page. Under reduced motion it is simply the grown tree.
 */
const depth = (t: TreeNode): number => (t.children.length ? 1 + Math.max(...t.children.map(depth)) : 0);

export function GrowingTree({ data, title, houseName, email, headingLevel = 2 }: { data: TreeNode; title: string; houseName: string; email?: string; headingLevel?: 1 | 2 }) {
  const scene = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const tree = useRef<Engine | null>(null);
  // the server page already knows how deep the tree goes; the engine reports the same number once it runs
  const [gen, setGen] = useState<{ n: number; total: number; names: string[] }>(() => ({ n: 0, total: depth(data), names: [] }));
  const [sel, setSel] = useState<LaidNode | null>(null);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<LaidNode[]>([]);

  useEffect(() => {
    const t = new Engine(box.current!, { data, onGen: (n, total, names) => setGen({ n, total, names }), onSelect: setSel });
    tree.current = t;
    const fit = () => t.resize();
    addEventListener("load", fit);
    return () => {
      removeEventListener("load", fit);
      t.destroy();
      tree.current = null;
    };
  }, [data]);

  useScene(scene, {
    hold: typeof matchMedia !== "undefined" && matchMedia("(max-width: 767px)").matches ? 2 : 4,
    build(tl) {
      const s = { p: 0 };
      tl.to(s, { p: 1, duration: 1, onUpdate: () => tree.current?.setProgress(s.p) }, 0);
      // the stage changes height when the scene goes live
      requestAnimationFrame(() => tree.current?.resize());
    },
  });

  const go = (n: LaidNode) => {
    tree.current?.focus(n);
    setHits([]);
    setQ(n.node.name);
  };
  // a house with several founders has a root that is not a person: its founders are generation 1
  const offset = data.house ? 0 : 1;
  const H = headingLevel === 1 ? "h1" : "h2";
  const line: string[] = [];
  for (let k = sel?.p; k; k = k.p) if (!k.node.house) line.push(k.node.name);
  const names = gen.names.length > 4 ? `${gen.names.slice(0, 4).join(", ")} и још ${gen.names.length - 4}` : gen.names.join(", ");

  return (
    <section ref={scene} className="scene tree" aria-label={title}>
      <div className="scene-stage tree-stage">
        <aside className="tree-side">
          <H className="tree-title">{title}</H>
          <p className="tree-gen" aria-live="polite">
            <b>Колено {Math.max(1, gen.n + offset)} од {gen.total + offset}</b>
            <span>{names}</span>
          </p>
          <form
            className="tree-find"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              const first = tree.current?.find(q)[0];
              if (first) go(first);
            }}
          >
            <label htmlFor={`q-${data.id}`}>Пронађите претка</label>
            <input
              id={`q-${data.id}`}
              type="search"
              placeholder="нпр. Јован или Jovan"
              autoComplete="off"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setHits(tree.current?.find(e.target.value).slice(0, 5) ?? []);
              }}
            />
            {hits.length > 0 && (
              <div className="tree-hits">
                {hits.map((n) => (
                  <button key={n.id} type="button" onClick={() => go(n)}>
                    <b>{n.node.name}</b>
                    {n.node.years ? ` ${n.node.years}` : ""}
                    <span>{n.p && !n.p.node.house ? `од ${n.p.node.name}` : "родоначелник"}</span>
                  </button>
                ))}
              </div>
            )}
          </form>
          {sel ? (
            <div className="tree-card">
              <span className="ph" aria-hidden="true">{sel.node.name[0]}</span>
              <div>
                <h3>{sel.node.name}</h3>
                <p className="meta nums">{[sel.node.years, sel.node.spouse && `× ${sel.node.spouse}`, `колено ${sel.d + offset}`].filter(Boolean).join(" · ")}</p>
                <p className="bio">{line.length ? `Лоза: ${line.join(" ← ")}.` : "Родоначелник куће."}</p>
                <div className="tree-actions">
                  <Link href={sel.node.href!} className="tree-more">Цела страна</Link>
                  {email && (
                    <a className="tree-add" href={`mailto:${email}?subject=${encodeURIComponent(`Сушица — ${sel.node.name} (${houseName})`)}`}>
                      Додај фотографију или причу
                    </a>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <p className="tree-card empty">Кликните на име на стаблу или потражите претка по имену.</p>
          )}
        </aside>
        <a className="tree-skip" href={`#posle-${data.id}`}>Прескочи стабло</a>
        <div ref={box} className="tree-box" role="group" aria-label="Стабло; свака особа је дугме">
          <canvas aria-hidden="true" />
          <div className="people" />
          <div className="tree-zoom" role="group" aria-label="Увећање">
            <button type="button" aria-label="Увећај" onClick={() => tree.current?.zoomAt(1.6)}>+</button>
            <button type="button" aria-label="Умањи" onClick={() => tree.current?.zoomAt(0.625)}>−</button>
            <button type="button" aria-label="Цело стабло" onClick={() => tree.current?.reset()}>↺</button>
          </div>
        </div>
      </div>
      <span id={`posle-${data.id}`} tabIndex={-1} />
    </section>
  );
}
