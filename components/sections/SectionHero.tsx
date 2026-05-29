// components/sections/SectionHero.tsx
"use client";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";

interface Props {
  kicker: string;
  title: string;
  summary: string;
  /** when false: animated gradient placeholder (no media yet) */
  ready: boolean;
  mp4: string;
  webm: string;
  poster: string;
  alt: string;
}

export function SectionHero({
  kicker, title, summary, ready, mp4, webm, poster, alt,
}: Props) {
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const items = el.querySelectorAll("[data-hero-item]");
    gsap.fromTo(
      items,
      { y: 24, opacity: 0 },
      { y: 0, opacity: 1, duration: 1, stagger: 0.15, ease: "power3.out", delay: 0.2 },
    );
  }, []);

  const reduce =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <section className="relative h-[70vh] min-h-[460px] w-full overflow-hidden bg-bark">
      {ready && !reduce ? (
        <video
          className="absolute inset-0 h-full w-full object-cover"
          autoPlay muted loop playsInline poster={poster} aria-label={alt}
        >
          <source src={webm} type="video/webm" />
          <source src={mp4} type="video/mp4" />
        </video>
      ) : ready ? (
        // reduced motion: poster only
        // eslint-disable-next-line @next/next/no-img-element
        <img src={poster} alt={alt} className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-bark via-soil to-leaf-dry animate-[pulse_6s_ease-in-out_infinite]" />
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-bark/85 via-bark/30 to-transparent" />

      <div
        ref={textRef}
        className="container-wide relative z-10 flex h-full flex-col justify-end pb-14 md:pb-20"
      >
        <p data-hero-item className="font-sans text-xs uppercase tracking-[0.3em] text-sepia/80 mb-3">
          {kicker}
        </p>
        <h1 data-hero-item className="font-serif text-5xl md:text-7xl text-sepia-light leading-[1.05] mb-4 max-w-3xl">
          {title}
        </h1>
        <p data-hero-item className="font-serif text-lg md:text-2xl text-sepia/90 max-w-2xl leading-relaxed">
          {summary}
        </p>
      </div>
    </section>
  );
}
