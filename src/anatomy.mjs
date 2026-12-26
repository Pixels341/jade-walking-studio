// How shoulders, elbows and knees of a person turn, kept for every pose, wherever it comes from (camera, walking, driving, eating):
// - an elbow is a hinge: it bends one way only, up to 150 degrees, and never sideways. Where the forearm points somewhere else, it is the
//   whole upper arm that turns in the shoulder; so the upper arm is turned here until the hinge fits. Nothing moves away from its place.
// - palm up and palm down come from the forearm (about 90 degrees each way), and from the shoulder too when the arm is straight.
// - the shoulder joint sits on the collarbone: a raised arm lifts it, reaching forward draws it forward, reaching back draws it back.
import * as THREE from 'three';
import { alignQuat, approach, axisAngle, clamp, limitAngle, signedAngle, swingQuat } from './math.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), FWD = V(0, 0, 1), SIDES = ['left', 'right'], DEG = Math.PI / 180;
export const smooth01 = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const ELBOW_MAX = 150 * DEG, FOREARM_MAX = 95 * DEG;
/** How sure the bend itself shows the direction of the hinge: a straight arm shows none. */
export const hingeTrust = (sin) => smooth01((sin - .07) / .33);

/** Turn of the upper and lower part that lies along u and f with the hinge across the bend. rest: { a, b, n } as in restLimbs. */
export function hinged(rest, u, f) {
  const n = u.clone().cross(f), k = hingeTrust(n.length()), n2 = n.normalize().multiplyScalar(k).addScaledVector(rest.n.clone().applyQuaternion(swingQuat(rest.a, u)), 1 - k);
  return [alignQuat(rest.a, rest.n, u, n2), alignQuat(rest.b, rest.n, f, n2)];
}

/** Directions of the limbs at rest. */
export function restLimbs(avatar) {
  const out = {}, d = (a, b) => { const p = avatar.restPos(a), q = avatar.restPos(b); return p && q ? q.clone().sub(p).normalize() : null; };
  for (const s of SIDES) {
    const u = d(s + 'UpperArm', s + 'LowerArm'), f = d(s + 'LowerArm', s + 'Hand'), t = d(s + 'UpperLeg', s + 'LowerLeg'), c = d(s + 'LowerLeg', s + 'Foot');
    out[s] = { arm: u && f ? { a: u, b: f, n: u.clone().cross(FWD).normalize() } : null, leg: t && c ? { a: t, b: c, n: t.clone().cross(V(0, 0, -1)).normalize() } : null, collar: d(s + 'Shoulder', s + 'UpperArm') };
  }
  return out;
}

/** What a limb does, in radians: bend, how far the hinge is off the plane it bends in, twist of the lower part against the hinge. */
export function measure(rest, A, B) {
  const u = rest.a.clone().applyQuaternion(A), f = rest.b.clone().applyQuaternion(B), n = u.clone().cross(f), sin = n.length(), hinge = rest.n.clone().applyQuaternion(A);
  const off = sin > 1e-4 ? signedAngle(hinge, n, u) : 0, pure = alignQuat(rest.b, rest.n, f, hinge), twist = signedAngle(rest.n.clone().applyQuaternion(pure), rest.n.clone().applyQuaternion(B), f);
  return { u, f, n, sin, bend: Math.atan2(sin, u.dot(f)), off, twist, hinge };
}

/** Turns the upper part of a limb around itself until its hinge lies across the bend; the forearm keeps its direction. */
export function fitHinge(rest, D, up, low, end, max = ELBOW_MAX) {
  const A = D[up], B = D[low]; if (!rest || !A || !B) return;
  let m = measure(rest, A, B);
  if (m.bend > max && m.sin > 1e-3) {
    const back = axisAngle(m.n.clone().normalize(), max - m.bend); D[low] = B.clone().premultiply(back); if (D[end]) D[end] = D[end].clone().premultiply(back); m = measure(rest, A, D[low]);
  }
  const k = hingeTrust(m.sin); if (k > 0 && Math.abs(m.off) > 1e-4) { D[up] = A.clone().premultiply(axisAngle(m.u, m.off * k)); m = measure(rest, D[up], D[low]); }
  // the shin turns against the thigh only a little; the rest of a turned-out foot comes from the hip
  if (end.endsWith('Foot')) { const over = m.twist - clamp(m.twist, -.45, .45); if (Math.abs(over) > 1e-4) D[low] = D[low].clone().premultiply(axisAngle(m.f, -over)); if (D[end]) D[end] = limitAngle(D[end].clone(), D[low], 1.0); }
}
/** The same for all four limbs of a pose. */
export function fitPose(rest, D) {
  if (!rest) return D;
  for (const s of SIDES) { fitHinge(rest[s].arm, D, s + 'UpperArm', s + 'LowerArm', s + 'Hand'); fitHinge(rest[s].leg, D, s + 'UpperLeg', s + 'LowerLeg', s + 'Foot', 155 * DEG); }
  return D;
}

/** Where the collarbone goes with an arm that points along u (seen from the chest; side +1 = left): lift, forward, roll. */
export function collarAngles(u, side) {
  const out = u.x * side, e = Math.acos(clamp(-u.y, -1, 1)), up = clamp((e - 30 * DEG) / (150 * DEG), 0, 1), level = Math.sqrt(Math.max(0, 1 - u.y * u.y));
  // Up to about 28 degrees of lift; a raised arm draws the shoulder blade back again, so reaching forward counts most at chest height.
  const lift = 28 * DEG * up, fwd = (u.z > 0 ? 15 : 11) * DEG * u.z * (1 - .6 * smooth01((up - .45) / .5)) + 9 * DEG * clamp(-out, 0, 1) * level;
  return { lift, fwd: fwd - 6 * DEG * up * clamp(out, 0, 1), roll: -14 * DEG * up };
}

/** The turn of a collarbone with these angles. s0: its direction at rest, sg: +1 left, -1 right. */
export function collarTurn(s0, sg, { lift, fwd, roll }) {
  const y = Math.asin(clamp(s0.y, -1, 1)) + lift, z = Math.atan2(s0.z, s0.x * sg) + fwd, goal = V(sg * Math.cos(y) * Math.cos(z), Math.sin(y), Math.cos(y) * Math.sin(z));
  return axisAngle(goal, sg * roll).multiply(swingQuat(s0, goal));
}

/** Collarbones that go along with the arms, together with a shrug the camera has seen. */
export class Collars {
  constructor() { this.now = { left: null, right: null }; }
  /** Top: turn of the upper chest. u: direction of the upper arm. Writes D[side + 'Shoulder']. */
  step(rest, D, Top, side, u, dt, amount = 1) {
    const s0 = rest?.[side]?.collar; if (!s0) return;
    const name = side + 'Shoulder', sg = side === 'left' ? 1 : -1, inv = Top.clone().invert(), want = collarAngles(u.clone().applyQuaternion(inv), sg);
    const c = this.now[side] ??= { lift: 0, fwd: 0, roll: 0 }; for (const k in c) c[k] = approach(c[k], want[k] * amount, 18, dt);
    // what the camera saw of the shoulder itself; it already contains part of this movement
    const seen = s0.clone(); if (D[name]) seen.applyQuaternion(inv.clone().multiply(D[name]));
    const tilt = (v) => Math.asin(clamp(v.y, -1, 1)), turn = (v) => Math.atan2(v.z, v.x * sg), mL = tilt(seen) - tilt(s0), mF = turn(seen) - turn(s0);
    const both = (a, b) => (a * b > 0 ? Math.sign(a) * Math.max(Math.abs(a), Math.abs(b)) + .25 * Math.sign(a) * Math.min(Math.abs(a), Math.abs(b)) : a + b);
    const lift = clamp(both(c.lift, mL), -.21, .60), fwd = clamp(both(c.fwd, mF), -.36, .42);
    D[name] = Top.clone().multiply(collarTurn(s0, sg, { lift, fwd, roll: c.roll }));
  }
}

/** Turn of the palm around the forearm that is needed on top of the bare hinge. Counted from thumb-in all the way round to palm up, the way a real arm goes. */
export function palmRoll(rest, side, f, elbow, direction, palm) {
  const d = direction.clone().normalize(), use = d.lengthSq() > .9 && f.dot(d) > -.5 ? d : f, base = rest.palm0.clone().applyQuaternion(elbow).projectOnPlane(f), p = palm.clone().projectOnPlane(use).normalize().applyQuaternion(swingQuat(use, f)).projectOnPlane(f);
  if (base.lengthSq() < .2 || p.lengthSq() < .2) return 0;
  const sup = side === 'left' ? -1 : 1; let r = signedAngle(base, p, f) * sup; if (r < -150 * DEG) r += 2 * Math.PI; return r * sup;
}
