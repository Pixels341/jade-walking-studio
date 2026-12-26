// The cliff country in the north-west: a deep inlet, high cliffs, a village on the edge above the sea, vineyards, olives and farms. Only the shape of it and where things stand; riviera.js draws it.
import { WATER, clamp, fbm, mix, noise, smooth } from './map.js';

export const TOWN = { name: 'Santa Vela', x: -848, z: -912, r: 50, gate: { x: -793, z: -912, half: 9 } };
const { hypot, max, min, sin, cos } = Math;
/** The middle of the inlet, and how wide it is there. */
const INLET = [[-1010, -806, 62], [-930, -801, 45], [-855, -792, 35], [-800, -779, 27], [-764, -764, 20], [-738, -744, 11]];
/** 0 to 1: how much a place belongs to the cliff country. */
export const near = (x, z) => 1 - smooth(210, 390, hypot(x + 830, z + 850));
/** Metres to the edge of the water of the inlet, below 0 in it. */
export function inlet(x, z) {
  if (x > -590 || z < -990 || z > -600) return 1e3; let best = 1e9; for (let i = 0; i < INLET.length - 1; i++) { const [ax, az, ar] = INLET[i], [bx, bz, br] = INLET[i + 1], X = bx - ax, Z = bz - az, t = clamp(((x - ax) * X + (z - az) * Z) / (X * X + Z * Z), 0, 1); best = min(best, hypot(ax + X * t - x, az + Z * t - z) - mix(ar, br, t)); } return best + 9 * (noise(x / 27 + 3, z / 27) - .5);
}
/** 0 to 1: steep rock instead of a beach. */
export const steep = (x, z) => 1 - smooth(130, 200, hypot(x + 850, (z + 830) * .92));
/** How high the country lies there: a plateau for the village, a lower headland across the water. */
export function plateau(x, z, h) {
  const b = 1 - smooth(66, 215, hypot(x + 838, z + 706)), a = 1 - smooth(118, 400, hypot((x + 812) * .92, z + 905)), n = 3.4 * (fbm(x / 60 + 5, z / 60 + 2, 3) - .5) * 2; return mix(mix(h, 19 + n, b), 35 + n, a * a * (3 - 2 * a));
}
/** Ragged rock: where the edge runs in and out, metres. */
export const ragged = (x, z) => 7 * (noise(x / 15 + 8, z / 15) - .5) + 4 * (noise(x / 6.5, z / 6.5 + 4) - .5);
/** Vineyards: middle, half length along the rows, half width, turn of the rows. */
export const VINES = [[-703, -906, 44, 30, .12], [-706, -986, 27, 19, .5], [-634, -842, 32, 27, -.5], [-806, -721, 30, 11, .06], [-800, -630, 36, 25, .2], [-560, -912, 34, 26, .3], [-700, -622, 26, 24, -.35], [-600, -690, 30, 24, .15], [-560, -985, 34, 24, -.2], [-745, -868, 22, 9, -.9], [-590, -622, 34, 22, .1], [-548, -740, 20, 30, .4], [-655, -905, 0, 0, 0]].filter((f) => f[2]).map(([x, z, l, w, a]) => ({ x, z, l, w, a }));
/** Olive groves: middle, how many each way, turn. */
export const OLIVES = [[-672, -672, 7, 5, .2], [-868, -992, 6, 4, -.1], [-552, -800, 7, 5, .5]].map(([x, z, n, m, a]) => ({ x, z, n, m, a }));
/** Farmhouses, which way they look, and the drive from the road to their yard. */
export const FARMS = [
  { x: -640, z: -966, a: -2.5, way: [[-688, -1052], [-676, -1030], [-660, -1012], [-652, -992]] },
  { x: -638, z: -762, a: -1.35, way: [[-693, -742], [-680, -752], [-664, -750], [-656, -757]] },
  { x: -880, z: -733, a: .35, way: [[-862, -700], [-866, -708], [-872, -716]] },
  { x: -742, z: -640, a: 2.7, way: [[-752, -684], [-744, -676], [-736, -664], [-738, -656]] },
].map((f) => ({ ...f, room: 13 }));
/** Houses across the road from the village: how far along the road from its gate (points of 3 m), width, floors. */
export const ROW = [[-15, 8.6, 2], [-11.2, 9.4, 3], [-7.6, 8.8, 2], [9, 9, 3], [12.8, 9.2, 2]];
/** Is a point in one of the long rectangles? */
const inside = (f, x, z, more) => { const X = x - f.x, Z = z - f.z, c = cos(f.a), s = sin(f.a); return Math.abs(X * c - Z * s) < f.l + more && Math.abs(X * s + Z * c) < f.w + more; };
export const field = (x, z, more = 0) => x < -500 && x > -900 && z < -560 && z > -1030 && VINES.some((f) => inside(f, x, z, more));
/** Along a drive: metres to its middle. */
export function drive(x, z) { let d = 1e9; if (x > -600 || x < -910) return d; for (const f of FARMS) { if (Math.abs(f.x - x) > 90 || Math.abs(f.z - z) > 110) continue; for (let i = 0; i < f.way.length - 1; i++) { const [ax, az] = f.way[i], [bx, bz] = f.way[i + 1], X = bx - ax, Z = bz - az, t = clamp(((x - ax) * X + (z - az) * Z) / (X * X + Z * Z), 0, 1); d = min(d, hypot(ax + X * t - x, az + Z * t - z)); } } return d; }
/** Kept free of woods, bushes and rocks. */
export const taken = (x, z, m = 0) => x < -480 && z < -540 && (hypot(x - TOWN.x, z - TOWN.z) < TOWN.r + 10 + m || (x > -776 && x < -745 && z > -975 && z < -855) || field(x, z, 3 + m) || drive(x, z) < 4 + m || FARMS.some((f) => hypot(f.x - x, f.z - z) < f.room + 5 + m) || OLIVES.some((o) => hypot(o.x - x, o.z - z) < max(o.n, o.m) * 4.6 + m));
export { WATER };
