"use client";

import Image from "next/image";
import { useState } from "react";
import type { MestoKind } from "@/lib/content/types";
import { KINDS } from "./kinds";

export type MapPlace = { slug: string; title: string; kind: MestoKind; coords: [number, number]; approx: boolean; href: string };

/**
 * The village land on the boundary sketch (Јевтић 2020, део 1): every place is a link at its approximate position.
 * Layers switch kinds of places on and off; „Литије“ draws the procession route the book describes.
 * `compact` (home page, place pages) shows the points only.
 */
export function AtarMap({ places, route, compact = false, current }: { places: MapPlace[]; route: string[]; compact?: boolean; current?: string }) {
  const [on, setOn] = useState<Record<MestoKind, boolean>>({ voda: true, brdo: true, potez: true, objekat: true });
  const [showRoute, setShowRoute] = useState(false);
  // on a touch screen the points sit closer than a finger: the first tap names the place, the second opens it
  const [picked, setPicked] = useState<string | null>(null);
  const bySlug = new Map(places.map((p) => [p.slug, p]));
  const stops = route.map((s) => bySlug.get(s)).filter((p): p is MapPlace => !!p);

  return (
    <figure className={`atar-map${compact ? " compact" : ""}`}>
      <div className="atar-stage">
        <Image src="/photos/atar/skica.webp" width={874} height={648} alt="Скица разграничења села Сушице, размера 1:30 000" sizes="(min-width: 1024px) 64rem, 100vw" />
        {showRoute && (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <polyline points={stops.map((p) => p.coords.join(",")).join(" ")} />
          </svg>
        )}
        {places.map((p) => {
          const hidden = !on[p.kind];
          return (
            <a
              key={p.slug}
              href={p.href}
              className={`atar-pt k-${p.kind}${picked === p.slug ? " sel" : ""}`}
              onClick={(e) => {
                if (e.detail === 0 || picked === p.slug) return; // keyboard, or the second tap: follow the link
                e.preventDefault();
                setPicked(p.slug);
              }}
              style={{ left: `${p.coords[0]}%`, top: `${p.coords[1]}%` }}
              aria-current={current === p.slug ? "page" : undefined}
              hidden={hidden}
              tabIndex={hidden ? -1 : undefined}
            >
              <span className="lbl">{p.title}</span>
            </a>
          );
        })}
      </div>
      {!compact && (
        <div className="atar-tools" role="group" aria-label="Слојеви мапе">
          {KINDS.map(({ kind, plural }) => (
            <button key={kind} type="button" className={`k-${kind}`} aria-pressed={on[kind]} onClick={() => setOn({ ...on, [kind]: !on[kind] })}>
              {plural}
            </button>
          ))}
          {stops.length > 1 && (
            <button type="button" className="route" aria-pressed={showRoute} onClick={() => setShowRoute(!showRoute)}>
              Литије
            </button>
          )}
        </div>
      )}
      <figcaption className="meta">
        {showRoute && <span className="block">Пут литија: {stops.map((p) => p.title).join(" → ")}.</span>}
        Положаји су приближни. Скица разграничења: Јевтић 2020, део 1.
      </figcaption>
    </figure>
  );
}
