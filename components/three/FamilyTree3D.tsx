"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import {
  OrbitControls,
  Environment,
  PerspectiveCamera,
} from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import { gsap } from "gsap";
import * as THREE from "three";
import type { Family, Person } from "@prisma/client";

import { useTreeLayout } from "./hooks/useTreeLayout";
import { useDeviceTier } from "./hooks/useDeviceTier";
import { Branches } from "./scene/Branches";
import { PersonLabels } from "./scene/PersonLabels";
import { Seed } from "./scene/Seed";
import { Ground } from "./scene/Ground";
import { Grass } from "./scene/Grass";
import { Leaves } from "./scene/Leaves";

interface Props {
  family: Family & { people: Person[] };
  onSelectPerson: (p: Person) => void;
}

export function FamilyTree3D({ family, onSelectPerson }: Props) {
  const tier = useDeviceTier();

  if (family.people.length === 0) {
    return (
      <div className="absolute inset-0 flex items-center justify-center">
        <p className="font-serif italic text-bark/50">
          Стабло још није забележено за ову породицу.
        </p>
      </div>
    );
  }

  return (
    <Canvas
      dpr={tier.dpr}
      gl={{ antialias: tier.antialias, powerPreference: "high-performance" }}
      camera={{ position: [0, 6, 14], fov: 42 }}
      style={{ background: "transparent" }}
    >
      <Suspense fallback={null}>
        <Scene family={family} onSelectPerson={onSelectPerson} tier={tier} />
      </Suspense>
    </Canvas>
  );
}

function Scene({
  family,
  onSelectPerson,
  tier,
}: Props & { tier: ReturnType<typeof useDeviceTier> }) {
  const layout = useTreeLayout(family.people, hashId(family.id));
  const growthRef = useRef({ value: 0 });
  const [isReady, setIsReady] = useState(false);

  // Set up GSAP growth tween
  useEffect(() => {
    growthRef.current.value = tier.prefersReducedMotion ? 1.0 : 0.0;
    if (tier.prefersReducedMotion) {
      setIsReady(true);
      return;
    }

    const tween = gsap.to(growthRef.current, {
      value: 1.0,
      duration: 8.0,
      ease: "power1.inOut",
      delay: 0.4,
      onStart: () => setIsReady(true),
    });
    return () => {
      tween.kill();
    };
  }, [family.id, tier.prefersReducedMotion]);

  // Camera framing — fit to bounding sphere
  const cameraConfig = useMemo(() => {
    const center = layout.boundingSphere.center;
    const radius = layout.boundingSphere.radius;
    const fov = 42;
    const distance = (radius / Math.sin((fov / 2) * (Math.PI / 180))) * 1.35;
    return {
      target: new THREE.Vector3(center.x, center.y * 0.6, center.z),
      position: new THREE.Vector3(center.x, center.y * 0.8 + radius * 0.4, distance),
      minDistance: Math.max(3, distance * 0.5),
      maxDistance: distance * 2.2,
    };
  }, [layout]);

  return (
    <>
      <PerspectiveCamera
        makeDefault
        fov={42}
        near={0.1}
        far={200}
        position={[cameraConfig.position.x, cameraConfig.position.y, cameraConfig.position.z]}
      />

      <ambientLight intensity={0.55} />
      <directionalLight position={[5, 8, 6]} intensity={1.1} color="#fff2d4" />
      <directionalLight position={[-4, 4, -3]} intensity={0.35} color="#a8b8d8" />

      <Ground />
      <Grass count={tier.grassCount} growthRef={growthRef} />
      <Seed growthRef={growthRef} />

      <Branches
        nodes={layout.nodes}
        growthRef={growthRef}
        radialSegments={tier.tubeRadialSegments}
        tubularSegments={tier.tubeTubularSegments}
      />

      <Leaves nodes={layout.nodes} growthRef={growthRef} maxCount={tier.leafCount} />

      <PersonLabels nodes={layout.nodes} growthRef={growthRef} onSelect={onSelectPerson} />

      <OrbitControls
        target={cameraConfig.target}
        enablePan={false}
        minDistance={cameraConfig.minDistance}
        maxDistance={cameraConfig.maxDistance}
        minPolarAngle={0.2}
        maxPolarAngle={Math.PI * 0.5}
        autoRotate={!isReady}
        autoRotateSpeed={0.3}
        enableDamping
        dampingFactor={0.08}
        makeDefault
      />

      {tier.bloom && (
        <EffectComposer multisampling={0}>
          <Bloom intensity={0.55} luminanceThreshold={0.78} luminanceSmoothing={0.3} />
          <Vignette eskil={false} offset={0.25} darkness={0.45} />
        </EffectComposer>
      )}
    </>
  );
}

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
