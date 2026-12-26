// Arcade car physics on a single-track model. Forward is +Z and the driver's left is +X, like Jade.
import { clamp, mix, smooth } from './map.js';
import { CARS } from './cars.js';
import { fly } from './flight.js';
import { heli } from './copter.js';

/** Drive modes: engine push, steering speed and grip. */
const MODE = [[1, 1, 1], [1.15, 1.18, 1.03], [.72, .88, .96]];

/** Help with steering. corner: more grip in corners, grass: how much less slippery grass is, soft: how gently a tap steers, from: speed (m/s) where holding the key starts to slow the car, slow: how hard (m/s²). */
export const HELP = { corner: .30, grass: .8, soft: .35, from: 11, slow: 4.5 };

/** A bike turns because it leans. most: how far it leans over (radians) at these speeds (m/s), quick: how fast it tips over, slower at speed (heavy), rate: never faster than this (rad/s), flick: how far the bars first turn the other way, bars: how fast they turn at walking pace. */
export const LEAN = { most: [[3, .34], [6, .60], [10, .78], [16, .87]], quick: 11, heavy: .76, rate: 3.6, flick: .020, bars: 7 };
const leanMost = (v) => { const L = LEAN.most; if (v <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (v < L[i][0]) return mix(L[i - 1][1], L[i][1], (v - L[i - 1][0]) / (L[i][0] - L[i - 1][0])); return L.at(-1)[1]; };

/** From this speed (m/s) the steel car gathers its charge and speeds up only this fast (m/s²). */
export const BUILD = { from: 83 / 2.23694, pace: 1.0 };

export class Car {
  constructor(map, start, spec = CARS[0]) { this.map = map; this.start = start; this.spec = spec; this.others = []; /** Vehicles that stand around. */ this.parked = []; this.reset(); }
  reset(at = this.start) {
    Object.assign(this, { x: at.x, z: at.z, yaw: at.yaw, vx: 0, vz: 0, steer: 0, turn: 0, spin: [0, 0, 0, 0], gas: 0, brake: 0, hand: 0, slip: 0, roll: 0, rollRate: 0, bars: 0, pitch: 0, pitchRate: 0, bump: 0, bumpRate: 0, accel: 0, side: 0, hit: 0, reversing: false, flying: false, fold: 0, lift: 0, rise: 0, bank: 0, nose: 0, rotor: 0, whirl: 0, mud: 0, clear: true, landed: false, gone: false, goneFor: 0 });
    this.settle();
  }
  /** What it can do: as built, or as it was set up in the shop. */
  get feel() { const t = this.tuned; return t && t.of === this.spec ? t : this.spec.feel; }
  get forward() { return this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw); }
  get speed() { return Math.hypot(this.vx, this.vz); }
  /** Where a point given in the car's own frame is on the map. */
  at(side, ahead) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return [this.x + ahead * s + side * c, this.z + ahead * c - side * s]; }
  /** In the air, or on the way up or down. */
  get airborne() { return this.flying || this.lift > 0 || this.fold > 0; }
  /** Lifts off (cars that can) or starts to land. */
  takeOff() { if (!(this.spec.flies || this.spec.copter) || this.flying) return false; if (!this.airborne) { this.ground(); this.high = this.floor; } this.flying = true; return true; }
  land() { this.flying = false; }
  /** Standing on the ground at once, wherever it was. */
  drop() { Object.assign(this, { flying: false, fold: 0, lift: 0, rise: 0, bank: 0, nose: 0, whirl: 0, vx: 0, vz: 0, landed: false }); this.settle(); }
  /** Leaves the present: nothing moves it or bumps into it until it arrives again, in the same place and a little slower. */
  vanish() { this.keep = [this.vx, this.vz]; this.vx = this.vz = this.gas = this.brake = this.hit = this.rise = 0; this.gone = true; this.goneFor = 0; }
  arrive() { if (!this.gone) return; this.gone = false; [this.vx, this.vz] = this.keep.map((v) => v * .8); }
  /** Height of the ground under the car. */
  ground() { this.settle(); return this.floor; }
  /** Rests the four wheels on the ground, or holds the car above it. */
  settle() {
    const { wheelbase: WHEELBASE, track: TRACK } = this.spec, h = [[TRACK, WHEELBASE / 2], [-TRACK, WHEELBASE / 2], [TRACK, -WHEELBASE / 2], [-TRACK, -WHEELBASE / 2]].map(([a, b]) => this.map.height(...this.at(a, b)));
    this.y = this.floor = (h[0] + h[1] + h[2] + h[3]) / 4;
    this.slopeAhead = (h[0] + h[1] - h[2] - h[3]) / 2 / WHEELBASE;
    this.slopeSide = (h[0] + h[2] - h[1] - h[3]) / 2 / (2 * TRACK);
    this.wheelLift = h.map((v, i) => clamp(v - (this.y + (i < 2 ? 1 : -1) * this.slopeAhead * WHEELBASE / 2 + (i % 2 ? -1 : 1) * this.slopeSide * TRACK), -.08, .08));
    if (this.lift > 0) { const k = 1 - Math.min(1, this.lift / 1.2); this.y += this.lift; this.slopeAhead *= k; this.slopeSide *= k; this.wheelLift = this.wheelLift.map((v) => v * k); }
  }
  /** drive: -1..1 (S to W), steer: -1..1 (right to left), hand: 0/1 */
  step(dt, input) { if (!(dt > 0) || this.gone) return; const n = Math.max(1, Math.ceil(dt * (this.rate ?? 120))); for (let i = 0; i < n; i++) if (this.spec.copter) { heli(this, dt / n, input); this.settle(); } else if (this.airborne) { fly(this, dt / n, input); this.settle(); } else this.sub(dt / n, input); }
  /** ease: 0..1, help for somebody with keys: a tap corrects a little, holding turns in properly, and the car slows down by itself when the corner is tighter than its speed allows. */
  sub(dt, { drive = 0, steer = 0, hand = 0, mode = 0, esc = 1, build = false, ease: help = 0 }) {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), { wheelbase: WHEELBASE, radius: WHEEL_R, half, bike } = this.spec, F = this.feel, all = F.drive === 'all', [M, Q, G] = MODE[mode], quick = F.quick * Q * dt;
    let f = this.vx * s + this.vz * c, l = this.vx * c - this.vz * s;
    const v = Math.abs(f), was = f, paved = this.map.paved(this.x, this.z), [front, rear] = this.inMud(), mud = this.mud = (front + rear) / 2, knob = F.knob ?? 0, corner = 1 + HELP.corner * help, grip = F.grip * G * corner * mix(mix(mix(.62, .84, knob), .88, HELP.grass * help) + (all ? .03 : 0), 1, paved) * (1 - mix(.58, .40, knob) * mud);
    // steering: quick to centre, slower lock at speed so a key press never spins the car
    this.turn += clamp(steer - this.turn, -quick * (steer * this.turn > 0 || !this.turn ? 2.6 : 4.4), quick * (steer * this.turn > 0 || !this.turn ? 2.6 : 4.4));
    const lock = Math.min(F.lock, Math.atan(WHEELBASE * grip * (F.drive === 'front' && this.gas > .5 ? .84 : .92) / Math.max(1, v * v)));
    const soft = help * clamp((v - 5) / 12, 0, 1) * HELP.soft, held = Math.abs(this.turn), wheel = this.turn * mix(1, held, soft);
    let lean = null; if (bike) lean = this.tip(dt, f, wheel * lock); else this.steer += (wheel * lock - this.steer) * (1 - Math.exp(-dt * 16));
    let gas = 0, brake = 0, a = 0; const tight = help * clamp((held - .75) / .25, 0, 1) * clamp((v - HELP.from) / 9, 0, 1) * (hand ? 0 : bike ? .5 : 1);
    if (drive > 0) f < -.35 ? brake = drive : gas = drive;
    else if (drive < 0) f > .35 ? brake = -drive : gas = drive;
    if (gas > 0) a += gas * (1 - tight) * Math.min(F.push * mix(mix(all ? .90 : .72, .92, knob), 1, paved), F.power / Math.max(1, v)) * M * clamp((F.top - f) / .8, 0, 1);
    if (gas < 0) { const back = F.back ?? 9.5; a += gas * (F.back ? 5.2 : 4.2) * clamp((back + f) / Math.min(3, back * .6), 0, 1); }
    // in mud the driven wheels find little to push against: what is too much makes them spin
    const low = Math.min(mix(all ? 4.3 : 3.3, 5.6, knob), F.push * mix(all ? .77 : .61, .83, knob)), bite = low * (60 / low) ** (1 - clamp(all ? mud : F.drive === 'front' ? front : rear, 0, 1)) * (esc ? 1 : .86), extra = Math.max(0, Math.abs(a) - bite); a = clamp(a, -bite, bite); this.whirl += (Math.min(17, extra ? 3 + extra * 3 * (esc ? .8 : 1.15) : 0) * Math.sign(gas || 1) - this.whirl) * (1 - Math.exp(-dt * (extra ? 5 : 9)));
    a -= this.map && 9.81 * .8 * this.slopeAhead;
    const drag = .16 + F.drag * v * v + mix(mix(1.5, .6, knob), 0, paved) * Math.min(1, v / 6) + mud * (.35 + Math.min(2.6, v * .10)) * mix(1, .7, knob) + (gas ? 0 : .75) + tight * HELP.slow + brake * F.brake * mix(mix(.80, .92, knob), 1, paved) + (hand ? 5.2 : 0);
    if (build && f > BUILD.from) a = Math.min(a, drag + BUILD.pace);              // the charge builds up between 83 and 88 mph
    f += a * dt;
    const stop = drag * dt;
    f = Math.abs(f) <= stop && !gas ? 0 : f - Math.sign(f) * Math.min(stop, Math.abs(f));
    if (!gas && !drive && v < .25 && Math.abs(f) < .25) f = 0;                 // parks itself, even on a slope
    this.reversing = f < -.2 || (gas < 0 && f <= .2);
    // tyres pull the sideways slide back to zero; the handbrake lets the rear go
    const loose = !esc && F.drive !== 'front' && gas > .5 && v > 5 && Math.abs(this.turn) > .35, hold = hand && v > 3 ? .24 : loose ? (all ? .62 : .46) : 1, rate = (lean ?? f * Math.tan(this.steer) / WHEELBASE) * (hold < 1 ? 1.42 : 1), drift = bike ? rate * WHEELBASE / 2 : 0;      // a bike follows its back wheel, so its middle swings along the outside
    const d = rate * dt; this.yaw += d;
    const s2 = Math.sin(this.yaw), c2 = Math.cos(this.yaw), wx = f * s + l * c, wz = f * c - l * s;
    let f2 = wx * s2 + wz * c2, l2 = wx * c2 - wz * s2;
    const side = 1.12 * hold * (1 - .45 * Math.min(1, Math.abs(this.whirl) / 9)), pull = clamp((drift - l2) * 14, -grip * side, grip * side); l2 = Math.abs(drift - l2) < Math.abs(pull * dt) ? drift : l2 + pull * dt;
    if (hold === 1) f2 = Math.sign(f2 || 1) * Math.max(0, Math.abs(f2));
    this.slip = l2 - drift;
    this.vx = f2 * s2 + l2 * c2; this.vz = f2 * c2 - l2 * s2;
    const nx = this.x + this.vx * dt, nz = this.z + this.vz * dt;
    // a wall at the shore and the edge, but the way back out is always open
    if ([half[1] - .22, .22 - half[1], 0].some((q) => { const to = this.map.beyond(nx + q * s2, nz + q * c2); return to > 0 && to >= this.map.beyond(this.x + q * s2, this.z + q * c2); })) { this.vx *= -.25; this.vz *= -.25; this.hit = Math.max(this.hit, this.speed); const out = (x, z) => this.map.beyond(x, z), gx = out(this.x + .3, this.z) - out(this.x - .3, this.z), gz = out(this.x, this.z + .3) - out(this.x, this.z - .3), g = Math.hypot(gx, gz); if (g > 1e-4 && (gas || brake)) { this.x -= gx / g * .006; this.z -= gz / g * .006; } }
    else { this.x = nx; this.z = nz; }
    this.collide(); if (this.others.length || this.parked.length) this.bumpCars(); this.settle();
    // body movement on its springs
    const now = this.forward, along = clamp((now - was) / dt, -13, 13), across = clamp(now * rate, -12, 12);
    this.accel += (along - this.accel) * (1 - Math.exp(-dt * 9)); this.side += (across - this.side) * (1 - Math.exp(-dt * 10));
    const spring = (x, r, goal, k, z) => { r += ((goal - x) * k * k - 2 * z * k * r) * dt; return [x + r * dt, r]; };
    if (!bike) [this.roll, this.rollRate] = spring(this.roll, this.rollRate, F.roll * this.side, 10.5 * F.hard, F.calm);
    [this.pitch, this.pitchRate] = spring(this.pitch, this.pitchRate, -F.pitch * this.accel, 9.5 * F.hard, F.calm);
    this.shake = (this.shake || 0) + v * dt;
    const rough = Math.min(1, v / 9) * mix(.011, .0016, paved) * (Math.sin(this.shake * 2.3) + .7 * Math.sin(this.shake * 5.1 + 1));
    [this.bump, this.bumpRate] = spring(this.bump, this.bumpRate, rough, 13 * F.hard, .8 * F.calm);
    this.spin = this.spin.map((w, i) => (w + (hand && i > 1 && v > 1 ? 0 : (now + (i > 1 ? this.whirl : 0)) / WHEEL_R * dt)) % (2 * Math.PI));
    const ease = 1 - Math.exp(-dt * 12); this.gas += (Math.abs(gas) - this.gas) * ease; this.brake += (Math.max(brake, hand * .6) - this.brake) * ease; this.hand = hand;
    this.hit *= Math.exp(-dt * 5);
  }
  /** Tips a bike over towards the corner and returns how fast it turns (rad/s). At walking pace the handlebars do the turning, faster than that the lean does. to: the wanted steering angle. */
  tip(dt, f, to) {
    const w = this.spec.wheelbase, v = Math.abs(f), k = f > 0 ? smooth(2, 6, v) : 0, most = leanMost(v), goal = -clamp(Math.atan(v * v * Math.tan(to) / w / 9.81), -most, most), q = LEAN.quick * mix(1, LEAN.heavy, clamp((v - 9) / 20, 0, 1));
    this.rollRate = clamp(this.rollRate + ((goal - this.roll) * q * q - 2 * q * this.rollRate) * dt, -LEAN.rate, LEAN.rate); this.roll += this.rollRate * dt; this.bars += (to - this.bars) * (1 - Math.exp(-dt * LEAN.bars));
    const rate = mix(f * Math.tan(this.bars) / w, 9.81 * Math.tan(-this.roll) / Math.max(v, 2), k); this.steer = mix(this.bars, Math.atan(rate * w / Math.max(v, 2)), k) + LEAN.flick * this.rollRate * k; return rate;
  }
  /** How deep in mud the front and the rear wheels are, 0..1. */
  inMud() { if (this.map.course || !this.map.mud.pit(this.x, this.z)) { if (this.map.course || !this.map.mud.near(this.x, this.z)) return [0, 0]; } const { wheelbase: w, track: t } = this.spec, at = (a, b) => this.map.muddy(...this.at(a, b)); return [(at(t, w / 2) + at(-t, w / 2)) / 2, (at(t, -w / 2) + at(-t, -w / 2)) / 2]; }
  collide() {
    for (const [ahead, r] of this.spec.circles) {
      const [px, pz] = this.at(0, ahead), w = this.map.wall?.(px, pz, r); if (w && this.lift < 1.2) this.push(w.nx, w.nz, w.over, ahead, .985);
      for (const o of this.map.near(px, pz)) {
        if (this.lift > .5 && this.y > (o.top ?? 1e9)) continue;                  // over the top of it
        const crown = this.lift > 1.2 ? o.crown ?? 0 : 0, dx = px - o.x, dz = pz - o.z, d = Math.hypot(dx, dz), over = r + o.r + crown - d;
        if (over <= 0 || d < 1e-6) continue;
        const nx = dx / d, nz = dz / d; this.x += nx * over; this.z += nz * over;
        const into = this.vx * nx + this.vz * nz;
        if (into < 0) { this.vx -= 1.18 * into * nx; this.vz -= 1.18 * into * nz; this.hit = Math.max(this.hit, -into); const side = nx * Math.cos(this.yaw) - nz * Math.sin(this.yaw); this.yaw += clamp(-into * .004 * side * Math.sign(ahead), -.05, .05); }
      }
    }
  }
  /** Something hard is in the way: n points out of it. slide: how much of the speed along it stays. */
  push(nx, nz, over, ahead, slide = 1) { this.x += nx * over; this.z += nz * over; const into = this.vx * nx + this.vz * nz; if (into >= 0) return; this.vx -= 1.18 * into * nx; this.vz -= 1.18 * into * nz; if (into < -1) { this.vx *= slide; this.vz *= slide; } this.hit = Math.max(this.hit, -into); const side = nx * Math.cos(this.yaw) - nz * Math.sin(this.yaw); this.yaw += clamp(-into * .006 * side * Math.sign(ahead), -.05, .05); }
  /** Bumps off other cars. Each computer moves only its own car, so this one takes its share of the push. */
  bumpCars() {
    for (const o of this.parked.length ? [...this.others, ...this.parked] : this.others) if (!o.gone && Math.abs(this.y - o.y) < 1.5 && Math.abs(this.x - o.x) + Math.abs(this.z - o.z) < 8.5) for (const [ahead, r] of this.spec.circles) for (const [b, q] of o.spec.circles) {
      const [px, pz] = this.at(0, ahead), [ox, oz] = o.at(0, b), dx = px - ox, dz = pz - oz, d = Math.hypot(dx, dz), over = r + q - d; if (over <= 0 || d < 1e-6) continue;
      const nx = dx / d, nz = dz / d, into = (this.vx - o.vx) * nx + (this.vz - o.vz) * nz, him = o.feel?.mass ?? 1500, share = this.parked.includes(o) ? 1 : him / (this.feel.mass + him); this.x += nx * over * share; this.z += nz * over * share;
      if (into < 0) { const hard = 1.24 * share; this.vx -= hard * into * nx; this.vz -= hard * into * nz; this.hit = Math.max(this.hit, -into); const side = nx * Math.cos(this.yaw) - nz * Math.sin(this.yaw); this.yaw += clamp(-into * .006 * share * side * Math.sign(ahead), -.03, .03); }
    }
  }
  /** Keeps a walking person out of the bodywork. */
  pushOut(p, pad = .30) {
    if (this.lift > 1.9 || this.gone) return false;
    const dx = p.x - this.x, dz = p.z - this.z, s = Math.sin(this.yaw), c = Math.cos(this.yaw), a = dx * s + dz * c, l = dx * c - dz * s, A = this.spec.half[1] + pad, L = this.spec.half[0] + pad;
    if (Math.abs(a) >= A || Math.abs(l) >= L) return false;
    const ea = A - Math.abs(a), el = L - Math.abs(l), na = ea < el ? Math.sign(a || 1) * A : a, nl = ea < el ? l : Math.sign(l || 1) * L;
    p.x = this.x + na * s + nl * c; p.z = this.z + na * c - nl * s; return true;
  }
}
