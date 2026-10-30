"use client";

import { useRef } from "react";
import { nudge, pointAt, type Point } from "@/lib/admin/coords";

type Other = { slug: string; title: string; coords: Point };
type Props = { value: Point | null; onChange: (p: Point) => void; others?: Other[]; title?: string };

const KEYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/**
 * The place's position on the atar sketch: click or touch where it is, or drag the point; the arrow keys move it
 * half a percent. The other places are drawn faintly, to find one's way.
 */
export function CoordsPicker({ value, onChange, others = [], title }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const at = (e: { clientX: number; clientY: number }) => onChange(pointAt(e.clientX, e.clientY, stage.current!.getBoundingClientRect()));

  return (
    <div className="cp">
      <div
        ref={stage}
        className="cp-stage"
        // a tap or click places the point; the page still scrolls under a finger (only the point itself drags)
        onClick={(e) => (dragging.current ? (dragging.current = false) : at(e))}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/photos/atar/skica.webp" width={874} height={648} alt="Скица разграничења Сушице" draggable={false} />
        {others.map((o) => (
          <span key={o.slug} className="cp-other" style={{ left: `${o.coords[0]}%`, top: `${o.coords[1]}%` }} title={o.title} />
        ))}
        {value && (
          <span
            className="cp-mine"
            role="slider"
            tabIndex={0}
            aria-label={`Положај: ${title ?? "место"}`}
            aria-valuetext={`слева ${value[0]} %, одозго ${value[1]} %`}
            style={{ left: `${value[0]}%`, top: `${value[1]}%` }}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.currentTarget.setPointerCapture?.(e.pointerId);
              dragging.current = false;
              const move = (ev: PointerEvent) => ((dragging.current = true), at(ev));
              const up = () => {
                window.removeEventListener("pointermove", move);
                window.removeEventListener("pointerup", up);
                window.removeEventListener("pointercancel", up);
              };
              window.addEventListener("pointermove", move);
              window.addEventListener("pointerup", up);
              window.addEventListener("pointercancel", up); // a drag the phone interrupts (a call, a gesture)
            }}
            onKeyDown={(e) => {
              const k = KEYS[e.key];
              if (!k) return;
              e.preventDefault();
              onChange(nudge(value, k[0], k[1]));
            }}
          >
            {title && <span className="cp-lbl">{title}</span>}
          </span>
        )}
      </div>
      <p className="hint">
        {value ? `Слева ${value[0]} %, одозго ${value[1]} %. ` : "Место још нема положај. "}
        Кликните на скицу где је место, или превуците тачку; стрелице на тастатури је померају мало.
      </p>
    </div>
  );
}
