// A gun in somebody's hands over time: drawing, raising, recoil, reloading, putting away. Used by you and by the opponents.
import * as THREE from 'three';
import { clamp } from '../math.js';
import { GUNS, Hold, bolting } from './hold.js';
import { Gun } from './kit.js';

const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-dt * k));
export class Arms {
  /** say(name): draw, holster, out, in, rack. drop(matrix): an empty magazine falls. */
  constructor(avatar, scene, { say, drop } = {}) { this.scene = scene; this.say = say; this.drop = drop; this.guns = {}; this.fit(avatar); this.rounds = Object.fromEntries(Object.keys(GUNS).map((k) => [k, GUNS[k].of])); this.spare = Object.fromEntries(Object.keys(GUNS).map((k) => [k, Infinity])); this.clear(); }
  fit(avatar) { this.avatar = avatar; this.hold = new Hold(avatar); }
  clear() { this.id = this.want = null; this.out = this.raise = this.run = this.finger = this.pull = this.hot = this.cool = this.yaw = this.pitch = this.back = 0; this.kick = [0, 0]; this.reload = null; this.strike = null; this.work = null; this.lift = 0; this.grip = null; this.own = 0; this.busy = 0; this.sound = 1; for (const g of Object.values(this.guns)) g.root.visible = false; }
  get spec() { return GUNS[this.id]; }
  /** The gun in the hand is ready to be used. */
  get ready() { return !!this.id && this.id === this.want && this.out > .92 && this.reload === null && this.strike === null && this.work === null; }
  get loaded() { return this.rounds[this.id] > 0; }
  take(id) { if (id === this.want) return; this.want = id; this.reload = this.work = null; this.lift = 0; if (id && !this.id) { this.id = id; this.out = 0; this.say?.('draw'); } else if (this.id) this.say?.('holster'); }
  /** A stroke with the knife. */
  swing() { this.strike = 0; this.struck = false; this.cut = this.cut === 'away' ? 'stab' : 'away'; this.cool = this.spec.rate; this.say?.('swish'); }
  /** Starts loading, if there is something to load. */
  load() { if (!this.ready || this.spec.melee || this.rounds[this.id] >= this.spec.of || !(this.spare[this.id] > 0)) return false; this.reload = 0; this.fell = this.went = this.shut = false; return true; }
  /** One round. The caller works out what it hits. */
  shot() { const g = this.spec; this.rounds[this.id]--; this.cool = g.rate; this.hot = 1.6; this.pull = 1; if (g.bolt) this.cycle(); else this.slid = 0; this.kick[0] = Math.min(.05, this.kick[0] + g.kick[0]); this.kick[1] = Math.min(.24, this.kick[1] + g.kick[1] * (.85 + Math.random() * .3)); }
  /** The bolt has to be worked after a shot: up, back, forward, down. */
  cycle() { this.work = -.16; this.opened = this.closed = false; this.grip = null; }
  bolt(dt) { if (this.work === null) return; this.work += dt / this.spec.bolt.time; const b = bolting(this.work); this.back = b.back; this.lift = b.lift; if (this.work > .22 && !this.opened) { this.opened = true; this.say?.('boltopen'); } if (this.work > .47 && !this.closed) { this.closed = true; this.eject?.(); this.say?.('boltshut'); } if (this.work >= 1) { this.work = this.grip = null; this.back = this.lift = 0; } }
  /** up: raise it to the eye. run: 0..1 running. yaw, pitch: where to look, against the body. */
  step(dt, { up = false, run = 0, yaw = 0, pitch = 0, press = false } = {}) {
    if (this.id !== this.want) { this.out -= dt / .30; if (this.out <= 0) { this.out = 0; if (this.guns[this.id]) this.guns[this.id].root.visible = false; this.id = this.want; if (this.id) this.say?.('draw'); } } else if (this.id && this.out < 1) this.out = Math.min(1, this.out + dt / .46);
    if (this.strike !== null) { this.strike += dt / GUNS.talon.rate; if (this.strike > .42 && !this.struck) { this.struck = true; this.cutting?.(); } if (this.strike >= 1) this.strike = null; } if (!this.id) { this.raise = this.hot = 0; return; } const g = this.spec; this.hot = Math.max(0, this.hot - dt); this.cool -= dt; this.raise = ease(this.raise, (up || this.hot > 0) && this.out > .5 ? 1 : 0, up || this.hot > 0 ? 13 : 6, dt); this.run = ease(this.run, run, 8, dt); this.yaw = ease(this.yaw, clamp(yaw, -1.25, 1.25), 26, dt); this.pitch = ease(this.pitch, clamp(pitch, -1.1, 1), 26, dt);
    this.finger = ease(this.finger, press || this.hot > 1.1 ? 1 : 0, press ? 22 : 7, dt); this.pull = Math.max(0, this.pull - dt / .11); this.kick[0] *= Math.exp(-dt * 17); this.kick[1] *= Math.exp(-dt * (g.long ? 13 : 10.5));
    this.slid = (this.slid ?? 1) + dt; const open = !g.long && this.rounds[this.id] < 1 && !(this.reload > .74); if (g.bolt) this.bolt(dt); else this.back = this.slid < .022 ? this.slid / .022 : open ? 1 : Math.max(0, 1 - (this.slid - .022) / .045);
    if (this.reload !== null) { this.reload += dt / g.load; const T = this.reload; if (T > .12 && !this.fell) { this.fell = true; this.say?.('out'); const gun = this.guns[this.id]; if (gun?.root.visible) this.drop?.(this.id, gun.root.matrix); } if (T > .655 && !this.went) { this.went = true; this.say?.('in'); } if (T > .74 && !this.shut) { this.shut = true; this.slid = .022; this.say?.('rack'); const n = Math.min(g.of - Math.max(0, this.rounds[this.id]), this.spare[this.id]); this.rounds[this.id] += n; this.spare[this.id] -= n; } if (T >= 1) this.reload = null; }
  }
  /** Changes the pose so that the gun is held. */
  pose(D, offset, breath = 0, flat = null) { if (flat) this.free = (this.free ?? 1) + (flat.busy - (this.free ?? 1)) * .16; else this.free = 0; return !!this.id && this.hold.pose(D, offset, { flat, free: this.free, gun: this.id, out: this.out, raise: this.raise * (this.reload === null ? 1 : .35), run: this.run, yaw: this.yaw, pitch: this.pitch, kick: this.kick, reload: this.reload, finger: this.finger, pull: this.pull, breath, strike: this.strike, bolt: bolting(this.work), cut: this.cut, own: this.own, busy: this.busy }); }
  /** Puts the gun into the right hand. p, q: where that hand is in the world and how it is turned against its rest. left: the same for the other one, which has it alone while the bolt is worked. */
  place(p, q, shown = true, left = null) {
    for (const [k, g] of Object.entries(this.guns)) if (k !== this.id) g.root.visible = false; if (!this.id) return; const g = this.guns[this.id] ??= (() => { const n = new Gun(this.id); this.scene.add(n.root); return n; })();
    g.root.visible = shown && this.out > .18; this.hold.place(this.id, p, q, g.root.matrix); if (this.work !== null && left) this.byLeft(g.root.matrix, left); if (this.line) this.level(g.root.matrix, this.line); g.root.matrixWorldNeedsUpdate = true; g.move(this.back, this.pull, this.hold.mag, this.lift); g.root.updateMatrixWorld(true);
  }
  byLeft(M, { p, q }) { const L = new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)); if (!this.grip || this.work < 0) this.grip = L.clone().invert().multiply(M); L.multiply(this.grip); const k = clamp((this.work - .92) / .08, 0, 1), a = new THREE.Vector3(), b = new THREE.Vector3(), s = new THREE.Vector3(), u = new THREE.Quaternion(), w = new THREE.Quaternion(); L.decompose(a, u, s); M.decompose(b, w, s); M.compose(a.lerp(b, k), u.slerp(w, k), s.set(1, 1, 1)); }
  /** Through your own eyes the sights have to be exactly where you look: a small turn in the hand. */
  level(M, { q, k }) { const p = new THREE.Vector3(), r = new THREE.Quaternion(), s = new THREE.Vector3(); M.decompose(p, r, s); r.slerp(q, k); M.compose(p, r, s); }
  get gun() { return this.guns[this.id]; }
  /** A point of the gun in the world. */
  spot(p) { return new THREE.Vector3(...p).applyMatrix4(this.gun.root.matrix); }
  dispose() { for (const g of Object.values(this.guns)) g.dispose(); this.guns = {}; }
}
