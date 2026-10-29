import { layoutTree } from "@/lib/tree/layout";
import type { TreeNode } from "@/lib/tree/types";

/** A still silhouette of a house tree, drawn on the server from the same layout the growing tree uses. */
export function TreeThumb({ data, className }: { data: TreeNode; className?: string }) {
  const { nodes } = layoutTree(data);
  return (
    <svg viewBox="0 40 1400 920" aria-hidden="true" className={className}>
      <path d="M700 960 C 700 930 700 915 700 900" stroke="#8a6a3a" strokeWidth={nodes[0].w * 0.9} strokeLinecap="round" fill="none" />
      {nodes.map((n) =>
        n.ctrl ? (
          <path
            key={n.id}
            d={`M${n.ctrl[0].join(" ")} C${n.ctrl[1].join(" ")} ${n.ctrl[2].join(" ")} ${n.ctrl[3].join(" ")}`}
            stroke="#8a6a3a"
            strokeWidth={((n.ws! + n.we!) / 2) * 0.9}
            strokeLinecap="round"
            fill="none"
          />
        ) : null,
      )}
      {nodes.filter((n) => !n.c.length && n.p).map((n) => <circle key={n.id} cx={n.X} cy={n.Y} r={7} fill="#c9a45a" />)}
    </svg>
  );
}
