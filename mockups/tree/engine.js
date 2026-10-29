// A family tree that grows. Branches are tapered curves drawn on a canvas; every person is a real
// button laid over it, so photographs, names and life stories can hang on them later.
//
//   const t = new GrowingTree(rootEl, { data, layout: 'upright' | 'rings', style: 'gold' | 'etching',
//                                       onGen(gen, total), onSelect(node) });
//   t.setProgress(0..1)   growth driven by the scroll scene
//
// rootEl holds a <canvas> and a <div class="people">.
(() => {
  const rand = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const bez = (a, b, c, d, t) => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; };
  const N = 26; // samples per branch

  const STYLES = {
    gold: { under: '#22180d', bark: '#8a6a3a', light: '#c9a45a', dim: '#3a2c1a', lit: '#f0cd85', root: '#2c2115', bud: '#ffe3a3', leaf: ['#6d6a35', '#857a3c', '#a08a45'], pulse: '#ffe9b0' },
    rings: { under: '#1a120a', bark: '#9a7440', light: '#d6b06a', dim: '#3a2c1a', lit: '#f6d48e', root: '#2c2115', bud: '#ffe3a3', ring: '#2b2015', grain: '#3a2b1b', pulse: '#ffe9b0' },
    etching: { ink: '#2a1f16', paper: '#d8d0c0', dim: '#9d917d', lit: '#7a2e1f', bud: '#7a2e1f', pulse: '#7a2e1f' },
  };

  class GrowingTree {
    constructor(el, o) {
      Object.assign(this, { el, layout: o.layout || 'upright', style: o.style || 'gold', onGen: o.onGen, onSelect: o.onSelect, foliage: o.foliage !== false });
      this.c = STYLES[this.layout === 'rings' ? 'rings' : this.style];
      this.canvas = el.querySelector('canvas'); this.ctx = this.canvas.getContext('2d'); this.layer = el.querySelector('.people');
      this.p = 0; this.time = 0; this.hover = null; this.sel = null; this.pulses = []; this.lastPulse = 0; this.gen = -1;
      this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.r = rand(1321);
      this.view = { z: 1, x: 0, y: 0 }; this.tween = null;
      this.prep(o.data); this.place(); this.people(); this.controls();
      this.resize(); addEventListener('resize', () => this.resize());
      this.visible = true;
      new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; }).observe(el);
      const tick = (ts) => { this.time = ts / 1000; if (this.visible) this.draw(); requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }

    prep(data) {
      const nodes = []; let leaf = 0, D = 0;
      const walk = (n, d, p) => {
        const node = { n: n.n, y: n.y, s: n.s, d, p, c: [], id: nodes.length }; nodes.push(node); D = Math.max(D, d);
        (n.c || []).forEach((k) => node.c.push(walk(k, d + 1, node)));
        node.x = node.c.length ? (node.c[0].x + node.c[node.c.length - 1].x) / 2 : leaf++;
        node.desc = 1 + node.c.reduce((a, k) => a + k.desc, 0);
        return node;
      };
      this.root = walk(data, 0, null); this.nodes = nodes; this.D = D; this.L = leaf;
    }

    place() {
      const { D, L, r } = this;
      for (const n of this.nodes) {
        const xn = (n.x + 0.5) / L, t = n.d / D;
        if (this.layout === 'rings') {
          const rad = n.d === 0 ? 0 : 70 + (n.d - 1) * (390 / (D - 1));
          const a = -Math.PI / 2 + xn * Math.PI * 2;
          Object.assign(n, { a, rad, X: 500 + Math.cos(a) * rad, Y: 500 + Math.sin(a) * rad });
        } else {
          const spread = 60 + 1280 * Math.pow(Math.min(1, t * 2.1), 0.8);
          n.X = n.d === 0 ? 700 : 700 + (xn - 0.5) * spread + (r() - 0.5) * 22 * t;
          n.Y = n.d === 0 ? 900 : 885 - 800 * Math.pow(t, 0.88) - 90 * t * (1 - Math.pow(2 * xn - 1, 2)) + (r() - 0.5) * 26 * t;
        }
        n.w = 1.2 + 2.9 * Math.sqrt(n.desc);
      }
      for (const n of this.nodes) {
        if (!n.p) continue;
        const p = n.p, P0 = [p.X, p.Y], P3 = [n.X, n.Y];
        if (this.layout === 'rings') {
          const mid = (p.rad + n.rad) / 2, pa = p.d === 0 ? n.a : p.a;
          n.ctrl = [P0, [500 + Math.cos(pa) * (p.rad + (n.rad - p.rad) * 0.5), 500 + Math.sin(pa) * (p.rad + (n.rad - p.rad) * 0.5)], [500 + Math.cos(n.a) * (mid), 500 + Math.sin(n.a) * (mid)], P3];
        } else {
          const dy = P0[1] - P3[1], dx = P3[0] - P0[0];
          n.ctrl = [P0, [P0[0] + dx * 0.06, P0[1] - dy * 0.62], [P3[0] - dx * 0.28, P3[1] + dy * 0.42], P3];
        }
        n.ws = Math.min(p.w * 0.92, n.w * 1.3); n.we = n.w * 0.82;
        const span = 0.9 / D, j = r() * 0.25 * span;
        n.s0 = 0.07 + (n.d - 1) * span * 0.98 + j; n.s1 = n.s0 + span * 1.1;
      }
      // roots and leaf clusters, seeded so the tree is the same shape on every visit
      this.roots = this.layout === 'upright' ? Array.from({ length: 7 }, (_, i) => {
        const a = Math.PI * (0.12 + 0.76 * (i / 6)) + (r() - 0.5) * 0.2, len = 70 + r() * 70;
        const e = [700 + Math.cos(a) * len * 2, 900 + Math.sin(a) * len * 0.7];
        return { ctrl: [[700, 898], [700 + (e[0] - 700) * 0.2, 918], [e[0] - (e[0] - 700) * 0.3, e[1] - 10], e], ws: 16, we: 0.8 };
      }) : [];
      this.leaves = [];
      if (this.layout === 'upright' && this.foliage && this.style === 'gold') {
        for (const n of this.nodes) if (!n.c.length || n.d >= this.D - 1) {
          for (let k = 0; k < 11; k++) this.leaves.push({ n, dx: (r() - 0.5) * 80, dy: (r() - 0.75) * 60, rot: r() * Math.PI, s: 4 + r() * 6, col: this.c.leaf[k % 3], ph: r() * 6 });
        }
      }
    }

    people() {
      for (const n of this.nodes) {
        const b = document.createElement('button');
        b.className = `person g${Math.min(n.d, 9)}`;
        b.innerHTML = `<span class="face">${n.n[0]}</span><span class="nm">${n.n}</span>`;
        b.setAttribute('aria-label', `${n.n}${n.y ? ', ' + n.y : ''}`);
        b.addEventListener('mouseenter', () => { this.hover = n; });
        b.addEventListener('mouseleave', () => { this.hover = null; });
        b.addEventListener('focus', () => { this.hover = n; });
        b.addEventListener('blur', () => { this.hover = null; });
        b.addEventListener('click', () => { this.sel = this.sel === n ? null : n; this.onSelect && this.onSelect(this.sel); this.lastPulse = 0; });
        this.layer.appendChild(b); n.btn = b;
      }
      this.onSelect && this.onSelect(null);
    }

    resize() {
      const r = this.el.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      this.cw = r.width; this.ch = r.height; this.dpr = dpr;
      this.canvas.width = r.width * dpr; this.canvas.height = r.height * dpr;
      this.canvas.style.width = r.width + 'px'; this.canvas.style.height = r.height + 'px';
      this.W = this.layout === 'upright' ? 1400 : 1000;
      this.s0 = Math.min(this.cw / this.W, this.ch / 1000) * 0.98;
    }

    setProgress(p) { this.p = this.reduced ? 1 : p; }

    // world → screen, with the camera that starts close on the seed and pulls back as the tree grows
    cam() {
      const k = ease(clamp(this.p / 0.8));
      const focus = this.layout === 'upright' ? [700, lerp(860, 500, k)] : [500, 500];
      const z = lerp(this.layout === 'upright' ? 2.6 : 2.2, 1, k);
      const rot = this.layout === 'rings' ? lerp(-0.6, 0, k) + (this.reduced ? 0 : Math.sin(this.time * 0.05) * 0.03) : 0;
      this.stepView();
      return { s: this.s0 * z * this.view.z, f: focus, rot };
    }

    // The visitor's own camera on top of the scroll camera: zoom, drag, and flights to a person.
    stepView() {
      const t = this.tween; if (!t) return;
      const k = clamp((performance.now() - t.t0) / t.ms), e = 1 - Math.pow(1 - k, 4);
      for (const key of ['z', 'x', 'y']) this.view[key] = lerp(t.from[key], t.to[key], e);
      if (k >= 1) this.tween = null;
      this.el.classList.toggle('zoomed', this.view.z > 1.6);
    }
    setView(to, ms = 900) {
      to.z = clamp(to.z, 1, 4.5);
      const lim = (v, span) => clamp(v, -span * (to.z - 0.6) / 2, span * (to.z - 0.6) / 2);
      to.x = to.z <= 1 ? 0 : lim(to.x, this.cw); to.y = to.z <= 1 ? 0 : lim(to.y, this.ch);
      if (this.reduced) ms = 1;
      this.tween = { from: { ...this.view }, to, t0: performance.now(), ms };
      this.el.classList.toggle('can-pan', to.z > 1.01);
    }
    // keep the point under (px, py) still while the zoom changes
    zoomAt(f, px = this.cw / 2, py = this.ch / 2) {
      const v = this.tween ? this.tween.to : this.view, z = clamp(v.z * f, 1, 4.5);
      const ux = (px - this.cw / 2 - v.x) / v.z, uy = (py - this.ch / 2 - v.y) / v.z;
      this.setView({ z, x: px - this.cw / 2 - ux * z, y: py - this.ch / 2 - uy * z }, 450);
    }
    reset() { this.setView({ z: 1, x: 0, y: 0 }, 700); }
    // fly the camera to a person, light the line to the root and open the card
    focus(n, z = 2) {
      const c = this.cam(), s = this.s0 * (c.s / (this.s0 * this.view.z));
      const dx = (n.X - c.f[0]) * s, dy = (n.Y - c.f[1]) * s;
      this.sel = n; this.onSelect && this.onSelect(n); this.lastPulse = 0;
      this.setView({ z, x: -dx * z, y: -dy * z + this.ch * 0.08 }, 1100);
    }
    find(q) { q = q.trim().toLowerCase(); return q ? this.nodes.filter((n) => n.n.toLowerCase().startsWith(q)) : []; }
    controls() {
      const el = this.el; let drag = null, lastTap = 0;
      el.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.person, .zoom')) return;
        const now = performance.now(), r = el.getBoundingClientRect();
        if (now - lastTap < 320) { this.view.z > 1.5 ? this.reset() : this.zoomAt(2.2, e.clientX - r.left, e.clientY - r.top); lastTap = 0; return; }
        lastTap = now;
        if (this.view.z <= 1.01) return;
        drag = { x: e.clientX, y: e.clientY, vx: this.view.x, vy: this.view.y }; el.setPointerCapture(e.pointerId); this.tween = null;
      });
      el.addEventListener('pointermove', (e) => { if (drag) { this.view.x = drag.vx + e.clientX - drag.x; this.view.y = drag.vy + e.clientY - drag.y; } });
      const end = () => { if (drag) { drag = null; this.setView({ ...this.view }, 1); } };
      el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    }
    toScreen([x, y], cam) {
      let dx = x - cam.f[0], dy = y - cam.f[1];
      if (cam.rot) { const c = Math.cos(cam.rot), s = Math.sin(cam.rot); [dx, dy] = [dx * c - dy * s, dx * s + dy * c]; }
      return [this.cw / 2 + dx * cam.s + this.view.x, this.ch / 2 + dy * cam.s + this.view.y];
    }
    sway([x, y]) {
      if (this.reduced || this.layout !== 'upright' || this.style !== 'gold') return [x, y];
      const h = clamp((900 - y) / 800);
      return [x + Math.sin(this.time * 0.8 + y * 0.011) * 7 * h * h, y + Math.cos(this.time * 0.6 + x * 0.01) * 1.5 * h];
    }
    growth(n) { const G = clamp(this.p / 0.82); return n.p ? clamp((G - n.s0) / (n.s1 - n.s0)) : 1; }

    path(n) { const s = new Set(); for (let k = n; k; k = k.p) s.add(k); return s; }

    draw() {
      const { ctx, dpr, c } = this, cam = this.cam();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, this.cw, this.ch);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const focus = this.hover || this.sel, onPath = focus ? this.path(focus) : null;
      const G = clamp(this.p / 0.82);

      if (this.layout === 'rings') this.drawRings(cam, G);

      // roots
      const rg = clamp(G / 0.08);
      for (const r of this.roots) this.branch(r.ctrl, r.ws, r.we, rg, cam, c.root, false);

      // branches, thick first
      const order = this.nodes.filter((n) => n.p).sort((a, b) => a.d - b.d);
      for (const n of order) {
        const g = this.growth(n); if (g <= 0) continue;
        const lit = onPath && onPath.has(n);
        const col = this.style === 'etching' ? (lit ? c.lit : onPath ? c.dim : c.ink) : (lit ? c.lit : onPath ? c.dim : c.bark);
        this.branch(n.ctrl, n.ws, n.we, g, cam, col, !onPath || lit, g < 1);
      }

      // foliage
      if (this.leaves.length) {
        const lg = clamp((G - 0.86) / 0.14);
        if (lg > 0) for (const l of this.leaves) {
          const [x, y] = this.toScreen(this.sway([l.n.X + l.dx, l.n.Y + l.dy]), cam);
          ctx.save(); ctx.translate(x, y); ctx.rotate(l.rot + Math.sin(this.time * 1.3 + l.ph) * 0.25);
          ctx.globalAlpha = lg * (onPath ? 0.35 : 0.85); ctx.fillStyle = l.col;
          const ls = l.s * Math.min(cam.s, this.s0 * 1.5); ctx.beginPath(); ctx.ellipse(0, 0, ls, ls * 0.42, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
        ctx.globalAlpha = 1;
      }

      this.flow(cam, focus, G);
      this.place2(cam, onPath);

      const gen = Math.min(this.D, Math.floor(G * this.D + 0.15));
      if (gen !== this.gen) { this.gen = gen; this.onGen && this.onGen(gen, this.D); }
    }

    branch(ctrl, ws, we, g, cam, col, bright, tip) {
      const { ctx, c } = this;
      const pts = []; const n = Math.max(1, Math.ceil(N * g));
      for (let i = 0; i <= n; i++) pts.push(this.toScreen(this.sway(bez(...ctrl, Math.min(g, i / N))), cam));
      const W = (i) => lerp(ws, we, i / N) * cam.s * 1.05;
      if (this.style === 'etching') return this.etch(pts, W, col, tip);
      // dark underlay, bark, and a thin lit edge give the branch volume without gradients
      for (let pass = 0; pass < 3; pass++) {
        ctx.strokeStyle = pass === 0 ? c.under : pass === 1 ? col : (bright ? c.light : col);
        ctx.globalAlpha = pass === 2 ? 0.55 : 1;
        for (let i = 0; i < pts.length - 1; i++) {
          const w = W(i);
          ctx.lineWidth = pass === 0 ? w + 2.2 : pass === 1 ? w : Math.max(0.6, w * 0.22);
          const off = pass === 2 ? w * 0.22 : 0;
          ctx.beginPath(); ctx.moveTo(pts[i][0] - off, pts[i][1]); ctx.lineTo(pts[i + 1][0] - off, pts[i + 1][1]); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      if (tip && pts.length) { const [x, y] = pts[pts.length - 1]; ctx.fillStyle = c.bud; ctx.beginPath(); ctx.arc(x, y, Math.max(2, W(n) * 0.7), 0, Math.PI * 2); ctx.fill(); }
    }

    // engraving: two contour lines and hatching on the shadow side, drawn with a pen
    etch(pts, W, col, tip) {
      const { ctx } = this; if (pts.length < 2) return;
      const L = [], R = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
        let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
        const w = W(i) / 2; L.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); R.push([pts[i][0] - nx * w, pts[i][1] - ny * w, nx, ny, w]);
      }
      ctx.fillStyle = STYLES.etching.paper; ctx.beginPath(); ctx.moveTo(...L[0]); L.forEach((p) => ctx.lineTo(...p)); [...R].reverse().forEach((p) => ctx.lineTo(p[0], p[1])); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(...L[0]); L.forEach((p) => ctx.lineTo(...p)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(R[0][0], R[0][1]); R.forEach((p) => ctx.lineTo(p[0], p[1])); ctx.stroke();
      ctx.lineWidth = 0.8;
      for (let i = 0; i < R.length; i++) {
        const [x, y, nx, ny, w] = R[i]; if (w < 2.2) continue;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + nx * w * 0.75 + ny * 2, y + ny * w * 0.75 - nx * 2); ctx.stroke();
      }
      if (tip) { const [x, y] = pts[pts.length - 1]; ctx.fillStyle = STYLES.etching.bud; ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill(); }
    }

    drawRings(cam, G) {
      const { ctx, c, D } = this;
      for (let d = 1; d <= D + 1; d++) {
        const rad = (d <= D ? 70 + (d - 1) * (390 / (D - 1)) : 470) - 26;
        const g = clamp(G * (D + 1) - (d - 1));
        if (g <= 0) continue;
        for (let k = 0; k < 3; k++) {
          ctx.strokeStyle = k === 0 ? c.ring : c.grain; ctx.lineWidth = (k === 0 ? 16 : 1.2) * cam.s;
          ctx.beginPath();
          const steps = 140, rr = rad + (k - 1) * 9;
          for (let i = 0; i <= steps * g; i++) {
            const a = -Math.PI / 2 + (i / steps) * Math.PI * 2;
            const wob = Math.sin(a * 5 + d) * 4 + Math.sin(a * 11 + d * 2) * 2;
            const [x, y] = this.toScreen([500 + Math.cos(a) * (rr + wob), 500 + Math.sin(a) * (rr + wob)], cam);
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
          ctx.stroke();
        }
      }
    }

    // light running up the lineage: from the root to the person in focus, or to a random twig when idle
    flow(cam, focus, G) {
      if (this.reduced) return;
      const now = this.time;
      if (G >= 1 && now - this.lastPulse > (focus ? 0.55 : 1.1)) {
        this.lastPulse = now;
        let target = focus;
        if (!target) { const leaves = this.nodes.filter((n) => !n.c.length); target = leaves[Math.floor(Math.random() * leaves.length)]; }
        const chain = []; for (let k = target; k.p; k = k.p) chain.unshift(k);
        if (chain.length) this.pulses.push({ chain, t: 0, born: now });
      }
      const { ctx, c } = this;
      this.pulses = this.pulses.filter((pl) => {
        const t = (now - pl.born) * 2.2; const i = Math.floor(t); if (i >= pl.chain.length) return false;
        const n = pl.chain[i], [x, y] = this.toScreen(this.sway(bez(...n.ctrl, t - i)), cam);
        ctx.save(); ctx.fillStyle = c.pulse; ctx.shadowColor = c.pulse; ctx.shadowBlur = this.style === 'etching' ? 0 : 14;
        ctx.beginPath(); ctx.arc(x, y, this.style === 'etching' ? 3 : 3.4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        return true;
      });
    }

    place2(cam, onPath) {
      for (const n of this.nodes) {
        const g = this.growth(n);
        const [x, y] = this.toScreen(this.sway([n.X, n.Y]), cam);
        const b = n.btn;
        b.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        b.classList.toggle('on', g >= 0.98);
        b.classList.toggle('lit', !!onPath && onPath.has(n));
        b.classList.toggle('dim', !!onPath && !onPath.has(n));
        b.classList.toggle('sel', this.sel === n);
      }
    }
  }
  window.GrowingTree = GrowingTree;
})();
