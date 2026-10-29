"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// The quiet layer on every page (spec §8): parts of a page rise into view once, the footer name rises
// letter by letter with the scroll. Nothing is hidden before this runs or under reduced motion.
const TARGETS = "main .prose-film > *, main figure, main [data-in-item], main h1, main h2";

export function QuietLayer() {
  const pathname = usePathname();
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const els = Array.from(document.querySelectorAll<HTMLElement>(TARGETS)).filter((el) => el.getBoundingClientRect().top > innerHeight * 0.9);
    els.forEach((el) => el.classList.add("q-wait"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("q-in");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    els.forEach((el) => io.observe(el));

    let revertMark: (() => void) | undefined;
    (async () => {
      const mark = document.querySelector<HTMLElement>("[data-mark]");
      if (!mark || mark.dataset.split) return;
      const { gsap } = await import("gsap");
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      gsap.registerPlugin(ScrollTrigger);
      const text = mark.textContent ?? "";
      mark.dataset.split = "1";
      mark.replaceChildren(...[...text].map((ch) => Object.assign(document.createElement("span"), { textContent: ch, style: "display:inline-block" })));
      const tween = gsap.fromTo(mark.children, { yPercent: 105 }, { yPercent: 0, ease: "none", stagger: 0.06, scrollTrigger: { trigger: mark.parentElement, start: "top 85%", end: "bottom bottom", scrub: 0.6 } });
      revertMark = () => tween.scrollTrigger?.kill();
    })();
    return () => {
      io.disconnect();
      revertMark?.();
    };
  }, [pathname]);
  return null;
}
