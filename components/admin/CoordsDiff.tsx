import type { Point } from "@/lib/admin/coords";

/** A place moved on the atar sketch: where it was (faint), where it goes, and a line between. */
export function CoordsDiff({ before, after }: { before: Point; after: Point }) {
  return (
    <div className="cp-stage cd-stage">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/photos/atar/skica.webp" width={874} height={648} alt="Скица разграничења Сушице" />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <line x1={before[0]} y1={before[1]} x2={after[0]} y2={after[1]} />
      </svg>
      <span className="cd-old" style={{ left: `${before[0]}%`, top: `${before[1]}%` }} title={`Пре: слева ${before[0]} %, одозго ${before[1]} %`} />
      <span className="cd-new" style={{ left: `${after[0]}%`, top: `${after[1]}%` }} title={`После: слева ${after[0]} %, одозго ${after[1]} %`} />
    </div>
  );
}
