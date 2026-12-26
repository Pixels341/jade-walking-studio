// What is left of the mud on a vehicle, place by place, and how wet it is there: a small box of cells around it, read by the paint.
// All positions are those of the vehicle (x = its left, y = up, z = forward), in metres.
import { clamp } from '../math.js';

export const CELL = .08;
const soft = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/** How much mud there is at a place, by the same rule as the picture (see mire.js). */
export function soilAt(x, y, z, mud, { base, radius, long, saddle }) {
  const low = 1 - soft(.10, .80, y); if (saddle) return mud * (.72 * (1 - soft(.30, 1.12, y)) + .34 * soft(base - .55, base + .30, Math.abs(z)) * (1 - soft(.55, 1.02, y)));
  let fan = 0; for (const k of [base, -base]) { const d = k - z, h = y - radius; fan = Math.max(fan, soft(-.62, -.15, d) * (1 - soft(.15, 1.55, d)) * (1 - soft(-.05, .62, h + .22 * Math.max(d, 0)))); } fan *= soft(.35, .60, Math.abs(x));
  return mud * (.50 * low * low + .92 * fan + .80 * soft(long - .50, long - .06, -z) * (1 - soft(.30, 1.10, y)) + .52 * soft(long - .50, long - .05, z) * (1 - soft(.18, .72, y)));
}

export class Wash {
  /** size: { half: [half the width, half the length], high }, spec: { base, radius, long, saddle }, wheels: [[x, z]] */
  constructor({ half, high }, spec, wheels = []) {
    this.spec = spec; this.lo = [-half[0] - .12, -.02, -half[1] - .12]; this.dim = [Math.ceil((half[0] * 2 + .24) / CELL), Math.ceil((high + .10) / CELL), Math.ceil((half[1] * 2 + .24) / CELL)]; const n = this.n = this.dim[0] * this.dim[1] * this.dim[2];
    this.left = new Float32Array(n).fill(1); this.wet = new Float32Array(n); this.full = new Uint8Array(n); this.skin = new Uint8Array(n); this.way = new Float32Array(n * 3); this.need = new Float32Array(n); this.data = new Uint8Array(n * 2); for (let i = 0; i < n; i++) this.data[i * 2] = 255;
    this.wheels = wheels; this.share = 1; this.most = 0; this.changed = true; this.touched = false; this.fresh = -1;
  }
  cell(x, y, z) { const { lo, dim } = this, i = Math.floor((x - lo[0]) / CELL), j = Math.floor((y - lo[1]) / CELL), k = Math.floor((z - lo[2]) / CELL); return i < 0 || j < 0 || k < 0 || i >= dim[0] || j >= dim[1] || k >= dim[2] ? -1 : i + dim[0] * (j + dim[1] * k); }
  /** A triangle of the outside. a, b, c: its corners as [x, y, z]. */
  triangle(a, b, c) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], long = Math.max(Math.hypot(...u), Math.hypot(...v), Math.hypot(v[0] - u[0], v[1] - u[1], v[2] - u[2])), m = Math.min(90, Math.max(1, Math.ceil(long / (CELL * .7))));
    for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const s = i / m, t = j / m, q = this.cell(a[0] + u[0] * s + v[0] * t, a[1] + u[1] * s + v[1] * t, a[2] + u[2] * s + v[2] * t); if (q < 0) continue; this.full[q] = 1; for (let k = 0; k < 3; k++) this.way[q * 3 + k] += n[k] / ((m + 1) * (m + 2)); }
  }
  /** After the last triangle: which cells water can get at from outside. */
  close() {
    const { dim: [X, Y, Z], full, skin } = this, id = (i, j, k) => i + X * (j + Y * k), deep = this.spec.saddle ? 99 : Math.ceil(.40 / CELL), line = (n, at) => { for (let a = 0; a < Math.min(n, deep); a++) if (full[at(a)]) { skin[at(a)] = 1; break; } for (let a = n - 1; a >= Math.max(0, n - deep); a--) if (full[at(a)]) { skin[at(a)] = 1; break; } };
    for (let j = 0; j < Y; j++) { for (let k = 0; k < Z; k++) line(X, (a) => id(a, j, k)); for (let i = 0; i < X; i++) line(Z, (a) => id(i, j, a)); } for (let k = 0; k < Z; k++) for (let i = 0; i < X; i++) for (let j = Y - 1; j >= Math.min(Y, 6); j--) if (full[id(i, j, k)]) { skin[id(i, j, k)] = 1; break; }
    this.list = []; const c = [0, 0, 0]; for (let q = 0; q < this.n; q++) if (skin[q]) { this.mid(q, c); if (c[1] > .20) this.list.push(q); }
  }
  /** The middle of a cell. */
  mid(q, out) { const [X, Y] = this.dim; out[0] = this.lo[0] + (q % X + .5) * CELL; out[1] = this.lo[1] + (Math.floor(q / X) % Y + .5) * CELL; out[2] = this.lo[2] + (Math.floor(q / (X * Y)) + .5) * CELL; return out; }
  /** Which places have something to wash off, for the counter. */
  judge(mud, wheel) {
    const c = [0, 0, 0], { radius } = this.spec; let all = 0; for (const q of this.list) { this.mid(q, c); let a = soilAt(...c, mud, this.spec); for (const [x, z] of this.wheels) if (Math.abs(c[0] - x) < .17 && Math.hypot(c[1] - radius, c[2] - z) < radius + .04) a = Math.max(a, wheel * .85); const w = this.need[q] = soft(.06, .52, a); all += w; } this.most = all; this.fresh = mud + wheel; this.count();
  }
  count() { let left = 0; for (const q of this.list ?? []) left += this.need[q] * this.left[q]; this.share = this.most > 1 ? left / this.most : 0; }
  /** Along a line: where the water meets the vehicle. from, dir as [x, y, z]; returns { t, cell } or null. */
  meet(from, dir, far) {
    const { lo, dim } = this; let a = 0, b = far; for (let k = 0; k < 3; k++) { const l = lo[k], h = lo[k] + dim[k] * CELL; if (Math.abs(dir[k]) < 1e-9) { if (from[k] < l || from[k] > h) return null; continue; } let p = (l - from[k]) / dir[k], q = (h - from[k]) / dir[k]; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); b = Math.min(b, q); } if (a > b) return null;
    for (let t = a + 1e-4; t <= b; t += CELL * .3) { const q = this.cell(from[0] + dir[0] * t, from[1] + dir[1] * t, from[2] + dir[2] * t); if (q >= 0 && this.full[q]) return { t, cell: q }; } return null;
  }
  /** Which way the surface looks there; toward: roughly where the water comes from. */
  normal(q, toward) { const w = this.way, n = [w[q * 3], w[q * 3 + 1], w[q * 3 + 2]], l = Math.hypot(...n); if (l < 1e-9) return toward.map((x) => -x); const s = (n[0] * toward[0] + n[1] * toward[1] + n[2] * toward[2] > 0 ? -1 : 1) / l; return n.map((x) => x * s); }
  /** Water on a place for dt seconds. wide: how far it spreads, power: how hard it hits. Returns how much mud came off, 0..1. */
  spray(p, dt, wide = .26, power = 1) {
    const { lo, dim: [X, Y, Z], left, wet, need } = this, reach = wide * 1.7, down = 1.05, at = (v, k) => (v - lo[k]) / CELL, i0 = Math.max(0, Math.floor(at(p[0] - reach, 0))), i1 = Math.min(X - 1, Math.floor(at(p[0] + reach, 0))), j0 = Math.max(0, Math.floor(at(p[1] - down, 1))), j1 = Math.min(Y - 1, Math.floor(at(p[1] + reach, 1))), k0 = Math.max(0, Math.floor(at(p[2] - reach, 2))), k1 = Math.min(Z - 1, Math.floor(at(p[2] + reach, 2))); let off = 0, was = 0;
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = lo[0] + (i + .5) * CELL - p[0], y = lo[1] + (j + .5) * CELL - p[1], z = lo[2] + (k + .5) * CELL - p[2], side = x * x + z * z, near = Math.exp(-(side + y * y) / (wide * wide)), run = y < 0 ? .40 * Math.exp(-side / (wide * wide * .62)) * Math.exp(y / .55) : 0, much = Math.max(near, run); if (much < .02) continue;
      const q = i + X * (j + Y * k), l = left[q], n = l * Math.exp(-dt * 7.5 * power * much); left[q] = n < .02 ? 0 : n; if (need[q]) { off += need[q] * (l - left[q]); was += need[q] * near; } wet[q] += (1 - wet[q]) * Math.min(1, dt * 9 * Math.min(1, much * 2.4));
    }
    this.touched = this.changed = true; return was > 0 ? clamp(off / was / Math.max(dt, .001) / 4, 0, 1) : 0;
  }
  /** New mud. k: which part of it is new, 0..1. */
  soil(k) { if (!this.touched || !(k > 0)) return; const { left } = this; let least = 1; for (let q = 0; q < this.n; q++) { const v = left[q] += (1 - left[q]) * k; if (v < least) least = v; } if (least > .985) { left.fill(1); this.touched = false; } this.changed = true; }
  /** The wheels turn: what is washed off one side of them is spread all around. */
  roll(k) {
    if (!this.touched) return; const { radius } = this.spec, c = [0, 0, 0]; for (const [x, z] of this.wheels) { const mine = (this.rims ??= new Map()).get(x + ':' + z) ?? (() => { const l = []; for (let q = 0; q < this.n; q++) { this.mid(q, c); if (Math.abs(c[0] - x) < .19 && Math.hypot(c[1] - radius, c[2] - z) < radius + .06) l.push(q); } this.rims.set(x + ':' + z, l); return l; })(); let s = 0; for (const q of mine) s += this.left[q]; s /= mine.length || 1; for (const q of mine) this.left[q] += (s - this.left[q]) * k; } this.changed = true;
  }
  /** It dries. True while something is still wet. */
  dry(dt) { const { wet } = this, k = Math.exp(-dt / 24); let any = false; for (let q = 0; q < this.n; q++) if (wet[q] > 0) { wet[q] = wet[q] < .015 ? 0 : wet[q] * k; any = true; } if (any) this.changed = true; return this.damp = any; }
  /** All the mud is gone, or evenly back: nothing to remember. */
  clear() { if (!this.touched && this.share === 1) return; this.left.fill(1); this.touched = false; this.share = 1; this.changed = true; }
  /** For the picture. True when it has changed. */
  bake() { if (!this.changed) return false; this.changed = false; const { data, left, wet } = this; for (let q = 0; q < this.n; q++) { data[q * 2] = left[q] * 255 + .5; data[q * 2 + 1] = wet[q] * 255 + .5; } return true; }
}
