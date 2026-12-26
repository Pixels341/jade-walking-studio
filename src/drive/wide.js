// Today's land: the valley with the lake, and a much bigger country around it with the sea in the west, a coast road, roads over the hills and muddy trails.
// Pure maths like map.js. The other times only know the valley.
import { levels } from '../venue/lot.js';
import { CatmullRomCurve3, Vector3 } from 'three';
import { Pit, levelled } from './mud.js';
import { ROAD_HALF, WATER, clamp, fbm, mix, noise, smooth } from './map.js';
import { FARMS, ROW, TOWN, inlet, near as cliffs, plateau, ragged, steep } from './bay.js';

/** The whole country: corner, squares and their size. The valley (900 m, squares of 3 m) keeps its own finer net in the middle. */
export const WIDE = { x0: -1565, z0: -1350, nx: 501, nz: 451, cell: 6 };
const STEP = 3, REACH = 96, BIN = 20, CORE = { x: 85, z: 0, half: 450 };
/** Where the water begins, seen from north to south. */
export const coast = (z) => -905 + 80 * Math.sin(z / 230 + .8) + 38 * Math.sin(z / 103 + 2) + 30 * (noise(z / 46 + 70, 3.3) - .5);
/** 0: a beach, 1: a cliff. */
export const cliff = (z) => smooth(.40, .62, noise(z / 170 + 31, 8.2));
/** Metres to the water, below 0 in it: the coast and the inlet. */
export const shoreline = (x, z) => Math.min(x - coast(z), inlet(x, z));
/** The same as cliff, also for the inlet. */
export const craggy = (x, z) => (x < -640 && z < -600 ? Math.max(cliff(z), steep(x, z)) : cliff(z));
const off = (z) => 52 + 22 * Math.sin(z / 150 + 1), shoreRoad = [-590, -485, -380, -275, -170, -65, 40, 145, 250, 355, 460, 565, 670, 775, 880, 985].map((z) => [-905 + 80 * Math.sin(z / 230 + .8) + 30 * Math.sin(z / 103 + 2) + off(z), z]);
/** The new roads. from, to: they end at another road there. A trail is not paved. */
const ROADS = [
  { id: 'coast', name: 'Coast Road', from: ['loop', 136, -182], pts: [[122, -330], [50, -450], [-55, -555], [-140, -690], [-215, -840], [-330, -965], [-480, -1050], [-585, -1072], [-688, -1056], [-752, -1006], [-782, -950], [-786, -896], [-770, -846], [-734, -812], [-700, -778], [-694, -736], [-716, -700], [-762, -684], [-812, -691], [-858, -699], [-888, -676], [-897, -640], ...shoreRoad, [-770, 1075], [-640, 1105], [-480, 1060], [-330, 965], [-225, 830], [-150, 690], [-60, 560], [35, 450], [92, 330]], to: ['loop', 98, 208] },
  { id: 'valley', name: 'Valley Road', from: ['loop', 12, 146], pts: [[-120, 196], [-235, 212], [-350, 178], [-470, 108], [-600, 98], [-676, 146]], to: ['coast', -760, 158] },
  { id: 'east', name: 'East Road', from: ['loop', 206, -100], pts: [[355, -72], [455, -8], [565, 30], [705, 8], [840, -62], [955, -172], [1005, -320], [955, -470], [835, -575], [690, -640], [520, -705], [350, -775], [180, -800], [20, -765]], to: ['coast', -170, -745] },
  { id: 'farm', name: 'Farm Road', from: ['east', 640, 24], pts: [[668, 150], [735, 270], [728, 410], [630, 520], [490, 590], [330, 650], [170, 690], [20, 720]], to: ['coast', -170, 730] },
  { id: 'mud', name: 'Mud Trail', trail: true, from: ['valley', -400, 150], pts: [[-420, 40], [-478, -70], [-520, -200], [-492, -335], [-420, -455], [-405, -585], [-372, -715]], to: ['coast', -300, -935] },
  { id: 'forest', name: 'Forest Trail', trail: true, from: ['valley', -520, 100], pts: [[-548, 230], [-520, 355], [-455, 480], [-420, 610], [-352, 720]], to: ['coast', -262, 885] },
  { id: 'ridge', name: 'Ridge Trail', trail: true, from: ['east', 1000, -290], pts: [[900, -262], [780, -300], [660, -268], [560, -330], [470, -420], [380, -520], [330, -640]], to: ['east', 330, -780] },
];
/** Mud holes beside the way in the valley and the country: middle, half sizes, turn. */
const HOLES = [[-80, -64, 12, 9, .3], [-100, 34, 9.5, 13, -.2], [106, 126, 10.5, 8.5, .5], [106, -98, 12, 9.5, -.3], [-66, -150, 13, 9.5, .1], [250, -8, 11, 13, .4], [470, 60, 13, 10, .2], [800, 40, 12, 14, -.4], [560, 460, 14, 11, .3], [-300, 300, 12, 14, .5], [-690, -20, 13, 11, -.2], [180, 610, 12, 10, .1], [420, -640, 13, 10, .3]];

const box = (x, z) => Math.hypot(Math.max(0, Math.abs(x - CORE.x) - CORE.half), Math.max(0, Math.abs(z - CORE.z) - CORE.half));
/** The country before anybody built a road. */
export function wild(x, z) {
  const far = Math.hypot(x - CORE.x, z - CORE.z), q = box(x, z), s = shoreline(x, z), out = smooth(0, 320, q), B = x < -430 && z < -450 ? cliffs(x, z) : 0; let h = -.5 + 9 * fbm(x / 95 + 3, z / 95 + 8) + smooth(215, 440, far) * (18 + 62 * fbm(x / 130 + 40, z / 130 + 11, 5)) * (1 - smooth(20, 330, q));
  if (out > 0) h += out * (3 + 40 * smooth(.34, .74, fbm(x / 330 + 12, z / 330 + 5, 3)) + 8 * fbm(x / 70 + 1, z / 70 + 2, 3)); const e = Math.hypot(Math.max(0, (x - 1130) / 210), Math.max(0, (Math.abs(z) - 1130) / 170)); if (e > 0) h += smooth(0, 1, e) * (40 + 70 * fbm(x / 120 + 9, z / 120 + 4)) * smooth(10, 200, s);
  if (B > 0) h = mix(h, plateau(x, z, h), B);
  if (B > 0 && s < 330) { const fjord = smooth(-45, 45, x - coast(z) - inlet(x, z)), k = mix(craggy(x, z), 1, fjord), e = s + B * k * ragged(x, z), base = mix(2.4, 11 + 9 * noise(z / 80 + 5, 1.7), k), T = plateau(x, z, mix(base, h, fjord)), top = mix(mix(base, T, B * k), h, fjord), low = e < 0 ? WATER + .045 * e - 12 * smooth(12, 170, -e) - 7 * B * k * smooth(1, 20, -e) : WATER + (top - WATER) * smooth(0, mix(74, 15 + 5 * B * k, k), e) ** mix(1, .8, B * k); return mix(low, h, smooth(34, mix(330, 120, B * k), s)) - .12; }
  if (s < 330) { const k = cliff(z), top = mix(2.4, 11 + 9 * noise(z / 80 + 5, 1.7), k), low = s < 0 ? WATER + .045 * s - 12 * smooth(12, 170, -s) : WATER + (top - WATER) * smooth(0, mix(74, 15, k), s) + .35 * k * (noise(x / 4, z / 4) - .5); h = mix(low, h, smooth(34, 330, s)); } return h - .12;
}

export class Wide {
  constructor(map) {
    const { x0, z0, nx, nz, cell } = WIDE; this.map = map; this.x0 = x0; this.z0 = z0; this.nx = nx; this.nz = nz; this.x1 = x0 + (nx - 1) * cell; this.z1 = z0 + (nz - 1) * cell; this.mouths = []; this.deck = null; this.lay(); this.stops(); this.level = [];
    // two nets: the valley and everything else. Each one: how far to the next road, and how high the roads are around there
    this.core = map.high.slice(); this.high = new Float32Array(nx * nz); this.away = new Float32Array(nx * nz).fill(REACH); const near = this.spread(x0, z0, nx, nz, cell), close = this.spread(map.x0, map.z0, map.N, map.N, 3), N = map.N;
    const shape = (h, g, k) => { const d = Math.sqrt(g.best[k]); if (d >= REACH) return h; const base = g.sum[k] / g.all[k] - .12, from = g.trail[k] ? 7 : 12, much = Math.abs(h - base); return mix(base, h, smooth(from, from + clamp(24 + 1.7 * much, 24, REACH - from - 2), d)); };
    for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) if (close.best[k] < REACH * REACH) this.core[k] = mix(map.high[k], shape(map.high[k], close, k), smooth(5.8, 19, map.dist[k]) * smooth(0, 9, map.lotDistance(map.x0 + i * 3, map.z0 + j * 3)));
    for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { if ((i === 0 || i === N - 1) && j % 2) this.core[k] = (this.core[k - N] + this.core[k + N]) / 2; if ((j === 0 || j === N - 1) && i % 2) this.core[k] = (this.core[k - 1] + this.core[k + 1]) / 2; }
    // the skate park needs level ground
    if (map.tennis) for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { const d = map.tennis.far(map.x0 + i * 3, map.z0 + j * 3); if (d < 8) this.core[k] = mix(map.tennis.y, this.core[k], Math.max(smooth(3.1, 8, d), 1 - smooth(5.4, 7.7, map.dist[k]))); }
    if (map.ramps) for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { const x = map.x0 + i * 3, z = map.z0 + j * 3, d = map.ramps.far(x, z); if (d < 18) this.core[k] = mix(map.ramps.y, this.core[k], Math.max(smooth(3.4, 18, d), 1 - smooth(6, 9.5, map.dist[k]))); }
    // and so does the yard of the brick house across the road
    if (map.house) for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { const d = map.house.far(map.x0 + i * 3, map.z0 + j * 3); if (d < 20) this.core[k] = mix(map.house.y, this.core[k], Math.max(smooth(3.1, 20, d), 1 - smooth(5.4, 7.7, map.dist[k]))); }
    // and the arcade and the barber shop between them
    if (map.sites) for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) this.core[k] = levels(map.sites, map, map.x0 + i * 3, map.z0 + j * 3, this.core[k], map.dist[k], [map.house]);
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const x = x0 + i * cell, z = z0 + j * cell; this.away[k] = Math.sqrt(near.best[k]); if (this.inner(x, z, 1e-6)) { this.high[k] = map.sample(this.core, x, z); continue; } const h = wild(x, z), s = x < -560 && z < -560 ? shoreline(x, z) : 99, c = s < 26 ? (inlet(x, z) < x - coast(z) ? 1 : craggy(x, z)) * cliffs(x, z) : 0; this.high[k] = c > 0 ? mix(shape(h, near, k), h, c * smooth(24, 9, s)) : shape(h, near, k); }
    this.settle(); this.pits = this.muddy();
  }
  inner(x, z, more = 0) { const m = this.map, s = (m.N - 1) * 3; return x > m.x0 - more && z > m.z0 - more && x < m.x0 + s + more && z < m.z0 + s + more; }
  /** Every road as a line of points with their heights. */
  lay() {
    const map = this.map, loop = { id: 'loop', pts: map.road.map((p) => ({ x: p.x, z: p.z, y: map.terrain(p.x, p.z) + .12 })), ring: true }; this.roads = []; const by = { loop };
    const end = ([id, x, z], next) => { const R = by[id], n = R.pts.length; let at = 0, best = 1e9; R.pts.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; at = i; } }); const p = R.pts[at], a = R.pts[R.ring ? (at + 1) % n : Math.min(n - 1, at + 1)], b = R.pts[R.ring ? (at + n - 1) % n : Math.max(0, at - 1)], l = Math.hypot(a.x - b.x, a.z - b.z); let nx = (a.z - b.z) / l, nz = -(a.x - b.x) / l; if (nx * (next[0] - p.x) + nz * (next[1] - p.z) < 0) { nx = -nx; nz = -nz; } return { x: p.x, z: p.z, y: p.y, nx, nz, on: id }; };
    for (const r of ROADS) {
      const A = end(r.from, r.pts[0]), B = end(r.to, r.pts.at(-1)), out = (e, d) => new Vector3(e.x + e.nx * d, 0, e.z + e.nz * d), start = r.trail && !by[r.from[0]].trail ? ROAD_HALF - .6 : ROAD_HALF - .15, curve = new CatmullRomCurve3([out(A, start), out(A, 16), out(A, 40), ...r.pts.map(([x, z]) => new Vector3(x, 0, z)), out(B, 40), out(B, 16), out(B, start)], false, 'centripetal'); curve.arcLengthDivisions = 3000;
      const L = curve.getLength(), n = Math.round(L / STEP), pts = curve.getSpacedPoints(n).map((p) => ({ x: p.x, z: p.z, y: 0 })), R = { ...r, pts, length: L, step: L / n, half: r.trail ? 3.1 : ROAD_HALF }; this.rise(R, A.y, B.y); by[r.id] = R; this.roads.push(R); for (const [e, i] of [[A, 0], [B, n]]) this.mouths.push({ x: e.x + e.nx * ROAD_HALF, z: e.z + e.nz * ROAD_HALF, nx: e.nx, nz: e.nz, road: R, at: i, on: e.on, trail: !!r.trail });
    }
    this.bins = new Map(); for (const R of this.roads) for (let i = 0; i < R.pts.length; i++) { const p = R.pts[i], key = Math.floor(p.x / BIN) * 4096 + Math.floor(p.z / BIN); if (!this.bins.has(key)) this.bins.set(key, []); this.bins.get(key).push([p, R.pts[i + 1] ?? p, R, i]); }
  }
  /** The height along a road: follows the country, but never steeper than a car likes, and meets the other roads at its ends. */
  rise(R, a, b) {
    const { pts, step } = R, n = pts.length, map = this.map, g = R.trail ? .095 : .08; let y = pts.map((p) => Math.max(WATER + 3.1, (this.inner(p.x, p.z) ? map.terrain(p.x, p.z) : wild(p.x, p.z)) + .12)); const blur = (y, w) => { const s = [0]; for (const v of y) s.push(s.at(-1) + v); return y.map((_, i) => { const m = Math.min(w, i, n - 1 - i); return (s[i + m + 1] - s[i - m]) / (2 * m + 1); }); };
    // level for the first metres, where it leaves the other road
    y = blur(blur(y, R.trail ? 7 : 14), R.trail ? 5 : 10); const flat = Math.round(12 / step); for (let i = 0; i <= flat; i++) { y[i] = a; y[n - 1 - i] = b; } const d = g * step; for (let i = 1; i < n; i++) y[i] = Math.min(y[i], y[i - 1] + d); for (let i = n - 2; i >= 0; i--) y[i] = Math.min(y[i], y[i + 1] + d); for (let i = 0; i < n; i++) y[i] = Math.max(y[i], a - d * Math.max(0, i - flat), b - d * Math.max(0, n - 1 - i - flat));
    y = blur(blur(y, R.trail ? 3 : 7), R.trail ? 2 : 5); R.holes = []; if (R.trail) for (let s = 72; s < R.length - 60; s += 118) { const c = Math.round(s / step), level = y[c]; R.holes.push(c); for (let i = Math.max(0, c - 18); i <= Math.min(n - 1, c + 18); i++) y[i] = mix(level, y[i], smooth(15, 52, Math.abs(i - c) * step)); }
    y.forEach((v, i) => { pts[i].y = v; });
  }
  spread(x0, z0, nx, nz, cell) {
    const best = new Float32Array(nx * nz).fill(REACH * REACH), sum = new Float32Array(nx * nz), all = new Float32Array(nx * nz), trail = new Uint8Array(nx * nz), r = Math.ceil(REACH / cell);
    for (const R of [...this.roads, ...this.extra]) for (const p of R.pts) { const ci = Math.round((p.x - x0) / cell), cj = Math.round((p.z - z0) / cell); for (let j = Math.max(0, cj - r); j <= Math.min(nz - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(nx - 1, ci + r); i++) { const a = x0 + i * cell - p.x, b = z0 + j * cell - p.z, d = a * a + b * b; if (d > REACH * REACH) continue; const k = j * nx + i, w = 1 / ((d + 6) * (d + 6) * (d + 6)); if (d < best[k]) { best[k] = d; trail[k] = R.trail ? 1 : 0; } sum[k] += w * p.y; all[k] += w; } }
    return { best, sum, all, trail };
  }
  net(grid, x, z) { const { nx, nz } = this, u = clamp((x - this.x0) / WIDE.cell, 0, nx - 1.001), v = clamp((z - this.z0) / WIDE.cell, 0, nz - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * nx + i; return mix(mix(grid[k], grid[k + 1], a), mix(grid[k + nx], grid[k + nx + 1], a), b); }
  /** The ground itself, and with the boards of the pier over it. */
  ground(x, z) { return this.inner(x, z) ? this.map.sample(this.core, x, z) : this.net(this.high, x, z); }
  terrain(x, z) { const d = this.deck; return d && x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1 ? d.y : this.ground(x, z); }
  /** 0 to 1: sand by the sea. */
  beach(x, z) { if (x > -700) return 0; const s = shoreline(x, z); return s < 90 ? (1 - craggy(x, z)) * smooth(66, 38, s + 14 * (noise(x / 9, z / 9) - .5)) : 0; }
  /** Places to stop beside the road, where they look, and where the houses, the lighthouse and the pier stand. */
  stops() {
    this.pads = []; this.extra = []; const by = (id) => this.roads.find((r) => r.id === id), spot = (id, x, z) => { const P = by(id).pts; let k = 1, best = 1e9; P.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best && i > 3 && i < P.length - 4) { best = d; k = i; } }); const p = P[k], a = P[k + 1], b = P[k - 1], l = Math.hypot(a.x - b.x, a.z - b.z); return { p, dx: (a.x - b.x) / l, dz: (a.z - b.z) / l }; };
    for (const [id, x, z, fx, fz, r] of [['coast', -860, -640, -1, 0, 11], ['coast', -850, 20, -1, 0, 13], ['coast', -900, 640, -1, 0, 11], ['east', 1005, -330, 1, 0, 10], ['farm', 735, 340, 1, 0, 9]]) { const { p, dx, dz } = spot(id, x, z); let nx = dz, nz = -dx; if (nx * fx + nz * fz < 0) { nx = -nx; nz = -nz; } const c = { x: p.x + nx * (r + 4.2), z: p.z + nz * (r + 4.2), r, fx: nx, fz: nz, y: p.y }; this.pads.push(c); const pts = []; for (let a = -r; a <= r; a += 3) for (let b = -r; b <= r; b += 3) if (a * a + b * b < r * r) pts.push({ x: c.x + a, z: c.z + b, y: c.y }); this.extra.push({ pts }); }
    // the square of the village on the cliffs lies as high as the road beside it; farms get level ground as well
    { const g = TOWN.gate, { p } = spot('coast', g.x + 8, g.z), pts = []; for (let a = -TOWN.r; a <= TOWN.r; a += 3) for (let b = -TOWN.r; b <= TOWN.r; b += 3) if (a * a + b * b < TOWN.r ** 2) pts.push({ x: TOWN.x + a, z: TOWN.z + b, y: p.y }); for (let x = TOWN.x + TOWN.r - 6; x < p.x - 5; x += 3) for (let b = -g.half; b <= g.half; b += 3) pts.push({ x, z: g.z + b, y: p.y }); this.town = { ...TOWN, y: p.y, end: p.x }; this.towns = [{ name: TOWN.name, x: TOWN.x + 8, z: TOWN.z }]; this.extra.push({ pts }); this.farms = FARMS; const L = by('coast').pts; let n = 0, best = 1e9; L.forEach((q, i) => { const d = Math.hypot(q.x - g.x, q.z - g.z); if (d < best) { best = d; n = i; } }); this.row = ROW.map(([i, w, f]) => { const c = L[Math.round(n + i * 3 / by('coast').step)], q = L[Math.round(n + i * 3 / by('coast').step) + 1], l = Math.hypot(q.x - c.x, q.z - c.z); let X = (q.z - c.z) / l, Z = -(q.x - c.x) / l; if (X < 0) { X = -X; Z = -Z; } return { x: c.x + X * 14.2, z: c.z + Z * 14.2, a: Math.atan2(-X, -Z), w, n: f, room: 6 }; }); }
    this.homes = []; const P = by('coast').pts; let last = -1e9; for (let i = 4; i < P.length - 4; i++) { const p = P[i]; if (p.x > -760 || p.z < 215 || p.z > 520 || i * by('coast').step - last < 34) continue; const a = P[i + 1], b = P[i - 1], l = Math.hypot(a.x - b.x, a.z - b.z); let nx = (a.z - b.z) / l, nz = -(a.x - b.x) / l; if (nx < 0) { nx = -nx; nz = -nz; } const o = 23 + 5 * (this.homes.length % 3 === 1), x = p.x + nx * o, z = p.z + nz * o; this.homes.push({ x, z, a: Math.atan2(-nx, -nz), room: 9, y: p.y }); last = i * by('coast').step; }
    let best = 1e9; for (let z = 520; z < 1000; z += 4) { const v = coast(z) - 60 * cliff(z); if (v < best) { best = v; this.light = { x: coast(z) + 25, z, a: Math.PI / 2, room: 7 }; } }
  }
  /** Level ground under the houses and the lighthouse, and the pier out from a beach. */
  settle() {
    const { nx, nz } = this, c = WIDE.cell; for (const h of [...this.homes, this.light, ...this.farms, ...this.row]) { const y = h.level = this.ground(h.x, h.z), R = h.room + 14; for (let j = Math.max(0, Math.floor((h.z - R - this.z0) / c)); j < Math.min(nz, (h.z + R - this.z0) / c); j++) for (let i = Math.max(0, Math.floor((h.x - R - this.x0) / c)); i < Math.min(nx, (h.x + R - this.x0) / c); i++) { const x = this.x0 + i * c, z = this.z0 + j * c, k = j * nx + i, d = Math.hypot(x - h.x, z - h.z); this.high[k] = mix(y, this.high[k], Math.max(smooth(h.room + 3, h.room + 13, d), 1 - smooth(7, 14, this.distance(x, z)))); } }
    let z = 20, best = 1e9; for (let q = -120; q < 130; q += 5) { const v = cliff(q) * 100 + Math.abs(q - 20) * .2; if (v < best) { best = v; z = q; } } const y = .42; let s = 6; while (s < 80 && this.ground(coast(z) + s, z) < y - .04) s += .5; this.deck = { x0: coast(z) - 46, x1: coast(z) + s, z0: z - 1.6, z1: z + 1.6, y };
  }
  /** The nearest of the new roads: { d, road, i, t }, exact close by. paved: trails do not count. */
  closest(x, z, paved = false) {
    const a = Math.floor(x / BIN), b = Math.floor(z / BIN); let best = 1e9, road = null, at = 0, t = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const list = this.bins.get((a + i) * 4096 + b + j); if (list) for (const [p, q, R, k] of list) { if (paved && R.trail) continue; const X = q.x - p.x, Z = q.z - p.z, l = X * X + Z * Z, f = l ? clamp(((x - p.x) * X + (z - p.z) * Z) / l, 0, 1) : 0, g = Math.hypot(p.x + X * f - x, p.z + Z * f - z), d = R.trail ? g + ROAD_HALF - 3.1 : g; if (d < best) { best = d; road = R; at = k; t = f; } } } return { d: best, road, i: at, t };
  }
  distance(x, z, paved = false) {
    const far = this.net(this.away, x, z); if (far > 24) return far; let d = Math.min(this.closest(x, z, paved).d, paved ? 60 : 19.9 + Math.max(0, far - 16)); for (const m of this.mouths) if (!(paved && m.trail) && Math.abs(m.x - x) < 14 && Math.abs(m.z - z) < 14) d = Math.min(d, Math.max(0, Math.hypot(m.x - x, m.z - z) - 3.4)); for (const p of this.pads) if (Math.abs(p.x - x) < 24 && Math.abs(p.z - z) < 24) d = Math.min(d, Math.max(0, Math.hypot(p.x - x, p.z - z) - p.r + ROAD_HALF)); { const t = this.town, X = x - t.x, Z = z - t.z; if (X > -60 && X < 70 && Z > -60 && Z < 60) d = Math.min(d, Math.max(0, Math.hypot(X, Z) - t.r + ROAD_HALF), x > t.x && x < t.end ? Math.max(0, Math.abs(z - t.gate.z) - t.gate.half + ROAD_HALF) : 99); } return d;
  }
  /** Mud: in the holes above, and every so often right across the trails, where the ground is flattest. */
  muddy() {
    const list = HOLES.map(([x, z, rx, rz, turn]) => ({ x, z, rx, rz, turn })); for (const R of this.roads) if (R.trail) R.holes.forEach((at, k) => { const p = R.pts[at], a = R.pts[at + 2], b = R.pts[at - 2]; list.push({ x: p.x + (k % 2 ? 2 : -2), z: p.z, rx: 7.5 + 2.4 * (k % 3), rz: 12.5 + 1.6 * ((k * 2) % 3), turn: Math.atan2(a.x - b.x, a.z - b.z), trail: true }); });
    return list.map((p) => { const inside = this.inner(p.x, p.z), m = this.map, far = (x, z) => this.map.roadDistance(x, z); return new Pit(p, inside ? levelled(p, this.core, m.x0, m.z0, m.N, m.N, 3, far) : levelled(p, this.high, this.x0, this.z0, this.nx, this.nz, WIDE.cell, p.trail ? (x, z) => this.distance(x, z, true) : (x, z) => this.distance(x, z))); });
  }
}
