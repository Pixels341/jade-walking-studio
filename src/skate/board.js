// How a skateboard rolls: pushing, carving, up the curve of a ramp and into the air, jumps with turns, sliding along rails and edges, and falling off.
// Pure maths. The ground is a function (x, z) -> { y, n: [x, y, z], soft: 0 smooth to 1 grass }. One point stands for board and rider.
import { Vector3 } from 'three';

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), { abs, atan2, cos, exp, hypot, max, min, sign, sin, PI } = Math, clamp = (x, a, b) => min(b, max(a, x)), near = (a) => atan2(sin(a), cos(a));
export const G = 9.4, FEEL = { push: 5.4, sprint: 7.6, cap: 6.6, most: 9.2, stop: 5.5, pop: 3.1, charge: 1.75, leave: 2.1, spin: 6.0, step: .14, hard: 9.6 };
export const FLIPS = { kick: { t: .46, name: 'Kickflip', points: 300 }, shove: { t: .42, name: 'Shove-it', points: 200 }, tre: { t: .58, name: '360 flip', points: 700 } };
const EPS = 1e-6;

export class Ride {
  /** ground: see above. rails: [{ a: {x, y, z}, b, kind, name }]. */
  constructor(ground, rails = []) { this.ground = ground; this.rails = rails.map((r) => { const a = V(r.a.x, r.a.y, r.a.z), b = V(r.b.x, r.b.y, r.b.z), d = b.clone().sub(a), l = d.length(); return { ...r, a, b, d: d.divideScalar(l), l }; }); this.p = V(); this.v = V(); this.n = V(0, 1, 0); this.f = V(0, 0, 1); this.events = []; this.start(V(), 0); }
  start(p, yaw, speed = 0) {
    this.p.copy(p); const g = this.ground(p.x, p.z); this.p.y = max(p.y, g.y); this.n.set(...g.n); this.f.set(sin(yaw), 0, cos(yaw)); this.flat(); this.s = speed; this.v.copy(this.f).multiplyScalar(speed); this.mode = this.p.y > g.y + .15 ? 'air' : 'ground'; Object.assign(this, { stance: 1, lead: 1, kick: 0, kicking: 0, t: 0, spun: 0, vert: null, flip: null, grab: 0, held: 0, rail: null, soft: g.soft ?? 0, off: 0, turnV: 0, last: 9, across: 0 }); this.events.length = 0;
  }
  say(what, more) { this.events.push({ what, ...more }); }
  /** The heading laid onto the surface. */
  flat() { this.f.addScaledVector(this.n, -this.f.dot(this.n)); if (this.f.lengthSq() < EPS) this.f.set(-this.n.y, this.n.x, 0); this.f.normalize(); }
  get yaw() { return atan2(this.f.x, this.f.z); }
  get speed() { return this.mode === 'ground' ? this.s : this.v.length(); }
  /** Goes on riding the other way: what was the tail is now the nose. */
  switch() { this.f.negate(); this.s = -this.s; this.stance *= -1; this.lead *= -1; }
  /** input: push, fast, brake, turn (1 left, -1 right), crouch, pop (0 to 1 once, or null), flip (kick, shove, tre or null), grab. */
  step(dt, input) {
    this.t += dt; this.last += dt; this.lead += clamp(1 - this.lead, -dt * 5, dt * 5); if (this.mode === 'ground') this.roll(dt, input); else if (this.mode === 'grind') this.slide(dt, input); else this.fly(dt, input); return this.mode;
  }
  // ---------------------------------------------------------------- wheels on the ground
  roll(dt, i) {
    const k = max(1, Math.ceil(abs(this.s) * dt / .035)), h = dt / k, v0 = abs(this.s), rate = (i.turn ?? 0) * (v0 < .6 ? 2.4 : clamp(3.0 - .13 * v0, 1.7, 3)) * (this.kicking ? .7 : 1); this.turnV += (rate - this.turnV) * (1 - exp(-dt * 10));
    // the foot pushes in strokes: off the board, along the ground, back up
    const level = this.n.y > .95; if ((i.push && level && !i.crouch && v0 < (i.fast ? FEEL.most : FEEL.cap)) || this.kick > 0) { const was = this.kick; this.kick += dt / (i.fast ? .74 : .92); this.kicking = 1; if (was < .2 && this.kick >= .2) this.say('push'); if (this.kick >= 1) this.kick = i.push && level && v0 < (i.fast ? FEEL.most : FEEL.cap) * .97 && !i.crouch ? .001 : 0; if (this.kick > .2 && this.kick < .56 && this.s >= -.3) { const cap = (i.fast ? FEEL.most : FEEL.cap) * (1 - .55 * this.soft); this.s += (i.fast ? FEEL.sprint : FEEL.push) * clamp((cap - this.s) * .8, 0, 1) * dt; } } else this.kicking = 0;
    for (let q = 0; q < k && this.mode === 'ground'; q++) {
      this.f.applyAxisAngle(this.n, this.turnV * h); this.flat(); this.s -= G * this.f.y * h; if (i.push && this.f.y * sign(this.s) < -.18) this.s += 1.5 * sign(this.s) * h; const drag = (.20 + .010 * this.s * this.s + (1.45 * this.soft + 3.2 * max(0, this.soft - 1)) * min(1, abs(this.s))) * h + (i.brake && this.s > 0 ? FEEL.stop * h : 0); this.s -= sign(this.s) * min(abs(this.s), drag * (abs(this.f.y) > .1 && !i.brake ? .5 : 1)); if (abs(this.s) < .05 && abs(this.f.y) < .02) { this.s = 0; continue; } if (this.s < -.45) this.switch();
      const to = this.p.clone().addScaledVector(this.f, this.s * h), g = this.ground(to.x, to.z), n = V(...g.n), away = this.f.dot(n) * sign(this.s), up = g.y - to.y; this.soft = g.soft ?? 0;
      if (up > FEEL.step && up > .6 * hypot(to.x - this.p.x, to.z - this.p.z) + .10 && this.n.y > .6) { this.bump(V(this.p.x - to.x, 0, this.p.z - to.z).normalize(), abs(this.s)); return; }
      const lip = this.n.y < .5 && this.f.y * this.s > .12 && !i.crouch && n.y > .9, free = away > 0 && (lip || abs(this.s) * away > FEEL.leave) && up < .02; if (free || up < -.13) { this.v.copy(this.f).multiplyScalar(this.s); this.p.copy(to); this.leap(i, free); return; }
      if (away < -.5) this.s *= .75; this.p.copy(to).setY(g.y); this.n.copy(n); this.flat();
    }
    this.v.copy(this.f).multiplyScalar(this.s); if (this.mode === 'ground' && i.pop !== null && i.pop !== undefined) this.pop(i.pop);
  }
  /** Over an edge: straight up over the curve of a ramp, or just off a step. */
  leap(i, free) {
    const steep = this.n.y < .52 && this.v.y > .1; if (steep) this.v.y = max(this.v.y, 1.5); this.mode = 'air'; this.air = 0; this.spun = 0; this.top = this.p.y; this.from = this.p.y; this.vert = null; if (steep) {
      const out = V(-this.n.x, 0, -this.n.z).normalize(), t = 2 * this.v.y / G, side = this.v.dot(V(-out.z, 0, out.x)), over = !!i.crouch; this.v.addScaledVector(out, -this.v.dot(out)); this.v.addScaledVector(out, (over ? 1.15 : -.42) / t); if (over) this.v.y = max(this.v.y, 2.6); else this.vert = { out, t, turn: (sign(i.turn) || sign(-side) || 1) * PI / max(.45, t * .92) }; this.say('lip', { over, high: this.v.y ** 2 / (2 * G) });
    } else if (free) this.say('launch');
  }
  /** The jump: the tail hits the ground and the board comes along. */
  pop(c) { const slope = this.n.y < .8, up = this.n.clone().add(V(0, slope ? 1.2 : .5, 0)).normalize(); this.v.copy(this.f).multiplyScalar(this.s).addScaledVector(up, FEEL.pop + FEEL.charge * clamp(c, 0, 1)); if (this.n.y < .75 && this.v.y > 0) { const out = V(-this.n.x, 0, -this.n.z).normalize(); this.v.addScaledVector(out, .5 - min(.5, this.v.dot(out))); } this.p.y += .03; this.mode = 'air'; this.air = 0; this.spun = 0; this.top = this.from = this.p.y; this.vert = null; this.kick = this.kicking = 0; this.say('pop'); }
  // ---------------------------------------------------------------- in the air
  fly(dt, i) {
    this.air += dt; const { v, p, n } = this; if (i.flip && !this.flip) { this.flip = { kind: i.flip, t: 0 }; this.say('flip', { kind: i.flip }); } if (this.flip) { this.flip.t += dt / FLIPS[this.flip.kind].t; if (this.flip.t >= 1) { this.say('caught', { kind: this.flip.kind }); this.flip = null; } } this.grab += ((i.grab && !this.flip ? 1 : 0) - this.grab) * (1 - exp(-dt * 12)); if (this.grab > .6) this.held = (this.held ?? 0) + dt; v.y -= G * dt; p.addScaledVector(v, dt); this.top = max(this.top, p.y);
    const g = this.ground(p.x, p.z), gn = V(...g.n), high = p.y - g.y, soon = v.y < 0 && high < max(.5, -v.y * .22), ease = 1 - exp(-dt * (soon ? 13 : this.vert ? .4 : 3.2)); n.lerp(soon ? gn : this.vert ? n : V(0, 1, 0), ease).normalize(); this.flat();
    // turns: with A and D; over a ramp half a turn comes by itself, so that you roll down forwards
    let w = (i.turn ?? 0) * FEEL.spin; if (soon && v.y < 0 && (this.vert ? high < .7 : high < .35)) w = 0; if (!w && this.vert) { const left = PI - abs(this.spun); w = left > .02 ? sign(this.vert.turn) * min(abs(this.vert.turn), left / dt) : 0; } if (!w && !this.vert && (soon || this.air > .12)) { const h = V(v.x, 0, v.z); if (h.lengthSq() > 1) { const l = V().crossVectors(n, this.f), side = h.dot(l), ahead = h.dot(this.f), off = atan2(side * sign(ahead || 1), abs(ahead)); w = clamp(off * 9, -5, 5); } } else if (this.vert && v.y < 0 && high < 1 && (!w || high < .7)) { const down = v.clone().addScaledVector(n, -v.dot(n)); if (down.lengthSq() > .05) { down.normalize(); const l = V().crossVectors(n, this.f), a = down.dot(this.f), off = atan2(down.dot(l) * sign(a || 1), abs(a)); w = clamp(off * 11, -8, 8); } }
    this.turnV = w; this.f.applyAxisAngle(n, w * dt); this.spun += w * dt; if (this.catch(i)) return; if (high <= 0) this.land(g, gn);
  }
  land(g, n) {
    const { v } = this, into = -v.dot(n), along = v.clone().addScaledVector(n, into), st = along.length(), tilt = this.n.dot(n); this.p.y = g.y; this.n.copy(n); this.flat(); const c = st > .01 ? along.dot(this.f) / st : 1, unfinished = this.flip && this.flip.t < .78; this.flip = null; this.soft = g.soft ?? 0; const air = this.air, spun = this.spun, held = this.held ?? 0; this.held = 0; this.grab = 0;
    if (into > FEEL.hard || unfinished || tilt < .5 || (st > 2.6 && abs(c) < .30)) { this.fall(unfinished ? 'flip' : into > FEEL.hard ? 'hard' : 'side', along); return; }
    if (st > .8) this.f.copy(along).divideScalar(st).multiplyScalar(sign(c) || 1); this.mode = 'ground'; this.s = st * (sign(c) || 1) * (1 - .04 * clamp(into / 5, 0, 1)); this.vert = null; this.last = 0; this.say('land', { air, spun, held, into, high: this.top - this.from }); if (this.s < 0) this.switch();
  }
  // ---------------------------------------------------------------- along a rail
  catch(i) {
    const { p, v } = this; if (v.y > 1.2 || this.air < .10) return false; for (const r of this.rails) { if (r === this.left && this.air < .5) continue; const q = V(p.x - r.a.x, 0, p.z - r.a.z), flat = hypot(r.d.x, r.d.z), dx = r.d.x / flat, dz = r.d.z / flat, t = (q.x * dx + q.z * dz) / flat; if (t < .02 || t > r.l - .02) continue; const side = q.x * dz - q.z * dx, y = r.a.y + r.d.y * t, up = p.y - y; if (abs(side) > (r.kind === 'coping' ? .26 : .40) || up > (v.y < .3 ? .42 : .20) || up < -.30) continue; const s = v.x * dx + v.z * dz, all = hypot(v.x, v.z); if (abs(s) < 1.3 || abs(s) < all * (r.kind === 'coping' ? .72 : .5)) continue; if (this.flip && this.flip.t < .7) return false;
      this.flip = null; this.rail = r; this.at = t; this.sink = up; this.s = clamp(s / flat, -10, 10); this.mode = 'grind'; this.vert = null; const c = this.f.x * dx + this.f.z * dz; this.across = abs(c) < .80 ? sign(this.f.x * dz - this.f.z * dx) || 1 : 0; this.dirn = sign(c) || 1; this.rode = 0; this.n.set(0, 1, 0); this.grab = 0; this.say('grind', { name: this.across ? 'Boardslide' : '50-50', rail: r.name, air: this.air, spun: this.spun, held: this.held ?? 0 }); this.spun = 0; this.held = 0; void i; return true; } return false;
  }
  slide(dt, i) {
    const r = this.rail; this.rode += dt; this.s -= G * r.d.y * dt; this.s -= sign(this.s) * min(abs(this.s), .7 * dt); this.at += this.s * dt; this.p.copy(r.a).addScaledVector(r.d, this.at); this.sink *= exp(-dt * 13); this.p.y += .02 + this.sink; this.v.copy(r.d).multiplyScalar(this.s); const yaw = atan2(r.d.x, r.d.z) + (this.dirn < 0 ? PI : 0) + this.across * PI / 2, d = near(yaw - this.yaw), k = 1 - exp(-dt * 14), a = this.yaw + d * k; this.f.set(sin(a), 0, cos(a)); this.turnV = 0;
    const out = this.at < 0 || this.at > r.l || abs(this.s) < .35, up = i.pop !== null && i.pop !== undefined; if (!out && !up) return; this.left = r; this.rail = null; this.mode = 'air'; this.air = 0; this.spun = 0; this.top = this.from = this.p.y; this.v.y += up ? FEEL.pop + .5 * i.pop : .5; if (abs(this.s) < .35) { const side = V(r.d.z, 0, -r.d.x).normalize().multiplyScalar(r.kind === 'coping' ? 0 : .9); this.v.add(side); } this.across = 0; this.say('ungrind', { t: this.rode, name: r.name, pop: up });
  }
  // ---------------------------------------------------------------- going wrong
  /** Against something: slowly you stop, fast you fall. n: away from it. */
  bump(n, fast) { const head = max(0, -this.f.dot(n) * sign(this.s || 1)); if (fast * head > 3.4) { this.fall('wall', n.clone().multiplyScalar(1.2)); return; } this.say('bump', { fast }); if (head > .5) this.s *= -.22; else { const t = this.f.clone().addScaledVector(n, -this.f.dot(n)); if (t.lengthSq() > .01) this.f.copy(t.normalize()); this.s *= .85; } this.flat(); if (this.mode === 'air') { const into = this.v.dot(n); if (into < 0) this.v.addScaledVector(n, -1.3 * into); } if (this.s < 0) this.switch(); }
  fall(why, along) { this.mode = 'down'; this.v.copy(along); this.flip = null; this.say('fall', { why }); }
}
/** Points for a row of tricks: they count together until you simply roll again; every new one makes all of them worth more. */
export class Combo {
  constructor() { this.total = 0; this.best = 0; this.clear(); }
  clear() { this.list = []; this.points = 0; this.idle = 0; }
  add(name, points) { this.list.push(name); this.points += Math.round(points); this.idle = 0; }
  get worth() { return this.points * max(1, new Set(this.list).size); }
  /** On the ground: after a moment the row is over. Gives what it was worth, or 0. */
  rest(dt, long = .55) { if (!this.list.length) return 0; this.idle += dt; if (this.idle < long) return 0; const w = this.worth; this.total += w; this.best = max(this.best, w); this.clear(); return w; }
  /** What a flight was worth. */
  flight({ air, spun, held = 0, high = 0 }, lip = false) { const half = Math.round(abs(spun) / PI), turns = lip ? half - 1 : half; if (held > .25) this.add('Grab', 150 + 300 * held); if (turns > 0) this.add(`${(lip ? half : turns) * 180}`, 150 * turns * turns + 50); if (lip ? high > .5 : air > .45) this.add(lip ? `Air ${(high * 3.28).toFixed(0)} ft` : 'Ollie', lip ? 120 * high : 100); }
}

