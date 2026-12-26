// Being hit: a short flinch, and going down and getting up again. Works on top of any pose, for all three people.
import { Euler, Quaternion as Q, Vector3 as V } from 'three';
import { alignQuat, clamp } from '../math.js';

const rot = (x, y = 0, z = 0) => new Q().setFromEuler(new Euler(x, y, z, 'YXZ')), smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const DOWN = 1.35, LIE = 2.6, RISE = 1.9;      // seconds
/* Each picture: hips [up, forward], pitch of the hips and of the chest, head, feet [out, up, forward, pitch] and knees, hands [out, up, forward] and where the elbows point.
   Heights and lengths are for legs of .84 m. All numbers run smoothly from one picture to the next. */
const key = (t, hip, pitch, chest, head, foot, knee, hand, elbow) => ({ t, n: [...hip, pitch, chest, head, ...foot.flat(), ...knee.flat(), ...hand.flat(), ...elbow.flat()] });
const BACK = [
  key(.30, [.66, -.10], -.10, .10, .20, [[.12, 0, .10, 0], [.13, 0, -.06, .25]], [[.25, 1], [.30, 1]], [[.30, .95, .30], [.36, 1.02, .22]], [[.5, -1, -.4], [.5, -1, -.4]]),
  key(.66, [.19, -.36], -.50, -.30, .30, [[.13, 0, .22, -.10], [.15, 0, .10, 0]], [[.28, 1], [.34, 1]], [[.46, .52, -.30], [.52, .60, -.16]], [[.6, -.3, -1], [.6, -.3, -1]]),
  key(.92, [.125, -.44], -1.42, -1.50, -1.18, [[.14, .02, .34, -.30], [.20, 0, .16, -.05]], [[.25, 1], [.5, 1]], [[.58, .16, -.72], [.62, .22, -.62]], [[.8, -.2, -.6], [.8, -.2, -.6]]),
  key(1.35, [.115, -.42], -1.555, -1.57, -1.62, [[.16, .055, .40, -1.10], [.24, .03, .24, -.55]], [[.40, 1], [1.1, .7]], [[.60, .055, -.70], [.55, .06, -1.12]], [[.8, -.1, -.3], [.8, -.1, .4]]),
];
const UP = [
  key(.55, [.13, -.40], -.62, -.30, .05, [[.13, .02, .22, -.20], [.17, 0, .06, 0]], [[.25, 1], [.45, 1]], [[.24, .46, .02], [.36, .05, -.66]], [[.6, -.6, -.6], [.7, 0, -.8]]),
  key(.98, [.34, -.20], .42, .72, .20, [[.12, 0, .12, .10], [.16, 0, -.06, .45]], [[.2, 1], [.35, 1]], [[.20, .50, .26], [.33, .10, .16]], [[.6, -.4, -.6], [.7, .1, -.7]]),
  key(1.42, [.62, -.06], .40, .52, .20, [[.11, 0, .10, 0], [.12, 0, -.08, .20]], [[.15, 1], [.2, 1]], [[.18, .56, .24], [.24, .60, .22]], [[.6, -.4, -.7], [.6, -.4, -.7]]),
];
const lying = BACK.at(-1).n, between = (list, from, t) => { let a = { t: 0, n: from }, b = list[0]; for (const k of list) { if (t >= k.t) a = k; else { b = k; break; } b = k; } if (a === b) return a.n; const s = smooth((t - a.t) / (b.t - a.t)); return a.n.map((x, i) => x + (b.n[i] - x) * s); };

export class Fall {
  constructor() { this.reset(); }
  reset() { this.flat = false; this.t = null; this.shake = null; this.lie = LIE; }
  get down() { return this.t !== null; }
  /** On the feet again, or nearly. */
  get rising() { return this.t !== null && this.t > DOWN + this.lie; }
  /** dir: which way the shot flew, in the person's own frame. */
  flinch(dir, power) { const d = dir.clone().setY(0).normalize(); this.shake = { x: d.z * power, z: -d.x * power, t: 0 }; }
  /** flat: was lying already, then the body just goes limp (see prone.js). */
  drop(lie = LIE, flat = false) { if (this.down) return; this.t = 0; this.lie = lie; this.flat = flat; }
  /** Moves time on; true in the moment somebody stands again. */
  step(dt) { if (this.shake && (this.shake.t += dt) > .5) this.shake = null; if (this.t === null) return false; this.t += dt; if (this.t > DOWN + this.lie + RISE) { this.t = null; return true; } return false; }
  /** How much of the pose comes from here. */
  get weight() { return this.t === null || this.flat ? 0 : smooth(this.t / .22) * (1 - smooth((this.t - DOWN - this.lie - 1.42) / .48)); }
  pose(avatar, D, offset) {
    if (this.shake) { const s = this.shake, k = Math.sin(Math.min(1, s.t / .07) * Math.PI / 2) * Math.exp(-s.t * 9), q = rot(s.x * k, 0, s.z * k); for (const n in D) if (!/hips|Leg|Foot|Toes/.test(n)) D[n] = D[n].clone().premultiply(q); }
    const w = this.weight; if (!w) return; const t = this.t, up = t - DOWN - this.lie, n = up > 0 ? between(UP, lying, up) : between(BACK, BACK[0].n, Math.max(t, .0)); place(avatar, D, offset, () => n, w);
  }
}
/** Puts a whole person into a pose of the kind above. numbers(tall): the pose; tall is the height of the hips when standing. w: how much of it. x, roll, turn: hips to the side, tilted and turned. only: 'left', 'right' or 'both' for just those arms and the head. knees: 1 if they point up although the hips are upright. */
export function place(avatar, D, offset, numbers, w, { x = 0, roll = 0, turn = 0, only = null, knees = null } = {}) {
  {
    const R = (n) => avatar.restPos(n), T = (R('leftUpperLeg').distanceTo(R('leftLowerLeg')) + R('leftLowerLeg').distanceTo(R('leftFoot'))) / .84, n = numbers(R('hips').y / T), [hy, hz, pitch, chest, head] = n, L = (R('leftUpperLeg').distanceTo(R('leftLowerLeg')) + R('leftLowerLeg').distanceTo(R('leftFoot'))), S = L / .84, at = (i) => n.slice(i);
    const O = {}, rest = R('hips'), hips = new V(x * S, hy * S, hz * S), H = rot(pitch, turn, roll); O.hips = H; const spine = ['spine', 'chest', 'upperChest'].filter(R), top = spine.at(-1); spine.forEach((b, i) => { const k = (i + 1) / spine.length; O[b] = rot(pitch + (chest - pitch) * k, turn * (1 - 1.5 * k), roll * (1 - 1.4 * k)); }); O.neck = rot(chest + (head - chest) * .5); O.head = rot(head);
    const pos = { hips }; let last = 'hips'; for (const b of spine) { pos[b] = R(b).clone().sub(R(last)).applyQuaternion(O[last]).add(pos[last]); last = b; }
    const two = (a, b, to, pole, A, B) => { const d = to.clone().sub(a), len = clamp(d.length(), Math.abs(A - B) + .01, A + B - .002); d.normalize(); const x = (A * A - B * B + len * len) / (2 * len), h = Math.sqrt(Math.max(0, A * A - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), mid = a.clone().addScaledVector(d, x).addScaledVector(p, h), end = a.clone().addScaledVector(d, len); return { mid, end, u: mid.clone().sub(a).normalize(), l: end.clone().sub(mid).normalize(), p }; };
    ['left', 'right'].forEach((side, i) => {
      const sign = i ? -1 : 1, up = R(side + 'UpperLeg'), kn = R(side + 'LowerLeg'), an = R(side + 'Foot'), [fx, fy, fz, fp] = at(5 + i * 4), [kx, kz] = at(13 + i * 2), hip = up.clone().sub(rest).applyQuaternion(H).add(hips), to = new V(sign * fx, fy, fz).multiplyScalar(S).add(new V(0, an.y, 0)), lying = clamp((-pitch - .9) / .6, 0, 1), up2 = knees ?? lying, pole = new V(sign * kx, up2 * kz, (1 - up2) * kz), r = two(hip, null, to, pole, up.distanceTo(kn), kn.distanceTo(an));
      O[side + 'UpperLeg'] = alignQuat(kn.clone().sub(up).normalize(), new V(0, 0, 1), r.u, r.p); O[side + 'LowerLeg'] = alignQuat(an.clone().sub(kn).normalize(), new V(0, 0, 1), r.l, r.p); O[side + 'Foot'] = rot(fp, sign * .25 * (1 - lying), -sign * .5 * lying); O[side + 'Toes'] = O[side + 'Foot'].clone();
      const sh = R(side + 'Shoulder') ?? R(side + 'UpperArm'), ua = R(side + 'UpperArm'), la = R(side + 'LowerArm'), ha = R(side + 'Hand'), [hx, hyy, hzz] = at(17 + i * 3), [ex, ey, ez] = at(23 + i * 3); O[side + 'Shoulder'] = O[top].clone(); const joint = ua.clone().sub(R(top)).applyQuaternion(O[top]).add(pos[top]), a = two(joint, null, new V(sign * hx, hyy, hzz).multiplyScalar(S), new V(sign * ex, ey, ez), ua.distanceTo(la), la.distanceTo(ha));
      const ru = la.clone().sub(ua).normalize(), rl = ha.clone().sub(la).normalize(), back = new V(0, 0, -1); O[side + 'UpperArm'] = alignQuat(ru, back, a.u, a.p); O[side + 'LowerArm'] = alignQuat(rl, back, a.l, a.p); O[side + 'Hand'] = O[side + 'LowerArm'].clone();
      const before = D[side + 'Hand'] ?? D[side + 'LowerArm']; for (const b of Object.keys(D)) if (b.startsWith(side) && /Thumb|Index|Middle|Ring|Little/.test(b)) O[b] = O[side + 'Hand'].clone().multiply(before.clone().invert()).multiply(D[b]);
    });
    if (only) for (const b in O) if (/Leg|Foot|Toes|hips|spine|chest/i.test(b) || (/^(left|right)/.test(b) && only !== 'both' && !b.startsWith(only))) delete O[b];
    for (const b in O) if (R(b)) D[b] = (D[b] ?? O[b]).clone().slerp(O[b], w); if (!only) offset.lerp(new V(hips.x, hips.y - rest.y, hips.z), w);
  }
}
