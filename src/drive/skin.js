// Where the outside of a vehicle is: asked by everything that is fitted onto it. All in the frame of its body, x left, y up, z ahead.
import * as THREE from 'three';
import { meet, sortOut } from './cells.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** The even curve a + b x² + c x⁴ (+ d x⁶) that comes nearest to the points, or null if there are too few. */
function even(points, terms = 3) {
  if (points.length < 6) return null; const n = terms + (terms > 2 && points.length > 20 ? 1 : 0), A = Array.from({ length: n }, () => Array(n + 1).fill(0)); for (const [x, y] of points) { const p = Array.from({ length: n }, (_, i) => x ** (2 * i)); for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i][j] += p[i] * p[j]; A[i][n] += p[i] * y; } } for (let i = 0; i < n; i++) A[i][i] += 1e-6;
  for (let i = 0; i < n; i++) { let k = i; for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[k][i])) k = j; [A[i], A[k]] = [A[k], A[i]]; if (Math.abs(A[i][i]) < 1e-12) return null; for (let j = 0; j < n; j++) if (j !== i) { const q = A[j][i] / A[i][i]; for (let m = i; m <= n; m++) A[j][m] -= q * A[i][m]; } } const c = A.map((r, i) => r[n] / r[i]); return (x) => c.reduce((s, v, i) => s + v * x ** (2 * i), 0);
}
export class Skin {
  constructor(view) { const { part, spec, body } = view; this.body = body; this.spec = spec; [this.w, this.l] = spec.half; this.list = [part.body, part.windscreen, part.door_L, part.door_R, part.hind_L, part.hind_R, part.gate_L, part.gate_R].filter(Boolean); this.ray = new THREE.Raycaster(); this.ray.far = 9; this.memo = new Map(); }
  /** Asking goes much faster once this is done. */
  ready() { return Promise.all(this.list.map((o) => sortOut(o))); }
  hit(o, d) {
    const key = [...o, ...d].map((v) => v.toFixed(3)).join(); if (this.memo.has(key)) return this.memo.get(key); const m = this.body.matrixWorld; this.ray.set(V(...o).applyMatrix4(m), V(...d).transformDirection(m)); const h = meet(this.list, this.ray).find((h) => h.face && !h.object.isSprite); let r = null;
    if (h) { const n = h.face.normal.clone().transformDirection(h.object.matrixWorld).transformDirection(m.clone().invert()), p = this.body.worldToLocal(h.point.clone()); if (n.dot(V(...d)) > 0) n.negate(); r = { x: p.x, y: p.y, z: p.z, n, glass: /glass|clear/.test([h.object.material].flat()[h.face.materialIndex ?? 0]?.name ?? '') }; } this.memo.set(key, r); return r;
  }
  top(x, z) { return this.hit([x, 2.6, z], [0, -1, 0]); }
  front(x, y) { const h = this.hit([x, y, this.l + 1], [0, 0, -1]); return h && h.z > 0 ? h : null; }
  back(x, y) { const h = this.hit([x, y, -this.l - 1], [0, 0, 1]); return h && h.z < 0 ? h : null; }
  /** How far out the side is there. */
  side(y, z, least = .5) { const h = this.hit([this.w + 1, y, z], [-1, 0, 0]); return h && h.x > least * this.w ? h.x : null; }
  /** The rear end of the deck at x. A hatchback has no deck: there it is the rear edge of the roof. */
  rear(x) { const y0 = this.deckY ??= this.top(0, -this.l + (this.spec.hatchback ? .58 : .35))?.y ?? .9; for (let z = -this.l - .06; z < -this.l + .7; z += .02) { const h = this.top(x, z); if (h && h.y > y0 - .15 && h.y < y0 + .3) return h; } return null; }
  /** How wide the rear end is in one line. */
  get tail() { return this._tail ??= (() => { const c = this.rear(0); for (let x = this.w - .07; x > .3; x -= .03) { const h = this.rear(x); if (h && Math.abs(h.y - c.y) < .12 && Math.abs(h.z - c.z) < .2) return { w: x, y: c.y, z: c.z }; } return { w: .5, y: c?.y ?? .9, z: c?.z ?? -this.l + .1 }; })(); }
  /** The edge of the rear end as one smooth line across the car, without the gaps round the lid and the lamps: { z, y } at x. */
  /** How wide a lip can be before the rear edge falls away at the corners. */
  get brim() { return this._brim ??= (() => { const { w } = this.tail, m = this.edge(0); for (let x = w; x > .34; x -= .01) { const e = this.edge(x), h = this.top(x, e.z + .06); if (Math.abs(e.y - m.y) < .055 && Math.abs(e.z - m.z) < .15 && h && h.y - e.y > -.035) return x; } return .34; })(); }
  /** Smooth height of the lid that far in front of the rear edge, for |x| up to the brim. */
  lidAt(d) { const w = this.brim, all = this._lid ??= new Map(); if (!all.has(d)) { const list = []; for (let i = 0; i <= 26; i++) { const x = i / 26 * w, e = this.edge(x); for (const s of [1, -1]) { const h = this.top(s * x, e.z + d); if (h && h.y - e.y > -.03 && h.y - e.y < .075) list.push([s * i / 26, h.y - e.y]); } } let use = list, p = null; for (let n = 0; n < 4; n++) { const q = even(use, 2); if (!q) break; p = q; const off = use.map((a) => Math.abs(p(a[0]) - a[1])).sort((a, b) => a - b), most = Math.max(.006, 2.2 * off[off.length >> 1]), next = list.filter((a) => Math.abs(p(a[0]) - a[1]) < most); if (next.length < 14) break; use = next; } all.set(d, p ?? (() => 0)); } const f = all.get(d); return (x) => Math.max(-.012, Math.min(.06, f(x / w))); }
  edge(x) { const f = this._edge ??= (() => { const { w, y, z } = this.tail, list = []; for (let i = -24; i <= 24; i++) { const h = this.rear(i / 24 * w); if (h) list.push([i / 24, h.z, h.y]); } for (const s of [1, -1]) { let was = null; const out = list.filter((q) => q[0] * s >= 0).sort((a, b) => Math.abs(a[0]) - Math.abs(b[0])), cut = out.find((q) => { const jump = was && Math.abs(q[2] - was[2]) > .07; was = q; return jump; }); if (cut && Math.abs(cut[0]) > .55) for (let i = list.length - 1; i >= 0; i--) if (list[i][0] * s >= Math.abs(cut[0])) list.splice(i, 1); } const line = (n, mid) => { let use = list; for (let turn = 0; turn < 4; turn++) { const p = even(use.map((q) => [q[0], q[n]])); if (!p) return () => mid; const off = use.map((q) => Math.abs(p(q[0]) - q[n])).sort((a, b) => a - b), most = Math.max(.012, 2.2 * off[off.length >> 1]); const next = list.filter((q) => Math.abs(p(q[0]) - q[n]) < most); if (next.length < 12 || turn === 3) return p; use = next; } }; return { w, z: line(1, z), y: line(2, y) }; })(), u = x / f.w; return { z: f.z(u), y: f.y(u) }; }
  /** A smooth piece of surface that just covers the body between those corners: f(x, z) gives its height. */
  patch(x0, x1, z0, z1) {
    const list = []; for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) { const u = i / 3 - 1, v = j / 3 - 1, h = this.top((x0 + x1) / 2 + u * (x1 - x0) / 2, (z0 + z1) / 2 + v * (z1 - z0) / 2); if (h) list.push([u, v, h.y]); } if (list.length < 12) return () => this.hood.y;
    const terms = (u, v) => [1, u, v, u * u, v * v, u * v], n = 6, solve = (use) => { const A = Array.from({ length: n }, () => Array(n + 1).fill(0)); for (const [u, v, y] of use) { const t = terms(u, v); for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i][j] += t[i] * t[j]; A[i][n] += t[i] * y; } } for (let i = 0; i < n; i++) A[i][i] += 1e-6; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (j !== i) { const q = A[j][i] / A[i][i]; for (let m = i; m <= n; m++) A[j][m] -= q * A[i][m]; } const c = A.map((r, i) => r[n] / r[i]); return (u, v) => terms(u, v).reduce((s, t, i) => s + t * c[i], 0); };
    const f = solve(list), up = Math.min(.016, Math.max(0, ...list.map(([u, v, y]) => y - f(u, v)))); return (x, z) => f((2 * x - x0 - x1) / (x1 - x0), (2 * z - z0 - z1) / (z1 - z0)) + up;
  }
  /** The side of the body along the sills, n places from z0 to z1, without the gaps and handles. */
  sill(y, z0, z1, n) { let was = this.side(y, (z0 + z1) / 2) ?? this.w - .08; const raw = Array.from({ length: n }, (_, i) => (was = this.side(y, z0 + (z1 - z0) * i / (n - 1), .75) ?? was)), near = (l, i, r) => l.slice(Math.max(0, i - r), i + r + 1), mid = raw.map((_, i) => { const l = near(raw, i, 5).sort((a, b) => a - b); return l[l.length >> 1]; }); return mid.map((_, i) => { const l = near(mid, i, 4); return l.reduce((a, b) => a + b) / l.length; }); }
  /** The front of the bumper near the ground, as far out as it comes there: one smooth line across the car. */
  chin(x) { const f = this._chin ??= (() => { const y = this.low('front'), w = this.w - .06, list = []; for (let i = -24; i <= 24; i++) { const z = Math.max(...[.02, .06, .10, .14].map((u) => this.front(i / 24 * w, y + u)?.z ?? -9)); if (z > this.l - .75) list.push([i / 24, z]); } const p = even(list, 3) ?? (() => this.l - .1); return { w, p }; })(); return f.p(x / f.w); }
  /** The flat part of the deck behind the cabin: from z0 to z1. */
  get deck() { return this._deck ??= (() => { const z0 = this.tail.z + .05; let z1 = z0, was = this.top(0, z0)?.y ?? 0; for (let z = z0 + .03; z < 0; z += .03) { const h = this.top(0, z), e = this.top(.36, z); if (!h || h.glass || !e || e.glass || Math.abs(h.y - was) > .05 || h.y < .5) break; was = h.y; z1 = z; } return { z0, z1, long: z1 - z0 }; })(); }
  /** The hood: its front end and where the windscreen begins. */
  get hood() { return this._hood ??= (() => { let cowl = .5; for (let z = this.l; z > -.2; z -= .03) if (this.top(0, z)?.glass) { cowl = z; break; } const y = this.top(0, cowl + .12)?.y ?? .9; let nose = this.l - .3; for (let z = this.l + .04; z > cowl; z -= .02) { const h = this.top(0, z); if (h && h.y > y - .36 && h.n.y > .6) { nose = z; break; } } return { cowl, nose, y }; })(); }
  /** The roof, or null on an open car. */
  get roof() { return this._roof ??= (() => { if (!this.spec.roof) return null; let high = 0, a = null, b = null; for (let z = this.hood.cowl; z > -this.l; z -= .03) { const h = this.top(0, z); if (h) high = Math.max(high, h.y); } for (let z = this.hood.cowl; z > -this.l; z -= .03) { const h = this.top(0, z), ok = h && !h.glass && h.y > high - .09; if (ok) { a ??= z; b = z; } else if (a !== null) break; } let w = .3; for (let x = this.w; x > .3; x -= .02) { const h = this.top(x, (a + b) / 2); if (h && h.y > high - .10) { w = x; break; } } return { z0: b, z1: a, y: high, w }; })(); }
  /** Behind the seats of an open car. */
  get cabin() { return this._cabin ??= (() => { for (let z = this.spec.hip.z; z > -this.l; z -= .02) { const h = this.top(0, z); if (h && h.y > .6) return { z, y: h.y }; } return { z: this.spec.hip.z - .5, y: .9 }; })(); }
  /** The lowest edge of the front and of the rear. */
  low(end) { const key = 'low' + end; return this[key] ??= (() => { for (let y = .18; y < .5; y += .02) { const a = this[end](0, y), b = this[end](.45, y); if (a && b && Math.abs(a.z) > this.l - .5 && Math.abs(b.z) > this.l - .6) return y; } return .3; })(); }
}
