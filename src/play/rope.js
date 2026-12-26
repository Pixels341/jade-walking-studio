// A garden hose as a chain of points, and the way water flies. Nothing here draws anything.
import { clamp } from '../math.js';

export const GRAVITY = 9.81;
/** p, q: where the points are and were, as [x, y, z, x, y, z, ...]. The first one is at the reel, the last one at the gun. */
export class Rope {
  constructor(count = 88, r = .0125) { this.n = count; this.r = r; this.p = new Float32Array(count * 3); this.q = new Float32Array(count * 3); this.long = 1; this.rest = 0; }
  /** Straight from a to b with a belly that hangs down. */
  lay(a, b, long) { const { n, p } = this, d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), sag = Math.sqrt(Math.max(0, long * long - d * d)) * .5; for (let i = 0; i < n; i++) { const t = i / (n - 1), o = i * 3; p[o] = a.x + (b.x - a.x) * t; p[o + 1] = a.y + (b.y - a.y) * t - sag * Math.sin(Math.PI * t); p[o + 2] = a.z + (b.z - a.z) * t; } this.q.set(p); this.long = long; this.left = 0; this.rest = 0; }
  /** a, b: both ends (b null: it lies loose). floor(x, z): height of the ground. push(p): moves a point out of what stands there. */
  step(dt, a, b, floor, push) {
    this.left = Math.min(.05, (this.left ?? 0) + dt); const H = 1 / 90; while (this.left >= H) { this.left -= H; this.once(H, a, b, floor, push); this.even(!b); }
  }
  /** The points at equal distances again: a hose that comes off the reel slides along where it lies. loose: what is too long is taken off at the end nobody holds. */
  even(loose) {
    const { n, p, q } = this, s = this.s ??= new Float32Array(n), P = this.P ??= new Float32Array(n * 3), Q = this.Q ??= new Float32Array(n * 3); let least = 9, most = 0; for (let i = 1; i < n; i++) { const o = i * 3, d = Math.hypot(p[o] - p[o - 3], p[o + 1] - p[o - 2], p[o + 2] - p[o - 1]); s[i] = s[i - 1] + d; least = Math.min(least, d); most = Math.max(most, d); }
    const all = s[n - 1], cut = loose && all > this.long, end = cut ? this.long : all, from = loose ? 0 : Math.min(this.wind ?? 0, all * .1); this.wind = 0; if (!cut && !from && most < least * 1.06 + 1e-4) return; P.set(p); Q.set(q); let j = 0; for (let i = 1; i < n - (cut ? 0 : 1); i++) { const t = from + (end - from) * i / (n - 1); while (j < n - 2 && s[j + 1] < t) j++; const k = clamp((t - s[j]) / ((s[j + 1] - s[j]) || 1), 0, 1); for (let c = 0; c < 3; c++) { const a = j * 3 + c, o = i * 3 + c, x = P[a] + (P[a + 3] - P[a]) * k; p[o] = x; q[o] = x - (P[a] - Q[a]) * (1 - k) - (P[a + 3] - Q[a + 3]) * k; } }
  }
  once(h, a, b, floor, push) {
    const { n, p, q, r } = this, seg = this.long / (n - 1), at = this.v ??= { x: 0, y: 0, z: 0 }; let most = 0;
    for (let i = 0; i < n; i++) {
      const o = i * 3, low = this.low ??= new Float32Array(n), on = p[o + 1] < low[i] + r + .004, keep = on ? .55 : .985, x = p[o], y = p[o + 1], z = p[o + 2]; p[o] += (x - q[o]) * keep; p[o + 1] += (y - q[o + 1]) * (on ? .3 : .985) - GRAVITY * h * h; p[o + 2] += (z - q[o + 2]) * keep; q[o] = x; q[o + 1] = y; q[o + 2] = z;
    }
    for (let k = 0; k < 16; k++) {
      if (k % 2) for (let i = 0; i < n - 1; i++) this.pull(i, i + 1, seg, 1); else for (let i = n - 2; i >= 0; i--) this.pull(i, i + 1, seg, 1);
      if (k < 6) { for (let i = 0; i < n - 2; i++) this.pull(i, i + 2, seg * 1.94, .30, true); if (seg < .12) for (let i = 0; i < n - 5; i++) this.pull(i, i + 5, seg * 4.2, .25, true); }
      this.pin(0, a); if (b) this.pin(n - 1, b);
    }
    for (let i = 1; i < n - (b ? 1 : 0); i++) { const o = i * 3; at.x = p[o]; at.y = p[o + 1]; at.z = p[o + 2]; if (push?.(at)) { p[o] = at.x; p[o + 2] = at.z; } const f = this.low[i] = floor(p[o], p[o + 2]); if (p[o + 1] < f + r) p[o + 1] = f + r; most = Math.max(most, Math.abs(p[o] - q[o]) + Math.abs(p[o + 1] - q[o + 1]) + Math.abs(p[o + 2] - q[o + 2])); }
    this.rest = most < .0006 ? this.rest + h : 0; let all = 0; for (let i = 0; i < n - 1; i++) { const o = i * 3; all += Math.hypot(p[o + 3] - p[o], p[o + 4] - p[o + 1], p[o + 5] - p[o + 2]); } this.tight = all / this.long;
  }
  pin(i, a) { const o = i * 3; this.p[o] = this.q[o] = a.x; this.p[o + 1] = this.q[o + 1] = a.y; this.p[o + 2] = this.q[o + 2] = a.z; }
  /** Two points at their distance, or (only) at least that far apart. */
  pull(i, j, d, k, only) { const { p } = this, a = i * 3, b = j * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], l = Math.hypot(x, y, z); if (l < 1e-6 || (only && l >= d)) return; const s = (l - d) / l * .5 * k; p[a] += x * s; p[a + 1] += y * s; p[a + 2] += z * s; p[b] -= x * s; p[b + 1] -= y * s; p[b + 2] -= z * s; }
  /** How long it has to be: it comes off the reel when it gets tight, and is wound up again slowly when there is much to spare. */
  feed(dt, apart, slow = 1.6) { const want = Math.max(1.5, apart * 1.05 + .45), was = this.long; if (want > this.long) this.long = want; else if (this.pulled > 1.012) this.long += Math.min(.12, this.long * (this.pulled - 1)); else if (this.long > want * 1.16 + .7) { this.long -= dt * slow; this.wind = (this.wind ?? 0) + dt * slow; } this.pulled = (this.pulled ?? 1) + ((this.tight ?? 1) - (this.pulled ?? 1)) * Math.min(1, dt * 3); return this.long - was; }
}

/** Which way water has to leave so that it arrives. from, to: { x, y, z }; speed in m/s. */
export function throwAt(from, to, speed) { const x = to.x - from.x, y = to.y - from.y, z = to.z - from.z, d = Math.hypot(x, z); let l = Math.hypot(d, y), h = y; for (let i = 0; i < 4; i++) { h = y + .5 * GRAVITY * (l / speed) ** 2; l = Math.hypot(d, h) || 1; } return { x: x / l, y: h / l, z: z / l }; }
/** Where the water is after s metres of its way. */
export function along(from, dir, speed, s, out = {}) { const t = s / speed; out.x = from.x + dir.x * s; out.y = from.y + dir.y * s - .5 * GRAVITY * t * t; out.z = from.z + dir.z * s; return out; }
/** A direction not further than most (radians) away from another one. */
export function within(dir, axis, most) { const c = clamp(dir.x * axis.x + dir.y * axis.y + dir.z * axis.z, -1, 1), a = Math.acos(c); if (a <= most) return dir; const s = Math.sin(a) || 1, k = Math.sin(a - most) / s, m = Math.sin(most) / s; const o = { x: axis.x * k + dir.x * m, y: axis.y * k + dir.y * m, z: axis.z * k + dir.z * m }, l = Math.hypot(o.x, o.y, o.z) || 1; o.x /= l; o.y /= l; o.z /= l; return o; }
