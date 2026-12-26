// What all games in the arcade share: whose side is whose, moving the player's body from place to place, and the poses.
import { Vector3 as V } from 'three';
import { FLOOR } from './hall.js';

const { sin, cos, atan2, hypot, min, max, PI, abs } = Math; export const clamp = (x, a, b) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k, near = (a) => atan2(sin(a), cos(a)), ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
/** The heading of somebody who looks along (da, db) in the frame of the building. */
export const heading = (da, db) => atan2(db, -da);
export const STAND = .955;

export class Game {
  /** me: 0 or 1, my side; -1: only watching the other player. */
  constructor(A, st, me, seed, together) { this.A = A; this.d = A.drive; this.st = st; this.me = me; this.seed = seed; this.together = together; this.root = null; this.time = 0; this.first = 0; const mine = this.d.who, other = this.d.other ?? 'Player 2', b = other === mine ? other + ' 2' : other; this.names = me < 0 ? [b, 'Computer'] : together ? (me ? [b, mine] : [mine, b]) : [mine, 'Computer']; }
  get show() { return this.A.show; }
  get plan() { return this.show.plan; }
  /** I decide what happens on this side: my own, and the computer's when I am alone. */
  rules(side) { return this.me >= 0 && (this.together ? side === this.me : true); }
  /** The computer plays this side. */
  robot(side) { return this.me === 0 && !this.together && side === 1; }
  on(...k) { return k.some((x) => this.A.keys.has(x)) ? 1 : 0; }
  send(m) { if (this.me >= 0) this.A.tell({ do: 'g', st: this.st.id, of: this.seed, ...m }); }
  sound(name, power, a, b) { const L = this.A.lot; if (L) this.A.v.sound(name, L, power, a, b); }
  /** A sound that goes on while something moves; has to be said again every frame. */
  hum(kind, level, a, b, bright = 1) { const L = this.A.lot; if (!L || level < .004) return; const q = L.spot(a, b, 1.6), c = this.d.stage.camera.position, far = hypot(q.x - c.x, q.y - c.y, q.z - c.z); this.A.hum.set(kind, level / (1 + far * far / 50), bright); }
  /** The sound a game begins with; a new round opens twice within a moment, that is heard once. */
  hello(...L) { const t = performance.now(); if (this.me < 0 || t - (this.A.helloAt ?? -9e3) < 400) return; this.A.helloAt = t; for (const [name, power, a, b, late] of L) if (late) setTimeout(() => { if (this.A.mine?.st === this.st) this.sound(name, power, a, b); }, late); else this.sound(name, power, a, b); }
  /** Only for whoever plays here: a knock, a jump closer, a big word. */
  shake(k) { if (this.me >= 0) this.A.lens.shake(k); }
  kick(deg) { if (this.me >= 0) this.A.lens.kick(deg); }
  pop(text, colour = '#ffe27a', small = false) { if (this.me >= 0) this.A.pop(text, colour, small); }
  get life() { return this.show?.life; }
  /** The first moments, until somebody uses the mouse or a key: time to look around. */
  opening(sec) { return this.me >= 0 && !this.touched && this.time < sec; }
  touch(far = 99) { if (this.time > .5 && (this.felt = (this.felt ?? 0) + far) > 60) this.touched = true; }
  spot(a, h, b) { const q = this.A.lot.spot(a, b, h); return new V(q.x, q.y, q.z); }
  down() {} up() {} move() {} heard() {} end() {} idle() {}
  /** Where to stand after the game: along the front, towards the road, heading. */
  out() { const r = this.root ?? { a: 0, b: -3, yaw: 0 }; return [r.a, r.b, r.yaw]; }

  // ---------------------------------------------------------------- the body
  /** Walks to a place in small steps. quick: at once. */
  walk(dt, a, b, yaw, { quick = false, speed = 1.7 } = {}) {
    if (!this.root || quick) this.root = { a, b, yaw, step: 0, go: 0, da: 0, db: 1 }; const r = this.root, da = a - r.a, db = b - r.b, far = hypot(da, db), v = min(speed, far * 5), was = r.go; if (far > 1e-4) { const s = min(far, v * dt); r.a += da / far * s; r.b += db / far * s; if (far > .02) { r.da = da / far; r.db = db / far; } } const turn = near(yaw - r.yaw); r.yaw = near(r.yaw + turn * (1 - Math.exp(-dt * 8))); r.go += (clamp((v + abs(turn) * .5) / 1.1, 0, 1) - was) * (1 - Math.exp(-dt * 12)); r.step += dt * (5 + 4 * r.go) * (r.go > .03 ? 1 : 0); if (r.go > .3) this.tread(.16 + .12 * r.go); this.put(); return far;
  }
  /** A step on the floor whenever a foot comes down. */
  tread(power) { const n = Math.floor(this.root.step / PI); if (n !== this.foot) { if (this.foot !== undefined && this.me >= 0) this.footfall(power); this.foot = n; } }
  footfall(power) { this.sound('bowlstep', power, this.root.a, this.root.b); }
  put() { const r = this.root, o = this.d.walk.root; o.position.copy(this.A.lot.spot(r.a, r.b, FLOOR)); o.rotation.set(0, r.yaw, 0); o.updateMatrixWorld(true); }
  /** A point of the building seen from the person: x to the left, y up, z forward. */
  mine(a, h, b) { return this.d.walk.root.worldToLocal(this.spot(a, h, b)); }
  /** o: { hips, pelvis, torso, neck, head, left, right, l, r }; l and r: { p, along, thumb, curl } or null for an arm that hangs. */
  body(dt, o, body, status, live) {
    const { walk, seat } = this.d, r = this.root; walk.stance.advance(dt, status, { weight: 0, run: 0 }); const breath = sin(walk.stance.breathPhase), t = walk.stance.t ?? 0, none = { p: new V(), along: new V(0, 0, 1), thumb: new V(0, 1, 0), curl: 0 }, foot = (F, s) => { const k = r.go, w = r.step + (s > 0 ? 0 : PI), fx = this.dir(r.da, r.db); return [F[0] + fx[0] * sin(w) * .15 * k, F[1] + max(0, cos(w)) * .07 * k, F[2] + fx[1] * sin(w) * .15 * k, (F[3] ?? 0) + max(0, cos(w)) * .25 * k, F[4] ?? s * .10]; };
    seat.car = { hip: new V(0, .5, 0), spots: [o.l ?? none, o.r ?? none] }; seat.solve({ hips: [o.hips[0], o.hips[1] + .0012 * breath - .012 * r.go * abs(sin(r.step)), o.hips[2]], pelvis: o.pelvis ?? [0, 0, 0], torso: [(o.torso?.[0] ?? 0) + .012 * breath, (o.torso?.[1] ?? 0) + .012 * sin(t * .5), o.torso?.[2] ?? 0], neck: o.neck ?? [0, 0, 0], head: o.head ?? [0, 0, 0], left: foot(o.left ?? [.095, 0, .02], 1), right: foot(o.right ?? [-.095, 0, -.02], -1), hands: [[o.l ? 'spot' : 'free', o.l ? 'spot' : 'free', 1], [o.r ? 'spot' : 'free', o.r ? 'spot' : 'free', 1]], turn: 0, door: 0, breath, seat: 0, ...(o.poles && { poles: o.poles }) }, body.deltas, body.offset, live && (status.face || status.body));
  }
  /** A direction in the building as left and forward of the person. */
  dir(da, db) { const y = this.root.yaw, x = db, z = -da; return [x * cos(y) - z * sin(y), x * sin(y) + z * cos(y)]; }
  /** Waiting: the weight on one leg, looking at (a, b). */
  rest(a, h, b) { const p = this.mine(a, h, b), yaw = clamp(atan2(p.x, max(.1, p.z)), -1, 1), pitch = clamp(atan2(1.5 - p.y, hypot(p.x, p.z)), -.4, .6), s = sin(this.time * .35); return { hips: [.018 * s, STAND, 0], pelvis: [0, 0, .02 * s], torso: [.02, yaw * .15, -.015 * s], neck: [pitch * .4, yaw * .4, 0], head: [pitch * .9, yaw * .85, 0], left: [.10, 0, .03], right: [-.105, 0, -.02] }; }
}
