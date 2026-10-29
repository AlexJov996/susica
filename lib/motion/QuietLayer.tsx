"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// The quiet layer on every page (spec §8): parts of a page rise into view once, re-run on every route.
// Nothing is hidden before this runs or under reduced motion. The footer name has its own FooterMark.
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

    return () => io.disconnect();
  }, [pathname]);
  return null;
}
