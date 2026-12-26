import * as THREE from 'three';

export const UP = Object.freeze(new THREE.Vector3(0, 1, 0));
export const DOWN = Object.freeze(new THREE.Vector3(0, -1, 0));
export const FORWARD = Object.freeze(new THREE.Vector3(0, 0, 1));
export const RIGHT = Object.freeze(new THREE.Vector3(1, 0, 0));
export const IDENTITY = Object.freeze(new THREE.Quaternion());

export const vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const clamp01 = (v) => clamp(v, 0, 1);
export const lerp = (a, b, t) => a + (b - a) * t;
export const remap01 = (v, lo, hi) => clamp01((v - lo) / (hi - lo));

/** Frame-rate independent exponential smoothing factor. */
export const damp = (rate, dt) => 1 - Math.exp(-rate * dt);

/** Moves `current` toward `target` at `rate` per second (exponential). */
export const approach = (current, target, rate, dt) => current + (target - current) * damp(rate, dt);

const _x = new THREE.Vector3();
const _y = new THREE.Vector3();
const _z = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _qa = new THREE.Quaternion();
const _qb = new THREE.Quaternion();

/**
 * Rotation whose local X axis points along `primary` and whose XY plane
 * contains `secondary`.
 */
export function basisQuat(primary, secondary, out = new THREE.Quaternion()) {
  _x.copy(primary).normalize();
  _z.crossVectors(_x, secondary);
  if (_z.lengthSq() < 1e-10) _z.crossVectors(_x, Math.abs(_x.y) < 0.9 ? UP : RIGHT);
  _z.normalize();
  _y.crossVectors(_z, _x);
  _m.makeBasis(_x, _y, _z);
  return out.setFromRotationMatrix(_m);
}

/**
 * Rotation that maps direction a0 exactly onto a1 and brings b0 as close as
 * possible to b1 (b vectors are only used to fix the twist around a).
 */
export function alignQuat(a0, b0, a1, b1, out = new THREE.Quaternion()) {
  basisQuat(a0, b0, _qa);
  basisQuat(a1, b1, _qb);
  return out.copy(_qb).multiply(_qa.invert());
}

/** Shortest rotation that turns direction `from` into direction `to`. */
export function swingQuat(from, to, out = new THREE.Quaternion()) {
  _x.copy(from).normalize();
  _y.copy(to).normalize();
  return out.setFromUnitVectors(_x, _y);
}

/** Signed angle from a to b around `axis`, measured in the plane perpendicular to the axis. */
export function signedAngle(a, b, axis) {
  _z.copy(axis).normalize();
  _x.copy(a).projectOnPlane(_z);
  _y.copy(b).projectOnPlane(_z);
  if (_x.lengthSq() < 1e-12 || _y.lengthSq() < 1e-12) return 0;
  const cross = new THREE.Vector3().crossVectors(_x, _y);
  return Math.atan2(cross.dot(_z), _x.dot(_y));
}

export function axisAngle(axis, angle, out = new THREE.Quaternion()) {
  _x.copy(axis).normalize();
  return out.setFromAxisAngle(_x, angle);
}

/** Limits the rotation angle of `q` (relative to `ref`) to `maxAngle` radians. */
export function limitAngle(q, ref, maxAngle) {
  const angle = q.angleTo(ref);
  if (angle > maxAngle) q.copy(ref).slerp(q, maxAngle / angle);
  return q;
}

export const midpoint = (a, b, out = new THREE.Vector3()) => out.copy(a).add(b).multiplyScalar(0.5);
export const dir = (from, to, out = new THREE.Vector3()) => out.copy(to).sub(from).normalize();

/**
 * Direction the palm faces, from the wrist→index and wrist→little-finger
 * vectors. The cross-product order depends on the hand's side so the result
 * points out of the palm for both hands.
 */
export function palmNormal(side, toIndex, toLittle, out = new THREE.Vector3()) {
  if (side === 'left') out.crossVectors(toLittle, toIndex);
  else out.crossVectors(toIndex, toLittle);
  return out.normalize();
}

/** Spherical blend between two quaternions, returning a new quaternion. */
export const slerpQ = (a, b, t) => a.clone().slerp(b, clamp01(t));
