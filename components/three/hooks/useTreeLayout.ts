"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { Person } from "@prisma/client";

export interface TreeNode {
  id: string;
  person: Person;
  parentId: string | null;
  depth: number;
  position: THREE.Vector3;
  /** Position where branch should attach to (parent's tip). */
  parentTip: THREE.Vector3 | null;
  /** Curve from parentTip to position. */
  curve: THREE.QuadraticBezierCurve3 | null;
  /** Visual radius of the trunk/branch tip — tapered by depth. */
  radius: number;
  /** Approximate length of branch from parent. */
  branchLength: number;
  /** Generation timing window for growth shader (0..1). */
  growthStart: number;
  growthEnd: number;
  children: TreeNode[];
}

export interface TreeLayout {
  root: TreeNode | null;
  nodes: TreeNode[];
  boundingSphere: THREE.Sphere;
  maxDepth: number;
}

/** Seeded PRNG (mulberry32) for stable per-tree jitter. */
function makePrng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Layout: Y axis = generation (depth × generationHeight). X axis = spread.
 * Recursive: each subtree's children are placed centered around parent, with
 * spread proportional to subtree leaf count.
 */
export function useTreeLayout(people: Person[], seed: number = 42): TreeLayout {
  return useMemo(() => {
    if (people.length === 0) {
      return { root: null, nodes: [], boundingSphere: new THREE.Sphere(), maxDepth: 0 };
    }

    // Build child map
    const byId = new Map<string, Person>();
    const childMap = new Map<string | null, Person[]>();
    for (const p of people) {
      byId.set(p.id, p);
      const arr = childMap.get(p.parentId) ?? [];
      arr.push(p);
      childMap.set(p.parentId, arr);
    }
    // Sort siblings deterministically
    for (const arr of childMap.values()) {
      arr.sort((a, b) => a.siblingOrder - b.siblingOrder);
    }

    // Find root(s) — people with no parent, or parent not in this set
    const roots = people.filter((p) => !p.parentId || !byId.has(p.parentId));
    // If multiple roots, use the first; others will be appended as children of a virtual root
    const rootPerson = roots[0];

    const prng = makePrng(seed + hashString(rootPerson.id));

    // First pass: count leaves per subtree (for spread sizing)
    const leafCount = new Map<string, number>();
    function countLeaves(p: Person): number {
      const kids = childMap.get(p.id) ?? [];
      if (kids.length === 0) {
        leafCount.set(p.id, 1);
        return 1;
      }
      let total = 0;
      for (const k of kids) total += countLeaves(k);
      leafCount.set(p.id, total);
      return total;
    }
    countLeaves(rootPerson);

    const GENERATION_HEIGHT = 1.8;
    const MIN_SPREAD = 1.4;
    const SPREAD_PER_LEAF = 0.9;

    let maxDepth = 0;
    const nodes: TreeNode[] = [];

    function buildNode(
      person: Person,
      parent: TreeNode | null,
      centerX: number,
      depth: number
    ): TreeNode {
      maxDepth = Math.max(maxDepth, depth);
      const yBase = depth * GENERATION_HEIGHT + depth * depth * 0.04;
      const xJitter = (prng() - 0.5) * 0.18 * Math.max(0.4, depth);
      const zJitter = (prng() - 0.5) * 0.45 * Math.max(0.5, depth);
      const y = yBase;
      const x = centerX + xJitter;
      const z = zJitter;
      const position = new THREE.Vector3(x, y, z);

      const parentTip = parent ? parent.position.clone() : null;
      let curve: THREE.QuadraticBezierCurve3 | null = null;
      let branchLength = 0;
      if (parent && parentTip) {
        const mid = parentTip.clone().lerp(position, 0.45);
        const lateral = position.clone().sub(parentTip).normalize();
        // Push control point slightly outward and upward for organic arc
        const outwardSign = position.x >= parent.position.x ? 1 : -1;
        mid.x += outwardSign * 0.25 * Math.max(0.2, depth * 0.5);
        mid.y += 0.15 + depth * 0.04;
        mid.z += (prng() - 0.5) * 0.3;
        curve = new THREE.QuadraticBezierCurve3(parentTip, mid, position);
        branchLength = curve.getLength();
      }

      // Taper: trunk thickest, branches thin out exponentially
      const baseRadius = 0.18;
      const radius = baseRadius * Math.pow(0.65, depth);

      const node: TreeNode = {
        id: person.id,
        person,
        parentId: person.parentId,
        depth,
        position,
        parentTip,
        curve,
        radius,
        branchLength,
        growthStart: 0,
        growthEnd: 0,
        children: [],
      };
      nodes.push(node);

      const kids = childMap.get(person.id) ?? [];
      if (kids.length > 0) {
        const totalLeaves = leafCount.get(person.id) ?? kids.length;
        const subSpread = MIN_SPREAD + SPREAD_PER_LEAF * Math.sqrt(totalLeaves);
        let cursorX = centerX - subSpread / 2;

        for (const kid of kids) {
          const kidLeaves = leafCount.get(kid.id) ?? 1;
          const kidWidth = (subSpread * kidLeaves) / totalLeaves;
          const kidCenterX = cursorX + kidWidth / 2;
          const childNode = buildNode(kid, node, kidCenterX, depth + 1);
          node.children.push(childNode);
          cursorX += kidWidth;
        }
      }

      return node;
    }

    const root = buildNode(rootPerson, null, 0, 0);

    // Assign growth timing windows per node (depth-based, with stagger).
    // Phase mapping: 0–0.10 seed/sprout, 0.10–0.25 trunk (depth 0),
    // 0.25–0.95 generations 1..maxDepth, 0.95–1.0 labels bloom.
    const TRUNK_END = 0.25;
    const BRANCHES_END = 0.92;
    const perGenSpan = maxDepth > 0 ? (BRANCHES_END - TRUNK_END) / maxDepth : 0;

    for (const n of nodes) {
      if (n.depth === 0) {
        n.growthStart = 0.1;
        n.growthEnd = TRUNK_END;
      } else {
        const base = TRUNK_END + (n.depth - 1) * perGenSpan;
        const siblingOffset = (n.person.siblingOrder % 4) * 0.02;
        n.growthStart = Math.min(0.95, base + siblingOffset);
        n.growthEnd = Math.min(0.97, base + perGenSpan + siblingOffset);
      }
    }

    // Compute bounding sphere
    const box = new THREE.Box3();
    for (const n of nodes) box.expandByPoint(n.position);
    const center = new THREE.Vector3();
    box.getCenter(center);
    const size = new THREE.Vector3();
    box.getSize(size);
    const radius = Math.max(size.length() / 2, 2);
    const boundingSphere = new THREE.Sphere(center, radius);

    return { root, nodes, boundingSphere, maxDepth };
  }, [people, seed]);
}
