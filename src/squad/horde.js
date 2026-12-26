// The dead of the game Last Stop: where they come from, how they find somebody, when they strike and when they fall. Runs on the computer of whoever hosts. Pure maths.
import { Field } from './station.js';
import { KIND, KINDS, wave } from './rules.js';

const { hypot, atan2, sin, cos, min, max, PI, abs } = Math, near = (a) => atan2(sin(a), cos(a));
/** What one of them is doing; the number goes over the line. */
export const STATE = { come: 0, swipe: 1, reel: 2, back: 3, front: 4, howl: 5 }, DOES = Object.keys(STATE);
export const LAND = .45, SWIPE = 1.15, REACH = 1.55, GONE = 9;

export class Horde {
  /** on: { hurt(player, harm, dir, who), howl(z), out(z, by, info), clear() } */
  constructor(place, { random = Math.random, on = {}, level = 'medium' } = {}) { Object.assign(this, { place, random, on, level, all: [], players: [], flares: [], left: 0, due: 0, wait: 0, wave: null, count: 0, time: 0, think: 0 }); this.field = new Field(place); this.lure = new Field(place); this.dens = place.spots.den.map((d) => ({ ...d, busy: 0 })); }
  /** p: { id, x, z, alive } */
  begin(n) { this.wave = wave(n, max(1, this.players.length), this.level); this.left = this.wave.total; this.wait = 1.2; this.on.wave?.(this.wave); return this.wave; }
  get alive() { return this.all.filter((z) => z.hp > 0); }
  /** How many there still are, with those who have not come yet. */
  get remain() { return this.left + this.alive.length; }
  get goals() { return this.players.filter((p) => p.alive); }
  /** Where the next one comes from: not beside somebody, and rather where nobody looks. */
  den() {
    const g = this.goals; let best = null, most = -1e9; for (const d of this.dens) { if (d.busy > this.time) continue; let least = 1e9, seen = false; for (const p of g) { const l = hypot(p.x - d.x, p.z - d.z); least = min(least, l); if (l < 13 && this.place.sees(p, d)) seen = true; } if (least < 5) continue; const v = -abs(least - 15) * .55 - (seen ? 9 : 0) + this.random() * 13; if (v > most) { most = v; best = d; } } return best;
  }
  spawn(kind, den = this.den()) {
    if (!den) return null; const r = this.random, W = this.wave ?? wave(1), k = kind ?? (r() < W.heavy ? 'heavy' : r() < W.runner / (1 - W.heavy) ? 'runner' : 'walker'), K = KINDS[k], w = (den.w ?? 1.5) / 2 - .35, o = (r() - .5) * 2 * w; do this.count = this.count % 250 + 1; while (this.all.some((z) => z.id === this.count)); den.busy = this.time + .9;
    const z = { id: this.count, kind: k, face: Math.floor(r() * 3), look: Math.floor(r() * 256), x: den.x + cos(den.a) * o, z: den.z - sin(den.a) * o, yaw: den.a, hp: K.hp * W.tough, full: K.hp * W.tough, pace: K.pace[0] + (K.pace[1] - K.pace[0]) * r(), harm: K.harm * W.harm, speed: 0, st: 'come', t: 0, cool: 0, from: 1.5, side: r() < .5 ? 1 : -1, bend: r() * 6, goal: null, hits: new Map() }; this.all.push(z); return z;
  }
  put(z, st) { z.st = st; z.t = 0; z.struck = false; }
  // ---------------------------------------------------------------- every step
  step(dt) {
    this.time += dt; if (this.wave) { this.wait -= dt; if (this.left > 0 && this.wait <= 0 && this.alive.length < this.wave.most) { const z = this.spawn(); this.wait = z ? this.wave.gap * (.6 + .8 * this.random()) : .3; if (z) this.left--; } }
    this.flares = this.flares.filter((f) => (f.left -= dt) > 0); if ((this.think -= dt) <= 0) { this.think = .28; const g = this.goals; if (g.length) this.field.flood(g); if (this.flares.length) this.lure.flood(this.flares); }
    const L = this.all, grid = new Map(), key = (x, z) => Math.floor(x) * 4096 + Math.floor(z); for (const z of L) { if (z.hp <= 0) continue; const k = key(z.x, z.z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(z); } this.grid = grid; this.key = key;
    for (const z of L) this.move(z, dt); this.all = L.filter((z) => z.hp > 0 || z.t < GONE); if (this.wave && !this.left && !this.alive.length) { this.wave = null; this.on.clear?.(); }
  }
  move(z, dt) {
    z.t += dt; if (z.hp <= 0) return; z.cool -= dt; const flare = this.flares.length && this.flares.reduce((a, f) => { const d = hypot(f.x - z.x, f.z - z.z); return d < 13 && (!a || d < a.d) ? { f, d } : a; }, null); let who = null, far = 1e9; for (const p of this.goals) { const d = hypot(p.x - z.x, p.z - z.z); if (d < far) { far = d; who = p; } } z.goal = who?.id ?? null;
    if (flare) { if (flare.d < .9) { this.hit(z.id, 46 * dt, 'body', flare.f.by, 'fire', 0, 0); if (z.hp <= 0) return; } if (far > 1.6) { who = null; far = flare.d; } }
    if (z.st === 'swipe') { const p = this.players.find((q) => q.id === z.prey); if (p) this.turn(z, atan2(p.x - z.x, p.z - z.z), dt * 5); if (!z.struck && z.t >= LAND * SWIPE) { z.struck = true; if (p?.alive && hypot(p.x - z.x, p.z - z.z) < REACH + .30 && this.place.sees(z, p)) { const l = hypot(p.x - z.x, p.z - z.z) || 1; this.on.hurt?.(p, z.harm, [(p.x - z.x) / l, (p.z - z.z) / l], z); } } if (z.t >= SWIPE) { this.put(z, 'come'); z.cool = z.kind === 'runner' ? .35 : .55; } z.speed *= Math.exp(-dt * 8); return; }
    if (z.st === 'reel' || z.st === 'howl') { if (z.t > (z.st === 'reel' ? .75 : 1.5)) this.put(z, 'come'); z.speed = 0; return; }
    if (who && far < REACH - .25 && z.cool <= 0 && this.place.sees(z, who)) { z.prey = who.id; this.put(z, 'swipe'); return; }
    // the way: straight on when there is nothing between, else along the field
    let dir = null; const to = flare && !who ? flare.f : who; if (to && far < 7 && this.clear(z, to)) dir = [(to.x - z.x) / (far || 1), (to.z - z.z) / (far || 1)]; else dir = (flare && !who ? this.lure : this.field).way(z.x, z.z); if (!dir && z.from <= 0) { z.speed *= Math.exp(-dt * 6); return; }
    if (z.from > 0) { z.from -= dt; dir ??= [sin(z.yaw), cos(z.yaw)]; } let ax = dir[0], az = dir[1]; const i = Math.floor(z.x), j = Math.floor(z.z); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const o of this.grid.get((i + a) * 4096 + j + b) ?? []) { if (o === z) continue; const dx = z.x - o.x, dz = z.z - o.z, d = hypot(dx, dz); if (d > .82 || d < 1e-4) continue; const k = (.82 - d) * 1.7; ax += dx / d * k; az += dz / d * k; if (d < .46) { z.x += dx / d * (.46 - d) * .5; z.z += dz / d * (.46 - d) * .5; } }
    z.bend += dt; const sway = z.kind === 'runner' ? .10 : .22 * sin(z.bend * 1.7) * z.side, l = hypot(ax, az) || 1, want = atan2(ax / l, az / l) + sway * (far > 3 ? 1 : 0); this.turn(z, want, dt * (z.kind === 'runner' ? 7 : 4.2)); const off = abs(near(want - z.yaw)), close = who && far < REACH - .3 ? 0 : 1, go = z.pace * close * max(.15, cos(min(off, 1.5))); z.speed += (go - z.speed) * (1 - Math.exp(-dt * 5)); z.x += sin(z.yaw) * z.speed * dt; z.z += cos(z.yaw) * z.speed * dt; const p = { x: z.x, y: 0, z: z.z }; this.place.keepOut(p, .25, 3, false); z.x = p.x; z.z = p.z;
  }
  turn(z, to, k) { const d = near(to - z.yaw); z.yaw = near(z.yaw + max(-k, min(k, d))); }
  /** Whether it can walk straight there. */
  clear(a, b) { const dx = b.x - a.x, dz = b.z - a.z, l = hypot(dx, dz); for (let t = .3; t < l; t += .3) if (this.field.shut[this.field.index(a.x + dx * t / l, a.z + dz * t / l)]) return false; return true; }
  // ---------------------------------------------------------------- being hit
  /** n: how much. dx, dz: which way it came. Gives true when it falls. */
  hit(id, n, part, by, how = '', dx = 0, dz = 0) {
    const z = this.all.find((q) => q.id === id); if (!z || z.hp <= 0 || !(n > 0)) return false; const counter = z.st === 'swipe' && !z.struck, prey = z.prey; z.hp -= n; z.hits.set(by, (z.hits.get(by) ?? 0) + n);
    if (z.hp <= 0) { const front = sin(z.yaw) * dx + cos(z.yaw) * dz; this.put(z, front > .2 ? 'front' : 'back'); z.speed = 0; this.on.out?.(z, by, { part, how, counter, saved: counter && prey !== by }); return true; }
    if (how !== 'fire' && z.st !== 'reel' && (part === 'head' || how === 'knife' || (part === 'leg' && this.random() < .5) || n > 60 || this.random() < .16) && !(z.kind === 'heavy' && n < 70)) this.put(z, 'reel'); z.x += dx * .05; z.z += dz * .05; return false;
  }
  /** Everybody near is thrown back, when somebody gets up again. */
  shove(x, z, r = 4.5) { for (const q of this.alive) { const dx = q.x - x, dz = q.z - z, d = hypot(dx, dz); if (d > r) continue; this.put(q, 'reel'); const p = { x: q.x + dx / (d || 1) * (r - d) * .5, y: 0, z: q.z + dz / (d || 1) * (r - d) * .5 }; this.place.keepOut(p, .25, 4, false); q.x = p.x; q.z = p.z; } }
  // ---------------------------------------------------------------- for the other computers
  /** 12 bytes for each of them. */
  pack() { const L = this.all, { X, Z } = this.place, b = new DataView(new ArrayBuffer(L.length * 12)); L.forEach((z, i) => { const o = i * 12; b.setUint8(o, z.id); b.setUint8(o + 1, KINDS[z.kind].id | STATE[z.st] << 2 | z.face << 5); b.setUint8(o + 2, z.look); b.setInt16(o + 3, Math.round((z.x - X) * 100)); b.setInt16(o + 5, Math.round((z.z - Z) * 100)); b.setUint8(o + 7, Math.round((z.yaw + PI) / (2 * PI) * 255)); b.setUint8(o + 8, min(255, Math.round(z.speed * 40))); b.setUint8(o + 9, min(255, Math.round(z.t * 25))); b.setUint8(o + 10, max(0, Math.round(z.hp / z.full * 255))); }); return new Uint8Array(b.buffer); }
}
/** What pack() wrote, or null when it is not in order. */
export function unpack(bytes, X = 0, Z = 0) {
  if (bytes.byteLength % 12 || bytes.byteLength > 12 * 250) return null; const b = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), out = []; for (let o = 0; o < bytes.byteLength; o += 12) { const f = b.getUint8(o + 1), kind = KIND[f & 3], st = DOES[f >> 2 & 7], face = f >> 5 & 3; if (!kind || !st || face > 2) return null; out.push({ id: b.getUint8(o), kind, st, face, look: b.getUint8(o + 2), x: b.getInt16(o + 3) / 100 + X, z: b.getInt16(o + 5) / 100 + Z, yaw: b.getUint8(o + 7) / 255 * 2 * PI - PI, speed: b.getUint8(o + 8) / 40, t: b.getUint8(o + 9) / 25, hp: b.getUint8(o + 10) / 255 }); } return out;
}
