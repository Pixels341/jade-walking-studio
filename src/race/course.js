// The race circuit as numbers: where the tarmac runs, how high the ground is, where the walls are, and the quickest way round.
// Pure maths, like map.js; it answers the same questions as DriveMap, so the cars drive here just as they do outside.
import { CatmullRomCurve3, Vector3 } from 'three';
import { DriveMap, clamp, fbm, mix, smooth } from '../drive/map.js';

/** Half the width of the tarmac, the distance between two points of the middle line. */
export const HALF = 6.5, STEP = 2;
const LOOP = [[-150, -120], [-150, -40], [-150, 40], [-150, 118], [-138, 172], [-100, 196], [-58, 180], [-42, 138], [-62, 92], [-60, 48], [-22, 28], [22, 44], [52, 86], [62, 140], [96, 182], [148, 184], [182, 146], [180, 92], [150, 52], [134, 8], [156, -38], [178, -86], [160, -138], [112, -160], [66, -138], [40, -92], [0, -72], [-38, -94], [-54, -140], [-84, -184], [-124, -182]];
const SIZE = 900, CELL = 4, START = [-150, 20], NONE = [];
/** The level part: stands, start, garages and the paddock behind them. */
export const YARD = { x0: -192, x1: -92, z0: -112, z1: 92 }, PITS = { z0: -100, z1: 62, wide: 26 };
const inYard = (x, z) => Math.hypot(Math.max(YARD.x0 - x, 0, x - YARD.x1), Math.max(YARD.z0 - z, 0, z - YARD.z1)), near = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Course {
  constructor() {
    const curve = new CatmullRomCurve3(LOOP.map(([x, z]) => new Vector3(x, 0, z)), true, 'centripetal'); curve.arcLengthDivisions = 2500; this.length = curve.getLength(); const n = this.count = Math.round(this.length / STEP), all = curve.getSpacedPoints(n).slice(0, n);
    // the first point is the finishing line
    let s = 0; for (let i = 0; i < n; i++) if (Math.hypot(all[i].x - START[0], all[i].z - START[1]) < Math.hypot(all[s].x - START[0], all[s].z - START[1])) s = i; const road = this.road = [...all.slice(s), ...all.slice(0, s)]; this.start = 0; this.shop = false; this.slabs = []; this.step = this.length / n;
    const at = (i) => (i + n * 4) % n; this.way = road.map((_, i) => { const a = road[at(i - 1)], b = road[at(i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z); return [(b.x - a.x) / l, (b.z - a.z) / l]; });
    /** How much the road turns, per metre: above 0 to the left. */
    const raw = this.way.map((_, i) => { const a = this.way[at(i - 2)], b = this.way[at(i + 2)]; return near(Math.atan2(b[0], b[1]) - Math.atan2(a[0], a[1])) / (4 * this.step); }); this.bend = raw.map((_, i) => { let q = 0; for (let k = -3; k <= 3; k++) q += raw[at(i + k)] / 7; return q; });
    const rise = road.map((_, i) => { const u = i / n; return smooth(.09, .21, u) * (1 - smooth(.79, .89, u)) * (2.3 + 2.7 * Math.sin(4 * Math.PI * u + .5) + .9 * Math.sin(10 * Math.PI * u)); });
    // walls: how far from the middle, on the left and on the right
    this.pit = road.map((p) => Math.abs(p.x + 150) < 4 && p.z > PITS.z0 && p.z < PITS.z1); this.front = road.map((p) => Math.abs(p.x + 150) < 4 && p.z > -92 && p.z < 84);
    /** 1 where a gravel trap lies on the outside of a bend: [left, right]. */
    this.trap = [0, 1].map((side) => road.map((_, i) => { let q = 0; for (let k = -10; k <= 4; k++) { const b = this.bend[at(i + k)] * (side ? 1 : -1); q = Math.max(q, smooth(1 / 58, 1 / 40, b)); } return q; }));
    /** 1 where tyres stand in front of the barrier. */
    this.tyres = [0, 1].map((side) => road.map((_, i) => { let q = 0; for (let k = -7; k <= 2; k++) q = Math.max(q, this.bend[at(i + k)] * (side ? 1 : -1) > 1 / 37 ? 1 : 0); return q; }));
    this.wide = [0, 1].map((side) => { const w = road.map((_, i) => ((side ? this.front : this.pit)[i] ? 9 : 12.2 + 6 * this.trap[side][i])); return w.map((_, i) => { let q = 0; for (let k = -5; k <= 5; k++) q += w[at(i + k)] / 11; return (side ? this.front : this.pit)[i] && q > 9 ? Math.min(q, 9.6) : q; }); });
    // the ground, in squares
    const N = this.N = SIZE / CELL + 1; this.x0 = -SIZE / 2; this.z0 = -SIZE / 2; this.cell = CELL; this.dist = new Float32Array(N * N); this.high = new Float32Array(N * N); this.close = new Int16Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = this.x0 + i * CELL, z = this.z0 + j * CELL; let best = 1e9, which = 0, sum = 0, all = 0; for (let k = 0; k < n; k++) { const p = road[k], a = x - p.x, b = z - p.z, d = a * a + b * b, w = 1 / ((d + 6) * (d + 6) * (d + 6)); if (d < best) { best = d; which = k; } sum += w * rise[k]; all += w; }
      const d = Math.sqrt(best), k = j * N + i, yard = inYard(x, z), far = Math.hypot(x, z); this.dist[k] = d; this.close[k] = which; const base = mix(0, sum / all, smooth(4, 40, yard)), hill = -.6 + 7 * fbm(x / 88 + 13, z / 88 + 4) + smooth(235, 430, far) * (16 + 60 * fbm(x / 130 + 71, z / 130 + 23, 5)); this.high[k] = mix(base, hill, smooth(17, 62, d) * smooth(2, 36, yard)) - .12;
    }
    this.line = this.quickest();
  }
  sample(grid, x, z) { const N = this.N, u = clamp((x - this.x0) / CELL, 0, N - 1.001), v = clamp((z - this.z0) / CELL, 0, N - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i; return mix(mix(grid[k], grid[k + 1], a), mix(grid[k + N], grid[k + N + 1], a), b); }
  // ---------------------------------------------------------------- what the cars and people ask
  roadDistance(x, z) { return this.sample(this.dist, x, z); }
  terrain(x, z) { return this.sample(this.high, x, z); }
  muddy() { return 0; }
  /** The pit lane and the paving on both sides of the straight. */
  apron(x, z) { if (z < PITS.z0 - 14 || z > PITS.z1 + 22) return 0; const w = this.pitWide(z), d = x + 150; return d > HALF && d < HALF + w ? 1 : 0; }
  pitWide(z) { return PITS.wide * smooth(PITS.z0 - 14, PITS.z0 + 8, z) * (1 - smooth(PITS.z1, PITS.z1 + 22, z)); }
  paved(x, z) { return Math.max(1 - smooth(HALF + 1, HALF + 1.8, this.roadDistance(x, z)), this.apron(x, z)); }
  height(x, z) { return this.terrain(x, z) + .12 * this.paved(x, z); }
  lotDistance() { return 1e9; }
  roofed() { return 0; }
  beyond(x, z) { return Math.max(Math.abs(x), Math.abs(z)) - (SIZE / 2 - 22); }
  blocked(x, z) { return this.beyond(x, z) > 0; }
  outside(x, z) { return this.beyond(x, z) > -4; }
  near() { return NONE; }
  addSolid(x, z, r, top = 1e9, crown = 0) { return { x, z, r, top, crown }; }
  /** Where a point is along the lap: the number of the point of the middle line, with fractions, and how far left of it. from: only look close to this number. */
  where(x, z, from = null) {
    const n = this.count, R = this.road; let c = from === null ? this.close[clamp(Math.round((z - this.z0) / CELL), 0, this.N - 1) * this.N + clamp(Math.round((x - this.x0) / CELL), 0, this.N - 1)] : Math.round(from), best = 1e18, k0 = 0; for (let k = -6; k <= 6; k++) { const p = R[(c + k + 4 * n) % n], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; k0 = (c + k + 4 * n) % n; } }
    const w = this.way[k0], p = R[k0], f = ((x - p.x) * w[0] + (z - p.z) * w[1]) / this.step, i = f < 0 ? (k0 - 1 + n) % n : k0, t = f < 0 ? 1 + Math.max(f, -1) : Math.min(f, 1), a = R[i], b = R[(i + 1) % n], u = this.way[i], v = this.way[(i + 1) % n], dx = mix(u[0], v[0], t), dz = mix(u[1], v[1], t), l = Math.hypot(dx, dz); return { i: (i + t) % n, k: i, t, o: ((x - mix(a.x, b.x, t)) * dz - (z - mix(a.z, b.z, t)) * dx) / l, dx: dx / l, dz: dz / l };
  }
  /** A place beside the middle line. o: metres to the left. */
  at(i, o = 0) { const n = this.count, f = ((i % n) + n) % n, k = Math.floor(f), t = f - k, a = this.road[k], b = this.road[(k + 1) % n], u = this.way[k], v = this.way[(k + 1) % n], dx = mix(u[0], v[0], t), dz = mix(u[1], v[1], t), l = Math.hypot(dx, dz); return { x: mix(a.x, b.x, t) + dz / l * o, z: mix(a.z, b.z, t) - dx / l * o, yaw: Math.atan2(dx, dz) }; }
  value(list, i) { const n = this.count, f = ((i % n) + n) % n, k = Math.floor(f); return mix(list[k], list[(k + 1) % n], f - k); }
  /** The barrier beside the track: how far a circle is inside it and which way is out, or null. */
  wall(x, z, r) { const w = this.where(x, z), s = w.o > 0 ? 0 : 1, over = Math.abs(w.o) + r - this.value(this.wide[s], w.i); if (over <= 0) return null; const k = s ? 1 : -1; return { over, nx: w.dz * k, nz: -w.dx * k }; }
  // ---------------------------------------------------------------- the quickest way round
  /** How far left of the middle a good driver is at each point: the way with the least turning that stays on the tarmac. */
  quickest() {
    const n = this.count, each = 4, m = Math.floor(n / each), P = Array.from({ length: m }, (_, i) => this.road[i * each]), D = Array.from({ length: m }, (_, i) => this.way[i * each]), o = new Float64Array(m), most = HALF - 1.45, X = (i) => { const k = (i + m) % m; return [P[k].x + D[k][1] * o[k], P[k].z - D[k][0] * o[k]]; };
    for (let turn = 0; turn < 2600; turn++) for (let i = 0; i < m; i++) { const a = X(i - 2), b = X(i - 1), c = X(i), d = X(i + 1), e = X(i + 2), gx = a[0] - 4 * b[0] + 6 * c[0] - 4 * d[0] + e[0], gz = a[1] - 4 * b[1] + 6 * c[1] - 4 * d[1] + e[1]; o[i] = clamp(o[i] - .16 * (gx * D[i][1] - gz * D[i][0]), -most, most); }
    const out = new Float32Array(n); for (let i = 0; i < n; i++) { const f = Math.min(i / each, m - 1e-6), k = Math.floor(f), t = i / each > m - 1 ? (i - (m - 1) * each) / (n - (m - 1) * each) : f - k; out[i] = mix(o[k], o[(k + 1) % m], smooth(0, 1, t) * .5 + t * .5); } const soft = new Float32Array(n); for (let i = 0; i < n; i++) { for (let k = -3; k <= 3; k++) soft[i] += out[(i + k + n) % n] / 7; } return soft;
  }
  /** Speeds along that line for a car: side: how hard it can corner, stop: how hard it brakes (m/s²), top: its best speed. */
  pace(side, stop, top) {
    const n = this.count, v = new Float32Array(n), p = Array.from({ length: n }, (_, i) => this.at(i, this.line[i])); for (let i = 0; i < n; i++) { const a = p[(i - 3 + n) % n], b = p[i], c = p[(i + 3) % n], turn = Math.abs(near(Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z))), l = (Math.hypot(b.x - a.x, b.z - a.z) + Math.hypot(c.x - b.x, c.z - b.z)) / 2; v[i] = Math.min(top, Math.sqrt(side / Math.max(1e-4, turn / l))); }
    for (let i = 2 * n - 1; i >= 0; i--) { const k = i % n; v[k] = Math.min(v[k], Math.sqrt(v[(k + 1) % n] ** 2 + 2 * stop * this.step)); } return v;
  }
  /** Places on the grid: 0 is in front. */
  slot(k) { const i = this.count - (9 + k * 8.5) / this.step, o = k % 2 ? -3 : 3, p = this.at(i, o); return { ...p, i }; }
  /** True on grass that may grow. */
  grows(x, z) { const d = this.roadDistance(x, z); if (d < HALF + 1.7 || Math.max(Math.abs(x), Math.abs(z)) > 430 || this.apron(x, z) || (x > -181 && x < -150 && z > -96 && z < 88) || (x > -124 && x < -96 && z > -98 && z < 60)) return 0; if (d < 20) { const w = this.where(x, z), s = w.o > 0 ? 0 : 1; if (this.trap[s][w.k] > .3 && Math.abs(w.o) < this.wide[s][w.k] + 1) return 0; } const e = 1.5, slope = Math.hypot(this.terrain(x + e, z) - this.terrain(x - e, z), this.terrain(x, z + e) - this.terrain(x, z - e)) / (2 * e); return smooth(.62, .4, slope) * (.55 + .45 * smooth(.28, .5, fbm(x / 9 + 31, z / 9))); }
}
for (const k of ['standing', 'keepOut', 'nearest', 'direction']) Course.prototype[k] = DriveMap.prototype[k];
