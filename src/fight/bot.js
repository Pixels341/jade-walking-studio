// A computer opponent: looks around, finds weapons, walks round walls, takes aim like a person does, and can be hit like one.
import * as THREE from 'three';
import { clamp } from '../drive/map.js';
import { GUNS } from '../guns/hold.js';
import { Body } from '../play/body.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), near = (a) => Math.atan2(Math.sin(a), Math.cos(a)), some = (a, b) => a + Math.random() * (b - a), WEAPONS = ['goshawk', 'nightjar', 'talon'];
/** react: seconds until they shoot at somebody new. err: how far off the aim is, radians. calm: seconds until it settles. see: metres. harm: how much a hit does to you. */
export const SKILL = {
  easy: { name: 'Easy', react: 1.05, err: .075, calm: 1.9, see: 48, turn: 4.5, burst: [2, 5], pause: [.8, 1.6], harm: .42, step: .45 },
  medium: { name: 'Medium', react: .62, err: .050, calm: 1.4, see: 60, turn: 7, burst: [3, 7], pause: [.5, 1.1], harm: .62, step: .8 },
  hard: { name: 'Hard', react: .34, err: .030, calm: .9, see: 78, turn: 10, burst: [4, 10], pause: [.25, .65], harm: .85, step: 1 },
};
export const KEEP = { goshawk: 20, nightjar: 10, talon: 0 };

export class Bot {
  constructor(fight, { id, name, set, hair, cloth, skill = 'medium', team = 0 }) {
    Object.assign(this, { fight, id, name, team, kind: 'bot', skill: SKILL[skill], kills: 0, deaths: 0, alive: true, loud: 0, net: null }); const { armed } = fight; this.body = new Body(set, fight.crew, { name, hair, cloth, say: (n) => armed.sounds(n, this.pos, .45), drop: (g, m) => armed.fx?.dropMag(g, m) }); this.arms = this.body.arm(); this.arms.cutting = () => this.cut(); this.target = { at: this.pos, spots: (n) => this.spots(n), yaw: () => this.body.yaw, hit: (n, part, dir, how) => fight.hit(this, fight.me, n, part, dir, how) };
  }
  get pos() { return this.body.root.position; }
  get tall() { return this.body.frame.headHeight * this.body.size; }
  head(v = V()) { return v.copy(this.pos).setY(this.pos.y + this.tall + .06); }
  chest(v = V()) { return v.copy(this.pos).setY(this.pos.y + this.tall * .80); }
  /** Where a joint is; roughly while nobody sees it. */
  spots(n) { if (this.body.root.visible) return this.body.joint(n); const r = this.body.frame.restPos(n); return r ? r.clone().multiplyScalar(this.body.size).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.body.yaw).add(this.pos) : null; }
  /** Fresh and at a place. */
  start({ x, z, yaw = 0 }, bag = {}) {
    const { map } = this.fight.drive; this.body.put(x, map.height(x, z), z, yaw); this.body.drift = null; Object.assign(this, { alive: true, health: 100, shield: 0, bag: { talon: true, ...bag }, foe: null, sure: -9, since: 0, late: 0, struck: null, path: null, goal: null, plan: 0, look: Math.random() * .2, face: yaw, pitch: 0, wob: Math.random() * 50, side: Math.random() < .5 ? 1 : -1, flip: 1, burst: 0, pause: 0, stuck: 0, was: V(x, 0, z), time: 0, loud: 0, speed: 0, blocked: 0, rest: 0, net: null, out: 0 }); this.body.hidden = false;
    const a = this.arms; a.clear(); for (const g of WEAPONS) { a.rounds[g] = GUNS[g].of; a.spare[g] = 0; } for (const g in bag) a.spare[g] = bag[g] === true ? 0 : bag[g]; a.take(this.best());
  }
  has(id) { return !!this.bag[id] && (id === 'talon' || this.arms.rounds[id] + this.arms.spare[id] > 0); }
  best() { return WEAPONS.find((g) => this.has(g)); }
  get ranged() { return this.has('goshawk') || this.has('nightjar'); }
  /** Rounds left for shooting. */
  get rounds() { return ['goshawk', 'nightjar'].reduce((n, g) => n + (this.bag[g] ? this.arms.rounds[g] + this.arms.spare[g] : 0), 0); }
  // ---------------------------------------------------------------- looking around
  watch() {
    const { fight: f, skill: s } = this, eye = this.head(), p = this.pos; let best = null, least = 1e9, far = 0; for (const t of f.foes(this)) {
      const dx = t.pos.x - p.x, dz = t.pos.z - p.z, d = Math.hypot(dx, dz), off = Math.abs(near(Math.atan2(dx, dz) - this.face)); if (d > s.see * (t.loud > 0 ? 1.25 : t.flat && t !== this.foe ? .42 : 1) || d < .01) continue; if (!(off < 1.15 || d < 4 || t === this.foe || this.struck === t || (t.loud > 0 && d < 60 && off < 2.4))) continue;
      const v = d * (t === this.foe ? .6 : 1) * (this.struck === t ? .6 : 1); if (v >= least || (!f.ground.sees(eye, t.chest()) && !f.ground.sees(eye, t.head()))) continue; best = t; least = v; far = d; }
    if (best) { if (best !== this.foe) { const again = best === this.old && this.time - this.sure < 2; this.foe = best; this.since = 0; this.late = again ? .1 : s.react * (.55 + far / 55) * some(.75, 1.3); this.burst = 0; } else if (this.time - this.sure > 1.2) { this.since = 0; this.late = s.react * .5; } this.old = best; this.sure = this.time; (this.last ??= V()).copy(best.pos); }
    else if (this.foe && (!this.foe.alive || this.time - this.sure > 7)) this.foe = null;
  }
  get sees() { return !!this.foe?.alive && this.time - this.sure < .34; }
  /** Somebody made a noise there. */
  hear(p, who) { if (!this.alive || who === this || this.fight.friends(this, who) || this.sees) return; const d = this.pos.distanceTo(p); if (d > 75) return; this.noise = { x: p.x, z: p.z, t: this.time }; if (d < 40 && Math.random() < .6) this.turnTo = { yaw: Math.atan2(p.x - this.pos.x, p.z - this.pos.z), t: some(.5, 1.4) }; }
  // ---------------------------------------------------------------- where to
  /** A new place to go. why: loot, zone, hunt, wander, job. */
  send(x, z, why, run = 1, item = null) { const p = this.pos; this.path = this.fight.ground.path(p.x, p.z, x, z); this.goal = { x, z, why, run, item }; this.plan = why === 'hunt' ? 1.4 : some(3, 5); if (!this.path) { this.goal = null; this.plan = some(.4, 1); } }
  decide() {
    const f = this.fight, p = this.pos, job = f.job?.(this); if (job) { if (!this.goal || this.goal.why !== 'job' || Math.hypot(this.goal.x - job.x, this.goal.z - job.z) > (job.near ?? 1.2) || !this.path) { if (Math.hypot(job.x - p.x, job.z - p.z) > (job.near ?? 1.2)) this.send(job.x, job.z, 'job', job.run ?? 1); else { this.goal = null; this.path = null; this.plan = .6; if (job.yaw !== undefined && !this.sees) this.turnTo = { yaw: job.yaw + some(-.5, .5), t: 1 }; } } else this.plan = 1; return; }
    const z = f.zone; if (z) { const n = z.next, d = Math.hypot(p.x - n.x, p.z - n.z); if (d > n.r * .92 && (z.moving || z.left < (d - n.r) / 4.6 + 9)) { if (this.goal?.why !== 'zone' || !this.path?.length || Math.hypot(this.goal.x - n.x, this.goal.z - n.z) > n.r) { const q = f.ground.pick(Math.random, n.x, n.z, n.r * .7); this.send(q?.x ?? n.x, q?.z ?? n.z, 'zone'); } return; } }
    const want = f.loot?.wish(this); if (want) { if (this.goal?.item !== want) this.send(want.x, want.z, 'loot', 1, want); return; }
    if (this.last && this.time - this.sure < 9 && this.health > 38 && this.ranged) { this.send(this.last.x + some(-2, 2), this.last.z + some(-2, 2), 'hunt', .5); return; }
    if (this.noise && this.time - this.noise.t < 5 && this.health > 55 && this.ranged && Math.random() < .22) { const n = this.noise; this.noise = null; this.send(n.x + some(-6, 6), n.z + some(-6, 6), 'hunt', .8); return; }
    if (this.goal?.why === 'wander' && this.path?.length) return; const c = z ? (z.left < 25 || z.moving ? z.next : z) : f.area, q = f.ground.pick(Math.random, c.x, c.z, c.r * .82); if (q) this.send(q.x, q.z, 'wander', Math.random() < .55 ? .85 : 0);
  }
  /** The direction to walk in, along the way that was found. */
  way() {
    const p = this.pos; while (this.path?.length) { const q = this.path[0], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < (this.path.length > 1 ? .8 : .45)) { this.path.shift(); continue; } return V(dx / d, 0, dz / d); } if (this.goal && this.path) { this.path = null; this.arrived(); } return null;
  }
  arrived() { const g = this.goal; this.goal = null; this.plan = Math.min(this.plan, g.why === 'wander' ? some(.3, 2.5) : .1); if (g.item) this.fight.loot?.reach(this, g.item); }
  // ---------------------------------------------------------------- every frame
  think(dt) {
    const { fight: f, skill: s, arms, body } = this, p = this.pos; this.time += dt; this.loud = Math.max(0, this.loud - dt); if (!this.alive) { this.lie(dt); return; } if ((this.look -= dt) <= 0) { this.look = some(.14, .24); this.watch(); } if (f.waiting) { this.act(dt, null, 0, this.face, null); return; }
    const foe = this.foe, sees = this.sees, best = this.best(); if (best !== arms.want && !(arms.reload > 0)) arms.take(best); const g = GUNS[arms.id ?? 'talon'], shoots = !g.melee; let go = null, run = 0, face = null, up = false, press = false; this.plan -= dt; if (this.turnTo && (this.turnTo.t -= dt) <= 0) this.turnTo = null; const busy = f.busy?.(this);
    if (foe?.alive && sees && !(f.rush?.(this) && Math.hypot(foe.pos.x - p.x, foe.pos.z - p.z) > 9)) {
      this.since += dt; const dx = foe.pos.x - p.x, dz = foe.pos.z - p.z, d = Math.hypot(dx, dz), to = V(dx / (d || 1), 0, dz / (d || 1));
      if (shoots) {
        // aim: the hand wanders, less the longer they have been at it, more when somebody is moving
        const aim = (this.high ? foe.head() : foe.chest()).sub(this.head()), t = this.time + this.wob, w = s.err * (.42 + 1.15 * Math.exp(-this.since / s.calm) + .13 * (foe.speed ?? 0) + .10 * this.speed), yaw = Math.atan2(aim.x, aim.z) + w * (Math.sin(t * 1.7) + .6 * Math.sin(t * 3.9 + 1)), pitch = Math.atan2(aim.y, Math.hypot(aim.x, aim.z)) + w * .55 * (Math.sin(t * 2.1 + 2) + .5 * Math.sin(t * 4.7)); this.toward(yaw, pitch, dt, s.turn); up = true; face = this.face;
        const want = KEEP[g.id], away = d > want * 1.6 ? 1 : d < want * .45 ? -1 : 0; if ((this.flip -= dt) <= 0) { this.flip = some(.7, 2); this.side = Math.random() < .25 ? 0 : -(this.side || (Math.random() < .5 ? 1 : -1)); } const q = V(to.z * this.side * s.step + to.x * away * .8, 0, -to.x * this.side * s.step + to.z * away * .8); if (q.lengthSq() > .04) { q.clampLength(0, 1); if (f.ground.free(p.x + q.x * 1.3, p.z + q.z * 1.3) && f.inside(p.x + q.x * 2, p.z + q.z * 2)) go = q; else { this.side = -this.side; } } if (this.goal && ['zone', 'job'].includes(this.goal.why) && !(busy > 0)) go = this.way() ?? go;
        const off = Math.abs(near(yaw - this.face)) + Math.abs(pitch - this.pitch); if (this.since > this.late && off < .16 && !(busy > 0)) { if (this.pause > 0) this.pause -= dt; else if (this.burst <= 0) { this.burst = Math.ceil(some(...s.burst) * (g.auto ? 1 : .6)); this.high = Math.random() < .16; } press = this.burst > 0 && this.pause <= 0; }
        if (arms.ready && !arms.loaded) { if (arms.spare[arms.id] > 0) arms.load(); }
      } else if (d < 11 || !this.goal) { if (this.path && this.goal?.why !== 'charge') this.path = null; const open = f.ground.clear(p.x, p.z, foe.pos.x, foe.pos.z); if (open) { go = to; this.path = null; } else { if (!this.path || this.plan <= 0) { this.send(foe.pos.x, foe.pos.z, 'charge'); this.plan = .8; } go = this.way(); } run = d > 2.4 ? 1 : 0; if (d < 1.4) go = null; this.toward(Math.atan2(dx, dz), 0, dt, s.turn * 1.4); if (d < 2.3) face = this.face; if (d < 1.95 && arms.ready && arms.cool <= 0 && this.since > this.late * .5) { arms.swing(); arms.cool += .5 / s.step; } }
      else { go = this.way(); run = 1; if (this.plan <= 0) this.decide(); }
    } else {
      if (this.plan <= 0 && !(busy > 0)) { this.plan = some(.8, 1.4); this.decide(); } go = busy > 0 ? null : this.way(); run = this.goal?.run ?? 0; if (shoots && arms.ready && arms.rounds[arms.id] < g.of * .45 && arms.spare[arms.id] > 0) arms.load();
      if (this.turnTo && !go) { this.toward(this.turnTo.yaw, 0, dt, s.turn * .6); face = this.face; } else if (go) { this.face = this.body.yaw; this.pitch *= Math.exp(-dt * 5); } else { this.toward(this.body.yaw + Math.sin(this.time * .7 + this.wob) * .5, 0, dt, 1.2); }
    }
    if (busy === 2) up = false; this.act(dt, go, run, face, up ? { up, press, yaw: this.face, pitch: this.pitch } : null); if (go && run > 0 || go) this.unstick(dt); else this.stuck = 0;
    if (press && this.alive) for (let n = 0; n < 2 && arms.ready && arms.loaded && arms.raise > .74 && arms.cool <= 0 && this.burst > 0; n++) { this.shoot(); if (!g.auto) arms.cool += some(.05, .22); if (--this.burst <= 0) this.pause = some(...s.pause); }
  }
  toward(yaw, pitch, dt, rate) { const d = near(yaw - this.face), k = 1 - Math.exp(-dt * rate * 1.5); this.face = near(this.face + clamp(d * k, -dt * rate, dt * rate)); this.pitch += (clamp(pitch, -1, .9) - this.pitch) * k; }
  /** Moves the body and keeps it on the ground, out of trunks, walls and other people. */
  act(dt, go, run, face, hands) {
    const f = this.fight, d = f.drive, p = this.pos, body = this.body, seen = body.apart ?? 60, detail = !body.root.visible ? .05 : seen < 9 ? 1 : seen < 34 ? .6 : .2; const x = p.x, z = p.z; this.did = { go, run, face, hands }; const r = body.step(dt, { go, run, face, hands: hands ?? { up: false, yaw: body.yaw, pitch: 0 }, detail });
    if (r) { for (const o of f.all) if (o !== this && o.alive) { const dx = p.x - o.pos.x, dz = p.z - o.pos.z, e = Math.hypot(dx, dz); if (e < .62 && e > .001) { const k = (.62 - e) * (o.kind === 'bot' ? .5 : 1) / e; p.x += dx * k; p.z += dz * k; } } if (!f.ground.free(p.x, p.z)) d.map.keepOut(p, .28); f.wall(p); for (const c of f.cars) c.pushOut?.(p); }
    const y = d.map.height(p.x, p.z); p.y += (y - p.y) * (1 - Math.exp(-dt * 16)); if (dt > 0) this.speed += (Math.hypot(p.x - x, p.z - z) / dt - this.speed) * (1 - Math.exp(-dt * 5));
  }
  unstick(dt) { this.stuck += dt; if (this.stuck < 1.1) return; this.stuck = 0; const p = this.pos, d = Math.hypot(p.x - this.was.x, p.z - this.was.z); this.was.set(p.x, 0, p.z); if (d < .35) { this.blocked++; const q = this.fight.ground.pick(Math.random, p.x, p.z, 4 + this.blocked * 2); if (q) this.path = this.fight.ground.path(p.x, p.z, q.x, q.z) ?? this.path; this.plan = .9; } else this.blocked = 0; }
  // ---------------------------------------------------------------- shooting and being hit
  shoot() {
    const { fight: f, arms } = this, g = arms.spec, wide = (g.spread[0] + (g.spread[1] - g.spread[0]) * .35 * (1 + this.speed * .25)) * Math.sqrt(Math.random()), a = Math.random() * 6.283, yaw = this.face + Math.cos(a) * wide, pitch = this.pitch + Math.sin(a) * wide, dir = V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)), h = f.trace(this.head(), dir, 180, this); if (h.who && f.friends(h.who, this)) { this.pause = .35; this.side = -this.side || 1; return; } arms.shot(); this.loud = 1.5; const from = arms.gun ? arms.spot(g.muzzle) : this.chest(); f.flash(this, from, h.point, h.kind); if (h.who) f.hit(h.who, this, g.harm[h.part === 'head' ? 1 : h.part === 'body' ? 0 : 2], h.part, dir, g.id); f.sound(from, this);
  }
  /** The end of a stroke with the knife. */
  cut() { const { fight: f } = this; if (!this.alive || !f.thinks) return; let best = null, least = 2.05; for (const t of f.foes(this)) { const dx = t.pos.x - this.pos.x, dz = t.pos.z - this.pos.z, d = Math.hypot(dx, dz); if (d < least && Math.abs(near(Math.atan2(dx, dz) - this.body.yaw)) < .95 && Math.abs(t.pos.y - this.pos.y) < 1.3) { best = t; least = d; } } if (!best) return; f.hit(best, this, 40, 'body', V(best.pos.x - this.pos.x, 0, best.pos.z - this.pos.z).normalize(), 'talon'); f.armed.sounds('stab', this.pos, .9); }
  hurt(n, part, dir, by, how) {
    if (!this.alive || !(n > 0)) return; if (this.shield > 0) { const k = Math.min(this.shield, n * .7); this.shield -= k; n -= k; } this.health -= n; this.rest = 6; const local = dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -this.body.yaw); this.body.fall.flinch(local, part === 'head' ? .20 : .12); if (by && by !== this) { this.struck = by; if (!this.sees) this.turnTo = { yaw: Math.atan2(by.pos.x - this.pos.x, by.pos.z - this.pos.z), t: 1.6 }; this.look = Math.min(this.look, .08); } this.fight.armed.sounds('hurt', this.pos, .55); if (this.health <= 0) this.fight.down(this, by, how);
  }
  /** Goes down. The rest is for the game to decide. */
  fall(lie = 1e9) { if (!this.alive) return; this.alive = false; this.deaths++; this.foe = this.goal = this.path = this.struck = null; const { armed } = this.fight, g = this.arms.gun; if (this.arms.id && g?.root.visible && armed.fx) armed.fx.toss(g.constructor ? this.fight.model(this.arms.id) : g.root, g.root.matrix, 7); this.arms.clear(); this.body.fall.drop(lie); armed.sounds('fall', this.pos, .6); }
  lie(dt) { const t = this.body.fall.t ?? 9; if (t < 1.6 || this.body.fall.rising) this.body.step(dt, { detail: this.body.root.visible ? 1 : .2 }); const y = this.fight.drive.map.height(this.pos.x, this.pos.z); this.pos.y += (y - this.pos.y) * (1 - Math.exp(-dt * 16)); }
  // ---------------------------------------------------------------- on the other player's computer
  /** What the host says about this one. */
  get said() { const d = this.did ?? {}, g = d.go, r = (v, k) => Math.round(v * k); return [r(this.pos.x, 20), r(this.pos.z, 20), r(near(d.face ?? this.body.yaw), 100), r(this.pitch, 100), g ? r(near(Math.atan2(g.x, g.z)), 30) : -999, g ? r(Math.min(1, Math.hypot(g.x, g.z)), 10) : 0, r(d.run ?? 0, 10), WEAPONS.indexOf(this.arms.want) + 1, (d.hands?.up ? 1 : 0) + (d.face !== null && d.face !== undefined ? 2 : 0) + (this.alive ? 4 : 0) + (this.arms.reload !== null ? 8 : 0) + (this.arms.strike !== null ? 16 : 0)]; }
  told(m) { if (!Array.isArray(m) || m.length < 9 || !m.every((v) => Number.isFinite(v) && Math.abs(v) < 1e5)) return; const n = this.net = { x: m[0] / 20, z: m[1] / 20, face: m[2] / 100, pitch: clamp(m[3] / 100, -1, 1), go: m[4] === -999 ? null : m[4] / 30, pace: clamp(m[5] / 10, 0, 1), run: clamp(m[6] / 10, 0, 1), gun: WEAPONS[m[7] - 1] ?? null, bits: m[8], age: 0 }; if (this.alive && this.arms.want !== n.gun) this.arms.take(n.gun); if (n.bits & 8 && this.arms.reload === null && this.arms.ready) { this.arms.rounds[n.gun] = 0; this.arms.spare[n.gun] = 99; this.arms.load(); } if (n.bits & 16 && this.arms.strike === null && this.arms.ready) this.arms.swing(); }
  follow(dt) {
    this.time += dt; this.loud = Math.max(0, this.loud - dt); const n = this.net; if (!this.alive) { if (n) { const k = 1 - Math.exp(-dt * 4); this.pos.x += (n.x - this.pos.x) * k; this.pos.z += (n.z - this.pos.z) * k; } this.lie(dt); return; } if (!n) { this.act(dt, null, 0, this.face, null); return; } n.age += dt; const p = this.pos, up = !!(n.bits & 1), go = n.go === null ? null : V(Math.sin(n.go) * n.pace, 0, Math.cos(n.go) * n.pace); this.toward(n.face, n.pitch, dt, 14); this.act(dt, go, n.run, n.bits & 2 ? this.face : null, up ? { up, press: false, yaw: this.face, pitch: this.pitch } : null);
    const dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz); if (d > 6) { p.x = n.x; p.z = n.z; } else if (n.age < .5) { const k = (1 - Math.exp(-dt * 5)) * (d > .15 ? 1 : .3); p.x += dx * k; p.z += dz * k; }
  }
  see(cam, frustum) { this.body.view(cam, frustum, 230); }
  dispose() { this.body.dispose(); }
}
