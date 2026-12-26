// Mud holes: where they are, how deep the mud is at every point, and what feet, bodies and wheels press into it.
// Pure maths (no rendering), shared by the physics, the picture and the tests.
import { clamp, fbm, mix, noise, smooth } from './map.js';

/** Middle, half sizes before turning, and turn of each mud hole. */
export const PITS = [{ x: 21, z: -40, rx: 10.5, rz: 15.5, turn: .16 }, { x: 45, z: -105, rx: 11.5, rz: 7.5, turn: -.35 }, { x: -57, z: 95, rx: 8.5, rz: 12, turn: .4 }];
/** Size of one little square of mud, and how high the puddles stand (against the level of the ground around). */
export const FINE = .055, POOL = -.105;
const DEEP = -.34, KEEP = 110;

/** Distance from the middle: 1 is the rim, before it is made ragged. */
const far = (p, x, z) => { const a = x - p.x, b = z - p.z, c = Math.cos(p.turn), s = Math.sin(p.turn); return Math.hypot((a * c - b * s) / p.rx, (a * s + b * c) / p.rz); };
const amount = (p, x, z) => { const d = far(p, x, z); if (d > 1.2) return 0; return 1 - smooth(.84, 1.02, d + .24 * (noise(x / 3.7 + 11, z / 3.7) - .5) + .10 * (noise(x / 1.1, z / 1.1 + 5) - .5)); };
/** Only where there is plenty of mud can anything sink in. */
const give = (m) => smooth(.46, .88, m);

/** Old tracks through a hole: start, end and bend, in parts of its size. */
const OLD = [[-.25, -1.1, .15, 1.1, .35], [.55, -1, -.45, 1.05, -.3], [-1, .25, 1, -.35, .25]];

export class Pit {
  constructor(p, level) {
    Object.assign(this, p); this.level = level; const c = Math.abs(Math.cos(p.turn)), s = Math.abs(Math.sin(p.turn)), hx = (p.rx * c + p.rz * s) * 1.08, hz = (p.rx * s + p.rz * c) * 1.08;
    this.x0 = p.x - hx; this.z0 = p.z - hz; this.w = Math.ceil(2 * hx / FINE) + 1; this.h = Math.ceil(2 * hz / FINE) + 1; this.rows = null;
  }
  inside(x, z) { return x > this.x0 + FINE && z > this.z0 + FINE && x < this.x0 + (this.w - 2) * FINE && z < this.z0 + (this.h - 2) * FINE; }
  /** Works out the untouched surface, once: everything now, or for a few milliseconds at a time. True when it is there. */
  make() { this.work(1e9); return this; }
  work(ms) { if (this.high) return true; this.job ??= this.build(); const end = performance.now() + ms; do if (this.job.next().done) { this.job = null; return true; } while (performance.now() < end); return false; }
  *build() {
    const { w, h } = this, n = w * h, C = 5, cw = Math.ceil(w / C) + 2, ch = Math.ceil(h / C) + 2, broad = new Float32Array(cw * ch), rim = new Float32Array(cw * ch); const high = new Float32Array(n), rest = new Float32Array(n), much = new Float32Array(n);
    const c = Math.cos(this.turn), s = Math.sin(this.turn), lines = OLD.map(([a, b, u, v, bend]) => Array.from({ length: 41 }, (_, i) => { const t = i / 40, q = bend * Math.sin(t * Math.PI), p = (a + (u - a) * t + q * (v - b) * .5) * this.rx, r = (b + (v - b) * t - q * (u - a) * .5) * this.rz; return [this.x + p * c + r * s, this.z - p * s + r * c]; }));
    // the broad shape on a coarse net, the fine grain on every point
    for (let j = 0, k = 0; j < ch; j++) { yield; for (let i = 0; i < cw; i++, k++) {
      const x = this.x0 + i * C * FINE, z = this.z0 + j * C * FINE; rim[k] = amount(this, x, z); if (!rim[k]) continue; let y = -.055 + .24 * (fbm(x / 4.6 + 3, z / 4.6 + 8, 2) - .39) + .085 * (noise(x / 1.25 + 9, z / 1.25) - .5);
      for (const [q, line] of lines.entries()) { let best = 1e9; for (let m = 0; m < 40; m++) { const [a, b] = line[m], [u, v] = line[m + 1], X = u - a, Z = v - b, t = clamp(((x - a) * X + (z - b) * Z) / (X * X + Z * Z), 0, 1); best = Math.min(best, Math.hypot(x - a - X * t, z - b - Z * t)); } const e = best - .74, old = .45 + .75 * noise(x / 2.6 + q * 7, z / 2.6); y += (-.125 * Math.exp(-((e / .17) ** 4)) + .055 * Math.exp(-(((Math.abs(e) - .27) / .10) ** 2))) * old; }
      broad[k] = y;
    } }
    for (let j = 0, k = 0; j < h; j++) { if (j % 4 === 0) yield; for (let i = 0; i < w; i++, k++) {
      const u = i / C, v = j / C, a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b, q = b * cw + a, at = (o) => mix(mix(o[q], o[q + 1], f), mix(o[q + cw], o[q + cw + 1], f), g), m = much[k] = at(rim); if (m <= 0) { high[k] = rest[k] = -.02; continue; }
      const x = this.x0 + i * FINE, z = this.z0 + j * FINE, lump = noise(x * 3.4 + 20, z * 3.4), y = at(broad) + .030 * (lump - .5) + .014 * (noise(x * 8.3, z * 8.3 + 4) - .5), k2 = give(m); high[k] = rest[k] = mix(.016 * smooth(0, .3, m) + .012 * lump * smooth(.1, .4, m) - .012, y, k2);
    } }
    this.rest = rest; this.much = much; this.fresh = new Float32Array(n); this.lo = h; this.hi = -1; this.used0 = h; this.used1 = -1; this.at = 0; this.high = high;
  }
  read(o, x, z) { const u = (x - this.x0) / FINE, v = (z - this.z0) / FINE, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * this.w + i; return mix(mix(o[k], o[k + 1], a), mix(o[k + this.w], o[k + this.w + 1], a), b); }
  /** Something presses in: middle, direction it points to, half length, half width, how deep, and how much is pushed up at the sides. */
  press(x, z, dx, dz, long, wide, depth, { rise = .3, fresh = 1, round = false, soft = 1 } = {}) {
    if (!this.high) this.make(); const R = Math.hypot(long, wide) * 1.75 + FINE, i0 = Math.max(1, Math.floor((x - R - this.x0) / FINE)), i1 = Math.min(this.w - 2, Math.ceil((x + R - this.x0) / FINE)), j0 = Math.max(1, Math.floor((z - R - this.z0) / FINE)), j1 = Math.min(this.h - 2, Math.ceil((z + R - this.z0) / FINE)); if (i0 > i1 || j0 > j1) return false; let any = false; const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * this.w + i, m = this.much[k]; if (m < .3) continue; const a = this.x0 + i * FINE - x, b = this.z0 + j * FINE - z, u = Math.abs(a * dx + b * dz), v = Math.abs(a * dz - b * dx), q = round ? Math.hypot(u / long, v / wide) : Math.max(v / wide, u / long), y = this.high[k], g = give(m);
      if (q < 1) { const t = Math.max(DEEP, this.rest[k] - depth) * g + this.rest[k] * (1 - g), e = 1 - smooth(.72, 1, q), to = mix(y, t, e * soft); if (to < y - 1e-4) { this.high[k] = to; any = true; } if (fresh > this.fresh[k] && e > .2) { this.fresh[k] = fresh; any = true; } }
      else if (rise && (round ? q : v / wide) < 1.75 && (round || u < long)) { const e = Math.sin((clamp(q, 1, 1.75) - 1) / .75 * Math.PI), clod = .35 + .95 * noise((i + .3 * j) * .11, (j - .3 * i) * .11) + .35 * noise(i * .33, j * .33), to = this.rest[k] + depth * rise * e * clod * g; if (to > y + 1e-4 && y > this.rest[k] - depth * .55) { this.high[k] = mix(y, to, .5 * soft); this.fresh[k] = Math.max(this.fresh[k], fresh * .8 * e); any = true; } }
    }
    if (any) { this.lo = Math.min(this.lo, j0); this.hi = Math.max(this.hi, j1); this.used0 = Math.min(this.used0, j0); this.used1 = Math.max(this.used1, j1); } return any;
  }
  /** Wet mud slowly flows level again. A few rows at a time. */
  flow(dt) {
    if (!this.high || this.used1 < this.used0) return; const n = this.used1 - this.used0 + 1, many = Math.min(n, Math.max(1, Math.ceil(n * dt / 5))), k = 1 - Math.exp(-dt * n / many / KEEP), f = 1 - Math.exp(-dt * n / many / 45);
    for (let r = 0; r < many; r++) { this.at = this.at < this.used0 || this.at >= this.used1 ? this.used0 : this.at + 1; const a = this.at * this.w; for (let i = a; i < a + this.w; i++) { this.high[i] += (this.rest[i] - this.high[i]) * k; this.fresh[i] -= this.fresh[i] * f; } this.lo = Math.min(this.lo, this.at); this.hi = Math.max(this.hi, this.at); if (many === n && r) break; }
  }
}

/** Makes the ground of a net level where a hole is, away from paved roads. Gives the level. */
export function levelled(p, high, x0, z0, nx, nz, cell, road) {
  let sum = 0, n = 0; const R = Math.max(40, Math.max(p.rx, p.rz) * 2.2), each = (fn) => { for (let j = Math.max(0, Math.floor((p.z - R - z0) / cell)); j < Math.min(nz, (p.z + R - z0) / cell); j++) for (let i = Math.max(0, Math.floor((p.x - R - x0) / cell)); i < Math.min(nx, (p.x + R - x0) / cell); i++) { const x = x0 + i * cell, z = z0 + j * cell; fn(j * nx + i, far(p, x, z), x, z); } };
  each((k, d) => { if (d < 1) { sum += high[k]; n++; } }); const level = sum / n; each((k, d, x, z) => { if (d < 2.1) high[k] = mix(high[k], level, (1 - smooth(1.32, 2.1, d)) * smooth(6.6, 9.5, road(x, z))); }); return level;
}

export class Mud {
  /** Levels the ground of the map where the holes are. */
  constructor(map) {
    this.pits = this.always = PITS.map((p) => new Pit(p, levelled(p, map.high, map.x0, map.z0, map.N, map.N, 3, (x, z) => map.sample(map.dist, x, z))));
    this.rings = [];
  }
  /** Today there are many more. */
  more(pits) { this.pits = pits ? [...this.always, ...pits] : this.always; }
  /** Close enough to a hole that a wheel could be in it. */
  near(x, z) { return this.pits.some((p) => x > p.x0 - 4 && z > p.z0 - 4 && x < p.x0 + p.w * FINE + 4 && z < p.z0 + p.h * FINE + 4); }
  pit(x, z) { for (const p of this.pits) if (p.inside(x, z)) return p; return null; }
  /** 0 to 1: how much mud there is. */
  at(x, z) { const p = this.pit(x, z); return p ? amount(p, x, z) : 0; }
  /** How far the surface is above the ground around, and the bottom of a puddle too. */
  lift(x, z) { const p = this.pit(x, z); if (!p) return 0; if (!p.high) p.make(); return p.read(p.much, x, z) > .02 ? p.read(p.high, x, z) : 0; }
  /** The same for something with a size, such as a tyre. */
  under(x, z, r = .13) { const p = this.pit(x, z); if (!p) return 0; let s = this.lift(x, z) * 2; for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) s += this.lift(x + a, z + b); return s / 6; }
  /** Depth of the water, 0 where there is none. */
  water(x, z) { const p = this.pit(x, z); if (!p) return 0; if (!p.high) p.make(); return p.read(p.much, x, z) > .6 ? Math.max(0, POOL - p.read(p.high, x, z)) : 0; }
  press(x, z, ...a) { const p = this.pit(x, z); return p ? p.press(x, z, ...a) : false; }
  /** A ring runs over the puddle. */
  ring(x, z, power = 1) { const r = this.rings; r.push({ x, z, t: 0, power }); if (r.length > 10) r.shift(); }
  update(dt) { for (const p of this.pits) p.flow(dt); for (const r of this.rings) r.t += dt; if (this.rings[0]?.t > 3) this.rings.shift(); }
}
export { amount as mudAmount };
