// Where every branch of a growing tree goes (port of prep/place in mockups/tree/engine.js, upright layout).
// World is 1400 × 1000: the trunk stands at (700, 900) and the crown (with its arch and jitter) stays below y ≈ 20.
// Pure and seeded, so the tree has the same shape on every visit and the server can draw thumbnails.
import type { TreeNode } from "./types";

export type P = [number, number];

export interface LaidNode {
  id: number;
  node: TreeNode;
  d: number;
  p: LaidNode | null;
  c: LaidNode[];
  x: number;
  X: number;
  Y: number;
  /** branch thickness, from the number of descendants */
  w: number;
  desc: number;
  ctrl?: [P, P, P, P];
  ws?: number;
  we?: number;
  /** growth window: the branch grows while overall growth runs from s0 to s1 */
  s0?: number;
  s1?: number;
}

export interface Root {
  ctrl: [P, P, P, P];
  ws: number;
  we: number;
}

export interface Leaf {
  n: LaidNode;
  dx: number;
  dy: number;
  rot: number;
  s: number;
  col: string;
  ph: number;
}

export interface Layout {
  nodes: LaidNode[];
  D: number;
  L: number;
  roots: Root[];
  leaves: Leaf[];
}

export const WORLD = { w: 1400, h: 1000 };
export const LEAF_COLOURS = ["#6d6a35", "#857a3c", "#a08a45"];

export const rand = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export function layoutTree(data: TreeNode, seed = 1321): Layout {
  const r = rand(seed);
  const nodes: LaidNode[] = [];
  let leaf = 0;
  let D = 0;
  const walk = (n: TreeNode, d: number, p: LaidNode | null): LaidNode => {
    const node: LaidNode = { id: nodes.length, node: n, d, p, c: [], x: 0, X: 0, Y: 0, w: 0, desc: 1 };
    nodes.push(node);
    D = Math.max(D, d);
    for (const k of n.children) node.c.push(walk(k, d + 1, node));
    node.x = node.c.length ? (node.c[0].x + node.c[node.c.length - 1].x) / 2 : leaf++;
    node.desc = 1 + node.c.reduce((a, k) => a + k.desc, 0);
    return node;
  };
  walk(data, 0, null);
  const L = leaf;
  const depth = Math.max(D, 1);

  for (const n of nodes) {
    const xn = (n.x + 0.5) / L;
    const t = n.d / depth;
    const spread = 60 + 1280 * Math.pow(Math.min(1, t * 2.1), 0.8);
    n.X = n.d === 0 ? 700 : 700 + (xn - 0.5) * spread + (r() - 0.5) * 22 * t;
    n.Y = n.d === 0 ? 900 : 885 - 760 * Math.pow(t, 0.88) - 90 * t * (1 - Math.pow(2 * xn - 1, 2)) + (r() - 0.5) * 26 * t;
    n.w = 1.2 + 2.9 * Math.sqrt(n.desc);
  }
  for (const n of nodes) {
    if (!n.p) continue;
    const p = n.p;
    const P0: P = [p.X, p.Y];
    const P3: P = [n.X, n.Y];
    const dy = P0[1] - P3[1];
    const dx = P3[0] - P0[0];
    n.ctrl = [P0, [P0[0] + dx * 0.06, P0[1] - dy * 0.62], [P3[0] - dx * 0.28, P3[1] + dy * 0.42], P3];
    n.ws = Math.min(p.w * 0.92, n.w * 1.3);
    n.we = n.w * 0.82;
    const span = 0.9 / depth;
    const j = r() * 0.25 * span;
    n.s0 = 0.07 + (n.d - 1) * span * 0.98 + j;
    // the last generation must finish by full growth, or its names never show
    n.s1 = Math.min(1, n.s0 + span * 1.1);
  }

  const roots: Root[] = Array.from({ length: 7 }, (_, i) => {
    const a = Math.PI * (0.12 + 0.76 * (i / 6)) + (r() - 0.5) * 0.2;
    const len = 70 + r() * 70;
    const e: P = [700 + Math.cos(a) * len * 2, 900 + Math.sin(a) * len * 0.7];
    return { ctrl: [[700, 898], [700 + (e[0] - 700) * 0.2, 918], [e[0] - (e[0] - 700) * 0.3, e[1] - 10], e], ws: 16, we: 0.8 };
  });

  const leaves: Leaf[] = [];
  for (const n of nodes) {
    if (n.c.length && n.d < D - 1) continue;
    if (n.d === 0) continue;
    for (let k = 0; k < 11; k++) leaves.push({ n, dx: (r() - 0.5) * 80, dy: (r() - 0.75) * 60, rot: r() * Math.PI, s: 4 + r() * 6, col: LEAF_COLOURS[k % 3], ph: r() * 6 });
  }

  return { nodes, D, L, roots, leaves };
}
