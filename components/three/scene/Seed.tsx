"use client";

import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

interface Props {
  growthRef: React.MutableRefObject<{ value: number }>;
}

/** Glowing seed/sprout at the base. Fades out as trunk grows. */
export function Seed({ growthRef }: Props) {
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((state) => {
    if (!meshRef.current || !matRef.current) return;
    const g = growthRef.current.value;
    // Seed visible from 0 → 0.15, fading out by 0.22
    const opacity = THREE.MathUtils.clamp(1 - (g - 0.05) / 0.17, 0, 1);
    matRef.current.opacity = opacity;
    matRef.current.emissiveIntensity = 1.5 + Math.sin(state.clock.elapsedTime * 4) * 0.4;
    meshRef.current.visible = opacity > 0.01;

    // Drop into ground in first 0.05
    const drop = THREE.MathUtils.clamp(g / 0.05, 0, 1);
    meshRef.current.position.y = THREE.MathUtils.lerp(1.5, 0.08, drop);
    meshRef.current.scale.setScalar(THREE.MathUtils.lerp(0.5, 1.0, drop));
  });

  return (
    <mesh ref={meshRef} position={[0, 0.08, 0]}>
      <sphereGeometry args={[0.18, 16, 16]} />
      <meshStandardMaterial
        ref={matRef}
        color="#8a6432"
        emissive="#d9b870"
        emissiveIntensity={1.5}
        transparent
        opacity={1}
      />
    </mesh>
  );
}
