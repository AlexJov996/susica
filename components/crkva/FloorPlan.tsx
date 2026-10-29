import type { FloorPart } from "@/lib/content/types";

const LABEL: Record<FloorPart, string> = { oltar: "Олтарска апсида", naos: "Наос", pilastri: "Пиластри носачи кубета" };

/**
 * The foundations of St Demetrius as the 1991 drawing gives them („Скица основе цркве Св. Димитрија у Сушици“,
 * Јевтић 2020, део 3): outer length 740, naos 492 × 510, the apse on the left of the drawing, four pilasters
 * carrying the dome. Coordinates follow the drawing; only the parts it names are drawn, each a link to its act.
 */
export function FloorPlan({ parts }: { parts: { id: FloorPart; href: string; act: string }[] }) {
  const link = (id: FloorPart, shape: React.ReactNode) => {
    const p = parts.find((x) => x.id === id);
    if (!p) return <g className={`fp-${id}`}>{shape}</g>;
    return (
      <a href={p.href} className={`fp-part fp-${id}`} aria-label={`${LABEL[id]} — ${p.act}`}>
        {shape}
      </a>
    );
  };
  return (
    <figure className="floor-plan-fig">
      <svg className="floor-plan" viewBox="60 135 510 320" role="group" aria-label="Основа цркве Светог Димитрија">
        {/* walls: the outer line with the three-sided apse, as drawn */}
        <path className="fp-wall" d="M135 150 H553 V437 H135 L75 345 V245 Z M178 190 H518 V398 H178 V365 A70 70 0 0 1 178 225 Z" fillRule="evenodd" />
        {link("oltar", <path d="M240 190 H178 V225 A70 70 0 0 0 178 365 V398 H240 Z" />)}
        {link("naos", <path d="M240 190 H518 V398 H240 Z" />)}
        {link(
          "pilastri",
          <g>
            <rect x="262" y="190" width="22" height="18" />
            <rect x="420" y="190" width="22" height="18" />
            <rect x="262" y="380" width="22" height="18" />
            <rect x="420" y="380" width="22" height="18" />
          </g>,
        )}
        <circle className="fp-dome" cx="352" cy="294" r="78" />
        <text x="352" y="300" textAnchor="middle" aria-hidden="true">наос</text>
        <text x="178" y="300" textAnchor="middle" aria-hidden="true">олтар</text>
      </svg>
      <figcaption className="meta mt-3">Према скици основе из 1991. (Јевтић 2020, део 3). Испрекидани круг је кубе.</figcaption>
    </figure>
  );
}
