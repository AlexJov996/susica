"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

interface Props {
  growthRef: React.MutableRefObject<{ value: number }>;
}

/**
 * Realistic acorn seed: bell-shaped base + textured cap + small stem.
 * Drops, settles, then fades out as the trunk emerges.
 */
export function Seed({ growthRef }: Props) {
  const groupRef = useRef<THREE.Group>(null);
  const baseMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const capMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const stemMatRef = useRef<THREE.MeshStandardMaterial>(null);

  // Acorn base — lathe geometry with classic egg/bell profile
  const baseGeometry = useMemo(() => {
    const points: THREE.Vector2[] = [];
    const profile = [
      [0.0, 0.0],
      [0.07, 0.02],
      [0.12, 0.08],
      [0.135, 0.18],
      [0.13, 0.3],
      [0.10, 0.4],
      [0.06, 0.46],
      [0.0, 0.48],
    ];
    for (const [x, y] of profile) points.push(new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(points, 24);
  }, []);

  // Cap — hemisphere with texture pattern
  const capGeometry = useMemo(() => {
    const g = new THREE.SphereGeometry(0.14, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2.4);
    g.scale(1, 0.55, 1);
    g.translate(0, 0.4, 0);
    return g;
  }, []);

  // Tiny stem on top
  const stemGeometry = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.012, 0.015, 0.06, 6);
    g.translate(0, 0.51, 0);
    return g;
  }, []);

  useFrame((state) => {
    if (!groupRef.current) return;
    const g = growthRef.current.value;

    // Drop animation in 0..0.05
    const drop = THREE.MathUtils.clamp(g / 0.05, 0, 1);
    const dropEase = 1 - Math.pow(1 - drop, 3);
    groupRef.current.position.y = THREE.MathUtils.lerp(1.5, 0.0, dropEase);

    // Bounce: small overshoot on landing
    if (drop >= 1 && g < 0.07) {
      const settle = (g - 0.05) / 0.02;
      groupRef.current.position.y = -Math.sin(settle * Math.PI) * 0.03;
    }

    // Tilt while falling
    groupRef.current.rotation.z = (1 - drop) * 0.4;
    groupRef.current.rotation.x = (1 - drop) * 0.2;

    // Fade out from 0.08 → 0.22 (as trunk takes over)
    const opacity = THREE.MathUtils.clamp(1 - (g - 0.08) / 0.14, 0, 1);
    [baseMatRef, capMatRef, stemMatRef].forEach((ref) => {
      if (ref.current) ref.current.opacity = opacity;
    });
    groupRef.current.visible = opacity > 0.01;

    // Subtle glow pulse while waiting
    if (baseMatRef.current) {
      baseMatRef.current.emissiveIntensity = 0.15 + Math.sin(state.clock.elapsedTime * 3) * 0.08;
    }
  });

  return (
    <group ref={groupRef} position={[0, 1.5, 0]} scale={0.55}>
      {/* Base — warm chestnut brown */}
      <mesh geometry={baseGeometry}>
        <meshStandardMaterial
          ref={baseMatRef}
          color="#7a5230"
          roughness={0.62}
          metalness={0.06}
          emissive="#c2925a"
          emissiveIntensity={0.15}
          transparent
        />
      </mesh>

      {/* Cap — dark with cross-hatch effect via low-cost procedural normal */}
      <mesh geometry={capGeometry}>
        <meshStandardMaterial
          ref={capMatRef}
          color="#3a2820"
          roughness={0.95}
          metalness={0.02}
          flatShading
          transparent
        />
      </mesh>

      {/* Stem */}
      <mesh geometry={stemGeometry}>
        <meshStandardMaterial
          ref={stemMatRef}
          color="#2a1c12"
          roughness={1.0}
          transparent
        />
      </mesh>
    </group>
  );
}
