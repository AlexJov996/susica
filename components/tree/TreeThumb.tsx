import { layoutTree, type P } from "@/lib/tree/layout";
import type { TreeNode } from "@/lib/tree/types";

// whole pixels in a 1400-wide box: the silhouette looks the same and /loze carries 35 of them
const pt = ([x, y]: P) => `${Math.round(x)} ${Math.round(y)}`;
// a few stroke widths, each one path: a house of 150 people stays a dozen elements in the page
const WIDTHS = [1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24, 32];
const bucket = (x: number) => WIDTHS.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));

/** A still silhouette of a house tree, drawn on the server from the same layout the growing tree uses. */
export function TreeThumb({ data, className }: { data: TreeNode; className?: string }) {
  const { nodes } = layoutTree(data);
  const byWidth = new Map<number, string[]>();
  for (const n of nodes) {
    if (!n.ctrl) continue;
    const w = bucket(((n.ws! + n.we!) / 2) * 0.9);
    byWidth.set(w, [...(byWidth.get(w) ?? []), `M${pt(n.ctrl[0])}C${pt(n.ctrl[1])} ${pt(n.ctrl[2])} ${pt(n.ctrl[3])}`]);
  }
  const leaves = nodes
    .filter((n) => !n.c.length && n.p)
    .map((n) => `M${Math.round(n.X) - 7} ${Math.round(n.Y)}a7 7 0 1 0 14 0a7 7 0 1 0-14 0`)
    .join("");
  return (
    <svg viewBox="0 40 1400 920" aria-hidden="true" className={className}>
      <g stroke="#8a6a3a" strokeLinecap="round" fill="none">
        <path d="M700 960 C 700 930 700 915 700 900" strokeWidth={Math.round(nodes[0].w * 9) / 10} />
        {[...byWidth].map(([w, d]) => (
          <path key={w} d={d.join("")} strokeWidth={w} />
        ))}
      </g>
      {leaves && <path d={leaves} fill="#c9a45a" />}
    </svg>
  );
}
