"use client";

import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import * as THREE from "three";
import { useDeviceTier } from "./hooks/useDeviceTier";

export default function HeroScene() {
  const tier = useDeviceTier();

  return (
    <Canvas
      dpr={tier.dpr}
      gl={{ antialias: tier.antialias, alpha: true, powerPreference: "high-performance" }}
      style={{ background: "transparent" }}
    >
      <Suspense fallback={null}>
        <Scene />
      </Suspense>
    </Canvas>
  );
}

function Scene() {
  return (
    <>
      <PerspectiveCamera makeDefault fov={50} position={[0, 0, 6]} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 4, 3]} intensity={0.9} color="#fff0d0" />

      <FloatingTree />
      <DriftingMotes count={140} />
      <BackgroundHills />
    </>
  );
}

/** A stylized silhouette tree that gently sways. */
function FloatingTree() {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.3) * 0.04;
      groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.4) * 0.08 - 1.2;
    }
  });

  const branches = useMemo(() => generateBranches(), []);

  return (
    <group ref={groupRef}>
      {/* Trunk */}
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.05, 0.12, 1.4, 8]} />
        <meshStandardMaterial color="#3a2a1f" roughness={0.85} />
      </mesh>
      {branches.map((b, i) => (
        <mesh key={i} position={b.position} rotation={b.rotation}>
          <cylinderGeometry args={[0.01, 0.025, b.length, 6]} />
          <meshStandardMaterial color="#3a2a1f" roughness={0.85} />
        </mesh>
      ))}
      {/* Crown leaves as instanced small spheres */}
      <LeafCrown />
    </group>
  );
}

function generateBranches() {
  const out: { position: [number, number, number]; rotation: [number, number, number]; length: number }[] = [];
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2 + (i % 2) * 0.3;
    const tilt = 0.5 + Math.random() * 0.4;
    const len = 0.7 + Math.random() * 0.4;
    const y = 1.0 + Math.random() * 0.5;
    const r = 0.3 + Math.random() * 0.2;
    out.push({
      position: [Math.cos(angle) * r * 0.5, y, Math.sin(angle) * r * 0.5],
      rotation: [tilt * Math.sin(angle), 0, -tilt * Math.cos(angle)],
      length: len,
    });
  }
  return out;
}

function LeafCrown() {
  const groupRef = useRef<THREE.Group>(null);
  const leaves = useMemo(() => {
    const arr: { pos: [number, number, number]; scale: number; seed: number }[] = [];
    for (let i = 0; i < 60; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 0.7 + Math.random() * 0.5;
      arr.push({
        pos: [r * Math.sin(phi) * Math.cos(theta), 1.6 + r * Math.cos(phi) * 0.7, r * Math.sin(phi) * Math.sin(theta)],
        scale: 0.06 + Math.random() * 0.05,
        seed: Math.random() * Math.PI * 2,
      });
    }
    return arr;
  }, []);

  useFrame((state) => {
    if (groupRef.current) {
      const t = state.clock.elapsedTime;
      groupRef.current.children.forEach((child, i) => {
        const seed = leaves[i].seed;
        child.position.y = leaves[i].pos[1] + Math.sin(t * 0.6 + seed) * 0.03;
      });
    }
  });

  return (
    <group ref={groupRef}>
      {leaves.map((l, i) => (
        <mesh key={i} position={l.pos} scale={l.scale}>
          <sphereGeometry args={[1, 6, 6]} />
          <meshStandardMaterial
            color={i % 3 === 0 ? "#a89968" : "#7a8a5c"}
            roughness={0.9}
            emissive={i % 7 === 0 ? "#d9b870" : "#000000"}
            emissiveIntensity={0.15}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Floating particles for atmosphere. */
function DriftingMotes({ count }: { count: number }) {
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 14;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 8;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 6 - 2;
    }
    return arr;
  }, [count]);

  useFrame((state) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y = state.clock.elapsedTime * 0.02;
      const positionsAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const arr = positionsAttr.array as Float32Array;
      for (let i = 0; i < count; i++) {
        arr[i * 3 + 1] += Math.sin(state.clock.elapsedTime * 0.3 + i) * 0.0015;
      }
      positionsAttr.needsUpdate = true;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial size={0.04} color="#d9b870" transparent opacity={0.5} sizeAttenuation />
    </points>
  );
}

/** Subtle background gradient hills. */
function BackgroundHills() {
  return (
    <>
      <mesh position={[0, -2.5, -4]}>
        <planeGeometry args={[24, 3]} />
        <meshBasicMaterial color="#c9b896" />
      </mesh>
      <mesh position={[0, -3.5, -5]}>
        <planeGeometry args={[30, 4]} />
        <meshBasicMaterial color="#b8a880" />
      </mesh>
    </>
  );
}
