import Link from "next/link";
import type { TreeNode } from "@/lib/tree/types";

function Branch({ nodes }: { nodes: TreeNode[] }) {
  return (
    <ol className="lineage">
      {nodes.map((n) => (
        <li key={n.id}>
          <Link href={n.href!} className="no-underline hover:text-film-gold">{n.name}</Link>
          {(n.years || n.spouse) && <span className="meta nums"> {[n.years, n.spouse && `× ${n.spouse}`].filter(Boolean).join(" ")}</span>}
          {n.children.length > 0 && <Branch nodes={n.children} />}
        </li>
      ))}
    </ol>
  );
}

/** Every person of a house as plain links, nested by parent: the tree for readers without the canvas. */
export function Lineage({ data }: { data: TreeNode }) {
  return <Branch nodes={data.house ? data.children : [data]} />;
}
