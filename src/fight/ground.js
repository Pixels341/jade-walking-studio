// Where computer opponents can walk and what they can see. Pure maths on the drive map, shared with the tests.
import { WATER, clamp, rng } from '../drive/map.js';

const ROOT2 = Math.SQRT2, STEPS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, ROOT2], [1, -1, ROOT2], [-1, 1, ROOT2], [-1, -1, ROOT2]], ROOM = .34, BUCKET = 8;

export class Ground {
  /** area: the square people move in. boxes: buildings nobody walks through, [x0, x1, z0, z1, top]. */
  constructor(map, { x, z, r, cell = 1.25, boxes = [] }) {
    this.map = map; this.cell = cell; this.x0 = x - r; this.z0 = z - r; const n = this.n = Math.ceil(2 * r / cell); this.shut = new Uint8Array(n * n); this.tight = new Uint8Array(n * n); this.boxes = boxes; this.g = new Float32Array(n * n); this.from = new Int32Array(n * n); this.mark = new Int32Array(n * n); this.turn = 0; this.wide = Math.ceil(2 * r / BUCKET); this.bins = new Map();
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (map.terrain(this.x0 + (i + .5) * cell, this.z0 + (j + .5) * cell) < WATER + .45) this.shut[j * n + i] = 1;
    for (const s of map.solids) if (!s.off && !s.car && !s.who) this.add(s); for (const [x0, x1, z0, z1] of boxes) this.fill(x0 - ROOM, x1 + ROOM, z0 - ROOM, z1 + ROOM);
  }
  /** Something round that stands there from now on. */
  add(s) {
    const h = this.map.height(s.x, s.z); for (const k of this.around(s.x, s.z, s.r)) { if (!this.bins.has(k)) this.bins.set(k, []); this.bins.get(k).push(s); } if (s.top < h + .4) return; const r = s.r + ROOM; this.each(s.x, s.z, r + .9, (k, d) => { if (d < r) this.shut[k] = 1; else this.tight[k] = 1; });
  }
  *around(x, z, r) { const a = Math.floor((x - r - this.x0) / BUCKET), b = Math.floor((x + r - this.x0) / BUCKET), c = Math.floor((z - r - this.z0) / BUCKET), e = Math.floor((z + r - this.z0) / BUCKET); for (let j = c; j <= e; j++) for (let i = a; i <= b; i++) if (i >= 0 && j >= 0 && i < this.wide && j < this.wide) yield j * this.wide + i; }
  each(x, z, r, fn) { const { n, cell: c } = this, a = Math.max(0, Math.floor((x - r - this.x0) / c)), b = Math.min(n - 1, Math.floor((x + r - this.x0) / c)), e = Math.max(0, Math.floor((z - r - this.z0) / c)), f = Math.min(n - 1, Math.floor((z + r - this.z0) / c)); for (let j = e; j <= f; j++) for (let i = a; i <= b; i++) { const d = Math.hypot(this.x0 + (i + .5) * c - x, this.z0 + (j + .5) * c - z); if (d < r) fn(j * n + i, d); } }
  fill(x0, x1, z0, z1) { const { n, cell: c } = this; for (let j = Math.max(0, Math.floor((z0 - this.z0) / c)); j <= Math.min(n - 1, Math.floor((z1 - this.z0) / c)); j++) for (let i = Math.max(0, Math.floor((x0 - this.x0) / c)); i <= Math.min(n - 1, Math.floor((x1 - this.x0) / c)); i++) this.shut[j * n + i] = 1; }
  at(x, z) { const i = Math.floor((x - this.x0) / this.cell), j = Math.floor((z - this.z0) / this.cell); return i < 0 || j < 0 || i >= this.n || j >= this.n ? -1 : j * this.n + i; }
  free(x, z) { const k = this.at(x, z); return k >= 0 && !this.shut[k]; }
  middle(k) { return { x: this.x0 + (k % this.n + .5) * this.cell, z: this.z0 + (Math.floor(k / this.n) + .5) * this.cell }; }
  /** The nearest place where somebody can stand and get away from. */
  open(x, z, far = 30) { if (this.free(x, z) && this.reached(x, z)) return { x, z }; for (let r = this.cell; r < far; r += this.cell) for (let i = 0, m = Math.ceil(6.3 * r / this.cell); i < m; i++) { const a = i / m * 2 * Math.PI, p = { x: x + Math.sin(a) * r, z: z + Math.cos(a) * r }; if (this.free(p.x, p.z) && this.reached(p.x, p.z)) return p; } return null; }
  /** Everything that can be walked to from a point; places behind fences or across water are left out from then on. */
  flood(x, z) { const { n } = this, on = this.can = new Uint8Array(n * n); this.can = null; const s = this.open(x, z); if (!s) return; const list = [this.at(s.x, s.z)]; on[list[0]] = 1; while (list.length) { const k = list.pop(), i = k % n; for (const [q, ok] of [[k - 1, i > 0], [k + 1, i < n - 1], [k - n, k >= n], [k + n, k < n * n - n]]) if (ok && !on[q] && !this.shut[q]) { on[q] = 1; list.push(q); } } this.can = on; }
  reached(x, z) { return !this.can || !!this.can[this.at(x, z)]; }
  /** Straight from a to b on foot? */
  clear(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), m = Math.ceil(d / (this.cell * .5)); for (let i = 1; i <= m; i++) if (!this.free(ax + (bx - ax) * i / m, az + (bz - az) * i / m)) return false; return true; }
  /** A way round everything, as a list of points, or null. most: how many squares may be looked at. */
  path(ax, az, bx, bz, most = 9000) {
    const a = this.open(ax, az, 6), b = this.open(bx, bz, 12); if (!a || !b) return null; if (this.clear(ax, az, b.x, b.z)) return [b]; const { n, g, from, mark, shut, tight } = this, end = this.at(b.x, b.z), start = this.at(a.x, a.z), turn = this.turn += 2, ei = end % n, ej = Math.floor(end / n), guess = (k) => { const x = Math.abs(k % n - ei), z = Math.abs(Math.floor(k / n) - ej); return 1.15 * (Math.max(x, z) + (ROOT2 - 1) * Math.min(x, z)); };
    const heap = [], cost = [], push = (k, c) => { let i = heap.length; heap.push(k); cost.push(c); while (i) { const p = (i - 1) >> 1; if (cost[p] <= c) break; heap[i] = heap[p]; cost[i] = cost[p]; i = p; } heap[i] = k; cost[i] = c; }, pop = () => { const top = heap[0], k = heap.pop(), c = cost.pop(), m = heap.length; if (m) { let i = 0; for (;;) { let q = 2 * i + 1; if (q >= m) break; if (q + 1 < m && cost[q + 1] < cost[q]) q++; if (cost[q] >= c) break; heap[i] = heap[q]; cost[i] = cost[q]; i = q; } heap[i] = k; cost[i] = c; } return top; };
    g[start] = 0; mark[start] = turn; from[start] = -1; push(start, guess(start)); let seen = 0, near = start, least = guess(start);
    while (heap.length && seen < most) {
      const k = pop(); if (mark[k] === turn + 1) continue; mark[k] = turn + 1; seen++; const left = guess(k); if (left < least) { least = left; near = k; } if (k === end) { near = k; break; } const i = k % n, j = Math.floor(k / n);
      for (const [di, dj, far] of STEPS) { const x = i + di, z = j + dj; if (x < 0 || z < 0 || x >= n || z >= n) continue; const q = z * n + x; if (shut[q] || mark[q] === turn + 1 || (di && dj && (shut[j * n + x] || shut[z * n + i]))) continue; const c = g[k] + far * (tight[q] ? 1.7 : 1); if (mark[q] === turn && g[q] <= c) continue; mark[q] = turn; g[q] = c; from[q] = k; push(q, c + guess(q)); }
    }
    if (near === start) return null; const cells = []; for (let k = near; k !== -1; k = from[k]) cells.push(this.middle(k)); cells.reverse(); if (near === end) cells[cells.length - 1] = b;
    // straight lines instead of steps from square to square
    const out = []; let p = { x: ax, z: az }, i = 0; if (!this.free(ax, az)) { p = cells[0]; out.push(p); } while (i < cells.length - 1) { let k = Math.min(cells.length - 1, i + 40); while (k > i + 1 && !this.clear(p.x, p.z, cells[k].x, cells[k].z)) k = k - i > 6 ? k - Math.ceil((k - i) / 3) : k - 1; i = Math.max(k, i + 1); p = cells[i]; out.push(p); } return out;
  }
  /** What a line from o in the direction d meets first: { t, kind }, or null. Trees, walls, buildings and the ground. */
  cast(o, d, far) {
    let best = far, kind = null; const { map } = this, flat = Math.hypot(d.x, d.z);
    for (const [x0, x1, z0, z1, top] of this.boxes) { let a = 0, b = best; const cut = (p, v, lo, hi) => { if (Math.abs(v) < 1e-9) { if (p < lo || p > hi) b = -1; return; } const s = (lo - p) / v, t = (hi - p) / v; a = Math.max(a, Math.min(s, t)); b = Math.min(b, Math.max(s, t)); }; cut(o.x, d.x, x0, x1); cut(o.z, d.z, z0, z1); cut(o.y, d.y, -99, top); if (a <= b && a < best && b > 0) { best = a; kind = 'stone'; } }
    if (flat > 1e-6) { const seen = this.seen ??= new Set(); seen.clear(); const look = (k) => { if (seen.has(k)) return; seen.add(k); for (const s of this.bins.get(k) ?? []) { if (s.off) continue; const ex = o.x - s.x, ez = o.z - s.z, b = (ex * d.x + ez * d.z) / flat, c = ex * ex + ez * ez - s.r * s.r, q = b * b - c; if (q < 0) continue; const t = (-b - Math.sqrt(q)) / flat; if (t < 0 || t >= best || o.y + d.y * t > s.top) continue; best = t; kind = s.r < .5 ? 'wood' : 'stone'; } }; for (let t = 0; t < best + BUCKET; t += BUCKET * .45) { const x = o.x + d.x * t, z = o.z + d.z * t, i = Math.floor((x - this.x0) / BUCKET), j = Math.floor((z - this.z0) / BUCKET); if (i >= 0 && j >= 0 && i < this.wide && j < this.wide) look(j * this.wide + i); } }
    for (let t = 2.5; t < best; t += 2.5) { const y = o.y + d.y * t - map.height(o.x + d.x * t, o.z + d.z * t); if (y > 0) { if (d.y > 0 && y > 30) break; continue; } let a = t - 2.5, b = t; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; if (o.y + d.y * m > map.height(o.x + d.x * m, o.z + d.z * m)) a = m; else b = m; } best = b; kind = map.paved(o.x + d.x * b, o.z + d.z * b) > .5 ? 'stone' : 'soil'; break; }
    return kind ? { t: best, kind } : null;
  }
  sees(a, b) { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, L = Math.hypot(x, y, z); if (L < .01) return true; return !this.cast(a, { x: x / L, y: y / L, z: z / L }, L - .25); }
  /** A free place inside a circle. */
  pick(r, x, z, R, tries = 40) { for (let i = 0; i < tries; i++) { const a = r() * 2 * Math.PI, d = R * Math.sqrt(r()), p = { x: x + Math.sin(a) * d, z: z + Math.cos(a) * d }; if (this.free(p.x, p.z) && this.reached(p.x, p.z)) return p; } return this.open(x, z, 60); }
}

/** The safe zone over time: every step has a circle inside the one before, a time to wait and a time to close. */
export const ZONE = [[1, 0, 0], [.62, 40, 28], [.36, 26, 22], [.20, 20, 18], [.095, 16, 16], [.03, 12, 20]], HURT = [0, 2, 3, 5, 8, 12];
export function plan(seed, { x, z, r }, good = () => true) {
  const next = rng(seed), out = [{ x, z, r, from: 0, to: 0 }]; let t = 0; next(); for (const [k, wait, move] of ZONE.slice(1)) { const p = out[out.length - 1], R = r * k; let q = null; for (let i = 0; i < 60; i++) { const a = next() * 2 * Math.PI, d = (p.r - R) * Math.sqrt(next()) * .92, c = { x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d }; if (good(c.x, c.z, R)) { q = c; break; } } q ??= { x: p.x, z: p.z }; t += wait; out.push({ ...q, r: R, from: t, to: t += move }); } return out;
}
/** Where the zone is t seconds after the start: its circle, the next one, and what happens next. */
export function zoneAt(list, t) {
  let i = 0; while (i < list.length - 1 && t >= list[i + 1].to) i++; const a = list[i], b = list[i + 1] ?? a, moving = b !== a && t >= b.from, k = moving ? clamp((t - b.from) / (b.to - b.from), 0, 1) : 0; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, r: a.r + (b.r - a.r) * k, next: b, moving, last: b === a, left: b === a ? 0 : Math.max(0, (moving ? b.to : b.from) - t), step: i, harm: HURT[Math.min(HURT.length - 1, i + (moving ? 1 : 0))] || 1 };
}
