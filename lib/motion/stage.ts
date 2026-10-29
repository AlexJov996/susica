// Scroll scenes (port of mockups/v2/stage.js): a tall section whose stage sticks to the viewport while a
// GSAP timeline is scrubbed by the scroll. The finished composition is what reduced motion, a phone set to
// "rest", no script and a failed import all show.
import type { gsap as GSAP } from "gsap";

export type PhonePlan = "same" | "rest";
export type SceneMode = "live" | "rest";

export function sceneMode({ reduced, phone, phonePlan }: { reduced: boolean; phone: boolean; phonePlan: PhonePlan }): SceneMode {
  if (reduced) return "rest";
  if (phone && phonePlan === "rest") return "rest";
  return "live";
}

export interface SceneContext {
  q: (selector: string) => HTMLElement[];
  phone: boolean;
}

export interface SceneOptions {
  hold: number;
  build: (tl: gsap.core.Timeline, ctx: SceneContext) => void;
  phone?: PhonePlan;
  scrub?: boolean | number;
  onMode?: (mode: SceneMode) => void;
}

export function createScene(gsap: typeof GSAP, root: HTMLElement, { hold, build, phone = "same", scrub = true, onMode }: SceneOptions) {
  const q = (sel: string) => Array.from(root.querySelectorAll<HTMLElement>(sel));
  const mm = gsap.matchMedia();
  mm.add({ motion: "(prefers-reduced-motion: no-preference)", phone: "(max-width: 767px)" }, (c) => {
    const isPhone = !!c.conditions?.phone;
    const mode = sceneMode({ reduced: !c.conditions?.motion, phone: isPhone, phonePlan: phone });
    onMode?.(mode);
    if (mode === "rest") {
      root.classList.add("is-rest");
      return () => root.classList.remove("is-rest");
    }
    root.classList.add("is-live");
    root.style.setProperty("--hold", String(hold));
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: root, start: "top top", end: "bottom bottom", scrub, invalidateOnRefresh: true },
    });
    build(tl, { q, phone: isPhone });
    // pad to exactly 1 so positions in build() read as fractions of the hold
    if (tl.duration() < 1) tl.to({}, { duration: 1 - tl.duration() }, tl.duration());
    return () => {
      root.classList.remove("is-live");
      root.style.removeProperty("--hold");
    };
  });
  return mm;
}
