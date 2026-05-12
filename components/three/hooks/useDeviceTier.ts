"use client";

import { useEffect, useState } from "react";

export type DeviceTier = "low" | "mid" | "high";

interface TierConfig {
  tier: DeviceTier;
  dpr: [number, number];
  bloom: boolean;
  shadows: boolean;
  tubeRadialSegments: number;
  tubeTubularSegments: number;
  particleCount: number;
  antialias: boolean;
  prefersReducedMotion: boolean;
  grassCount: number;
  leafCount: number;
}

export function useDeviceTier(): TierConfig {
  const [config, setConfig] = useState<TierConfig>(() => DEFAULT_MID);

  useEffect(() => {
    const cores = navigator.hardwareConcurrency ?? 4;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
    const coarsePointer = matchMedia("(pointer: coarse)").matches;
    const prefersReducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

    let tier: DeviceTier = "high";
    if (coarsePointer && (cores <= 4 || mem <= 2)) tier = "low";
    else if (coarsePointer || cores <= 4 || mem <= 4) tier = "mid";

    setConfig(TIER_CONFIG[tier] && { ...TIER_CONFIG[tier], prefersReducedMotion });
  }, []);

  return config;
}

const DEFAULT_MID: TierConfig = {
  tier: "mid",
  dpr: [1, 1.5],
  bloom: false,
  shadows: false,
  tubeRadialSegments: 6,
  tubeTubularSegments: 16,
  particleCount: 30,
  antialias: true,
  prefersReducedMotion: false,
  grassCount: 1000,
  leafCount: 80,
};

const TIER_CONFIG: Record<DeviceTier, TierConfig> = {
  low: {
    tier: "low",
    dpr: [1, 1],
    bloom: false,
    shadows: false,
    tubeRadialSegments: 4,
    tubeTubularSegments: 10,
    particleCount: 0,
    antialias: false,
    prefersReducedMotion: false,
    grassCount: 300,
    leafCount: 30,
  },
  mid: DEFAULT_MID,
  high: {
    tier: "high",
    dpr: [1, 2],
    bloom: true,
    shadows: false,
    tubeRadialSegments: 8,
    tubeTubularSegments: 24,
    particleCount: 80,
    antialias: true,
    prefersReducedMotion: false,
    grassCount: 2500,
    leafCount: 150,
  },
};
