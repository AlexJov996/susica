"use client";

import { useEffect, useRef } from "react";

/**
 * The village name at full width in the footer, rising letter by letter as the footer scrolls in.
 * The footer persists across client navigation, so the scroll trigger is created once, on mount.
 */
export function FooterMark({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !ref.current) return;
    let revert: (() => void) | undefined;
    (async () => {
      const { gsap } = await import("gsap");
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      gsap.registerPlugin(ScrollTrigger);
      const el = ref.current;
      if (!el) return;
      const ctx = gsap.context(() => {
        gsap.fromTo(el.querySelectorAll('[aria-hidden="true"]'), { yPercent: 105 }, { yPercent: 0, ease: "none", stagger: 0.06, scrollTrigger: { trigger: el.parentElement, start: "top 85%", end: "bottom bottom", scrub: 0.6 } });
      });
      revert = () => ctx.revert();
    })();
    return () => revert?.();
  }, []);
  return (
    <p ref={ref} className="overflow-hidden whitespace-nowrap font-display text-[23vw] font-medium leading-[0.78] tracking-[-0.05em] text-film-gold">
      {/* read once as text; the letters that rise one by one are decoration */}
      <span className="sr-only">{text}</span>
      {[...text].map((ch, i) => (
        <span key={i} aria-hidden="true" style={{ display: "inline-block" }}>{ch}</span>
      ))}
    </p>
  );
}
