// Bare hands: with nothing in them the left mouse button punches. Left, right, and every third one is a big swing.
import * as THREE from 'three';
import { alignQuat, clamp } from '../math.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, turn = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
/** time: how long one takes, at: the moment it lands (share of the time), harm, shove: how hard somebody is pushed back (m/s). */
export const BLOWS = { left: { time: .36, at: .36, harm: 11, shove: 1.6 }, right: { time: .38, at: .37, harm: 13, shove: 1.9 }, big: { time: .58, at: .46, harm: 24, shove: 4.2 } }, REACH = 1.30, NEAR = .82;
const ORDER = ['left', 'right', 'big'];
// Hands [out, up, forward], seen from the middle between the shoulders, for an arm of half a metre
const GUARD = [[.10, .01, .30], [.09, -.03, .22]], OUT = { left: [.01, .05, .56], right: [.01, .05, .57], big: [-.05, .08, .50] }, BACK = { left: [.15, -.05, .12], right: [.18, -.06, .05], big: [.42, -.04, -.02] };
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
/** Where the hand is: back a little, straight out, and home again. The big one comes round from the side. */
export function way(kind, t, guard) { const { at } = BLOWS[kind], a = at * .52; if (t < a) return mix(guard, BACK[kind], smooth(t / a)); if (t < at) { const k = (t - a) / (at - a), p = mix(BACK[kind], OUT[kind], smooth(k)); if (kind === 'big') { p[0] += .16 * Math.sin(Math.PI * k); p[2] += .10 * Math.sin(Math.PI * k); } return p; } return mix(OUT[kind], guard, smooth((t - at - .06) / (.94 - at))); }
/** How far the body has turned into it: back first, then with the hand. */
export function drive(kind, t) { const { at } = BLOWS[kind], a = at * .52; return t < a ? -.45 * smooth(t / a) : t < at ? -.45 + 1.45 * smooth((t - a) / (at - a)) : 1 - smooth((t - at - .06) / (.94 - at)); }

export class Fists {
  constructor(armed) {
    this.armed = armed; this.w = this.t = this.up = this.n = this.time = this.want = 0; this.now = null; this.last = -9; this.down = false; const { drive: d } = armed;
    addEventListener('mousedown', (e) => { const { over } = armed; if (e.button !== 0 || !this.may || e.sourceCapabilities?.firesTouchEvents || !over.locked || Math.abs(e.timeStamp - (over.grabbed ?? -1e6)) < 40 || performance.now() - (over.lockedAt ?? 0) < 60) return; this.down = true; this.want = .3; d.sound.wake(); }); addEventListener('mouseup', (e) => { if (e.button === 0) this.down = false; }); addEventListener('blur', () => { this.down = false; });
  }
  /** Standing or walking with empty hands, looking over the shoulder or through the own eyes. */
  get may() { const a = this.armed, { drive: d, walk: w, over } = a; return a.free && !w.sky.on && !a.gun && !a.arms?.id && !a.loading && d.active && d.state === 'foot' && over.on && over.view > 0 && !over.orbit && !w.prone.on && !w.jump.on && !a.mines.placing && !d.visit?.busy && d.hands; }
  /** Somebody right in front: { o, p, far }. */
  who(reach) {
    const a = this.armed, r = a.walk.root, yaw = a.over.yaw, dir = V(Math.sin(yaw), 0, Math.cos(yaw)); let best = null, least = reach; for (const o of a.bodies()) { const p = o.spots('upperChest') ?? o.spots('chest') ?? o.spots('hips'); if (!p || Math.abs(p.y - r.position.y - 1.15) > .75) continue; const d = V(p.x - r.position.x, 0, p.z - r.position.z), far = d.length(); if (far < least && (far < .45 || d.dot(dir) / far > .70)) { least = far; best = { o, p, far, dir: far > .2 ? d.divideScalar(far) : dir }; } } return best;
  }
  start() { const a = this.armed; if (this.time - this.last > 1.1) this.n = 0; this.now = ORDER[this.n++ % 3]; this.t = 0; this.hit = false; this.up = 1.6; a.sounds('swish', null, this.now === 'big' ? .8 : .5); a.drive.net?.tellOther({ t: 'punch', k: 0 }); }
  land() {
    const a = this.armed, b = BLOWS[this.now], big = this.now === 'big', w = this.who(REACH); if (!w) return; w.o.hit(b.harm, 'body', w.dir, 'fists', b.shove); a.marked(big); a.fx?.impact(w.p.clone().addScaledVector(w.dir, -.14), w.dir.clone().negate(), 'cloth'); a.sounds('punch', null, big ? 1 : .75);
    a.over.kick = [(a.over.kick?.[0] ?? 0) + (big ? .024 : .010), (a.over.kick?.[1] ?? 0) + (this.now === 'left' ? 1 : -1) * .008]; a.drive.net?.tellOther({ t: 'punch', k: big ? 2 : 1 });
  }
  tick(dt) {
    this.time += dt; this.want = Math.max(0, this.want - dt); if (!this.may) { this.now = null; this.up = 0; this.down = false; } else if ((this.down || this.want > 0) && (!this.now || this.t > .92)) { this.want = 0; this.start(); }
    if (this.now) { this.t += dt / BLOWS[this.now].time; this.last = this.time; const { at } = BLOWS[this.now], r = this.armed.walk.root; if (this.t < at) { const w = this.who(1.9); if (w && w.far > NEAR) r.position.addScaledVector(w.dir, Math.min(w.far - NEAR, dt * 3.4)); }      // half a step toward them
      if (!this.hit && this.t >= at) { this.hit = true; this.land(); } if (this.t >= 1) this.now = null; } else this.up = Math.max(0, this.up - dt); this.w += ((this.up > 0 ? 1 : 0) - this.w) * (1 - Math.exp(-dt * (this.up > 0 ? 24 : 7))); if (this.w < .004) this.w = 0;
  }
  pose(avatar, D, offset) {
    const { w, now, t } = this; if (!w) return; const R = (n) => avatar.restPos(n), chain = ['hips', 'spine', 'chest', 'upperChest'].filter(R), top = chain.at(-1), k = now ? drive(now, t) : 0, side = now === 'left' ? 0 : 1, twist = (-.14 + (now ? (side ? 1 : -1) * (now === 'big' ? .70 : .40) * k : 0)) * w, lean = (.05 + .09 * Math.max(0, k)) * w; if (!R('leftHand') || !R('rightHand')) return;
    chain.slice(1).forEach((n, i, l) => { const q = (i + 1) / l.length; if (D[n]) D[n] = D[n].clone().premultiply(turn(lean * q, twist * q, 0)); }); for (const n of ['leftShoulder', 'rightShoulder']) if (D[n]) D[n] = D[n].clone().premultiply(turn(lean, twist, 0));
    const at = R('hips').clone().add(offset); for (let i = 1; i < chain.length; i++) at.add(R(chain[i]).clone().sub(R(chain[i - 1])).applyQuaternion(D[chain[i - 1]] ?? D.hips ?? turn(0, 0, 0))); const T = D[top] ?? D.hips, joint = (s) => { const root = R(s + 'Shoulder') ?? R(s + 'UpperArm'); return root.clone().sub(R(top)).applyQuaternion(T).add(at).add(R(s + 'UpperArm').clone().sub(root).applyQuaternion(D[s + 'Shoulder'] ?? T)); }, J = [joint('left'), joint('right')], mid = J[0].clone().add(J[1]).multiplyScalar(.5), up = clamp(this.armed.over.pitch ?? 0, -.6, .6);
    ['left', 'right'].forEach((s, i) => {
      const sign = i ? -1 : 1, a = R(s + 'UpperArm'), b = R(s + 'LowerArm'), c = R(s + 'Hand'), A = a.distanceTo(b), B = b.distanceTo(c), S = (A + B) / .5, hits = now && i === side, p = hits ? way(now, t, GUARD[i]) : GUARD[i], to = V(sign * p[0], p[1] + Math.tan(up) * Math.max(0, p[2] - .2) * .8, p[2]).multiplyScalar(S).add(mid), pole = hits && now === 'big' ? V(sign, -.25, -.25) : V(sign * .55, -1, -.2);
      const d = to.sub(J[i]), len = clamp(d.length(), Math.abs(A - B) + .01, (A + B) * .985); d.normalize(); const x = (A * A - B * B + len * len) / (2 * len), h = Math.sqrt(Math.max(0, A * A - x * x)), q = pole.addScaledVector(d, -pole.dot(d)).normalize(), elbow = d.clone().multiplyScalar(x).addScaledVector(q, h), fore = d.clone().multiplyScalar(len).sub(elbow).normalize(), back = V(0, 0, -1);
      const uq = alignQuat(b.clone().sub(a).normalize(), back, elbow.normalize(), q), lq = alignQuat(c.clone().sub(b).normalize(), back, fore, q), roll = hits ? 1.15 * Math.max(0, k) : .25, hq = lq.clone().multiply(turn(roll, 0, 0)); lq.multiply(turn(roll * .5, 0, 0)); const put = (n, to_) => { if (R(s + n)) D[s + n] = (D[s + n] ?? to_).clone().slerp(to_, w); }; put('UpperArm', uq); put('LowerArm', lq); put('Hand', hq);
      for (const f of ['Index', 'Middle', 'Ring', 'Little']) { let sum = 0; for (const [j, z] of [['Proximal', 1.35], ['Intermediate', 1.65], ['Distal', .95]]) { sum += z; put(f + j, hq.clone().multiply(turn(0, 0, -sign * sum))); } } [['Metacarpal', .45, .10], ['Proximal', .85, .45], ['Distal', 1.05, 1.0]].forEach(([j, x_, y_]) => put('Thumb' + j, hq.clone().multiply(turn(x_, sign * y_, 0))));
    });
  }
}
