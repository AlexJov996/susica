// Film grain over the whole page: a still raster of noise, stepped so it flickers like a projected print.
// Turned off for reduced motion (see the keyframes guard in the style below).
const NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

export function Grain() {
  return (
    <>
      <div aria-hidden="true" className="film-grain" style={{ backgroundImage: NOISE }} />
      <style>{`
        .film-grain { position: fixed; inset: -50%; z-index: 50; pointer-events: none; opacity: .06; animation: film-grain .9s steps(6) infinite; }
        @keyframes film-grain { 0% { transform: translate(0,0) } 33% { transform: translate(-4%,3%) } 66% { transform: translate(3%,-5%) } 100% { transform: translate(-2%,2%) } }
        @media (prefers-reduced-motion: reduce) { .film-grain { animation: none; } }
      `}</style>
    </>
  );
}
