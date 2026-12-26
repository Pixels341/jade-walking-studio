// Jade in and around the car: a whole-body solver driven by a few targets (hips, torso, feet, hands).
// All positions are in the car's frame (x = her left, y = up, z = forward), in metres.
import { Vector3 as V, Quaternion as Q, Euler } from 'three';
import { alignQuat, clamp, lerp } from '../math.js';
import { CARS } from './cars.js';
import { leverOf, stickOf } from './copter.js';
import { collarAngles, collarTurn, hinged, restLimbs } from '../anatomy.mjs';
import { solveWrist, wristAngles } from '../solver/wrist-motion.mjs';

export const WHEEL_TURN = 1.75;                                      // steering wheel angle at full lock
const X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1), SIDES = ['left', 'right'];
const about = (axis, a) => new Q().setFromAxisAngle(axis, a), rot = (x, y, z) => new Q().setFromEuler(new Euler(x, y, z, 'YXZ'));
const ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const FINGERS = ['Index', 'Middle', 'Ring', 'Little'], JOINTS = ['Proximal', 'Intermediate', 'Distal'];

/** Two-bone reach. Returns the directions of the upper and the lower bone. */
export function reach(from, to, a, b, pole) {
  const v = to.clone().sub(from), d = clamp(v.length(), Math.abs(a - b) + 1e-4, a + b - 1e-4); v.normalize();
  const along = (a * a - b * b + d * d) / (2 * d), out = Math.sqrt(Math.max(0, a * a - along * along));
  const side = pole.clone().addScaledVector(v, -v.dot(pole)); if (side.lengthSq() < 1e-8) side.set(0, v.z, -v.y); side.normalize();
  const mid = v.clone().multiplyScalar(along).addScaledVector(side, out);
  return [mid.clone().normalize(), v.multiplyScalar(d).sub(mid).normalize()];
}
// How far a forearm turns, a wrist bends towards the palm and the back of the hand, and tilts to the side, in radians.
const MOST = { roll: 1.45, bend: 1.10, back: 1.00, tilt: .46 }, SWINGS = [-.35, -.1, .15, .4, .65, .9, 1.15], SLANTS = [-.4, -.2, 0, .2, .4, .6];
/** A point or direction fixed to the driver's door, with the door open by `open` radians. */
const doorway = (car, p, open) => (car.fly ? p : car.gull ? p.applyAxisAngle(Z, open) : p.applyAxisAngle(Y, -open));
const onDoor = (car, p, open) => doorway(car, p.clone().sub(car.hinge), open).add(car.hinge);

/** Named things a hand can hold: where, which way the fingers and the thumb point, how far they close. */
export const HOLDS = {
  handle: ({ car, door }) => ({ p: onDoor(car, car.hold.handle, door), along: doorway(car, new V(-.90, .42, 0), door), thumb: doorway(car, new V(0, 0, 1), door), curl: .8 }),
  edge: ({ car, door, shoulder }) => {
    // the nearest comfortable spot along the top of the door
    const h = car.hinge.clone().setX(car.hold.edge.x), dir = doorway(car, new V(0, 0, -1), door), at = onDoor(car, h, door), r = clamp(shoulder.clone().sub(at).setY(0).dot(dir), ...car.edge);
    return { p: at.addScaledVector(dir, r).setY(car.hold.edge.y), along: doorway(car, new V(.96, -.28, 0), door), thumb: doorway(car, new V(0, 0, 1), door), curl: .42 };
  },
  // under the bottom edge of a roof-hinged door, pushing it up
  lift: ({ car, door }) => ({ p: onDoor(car, car.hold.lift, door), along: new V(-.92, .38 - .25 * door, 0), thumb: new V(0, 0, 1), curl: .35 }),
  pull: ({ car, door }) => ({ p: onDoor(car, car.hold.pull, door), along: doorway(car, new V(.80, -.60, 0), door), thumb: doorway(car, new V(0, 0, 1), door), curl: 1 }),
  rimTop: ({ car }) => rim(car, 1.15, 0, -1),
  rim: ({ car, turn, sign }) => { const held = 1.02 * Math.tanh(turn / 1.02); return rim(car, (sign < 0 ? Math.PI - .20 : .20) - held, sign < 0 ? held + .20 : held - .20, sign); },
  // a passenger has no wheel: one hand steadies her on the console, then both rest on her legs
  console: ({ car }) => ({ p: car.hold.console.clone(), along: new V(-.25, -.12, .95), thumb: new V(1, 0, .2), curl: .30 }),
  // whatever `car.spots` says: a hand on its way to a plate, a glass or a mouth
  spot: ({ car, sign }) => { const s = car.spots[sign > 0 ? 0 : 1]; return { p: s.p.clone(), along: s.along.clone(), thumb: s.thumb.clone(), curl: s.curl }; },
  // handlebars: the palm on top, fingers over the grip, thumb under it towards the middle
  bar: ({ car, turn, sign }) => { const spin = about(car.axis, turn), out = car.bar.clone().setX(car.bar.x * sign), along = new V(0, -.34, .94); along.addScaledVector(out, -along.dot(out)).normalize(); return { p: car.grip.clone().setX(car.grip.x * sign).sub(car.wheel).applyQuaternion(spin).add(car.wheel), along: along.applyQuaternion(spin), thumb: out.negate().applyQuaternion(spin), curl: 1 }; },
  // the helicopter: the stick between the knees, the lever beside the seat, and the post of the door on the way in
  stick: ({ car: { copter: c }, stick }) => { const q = rot(...stick); return { p: c.grip.clone().sub(c.stick).applyQuaternion(q).add(c.stick), along: new V(.30, -.14, .94).applyQuaternion(q), thumb: new V(-.05, 1, -.10).applyQuaternion(q), curl: 1 }; },
  lever: ({ car: { copter: c }, raise }) => { const q = rot(-raise, 0, 0); return { p: c.hand.clone().sub(c.lever).applyQuaternion(q).add(c.lever), along: new V(-.16, -.84, .52).applyQuaternion(q), thumb: new V(0, .53, .85).applyQuaternion(q), curl: 1 }; },
  post: ({ car: { copter: c } }) => ({ p: c.post.clone(), along: new V(-.62, .10, .78), thumb: new V(0, 1, 0), curl: .85 }),
  near: ({ car, sign }) => ({ p: car.hold.near.clone(), along: new V(-.30, -.22, .92), thumb: new V(-sign, 0, .1), curl: .22 }),
  // behind the driver: hands on the driver's waist, or on the rails beside the seat
  waist: ({ car, sign }) => ({ p: car.waist.clone().setX(car.waist.x * sign), along: new V(-sign * .34, -.10, .93), thumb: new V(-sign * .25, .95, .1), curl: .30 }),
  rail: ({ car, sign }) => ({ p: car.hold.rail.clone().setX(car.hold.rail.x * sign), along: new V(-sign * .15, -.93, .30), thumb: new V(0, .30, .95), curl: .92 }),
  lap: ({ thigh: [hip, knee], sign }) => { const dir = knee.clone().sub(hip).normalize(), up = Y.clone().addScaledVector(dir, -dir.y).normalize(); return { p: hip.clone().lerp(knee, .66).addScaledVector(up, .066).addScaledVector(X, -sign * .012), along: dir.addScaledVector(X, -sign * .42).normalize(), thumb: new V(-sign, 0, -.35), curl: .30 }; },
};
function rim(car, a, spinBy, sign) {
  const spin = about(car.axis, spinBy);
  return { p: car.wheel.clone().addScaledVector(X, Math.cos(a) * car.rim).addScaledVector(car.up, Math.sin(a) * car.rim), thumb: car.up.clone().applyQuaternion(spin), curl: 1, loose: 1,
    along: car.axis.clone().multiplyScalar(-.93).addScaledVector(X, -sign * .30).normalize().applyQuaternion(spin) };
}
const TUBE = .0155;                                                  // half the thickness of a steering wheel rim
/** The same targets on the passenger's side: everything is planned for the driver's seat and then mirrored. */
export function mirrored(P) {
  const at = ([x, y, z]) => [-x, y, z], turn = ([x, y, z]) => [x, -y, -z], foot = ([x, y, z, p, w]) => [-x, y, z, p, -w];
  return { ...P, mirror: !P.mirror, hips: at(P.hips), pelvis: turn(P.pelvis), torso: turn(P.torso), neck: turn(P.neck), head: turn(P.head), left: foot(P.right), right: foot(P.left), hands: [P.hands[1], P.hands[0]], ...(P.poles && { poles: [P.poles[1], P.poles[0]].map(at) }) };
}

/** Somebody getting on stands on level ground while the bike leans on its stand. tilt: how far it leans. Changes P, after it was mirrored. */
export function level(P, tilt) {
  if (!tilt) return P; const flat = Math.tan(tilt), w = (x) => clamp((Math.abs(x) - .12) / .2, 0, 1), on = w(P.hips[0]); for (const k of ['hips', 'left', 'right']) { P[k] = [...P[k]]; P[k][1] -= P[k][0] * flat * w(P[k][0]); }
  for (const k of ['pelvis', 'torso', 'neck', 'head']) { P[k] = [...P[k]]; P[k][2] -= tilt * on; } return P;
}

export class Seat {
  constructor(avatar, car = CARS[0]) {
    this.car = car; const at = (n) => avatar.restPos(n)?.clone();
    this.rest = Object.fromEntries(['hips', 'spine', 'chest', 'upperChest', 'neck', 'head', ...SIDES.flatMap((s) => ['Shoulder', 'UpperArm', 'LowerArm', 'Hand', 'UpperLeg', 'LowerLeg', 'Foot', 'Toes'].map((b) => s + b))].map((n) => [n, at(n)]));
    this.ready = ['hips', 'spine', 'neck', 'head', ...SIDES.flatMap((s) => ['UpperArm', 'LowerArm', 'Hand', 'UpperLeg', 'LowerLeg', 'Foot'].map((b) => s + b))].every((n) => this.rest[n]);
    this.limbs = this.ready ? restLimbs(avatar) : null;
    this.hands = SIDES.map((s, i) => this.fitHand(avatar, s, i ? -1 : 1));
    this.foot = 0; this.lean = 0; this.push = 0;
    // Everything here was planned for Jade. Others sit and stand higher or lower, and their ankles are not where hers are.
    if (this.ready) { const R = this.rest; this.fit = { stand: R.hips.y - .969, sit: clamp(R.hips.y - R.leftUpperLeg.y - .036, -.03, .07), ankle: R.leftFoot.y - .106 }; }
  }
  /** Works out the grip once: where a bar sits in the palm and how far each finger closes round it. */
  fitHand(avatar, side, sign, { r = TUBE, h = 0, at = .93 } = {}) {
    const p = (n) => avatar.restPos(side + n)?.clone(), hand = p('Hand'), mid = p('MiddleProximal') || p('IndexProximal');
    if (!hand || !mid || !p('IndexProximal') || !p('LittleProximal')) return null;
    const along = mid.clone().sub(hand).normalize(), across = p('IndexProximal').sub(p('LittleProximal')).normalize();   // to the thumb side
    across.addScaledVector(along, -across.dot(along)).normalize();
    const palm = new V().crossVectors(across, along).normalize(); if (palm.x * sign > 0) palm.negate();
    const hold = along.clone().multiplyScalar(mid.distanceTo(hand) * at).addScaledVector(palm, r + .0145), core = h ? [-1, -.5, 0, .5, 1].map((k) => along.clone().multiplyScalar(k * h)) : [new V()];
    const axis = new V().crossVectors(along, palm).normalize(), curls = {};                      // turning about this closes the fingers
    for (const f of FINGERS) {
      const j = JOINTS.map((n) => p(f + n)); if (j.some((q) => !q)) continue;
      const seg = [j[1].clone().sub(j[0]), j[2].clone().sub(j[1]), j[2].clone().sub(j[1]).multiplyScalar(.82)];
      const flat = (v) => v.clone().addScaledVector(axis, -v.dot(axis)), c = flat(hold), out = []; let base = j[0].clone().sub(hand), total = 0;
      seg.forEach((v, n) => {
        const near = r + (n ? .0080 : .0095); let best = [1.45, 1.35, 1.0][n];
        for (let a = 0; a < best; a += .02) {
          const d = flat(v.clone().applyQuaternion(about(axis, total + a))), o = flat(base);
          if (core.some((k) => { const q = c.clone().add(k), t = clamp(q.clone().sub(o).dot(d) / d.lengthSq(), 0, 1); return q.distanceTo(o.clone().addScaledVector(d, t)) < near; })) { best = a; break; }
        }
        total += best; out.push(total); base = base.clone().add(v.clone().applyQuaternion(about(axis, total)));
      });
      curls[f] = out;
    }
    return { along, across, palm, hold, axis, curls };
  }
  /**
   * An arm whose palm lies at `point`, turned like `want` as far as a real wrist and forearm allow. The elbow swings out where that
   * makes it easier, and what is still missing the hand gives up, while the palm stays where it is.
   */
  arm(s, sign, up, point, want, pole, loose = 0) {
    const R = this.rest, g = this.hands[sign > 0 ? 0 : 1], L = this.limbs[s].arm, a = R[s + 'LowerArm'].distanceTo(R[s + 'UpperArm']), b = R[s + 'Hand'].distanceTo(R[s + 'LowerArm']), near = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(.66));
    const pose = (h, swing) => { const w = point.clone().sub(g.hold.clone().applyQuaternion(h)), v = w.clone().sub(up), d = v.length(); if (d < near) w.copy(up).addScaledVector(v, near / Math.max(d, 1e-3)); const [u, l] = reach(up, w, a, b, pole.clone().applyAxisAngle(v.normalize(), swing * sign)); return { u, l, q: hinged(L, u, l) }; };
    const rest = { hand0: g.along, palm0: g.palm }, along = g.along.clone().applyQuaternion(want), palm = g.palm.clone().applyQuaternion(want); let sum = 0, swing = 0, slant = 0;
    // a bar may also lie slantwise in the hand (loose: how far); that is how a steering wheel is held with the elbows down
    const round = along.clone().cross(g.across.clone().applyQuaternion(want)).normalize();
    for (const c of loose ? SLANTS : [0]) { const turn = about(round, c * loose), w = turn.clone().multiply(want), a1 = along.clone().applyQuaternion(turn);
      for (const t of SWINGS) { const p = pose(w, t), m = wristAngles(rest, p.l, p.q[1], a1, palm), k = Math.exp(-5 * ((m.roll / 1.5) ** 4 + (m.bend / 1.1) ** 2 + (m.tilt / .5) ** 2 + (loose ? 1.5 : .55) * (t / .8) ** 2 + .5 * (c * loose / .5) ** 2)) + 1e-9; sum += k; swing += k * t; slant += k * c * loose; } }
    if (slant) { const turn = about(round, slant / sum); want = turn.clone().multiply(want); along.applyQuaternion(turn); }
    let h = want, p, r; for (let i = 0; i < 4; i++) { p = pose(h, swing / sum); r = solveWrist(rest, p.l, p.q[1], along, palm, 1, MOST); h = r.hand; }
    return { u: p.u, upper: p.q[0], lower: r.lower, hand: r.hand };
  }
  /** Astride a bike or four-wheeler, at the handlebars. While a bike stands, one foot is on the ground. */
  astride({ dt = 0, turn = 0, gas = 0, side = 0, accel = 0, speed = 0, reversing = false, stance } = {}) {
    const k = (r) => (dt ? 1 - Math.exp(-dt * r) : 1), t = stance?.t ?? 0, breath = Math.sin(stance?.breathPhase ?? 0), { hip, feet, lean: [low, high], knee, bike } = this.car, to = bike ? clamp(1 - (speed - .5) / 1.7, 0, 1) : 0;
    const over = bike ? Math.atan(side / 9.81) : 0, slow = 1 - clamp((speed - 8) / 18, 0, 1), dab = bike ? Math.sign(over) * ease(clamp((Math.abs(over) - .38) / .26, 0, 1)) * ease(clamp((speed - 2.6) / 1.6, 0, 1)) * ease(clamp((19 - speed) / 5, 0, 1)) : 0;   // over: how far the bike leans; the rider stays more upright on top of it. dab: the inner foot comes off its peg in slow corners
    this.lean += ((bike ? over * (.14 + .18 * slow) : clamp(-side * .016, -.16, .16)) - this.lean) * k(bike ? 9 : 5); this.level = (this.level ?? 0) + (over - (this.level ?? 0)) * k(10); this.dab = (this.dab ?? 0) + (dab - (this.dab ?? 0)) * k(7); this.push += (clamp(accel * .010, -.07, .07) - this.push) * k(6); this.still = (this.still ?? to) + (to - (this.still ?? to)) * k(6); this.rear = (this.rear ?? 0) + ((reversing ? 1 : 0) - (this.rear ?? 0)) * k(5);
    const s = ease(this.still), fast = clamp(speed / 28, 0, 1), l = this.lean, look = clamp(bike ? turn * .35 + this.level * .42 : turn * .8, -.45, .45) + (dt ? .06 * Math.sin(t * .31) * (1 - fast) : 0), gx = (stance?.yaw ?? 0) * .75, gy = (stance?.pitch ?? 0) * .5, up = this.level, foot = (s) => { const w = clamp(this.dab * s, 0, 1), f = s > 0 ? feet.left : feet.right; if (!w) return f; const x = .36, a = Math.abs(up), to = [s * x, (.175 + x * Math.sin(a)) / Math.cos(a), .27, -.10, s * .20]; return f.map((v, i) => lerp(v, to[i], w) + (i === 1 ? .04 * Math.sin(Math.PI * w) : 0)); }, out = (s) => lerp(knee, .40, clamp(this.dab * s, 0, 1)), wide = Math.abs(turn), swing = turn * (bike ? .62 : .25), body = high + .16 * fast + this.push + (bike ? .16 : 0) * wide, d = feet.down;   // the shoulders go along with the bar, so the far hand still reaches it
    return {
      hips: [hip.x + .028 * s + (bike ? -up * .045 : l * .12), hip.y + .0015 * breath, hip.z - .02 * fast], pelvis: [low + .05 * fast, look * .06, l * (bike ? .55 : .35) - .03 * s], torso: [body + .012 * breath, look * .16 + swing, l],
      neck: [body * .42 + gy * .5, look * .5 + swing * .4 + gx * .5 - .25 * this.rear, bike ? up * .50 : l * .45], head: [.05 + .04 * fast + gy, look + gx - .75 * this.rear, bike ? up * .72 : l * .25],
      left: d ? foot(1).map((v, i) => lerp(v, d[i], s) + (i === 1 ? .05 * Math.sin(Math.PI * s) : 0)) : foot(1), right: foot(-1), hands: [['bar', 'bar', 1], ['bar', 'bar', 1]], poles: [[lerp(out(1), .30, d ? s : 0), .9, 1], [-out(-1), .9, 1]], turn, door: 0, breath, seat: 1,
    };
  }
  /** Behind the driver. alone: nobody in front to hold on to. */
  behind({ dt = 0, side = 0, accel = 0, alone = false, stance } = {}) {
    const k = (r) => (dt ? 1 - Math.exp(-dt * r) : 1), t = stance?.t ?? 0, breath = Math.sin(stance?.breathPhase ?? 0), { hip, feet, lean: [low, high], knee, bike } = this.car, grip = alone ? 'rail' : 'waist';
    const over = bike ? Math.atan(side / 9.81) : 0; this.level = (this.level ?? 0) + (over - (this.level ?? 0)) * k(8); this.lean += ((bike ? over * .14 : clamp(-side * .014, -.14, .14)) - this.lean) * k(bike ? 8 : 4.5); this.push += (clamp(accel * .010, -.06, .06) - this.push) * k(5.5); const wave = Math.sin(t * .37) + .6 * Math.sin(t * .23 + 1.3), look = dt ? .50 * ease((wave - .45) / .5) - .50 * ease((-wave - .75) / .4) : 0; this.look = (this.look ?? 0) + (look - (this.look ?? 0)) * (dt ? k(2.6) : 0);
    const l = this.lean, w = this.look, gx = (stance?.yaw ?? 0) * .75, gy = (stance?.pitch ?? 0) * .5, body = high + this.push;
    return {
      hips: [hip.x + (bike ? 0 : l * .10), hip.y + .0015 * breath, hip.z], pelvis: [low, w * .04, l * .35], torso: [body + .012 * breath, w * .14, l], neck: [body * .4 + gy * .5, w * .55 + gx * .5, bike ? this.level * .34 : l * .45], head: [.03 + gy, w * 1.1 + gx, bike ? this.level * .52 : l * .25],
      left: feet.left, right: feet.right, hands: [[grip, grip, 1], [grip, grip, 1]], poles: [[knee, .9, 1], [-knee, .9, 1]], turn: 0, door: 0, breath, seat: 1,
    };
  }
  /** Targets for normal driving. */
  driving(o = {}) { return this.car.saddle ? this.astride(o) : this.car.auto ? this.along(o) : this.car.copter ? this.piloting(o) : this.steering(o); }
  /** In the helicopter: right hand on the stick, left hand on the lever, feet on the pedals that turn it. */
  piloting(o = {}) {
    const P = this.steering({ ...o, turn: 0, gas: 0, brake: 0 }), t = clamp(o.lean ?? 0, -1, 1), [x, y, z] = this.car.feet.left; this.go = (this.go ?? 0) + (((o.gas ?? 0) - (o.brake ?? 0)) - (this.go ?? 0)) * (o.dt ? 1 - Math.exp(-o.dt * 5) : 0);
    P.torso[0] += .05 * this.go; P.left = [x, y, z + .035 * t, -.50, .08]; P.right = [this.car.feet.gas[0], y, z - .035 * t, -.50, -.08]; return { ...P, hands: [['lever', 'lever', 1], ['stick', 'stick', 1]], stick: stickOf({ gas: o.gas, brake: o.brake, turn: t }), raise: leverOf({ slip: o.slip }), turn: 0, seat: 1, poles: [[.24, .9, 1], [-.24, .9, 1]] };
  }
  steering({ dt = 0, turn = 0, gas = 0, brake = 0, side = 0, accel = 0, reversing = false, stance } = {}) {
    const k = (r) => 1 - Math.exp(-dt * r), t = stance?.t ?? 0, breath = Math.sin(stance?.breathPhase ?? 0);
    const { hip, feet, back: set } = this.car; this.lean += (clamp(side * .0085, -.09, .09) - this.lean) * k(5); this.push += (clamp(accel * .006, -.055, .035) - this.push) * k(6);
    this.foot += ((brake > .08 ? 1 : 0) - this.foot) * k(14);
    const lean = this.lean, back = this.push, look = clamp(turn * .30, -.42, .42), sway = .008 * Math.sin(t * .8), rear = reversing ? 1 : 0;
    this.rear = (this.rear ?? 0) + (rear - (this.rear ?? 0)) * k(5);
    const gx = (stance?.yaw ?? 0) * .75, gy = (stance?.pitch ?? 0) * .5, f = this.foot, press = lerp(gas, brake, f);
    return {
      hips: [hip.x, hip.y + .0015 * breath, hip.z],
      pelvis: [-.30 - set * .6 - back * .4, look * .05, lean * .25], torso: [-.165 - set - back - .014 * breath, look * .30, lean + sway],
      neck: [-.03 - set * .3 - back * .4 + gy * .5, look * .6 + gx * .5 - .25 * this.rear, -lean * .2 + sway], head: [.035 + gy, look * 1.15 + gx - .62 * this.rear, -lean * .75 + .02],
      left: [...feet.left, -.60, .10], right: [lerp(feet.gas[0], feet.brake[0], f), lerp(feet.gas[1], feet.brake[1], f) + .03 * Math.sin(Math.PI * f), lerp(feet.gas[2], feet.brake[2], f) + .022 * press, -.62 + .24 * press, -.10],
      hands: [['rim', 'rim', 1], ['rim', 'rim', 1]], turn, door: 0, breath,
    };
  }
  /** Targets for riding along, planned like the driver's (see `mirrored`): hands in her lap, looking about. */
  riding(o = {}) { return this.car.saddle ? this.behind(o) : this.along(o); }
  along({ dt = 0, side = 0, accel = 0, stance } = {}) {
    const k = (r) => 1 - Math.exp(-dt * r), t = stance?.t ?? 0, breath = Math.sin(stance?.breathPhase ?? 0), { hip, feet, back: set } = this.car;
    this.lean += (clamp(side * .0100, -.11, .11) - this.lean) * k(4.5); this.push += (clamp(accel * .007, -.06, .04) - this.push) * k(5.5);
    // now and then she turns to the driver, or looks out over the door
    const wave = Math.sin(t * .37) + .6 * Math.sin(t * .23 + 1.3), look = dt ? -.62 * ease((wave - .45) / .5) + .42 * ease((-wave - .75) / .4) : 0; this.look = (this.look ?? 0) + (look - (this.look ?? 0)) * k(2.6);
    const lean = this.lean, back = this.push, sway = .008 * Math.sin(t * .8), l = this.look, gx = (stance?.yaw ?? 0) * .75, gy = (stance?.pitch ?? 0) * .5;
    return {
      hips: [hip.x, hip.y + .0015 * breath, hip.z], pelvis: [-.30 - set * .6 - back * .4, l * .05, lean * .25], torso: [-.175 - set - back - .014 * breath, l * .18, lean + sway],
      neck: [-.03 - set * .3 - back * .4 + gy * .5, l * .55 + gx * .5, -lean * .2 + sway], head: [.035 + gy, l * 1.1 + gx, -lean * .75 - .02],
      left: [hip.x + .115, feet.left[1], feet.rest, -.36, .12], right: [hip.x - .100, feet.left[1], feet.rest - .035, -.34, -.06],
      hands: [['lap', 'lap', 1], ['lap', 'lap', 1]], turn: 0, door: 0, breath, ...(this.car.copter && { seat: 1, poles: [[.14, .9, 1], [-.14, .9, 1]] }),
    };
  }
  /** Turns targets into a rotation for every bone. d: rotation per bone, offset: movement of the hips. */
  solve(P, d, offset, live = false) {
    if (!this.ready) return;
    const R = this.rest, mixed = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), hips = new V(...P.hips), breath = P.breath ?? 0, fit = this.fit; { const up = ease((hips.y - .5) / .42) * (1 - (P.seat ?? 0)); hips.y += lerp(fit.sit, fit.stand, up);
      // someone with shorter legs has pushed the seat closer to the pedals
      const long = R.leftUpperLeg.distanceTo(R.leftLowerLeg) + R.leftLowerLeg.distanceTo(R.leftFoot); let near = 0; for (const s of SIDES) { const F = P[s], h = R[s + 'UpperLeg'].clone().sub(R.hips).add(hips); near = Math.max(near, Math.hypot(F[0] - h.x, F[1] + fit.ankle - h.y, F[2] - h.z) - .985 * long); } if (P.seat === undefined) hips.z += clamp(near * 1.1, 0, .12) * (1 - up); }
    offset.copy(hips).sub(R.hips); const flip = P.mirror ? -1 : 1; offset.x -= flip * this.car.hip.x;
    d.hips = rot(...P.pelvis); d.spine = rot(...mixed(P.pelvis, P.torso, .33)); d.chest = rot(...mixed(P.pelvis, P.torso, .70)); d.upperChest = rot(...P.torso);
    if (live) { d.neck = rot(-.03, 0, 0).multiply(d.neck ?? new Q()); d.head ??= new Q(); } else { d.neck = rot(...P.neck); d.head = rot(...P.head); }
    // follow the spine up to the shoulders
    const pos = { hips }, chain = ['hips', 'spine', 'chest', 'upperChest'].filter((n) => R[n]);
    for (let i = 1; i < chain.length; i++) pos[chain[i]] = R[chain[i]].clone().sub(R[chain[i - 1]]).applyQuaternion(d[chain[i - 1]]).add(pos[chain[i - 1]]);
    const top = chain.at(-1), facing = about(Y, P.pelvis[1]), body = about(Y, P.torso[1]);
    const legs = SIDES.map((s, i) => {
      const sign = i ? -1 : 1, F = P[s], planned = new V(F[0], F[1] + fit.ankle, F[2]), hip = R[s + 'UpperLeg'].clone().sub(R.hips).applyQuaternion(d.hips).add(hips), T = R[s + 'LowerLeg'].clone().sub(R[s + 'UpperLeg']), S = R[s + 'Foot'].clone().sub(R[s + 'LowerLeg']);
      const way = about(Y, lerp(P.pelvis[1], F[4], .5)), ball = (R[s + 'Toes'] ?? R[s + 'Foot']).clone().sub(R[s + 'Foot']), held = ball.clone().applyQuaternion(rot(F[3], F[4], 0)).add(planned); let th, shin, pitch = F[3];
      // an ankle stretches about 47 degrees and pulls up about 25; for the rest the leg moves, while the ball of the foot stays where it is
      for (let n = 0; n < 4; n++) {
        const turned = rot(pitch, F[4], 0); [th, shin] = reach(hip, held.clone().sub(ball.clone().applyQuaternion(turned)), T.length(), S.length(), (P.poles ? new V(...P.poles[i]) : new V(sign * .14, .9, 1)).applyQuaternion(way));
        const bent = new V(0, 0, 1).applyQuaternion(turned).angleTo(shin) - Math.PI / 2, over = bent - clamp(bent, -.82, .44); if (Math.abs(over) < .004) break; pitch += over;
      }
      const swing = (rest, dir) => way.clone().multiply(new Q().setFromUnitVectors(rest.clone().normalize(), dir.clone().applyQuaternion(way.clone().invert())));
      d[s + 'UpperLeg'] = swing(T, th); d[s + 'LowerLeg'] = swing(S, shin);
      d[s + 'Foot'] = rot(pitch, F[4], 0); d[s + 'Toes'] = rot(pitch > 0 ? pitch * .3 : pitch * .85, F[4], 0); return [hip, th.clone().multiplyScalar(T.length()).add(hip)];
    });
    const over = (v) => { if (flip < 0) v.x = -v.x; return v; };      // to the driver's side and back
    SIDES.forEach((s, i) => {
      const sign = i ? -1 : 1, grip = this.hands[i], [from, to, f] = P.hands[i], [ha, hb] = [from, to].map((n) => (n === 'free' ? 0 : 1)), busy = lerp(ha, hb, ease(f));
      let sh = d[top].clone().multiply(rot(.10 * busy, -sign * .16 * busy, sign * (.02 + .012 * breath)));
      const root = R[s + 'Shoulder'] || R[s + 'UpperArm'], sp = root.clone().sub(R[top]).applyQuaternion(d[top]).add(pos[top]), at = () => R[s + 'UpperArm'].clone().sub(root).applyQuaternion(sh).add(sp); let up = at();
      const A = R[s + 'LowerArm'].clone().sub(R[s + 'UpperArm']), B = R[s + 'Hand'].clone().sub(R[s + 'LowerArm']);
      d[s + 'Shoulder'] = sh;
      if (grip) {
        // a relaxed arm, used whenever a hand is free
        const u0 = body.clone().multiply(rot(.10 + P.torso[0] * .35, 0, sign * .10)), l0 = body.clone().multiply(rot(-.22, -sign * .05, sign * .02)), h0 = body.clone().multiply(rot(-.16, -sign * .08, 0));
        const wrist0 = A.clone().applyQuaternion(u0).add(B.clone().applyQuaternion(l0)).add(up);
        const hold = (name) => {
          if (name === 'free') return { q: h0, p: grip.hold.clone().applyQuaternion(h0).add(wrist0), c: 0 };
          const g = HOLDS[name]({ car: this.car, door: P.door, turn: P.turn, stick: P.stick ?? [0, 0, 0], raise: P.raise ?? .1, sign: sign * flip, shoulder: over(up.clone()), thigh: legs[i].map((p) => over(p.clone())) }); over(g.p); over(g.along); over(g.thumb); const q = alignQuat(grip.along, grip.across, g.along, g.thumb);
          return { q, p: g.p, c: g.curl, loose: g.loose ?? 0 };
        };
        const a = hold(from), b = from === to ? a : hold(to), k = ease(f), want = a.q.clone().slerp(b.q, k), point = a.p.clone().lerp(b.p, k), open = Math.sin(Math.PI * clamp(f, 0, 1)), loose = lerp(a.loose ?? 0, b.loose ?? 0, k);
        if (from !== to) point.addScaledVector(Y, .05 * open).addScaledVector(new V(0, 0, -1).applyQuaternion(body), .05 * open);
        const curl = lerp(a.c, b.c, k) * (from !== to && ha && hb ? 1 - .7 * open : 1);
        const pole = new V(sign * .25, -.15, -1).lerp(this.car.saddle ? new V(sign * .95, -.62, -.25) : new V(sign * .62, -1, -.12), busy).applyQuaternion(body);
        // the shoulder goes along with an arm that reaches forward or up; then the arm is laid out from there
        const collar = this.limbs[s].collar; if (collar && busy > 0) { const go = collarAngles(this.arm(s, sign, up, point, want, pole, loose).u.applyQuaternion(d[top].clone().invert()), sign); sh = d[top].clone().multiply(new Q().slerp(collarTurn(collar, sign, go), busy)).multiply(rot(0, 0, sign * (.02 * (1 - busy) + .012 * breath))); up = at(); }
        d[s + 'Shoulder'] = sh; const { upper, lower, hand: h } = this.arm(s, sign, up, point, want, pole, loose); d[s + 'UpperArm'] = upper; d[s + 'LowerArm'] = lower; d[s + 'Hand'] = h;
        for (const n of FINGERS) JOINTS.forEach((j, m) => { const c = grip.curls[n]; if (c) d[s + n + j] = h.clone().multiply(about(grip.axis, c[m] * curl)); });
        d[s + 'ThumbMetacarpal'] = h.clone().multiply(about(grip.across, sign * .10 * curl)).multiply(about(grip.axis, .10 * curl)); d[s + 'ThumbProximal'] = h.clone().multiply(about(grip.axis, .22 * curl)); d[s + 'ThumbDistal'] = h.clone().multiply(about(grip.axis, .34 * curl));
      }
    });
  }
}
