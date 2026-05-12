"use client";

import dynamic from "next/dynamic";

const HeroScene = dynamic(() => import("./HeroScene"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 bg-gradient-to-b from-sepia-light via-sepia to-sepia-dark" />
  ),
});

export default function HeroSceneWrapper() {
  return <HeroScene />;
}
