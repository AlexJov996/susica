"use client";

import { X } from "lucide-react";
import type { Person } from "@prisma/client";

interface Props {
  person: Person | null;
  familySurname: string;
  onClose: () => void;
}

export function PersonDetailsPanel({ person, familySurname, onClose }: Props) {
  if (!person) return null;

  const lifespan = (() => {
    if (person.birthYear && person.deathYear)
      return `${person.birthYear}–${person.deathYear}`;
    if (person.birthYear) return `р. ${person.birthYear}`;
    if (person.deathYear) return `† ${person.deathYear}`;
    return null;
  })();

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-bark/30 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full md:max-w-lg bg-sepia-light border-t md:border border-bark/20 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-bark/60 hover:text-bark transition-colors"
          aria-label="Затвори"
        >
          <X size={20} />
        </button>

        <div className="p-8 md:p-10">
          <p className="font-sans text-xs uppercase tracking-[0.3em] text-bark/50 mb-2">
            {familySurname}
          </p>
          <h2 className="font-serif text-3xl md:text-4xl text-bark leading-tight">
            {person.name}
            {person.nickname && (
              <span className="block text-xl md:text-2xl italic text-bark/60 mt-1">
                „{person.nickname}“
              </span>
            )}
          </h2>

          {lifespan && (
            <p className="font-serif text-lg text-bark/70 mt-3">{lifespan}</p>
          )}

          {person.isCasualty && (
            <p className="mt-4 inline-block px-3 py-1 bg-ember/15 text-ember font-sans text-xs uppercase tracking-wider">
              ⚔ Жртва рата
            </p>
          )}

          <div className="mt-8 space-y-4 font-serif text-bark/85">
            {person.spouseName && (
              <Row label="Супруг(а)">
                {person.spouseName}
                {(person.spouseBirth || person.spouseDeath) && (
                  <span className="text-bark/50 ml-2">
                    ({person.spouseBirth ?? "?"}
                    {person.spouseDeath ? `–${person.spouseDeath}` : ""})
                  </span>
                )}
              </Row>
            )}
            {person.profession && <Row label="Занимање">{person.profession}</Row>}
            {person.location && <Row label="Место">{person.location}</Row>}
            {person.casualtyNote && (
              <Row label="Околности">{person.casualtyNote}</Row>
            )}
            {person.notes && <Row label="Напомене">{person.notes}</Row>}
            <Row label="Генерација">{person.generation + 1}.</Row>
          </div>

          {person.bio && (
            <div className="mt-6 pt-6 border-t border-bark/15">
              <p className="font-sans text-xs uppercase tracking-[0.3em] text-bark/50 mb-3">
                Биографија
              </p>
              <p className="font-serif text-base leading-relaxed text-bark/85">
                {person.bio}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[100px_1fr] gap-3 items-baseline">
      <dt className="font-sans text-xs uppercase tracking-wider text-bark/50">
        {label}
      </dt>
      <dd className="text-base leading-relaxed">{children}</dd>
    </div>
  );
}
