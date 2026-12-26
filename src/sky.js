// In the air: falling with arms and legs spread, diving head first, hanging under a parachute with both hands on the
// toggles, and the last metres before the ground. The poses are rows of numbers like those of lying down, so they fit everybody.
import { Quaternion as Q, Vector3 as V } from 'three';
import { F, mix } from './prone.js';

const PI = Math.PI, X = new V(1, 0, 0), Z = new V(0, 0, 1), { max, min, sin, exp, abs } = Math, about = (axis, a) => new Q().setFromAxisAngle(axis, a), hold = (x, a, b) => min(b, max(a, x)), soft = (x) => { x = hold(x, 0, 1); return x * x * (3 - 2 * x); };
const DOWN = [[.45, -1, .1, 0], [.45, -1, .1, 0]], AHEAD = [[.25, .1, 1, 0], [.25, .1, 1, 0]];
/** Belly to the ground, back arched, arms and legs out: the way to fall slowly. */
const FALL = F({ hip: [0, .90, 0], hips: [1.42, 0, 0], chest: [1.18, 0, 0], head: [.62, 0, 0], feet: [[.33, 1.20, -.55, 1.35, 1], [.35, 1.17, -.54, 1.35, 1]], knees: DOWN, hands: [[.55, 1.17, .66, 0], [.56, 1.15, .63, 0]], elbows: [[1, -.25, -.5, 0], [1, -.25, -.5, 0]], fist: .12 });
/** Head first with the arms along the body: the way to fall fast. */
const DIVE = F({ hip: [0, .92, 0], hips: [1.92, 0, 0], chest: [1.86, 0, 0], head: [1.22, 0, 0], feet: [[.13, 1.24, -.76, 1.9, 1], [.14, 1.21, -.77, 1.9, 1]], knees: DOWN, hands: [[.30, .93, .02, 0], [.30, .92, .02, 0]], elbows: [[1, .5, -.2, 0], [1, .5, -.2, 0]], fist: .25 });
const under = (feet, hands, more = {}) => F({ hip: [0, .87, -.03], hips: [.05, 0, 0], chest: [.02, 0, 0], head: [.10, 0, 0], knees: AHEAD, elbows: [[1, -.55, .25, 0], [1, -.55, .25, 0]], fist: .85, feet, hands, ...more });
const LEGS = [[.12, .135, .20, .50, 0], [.10, .165, .12, .62, 0]];
/** Under the canopy: the toggles up, one of them down for a turn, both for braking, and leaning forward for speed. */
const HANG = under(LEGS, [[.27, 1.66, .13, 0], [.27, 1.66, .13, 0]]), LEFT = under(LEGS, [[.33, 1.17, .22, 0], [.26, 1.69, .10, 0]]), RIGHT = under(LEGS, [[.26, 1.69, .10, 0], [.33, 1.17, .22, 0]]), BRAKE = under([[.12, .12, .28, .35, 0], [.11, .13, .22, .42, 0]], [[.34, 1.05, .20, 0], [.34, 1.05, .20, 0]]);
const FAST = under([[.12, .22, -.12, .95, 0], [.11, .26, -.20, 1.05, 0]], [[.24, 1.62, .24, 0], [.24, 1.62, .24, 0]], { hips: [.20, 0, 0], chest: [.16, 0, 0], head: [.0, 0, 0] }), LAND = under([[.12, .10, .30, -.05, 0], [.13, .11, .16, .05, 0]], [[.36, .92, .14, 0], [.36, .92, .14, 0]], { hips: [-.04, 0, 0], head: [.28, 0, 0] });

/** On the line: the left arm up along it, the legs trailing. */
const PULL = F({ hip: [0, .90, 0], hips: [.10, .12, 0], chest: [.02, .16, 0], head: [-.12, .10, 0], feet: [[.10, .16, -.22, .95, 0], [.09, .30, -.40, 1.30, 0]], knees: AHEAD, hands: [[.12, 1.93, .10, 0], [.40, .98, -.16, 0]], elbows: [[.7, -.2, .5, 0], [1, -.1, -.5, 0]], fist: .8 });
/** The glider: flat in the air, arms and legs spread to hold the cloth. */
const WING = F({ hip: [0, .90, 0], hips: [1.50, 0, 0], chest: [1.38, 0, 0], head: [.72, 0, 0], feet: [[.31, .93, -.80, 1.5, 1], [.31, .93, -.80, 1.5, 1]], knees: DOWN, hands: [[.66, .96, .16, 0], [.66, .96, .16, 0]], elbows: [[.3, .1, 1, 0], [.3, .1, 1, 0]], fist: .55 });
/** Holding on to a wall in front of you. */
const CLING = F({ hip: [0, .78, -.10], hips: [.12, 0, 0], chest: [.02, 0, 0], head: [-.22, 0, 0], feet: [[.15, .44, .24, -.55, 0], [.13, .20, .26, -.40, 0]], knees: [[.75, .2, .6, 0], [.6, .2, .8, 0]], hands: [[.15, 1.62, .32, 0], [.24, 1.36, .32, 0]], elbows: [[.9, -.7, -.1, 0], [.9, -.8, -.1, 0]], fist: .6 });
/** Standing with the head down: the arms hang a little. */
const UNDER = F({ hip: [0, .885, 0], hips: [.02, 0, 0], chest: [.04, 0, 0], head: [-.10, 0, 0], feet: [[.16, .10, .03, 0, 0], [.15, .10, -.07, 0, 0]], knees: AHEAD, hands: [[.44, 1.20, .20, 0], [.46, 1.12, .16, 0]], elbows: [[1, .3, -.4, 0], [1, .2, -.4, 0]], fist: .35 });
/** Low on the roof of something that moves. */
const low = (feet) => F({ hip: [0, .60, -.06], hips: [.52, .30, 0], chest: [.46, .18, 0], head: [-.05, 0, 0], feet, knees: [[.45, 0, 1, 0], [.55, 0, 1, 0]], hands: [[.50, .72, .34, 0], [.52, .84, -.12, 0]], elbows: [[1, .1, -.5, 0], [1, .1, -.5, 0]], fist: .3 }), SURF = low([[.24, .10, .22, 0, 0], [.22, .10, -.24, 0, 0]]), PERCH = low([[.075, .10, .17, 0, 0], [.075, .10, -.17, 0, 0]]);
const MORE = { perch: PERCH, pull: PULL, wing: WING, cling: CLING, under: UNDER, surf: SURF, skate: SURF }, FIRM = ['cling', 'under', 'surf', 'perch', 'skate'];

export class Sky {
  constructor(walk) { this.walk = walk; this.reset(); }
  reset() { this.mode = null; this.w = 0; this.open = 0; this.turn = this.dive = this.brake = this.land = 0; this.roll = this.pitch = 0; this.t = 0; this.want = {}; this.jolt = 0; for (const n in MORE) this[n] = 0; }
  /** True as long as the ground does not count. */
  get on() { return !!this.mode; }
  /** mode: ride (standing in the plane), fall, hang; null: on the ground again. */
  /** pull, wing, cling, under, surf: with the grapple and the glider. soft: goes over into it out of standing or running. */
  go(mode, soft = false) { if (mode === 'hang' && this.mode !== 'hang') this.jolt = 1; if (mode && !this.mode) { this.w = mode === 'ride' || soft ? 0 : 1; this.open = mode === 'hang' ? 1 : 0; for (const n in MORE) this[n] = n === mode ? 1 : 0; } this.mode = mode; if (!mode) this.reset(); }
  /** want: turn -1 (right) to 1 (left), dive and brake and land 0 to 1, roll and pitch: how the body swings, radians. */
  step(dt, want = this.want) {
    this.want = want; this.t += dt; const k = (r) => 1 - exp(-dt * r), to = (n, v, r) => { this[n] += ((v ?? 0) - this[n]) * k(r); }; to('turn', want.turn, 7); to('dive', want.dive, 4); to('brake', want.brake, 6); to('land', want.land, 6); to('roll', want.roll, want.fast ?? 5); to('pitch', want.pitch, want.fast ?? 4); for (const n in MORE) to(n, this.mode === n ? 1 : 0, want.swift ?? 8); to('open', this.mode === 'hang' ? 1 : 0, 5.5); to('w', this.mode === 'ride' ? 0 : 1, 9); this.jolt *= exp(-dt * 1.5);
  }
  /** The body stood upright for whoever lays out arms and weapon, and turned back afterwards (back = true). */
  upright(D, offset, back = false) { if (!this.T) return; const T = back ? this.T : this.T.clone().invert(); for (const n in D) if (D[n]) D[n] = D[n].clone().premultiply(T); offset.add(this.rest).sub(this.pivot).applyQuaternion(T).add(this.pivot).sub(this.rest); }
  /** A direction in the world as the upright body sees it. root: how the person stands in the world. */
  seen(dir, root) { const l = dir.clone().applyQuaternion(root.clone().invert()); if (this.T) l.applyQuaternion(this.T.clone().invert()); return { yaw: Math.atan2(l.x, l.z), pitch: Math.atan2(l.y, Math.hypot(l.x, l.z)) }; }
  /** Writes the pose: D is a turn for every bone, offset the movement of the hips. */
  pose(D, offset) {
    const p = this.walk.prone, { t } = this; if (!this.on || !p.ready || this.w < .005) return; const s = this.turn, calm = min(1, FIRM.reduce((a, n) => a + this[n], 0)), wild = 1 - this.open; let f = mix(FALL, DIVE, soft(this.dive));
    if (this.open > .002) { let h = mix(mix(HANG, s > 0 ? LEFT : RIGHT, min(1, abs(s))), FAST, soft(this.dive)); h = mix(mix(h, BRAKE, soft(this.brake)), LAND, soft(this.land)); f = mix(f, h, soft(this.open)); } for (const n in MORE) if (this[n] > .002) f = mix(f, n === 'skate' ? this.want.row ?? MORE[n] : MORE[n], soft(this[n])); f = [...f]; if (this.skate > .002 && this.want.toes) { const u = soft(this.skate); f[47] = .15 + (this.want.toes[0] - .15) * u; f[48] = -.15 + (this.want.toes[1] + .15) * u; } { const { step: a = 0, stride: b = 0 } = this.want; if (b > .01) for (let i = 0; i < 2; i++) { const q = a + i * PI; f[12 + i * 5 + 2] += .17 * b * sin(q); f[12 + i * 5 + 1] += .07 * b * max(0, Math.cos(q)); f[30 + i * 4 + 2] -= .10 * b * sin(q); } }
    // the wind shakes arms and legs, and under the canopy the legs swing a little
    const shake = wild * (.6 + .4 * this.dive) * (1 - calm) * (1 - .45 * this.wing); for (let i = 0; i < 2; i++) { const q = i * 2.1; f[12 + i * 5 + 1] += .018 * shake * sin(t * 13 + q) + .012 * this.open * sin(t * 1.9 + q); f[12 + i * 5 + 2] += .02 * shake * sin(t * 9.3 + q * 2) + (.035 * sin(t * 1.55 + q * .4) + .16 * this.jolt * sin(t * 7 + q * .2)) * this.open; f[30 + i * 4 + 1] += .016 * shake * sin(t * 15.1 + q); f[30 + i * 4 + 2] += .014 * shake * sin(t * 11.7 + q); } f[5] += -.35 * s * wild * (1 - calm); f[8] += -.25 * s * wild * (1 - calm);
    const O = p.solve(f), T = about(Z, this.roll).multiply(about(X, this.pitch + .30 * this.jolt * sin(t * 5) * this.open)), pivot = new V(0, 1.36 * p.S, 0).lerp(new V(0, .92 * p.S, 0), wild), at = O.at.clone().sub(pivot).applyQuaternion(T).add(pivot), w = this.w;
    this.T = T; this.pivot = pivot; this.rest = p.R.hips; for (const n in O.turns) { const q = O.turns[n].premultiply(T); D[n] = D[n] ? D[n].clone().slerp(q, w) : q; } offset.lerp(at.sub(p.R.hips), w);
  }
}
