// The other players of the game Last Stop on this computer: light bodies that do what comes over the line.
import * as THREE from 'three';
import { Body, nameTag } from '../play/body.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), near = (a) => Math.atan2(Math.sin(a), Math.cos(a)), PI = Math.PI;
export const ARMS = [null, 'goshawk', 'nightjar', 'talon', 'lanner'], COLOURS = ['#ffb43a', '#5ad1ff', '#8df07a', '#ff8fc0'];
const BIT = { up: 1, low: 2, flat: 4, run: 8, down: 16, load: 32, out: 64, aimed: 128 };
/** One player in 16 bytes. */
export function packMe({ id, gun, bits, health, pitch, yaw, x, y, z, way, pace }) { const b = new DataView(new ArrayBuffer(16)); b.setUint8(0, 2); b.setUint8(1, id); b.setUint8(2, Math.max(0, ARMS.indexOf(gun ?? null))); b.setUint8(3, bits); b.setUint8(4, clamp(Math.ceil(health), 0, 255)); b.setInt8(5, Math.round(clamp(pitch, -1.5, 1.5) * 80)); b.setInt16(6, Math.round(near(yaw) * 10000)); b.setInt16(8, Math.round(x * 100)); b.setInt16(10, Math.round(z * 100)); b.setUint8(12, clamp(Math.round(y * 50), 0, 255)); b.setUint8(13, Math.round((near(way) + PI) / (2 * PI) * 255)); b.setUint8(14, clamp(Math.round(pace * 30), 0, 255)); return b.buffer; }
export function unpackMe(buffer) { if (buffer.byteLength !== 16) return null; const b = new DataView(buffer), gun = b.getUint8(2); if (b.getUint8(0) !== 2 || b.getUint8(1) > 3 || gun >= ARMS.length) return null; return { id: b.getUint8(1), gun: ARMS[gun], bits: b.getUint8(3), health: b.getUint8(4), pitch: b.getInt8(5) / 80, yaw: b.getInt16(6) / 10000, x: b.getInt16(8) / 100, z: b.getInt16(10) / 100, y: b.getUint8(12) / 50, way: b.getUint8(13) / 255 * 2 * PI - PI, pace: b.getUint8(14) / 30 }; }
export { BIT };

export class Mate {
  /** set: what loadLite gave. twin: somebody else plays the same person, so the clothes get another colour. */
  constructor(game, { id, name, who }, set, twin) { Object.assign(this, { game, id, name, who, health: 100, down: false, out: false, points: 0, kills: 0, heads: 0, ping: 0, net: null, face: 0, pitch: 0 }); this.body = new Body(set, game.root, { name, ...(twin ? { cloth: ['#2f6fb0', '#b3262e', '#3f8f5a', '#d08a1e'][id] } : {}), say: (n) => game.armed.sounds(n, this.pos, .6) }); this.arms = this.body.arm(); this.tag = nameTag(name, COLOURS[id]); game.root.add(this.tag); this.was = null; }
  get pos() { return this.body.root.position; }
  get alive() { return !this.down && !this.out; }
  place({ x, z, yaw = 0 }) { this.body.put(x, 0, z, yaw); this.face = yaw; this.net = null; this.stand(); }
  told(m) { const first = !this.net; this.net = { ...m, age: 0 }; if (first) { this.pos.set(m.x, m.y, m.z); this.face = m.yaw; } this.health = m.health; const down = !!(m.bits & BIT.down), out = !!(m.bits & BIT.out); if (down !== this.down || out !== this.out) { this.down = down; this.out = out; if (down) { this.body.fall.drop(1e9); this.arms.take(null); } else this.stand(); this.game.standing?.(this); } if (this.alive && this.arms.want !== m.gun) this.arms.take(m.gun); if (m.bits & BIT.load && this.arms.reload === null && this.arms.ready && m.gun && m.gun !== 'talon') { this.arms.rounds[m.gun] = 0; this.arms.spare[m.gun] = 99; this.arms.load(); } }
  stand() { this.body.fall.reset(); }
  tick(dt, camera, frustum) {
    const b = this.body, p = this.pos, n = this.net; if (n) { n.age += dt; if (!this.alive) b.step(dt, {}); else { const k = 1 - Math.exp(-dt * 14); this.face = near(this.face + near(n.yaw - this.face) * k); this.pitch += (n.pitch - this.pitch) * k; const go = n.pace > .12 && n.age < .6 ? V(Math.sin(n.way) * Math.min(1, n.pace / 1.7), 0, Math.cos(n.way) * Math.min(1, n.pace / 1.7)) : null, up = !!(n.bits & BIT.up); b.walk.squat = !!(n.bits & BIT.low); b.step(dt, { go, run: n.bits & BIT.run ? 1 : 0, face: n.bits & BIT.run && !up ? null : this.face, hands: up ? { up, press: false, yaw: this.face, pitch: this.pitch } : null }); }
      const x = n.x + (n.age < .3 && this.alive ? Math.sin(n.way) * n.pace * n.age : 0), z = n.z + (n.age < .3 && this.alive ? Math.cos(n.way) * n.pace * n.age : 0), d = Math.hypot(x - p.x, z - p.z), q = d > 4 ? 1 : 1 - Math.exp(-dt * 7); p.x += (x - p.x) * q; p.z += (z - p.z) * q; p.y += (n.y - p.y) * (1 - Math.exp(-dt * 18)); }
    b.view(camera, frustum, 90); const far = camera.position.distanceTo(p), s = clamp(far * .05, .2, 1.8); this.tag.visible = !this.out; this.tag.material.depthTest = !this.down; this.tag.scale.set(s, s * .328, 1); this.tag.position.set(p.x, p.y + (this.down ? .75 : b.set.height + .34), p.z); const show = Math.round(this.health / 5) * 5; if (show !== this.drawn) { this.drawn = show; this.tag.draw(this.down ? 0 : show); }
  }
  /** For your weapons: friendly fire is on, but it does little. */
  target() { return this.goal ??= { at: this.pos, friend: true, spots: (n) => this.body.joint(n), yaw: () => this.face, hit: (n, part, dir) => this.game.friendly(this, n, dir) }; }
  dispose() { this.body.dispose(); this.tag.removeFromParent(); this.tag.material.map.dispose(); this.tag.material.dispose(); }
}
