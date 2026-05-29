"use client";
import { useEffect, useState } from "react";

/** SSR-safe prefers-reduced-motion. Returns false on the server and first
 *  client render, then the real value after mount (avoids hydration mismatch). */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}
