// A family tree that grows (port of mockups/tree/engine.js, upright layout, gold style). Branches are tapered
// curves drawn on a canvas; every person is a real button laid over it, so the tree stays usable with a
// keyboard and a screen reader, and photographs can hang on people later.
//
//   const t = new GrowingTree(rootEl, { data, onGen(gen, total, names), onSelect(node) });
//   t.setProgress(0..1)   growth driven by the scroll scene
//   t.destroy()           on unmount
//
// rootEl holds a <canvas> and a <div class="people">.
import { LEAF_COLOURS, layoutTree, type LaidNode, type Leaf, type P, type Root } from "@/lib/tree/layout";
import { nameMatches } from "@/lib/tree/search";
import type { TreeNode } from "@/lib/tree/types";

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const bez = (a: P, b: P, c: P, d: P, t: number): P => {
  const u = 1 - t;
  return [
    u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
    u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
  ];
};
const N = 26; // samples per branch
const C = { under: "#22180d", bark: "#8a6a3a", light: "#c9a45a", dim: "#3a2c1a", lit: "#f0cd85", root: "#2c2115", bud: "#ffe3a3", pulse: "#ffe9b0" };

type View = { z: number; x: number; y: number };
type Cam = { s: number; f: P };

export interface GrowingTreeOptions {
  data: TreeNode;
  onGen?: (gen: number, total: number, names: string[]) => void;
  onSelect?: (n: LaidNode | null) => void;
}

export class GrowingTree {
  nodes: LaidNode[];
  private el: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private layer: HTMLElement;
  private D: number;
  private roots: Root[];
  private leaves: Leaf[];
  private buttons = new Map<number, HTMLButtonElement>();
  private onGen?: GrowingTreeOptions["onGen"];
  private onSelect?: GrowingTreeOptions["onSelect"];
  private p = 0;
  private time = 0;
  private hover: LaidNode | null = null;
  private sel: LaidNode | null = null;
  private pulses: { chain: LaidNode[]; born: number }[] = [];
  private lastPulse = 0;
  private gen = -1;
  private reduced: boolean;
  private view: View = { z: 1, x: 0, y: 0 };
  private tween: { from: View; to: View; t0: number; ms: number } | null = null;
  private visible = true;
  private raf = 0;
  private io?: IntersectionObserver;
  private offs: (() => void)[] = [];
  private cw = 0;
  private ch = 0;
  private dpr = 1;
  private s0 = 1;
  private byGen: string[][] = [];
  /** branches, thick first; sorted once */
  private order: LaidNode[];
  /** something changed since the last frame (progress, focus, camera, size) */
  private dirty = true;
  private lastDraw = -Infinity;
  private shown = new Map<number, { t: string; cls: number }>();
  private onResize = () => this.resize();

  constructor(el: HTMLElement, o: GrowingTreeOptions) {
    this.el = el;
    this.onGen = o.onGen;
    this.onSelect = o.onSelect;
    this.canvas = el.querySelector("canvas")!;
    this.ctx = this.canvas.getContext("2d")!;
    this.layer = el.querySelector(".people")!;
    this.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (this.reduced) this.p = 1;
    const l = layoutTree(o.data);
    this.nodes = l.nodes;
    this.D = l.D;
    this.roots = l.roots;
    this.leaves = l.leaves;
    for (const n of this.nodes) if (!n.node.house) (this.byGen[n.d] ||= []).push(n.node.name);
    this.order = this.nodes.filter((n) => n.p).sort((a, b) => a.d - b.d);
    this.people();
    this.controls();
    this.resize();
    addEventListener("resize", this.onResize);
    if (typeof IntersectionObserver !== "undefined") {
      this.io = new IntersectionObserver(([e]) => {
        this.visible = e.isIntersecting;
        this.dirty = true;
      });
      this.io.observe(el);
    }
    const tick = (ts: number) => {
      this.time = ts / 1000;
      if (this.visible && this.wantsFrame(ts)) {
        this.dirty = false;
        this.lastDraw = ts;
        this.draw();
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  get progress() {
    return this.p;
  }

  // Every frame while something moves; a grown, idle tree only sways and pulses, so 30 fps is enough;
  // under reduced motion nothing moves by itself, so only a change draws.
  private wantsFrame(ts: number) {
    if (this.dirty || this.tween) return true;
    if (this.reduced) return false;
    return this.p < 1 || ts - this.lastDraw >= 33;
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    removeEventListener("resize", this.onResize);
    this.io?.disconnect();
    for (const off of this.offs.splice(0)) off();
    this.layer.replaceChildren();
    this.buttons.clear();
  }

  private people() {
    // under a house root the founders sit one level down, but they are still the first generation
    const lift = this.nodes[0]?.node.house ? 1 : 0;
    for (const n of this.nodes) {
      if (n.node.house) continue;
      const b = document.createElement("button");
      b.type = "button";
      b.className = `person g${Math.min(n.d - lift, 9)}`;
      // a name that has not grown in yet is invisible: keep it out of the Tab order until it shows
      b.tabIndex = this.reduced ? 0 : -1;
      b.dataset.id = n.node.id;
      const face = document.createElement("span");
      face.className = "face";
      face.textContent = n.node.name[0] ?? "";
      // the initial is a picture of the name; the spoken name is the name itself (it must start with the visible text)
      face.setAttribute("aria-hidden", "true");
      const nm = document.createElement("span");
      nm.className = "nm";
      nm.textContent = n.node.name;
      b.append(face, nm);
      b.setAttribute("aria-label", n.node.years ? `${n.node.name}, ${n.node.years}` : n.node.name);
      b.addEventListener("mouseenter", () => this.setHover(n));
      b.addEventListener("mouseleave", () => this.setHover(null));
      b.addEventListener("focus", () => this.setHover(n));
      b.addEventListener("blur", () => this.setHover(null));
      b.addEventListener("click", () => {
        this.sel = this.sel === n ? null : n;
        this.dirty = true;
        this.onSelect?.(this.sel);
        this.lastPulse = 0;
      });
      this.layer.appendChild(b);
      this.buttons.set(n.id, b);
    }
    this.onSelect?.(null);
  }

  resize() {
    const r = this.el.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.cw = r.width;
    this.ch = r.height;
    this.dpr = dpr;
    this.canvas.width = r.width * dpr;
    this.canvas.height = r.height * dpr;
    this.canvas.style.width = `${r.width}px`;
    this.canvas.style.height = `${r.height}px`;
    this.s0 = Math.min(this.cw / 1400, this.ch / 1000) * 0.98;
    this.dirty = true;
  }

  private setHover(n: LaidNode | null) {
    this.hover = n;
    this.dirty = true;
  }

  setProgress(p: number) {
    const next = this.reduced ? 1 : p;
    if (next !== this.p) this.dirty = true;
    this.p = next;
  }

  // world → screen, with the camera that starts close on the seed and pulls back as the tree grows
  private cam(): Cam {
    const k = ease(clamp(this.p / 0.8));
    this.stepView();
    return { s: this.s0 * lerp(2.6, 1, k) * this.view.z, f: [700, lerp(860, 500, k)] };
  }

  // The visitor's own camera on top of the scroll camera: zoom, drag, and flights to a person.
  private stepView() {
    const t = this.tween;
    if (!t) return;
    const k = clamp((performance.now() - t.t0) / t.ms);
    const e = 1 - Math.pow(1 - k, 4);
    this.view = { z: lerp(t.from.z, t.to.z, e), x: lerp(t.from.x, t.to.x, e), y: lerp(t.from.y, t.to.y, e) };
    if (k >= 1) this.tween = null;
    this.el.classList.toggle("zoomed", this.view.z > 1.6);
  }

  private setView(to: View, ms = 900) {
    to.z = clamp(to.z, 1, 4.5);
    const lim = (v: number, span: number) => clamp(v, (-span * (to.z - 0.6)) / 2, (span * (to.z - 0.6)) / 2);
    to.x = to.z <= 1 ? 0 : lim(to.x, this.cw);
    to.y = to.z <= 1 ? 0 : lim(to.y, this.ch);
    this.tween = { from: { ...this.view }, to, t0: performance.now(), ms: this.reduced ? 1 : ms };
    this.el.classList.toggle("can-pan", to.z > 1.01);
  }

  // keep the point under (px, py) still while the zoom changes
  zoomAt(f: number, px = this.cw / 2, py = this.ch / 2, ms = 450) {
    const v = this.tween ? this.tween.to : this.view;
    const z = clamp(v.z * f, 1, 4.5);
    const ux = (px - this.cw / 2 - v.x) / v.z;
    const uy = (py - this.ch / 2 - v.y) / v.z;
    this.setView({ z, x: px - this.cw / 2 - ux * z, y: py - this.ch / 2 - uy * z }, ms);
  }

  reset() {
    this.setView({ z: 1, x: 0, y: 0 }, 700);
  }

  // fly the camera to a person, light the line to the root and open the card
  focus(n: LaidNode, z = 2) {
    const c = this.cam();
    const s = c.s / this.view.z;
    const dx = (n.X - c.f[0]) * s;
    const dy = (n.Y - c.f[1]) * s;
    this.sel = n;
    this.dirty = true;
    this.onSelect?.(n);
    this.lastPulse = 0;
    this.setView({ z, x: -dx * z, y: -dy * z + this.ch * 0.08 }, 1100);
    this.buttons.get(n.id)?.focus({ preventScroll: true });
  }

  /** People whose name (or a word of it) starts with the query, typed in Cyrillic or Latin. */
  find(q: string): LaidNode[] {
    return this.nodes.filter((n) => !n.node.house && nameMatches(n.node.name, q));
  }

  private controls() {
    const el = this.el;
    const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void) => {
      el.addEventListener(type, fn);
      this.offs.push(() => el.removeEventListener(type, fn));
    };
    const touches = new Map<number, P>();
    let drag: { x: number; y: number; vx: number; vy: number } | null = null;
    let pinch: { dist: number } | null = null;
    let lastTap = 0;
    const local = (e: PointerEvent): P => {
      const r = el.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    on("pointerdown", (e) => {
      if ((e.target as HTMLElement).closest?.(".person, .tree-zoom")) return;
      touches.set(e.pointerId, [e.clientX, e.clientY]);
      if (touches.size === 2) {
        const [a, b] = [...touches.values()];
        pinch = { dist: Math.hypot(a[0] - b[0], a[1] - b[1]) };
        drag = null;
        return;
      }
      const now = performance.now();
      const [px, py] = local(e);
      if (now - lastTap < 320) {
        if (this.view.z > 1.5) this.reset();
        else this.zoomAt(2.2, px, py);
        lastTap = 0;
        return;
      }
      lastTap = now;
      if (this.view.z <= 1.01) return;
      drag = { x: e.clientX, y: e.clientY, vx: this.view.x, vy: this.view.y };
      el.setPointerCapture?.(e.pointerId);
      this.tween = null;
    });
    on("pointermove", (e) => {
      if (touches.has(e.pointerId)) touches.set(e.pointerId, [e.clientX, e.clientY]);
      if (pinch && touches.size === 2) {
        const [a, b] = [...touches.values()];
        const dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const r = el.getBoundingClientRect();
        if (pinch.dist > 0) this.zoomAt(dist / pinch.dist, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top, 1);
        pinch.dist = dist;
        return;
      }
      if (drag) {
        this.view = { ...this.view, x: drag.vx + e.clientX - drag.x, y: drag.vy + e.clientY - drag.y };
        this.dirty = true;
      }
    });
    const end = (e: PointerEvent) => {
      touches.delete(e.pointerId);
      if (touches.size < 2) pinch = null;
      if (drag) {
        drag = null;
        this.setView({ ...this.view }, 1);
      }
    };
    on("pointerup", end);
    on("pointercancel", end);
  }

  private toScreen([x, y]: P, cam: Cam): P {
    return [this.cw / 2 + (x - cam.f[0]) * cam.s + this.view.x, this.ch / 2 + (y - cam.f[1]) * cam.s + this.view.y];
  }

  private sway([x, y]: P): P {
    if (this.reduced) return [x, y];
    const h = clamp((900 - y) / 800);
    return [x + Math.sin(this.time * 0.8 + y * 0.011) * 7 * h * h, y + Math.cos(this.time * 0.6 + x * 0.01) * 1.5 * h];
  }

  private growth(n: LaidNode) {
    const G = clamp(this.p / 0.82);
    return n.p ? clamp((G - n.s0!) / (n.s1! - n.s0!)) : 1;
  }

  private path(n: LaidNode) {
    const s = new Set<LaidNode>();
    for (let k: LaidNode | null = n; k; k = k.p) s.add(k);
    return s;
  }

  private draw() {
    const { ctx, dpr } = this;
    const cam = this.cam();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.cw, this.ch);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const focus = this.hover || this.sel;
    const onPath = focus ? this.path(focus) : null;
    const G = clamp(this.p / 0.82);

    const rg = clamp(G / 0.08);
    for (const r of this.roots) this.branch(r.ctrl, r.ws, r.we, rg, cam, C.root, false, false);

    // branches, thick first
    for (const n of this.order) {
      const g = this.growth(n);
      if (g <= 0) continue;
      const lit = !!onPath && onPath.has(n);
      this.branch(n.ctrl!, n.ws!, n.we!, g, cam, lit ? C.lit : onPath ? C.dim : C.bark, !onPath || lit, g < 1);
    }

    const lg = clamp((G - 0.86) / 0.14);
    if (lg > 0) {
      // one path per leaf colour: three fills for the whole crown
      ctx.globalAlpha = lg * (onPath ? 0.35 : 0.85);
      const k = Math.min(cam.s, this.s0 * 1.5);
      for (const col of LEAF_COLOURS) {
        ctx.fillStyle = col;
        ctx.beginPath();
        for (const l of this.leaves) {
          if (l.col !== col) continue;
          const [x, y] = this.toScreen(this.sway([l.n.X + l.dx, l.n.Y + l.dy]), cam);
          const rot = l.rot + (this.reduced ? 0 : Math.sin(this.time * 1.3 + l.ph) * 0.25);
          const ls = l.s * k;
          ctx.moveTo(x + ls * Math.cos(rot), y + ls * Math.sin(rot));
          ctx.ellipse(x, y, ls, ls * 0.42, rot, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    this.flow(cam, focus, G);
    this.place(cam, onPath);

    const gen = Math.min(this.D, Math.floor(G * this.D + 0.15));
    if (gen !== this.gen) {
      this.gen = gen;
      this.onGen?.(gen, this.D, this.byGen[gen] ?? []);
    }
  }

  // dark underlay, bark, and a thin lit edge give the branch volume without gradients
  private branch(ctrl: [P, P, P, P], ws: number, we: number, g: number, cam: Cam, col: string, bright: boolean, tip: boolean) {
    const { ctx } = this;
    const pts: P[] = [];
    const n = Math.max(1, Math.ceil(N * g));
    for (let i = 0; i <= n; i++) pts.push(this.toScreen(this.sway(bez(...ctrl, Math.min(g, i / N))), cam));
    const W = (i: number) => lerp(ws, we, i / N) * cam.s * 1.05;
    // the tapered branch as one filled outline per pass, not one stroke per segment
    const ribbon = (extra: number) => {
      const left: P[] = [];
      const right: P[] = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[Math.max(0, i - 1)];
        const b = pts[Math.min(pts.length - 1, i + 1)];
        let nx = -(b[1] - a[1]);
        let ny = b[0] - a[0];
        const len = Math.hypot(nx, ny) || 1;
        nx /= len;
        ny /= len;
        const h = (W(i) + extra) / 2;
        left.push([pts[i][0] + nx * h, pts[i][1] + ny * h]);
        right.push([pts[i][0] - nx * h, pts[i][1] - ny * h]);
      }
      ctx.beginPath();
      ctx.moveTo(left[0][0], left[0][1]);
      for (const q of left) ctx.lineTo(q[0], q[1]);
      for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
      ctx.closePath();
      ctx.fill();
    };
    ctx.fillStyle = C.under;
    ribbon(2.2);
    ctx.fillStyle = col;
    ribbon(0);
    // thin lit edge
    const mid = W(Math.floor(pts.length / 2));
    ctx.strokeStyle = bright ? C.light : col;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = Math.max(0.6, mid * 0.22);
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x - W(i) * 0.22, y) : ctx.moveTo(x - W(i) * 0.22, y)));
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (tip && pts.length) {
      const [x, y] = pts[pts.length - 1];
      ctx.fillStyle = C.bud;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(2, W(n) * 0.7), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // light running up the lineage: from the root to the person in focus, or to a random twig when idle
  private flow(cam: Cam, focus: LaidNode | null, G: number) {
    if (this.reduced) return;
    const now = this.time;
    if (G >= 1 && now - this.lastPulse > (focus ? 0.55 : 1.1)) {
      this.lastPulse = now;
      let target = focus;
      if (!target) {
        const tips = this.nodes.filter((n) => !n.c.length);
        target = tips[Math.floor(Math.random() * tips.length)];
      }
      const chain: LaidNode[] = [];
      for (let k: LaidNode = target; k.p; k = k.p) chain.unshift(k);
      if (chain.length) this.pulses.push({ chain, born: now });
    }
    const { ctx } = this;
    this.pulses = this.pulses.filter((pl) => {
      const t = (now - pl.born) * 2.2;
      const i = Math.floor(t);
      if (i >= pl.chain.length) return false;
      const [x, y] = this.toScreen(this.sway(bez(...pl.chain[i].ctrl!, t - i)), cam);
      ctx.save();
      ctx.fillStyle = C.pulse;
      ctx.shadowColor = C.pulse;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(x, y, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return true;
    });
  }

  private place(cam: Cam, onPath: Set<LaidNode> | null) {
    for (const n of this.nodes) {
      const b = this.buttons.get(n.id);
      if (!b) continue;
      const [x, y] = this.toScreen(this.sway([n.X, n.Y]), cam);
      const t = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      const on = this.growth(n) >= 0.98;
      const lit = !!onPath && onPath.has(n);
      const cls = (on ? 1 : 0) | (lit ? 2 : 0) | (onPath && !lit ? 4 : 0) | (this.sel === n ? 8 : 0);
      // touch the DOM only where something changed
      const was = this.shown.get(n.id);
      if (was?.t !== t) b.style.transform = t;
      if (was?.cls !== cls) {
        b.classList.toggle("on", on);
        if (!was || (was.cls & 1) !== (cls & 1)) b.tabIndex = on ? 0 : -1;
        b.classList.toggle("lit", lit);
        b.classList.toggle("dim", !!(cls & 4));
        b.classList.toggle("sel", !!(cls & 8));
      }
      this.shown.set(n.id, { t, cls });
    }
  }
}
