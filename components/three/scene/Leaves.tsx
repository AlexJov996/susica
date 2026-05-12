"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { TreeNode } from "../hooks/useTreeLayout";

interface Props {
  nodes: TreeNode[];
  growthRef: React.MutableRefObject<{ value: number }>;
  maxCount: number;
}

/**
 * Instanced leaves on outer-half branches. Alpha-masked planes using leaf.webp.
 * Each leaf appears (opacity fade in) right after its parent branch finishes growing.
 */
export function Leaves({ nodes, growthRef, maxCount }: Props) {
  const { geometry, material, count, instancePositions } = useMemo(() => {
    if (maxCount === 0 || nodes.length === 0) {
      return {
        geometry: new THREE.BufferGeometry(),
        material: new THREE.MeshBasicMaterial(),
        count: 0,
        instancePositions: [] as Array<{
          matrix: THREE.Matrix4;
          growthEnd: number;
          colorTint: number;
        }>,
      };
    }

    // Find outer-half nodes (depth >= half maxDepth, must have a curve)
    const maxDepth = Math.max(...nodes.map((n) => n.depth));
    const outerNodes = nodes.filter(
      (n) => n.curve && n.depth >= Math.max(1, Math.floor(maxDepth / 2))
    );

    // For each outer node, sample 2-4 positions along its parent→self curve in upper half
    const samples: Array<{ pos: THREE.Vector3; tangent: THREE.Vector3; gEnd: number }> = [];
    for (const node of outerNodes) {
      if (!node.curve) continue;
      const samplesPerBranch = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < samplesPerBranch; i++) {
        const t = 0.55 + Math.random() * 0.45;
        const pos = node.curve.getPoint(t);
        const tangent = node.curve.getTangent(t);
        samples.push({ pos, tangent, gEnd: node.growthEnd });
      }
    }

    // Cap to maxCount, random subset
    const shuffled = samples.sort(() => Math.random() - 0.5).slice(0, maxCount);
    const finalCount = shuffled.length;

    // Per-instance attribute buffers
    const growthEnds = new Float32Array(finalCount);
    const tints = new Float32Array(finalCount);
    const matrices: Array<{
      matrix: THREE.Matrix4;
      growthEnd: number;
      colorTint: number;
    }> = [];

    const tmp = new THREE.Object3D();
    for (let i = 0; i < finalCount; i++) {
      const { pos, gEnd } = shuffled[i];
      // Position the leaf slightly offset from the branch sample point
      const lateralAngle = Math.random() * Math.PI * 2;
      const lateralDist = 0.15 + Math.random() * 0.15;
      tmp.position.set(
        pos.x + Math.cos(lateralAngle) * lateralDist,
        pos.y + (Math.random() - 0.3) * 0.2,
        pos.z + Math.sin(lateralAngle) * lateralDist
      );
      // Random orientation but tilted upward
      const yawRot = Math.random() * Math.PI * 2;
      const pitchRot = -Math.PI / 4 + (Math.random() - 0.5) * 0.8; // mostly facing upward
      const rollRot = (Math.random() - 0.5) * 0.4;
      tmp.rotation.set(pitchRot, yawRot, rollRot, "YXZ");
      const scale = 0.32 + Math.random() * 0.18;
      tmp.scale.set(scale, scale, scale);
      tmp.updateMatrix();
      matrices.push({ matrix: tmp.matrix.clone(), growthEnd: gEnd, colorTint: Math.random() });
      growthEnds[i] = gEnd;
      tints[i] = Math.random();
    }

    // Single leaf plane geometry
    const geom = new THREE.PlaneGeometry(1, 1.2);
    geom.translate(0, 0.4, 0); // pivot at stem base
    geom.setAttribute("aGrowthEnd", new THREE.InstancedBufferAttribute(growthEnds, 1));
    geom.setAttribute("aTint", new THREE.InstancedBufferAttribute(tints, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uGrowth: { value: 0 },
      },
      vertexShader: LEAF_VERTEX,
      fragmentShader: LEAF_FRAGMENT,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
    });

    return { geometry: geom, material: mat, count: finalCount, instancePositions: matrices };
  }, [nodes, maxCount]);

  const meshRef = useRef<THREE.InstancedMesh>(null);
  const setupDoneRef = useRef(false);

  useFrame((state) => {
    if (meshRef.current && !setupDoneRef.current && count > 0) {
      for (let i = 0; i < count; i++) {
        meshRef.current.setMatrixAt(i, instancePositions[i].matrix);
      }
      meshRef.current.instanceMatrix.needsUpdate = true;
      setupDoneRef.current = true;
    }
    if (material instanceof THREE.ShaderMaterial) {
      material.uniforms.uTime.value = state.clock.elapsedTime;
      material.uniforms.uGrowth.value = growthRef.current.value;
    }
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

const LEAF_VERTEX = /* glsl */ `
  attribute float aGrowthEnd;
  attribute float aTint;

  uniform float uTime;
  uniform float uGrowth;

  varying vec2 vUv;
  varying float vAlpha;
  varying float vTint;

  void main() {
    vec4 worldPos = instanceMatrix * vec4(position, 1.0);

    // Spawn after parent branch finishes
    float spawnStart = aGrowthEnd + 0.005;
    float spawnEnd = min(1.0, spawnStart + 0.05);
    vAlpha = smoothstep(spawnStart, spawnEnd, uGrowth);

    // Tiny sway
    float t = uTime * 1.0 + aGrowthEnd * 17.3;
    float sway = sin(t + worldPos.x * 0.7) * 0.025 * position.y;
    worldPos.x += sway;
    worldPos.z += sway * 0.5;

    vUv = uv;
    vTint = aTint;
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * worldPos;
  }
`;

const LEAF_FRAGMENT = /* glsl */ `
  precision mediump float;
  varying vec2 vUv;
  varying float vAlpha;
  varying float vTint;

  // Signed distance to a stylized oak-leaf shape (lobed teardrop).
  // Centered at (0.5, 0.5), domain UV in [0,1].
  float leafShape(vec2 uv) {
    vec2 p = (uv - vec2(0.5, 0.4)) * vec2(1.0, 0.85);
    // Base ellipse
    float ellipse = length(p * vec2(2.2, 1.5)) - 0.6;
    // Lobes via sine modulation along y-axis
    float lobes = sin(p.y * 18.0 + 0.5) * 0.04 * (1.0 - abs(p.y) * 2.0);
    return ellipse + lobes;
  }

  void main() {
    if (vAlpha < 0.02) discard;
    float d = leafShape(vUv);
    if (d > 0.0) discard;
    // Soft edge
    float edge = smoothstep(0.0, -0.04, d);

    // Center vein (darker line down middle)
    float vein = 1.0 - smoothstep(0.0, 0.012, abs(vUv.x - 0.5));
    vein *= step(0.1, vUv.y) * step(vUv.y, 0.95);

    // Color variation
    vec3 olive = vec3(0.40, 0.48, 0.25);
    vec3 golden = vec3(0.66, 0.50, 0.22);
    vec3 faded = vec3(0.55, 0.55, 0.35);
    vec3 hue = mix(olive, mix(golden, faded, vTint), vTint);
    // Lighter near base, darker at tip
    hue *= mix(0.7, 1.15, smoothstep(0.0, 0.7, vUv.y));
    hue = mix(hue, hue * 0.55, vein * 0.6);

    gl_FragColor = vec4(hue, edge * vAlpha);
  }
`;
