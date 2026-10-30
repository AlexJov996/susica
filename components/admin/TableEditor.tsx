"use client";

/** Placeholder until Task 5: the number table grid. */
export function TableEditor({ value }: { value: Record<string, unknown>; onChange: (v: Record<string, unknown>) => void }) {
  return <pre>{JSON.stringify(value).slice(0, 80)}</pre>;
}
