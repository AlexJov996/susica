"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import type { PhotoInfo } from "@/lib/content/photos";
import { useScene } from "@/lib/motion/useScene";

/**
 * Opening scene (mockups/v2/e-film.html): a small archival print grows from a window to the whole screen
 * while the two lines of the title move apart. At rest it is the full photograph with the title and lead.
 */
export function WindowGrow({ photo, lineA, lineB, lead, cta }: { photo: PhotoInfo | null; lineA: string; lineB: string; lead: string; cta: { href: string; label: string } }) {
  const ref = useRef<HTMLElement>(null);
  useScene(ref, {
    hold: 2,
    build(tl, { q, phone }) {
      tl.fromTo(q(".grow-pic"), { clipPath: phone ? "inset(30% 18% 30% 18%)" : "inset(26% 38% 26% 38%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.6, ease: "power2.inOut" }, 0)
        .fromTo(q(".grow-pic img"), { scale: 1.35 }, { scale: 1, duration: 0.6, ease: "power2.inOut" }, 0)
        .fromTo(q(".split-a"), { x: () => innerWidth * 0.18 }, { x: 0, duration: 0.55, ease: "power2.inOut" }, 0.05)
        .fromTo(q(".split-b"), { x: () => -innerWidth * 0.18 }, { x: 0, duration: 0.55, ease: "power2.inOut" }, 0.05)
        .fromTo(q(".grow-copy > *"), { y: 40 }, { y: 0, stagger: 0.06, duration: 0.2, ease: "power3.out" }, 0.66)
        .to(q(".grow-copy > *"), { opacity: 1, stagger: 0.06, duration: 0.2 }, 0.66);
    },
  });
  return (
    <section ref={ref} className="scene grow-hero" aria-label={`${lineA} ${lineB}`}>
      <div className="scene-stage grow-stage">
        <div className="grow-pic">
          {photo && <Image src={photo.src} width={photo.width} height={photo.height} alt={photo.caption} priority sizes="100vw" />}
        </div>
        <h1 className="grow-title">
          <span className="split-a">{lineA}</span> <span className="split-b">{lineB}</span>
        </h1>
        <div className="grow-copy">
          <p>{lead}</p>
          <Link href={cta.href} className="grow-cta">{cta.label}</Link>
        </div>
      </div>
    </section>
  );
}
