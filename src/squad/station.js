// The ground of the underground station Harbor Street: walls, floors and places, read from the plan its model was built with (land/station.py). Pure maths.
// While the game Last Stop runs it takes the place of the map (DriveMap.lend), so walking, shots and the camera ask here. Metres; every floor is at 0.

const NONE = [], CELL = 2, { abs, hypot, max, min, sqrt, floor, sign } = Math, clamp = (x, a, b) => min(b, max(a, x));
/** Where only the dead come out: [x from, x to, z from, z to]. People and their cameras stop there, shots do not. */
export const GATES = [[-34.6, -34.2, 6.4, 8.8], [34.2, 34.6, 4.6, 8.4], [-14.9, -13.3, 13.95, 14.15], [-.8, .8, 13.95, 14.15], [25.9, 27.5, 13.95, 14.15], [-2.6, 2.6, -14.35, -14.1], [-28.2, -26, -14.35, -14.1], [27, 29.2, -14.35, -14.1]];
/** Rooms: name, x from, to, z from, to, height of the ceiling. The first one that fits counts. */
export const ROOMS = [['The train', -30.2, 30.2, 11.05, 14, 2.3], ['Ticket hall', -9.4, 9.4, -18.6, -.2, 3.3], ['Workshop', -32.4, -11.6, -17, -.2, 3.6], ['Control room', 11.6, 22.2, -14.4, -7, 3], ['Pump room', 11.6, 32.4, -17, -.2, 3.6], ['Passage', -12, 12, -11.3, -8.7, 2.6], ['Platform', -38, 40, -.2, 15.3, 0]];
export const SPAN = { x0: -37.4, x1: 39.4, z0: -19.68, z1: 15.52 };
/** The vault over the platform. */
export const vault = (z) => 3.75 + 1.55 * sqrt(max(0, 1 - ((z - 7.4) / 7.9) ** 2));

export class Station {
  /** at: where in the country it stands, far from everything else. The plan itself begins at 0, 0. */
  constructor(plan, [X, Z] = [0, 0]) {
    this.X = X; this.Z = Z; this.blocks = plan.blocks.map(([x0, x1, z0, z1, y0, y1, wall]) => ({ x0: x0 + X, x1: x1 + X, z0: z0 + Z, z1: z1 + Z, y0, y1, wall: !!wall })); this.spots = Object.fromEntries(Object.entries(plan.spots).map(([k, l]) => [k, l.map((s) => ({ ...s, x: s.x + X, z: s.z + Z }))])); this.lamps = (plan.lamps ?? NONE).map(([x, y, z, ...l]) => [x + X, y, z + Z, ...l]); const h = plan.hole ?? [8.2, 5.2, 2.5]; this.hole = [h[0] + X, h[1] + Z, h[2]]; this.span = { x0: SPAN.x0 + X, x1: SPAN.x1 + X, z0: SPAN.z0 + Z, z1: SPAN.z1 + Z }; this.rooms = ROOMS.map(([n, a, b, c, d, y]) => [n, a + X, b + X, c + Z, d + Z, y]); this.cells = new Map(); this.shine = new Map();
    this.gates = GATES.map(([x0, x1, z0, z1]) => ({ x0: x0 + X, x1: x1 + X, z0: z0 + Z, z1: z1 + Z, y0: 0, y1: 4 })); for (const b of this.blocks) this.enter(b, this.cells); this.gated = new Map(); for (const g of this.gates) this.enter(g, this.gated);
    const start = { x: X, z: Z + 3, yaw: Math.PI / 2 }; Object.assign(this, { road: NONE, count: 0, length: 0, start, shop: null, slabs: NONE });
  }
  enter(b, to) { for (let i = floor((b.x0 - 1) / CELL); i <= floor((b.x1 + 1) / CELL); i++) for (let j = floor((b.z0 - 1) / CELL); j <= floor((b.z1 + 1) / CELL); j++) { const k = i * 4096 + j; if (!to.has(k)) to.set(k, []); to.get(k).push(b); } }
  round(x, z, from = this.cells) { return from.get(floor(x / CELL) * 4096 + floor(z / CELL)) ?? NONE; }
  // ---------------------------------------------------------------- what people ask the ground
  roadDistance() { return 1e9; }
  terrain() { return 0; }
  grows() { return 0; }
  height() { return 0; }
  muddy() { return 0; }
  paved() { return 1; }
  asphalt() { return 0; }
  edge() { return 0; }
  lotDistance() { return 1e9; }
  roofed(x, z) { const r = this.room(x, z); return r ? r[5] || this.vault(z) : 4; }
  vault(z) { return vault(z - this.Z); }
  beyond(x, z) { const s = this.span; return max(s.x0 - x, x - s.x1, s.z0 - z, z - s.z1); }
  blocked(x, z) { return this.beyond(x, z) > 0; }
  outside(x, z) { return this.beyond(x, z) > -.2; }
  near() { return NONE; }
  addSolid(x, z, r, top = 1e9, crown = 0) { return { x, z, r, top, crown }; }
  nearest() { return { d: 1e9, i: 0, x: 0, z: 0 }; }
  direction() { return [1, 0]; }
  wall() { return null; }
  room(x, z) { for (const r of this.rooms) if (x > r[1] && x < r[2] && z > r[3] && z < r[4]) return r; return null; }
  /** Moves a circle out of everything that stands there. gates: people do not go where the dead come from. True if it is free now. */
  keepOut(p, pad = .28, tries = 4, gates = true) {
    const y = p.y || 0; for (let n = 0; n < tries; n++) {
      let hit = false; const out = (b) => { if (b.y1 <= y + .35 || b.y0 >= y + 1.5) return; const x = clamp(p.x, b.x0, b.x1), z = clamp(p.z, b.z0, b.z1), dx = p.x - x, dz = p.z - z, d = hypot(dx, dz); if (d >= pad - 1e-5) return; hit = true; if (d > 1e-5) { p.x = x + dx / d * pad; p.z = z + dz / d * pad; return; } const s = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], k = s.indexOf(min(...s)); if (k === 0) p.x = b.x0 - pad; else if (k === 1) p.x = b.x1 + pad; else if (k === 2) p.z = b.z0 - pad; else p.z = b.z1 + pad; };
      for (const b of this.round(p.x, p.z)) out(b); if (gates) for (const b of this.round(p.x, p.z, this.gated)) out(b); if (!hit) return true;
    } return false;
  }
  /** Nothing stands within this distance. */
  free(x, z, pad = .28, gates = false) { const test = (b) => b.y1 > .35 && b.y0 < 1.5 && hypot(x - clamp(x, b.x0, b.x1), z - clamp(z, b.z0, b.z1)) < pad; return !this.blocked(x, z) && !this.round(x, z).some(test) && !(gates && this.round(x, z, this.gated).some(test)); }
  standing(p, pad = .4) { if (this.free(p.x, p.z, pad, true)) return p; for (let r = .4; r < 12; r += .4) for (let i = 0; i < 16; i++) { const x = p.x + Math.cos(i * .3927) * r, z = p.z + Math.sin(i * .3927) * r; if (this.free(x, z, pad, true)) { p.x = x; p.z = z; return p; } } return p; }
  /** For the camera: in a wall, the floor or the ceiling. */
  solid(p, pad = .10) {
    if (p.y < .12 || this.blocked(p.x, p.z)) return true; const r = this.room(p.x, p.z), top = r ? r[5] || this.vault(p.z) : 4; if (p.y > top - .14 && !(r && !r[5] && this.open(p.x, p.z))) return true;
    for (const b of this.round(p.x, p.z)) if (p.y > b.y0 - pad && p.y < b.y1 + pad && p.x > b.x0 - pad && p.x < b.x1 + pad && p.z > b.z0 - pad && p.z < b.z1 + pad) return true; for (const b of this.round(p.x, p.z, this.gated)) if (p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1) return true; return false;
  }
  /** Under the hole in the vault. */
  open(x, z, more = 0) { return hypot(x - this.hole[0], z - this.hole[1]) < this.hole[2] - .2 + more; }
  // ---------------------------------------------------------------- lines
  /** The first thing a line meets: { far, n: [x, y, z], kind }, or null. */
  cast(ox, oy, oz, dx, dy, dz, reach = 90, only = false) {
    let far = reach, n = null, kind = ''; const o = [ox, oy, oz], d = [dx, dy, dz];
    for (const b of this.blocks) {
      const lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1]; let t0 = 0, t1 = far, w = -1; for (let i = 0; i < 3; i++) { if (abs(d[i]) < 1e-9) { if (o[i] < lo[i] || o[i] > hi[i]) { t1 = -1; break; } continue; } const p = (lo[i] - o[i]) / d[i], q = (hi[i] - o[i]) / d[i], s = min(p, q), e = max(p, q); if (s > t0) { t0 = s; w = i; } if (e < t1) t1 = e; if (t0 > t1) break; }
      if (w >= 0 && t0 <= t1 && t0 < far) { if (only) return { far: t0 }; far = t0; n = [0, 0, 0]; n[w] = -sign(d[w]); kind = b.wall ? 'stone' : 'wood'; }
    }
    if (only) return null; if (dy < -1e-6) { let t = -oy / dy; const x = ox + dx * t, z = oz + dz * t; if (z - this.Z > 11 && z - this.Z < 13.95 && abs(x - this.X) > 30.2) t = (-1.15 - oy) / dy; if (t > 0 && t < far) { far = t; n = [0, 1, 0]; kind = 'stone'; } }
    if (dy > 1e-6) { let t = 0; for (let i = 0; i < 400 && t < far; i++, t += .12) { const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t, r = this.room(x, z), top = r ? r[5] || this.vault(z) : 3; if (y >= top) { if (r && !r[5] && this.open(x, z)) return null; if (t < far) { far = t; n = [0, -1, 0]; kind = 'stone'; } break; } } }
    return n ? { far, n, kind } : null;
  }
  /** Whether nothing stands between two points. */
  sees(a, b, ya = 1.45, yb = 1.2) { const dx = b.x - a.x, dy = yb - ya, dz = b.z - a.z, l = hypot(dx, dy, dz); return l < .05 || !this.cast(a.x, ya, a.z, dx / l, dy / l, dz / l, l - .02, true); }
  /** The same as DriveMap.struck: what a shot meets in here. Always an answer, so that nobody looks through all the triangles. */
  struck(from, dir, reach = 90) { const h = this.cast(from.x, from.y, from.z, dir.x, dir.y, dir.z, min(reach, 120)); return h ? { far: h.far, n: [-h.n[2], h.n[0], h.n[1]], kind: h.kind } : { far: 1e9, n: [0, 0, 1], kind: 'none' }; }
  /** How much lamplight reaches a place, as [red, green, blue]: for everything that moves. Worked out once for every square metre and a half. */
  glow(x, z, y = 1.2) {
    const i = Math.round(x / 1.5), j = Math.round(z / 1.5), k = i * 4096 + j, had = this.shine.get(k); if (had) return had; const c = [.030, .032, .038], p = { x: i * 1.5, z: j * 1.5 }; for (const [lx, ly, lz, w, , r, g, b] of this.lamps) { const q = (lx - p.x) ** 2 + (ly - y) ** 2 + (lz - p.z) ** 2 + .35, a = w / q * .055; if (a < .002 || !this.sees(p, { x: lx, z: lz }, y, min(ly, 2.9))) continue; c[0] += a * r; c[1] += a * g; c[2] += a * b; } this.shine.set(k, c); return c;
  }
}
/** The way to somewhere for many at once: every free square knows how far it still is. */
export class Field {
  constructor(place, { cell = .4, pad = .27 } = {}) {
    this.place = place; this.cell = cell; const SPAN = this.span = place.span, W = this.W = Math.round((SPAN.x1 - SPAN.x0) / cell), H = this.H = Math.round((SPAN.z1 - SPAN.z0) / cell); this.shut = new Uint8Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = SPAN.x0 + (i + .5) * cell, z = SPAN.z0 + (j + .5) * cell; this.shut[j * W + i] = place.free(x, z, pad) ? 0 : 1; }
    this.far = new Uint16Array(W * H).fill(65535); this.rings = Array.from({ length: 8 }, () => []); this.flood([place.start]); this.far.forEach((d, k) => { if (d === 65535) this.shut[k] = 1; });   // corners nobody can get into do not count
  }
  index(x, z) { const SPAN = this.span, i = clamp(floor((x - SPAN.x0) / this.cell), 0, this.W - 1), j = clamp(floor((z - SPAN.z0) / this.cell), 0, this.H - 1); return j * this.W + i; }
  /** The free square closest to a place. */
  open(x, z) { const k = this.index(x, z); if (!this.shut[k]) return k; const i = k % this.W, j = (k - i) / this.W; for (let r = 1; r < 6; r++) { let best = -1, least = 1e9; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (max(abs(a), abs(b)) !== r) continue; const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= this.W || v >= this.H || this.shut[v * this.W + u]) continue; const d = a * a + b * b; if (d < least) { least = d; best = v * this.W + u; } } if (best >= 0) return best; } return -1; }
  /** Works out the distances to the closest of these places. */
  flood(goals) {
    const { W, H, far, shut, rings } = this; far.fill(65535); for (const r of rings) r.length = 0; let left = 0; for (const g of goals) { const k = this.open(g.x, g.z); if (k >= 0 && far[k]) { far[k] = 0; rings[0].push(k); left++; } }
    for (let d = 0; left > 0 && d < 65000; d++) { const ring = rings[d & 7]; for (let n = 0; n < ring.length; n++) { const k = ring[n]; left--; if (far[k] !== d) continue; const i = k % W, j = (k - i) / W, L = i > 0, R = i < W - 1, U = j > 0, D = j < H - 1, go = (q, c) => { if (shut[q] || far[q] <= d + c) return; far[q] = d + c; rings[(d + c) & 7].push(q); left++; }; if (L) go(k - 1, 5); if (R) go(k + 1, 5); if (U) go(k - W, 5); if (D) go(k + W, 5); if (L && U && !shut[k - 1] && !shut[k - W]) go(k - W - 1, 7); if (R && U && !shut[k + 1] && !shut[k - W]) go(k - W + 1, 7); if (L && D && !shut[k - 1] && !shut[k + W]) go(k + W - 1, 7); if (R && D && !shut[k + 1] && !shut[k + W]) go(k + W + 1, 7); } ring.length = 0; }
    return this;
  }
  /** Metres to walk from there. */
  metres(x, z) { const k = this.open(x, z), f = k < 0 ? 65535 : this.far[k]; return f === 65535 ? Infinity : f / 5 * this.cell; }
  /** The direction to walk in from there: [x, z] of length 1, or null at the goal. */
  way(x, z) {
    const { W, H, far, shut, cell } = this, k = this.open(x, z); if (k < 0) return null; const i = k % W, j = (k - i) / W; let at = far[k], best = -1; if (shut[this.index(x, z)]) best = k; else for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const u = i + a, v = j + b, q = v * W + u; if (u < 0 || v < 0 || u >= W || v >= H || shut[q] || (a && b && (shut[j * W + u] || shut[v * W + i]))) continue; if (far[q] < at) { at = far[q]; best = q; } }
    if (best < 0) return null; const SPAN = this.span, u = best % W, v = (best - u) / W, dx = SPAN.x0 + (u + .5) * cell - x, dz = SPAN.z0 + (v + .5) * cell - z, l = hypot(dx, dz) || 1; return [dx / l, dz / l];
  }
}
