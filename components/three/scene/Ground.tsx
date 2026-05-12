"use client";

import * as THREE from "three";
import { useMemo } from "react";

/** Soft circular ground plane with radial gradient via shader. */
export function Ground() {
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uCenter: { value: new THREE.Color("#6b5234") },
        uEdge: { value: new THREE.Color("#d9c79a") },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform vec3 uCenter;
        uniform vec3 uEdge;
        void main() {
          float d = distance(vUv, vec2(0.5));
          float t = smoothstep(0.0, 0.55, d);
          vec3 col = mix(uCenter, uEdge, t);
          float alpha = 1.0 - smoothstep(0.45, 0.5, d);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
    });
  }, []);

  return (
    <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[14, 64]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}
