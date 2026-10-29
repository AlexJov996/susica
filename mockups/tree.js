// Shared sample data for the mockups: an excerpt of the Krstić line (Рајковчани), from wiki/families/Крстић.md.
const KRSTIC = { n: 'Ивко', c: [
  { n: 'Крста', y: '1818–1928', c: [
    { n: 'Јован', y: '1860–1902', c: [
      { n: 'Танкосава', y: '1896–1965' },
      { n: 'Перса', y: '1898–1940' },
      { n: 'Станимир', y: '1900–1974', c: [
        { n: 'Александар', y: '1928' }, { n: 'Светислав', y: '1934' }, { n: 'Драгутин', y: '1937' },
      ] },
    ] },
    { n: 'Стојан', y: '1861–1967', c: [
      { n: 'Данило' },
      { n: 'Владимир', y: '1896–1962', c: [{ n: 'Милутин', y: '1934' }] },
      { n: 'Гаврило' },
      { n: 'Јордан', y: '1912–1944' },
    ] },
    { n: 'Милан' },
  ] },
] };

const SVGNS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, parent) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };

function layout(root) {
  let leaf = 0; let depth = 0;
  const walk = (node, d, parent) => {
    node.d = d; node.p = parent; depth = Math.max(depth, d);
    if (node.c) { node.c.forEach((k) => walk(k, d + 1, node)); node.x = (node.c[0].x + node.c[node.c.length - 1].x) / 2; }
    else node.x = leaf++;
  };
  walk(root, 0, null);
  return { leaves: leaf, depth };
}

function each(node, fn) { fn(node); (node.c || []).forEach((k) => each(k, fn)); }

// Top-down chart: one row per generation, names in filled boxes, links as two-segment elbows.
// dir 'right': generations run left to right instead, names set as plain text.
function drawTree(svg, { w, h, box: [bw, bh], font, data = KRSTIC, dir = 'down' }) {
  const { leaves, depth } = layout(data);
  const right = dir === 'right';
  const sx = (x) => right ? 0 : (x + 0.5) * (w / leaves);
  const sy = (d) => 30 + d * ((h - 60 - bh) / depth);
  const links = el('g', {}, svg), nodes = el('g', {}, svg);
  if (right) {
    const colW = (w - bw) / depth, rowH = h / leaves;
    each(data, (n) => {
      n.px = n.d * colW; n.py = (n.x + 0.5) * rowH;
      if (n.p) {
        const sx0 = n.p.px + bw - 12, mx = (sx0 + n.px) / 2;
        n.link = el('path', { d: `M${sx0},${n.p.py} H${mx} V${n.py} H${n.px - 8}` }, links);
      }
      const g = el('g', { class: 'node', tabindex: 0, transform: `translate(${n.px},${n.py})` }, nodes);
      const t = el('text', { y: font * 0.1, 'font-size': font * (1.5 - n.d * 0.12) }, g); t.textContent = n.n;
      if (n.y) { const yt = el('text', { y: font * 1.3, 'font-size': font * 0.8, class: 'gen' }, g); yt.textContent = n.y; }
      n.g = g;
      const light = (on) => { for (let a = n; a; a = a.p) { a.g.classList.toggle('lit', on); a.link && a.link.classList.toggle('lit', on); } };
      g.addEventListener('mouseenter', () => light(true)); g.addEventListener('mouseleave', () => light(false));
      g.addEventListener('focus', () => light(true)); g.addEventListener('blur', () => light(false));
    });
    return;
  }
  each(data, (n) => {
    n.px = sx(n.x); n.py = sy(n.d);
    if (n.p) {
      const my = (n.p.py + bh + n.py) / 2;
      n.link = el('path', { d: `M${n.p.px},${n.p.py + bh} V${my} H${n.px} V${n.py}` }, links);
    }
    const g = el('g', { class: 'node', tabindex: 0, transform: `translate(${n.px - bw / 2},${n.py})` }, nodes);
    el('rect', { width: bw, height: bh }, g);
    const t = el('text', { x: bw / 2, y: bh / 2 + font * 0.35, 'text-anchor': 'middle', 'font-size': font }, g);
    t.textContent = n.n;
    if (n.y) { const yt = el('text', { x: bw / 2, y: bh + font * 1.15, 'text-anchor': 'middle', 'font-size': font * 0.82, class: 'gen' }, g); yt.textContent = n.y; }
    n.g = g;
    const light = (on) => { for (let a = n; a; a = a.p) a.g.classList.toggle('lit', on); };
    g.addEventListener('mouseenter', () => light(true)); g.addEventListener('mouseleave', () => light(false));
    g.addEventListener('focus', () => light(true)); g.addEventListener('blur', () => light(false));
  });
}

// Radial fan: the root at the centre, each generation on its own ring.
function drawFan(svg, { r0, step, font, data = KRSTIC, start = -170, end = -10 }) {
  const { leaves } = layout(data);
  const ang = (x) => (start + (x + 0.5) * ((end - start) / leaves)) * Math.PI / 180;
  const links = el('g', {}, svg), nodes = el('g', {}, svg);
  each(data, (n) => {
    const r = n.d === 0 ? 0 : r0 + (n.d - 1) * step;
    const a = ang(n.x);
    n.px = Math.cos(a) * r; n.py = Math.sin(a) * r; n.r = r; n.a = a;
    if (n.p) {
      const pr = n.p.r, mr = pr + (r - pr) * 0.55;
      const ax = Math.cos(a) * mr, ay = Math.sin(a) * mr;
      n.link = el('path', { d: `M${n.p.px},${n.p.py} Q${ax},${ay} ${n.px},${n.py}` }, links);
    }
    const g = el('g', { class: 'node', tabindex: 0, transform: `translate(${n.px},${n.py})` }, nodes);
    el('circle', { r: n.d === 0 ? 9 : 6 }, g);
    const deg = a * 180 / Math.PI;
    const flip = deg < -90;
    const t = el('text', { 'font-size': n.d === 0 ? font * 1.6 : font, transform: n.d === 0 ? 'translate(0,40)' : `rotate(${flip ? deg + 180 : deg}) translate(${flip ? -14 : 14},${font * 0.35})`, 'text-anchor': n.d === 0 ? 'middle' : (flip ? 'end' : 'start') }, g);
    t.textContent = n.n;
    if (n.y) el('title', {}, g).textContent = `${n.n}, ${n.y}`;
    n.g = g;
    const light = (on) => { for (let k = n; k; k = k.p) { k.g.classList.toggle('lit', on); k.link && k.link.classList.toggle('lit', on); } };
    g.addEventListener('mouseenter', () => light(true)); g.addEventListener('mouseleave', () => light(false));
    g.addEventListener('focus', () => light(true)); g.addEventListener('blur', () => light(false));
  });
}
