"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { plural } from "@/lib/tree/build";

/**
 * "Every member" under the house tree: open on the server and on wide screens, folded on a phone,
 * where a house of 150 people would otherwise be a very long scroll.
 */
export function MembersFold({ count, children }: { count: number; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (matchMedia("(max-width: 767px)").matches && ref.current) ref.current.open = false;
  }, []);
  return (
    <details ref={ref} open className="members-fold">
      <summary>
        <h2 id="clanovi" className="text-[clamp(1.75rem,3vw,2.25rem)]">Сви чланови, по коленима</h2>
        <span className="meta nums">{`${count} ${plural(count, "особа", "особе", "особа")}`}</span>
      </summary>
      <div className="mt-6">{children}</div>
    </details>
  );
}
