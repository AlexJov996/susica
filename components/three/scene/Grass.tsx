"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

interface Props {
  count: number;
  growthRef: React.MutableRefObject<{ value: number }>;
  innerRadius?: number;
  outerRadius?: number;
}

/**
 * Instanced grass blades scattered in an annulus around the tree base.
 * Each blade: thin tapered ribbon, wind-swayed in vertex shader.
 * Appears synchronized with uGrowth (fades in from 0 → 0.25 — before tree grows).
 */
export function Grass({ count, growthRef, innerRadius = 0.6, outerRadius = 10 }: Props) {
  const matRef = useRef<THREE.ShaderMaterial | null>(null);

  const { geometry, material } = useMemo(() => {
    if (count === 0) {
      return { geometry: new THREE.BufferGeometry(), material: new THREE.MeshBasicMaterial() };
    }

    // Single blade geometry: 3 segments, tapered top.
    const verts: number[] = [];
    const idxs: number[] = [];
    const segCount = 3;
    const bladeHeight = 0.35;
    const segH = bladeHeight / segCount;
    const halfWAt = (y: number) => 0.025 * Math.max(0.1, 1 - y / bladeHeight);
    for (let i = 0; i <= segCount; i++) {
      const y = i * segH;
      const hw = halfWAt(y);
      verts.push(-hw, y, 0, hw, y, 0);
    }
    for (let i = 0; i < segCount; i++) {
      const base = i * 2;
      idxs.push(base, base + 1, base + 2);
      idxs.push(base + 1, base + 3, base + 2);
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    geom.setIndex(idxs);
    geom.computeVertexNormals();

    // Instance attributes
    const colors = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const colorA = new THREE.Color("#5d6f3e");
    const colorB = new THREE.Color("#a89968");
    const colorC = new THREE.Color("#7a8a5c");
    for (let i = 0; i < count; i++) {
      const t = Math.random();
      const c = t < 0.5
        ? colorA.clone().lerp(colorC, t * 2)
        : colorC.clone().lerp(colorB, (t - 0.5) * 2);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      seeds[i] = Math.random() * Math.PI * 2;
    }
    geom.setAttribute("aInstanceColor", new THREE.InstancedBufferAttribute(colors, 3));
    geom.setAttribute("aInstanceSeed", new THREE.InstancedBufferAttribute(seeds, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uGrowth: { value: 0 },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      side: THREE.DoubleSide,
      transparent: true,
    });

    return { geometry: geom, material: mat };
  }, [count]);

  // Compute per-instance matrices
  const instanceData = useMemo(() => {
    if (count === 0) return null;
    const tmp = new THREE.Object3D();
    const matrices: THREE.Matrix4[] = [];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = innerRadius + Math.sqrt(Math.random()) * (outerRadius - innerRadius);
      tmp.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
      tmp.rotation.set(0, Math.random() * Math.PI * 2, 0);
      const scaleY = 0.6 + Math.random() * 0.8;
      const scaleXZ = 0.7 + Math.random() * 0.6;
      tmp.scale.set(scaleXZ, scaleY, scaleXZ);
      tmp.updateMatrix();
      matrices.push(tmp.matrix.clone());
    }
    return matrices;
  }, [count, innerRadius, outerRadius]);

  const meshRef = useRef<THREE.InstancedMesh>(null);
  const setupDoneRef = useRef(false);

  useFrame((state) => {
    if (meshRef.current && instanceData && !setupDoneRef.current) {
      for (let i = 0; i < count; i++) {
        meshRef.current.setMatrixAt(i, instanceData[i]);
      }
      meshRef.current.instanceMatrix.needsUpdate = true;
      setupDoneRef.current = true;
    }
    if (material instanceof THREE.ShaderMaterial) {
      material.uniforms.uTime.value = state.clock.elapsedTime;
      material.uniforms.uGrowth.value = growthRef.current.value;
    }
    matRef.current = material as THREE.ShaderMaterial;
  });

  if (count === 0) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, count]}
      frustumCulled={false}
    />
  );
}

const VERTEX_SHADER = /* glsl */ `
  attribute vec3 aInstanceColor;
  attribute float aInstanceSeed;

  uniform float uTime;
  uniform float uGrowth;

  varying vec3 vColor;
  varying float vHeight;
  varying float vAlpha;

  void main() {
    vec4 worldPos = instanceMatrix * vec4(position, 1.0);
    float yNorm = clamp(position.y / 0.35, 0.0, 1.0);

    float swayAmp = 0.06 * yNorm * yNorm;
    float t = uTime * 0.8 + aInstanceSeed + worldPos.x * 0.4 + worldPos.z * 0.3;
    worldPos.x += sin(t) * swayAmp;
    worldPos.z += cos(t * 1.3) * swayAmp * 0.5;

    float ramp = smoothstep(0.0, 0.25, uGrowth);
    worldPos.y *= ramp;

    vColor = aInstanceColor;
    vHeight = yNorm;
    vAlpha = ramp;

    gl_Position = projectionMatrix * viewMatrix * modelMatrix * worldPos;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;
  varying vec3 vColor;
  varying float vHeight;
  varying float vAlpha;

  void main() {
    if (vAlpha < 0.02) discard;
    vec3 tip = vColor * 1.2;
    vec3 col = mix(vColor * 0.65, tip, vHeight);
    gl_FragColor = vec4(col, vAlpha);
  }
`;
