import { SERIES } from "./scale";

/** Names the series when there are two; one series is named by the heading. */
export function Legend({ names }: { names: string[] }) {
  if (names.length < 2) return null;
  return (
    <ul className="chart-legend">
      {names.map((n, i) => (
        <li key={n}>
          <span className={`swatch ${SERIES[i]}`} aria-hidden="true" />
          {n}
        </li>
      ))}
    </ul>
  );
}
