// How a tennis ball flies, jumps up from the ground and meets the net. Both computers work it out alike, in fixed steps, so a shot only has to be told once.
// p, v: place and speed in the court's own directions (court.js). n: spin, 1 much topspin, -1 much slice.
import { COURT, FENCE, netAt } from './court.js';

const { hypot, abs, max, min, sqrt, sin, cos, PI } = Math;
export const R = .0335, STEP = 1 / 240, G = 9.81, DRAG = .0205, LIFT = .20;
export class Ball {
  constructor() { this.p = { x: 0, y: 1, z: 0 }; this.v = { x: 0, y: 0, z: 0 }; this.n = 0; this.rest = 0; this.still = false; }
  set(p, v, n = 0) { Object.assign(this.p, { x: p.x, y: p.y, z: p.z }); Object.assign(this.v, { x: v.x, y: v.y, z: v.z }); this.n = n; this.rest = 0; this.still = false; return this; }
  copy(o) { return this.set(o.p, o.v, o.n); }
  get speed() { return hypot(this.v.x, this.v.y, this.v.z); }
  /** One step. Says what happened: 'bounce', 'net' (it falls back), 'tape' (it trickles over), 'fence' or null. */
  step() {
    const { p, v } = this, h = STEP; if (this.still) return null; const s = this.speed, was = p.z;
    if (s > 1e-6) { const d = DRAG * s, l = LIFT * s * this.n, k = v.y / (s * s); /* upright on the flight: the part of straight up that does not point along it */ v.x += (-d * v.x + l * v.x * k) * h; v.z += (-d * v.z + l * v.z * k) * h; v.y += (-d * v.y - l * (1 - v.y * k)) * h; } v.y -= G * h;
    p.x += v.x * h; p.y += v.y * h; p.z += v.z * h; let out = null;
    if (was * p.z < 0 || (p.z === 0 && was !== 0)) { const t = was / (was - p.z), x = p.x - v.x * h * (1 - t), y = p.y - v.y * h * (1 - t), high = netAt(x); if (high && y - R < high) { if (y + R * .4 > high) { v.x *= .7; v.z *= .42; v.y = max(v.y, 0) * .5 + 1.25; out = 'tape'; } else { p.z = was > 0 ? R : -R; v.z *= -.10; v.x *= .3; v.y *= .35; out = 'net'; } } }
    if (p.y <= R && v.y < 0) { p.y = R; const up = abs(v.y), n = this.n; if (up < .42) { v.y = 0; const roll = hypot(v.x, v.z), f = max(0, 1 - 1.6 * h / max(roll, 1e-6)); v.x *= f; v.z *= f; if (roll < .03) this.still = true; } else { v.y = up * (.745 + .05 * n); const keep = .70 + .10 * n; v.x *= keep; v.z *= keep; this.n = n * .3 + .22; out ??= 'bounce'; } }
    // the fence takes nearly all of its speed
    if (p.y < FENCE) { const [a, b] = COURT.half; if (abs(p.x) > a - R && abs(p.x) < a + .4 && p.x * v.x > 0) { p.x = (a - R) * Math.sign(p.x); v.x *= -.22; v.z *= .6; this.n = 0; out ??= 'fence'; } if (abs(p.z) > b - R && abs(p.z) < b + .4 && p.z * v.z > 0) { p.z = (b - R) * Math.sign(p.z); v.z *= -.22; v.x *= .6; this.n = 0; out ??= 'fence'; } }
    return out;
  }
}
const probe = new Ball();
/** Where it comes down first, and how far above the net's edge it passes it. */
export function lands(p, v, n) { probe.set(p, v, n); let over = Infinity; for (let i = 0; i < 1500; i++) { const z = probe.p.z, y = probe.p.y, x = probe.p.x; probe.step(); const q = probe.p; if (z * q.z < 0 || (q.z === 0 && z !== 0) || (abs(q.z) <= R + 1e-9 && z * q.z > 0 && abs(z) > R)) { const t = z / (z - q.z || 1); over = min(over, y + (q.y - y) * min(1, max(0, t)) - netAt(x)); } if (q.y <= R + 1e-9 && i > 0) return { x: q.x, z: q.z, t: (i + 1) * STEP, over, power: 0 }; } return { x: probe.p.x, z: probe.p.z, t: 6, over, power: 0 }; }
/** Its flight without the net, from a height, for looking for the right angle: how far it gets, metres. */
function reach(y0, s, a, n, z0) { let y = y0, d = 0, c = s * cos(a), w = s * sin(a), over = null; for (let i = 0; i < 1500; i++) { const q = sqrt(c * c + w * w), g = DRAG * q, l = LIFT * q * n, k = w / (q * q || 1); const ax = -g * c + l * c * k, ay = -g * w - l * (1 - w * k) - G, was = d, high = y; c += ax * STEP; w += ay * STEP; d += c * STEP; y += w * STEP; if (over === null && d >= z0) over = high + (y - high) * (z0 - was) / (d - was || 1); if (y <= R && w < 0) return { d, over, t: (i + 1) * STEP }; } return { d, over, t: 6 }; }
/**
 * The speed a ball needs at p to come down at `to` with the spin n. pace: how fast, metres a second; it gets slower and higher until it clears the net by `clear`.
 * high: at this angle instead (a lob), as fast as it has to be.
 */
export function aim(p, to, { pace = 22, n = .3, clear = .25, high = null } = {}) {
  const dx = to.x - p.x, dz = to.z - p.z, D = hypot(dx, dz), cross = p.z * to.z < 0 ? D * p.z / (p.z - to.z) : Infinity, need = cross < Infinity ? netAt(p.x + dx * cross / D) + clear : 0, out = (s, a) => ({ x: dx / D * s * cos(a), y: s * sin(a), z: dz / D * s * cos(a) });
  if (high !== null) { let lo = 3, hi = 45; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (reach(p.y, m, high, n, cross).d < D) lo = m; else hi = m; } return out((lo + hi) / 2, high); }
  let s = pace, best = null; for (let k = 0; k < 30; k++) { const top = .80; if (reach(p.y, s, top, n, cross).d < D) { s *= 1.06; if (best) break; continue; } let lo = -1.1, hi = top; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (reach(p.y, s, m, n, cross).d < D) lo = m; else hi = m; } const a = (lo + hi) / 2, r = reach(p.y, s, a, n, cross); best = out(s, a); if (r.over === null || r.over >= need) break; s *= .95; }
  return best ?? out(s, .7);
}
/** Its way from now on, a point every few steps: { x, y, z, t, n: how often it has touched the ground, hops of them already }. Ends at the second bounce. */
export function path(ball, seconds = 3.2, every = 4, hops = 0) { const b = new Ball().copy(ball), out = []; for (let i = 0; i < seconds / STEP; i++) { if (i % every === 0) out.push({ x: b.p.x, y: b.p.y, z: b.p.z, t: i * STEP, n: hops, v: hypot(b.v.x, b.v.z) }); const e = b.step(); if (e === 'net') break; if (e === 'bounce' && ++hops > 1) break; if (b.still) break; } return out; }
export const TURN = PI;
