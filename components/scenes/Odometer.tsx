"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import type { PhotoInfo } from "@/lib/content/photos";
import { useScene } from "@/lib/motion/useScene";

export interface OdometerItem {
  /** Four digits shown on the counter, e.g. "1455". */
  year: string;
  /** How the year reads in text, e.g. "1690–1737"; defaults to `year`. */
  yearLabel?: string;
  title: string;
  summary: string;
  href: string;
  photo: PhotoInfo | null;
}

/**
 * The timeline as an odometer (mockups/v2/e-film.html): each digit rolls to the next year while the
 * pictures stack and the story beside them changes. At rest (no script, reduced motion) it is a plain list.
 */
export function Odometer({ items, heading }: { items: OdometerItem[]; heading: string }) {
  const ref = useRef<HTMLElement>(null);
  const n = items.length;
  useScene(ref, {
    hold: Math.max(3, Math.round(n / 2)),
    build(tl, { q }) {
      const cols = q("[data-odo-col]");
      const pics = q(".odo-pic");
      const notes = q(".odo-note");
      const step = 1 / n;
      for (let i = 1; i < n; i++) {
        const at = i * step - step * 0.35;
        cols.forEach((c) => tl.to(c, { yPercent: -(100 / n) * i, duration: step * 0.5, ease: "power3.inOut" }, at));
        tl.fromTo(pics[i], { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: step * 0.55, ease: "power3.inOut" }, at)
          .to(notes[i - 1], { autoAlpha: 0, y: -24, duration: step * 0.2 }, at)
          .fromTo(notes[i], { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: step * 0.25 }, at + step * 0.2);
        const img = pics[i]?.querySelector("img");
        if (img) tl.fromTo(img, { scale: 1.2 }, { scale: 1, duration: step * 0.8, ease: "power2.out" }, at);
      }
      tl.fromTo(q(".odo-bar i"), { scaleX: 1 / n }, { scaleX: 1, duration: 1 - step * 0.35 }, 0);
    },
  });

  const digits = [0, 1, 2, 3].map((d) => items.map((i) => i.year.padStart(4, "0")[d]));
  return (
    <section ref={ref} className="scene odo" aria-label={heading}>
      <div className="scene-stage odo-stage">
        <h2 className="odo-heading">{heading}</h2>
        <div className="odo-grid">
          <div className="odo-left">
            <div className="odo-num" aria-hidden="true">
              {digits.map((col, d) => (
                <span key={d} className="odo-col" data-odo-col>
                  {/* digits are drawn from data-d so the counter is not read as text */}
                  {col.map((ch, i) => (
                    <span key={i} data-d={ch} />
                  ))}
                </span>
              ))}
            </div>
            <ol className="odo-notes">
              {items.map((i) => (
                <li key={i.href} className="odo-note">
                  <b className="odo-year nums">{i.yearLabel ?? i.year}</b>
                  <h3>{i.title}</h3>
                  <p>{i.summary}</p>
                  <Link href={i.href} className="odo-link">Отвори страну →</Link>
                </li>
              ))}
            </ol>
          </div>
          <div className="odo-pics" aria-hidden="true">
            {items.map((i) => (
              <figure key={i.href} className="odo-pic">
                {i.photo && <Image src={i.photo.src} unoptimized={i.photo.unoptimized} width={i.photo.width} height={i.photo.height} alt="" sizes="(min-width: 768px) 45vw, 100vw" />}
              </figure>
            ))}
          </div>
        </div>
        <div className="odo-bar" aria-hidden="true"><i /></div>
      </div>
    </section>
  );
}
