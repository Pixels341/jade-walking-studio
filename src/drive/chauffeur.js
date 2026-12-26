// The gold car drives itself: finds the way along the paved roads to a place on the map, keeps to its lane, slows down for bends,
// stops for cars and people, goes round what will not move. Pure maths: it only gives the orders a player gives with the keys.
import { clamp, mix, smooth } from './map.js';

const near = (a) => Math.atan2(Math.sin(a), Math.cos(a)), STEP = 2, LANE = 2.4, CURB = 3.55;
/** How it drives: top speed (m/s), beside the road, how hard it corners, brakes and speeds up (m/s²). */
export const MANNERS = { top: 22, slow: 5.5, side: 3.0, stop: 2.4, go: 2.5 };

/** Always gives the smallest first. */
class Heap {
  constructor() { this.a = []; }
  push(k, v) { const a = this.a; let i = a.push([k, v]) - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[i][0] <= a[c][0]) break; [a[c], a[i]] = [a[i], a[c]]; i = c; } } return top; }
  get size() { return this.a.length; }
}

/** All paved roads as one net of points. */
export class Streets {
  constructor(map) {
    this.x = []; this.z = []; this.links = []; const by = {}, add = (id, pts, ring) => { const from = this.x.length; for (const p of pts) { this.x.push(p.x); this.z.push(p.z); this.links.push([]); } for (let i = 1; i < pts.length; i++) this.join(from + i - 1, from + i); if (ring) this.join(from + pts.length - 1, from); by[id] = [from, from + pts.length]; };
    add('loop', map.road, true); if (map.wide) for (const R of map.wide.roads) if (!R.trail) { add(R.id, R.pts, false); const [a, b] = by[R.id]; for (const [e, i] of [[R.from, a], [R.to, b - 1]]) if (e && by[e[0]]) this.join(i, this.nearest(this.x[i], this.z[i], by[e[0]])); }
  }
  join(a, b) { const l = Math.hypot(this.x[a] - this.x[b], this.z[a] - this.z[b]); this.links[a].push([b, l]); this.links[b].push([a, l]); }
  nearest(x, z, [from, to] = [0, this.x.length]) { let best = 1e18, at = from; for (let i = from; i < to; i++) { const d = (this.x[i] - x) ** 2 + (this.z[i] - z) ** 2; if (d < best) { best = d; at = i; } } return at; }
  /** The shortest way between two points of the net. yaw: which way the car looks; turning round costs extra. */
  way(a, b, yaw = null) {
    const n = this.x.length, cost = new Float64Array(n).fill(1e18), from = new Int32Array(n).fill(-1), q = new Heap(); cost[a] = 0; q.push(0, a); while (q.size) { const [c, i] = q.pop(); if (i === b) break; if (c > cost[i]) continue; for (const [j, l] of this.links[i]) { let k = c + l; if (i === a && yaw !== null && (this.x[j] - this.x[a]) * Math.sin(yaw) + (this.z[j] - this.z[a]) * Math.cos(yaw) < 0) k += 90; if (k < cost[j]) { cost[j] = k; from[j] = i; q.push(k, j); } } }
    if (cost[b] > 1e17) return null; const out = []; for (let i = b; i >= 0; i = from[i]) out.push(i); return out.reverse().map((i) => ({ x: this.x[i], z: this.z[i] }));
  }
}

/** Points at equal distances along a line. */
function even(pts, step = STEP) { if (pts.length < 2) return pts.slice(); const out = [pts[0]]; let left = step; for (let i = 1; i < pts.length; i++) { let a = pts[i - 1]; const b = pts[i]; let l = Math.hypot(b.x - a.x, b.z - a.z); while (l >= left) { const t = left / l; a = { x: mix(a.x, b.x, t), z: mix(a.z, b.z, t) }; out.push(a); l -= left; left = step; } left -= l; } const e = pts.at(-1), o = out.at(-1); if (Math.hypot(e.x - o.x, e.z - o.z) > .3) out.push(e); return out; }
/** From the middle of the road to the right lane, with round corners where one road meets another. */
export function lane(mid, side = LANE) {
  const P = even(mid), n = P.length; if (n < 3) return P; const dir = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)]; return Math.atan2(b.x - a.x, b.z - a.z); }), out = P.map((p, i) => ({ x: p.x - Math.cos(dir[i]) * side, z: p.z + Math.sin(dir[i]) * side, yaw: dir[i] }));
  // a corner: the way turns by more than a bend ever does within a few metres
  const reach = 5, cut = []; for (let i = reach; i < n - reach; i++) { const t = near(dir[i + reach] - dir[i - reach]); if (Math.abs(t) > .72) cut.push([i, Math.abs(t)]); } const done = []; for (let k = 0; k < cut.length;) { let e = k; while (e + 1 < cut.length && cut[e + 1][0] - cut[e][0] < 3) e++; const best = cut.slice(k, e + 1).reduce((a, b) => (b[1] > a[1] ? b : a)); done.push(best[0]); k = e + 1; }
  const line = []; let i = 0; for (const c of done) { const a = Math.max(i, c - reach), b = Math.min(n - 1, c + reach); while (i <= a) line.push(out[i++]); const A = out[a], B = out[b], ax = Math.sin(dir[a]), az = Math.cos(dir[a]), bx = Math.sin(dir[b]), bz = Math.cos(dir[b]), D = ax * bz - az * bx; let s = Math.abs(D) > .2 ? ((B.x - A.x) * bz - (B.z - A.z) * bx) / D : reach; s = clamp(s, 2, reach * STEP * 1.6); const M = { x: A.x + ax * s, z: A.z + az * s }; for (let u = 1; u < 8; u++) { const t = u / 8; line.push({ x: (1 - t) ** 2 * A.x + 2 * t * (1 - t) * M.x + t * t * B.x, z: (1 - t) ** 2 * A.z + 2 * t * (1 - t) * M.z + t * t * B.z }); } i = b; }
  while (i < n) line.push(out[i++]); return even(line.map(({ x, z }) => ({ x, z })));
}

/** A way across open ground, round everything that stands there. things: [{ x, z, r }]. Null when there is none. */
export function across(map, a, b, things = [], wide = 1.3) {
  const C = 1.5, pad = 26, x0 = Math.min(a.x, b.x) - pad, z0 = Math.min(a.z, b.z) - pad, nx = Math.ceil((Math.abs(a.x - b.x) + 2 * pad) / C), nz = Math.ceil((Math.abs(a.z - b.z) + 2 * pad) / C); if (nx * nz > 60000) return null;
  const free = new Int8Array(nx * nz), X = (i) => x0 + (i % nx) * C, Z = (i) => z0 + Math.floor(i / nx) * C, cell = (p) => clamp(Math.round((p.z - z0) / C), 0, nz - 1) * nx + clamp(Math.round((p.x - x0) / C), 0, nx - 1);
  const open = (x, z) => !map.near(x, z).some((o) => (o.top ?? 1e9) > map.height(x, z) + .25 && Math.hypot(o.x - x, o.z - z) < o.r + wide) && !map.blocked(x, z) && !map.wall?.(x, z, wide) && !things.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + wide) && Math.abs(map.height(x + 1, z) - map.height(x - 1, z)) < .9 && Math.abs(map.height(x, z + 1) - map.height(x, z - 1)) < .9;
  const ok = (i) => { if (!free[i]) free[i] = Math.hypot(X(i) - a.x, Z(i) - a.z) < 2.2 || Math.hypot(X(i) - b.x, Z(i) - b.z) < 1.6 || open(X(i), Z(i)) ? 1 : -1; return free[i] > 0; };
  const S = cell(a), E = cell(b), cost = new Float64Array(nx * nz).fill(1e18), from = new Int32Array(nx * nz).fill(-1), q = new Heap(), guess = (i) => Math.hypot(X(i) - X(E), Z(i) - Z(E)); cost[S] = 0; q.push(guess(S), S); const seen = new Uint8Array(nx * nz); let found = false;
  while (q.size) { const [, i] = q.pop(); if (i === E) { found = true; break; } if (seen[i]) continue; seen[i] = 1; const cx = i % nx, cz = Math.floor(i / nx); for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) { if (!dx && !dz) continue; const u = cx + dx, v = cz + dz; if (u < 0 || v < 0 || u >= nx || v >= nz) continue; const j = v * nx + u; if (seen[j] || !ok(j)) continue; const k = cost[i] + C * Math.hypot(dx, dz) * (map.paved(X(j), Z(j)) > .6 ? 1 : 1.7); if (k < cost[j]) { cost[j] = k; from[j] = i; q.push(k + guess(j), j); } } }
  if (!found) return null; const P = []; for (let i = E; i >= 0; i = from[i]) P.push({ x: X(i), z: Z(i) }); P.reverse(); P[0] = { x: a.x, z: a.z }; P[P.length - 1] = { x: b.x, z: b.z };
  // pull the string tight
  const clear = (p, r) => { const l = Math.hypot(r.x - p.x, r.z - p.z), n = Math.ceil(l / .8); for (let i = 1; i < n; i++) { const t = i / n; if (!ok(cell({ x: mix(p.x, r.x, t), z: mix(p.z, r.z, t) }))) return false; } return true; }, out = [P[0]]; let i = 0; while (i < P.length - 1) { let j = Math.min(P.length - 1, i + 40); while (j > i + 1 && !clear(P[i], P[j])) j--; out.push(P[j]); i = j; }
  // and round off its corners
  let line = even(out, 1); for (let n = 0; n < 4; n++) line = line.map((p, i) => (i && i < line.length - 1 ? { x: (line[i - 1].x + 2 * p.x + line[i + 1].x) / 4, z: (line[i - 1].z + 2 * p.z + line[i + 1].z) / 4 } : p)); return even(line);
}

export class Chauffeur {
  constructor(map) { this.map = map; this.path = null; this.to = null; this.halt = false; this.i = 0; this.wait = this.stuck = this.back = this.hush = 0; this.word = null; }
  get streets() { const k = this.map.wide ? 'wide' : 'core'; if (this.of !== k) { this.of = k; this.net_ = new Streets(this.map); } return this.net_; }
  /** Where it would stop for a place on the map: on that spot if it is paved, else at the side of the nearest road. */
  aim(x, z) { const S = this.streets, k = S.nearest(x, z), rx = S.x[k], rz = S.z[k], far = Math.hypot(rx - x, rz - z), ground = far > 6 && far < 60 && this.map.paved(x, z) > .9 && !this.map.blocked(x, z); return { x, z, k, ground, off: ground || far < 6 ? 0 : far - CURB }; }
  /** Sets off. Gives the length of the way in metres, or null when there is none. */
  go(x, z, car, things = [], name = '') { const to = { ...this.aim(x, z), name }, path = this.plan(car, to, things); if (!path) return null; Object.assign(this, { to, path, i: 0, halt: false, wait: 0, stuck: 0, back: 0, word: null, tries: 0 }); return this.left; }
  drop() { this.path = this.to = null; this.halt = false; }
  plan(car, to, things) {
    const S = this.streets, { map } = this, s = S.nearest(car.x, car.z), away = Math.hypot(S.x[s] - car.x, S.z[s] - car.z), mid = s === to.k ? null : S.way(s, to.k, away < 7 ? car.yaw : null); let path = mid && mid.length > 2 ? lane(mid) : [];
    if (path.length) {
      // onto the road: a little further along the way, so it joins smoothly
      let j = 0, best = 1e9; path.forEach((p, i) => { const d = Math.hypot(p.x - car.x, p.z - car.z); if (i < 60 && d < best) { best = d; j = i; } }); const yaw = path[Math.min(path.length - 1, j + 1)], off = yaw && Math.abs(near(Math.atan2(yaw.x - path[j].x, yaw.z - path[j].z) - car.yaw)); const e = Math.min(path.length - 1, j + (best < 1.2 && off < .4 ? 2 : best < 4 && off < .8 ? 5 : 8)), nose = { x: car.x + Math.sin(car.yaw) * 2, z: car.z + Math.cos(car.yaw) * 2 }, on = best < 1.2 && off < .4 ? [{ x: car.x, z: car.z }, path[e]] : [{ x: car.x, z: car.z }, ...(across(map, nose, path[e], things) ?? across(map, car, path[e], things) ?? [path[e]])]; path = [...even(on), ...path.slice(e + 1)];
      // the last metres: to the side of the road, or across the pavement to the spot
      if (to.ground) { const e2 = Math.max(0, path.length - 8), last = across(map, path[e2], to, things); if (last) path = [...path.slice(0, e2), ...last]; }
      else { const n = path.length; for (let i = Math.max(1, n - 12); i < n; i++) { const a = path[i - 1], b = path[i], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, k = (CURB - LANE) * smooth(n - 12, n - 3, i); b.dx = -(b.z - a.z) / l * k; b.dz = (b.x - a.x) / l * k; } path = path.map((p) => (p.dx === undefined ? p : { x: p.x + p.dx, z: p.z + p.dz })); }
    } else { const goal = to.ground ? to : { x: S.x[to.k], z: S.z[to.k] }; path = across(map, car, goal, things); if (!path) return null; }
    return this.speeds(even(path));
  }
  /** How fast each point may be passed. */
  speeds(P) {
    const n = P.length, M = MANNERS, W = 3; P.forEach((p, i) => { const a = P[Math.max(0, i - W)], b = P[Math.min(n - 1, i + W)], u = Math.atan2(p.x - a.x, p.z - a.z), v = Math.atan2(b.x - p.x, b.z - p.z), l = (Math.hypot(p.x - a.x, p.z - a.z) + Math.hypot(b.x - p.x, b.z - p.z)) / 2 || 1, k = i < 1 || i > n - 2 ? 0 : Math.abs(near(v - u)) / l; const road = this.map.asphalt(p.x, p.z) < 6; p.v = Math.min(road ? M.top : M.slow, Math.sqrt(M.side / Math.max(k, 1e-4))); p.yaw = Math.atan2(b.x - a.x, b.z - a.z); p.l = i ? Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z) : 0; });
    P[n - 1].v = 0; let s = 0; for (let i = n - 2; i >= 0; i--) { P[i].v = Math.min(P[i].v, Math.sqrt(P[i + 1].v ** 2 + 2 * M.stop * .8 * P[i + 1].l)); s += P[i + 1].l; P[i].left = s; } P[n - 1].left = 0; return P;
  }
  get left() { return this.path?.[this.i]?.left ?? 0; }
  /** The same to the centimetre, seen from where the car really is. */
  rest(car) { const P = this.path, p = P[this.i], s = (p.x - car.x) * Math.sin(p.yaw) + (p.z - car.z) * Math.cos(p.yaw); return Math.max(0, p.left + s); }
  /** Seconds until it is there. */
  get time() { const P = this.path; if (!P) return 0; let t = 0; for (let i = this.i + 1; i < P.length; i++) t += P[i].l / Math.max(1.5, P[i].v); return t; }
  /** What it does now. things: what is in the way: [{ x, z, r, vx, vz }]. After a call word is 'there', 'wait' or null. */
  think(dt, car, things = []) {
    const P = this.path, v = Math.max(0, car.forward), F = car.feel, M = MANNERS; this.word = null; const hold = { drive: v > .25 ? -clamp(v * .12, .10, .34) : 0, steer: 0, hand: v < .5 ? 1 : 0 }; if (!P) return hold;
    let best = 1e9; for (let i = this.i, e = Math.min(P.length, this.i + 14); i < e; i++) { const d = Math.hypot(P[i].x - car.x, P[i].z - car.z); if (d < best) { best = d; this.i = i; } }
    const rest = this.rest(car); if (rest < .6 || (rest < 1.8 && v < .3)) { this.drop(); this.word = 'there'; return hold; } if (this.halt) return hold;
    if (best > 9) { this.again(car, things); return hold; }
    if (this.back > 0) { this.back -= dt; if (this.back <= 0) this.again(car, things); return { drive: -.55, steer: -this.turned, hand: 0 }; }
    // the point it steers for
    const far = 3.4 + v * .42; let j = this.i, d = 0; while (j < P.length - 1 && d < far) d += P[++j].l; const p = P[j], a = near(Math.atan2(p.x - car.x, p.z - car.z) - car.yaw), dist = Math.max(2.5, Math.hypot(p.x - car.x, p.z - car.z)), L = car.spec.wheelbase, angle = Math.atan(2 * L * Math.sin(a) / dist), lock = Math.min(F.lock, Math.atan(L * F.grip * .92 / Math.max(1, v * v))); let steer = Math.abs(a) > 1.5 ? Math.sign(a) : clamp(angle / lock, -1, 1);
    let goal = Math.min(rest < 8 ? Math.max(.7, Math.sqrt(2 * M.stop * .7 * rest)) : 99, P[this.i].v || 99, rest < 8 ? 99 : P[Math.min(P.length - 1, this.i + Math.round(1 + v * .25))].v + .6, Math.abs(a) > .9 ? 3 : 99), seen = null;
    // whatever is in the way
    let s = 0; const look = v * v / (2 * M.stop) + 9; for (let i = this.i; i < P.length && s < look && !seen; s += P[++i]?.l ?? 0) for (const o of things) if (Math.hypot(P[i].x - o.x, P[i].z - o.z) < o.r + 1.15) { seen = o; const with_ = Math.max(0, (o.vx ?? 0) * Math.sin(P[i].yaw) + (o.vz ?? 0) * Math.cos(P[i].yaw)), room = s - 2.6 - 1.5; goal = Math.min(goal, Math.sqrt(Math.max(0, 2 * M.stop * .8 * room)) + (room > 1 ? with_ : 0)); if (room < .4) goal = 0; break; }
    const still = seen && Math.hypot(seen.vx ?? 0, seen.vz ?? 0) < .4; if (still && v < .6) { const was = this.wait; this.wait += dt; if (was < 1.2 && this.wait >= 1.2) this.word = 'wait'; if (this.wait > 2.6) { if (Math.hypot(seen.x - car.x, seen.z - car.z) < seen.r + 1.9) { this.wait = 1.3; this.back = 1.3; this.turned = 0; } else { this.wait = -4; this.round(car, things, seen); } } } else if (!seen) this.wait = 0;
    if (goal > 1 && v < .25) this.stuck += dt; else this.stuck = 0; if (this.stuck > 2.4) { this.stuck = 0; this.back = 1.5; this.turned = Math.sign(steer) || 1; }
    const e = goal - v, want = clamp(e * 1.1, -4.5, M.go); let drive = 0; if (want > 0) drive = clamp(want / Math.max(1, F.push) + (v > 1 ? .10 + .012 * v : .06) + Math.max(0, 7.85 * (car.slopeAhead ?? 0)) / Math.max(1, F.push), 0, 1); else { const b = -want - .9 - 7.85 * (car.slopeAhead ?? 0); drive = b > 0 ? -clamp(b / F.brake, 0, 1) : v < 1 && goal < .2 ? -.12 : 0; } return { drive, steer, hand: goal < .1 && v < .4 ? 1 : 0 };
  }
  again(car, things) { if ((this.tries = (this.tries ?? 0) + 1) > 12) { this.drop(); this.word = 'lost'; return; } const p = this.plan(car, this.to, things); if (p) { this.path = p; this.i = 0; } }
  /** Round something that will not move: across the free ground, back onto the way behind it. */
  round(car, things, it) { const P = this.path; let e = this.i; while (e < P.length - 1 && !(Math.hypot(P[e].x - it.x, P[e].z - it.z) > it.r + 9 && P[this.i].left - P[e].left > 6 && things.every((o) => Math.hypot(P[e].x - o.x, P[e].z - o.z) > o.r + 2))) e++; const nose = { x: car.x + Math.sin(car.yaw) * .6, z: car.z + Math.cos(car.yaw) * .6 }, way = across(this.map, nose, P[e], things, 2.1) ?? across(this.map, nose, P[e], things, 1.5); if (!way) return; const n = this.speeds([...even([{ x: car.x, z: car.z }, ...way]), ...P.slice(e + 1).map(({ x, z }) => ({ x, z }))]); for (let i = 0; i < way.length + 2 && i < n.length; i++) n[i].v = Math.min(n[i].v, 4); this.path = n; this.i = 0; }
}
