"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { Family, Person } from "@prisma/client";
import { PersonDetailsPanel } from "./PersonDetailsPanel";

const FamilyTree3D = dynamic(
  () => import("@/components/three/FamilyTree3D").then((m) => m.FamilyTree3D),
  {
    ssr: false,
    loading: () => (
      <div className="absolute inset-0 flex items-center justify-center bg-sepia/50">
        <div className="font-sans text-xs uppercase tracking-[0.3em] text-bark/40 animate-slow-pulse">
          Сејем семе…
        </div>
      </div>
    ),
  }
);

interface Props {
  family: Family & { people: Person[] };
}

export function FamilyTreeView({ family }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = selectedId ? family.people.find((p) => p.id === selectedId) ?? null : null;

  return (
    <>
      <div className="relative w-full h-[80vh] md:h-[85vh] bg-gradient-to-b from-sepia-light via-sepia/40 to-sepia-dark/30 overflow-hidden border-y border-bark/10">
        <FamilyTree3D family={family} onSelectPerson={(p) => setSelectedId(p.id)} />

        <div className="absolute top-4 right-4 md:top-6 md:right-6 pointer-events-none">
          <p className="font-sans text-[10px] uppercase tracking-[0.25em] text-bark/40">
            кликни на име
          </p>
        </div>
      </div>

      <PersonDetailsPanel
        person={selected}
        familySurname={family.surname}
        onClose={() => setSelectedId(null)}
      />
    </>
  );
}
