"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { TreeNode } from "../hooks/useTreeLayout";

interface Props {
  nodes: TreeNode[];
  growthRef: React.MutableRefObject<{ value: number }>;
  radialSegments: number;
  tubularSegments: number;
}

/**
 * Merged tube geometry for ALL branches. Each vertex carries:
 *   - aLengthT: 0..1 along its branch (0=base, 1=tip)
 *   - aGenStart, aGenEnd: timing window in the master uGrowth timeline
 *   - aBranchSeed: per-branch randomness for sway / variation
 * Vertex shader hides ungrown segments by moving them to the branch base.
 */
export function Branches({ nodes, growthRef, radialSegments, tubularSegments }: Props) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const { geometry, material } = useMemo(() => {
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const lengthTs: number[] = [];
    const genStarts: number[] = [];
    const genEnds: number[] = [];
    const branchSeeds: number[] = [];
    const baseAttachments: number[] = [];
    const indices: number[] = [];

    let vertexCursor = 0;

    for (const node of nodes) {
      if (!node.curve) continue; // root has no curve (it's the trunk start point)
      const curve = node.curve;
      const r0 = node.parentId
        ? (nodes.find((n) => n.id === node.parentId)?.radius ?? node.radius * 1.5)
        : node.radius * 1.5;
      const r1 = node.radius;

      const seedVal = (node.depth + node.person.siblingOrder * 0.37) % 7;
      const baseAttach = node.parentTip ?? new THREE.Vector3();

      // Tube: tubularSegments along curve, radialSegments around.
      const frames = curve.computeFrenetFrames(tubularSegments, false);

      for (let i = 0; i <= tubularSegments; i++) {
        const t = i / tubularSegments;
        const center = curve.getPoint(t);
        const normal = frames.normals[i];
        const binormal = frames.binormals[i];
        const radius = r0 + (r1 - r0) * t;

        for (let j = 0; j <= radialSegments; j++) {
          const angle = (j / radialSegments) * Math.PI * 2;
          const sin = Math.sin(angle);
          const cos = Math.cos(angle);

          const nx = cos * normal.x + sin * binormal.x;
          const ny = cos * normal.y + sin * binormal.y;
          const nz = cos * normal.z + sin * binormal.z;

          positions.push(center.x + radius * nx, center.y + radius * ny, center.z + radius * nz);
          normals.push(nx, ny, nz);
          uvs.push(j / radialSegments, t);
          lengthTs.push(t);
          genStarts.push(node.growthStart);
          genEnds.push(node.growthEnd);
          branchSeeds.push(seedVal);
          baseAttachments.push(baseAttach.x, baseAttach.y, baseAttach.z);
        }
      }

      // Indices
      for (let i = 0; i < tubularSegments; i++) {
        for (let j = 0; j < radialSegments; j++) {
          const a = vertexCursor + i * (radialSegments + 1) + j;
          const b = vertexCursor + (i + 1) * (radialSegments + 1) + j;
          const c = vertexCursor + (i + 1) * (radialSegments + 1) + j + 1;
          const d = vertexCursor + i * (radialSegments + 1) + j + 1;
          indices.push(a, b, d);
          indices.push(b, c, d);
        }
      }
      vertexCursor += (tubularSegments + 1) * (radialSegments + 1);
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geom.setAttribute("aLengthT", new THREE.Float32BufferAttribute(lengthTs, 1));
    geom.setAttribute("aGenStart", new THREE.Float32BufferAttribute(genStarts, 1));
    geom.setAttribute("aGenEnd", new THREE.Float32BufferAttribute(genEnds, 1));
    geom.setAttribute("aBranchSeed", new THREE.Float32BufferAttribute(branchSeeds, 1));
    geom.setAttribute("aBaseAttach", new THREE.Float32BufferAttribute(baseAttachments, 3));
    geom.setIndex(indices);

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uGrowth: { value: 0 },
        uTime: { value: 0 },
        uColorBase: { value: new THREE.Color("#3a2a1f") },
        uColorTip: { value: new THREE.Color("#6b5234") },
        uColorGlow: { value: new THREE.Color("#d9b870") },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      side: THREE.DoubleSide,
    });

    return { geometry: geom, material: mat };
  }, [nodes, radialSegments, tubularSegments]);

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uGrowth.value = growthRef.current.value;
      materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <mesh geometry={geometry} castShadow={false} receiveShadow={false}>
      <primitive object={material} ref={materialRef} attach="material" />
    </mesh>
  );
}

const VERTEX_SHADER = /* glsl */ `
  attribute float aLengthT;
  attribute float aGenStart;
  attribute float aGenEnd;
  attribute float aBranchSeed;
  attribute vec3 aBaseAttach;

  uniform float uGrowth;
  uniform float uTime;

  varying float vLengthT;
  varying float vReveal;
  varying float vRevealEdge;
  varying vec3 vNormalW;
  varying vec3 vPosW;

  void main() {
    // Per-branch normalized progress through its growth window
    float local = clamp((uGrowth - aGenStart) / max(aGenEnd - aGenStart, 0.0001), 0.0, 1.0);

    // Reveal: vertex appears as branch grows along its length
    float reveal = smoothstep(aLengthT - 0.03, aLengthT, local);

    // Slight breeze sway, scaled by length and lateral distance
    float sway = sin(uTime * 0.8 + aBranchSeed * 5.7 + aLengthT * 3.0) * 0.02 * aLengthT;

    vec3 grown = mix(aBaseAttach, position, reveal);
    grown.x += sway;

    vLengthT = aLengthT;
    vReveal = reveal;
    vRevealEdge = smoothstep(aLengthT - 0.02, aLengthT, local) * (1.0 - smoothstep(aLengthT, aLengthT + 0.05, local));

    vec4 worldPos = modelMatrix * vec4(grown, 1.0);
    vPosW = worldPos.xyz;
    vNormalW = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying float vLengthT;
  varying float vReveal;
  varying float vRevealEdge;
  varying vec3 vNormalW;
  varying vec3 vPosW;

  uniform vec3 uColorBase;
  uniform vec3 uColorTip;
  uniform vec3 uColorGlow;

  void main() {
    if (vReveal < 0.001) discard;

    // Bark color from base→tip
    vec3 bark = mix(uColorBase, uColorTip, vLengthT * 0.7);

    // Cheap directional light
    vec3 lightDir = normalize(vec3(0.4, 1.0, 0.6));
    float diffuse = max(dot(vNormalW, lightDir), 0.0);
    float ambient = 0.45;
    vec3 lit = bark * (ambient + diffuse * 0.55);

    // Growth tip glow
    lit += uColorGlow * vRevealEdge * 1.8;

    gl_FragColor = vec4(lit, 1.0);
  }
`;
