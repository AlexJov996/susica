"use client";

import { type RefObject, useLayoutEffect, useState } from "react";
import { createScene, type SceneOptions } from "./stage";

/** Runs a scroll scene on the element; `live` is false under reduced motion and before the script loads. */
export function useScene(ref: RefObject<HTMLElement | null>, opts: Omit<SceneOptions, "onMode">): { live: boolean } {
  const [live, setLive] = useState(false);
  useLayoutEffect(() => {
    let cancelled = false;
    let revert: (() => void) | undefined;
    (async () => {
      const { gsap } = await import("gsap");
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");
      gsap.registerPlugin(ScrollTrigger);
      if (cancelled || !ref.current) return;
      const mm = createScene(gsap, ref.current, { ...opts, onMode: (m) => setLive(m === "live") });
      revert = () => mm.revert();
      requestAnimationFrame(() => ScrollTrigger.refresh());
    })();
    return () => {
      cancelled = true;
      revert?.();
    };
    // the scene is built once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { live };
}
