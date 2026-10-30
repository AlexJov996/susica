"use client";

import Link from "next/link";
import { useState } from "react";
import { KINDS } from "@/components/atar/kinds";
import type { AdminPlace } from "@/lib/admin/atar";

type Row = AdminPlace & { draft: string | null };

/** Every place on the sketch; a point opens that place's form, where its position is moved. */
export function AtarOverview({ places }: { places: Row[] }) {
  const [hover, setHover] = useState<string | null>(null);
  const href = (p: Row) => `/admin/strane/${p.path.slice("wiki/".length)}`;
  return (
    <>
      <div className="cp-stage ao-stage">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/photos/atar/skica.webp" width={874} height={648} alt="Скица разграничења Сушице" />
        {places.map((p) => (
          <Link
            key={p.path}
            href={href(p)}
            className={`ao-pt k-${p.kind}${p.draft ? " draft" : ""}`}
            style={{ left: `${p.coords[0]}%`, top: `${p.coords[1]}%` }}
            aria-label={p.title}
            onMouseEnter={() => setHover(p.path)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(p.path)}
            onBlur={() => setHover(null)}
          >
            {hover === p.path && <span className="cp-lbl">{p.title}{p.draft ? ` · ${p.draft}` : ""}</span>}
          </Link>
        ))}
      </div>
      <p className="hint">Кликните на тачку да бисте отворили то место и померили га на скици. Тачке са црвеним прстеном већ имају нацрт.</p>
      {KINDS.map(({ kind, plural }) => {
        const list = places.filter((p) => p.kind === kind);
        if (!list.length) return null;
        return (
          <section key={kind} className="adm-group">
            <h3>{plural}</h3>
            <ul className="ao-list">
              {list.map((p) => (
                <li key={p.path}>
                  <Link href={href(p)}>{p.title}</Link>
                  {p.approx && <span className="when"> · приближно</span>}
                  {p.draft && <span className="when"> · {p.draft}</span>}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
