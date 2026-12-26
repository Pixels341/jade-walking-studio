// Moves the in-between joints of the arms (made by person/joints.mjs), so that they stay round when they bend and turn:
// the shoulder only follows the direction of the arm and never its twist, the twist is shared out along the upper arm and the forearm,
// and the elbow keeps its point.
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), ID = Q();
/** The part of q that turns around axis, as an angle from -PI to PI. */
export function twistOf(q, axis) { const d = q.x * axis.x + q.y * axis.y + q.z * axis.z; let a = 2 * Math.atan2(d, q.w); if (a > Math.PI) a -= 2 * Math.PI; else if (a < -Math.PI) a += 2 * Math.PI; return a; }

export class Limbs {
  /** null for a model without these joints. */
  static of(vrm) { const l = new Limbs(vrm); return l.arms.length ? l : null; }
  constructor(vrm) {
    this.arms = []; const h = vrm.humanoid, named = new Map(), clean = (o) => (o.userData?.name ?? o.name).replaceAll('_', ' ');
    vrm.scene.traverse((o) => { if (/^Arm (Left|Right) /.test(clean(o))) named.set(clean(o), o); });
    if (!named.size) return;
    // How everything stands at rest, seen from the model itself.
    vrm.scene.updateWorldMatrix(true, true); const back = vrm.scene.matrixWorld.clone().invert(), M = new THREE.Matrix4();
    const rest = (o) => { const p = V(), q = Q(), s = V(); M.multiplyMatrices(back, o.matrixWorld).decompose(p, q, s); return { p, q, s: s.x }; };
    for (const side of ['left', 'right']) {
      const S = side === 'left' ? 'Left' : 'Right', s = side === 'left' ? 1 : -1, get = (n) => named.get(`Arm ${S} ${n}`), raw = (n) => h.getRawBoneNode(side + n);
      const U = raw('UpperArm'), L = raw('LowerArm'), H = raw('Hand'); if (!get('fore swing') || !U || !L || !H) continue;
      // turn(): the turn of a joint against its parent, in the axes of the model. set(): the same for a joint that is moved here.
      const joint = (o) => { const up = rest(o.parent), me = rest(o), pq = up.q.clone(), pi = up.q.clone().invert(), mi = me.q.clone().invert(); return { o, p: me.p, turn: (r) => r.copy(pq).multiply(o.quaternion).multiply(mi), set: (r) => o.quaternion.copy(pi).multiply(r).multiply(me.q), home: o.position.clone(), shift: (d) => o.position.copy(d).applyQuaternion(pi).divideScalar(up.s) }; };
      const u = joint(U), l = joint(L), a = joint(H), u0 = l.p.clone().sub(u.p), f0 = a.p.clone().sub(l.p), size = u0.length(); u0.normalize(); f0.normalize();
      // The arm's directions are measured from out to the side and forward: the one opposite, where a turn is undefined, cannot be reached.
      const ref = V(s * .80, -.10, .59).normalize(), R0 = Q().setFromUnitVectors(u0, ref);
      this.arms.push({ side, u, l, a, u0, f0, ref, R0, size, half: joint(get('shoulder half')), up: ['swing', 'twist 1', 'twist 2'].map((n) => joint(get('upper ' + n))), elbow: joint(get('elbow half')), fore: ['swing', 'twist 1', 'twist 2', 'twist 3'].map((n) => joint(get('fore ' + n))), wrist: joint(get('wrist half')) });
    }
  }
  update() {
    const sw = Q(), t = Q(), a = Q(), b = Q(), c = Q(), d = V();
    for (const m of this.arms) {
      // ---- upper arm: direction first, then the twist that is left
      m.u.turn(b); d.copy(m.u0).applyQuaternion(b).normalize(); sw.setFromUnitVectors(m.ref, d).multiply(m.R0); t.copy(sw).invert().multiply(b); const tu = m.twist = twistOf(t, m.u0);
      m.half.set(c.slerpQuaternions(ID, sw, .5)); m.up.forEach((o, i) => o.set(c.copy(sw).multiply(a.setFromAxisAngle(m.u0, tu * i / 3))));
      // ---- elbow and forearm
      m.l.turn(b); d.copy(m.f0).applyQuaternion(b).normalize(); sw.setFromUnitVectors(m.f0, d); t.copy(sw).invert().multiply(b); m.a.turn(b); const tl = twistOf(t, m.f0), th = twistOf(b, m.f0), all = m.roll = tl + th;
      m.elbow.set(c.slerpQuaternions(ID, sw, .5)); const bend = 2 * Math.acos(Math.min(1, Math.abs(sw.w)));
      // the point of the elbow: outwards along the line that halves the bend
      d.negate().add(m.u0).normalize(); m.elbow.shift(d.multiplyScalar(bend > .02 ? m.size * Limbs.PUSH * Math.sin(bend / 2) ** 2 : 0)); m.elbow.o.position.add(m.elbow.home);
      m.fore.forEach((o, i) => o.set(c.copy(sw).multiply(a.setFromAxisAngle(m.f0, all * i / 3))));
      // ---- wrist: half-way between the end of the forearm and the hand (this joint hangs on the lower arm)
      a.setFromAxisAngle(m.f0, all - tl); if (b.dot(a) < 0) b.set(-b.x, -b.y, -b.z, -b.w); m.wrist.set(c.slerpQuaternions(a, b, .5));
    }
  }
}
Limbs.PUSH = .055;
