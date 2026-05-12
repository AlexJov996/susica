"use client";

import { useRef } from "react";
import * as THREE from "three";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import type { TreeNode } from "../hooks/useTreeLayout";
import type { Person } from "@prisma/client";

interface Props {
  nodes: TreeNode[];
  growthRef: React.MutableRefObject<{ value: number }>;
  onSelect: (person: Person) => void;
}

export function PersonLabels({ nodes, growthRef, onSelect }: Props) {
  return (
    <group>
      {nodes.map((node) => (
        <PersonLabel key={node.id} node={node} growthRef={growthRef} onSelect={onSelect} />
      ))}
    </group>
  );
}

function PersonLabel({
  node,
  growthRef,
  onSelect,
}: {
  node: TreeNode;
  growthRef: React.MutableRefObject<{ value: number }>;
  onSelect: (person: Person) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Determine which generation gets a larger label
  const isFounder = node.depth === 0;
  const size = isFounder ? "text-base md:text-lg" : node.depth <= 2 ? "text-sm md:text-base" : "text-xs md:text-sm";

  // First-name display
  const firstName = node.person.name.split(/\s+/)[0] ?? node.person.name;
  const dates = (() => {
    if (node.person.birthYear && node.person.deathYear)
      return `${node.person.birthYear}–${node.person.deathYear}`;
    if (node.person.birthYear) return `р. ${node.person.birthYear}`;
    return null;
  })();

  useFrame(() => {
    const g = growthRef.current.value;
    const start = Math.min(0.98, node.growthEnd + 0.005);
    const end = Math.min(1.0, start + 0.06);
    const opacity = THREE.MathUtils.clamp((g - start) / (end - start), 0, 1);

    if (wrapperRef.current) {
      wrapperRef.current.style.opacity = String(opacity);
      wrapperRef.current.style.transform = `translate(-50%, -50%) scale(${0.7 + opacity * 0.3})`;
      wrapperRef.current.style.pointerEvents = opacity > 0.5 ? "auto" : "none";
    }
  });

  // Anchor: label sits just above the node position
  const offsetY = isFounder ? -0.4 : 0.35;

  return (
    <group ref={groupRef} position={[node.position.x, node.position.y + offsetY, node.position.z]}>
      <Html center distanceFactor={9} zIndexRange={[10, 0]}>
        <div
          ref={wrapperRef}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(node.person);
          }}
          style={{ opacity: 0 }}
          className={`select-none cursor-pointer whitespace-nowrap text-center font-serif ${size} ${
            node.person.isCasualty ? "text-ember" : "text-bark"
          } px-2 py-0.5 rounded backdrop-blur-[2px] bg-sepia-light/40 hover:bg-sepia-light/80 hover:shadow-lg transition-[background,box-shadow] duration-200`}
        >
          <div className="leading-tight font-medium">
            {firstName}
            {node.person.isCasualty && <span className="ml-1 text-ember/80">⚔</span>}
          </div>
          {dates && (
            <div className="text-[0.65em] font-sans text-bark/55 leading-tight">{dates}</div>
          )}
        </div>
      </Html>

      {/* Small node dot at exact position */}
      <mesh position={[0, -offsetY, 0]}>
        <sphereGeometry args={[node.radius * 1.2, 8, 8]} />
        <meshStandardMaterial
          color={node.person.isCasualty ? "#c75a3a" : node.person.deathYear ? "#a89968" : "#8a9968"}
          emissive={node.person.isCasualty ? "#c75a3a" : "#000000"}
          emissiveIntensity={node.person.isCasualty ? 0.3 : 0}
        />
      </mesh>
    </group>
  );
}
