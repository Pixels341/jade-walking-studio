// On the ground: diving out of a run, lying down, the army crawl, rolling sideways, lying on the back, and getting up again.
// A pose is one row of numbers (see F), so that any two of them can be mixed. It works for all three people: lengths come from their own bones.
import { Euler, Quaternion as Q, Vector3 as V } from 'three';
import { alignQuat, clamp, lerp } from './math.js';
import { WALK_SPACE } from './streaming-room.js';
import { collarAngles, collarTurn, hinged, restLimbs } from './anatomy.mjs';

const PI = Math.PI, SIDES = ['left', 'right'], X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1), near = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const rot = (x, y = 0, z = 0) => new Q().setFromEuler(new Euler(x, y, z, 'YXZ')), about = (axis, a) => new Q().setFromAxisAngle(axis, a), smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, wave = (x) => x - Math.floor(x);
/** Seconds: in the air, until the dive has become a crawl, the dip before a dive out of standing, and back onto the feet. push: the arms pull at least once after landing. */
export const DIVE = { air: .60, all: 1.08, dip: .26, push: .75 }, RISE = 1.12, SINK = .66, CRAWL = { slow: .78, fast: 1.35, side: .38, back: .5 }, TURN = 4.7;
/** Half depth and half width of a body that rolls, metres. */
const THICK = { jade: [.112, .20], d: [.132, .245], pixels: [.115, .205], robin: [.115, .20] };
/* A pose: hips [right-left, up, ahead], turns [pitch, yaw, roll] of hips, chest and head; both feet [out, up, ahead, pitch, 1 = lies along the shin]; knees point to [out, up, ahead, 1 = on the ground];
   hands [out, up, ahead, 1 = flat on the ground]; elbows point to [out, up, ahead, 1 = on the ground]; how far the fingers are closed. Heights and lengths are for legs of .84 m. */
export const F = ({ hip = [0, .115, 0], hips = [1.54, 0, 0], chest = [1.2, 0, 0], head = [.35, 0, 0], feet, knees = [[1, -.2, .2, 1], [1, -.2, .2, 1]], hands, elbows = [[1, -.6, -.1, 1], [1, -.6, -.1, 1]], fist = .5 }) => [...hip, ...hips, ...chest, ...head, ...feet.flat(), ...knees.flat(), ...hands.flat(), ...elbows.flat(), fist];
export const mix = (a, b, k) => (k <= 0 ? a : k >= 1 ? b : a.map((x, i) => x + (b[i] - x) * k));
const AHEAD = [[.16, 0, 1, 0], [.16, 0, 1, 0]], OPEN = [[.8, -.7, -.5, 0], [.8, -.7, -.5, 0]], BACK = [.12, .105, -.80, 1.5, 1];
/** Without a run-up the legs have to give the push: a dip, arms back. */
const DIP = F({ hip: [0, .60, -.09], hips: [.66, 0, 0], chest: [.86, 0, 0], head: [.12, 0, 0], feet: [[.11, .10, .05, 0, 0], [.12, .125, -.12, .40, 0]], knees: AHEAD, hands: [[.30, .64, -.34, 0], [.30, .62, -.32, 0]], elbows: [[.7, .2, -1, 0], [.7, .2, -1, 0]], fist: .5 });
/** Out of a run, through the air, onto the chest. */
const DIVING = [
  [.10, F({ hip: [0, .80, 0], hips: [.45, 0, 0], chest: [.50, 0, 0], head: [.10, 0, 0], feet: [[.10, .12, -.10, .5, 0], [.11, .22, -.42, .9, 0]], knees: AHEAD, hands: [[.26, 1.12, .34, 0], [.26, 1.02, .30, 0]], elbows: OPEN, fist: .3 })],
  [.25, F({ hip: [0, .86, 0], hips: [1.02, 0, 0], chest: [1.02, 0, 0], head: [.40, 0, 0], feet: [[.10, .33, -.58, 1.5, .4], [.12, .42, -.40, 1.6, .5]], knees: AHEAD, hands: [[.21, 1.18, .74, 0], [.21, 1.10, .72, 0]], elbows: [[.8, -.5, 0, 0], [.8, -.5, 0, 0]], fist: .15 })],
  [.44, F({ hip: [0, .56, 0], hips: [1.50, 0, 0], chest: [1.40, 0, 0], head: [.72, 0, 0], feet: [[.10, .70, -.80, 1.5, 1], [.13, .60, -.78, 1.5, 1]], knees: [[.3, -1, 0, 0], [.3, -1, 0, 0]], hands: [[.21, .60, 1.0, 0], [.21, .54, 1.0, 0]], elbows: [[.9, -.4, 0, 0], [.9, -.4, 0, 0]], fist: .05 })],
  [.60, F({ hip: [0, .16, 0], hips: [1.62, 0, 0], chest: [1.26, 0, 0], head: [.62, 0, 0], feet: [[.11, .36, -.79, 1.5, 1], [.13, .28, -.80, 1.5, 1]], knees: [[.4, -1, 0, 0], [.4, -1, 0, 0]], hands: [[.25, .06, .84, 1], [.25, .06, .88, 1]], elbows: [[1, -.4, 0, .6], [1, -.4, 0, .6]], fist: .1 })],
  [.82, F({ hip: [0, .115, 0], hips: [1.53, 0, 0], chest: [1.30, 0, 0], head: [.55, 0, 0], feet: [[.13, .115, ...BACK.slice(2)], [.15, .12, ...BACK.slice(2)]], hands: [[.27, .05, .80, 1], [.27, .05, .82, 1]], elbows: [[1, -.4, 0, 1], [1, -.4, 0, 1]], fist: .2 })],
];
/** Back up: hands under the chest, one knee, one foot, the legs do the rest. */
const UPWARD = [
  [.24, F({ hip: [0, .21, -.10], hips: [1.40, 0, 0], chest: [1.02, 0, 0], head: [.36, 0, 0], feet: [[.12, .125, -.80, 1.5, .8], [.13, .125, -.74, 1.5, .8]], knees: [[.6, -.6, .3, .6], [.7, -.5, .3, .6]], hands: [[.25, .045, .34, 1], [.25, .045, .34, 1]], elbows: OPEN, fist: .05 })],
  [.52, F({ hip: [0, .45, -.24], hips: [1.02, 0, 0], chest: [.90, 0, 0], head: [.30, 0, 0], feet: [[.11, .135, -.56, 1.2, .2], [.14, .10, .06, 0, 0]], knees: AHEAD, hands: [[.22, .06, .34, 1], [.22, .20, .34, .4]], elbows: OPEN, fist: .15 })],
  [.80, F({ hip: [0, .68, -.09], hips: [.50, 0, 0], chest: [.56, 0, 0], head: [.22, 0, 0], feet: [[.10, .125, -.26, .55, 0], [.13, .10, .08, 0, 0]], knees: AHEAD, hands: [[.23, .50, .26, 0], [.23, .56, .24, 0]], elbows: OPEN, fist: .35 })],
];
/** Rolled up small: arms at the chest, legs together. On the back: everything loose. The ground is then on the other side, so up is down. */
const TUCK = F({ hip: [0, .115, 0], hips: [1.571, 0, 0], chest: [1.571, 0, 0], head: [1.50, 0, 0], feet: [[.055, .120, -.832, 1.5, 1], [.055, .120, -.832, 1.5, 1]], knees: [[.2, -1, 0, 0], [.2, -1, 0, 0]], hands: [[.075, .055, .40, 0], [.075, .055, .34, 0]], elbows: [[.75, .1, -1, 0], [.75, .1, -1, 0]], fist: .8 });
const LOOSE = F({ hip: [0, .115, 0], hips: [1.571, 0, 0], chest: [1.56, 0, 0], head: [1.60, 0, 0], feet: [[.15, .165, -.80, 1.50, 0], [.24, .165, -.60, 1.50, 0]], knees: [[.35, -1, 0, 0], [.5, -1, 0, 0]], hands: [[.40, .195, .02, 0], [.36, .19, .34, 0]], elbows: [[1, -.05, -.2, 0], [1, -.05, -.5, 0]], fist: .45 });
const LIMP = F({ hip: [0, .105, 0], hips: [1.57, 0, 0], chest: [1.55, 0, 0], head: [1.52, .95, 0], feet: [[.20, .10, -.80, 1.5, 1], [.16, .10, -.78, 1.5, 1]], hands: [[.40, .05, .42, .7], [.34, .05, -.02, .7]], elbows: [[1, -.3, .2, 1], [1, -.3, -.3, 1]], fist: .4 });
const along = (list, first, last, end, t) => { let a = [0, first], b = [end, last]; for (const k of list) { if (t >= k[0]) a = k; else { b = k; break; } } return b[0] <= a[0] ? b[1] : mix(a[1], b[1], smooth((t - a[0]) / (b[0] - a[0]))); };

export class Prone {
  constructor(walk) { this.walk = walk; this.say = null; this.ground = null; this.reset(); }
  reset() { this.phase = 'up'; this.t = 0; this.v = 0; this.cycle = 0; this.go = 0; this.pull = 1; this.roll = 0; this.spin = 0; this.tuck = 0; this.k = 0; this.low = 0; this.limp = 0; this.side = 0; this.look = 0; this.tilt = new Q(); this.hands = false; this.aim = 0; this.arrived = false; this.from = null; this.moved = 0; this.since = 9; }
  get on() { return this.phase !== 'up'; }
  /** Flat on the ground and able to do something there. */
  get lying() { return this.phase === 'lie'; }
  get flying() { return this.phase === 'dive'; }
  /** Face up. */
  get onBack() { return Math.cos(this.roll) < 0; }
  get rolling() { return this.tuck > .3; }
  /** The arms are needed on the ground: no aiming and no shooting. */
  get armsBusy() { return this.on && (this.phase !== 'lie' || this.rolling || this.onBack); }
  prepare(avatar) {
    this.reset(); this.avatar = avatar; const R = this.R = {}; for (const n of ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head', ...SIDES.flatMap((s) => ['Shoulder', 'UpperArm', 'LowerArm', 'Hand', 'UpperLeg', 'LowerLeg', 'Foot'].map((b) => s + b))]) R[n] = avatar.restPos(n)?.clone();
    this.ready = ['hips', 'spine', 'neck', 'head', ...SIDES.flatMap((s) => ['UpperArm', 'LowerArm', 'Hand', 'UpperLeg', 'LowerLeg', 'Foot'].map((b) => s + b))].every((n) => R[n]); if (!this.ready || !avatar.bones?.keys) { this.ready = false; return; }
    this.limbs = restLimbs(avatar); this.S = (R.leftUpperLeg.distanceTo(R.leftLowerLeg) + R.leftLowerLeg.distanceTo(R.leftFoot)) / .84; this.thick = THICK[avatar.person] ?? [.115 * this.S, .205 * this.S]; this.spine = ['spine', 'chest', 'upperChest'].filter((n) => R[n]); this.fingers = [...avatar.bones.keys()].filter((n) => /Thumb|Index|Middle|Ring|Little/.test(n));
  }
  /** Ctrl held: out of a sprint a dive, out of the air as well; otherwise down onto the belly. Lying there: up again. True if something happens. */
  key() { if (!this.ready) return false; if (this.phase === 'lie') return this.up(); if (this.on) return false; return this.walk.racing || this.walk.jump.flying ? this.down() : this.lower(); }
  /** Lies down where she is: knees, hands, belly. The same way as getting up, only the other way round and quicker. */
  lower() { const w = this.walk; if (this.on || !this.ready || w.jump.on) return false; this.reset(); this.phase = 'sink'; this.last = this.figure(0); this.v = w.weight > .3 ? Math.min(1.6, w.pace) : 0; this.way = this.v > .3 ? w.direction.clone() : new V(Math.sin(w.root.rotation.y), 0, Math.cos(w.root.rotation.y)); w.speed = w.blend = w.weight = w.run = w.sprint = w.pace = 0; w.contacts = [null, null]; w.duck = false; this.say?.('cloth', .5); return true; }
  /** Forward onto the ground, from standing, walking, running or a jump; landing goes straight over into the crawl. */
  down() {
    const w = this.walk, j = w.jump, fast = w.pace; if (this.on || !this.ready) return false; const speed = w.weight > .3 ? fast : 0, yaw = w.root.rotation.y, run = smooth(speed / 2.8); this.reset(); this.phase = 'dive'; this.wait = j.flying ? 0 : DIVE.dip * (1 - run); this.v = this.fast = lerp(2.75, Math.max(3.4, speed * 1.02), run) * (1 - .16 * (w.load || 0)); this.start = j.air; this.way = speed > .4 ? w.direction.clone() : new V(Math.sin(yaw), 0, Math.cos(yaw)); this.t = -this.wait; j.reset(); w.speed = w.blend = w.weight = w.run = w.sprint = w.pace = 0; w.contacts = [null, null]; this.say?.('hop', .5); return true;
  }
  up() { if (this.phase !== 'lie') return false; if (this.onBack || this.rolling) { this.wantUp = true; return true; } this.phase = 'rise'; this.t = 0; this.last = this.figure(0); this.say?.('cloth', .4); return true; }
  /** Moves time and the person on. input: where the keys point, in the world. */
  step(dt, input, fast, face) {
    const w = this.walk, root = w.root, p = root.position; this.t += this.phase === 'rise' ? dt * (1 - .22 * (w.load || 0)) : dt; this.arrived = false; const ease = (a, b, r) => a + (b - a) * (1 - Math.exp(-dt * r)), yaw = root.rotation.y, move = (x, z) => { const s = w.space || WALK_SPACE; p.x = clamp(p.x + x, s.minX + .31, s.maxX - .31); p.z = clamp(p.z + z, s.minZ + .31, s.maxZ - .31); this.moved = Math.hypot(x, z) / Math.max(dt, 1e-4); }; this.moved = 0;
    if (this.phase === 'dive') {
      root.rotation.y += near(Math.atan2(this.way.x, this.way.z) - yaw) * (1 - Math.exp(-dt * 16)); const go = this.fast * lerp(this.wait > .02 ? .15 : 1, 1, smooth((this.t + .10) / .16)); this.v = this.t < 0 && this.wait > .02 ? this.fast * .15 * smooth(1 + this.t / this.wait) : go; move(this.way.x * this.v * dt, this.way.z * this.v * dt);
      if (this.t >= DIVE.air) { this.phase = 'lie'; this.since = 0; this.go = 1; this.cycle = 0; this.arrived = true; this.say?.('fall', .8); }
    }
    else if (this.phase === 'sink') { const k = 1 - this.t / SINK, go = Math.max(this.v, .75) * Math.max(0, k); move(this.way.x * go * dt, this.way.z * go * dt); if (this.t >= SINK) { this.phase = 'lie'; this.since = 9; this.v = 0; this.arrived = true; this.say?.('fall', .3); } }
    else if (this.phase === 'rise') { if (this.t >= RISE) { this.reset(); return false; } }
    else {
      if (w.auto) this.up(); this.since += dt; if (this.since < DIVE.push && input.lengthSq() < .01 && !w.auto) input = this.way; const size = this.limp ? 0 : input.length(), dir = size > .01 ? Math.atan2(input.x, input.z) : null, off = dir === null ? 0 : near(dir - yaw), sideways = dir !== null && Math.abs(Math.sin(off)) > .72;
      const want = fast && sideways && !this.limp && this.since > .35 ? -Math.sign(Math.sin(off)) : 0, turn = this.tuck > .02 || want || this.onBack;
      if (want) { this.spin = ease(this.spin, want * TURN * (1 - .2 * (w.load || 0)), 6); this.wantUp = false; } else if (Math.abs(this.spin) > .01 || Math.abs(near(this.roll)) > .001) {
        // comes to rest on the belly or on the back, whichever is next; to crawl, aim or get up it has to be the belly
        const belly = dir !== null || this.wantUp || this.aim > .1 || w.auto, unit = belly ? 2 * PI : PI, ahead = this.roll + clamp(this.spin / TURN, -1, 1) * (belly ? .35 : .55) * PI, to = Math.round(ahead / unit) * unit, d = to - this.roll; this.spin = ease(this.spin, clamp(d * 5.5, -TURN, TURN), 12); if (Math.abs(d) < .02 && Math.abs(this.spin) < .3) { this.roll = to; this.spin = 0; }
      }
      const turned = this.spin * dt; this.roll += turned; this.tuck = ease(this.tuck, Math.abs(this.spin) > .7 ? 1 : 0, Math.abs(this.spin) > .7 ? 11 : 5); if (Math.abs(this.spin) < .01) this.roll = near(this.roll);
      if (this.wantUp && !this.onBack && !this.rolling && Math.abs(near(this.roll)) < .1) { this.wantUp = false; this.roll = 0; this.spin = 0; this.up(); return true; }
      // rolling carries the body along by its own girth
      const [a, b] = this.thick, girth = (a + b) / 2 * 1.02, sx = -turned * girth; let along2 = 0, across = 0;
      if (size > .01 && !want && !this.onBack && this.tuck < .25) {
        if (face === null) { root.rotation.y += clamp(off * (1 - Math.exp(-dt * 5)), -dt * 2.1, dt * 2.1); along2 = Math.max(0, Math.cos(off)) ** 2; } else { along2 = Math.cos(off); across = Math.sin(off); } along2 *= size;
      } else if (face !== null && !turn && size <= .01) { const d = near(face - yaw); root.rotation.y += clamp(d * (1 - Math.exp(-dt * 7)), -dt * 2.4, dt * 2.4); this.look = d; } if (face !== null && size > .01 && !turn) root.rotation.y += clamp(near(face - yaw) * (1 - Math.exp(-dt * 6)), -dt * 2, dt * 2);
      const heavy = (1 - .5 * (w.wade || 0)) * (1 - .22 * (w.load || 0)), speed = heavy * (along2 > 0 ? along2 * (this.aim > .5 ? CRAWL.back : fast ? CRAWL.fast : CRAWL.slow) : along2 * CRAWL.back), swivel = Math.abs(near(root.rotation.y - yaw)) / Math.max(dt, 1e-4); this.v = ease(this.v, speed, this.since < 1 ? this.slip ?? 5 : 6); this.side = ease(this.side, across * CRAWL.side, 6); const busy = Math.abs(this.v) + Math.abs(this.side) + swivel * .16; this.go = ease(this.go, smooth(busy / .32), 7);
      // each pull of an arm is .3 m long, a little more in a hurry; the hand on the ground stays where it is
      this.pull = this.S * lerp(.29, .37, smooth((Math.abs(this.v) - .8) / .5)); const before = this.cycle, rate = (Math.abs(this.v) >= Math.abs(this.side) ? clamp(this.v, -1.6, 1.6) : Math.abs(this.side)) + swivel * .16 * Math.sign(this.v || 1), surge = 1 + .28 * Math.cos(this.cycle * 4 * PI - .9) * this.go * clamp(this.since, 0, 1); this.cycle += rate * surge * dt / (2 * this.pull); if (this.go > .3 && Math.floor(before * 2) !== Math.floor(this.cycle * 2)) this.say?.('crawl', .5);
      const s = Math.sin(root.rotation.y), c = Math.cos(root.rotation.y), m = this.v * surge * dt, q = this.side * dt + sx; move(s * m + c * q, c * m - s * q); if (Math.abs(this.spin) > 1 && Math.floor(this.roll / PI + .5) !== Math.floor((this.roll - turned) / PI + .5)) this.say?.('crawl', .9);
    }
    // the slope the body lies on
    if (this.ground) { const s = Math.sin(root.rotation.y), c = Math.cos(root.rotation.y), h = (z, x) => this.ground(p.x + s * z + c * x, p.z + c * z - s * x), pitch = -Math.atan2(h(.7, 0) - h(-.8, 0), 1.5), lean = Math.atan2(h(0, .3) - h(0, -.3), .6); this.tilt.slerp(new Q().slerp(rot(clamp(pitch, -.6, .6), 0, clamp(lean, -.5, .5)), 1), 1 - Math.exp(-dt * 14)); }
    return true;
  }
  /** Lying on the belly: on the elbows, or crawling. */
  figure(breath = 0) {
    const g = this.go, aim = this.aim, c = this.cycle, half = this.pull / this.S, up = .012 * breath, hand = [], foot = [], knee = [], sway = Math.cos(c * 2 * PI);
    for (let i = 0; i < 2; i++) {
      const u = wave(c + i * .5), v = wave(c + i * .5 + .5), planted = u < .5, t = planted ? u * 2 : (u - .5) * 2, k = smooth(t), z = planted ? -half * t : lerp(-half, 0, k), lift = planted ? 0 : Math.sin(PI * t);
      const rest = [i ? .15 : .17, .05, i ? .60 : .56, .8], go = [.17 + .07 * lift, .05 + .035 * lift, .80 + z, .8]; hand.push(rest.map((x, n) => lerp(x, go[n], g)));
      const push = v < .5, t2 = push ? v * 2 : (v - .5) * 2, k2 = smooth(t2), away = push ? t2 : 1 - k2, side = lerp(.30, .15, away), rest2 = [i ? .19 : .16, .105, i ? -.80 : -.825, 1.5, 1], go2 = [side, .095 + (push ? 0 : .02 * Math.sin(PI * t2)), lerp(-.46, -.46 - Math.min(.345, half), away), 1.5, 1]; foot.push(rest2.map((x, n) => lerp(x, go2[n], g * (1 - .5 * aim)))); knee.push([1, -.25, .25, 1]);
    }
    return F({ hip: [.016 * sway * g, .115 + .010 * g, 0], hips: [1.53 + .02 * g, .09 * sway * g, -.11 * sway * g], chest: [lerp(lerp(1.19, 1.27, g), 1.02, aim) - up, -.10 * sway * g + .25 * clamp(this.look, -.6, .6), .13 * sway * g], head: [lerp(.14, .24, g) - .3 * up, .06 * sway * g + clamp(this.look, -.8, .8) * .8, .03 * sway * g], feet: foot, knees: knee, hands: hand, fist: lerp(.55, .85, g) });
  }
  /** Writes the pose: D is a turn for every bone, offset the movement of the hips. */
  pose(D, offset, breath = 0) {
    if (!this.on || !this.ready) return; const t = this.t; let f, w = 1, air = 0;
    if (this.phase === 'dive') { f = t < 0 ? DIP : along(DIVING, this.wait > .02 ? DIP : DIVING[0][1], DIVING.at(-1)[1], 1, t); w = smooth((t + this.wait) / (this.wait > .02 ? .20 : .13)); air = (this.start ?? 0) * (1 - smooth(t / .5)); }
    else if (this.phase === 'sink') { const u = RISE * (1 - smooth(clamp(t / SINK, 0, 1)) * .35 - clamp(t / SINK, 0, 1) * .65); f = along(UPWARD, this.last, UPWARD.at(-1)[1], 1, u); w = 1 - smooth((u - .70) / (RISE - .70)); }
    else if (this.phase === 'rise') { f = along(UPWARD, this.last, UPWARD.at(-1)[1], 1, t); w = 1 - smooth((t - .70) / (RISE - .70)); }
    else { const back = smooth((Math.abs(near(this.roll)) - 2.1) / .8); f = mix(mix(mix(this.figure(breath), LIMP, this.limp), LOOSE, back), TUCK, smooth(this.tuck)); if (this.since < DIVE.all - DIVE.air) f = mix(along(DIVING, DIVING[0][1], DIVING.at(-1)[1], 1, DIVE.air + this.since), f, smooth(this.since / (DIVE.all - DIVE.air))); }
    const O = this.solve(f), roll = this.phase === 'lie' ? this.roll : 0, [a, b] = this.thick, c = this.S * .115; let move = O.at;
    if (roll) { const q = about(Z, roll), s = Math.sin(roll), h = Math.sqrt((a * Math.cos(roll)) ** 2 + (b * s) ** 2); for (const n in O.turns) O.turns[n].premultiply(q); move = move.clone().setY(move.y - c).applyQuaternion(q); move.y += h; } move = move.clone(); move.y += air;
    const lay = this.k = w * clamp(1.25 - move.y / this.R.hips.y * 1.25, 0, 1), T = new Q().slerp(this.tilt, clamp(lay * 1.15, 0, 1)); move.applyQuaternion(T); this.low = clamp(1 - (move.y - .12) / (this.R.hips.y - .12), 0, 1) * w;
    for (const n in O.turns) { const q = O.turns[n].premultiply(T); D[n] = D[n] ? D[n].clone().slerp(q, w) : q; } offset.lerp(move.sub(this.R.hips), w);
  }
  /** From the numbers to a turn for every bone. */
  solve(n) {
    const { R, S, limbs } = this, O = {}, at = (i, k) => n.slice(i, i + k), hips = new V(...at(0, 3)).multiplyScalar(S), H = rot(...at(3, 3)), C = rot(...at(6, 3)), spine = this.spine, top = spine.at(-1), pos = { hips }; O.hips = H; let last = 'hips';
    spine.forEach((b, i) => { O[b] = H.clone().slerp(C, (i + 1) / spine.length); pos[b] = R[b].clone().sub(R[last]).applyQuaternion(O[last]).add(pos[last]); last = b; }); O.head = rot(...at(9, 3)); O.neck = C.clone().slerp(O.head, .48);
    // elbows and knees that lie on the ground: turned about the line from shoulder to hand until they are as high as they are thick
    const joint = (a, to, A, B, pole, high, flat, sign) => {
      const d = to.clone().sub(a), long = clamp(d.length(), Math.abs(A - B) + .02, A + B - .003); d.normalize(); const x = (A * A - B * B + long * long) / (2 * long), r = Math.sqrt(Math.max(0, A * A - x * x)), e = (p) => p.addScaledVector(d, -p.dot(d)).normalize(), P = e(pole.clone());
      if (flat > 0 && r > .01) { const out = e(new V(sign, 0, 0)), dn = d.clone().cross(out); if (dn.y > 0) dn.negate(); let best = out, least = 9; for (let i = 0; i <= 14; i++) { const b = -.5 + i * .16, q = out.clone().multiplyScalar(Math.cos(b)).addScaledVector(dn, Math.sin(b)), off = Math.abs(a.y + d.y * x + q.y * r - high) + .012 * Math.abs(b); if (off < least) { least = off; best = q; } } P.lerp(best, flat).normalize(); e(P); }
      const mid = d.clone().multiplyScalar(x).addScaledVector(P, r), end = d.clone().multiplyScalar(long); return { u: mid.clone().normalize(), l: end.sub(mid).normalize(), mid: mid.add(a) };
    };
    SIDES.forEach((side, i) => {
      const sign = i ? -1 : 1, foot = at(12 + i * 5, 5), knee = at(22 + i * 4, 4), hand = at(30 + i * 4, 4), elbow = at(38 + i * 4, 4), fist = n[46], out = (a) => new V(sign * a[0], a[1], a[2]);
      const up = R[side + 'UpperLeg'], kn = R[side + 'LowerLeg'], an = R[side + 'Foot'], hip = up.clone().sub(R.hips).applyQuaternion(H).add(hips), leg = joint(hip, out(foot).multiplyScalar(S), up.distanceTo(kn), kn.distanceTo(an), out(knee), .062 * S, knee[3], sign);
      const [q1, q2] = hinged(limbs[side].leg, leg.u, leg.l); O[side + 'UpperLeg'] = q1; O[side + 'LowerLeg'] = q2; O[side + 'Foot'] = rot(foot[3], n[47 + i] ?? sign * .15).slerp(q2.clone().multiply(rot(.92)), foot[4]); O[side + 'Toes'] = O[side + 'Foot'].clone();
      const sh = R[side + 'Shoulder'], ua = R[side + 'UpperArm'], la = R[side + 'LowerArm'], ha = R[side + 'Hand'], A = ua.distanceTo(la), B = la.distanceTo(ha), to = out(hand).multiplyScalar(S), T = O[top]; let Sq = T.clone(), arm;
      const root = (sh ?? ua).clone().sub(R[top]).applyQuaternion(T).add(pos[top]); for (let k = 0; k < 2; k++) { const start = ua.clone().sub(sh ?? ua).applyQuaternion(Sq).add(root); arm = joint(start, to, A, B, out(elbow), .045 * S, elbow[3], sign); if (limbs[side].collar) Sq = T.clone().multiply(collarTurn(limbs[side].collar, sign, collarAngles(arm.u.clone().applyQuaternion(T.clone().invert()), sign))); }
      if (sh) O[side + 'Shoulder'] = Sq; const [a1, a2] = hinged(limbs[side].arm, arm.u, arm.l); O[side + 'UpperArm'] = a1; const level = arm.l.clone().setY(0); let h = a2.clone(); if (hand[3] > 0 && level.lengthSq() > .04) { const flat = alignQuat(new V(sign, 0, 0), new V(0, -1, 0), level.normalize(), new V(sign * -.35, -1, 0).normalize()); const angle = a2.angleTo(flat); h = a2.clone().slerp(flat, hand[3] * Math.min(1, 1.35 / Math.max(angle, .01))); O[side + 'LowerArm'] = a2.clone().slerp(alignQuat(limbs[side].arm.b, new V(0, -1, 0), arm.l, new V(0, -1, 0).applyQuaternion(h)), .5); } else O[side + 'LowerArm'] = a2; O[side + 'Hand'] = h;
      for (const b of this.fingers) if (b.startsWith(side)) { const thumb = b.includes('Thumb'), j = /Distal$/.test(b) ? 2 : /Metacarpal$/.test(b) || (/Proximal$/.test(b) && !thumb) ? 0 : 1; O[b] = h.clone().multiply(about(Z, -sign * (thumb ? [.05, .2, .36] : [.55, 1.35, 1.95])[j] * fist)); }
    });
    return { turns: O, at: hips };
  }
}
