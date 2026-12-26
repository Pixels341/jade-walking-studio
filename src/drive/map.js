// The drive map: road centre line, ground heights and solid objects.
// Pure maths (no rendering), shared by the physics, the scenery and the tests.
import { CatmullRomCurve3, Vector3 } from 'three';
import { Mud } from './mud.js';
import { Park } from '../skate/park.js';
import { Court } from '../tennis/court.js';
import { Plot } from '../home/plot.js';
import { Lot, SITES } from '../venue/lot.js';
import { Wide } from './wide.js';

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const rng = (seed) => { let t = seed | 0; return () => { t = (Math.imul(t, 1664525) + 1013904223) | 0; return (t >>> 0) / 4294967296; }; };

export const ROAD_HALF = 5;          // asphalt half width, metres
export const LOT = { x0: -44, x1: -4.7, z0: -27, z1: 27 };
export const WATER = -1.5;
/** The paint shop: middle of the building, half of its size outside, height of the roof, and the paved plot around it. */
export const SHOP = { x: -15, z: 34.2, half: [5.8, 6.4], roof: 4.95 }, PAD = { x0: -21.5, x1: -8.5, z0: 27, z1: 41.3 };
export const START = { x: -15.5, z: 3, yaw: .32 };
const SIZE = 900, CELL = 3, CX = 85, CZ = 0;
const LOOP = [[0, -108], [0, -50], [0, 0], [0, 50], [0, 108], [26, 178], [98, 208], [163, 170], [170, 100], [134, 44], [152, -18], [204, -68], [203, -138], [136, -182], [48, -172]];

const hash = (x, z) => { let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
export const fbm = (x, z, n = 4) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * noise(x, z); x = x * 2.03 + 17.1; z = z * 2.03 - 9.7; a *= .5; } return s; };
const from = (r) => (x, z) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1)), inLot = from(LOT), onPad = from(PAD), lotDistance = (x, z) => Math.min(inLot(x, z), onPad(x, z));

const ASK = ['roadDistance', 'terrain', 'muddy', 'paved', 'roofed', 'height', 'lotDistance', 'asphalt', 'edge', 'blocked', 'beyond', 'outside', 'direction', 'nearest', 'addSolid', 'near', 'standing', 'keepOut'], HAVE = ['road', 'count', 'length', 'start', 'shop', 'slabs'];

export class DriveMap {
  constructor() {
    const curve = new CatmullRomCurve3(LOOP.map(([x, z]) => new Vector3(x, 0, z)), true, 'centripetal');
    curve.arcLengthDivisions = 1500;
    this.length = curve.getLength();
    const n = this.count = Math.round(this.length / 1.5);
    this.road = curve.getSpacedPoints(n).slice(0, n);
    // Level beside the car park, rolling everywhere else.
    let s0 = 0; for (let i = 0; i < n; i++) if (this.road[i].distanceToSquared(new Vector3()) < this.road[s0].distanceToSquared(new Vector3())) s0 = i;
    this.start = s0;
    const rise = this.road.map((_, i) => {
      const u = ((i - s0 + n) % n) / n, e = smooth(.05, .17, u) * (1 - smooth(.83, .95, u));
      return e * (4.6 + 3.0 * Math.sin(4 * Math.PI * u + .6) + 1.0 * Math.sin(10 * Math.PI * u));
    });
    const N = this.N = SIZE / CELL + 1;
    this.x0 = CX - SIZE / 2; this.z0 = CZ - SIZE / 2;
    this.dist = new Float32Array(N * N); this.high = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = this.x0 + i * CELL, z = this.z0 + j * CELL;
      let best = 1e9, sum = 0, all = 0;
      for (let k = 0; k < n; k++) { const p = this.road[k], a = x - p.x, b = z - p.z, d = a * a + b * b, w = 1 / ((d + 6) * (d + 6) * (d + 6)); if (d < best) best = d; sum += w * rise[k]; all += w; }
      const d = Math.sqrt(best), lot = lotDistance(x, z), k = j * N + i;
      this.dist[k] = d;
      const base = mix(0, sum / all, smooth(4, 42, lot));
      const far = Math.hypot(x - CX, z - CZ), lake = Math.hypot((x - 66) / 44, (z - 6) / 62);
      let hill = -.5 + 9 * fbm(x / 95 + 3, z / 95 + 8) + smooth(215, 440, far) * (18 + 62 * fbm(x / 130 + 40, z / 130 + 11, 5));
      hill = mix(-5.2, hill, smooth(.55, 1.25, lake + .16 * (noise(x / 14, z / 14) - .5)));
      this.high[k] = mix(base, hill, smooth(9, 58, d) * smooth(2, 34, lot)) - .12;
    }
    this.mud = new Mud(this);
    this.solids = []; this.cells = new Map(); this.shop = true; /** pavements of the time you are in: x0 x1 z0 z1 */ this.slabs = [];
    /** Today's land reaches much further; the other times end at the hills round the valley. */ this.ramps = new Park(); /** the tennis court, today only: court while it is there */ this.tennis = new Court(); /** the brick house, today only: home while it stands there */ this.house = new Plot(); /** the arcade and the barber shop */ this.sites = SITES.map((s) => new Lot(s)); this.land = new Wide(this); this.today(true);
  }
  today(on) { this.wide = on ? this.land : null; /** the skate park, today only */ this.park = on ? this.ramps : null; this.court = on ? this.tennis : null; this.home = on ? this.house : null; /** every building of today that people can walk into */ this.homes = on ? [this.house, ...this.sites] : []; this.mud.more(on ? this.land.pits : null); }
  sample(grid, x, z) {
    const N = this.N, u = clamp((x - this.x0) / CELL, 0, N - 1.001), v = clamp((z - this.z0) / CELL, 0, N - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i;
    return mix(mix(grid[k], grid[k + 1], a), mix(grid[k + N], grid[k + N + 1], a), b);
  }
  roadDistance(x, z) { const d = this.sample(this.dist, x, z); return this.wide ? Math.min(d, this.wide.distance(x, z)) : d; }
  /** The same without the trails, which are only earth. */
  asphalt(x, z) { const d = this.sample(this.dist, x, z); return this.wide ? Math.min(d, this.wide.distance(x, z, true)) : d; }
  terrain(x, z) { return this.wide ? this.wide.terrain(x, z) : this.sample(this.high, x, z); }
  paved(x, z) { const P = this.park; for (const H of this.homes) if (H.near(x, z) && H.rise(x, z) !== null) return 1; if (P && x < 40 && z < -50 && (P.inside(x, z) || P.apron(x, z))) return 1; if (this.court && x < 27 && x > 3 && z > -14 && z < 23 && (this.court.inside(x, z) || this.court.apron(x, z))) return 1; for (const s of this.slabs) if (x > s[0] && x < s[1] && z > s[2] && z < s[3]) return 1; return Math.max(1 - smooth(ROAD_HALF, ROAD_HALF + 1.2, this.asphalt(x, z)), 1 - smooth(0, .8, this.shop ? lotDistance(x, z) : inLot(x, z))); }
  /** Height of the roof over a point, or 0 in the open. shop: true in the times when the paint shop stands. */
  roofed(x, z) { for (const H of this.homes) { const h = H.roofed(x, z); if (h) return h; } return this.shop && Math.abs(x - SHOP.x) < SHOP.half[0] + .1 && Math.abs(z - SHOP.z) < SHOP.half[1] + .1 ? SHOP.roof : 0; }
  /** Height of the surface you drive or stand on. */
  height(x, z) { for (const H of this.homes) { const up = H.near(x, z) ? H.rise(x, z) : null; if (up !== null) return Math.max(this.terrain(x, z), H.y + up); } return this.terrain(x, z) + .12 * this.paved(x, z) + (this.park?.inside(x, z) ? this.park.rise(x, z) : this.mud.under(x, z)); }
  /** The floor under somebody in one of the houses, or null. */
  level(p) { if (this.course) return null; for (const H of this.homes) { const y = H.level(p); if (y !== null) return y; } return null; }
  /** Whether a camera at p would be in a wall of one of them. */
  walled(p) { return this.course ? !!this.course.solid?.(p) : this.homes.some((H) => H.shuts(p)); }
  /** Where a shot from inside one of them ends. */
  struck(from, dir, far) { if (this.course) return this.course.struck?.(from, dir, far) ?? null; for (const H of this.homes) { const r = H.hit(from, dir, far); if (r) return r; } return null; }
  /** Short grass round the houses. */
  mown(x, z) { return !this.course && this.homes.some((H) => H.mown(x, z)); }
  /** 0 to 1: how muddy a place is. */
  muddy(x, z) { return this.park?.inside(x, z, .3) || this.court?.inside(x, z, .3) ? 0 : this.mud.at(x, z); }
  lotDistance(x, z) { return lotDistance(x, z); }
  /** Water and the edge of the world cannot be driven into. */
  blocked(x, z) { return this.beyond(x, z) > 0; }
  /** How far a point is past the shore or the edge, in metres. Above 0 is out of bounds. */
  beyond(x, z) { return Math.max(this.edge(x, z) + 22, WATER + .12 - this.terrain(x, z)); }
  outside(x, z) { return this.edge(x, z) > -26; }
  /** Metres past the end of the land, below 0 inside. */
  edge(x, z) { const w = this.wide; return w ? Math.max(w.x0 - x, x - w.x1, w.z0 - z, z - w.z1) : Math.max(Math.abs(x - CX), Math.abs(z - CZ)) - SIZE / 2; }
  /** The nearest piece of any road: { x, z, dx, dz, d }, dx dz: its direction. */
  onRoad(x, z) {
    const i = this.nearest(x, z), p = this.road[i], d = this.direction(i); let best = { x: p.x, z: p.z, dx: d.x, dz: d.z, d: Math.hypot(p.x - x, p.z - z), road: null }; if (this.wide && !this.course) for (const R of this.wide.roads) for (let k = 1; k < R.pts.length - 1; k += 2) { const q = R.pts[k], l = Math.hypot(q.x - x, q.z - z); if (l < best.d) { const a = R.pts[k + 1], b = R.pts[k - 1], m = Math.hypot(a.x - b.x, a.z - b.z); best = { x: q.x, z: q.z, dx: (a.x - b.x) / m, dz: (a.z - b.z) / m, d: l, road: R }; } } return best;
  }
  direction(i) { const n = this.count, a = this.road[(i + 1) % n], b = this.road[(i - 1 + n) % n]; return new Vector3(a.x - b.x, 0, a.z - b.z).normalize(); }
  nearest(x, z) { let best = 1e9, at = 0; this.road.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; at = i; } }); return at; }
  /** top: height of its top. crown: how much wider it is above head height. */
  addSolid(x, z, r, top = 1e9, crown = 0) {
    const o = { x, z, r, top, crown }; this.solids.push(o);
    const key = Math.floor(x / 12) + ':' + Math.floor(z / 12);
    if (!this.cells.has(key)) this.cells.set(key, []);
    this.cells.get(key).push(o); return o;
  }
  dropSolid(o) { const key = Math.floor(o.x / 12) + ':' + Math.floor(o.z / 12), c = this.cells.get(key), i = c?.indexOf(o) ?? -1, j = this.solids.indexOf(o); if (i >= 0) c.splice(i, 1); if (j >= 0) this.solids.splice(j, 1); }
  near(x, z) {
    const out = [], i = Math.floor(x / 12), j = Math.floor(z / 12);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const c = this.cells.get((i + a) + ':' + (j + b)); if (c) for (const s of c) if (!s.off) out.push(s); }
    return out;
  }
  /** Another piece of ground takes the place of this one, such as the race circuit: everybody who asks about the ground gets its answers. null: back. */
  lend(course) {
    if (this.course) { for (const k of ASK) delete this[k]; delete this.wall; Object.assign(this, this.kept); this.course = this.kept = null; } if (!course) return;
    this.course = course; for (const k of ASK) this[k] = (...a) => course[k](...a); this.wall = (...a) => course.wall(...a); this.kept = Object.fromEntries(HAVE.map((k) => [k, this[k]])); for (const k of HAVE) this[k] = course[k];
  }
  /** How deep the lake is there. */
  depth(x, z) { return this.course ? 0 : Math.max(0, WATER - this.terrain(x, z)); }
  /** People can wade in until the water comes this high. */
  shore(p, deep = 1.2) { if (this.course) return; for (let n = 0; n < 4; n++) { const over = WATER - deep - this.terrain(p.x, p.z); if (over <= 0) return; const e = .5, a = (this.terrain(p.x + e, p.z) - this.terrain(p.x - e, p.z)) / (2 * e), b = (this.terrain(p.x, p.z + e) - this.terrain(p.x, p.z - e)) / (2 * e), s = a * a + b * b; if (s < 1e-5) return; const k = Math.min(over / s, .5 / Math.sqrt(s)); p.x += a * k; p.z += b * k; } }
  /** The nearest place where somebody can stand, p itself if nothing is there. */
  standing(p, pad = .4) {
    const free = (x, z) => this.terrain(x, z) > WATER + .3 && !this.near(x, z).some((o) => !o.car && o.top > this.height(x, z) + .35 && Math.hypot(o.x - x, o.z - z) < o.r + pad); if (free(p.x, p.z)) return p;
    for (let r = .5; r < 40; r += .5) for (let i = 0; i < 24; i++) { const x = p.x + Math.cos(i * .2618) * r, z = p.z + Math.sin(i * .2618) * r; if (free(x, z)) { p.x = x; p.z = z; return p; } }
    return p;
  }
  /** Keeps somebody on foot out of walls and trunks. True if they are free now. */
  keepOut(p, pad = .28, tries = 3) {
    for (let n = 0; n < tries; n++) { let hit = false; for (const H of this.homes) if (H.rooms && H.push(p, pad)) hit = true; for (const o of this.near(p.x, p.z)) { if (o.car || o.top < p.y + .35 || o.house?.rooms) continue; const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), least = o.r + pad; if (d >= least) continue; hit = true; const k = d > .001 ? least / d : 0; p.x = o.x + (k ? dx * k : least); p.z = o.z + dz * k; } if (!hit) return true; }
    return false;
  }
}
