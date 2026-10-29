// Scroll scenes for the v2 mockups, built on the shared stage (stage.js). Each one has a finished
// composition in CSS that reduced motion, no script and a failed CDN all show.

// Hero: the village photograph seen through the letters of the name; the camera flies into a letter
// until the photograph fills the screen, then the title rises.
Scenes['letter-zoom'] = (root, o = {}) => Stage.scene(root, {
  hold: o.hold ?? 2,
  build(tl, { q }) {
    tl.fromTo(q('.zoom-word'), { scale: 1 }, { scale: o.scale ?? 26, ease: 'power2.in', duration: 0.55 }, 0)
      .fromTo(q('.zoom-photo'), { autoAlpha: 0, scale: 1.25 }, { autoAlpha: 1, scale: 1, duration: 0.3, ease: 'power1.out' }, 0.3)
      .to(q('.zoom-word'), { autoAlpha: 0, duration: 0.08 }, 0.5)
      .fromTo(q('.zoom-copy > *'), { y: 40 }, { y: 0, stagger: 0.06, duration: 0.2, ease: 'power3.out' }, 0.62)
      .to(q('.zoom-copy > *'), { opacity: 1, stagger: 0.06, duration: 0.2 }, 0.62)
      .fromTo(q('.zoom-hint'), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.1 }, 0);
  },
});

// Hero: a small archival print grows from a window to the whole screen while the title splits apart.
Scenes['window-grow'] = (root, o = {}) => Stage.scene(root, {
  hold: o.hold ?? 2,
  build(tl, { q, phone }) {
    tl.fromTo(q('.grow-pic'), { clipPath: phone ? 'inset(30% 18% 30% 18%)' : 'inset(26% 38% 26% 38%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power2.inOut' }, 0)
      .fromTo(q('.grow-pic img'), { scale: 1.35 }, { scale: 1, duration: 0.6, ease: 'power2.inOut' }, 0)
      .fromTo(q('.split-a'), { x: () => window.innerWidth * 0.18 }, { x: 0, duration: 0.55, ease: 'power2.inOut' }, 0.05)
      .fromTo(q('.split-b'), { x: () => -window.innerWidth * 0.18 }, { x: 0, duration: 0.55, ease: 'power2.inOut' }, 0.05)
      .fromTo(q('.grow-copy > *'), { y: 40 }, { y: 0, stagger: 0.06, duration: 0.2, ease: 'power3.out' }, 0.66)
      .to(q('.grow-copy > *'), { opacity: 1, stagger: 0.06, duration: 0.2 }, 0.66);
  },
});

// Timeline: the held screen slides sideways through the years; the line draws as you go, the giant
// year numerals travel slower than the prints, and every print drifts inside its frame.
Scenes['track'] = (root, o = {}) => Stage.scene(root, {
  hold: o.hold ?? 4,
  phone: 'rest',
  build(tl, { q, stage }) {
    const rail = q('.rail')[0], back = q('.rail-back')[0];
    const dist = () => -(rail.scrollWidth - stage.clientWidth);
    tl.fromTo(rail, { x: 0 }, { x: dist, duration: 1 }, 0)
      .fromTo(back, { x: 0 }, { x: () => dist() * 0.55, duration: 1 }, 0)
      .fromTo(q('.rail-line i'), { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0);
    q('.stop img').forEach((img) => tl.fromTo(img, { xPercent: -6 }, { xPercent: 6, duration: 1 }, 0));
  },
});

// Timeline: an odometer. Each digit of the year rolls to the next date while the prints stack and
// the story beside them changes.
Scenes['odometer'] = (root, o = {}) => Stage.scene(root, {
  hold: o.hold ?? 5,
  phone: 'same',
  build(tl, { q }) {
    const cols = q('.odo-col'), pics = q('.odo-pic'), notes = q('.odo-note'), n = pics.length, step = 1 / n;
    for (let i = 1; i < n; i++) {
      const at = i * step - step * 0.35;
      cols.forEach((c) => tl.to(c, { yPercent: -(100 / n) * i, duration: step * 0.5, ease: 'power3.inOut' }, at));
      tl.fromTo(pics[i], { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: step * 0.55, ease: 'power3.inOut' }, at)
        .fromTo(pics[i].querySelector('img'), { scale: 1.2 }, { scale: 1, duration: step * 0.8, ease: 'power2.out' }, at)
        .to(notes[i - 1], { autoAlpha: 0, y: -24, duration: step * 0.2 }, at)
        .fromTo(notes[i], { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: step * 0.25 }, at + step * 0.2);
    }
    tl.fromTo(q('.odo-bar i'), { scaleX: 1 / n }, { scaleX: 1, duration: 1 - step * 0.35 }, 0);
  },
});

// Family tree drawn generation by generation as the page scrolls.
Scenes['tree-grow'] = (root, o = {}) => Stage.scene(root, {
  hold: o.hold ?? 3,
  phone: 'same',
  build(tl, { q }) {
    const gens = Math.max(...q('[data-gen]').map((e) => +e.dataset.gen)) + 1;
    const span = 0.82 / gens;
    for (let g = 0; g < gens; g++) {
      const at = 0.04 + g * span;
      tl.fromTo(q(`path[data-gen="${g}"]`), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: span * 0.9, ease: 'power1.inOut' }, at)
        .to(q(`.node[data-gen="${g}"]`), { opacity: 1, duration: span * 0.4, stagger: span * 0.04 }, at + span * 0.55)
        .fromTo(q(`.gen-note[data-gen="${g}"]`), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: span * 0.3 }, at);
      if (g > 0) tl.to(q(`.gen-note[data-gen="${g - 1}"]`), { autoAlpha: 0.28, duration: span * 0.3 }, at);
    }
  },
});

// Quiet layer: entrances, the footer wordmark rising letter by letter, slow drift on large pictures.
function quietLayer() {
  if (!Stage.live || Stage.reduced) return;
  gsap.utils.toArray('[data-in]').forEach((sec) => {
    gsap.from(sec.querySelectorAll('[data-in-item]'), { y: 28, autoAlpha: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: sec, start: 'top 78%', once: true } });
  });
  gsap.utils.toArray('.mark').forEach((m) => {
    const letters = [...m.textContent].map((ch) => { const s = document.createElement('span'); s.textContent = ch; s.style.display = 'inline-block'; return s; });
    m.setAttribute('aria-label', m.textContent); m.replaceChildren(...letters);
    letters.forEach((l) => l.setAttribute('aria-hidden', 'true'));
    gsap.fromTo(letters, { yPercent: 105 }, { yPercent: 0, ease: 'none', stagger: 0.06, scrollTrigger: { trigger: m.parentElement, start: 'top 85%', end: 'bottom bottom', scrub: 0.6 } });
  });
  gsap.utils.toArray('[data-drift]').forEach((img) => {
    gsap.fromTo(img, { yPercent: -8, scale: 1.12 }, { yPercent: 8, scale: 1.12, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  gsap.utils.toArray('[data-count]').forEach((el) => {
    const to = +el.dataset.count, obj = { v: 0 };
    gsap.to(obj, { v: to, duration: 1.6, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 85%', once: true }, onUpdate: () => { el.textContent = Math.round(obj.v); } });
  });
}

// Drawing helpers for the trees (data and layout() come from ../tree.js).
const NS = 'http://www.w3.org/2000/svg';
const mk = (tag, a, p) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); p && p.appendChild(e); return e; };
function lightPath(n, on) { for (let k = n; k; k = k.p) { k.g && k.g.classList.toggle('lit', on); k.link && k.link.classList.toggle('lit', on); } }
function wire(n) {
  n.g.addEventListener('mouseenter', () => lightPath(n, true)); n.g.addEventListener('mouseleave', () => lightPath(n, false));
  n.g.addEventListener('focus', () => lightPath(n, true)); n.g.addEventListener('blur', () => lightPath(n, false));
}

// An upright tree: the root at the foot, generations climbing, trunks thicker than twigs.
function growTree(svg, { w, h, data = KRSTIC, font = 17, thick = 16 }) {
  const { leaves, depth } = layout(data);
  const links = mk('g', {}, svg), nodes = mk('g', {}, svg);
  const X = (x) => 60 + (x + 0.5) * ((w - 120) / leaves), Y = (d) => h - 40 - d * ((h - 110) / depth);
  each(data, (n) => {
    n.px = n.d === 0 ? w / 2 : X(n.x); n.py = Y(n.d);
    if (n.p) {
      const c = (n.p.py - n.py) * 0.65;
      n.link = mk('path', { d: `M${n.p.px},${n.p.py} C${n.p.px},${n.p.py - c} ${n.px},${n.py + c} ${n.px},${n.py}`, 'data-gen': n.d - 1, pathLength: 1, 'stroke-width': Math.max(2, thick - (n.d - 1) * 3.2), class: 'branch' }, links);
    }
    n.g = mk('g', { class: 'node', 'data-gen': n.d, tabindex: 0, transform: `translate(${n.px},${n.py})` }, nodes);
    mk('circle', { r: n.d === 0 ? 9 : 6 }, n.g);
    const leaf = !n.c && n.d > 2;
    const t = mk('text', leaf ? { transform: 'translate(6,-14) rotate(-40)', 'font-size': font } : { y: n.d === 0 ? 36 : -14, 'text-anchor': 'middle', 'font-size': n.d === 0 ? font * 1.5 : font }, n.g);
    t.textContent = n.n;
    if (n.y) mk('title', {}, n.g).textContent = `${n.n}, ${n.y}`;
    wire(n);
  });
}

// A fan: the root at the centre of a half circle, one ring per generation.
function growFan(svg, { r0 = 120, step = 118, font = 16, data = KRSTIC, start = -176, end = -4 }) {
  const { leaves } = layout(data);
  const ang = (x) => (start + (x + 0.5) * ((end - start) / leaves)) * Math.PI / 180;
  const rings = mk('g', {}, svg), links = mk('g', {}, svg), nodes = mk('g', {}, svg);
  for (let i = 1; i <= 4; i++) mk('path', { d: arc(r0 + (i - 1) * step, start, end), class: 'ring', 'data-gen': i - 1, pathLength: 1 }, rings);
  each(data, (n) => {
    const r = n.d === 0 ? 0 : r0 + (n.d - 1) * step, a = ang(n.x);
    n.px = Math.cos(a) * r; n.py = Math.sin(a) * r; n.r = r;
    if (n.p) {
      const mr = n.p.r + (r - n.p.r) * 0.55;
      n.link = mk('path', { d: `M${n.p.px},${n.p.py} Q${Math.cos(a) * mr},${Math.sin(a) * mr} ${n.px},${n.py}`, 'data-gen': n.d - 1, pathLength: 1, class: 'branch' }, links);
    }
    n.g = mk('g', { class: 'node', 'data-gen': n.d, tabindex: 0, transform: `translate(${n.px},${n.py})` }, nodes);
    mk('circle', { r: n.d === 0 ? 10 : 6 }, n.g);
    const deg = a * 180 / Math.PI, flip = deg < -90;
    const t = mk('text', { 'font-size': n.d === 0 ? font * 1.7 : font, transform: n.d === 0 ? 'translate(0,46)' : `rotate(${flip ? deg + 180 : deg}) translate(${flip ? -16 : 16},${font * 0.35})`, 'text-anchor': n.d === 0 ? 'middle' : (flip ? 'end' : 'start') }, n.g);
    t.textContent = n.n;
    if (n.y) mk('title', {}, n.g).textContent = `${n.n}, ${n.y}`;
    wire(n);
  });
}
function arc(r, a0, a1) {
  const p = (a) => [Math.cos(a * Math.PI / 180) * r, Math.sin(a * Math.PI / 180) * r];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1}`;
}
