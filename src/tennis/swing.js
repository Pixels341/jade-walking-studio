// How somebody holds and swings a racket: waiting, taking it back, hitting, following through, and the serve. Works for you and for computer players.
// Places are seen from the middle between the shoulders, in the person's own frame (x = their left, y = up, z = forward). The racket's turn is told in four angles:
// yaw round the upright (0: it points to the right with the strings looking forward, 90°: forward, 180°: left), pitch (over the head: 0 up, below 0 behind), lift: how far its head is up, roll: opens the face.
import { Euler, Matrix4, Quaternion as Q, Vector3 as V } from 'three';
import { clamp, lerp } from '../math.js';
import { Hold, smooth } from '../guns/hold.js';
import { HEAD } from './racket.js';

const rot = (x, y, z = 0) => new Q().setFromEuler(new Euler(x, y, z, 'YXZ')), about = (x, y, z, a) => new Q().setFromAxisAngle(new V(x, y, z), a), { PI, max, min, abs, sin, cos } = Math, UPPER = /^(neck|head|left|right)(?!.*(Leg|Foot|Toe))/;
const SLANT = .42;   // the racket lies slantwise in the hand
/** g: the grip; y p l r: the four angles; w: turn of the chest (left is more than 0), b: how far it leans forward, h: other hand on the racket (0..1), a: how far up the handle it holds. t: seconds before or after the ball is hit. */
const K = (t, g, y, p, l, r, w, b, h = 0, a = .26) => ({ t, v: [...g, y, p, l, r, w, b, h, a] });
export const READY = K(0, [-.05, -.30, .37], 1.95, 0, .72, 0, 0, .10, 1).v, RUN = K(0, [-.16, -.26, .30], 1.75, 0, .95, 0, 0, .10, .35).v;
/** hit: the key that is replaced by where the ball really is. */
const STROKES = {
  fore: { back: K(0, [-.50, -.06, -.12], -1.15, 0, .85, .1, -.92, .04, 0).v, keys: [K(-.17, [-.47, -.36, -.20], -1.45, 0, -.22, .18, -.80, .10), null, K(.13, [-.02, .02, .50], 1.00, 0, .42, .30, .34, .06), K(.30, [.24, .12, .22], 2.25, 0, .72, .55, .66, .02, .45, .20), K(.62, [.02, -.22, .36], 2.05, 0, .74, .1, .10, .08, 1)], face: 0, twist: -.10 },
  back: { back: K(0, [.36, -.14, .02], 4.15, 0, .75, 0, .92, .04, 1, .11).v, keys: [K(-.17, [.34, -.40, -.04], 4.45, 0, -.20, 0, .80, .12, 1, .11), null, K(.13, [-.02, -.02, .50], 1.95, 0, .40, 0, -.30, .06, 1, .11), K(.30, [-.24, .10, .24], .55, 0, .85, 0, -.60, .02, .9, .11), K(.62, [-.06, -.26, .36], 1.80, 0, .74, 0, -.05, .08, 1)], face: PI, twist: .16 },
  // sliced: from above, with an open face
  fslice: { back: K(0, [-.42, .16, -.04], -.95, 0, 1.15, -.2, -.75, .02, 0).v, keys: [K(-.17, [-.44, .12, -.06], -1.10, 0, .80, -.35, -.66, .06), null, K(.14, [-.08, -.26, .54], .75, 0, .06, -.45, .22, .14), K(.62, [-.04, -.28, .36], 1.90, 0, .72, 0, 0, .10, 1)], face: 0, twist: -.16 },
  bslice: { back: K(0, [.30, .16, .10], 3.95, 0, 1.05, .2, .85, .02, .8, .24).v, keys: [K(-.17, [.30, .10, .06], 4.10, 0, .70, .3, .76, .06, .5, .24), null, K(.14, [-.24, -.24, .46], 2.10, 0, .05, .40, -.05, .14, 0), K(.62, [-.05, -.28, .36], 1.90, 0, .72, 0, 0, .10, 1)], face: PI, twist: .34 },
  over: { back: K(0, [-.34, .20, -.10], 0, -.75, PI / 2, 0, -.62, -.12).v, keys: [K(-.16, [-.26, .26, -.12], 0, -2.45, PI / 2, 0, -.50, -.08), null, K(.12, [.02, .10, .52], .25, 1.55, PI / 2, 0, .30, .30), K(.32, [.26, -.36, .28], .55, 2.35, PI / 2, 0, .42, .30, .3, .2), K(.72, [-.04, -.30, .36], 1.90, 0, .72, 0, 0, .10, 1)], face: 0, up: true, twist: .04 },
};
STROKES.serve = STROKES.over;
export const DOWN = .17, AFTER = .74;
/** A smooth way through all keys, fastest where they lie far apart. */
function along(keys, t) {
  const n = keys.length; if (t <= keys[0].t) return keys[0].v; if (t >= keys[n - 1].t) return keys[n - 1].v; let i = 0; while (t > keys[i + 1].t) i++; const a = keys[i], b = keys[i + 1], p = keys[i - 1], q = keys[i + 2], d = b.t - a.t, u = (t - a.t) / d, u2 = u * u, u3 = u2 * u;
  return a.v.map((x, k) => { const y = b.v[k], s = (y - x) / d, m0 = p ? (y - p.v[k]) / (b.t - p.t) : 0, m1 = q ? (q.v[k] - x) / (q.t - a.t) : 0, lim = (m, o) => (o * s <= 0 ? 0 : clamp(m, -3 * abs(s), 3 * abs(s))), w0 = p ? lim(m0, (x - p.v[k]) / (a.t - p.t)) : 0, w1 = q ? lim(m1, (q.v[k] - y) / (q.t - b.t)) : 0; return x * (2 * u3 - 3 * u2 + 1) + y * (3 * u2 - 2 * u3) + d * (w0 * (u3 - 2 * u2 + u) + w1 * (u3 - u2)); });
}
const mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);

/** The racket's turn from its angles. */
export const angled = (y, p, l, r) => about(0, 1, 0, y).multiply(about(1, 0, 0, p)).multiply(about(0, 0, 1, PI / 2 - l)).multiply(about(0, 1, 0, r));

export class Swing {
  /** frame: an avatar or a light body: whoever has restPos and bones. */
  constructor(frame) { this.hold = frame.tennisHold ??= new Hold(frame); this.ready = this.hold.ready; this.frame = frame; this.now = [...READY]; this.k = 0; this.stroke = null; this.t = 0; this.load = 0; if (this.ready) this.grip(); }
  /** How the racket lies in the right hand, and which way a hand has to turn for a racket. */
  grip() {
    const h = this.hand = this.hold.fits.nightjar.right.hand, a = h.along.clone(), t = h.across.clone(), S = t.clone().multiplyScalar(cos(SLANT)).addScaledVector(a, sin(SLANT)), F = t.clone().cross(a), X = S.clone().cross(F); this.lie = new Q().setFromRotationMatrix(new Matrix4().makeBasis(X, S, F)); this.back = this.lie.clone().invert();
    const R = this.hold.seat.rest; this.mid = R.leftUpperArm.clone().add(R.rightUpperArm).multiplyScalar(.5); this.arm = R.rightUpperArm.distanceTo(R.rightLowerArm) + R.rightLowerArm.distanceTo(R.rightHand); this.size = this.arm / .50;
  }
  /** How high this person meets a serve. */
  get high() { return this.mid.y + this.arm * .93 + HEAD * .92; }
  /** The strokes one after another: take back (load 0..1), then go(kind, at), at: the time until the ball is hit. */
  go(stroke, until) { this.stroke = STROKES[stroke] ? stroke : 'fore'; this.t = -until; this.from = [...this.now]; this.start = -until; }
  drop() { this.stroke = null; }
  get busy() { return this.stroke !== null; }
  /** Where the racket is when the ball at c (person's own frame) is hit. */
  key(name, c) {
    const s = STROKES[name], m = this.mid, x = c.x - m.x, y = c.y - m.y, z = c.z - m.z; if (s.up) { const side = clamp(-x * .5 - .10, -.35, .35); const l = PI / 2 - side, q = angled(0, .06, l, 0), S = new V(0, 1, 0).applyQuaternion(q); return [x - S.x * HEAD, y - S.y * HEAD, z - S.z * HEAD - .02, 0, .06, l, 0, s.twist, .10, 0, .2]; }
    // the racket points out to the side, up for high balls and down for low ones
    const l = clamp((y + .22) * .55, -.62, .85), yaw = s.face + (s.face ? -1 : 1) * clamp((z - .30) * .5, -.30, .45), q = angled(yaw, 0, l, 0), S = new V(0, 1, 0).applyQuaternion(q), two = name === 'back' ? 1 : 0; return [x - S.x * HEAD, y - S.y * HEAD, z - S.z * HEAD, yaw, 0, l, name.endsWith('slice') ? (s.face ? .3 : -.3) : 0, s.twist, .10 + clamp(-y * .22, 0, .16), two, .11];
  }
  /**
   * D, offset: the pose so far, both are changed. s: { on: the racket is used (0..1), run 0..1, load 0..1 with side 'fore'|'back'|'over'|…, ball: where it is or will be hit (person's frame) or null, look: which way the head turns (yaw, pitch), left: a place for the other hand, or null }
   */
  pose(D, offset, dt, s) {
    if (!this.ready) return; const ease = (r) => 1 - Math.exp(-dt * r); this.k += ((s.on ?? 1) - this.k) * ease(6); if (this.k < .002) return; let to;
    if (this.stroke) {
      const S = STROKES[this.stroke]; this.t += dt; if (s.ball) this.spot = (this.spot ?? new V()).copy(s.ball); const hit = { t: 0, v: this.key(this.stroke, this.spot ?? new V(-.7, 1, .5)) }, keys = S.keys.map((k) => k ?? hit); if (this.start < -DOWN - .02) keys.unshift({ t: min(this.start, -DOWN - .05), v: this.from }); else { keys[0] = { t: min(this.start, -.03), v: mix(keys[0].v, this.from, clamp(1 - (-this.start - .03) / (DOWN - .03), 0, .75)) }; }
      this.now = along(keys, this.t).slice(); if (this.t > keys.at(-1).t) { this.stroke = null; this.spot = null; }
    } else { const rest = mix(READY, RUN, s.run ?? 0); this.load += ((s.load ?? 0) - this.load) * ease(11); this.side = s.load > 0 ? s.side ?? 'fore' : this.side ?? 'fore'; to = this.load > .01 ? mix(rest, (STROKES[this.side] ?? STROKES.fore).back, smooth(this.load)) : rest; this.now = mix(this.now, to, ease(13)); }
    const [x, y, z, yaw, pitch, lift, roll, twist, lean, two, up] = this.now, k = this.k, Z = this.size, get = (n, from) => D[n] ?? D[from] ?? new Q();
    // the chest turns and leans; everything above it goes along, the head keeps its eyes on the ball
    const chain = ['spine', 'chest', 'upperChest'].filter((n) => this.hold.seat.rest[n]), top = chain.at(-1), part = { spine: .34, chest: .70, upperChest: 1 }; let all = null; for (const n of chain) { const f = n === top ? 1 : part[n], q = rot(lean * f * k, twist * f * k); D[n] = q.clone().multiply(get(n, 'hips')); all = q; }
    for (const n in D) if (UPPER.test(n) && n !== 'head' && n !== 'neck') D[n] = all.clone().multiply(D[n]); const look = rot(-(s.look?.pitch ?? 0), s.look?.yaw ?? 0); D.head = get('head', top).clone().slerp(look, .80 * k); D.neck = get('neck', top).clone().slerp(all.clone().slerp(look, .5), .75 * k);
    if (this.stroke === 'over' || this.stroke === 'serve' || (this.side === 'over' && this.load > .3) || lift > 1.35) { const e = clamp((lift - 1.2) / .3, 0, 1) * k * .30; if (D.rightShoulder) D.rightShoulder = about(0, 0, 1, -e).multiply(D.rightShoulder); }
    // both hands
    const m = this.mid.clone().add(offset), q = angled(yaw, pitch, lift, roll), G = new V(x, y, z).multiplyScalar(1); if (!this.stroke || abs(this.t) > .02) G.multiplyScalar(lerp(1, Z, .8)); G.add(m); const h = q.clone().multiply(this.back);
    this.hold.touch(D, offset, 'right', G, k, { along: this.hand.along.clone().applyQuaternion(h), thumb: this.hand.across.clone().applyQuaternion(h), curl: 1 });
    const S = new V(0, 1, 0).applyQuaternion(q), F = new V(0, 0, 1).applyQuaternion(q); if (two > .02) { const P = F.clone().multiplyScalar(-1), T = S.clone().multiplyScalar(up > .18 ? .8 : 1).addScaledVector(F, 0).normalize(), A = T.clone().cross(P).normalize(); this.hold.touch(D, offset, 'left', G.clone().addScaledVector(S, up), two * k, { along: A, thumb: T, curl: up > .18 ? .75 : 1 }); }
    const free = (1 - two) * k; if (s.left && free > .02) this.hold.touch(D, offset, 'left', s.left.clone(), free * (s.leftK ?? 1), s.how ?? null); else if (free > .02) { const c = clamp((-twist - .10) / .5, 0, 1), up2 = clamp((lift - 1.2) / .3, 0, 1) * c, w = new V(.34, -.28, .24).lerp(new V(.06, -.06 + .34 * up2, .50), c); /* it points at the coming ball, and up at a high one */ this.hold.touch(D, offset, 'left', w.multiplyScalar(Z).add(m), free * .85); }
  }
  /** The racket's place from the right hand: p, q in the world (q: turned from its rest). */
  place(o, p, q) { o.quaternion.copy(q).multiply(this.lie); o.position.copy(this.hand.hold).applyQuaternion(q).add(p); o.updateMatrixWorld(true); }
}

