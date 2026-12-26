// The claymore: Q sets it down in front of you, it goes off when somebody walks in front of it. E takes your own one back.
import * as THREE from 'three';
import { clamp } from '../math.js';
import { piece } from './kit.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), near = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const MINE = { most: 2, set: 1.05, arm: 1.3, reach: 3.3, wide: .95, blast: 6.5, harm: 135 };
/** How much harm it does to somebody dx, dz away: full in front, little behind. */
export function harmAt(yaw, dx, dz) { const d = Math.hypot(dx, dz), off = Math.abs(near(Math.atan2(dx, dz) - yaw)), k = off < 1.05 ? 1 : off < 1.6 ? .5 : .28; return d > MINE.blast * (k < 1 ? .55 : 1) ? 0 : Math.round(MINE.harm * k * (1 - .75 * d / MINE.blast)); }

export class Mines {
  /** How many you have: outside of a game the ones in your bag. */
  get left() { const { mode, bag } = this.armed; return mode || !bag ? this.some : bag.count('claymore'); }
  set left(n) { const { mode, bag } = this.armed; if (mode || !bag) this.some = n; else bag.set('claymore', Math.max(0, n)); }
  constructor(armed) { this.armed = armed; this.list = []; this.some = MINE.most; this.placing = null; this.n = 0; }
  get ready() { const a = this.armed, w = a.walk; return a.free && !w.sky.on && a.drive.active && !w.jump.on && !this.placing; }
  /** Q */
  key() {
    const a = this.armed; if (!a.drive.active) { a.drive.toast('Go outside first, then Q sets a claymore.', 'info', 3000); return; } if (!this.ready) return; if (a.arms === undefined || !a.fx) { a.prepare().then(() => this.key()).catch(() => {}); return; }
    if (this.left < 1) { a.word(a.mode || !a.bag ? 'No claymores left' : 'No claymore in your bag'); a.sounds('dry', null, .4); return; } if (a.mode?.calm) return; this.placing = { t: 0 }; a.walk.held.clear(); a.sounds('draw', null, .7);
  }
  /** Puts one into the world. mine: { p, yaw, own, id } */
  put({ p, yaw, own, id }) {
    const a = this.armed, o = piece('claymore'), label = this.label(); o.position.copy(p); o.rotation.y = yaw; o.add(label); a.drive.world.root.add(o); const m = { p: p.clone(), yaw, own, id, o, t: 0, live: true }; this.list.push(m);
    if (own) m.use = a.drive.use.add({ at: m.p, r: 1.5, words: () => 'Take back the claymore', go: () => { this.remove(m); this.left = a.mode ? Math.min(MINE.most, this.left + 1) : this.left + 1; a.sounds('pickup', null, .6); a.drive.net?.tellOther({ t: 'mine', do: 'gone', id: m.id }); } }); return m;
  }
  label() {
    this.paint ??= (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#c9c39a'; g.font = '700 34px system-ui'; g.textAlign = 'center'; g.fillText('THIS SIDE', 128, 40); g.fillText('AWAY FROM YOU', 128, 78, 240); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2 }); })();
    const g = new THREE.CylinderGeometry(.151, .151, .055, 14, 1, true, -.42, .84), m = new THREE.Mesh(g, this.paint); m.position.set(0, .113, .0265 - .15); return m;
  }
  remove(m) { m.live = false; m.o.removeFromParent(); if (m.use) this.armed.drive.use.remove(m.use); this.list = this.list.filter((x) => x !== m); }
  /** Fresh ones from the weapon rack. */
  refill() { this.left = Math.max(this.armed.mode ? 0 : this.left, MINE.most - this.list.filter((m) => m.own).length); }
  clear(n = MINE.most) { const own = this.list.filter((m) => m.own).length; for (const m of [...this.list]) this.remove(m); this.placing = null; if (this.armed.mode || !this.armed.bag) this.left = n; else if (own) this.left += own; }
  /** Goes off. Only the owner's app works out who is hurt. */
  boom(m, tell = true) {
    if (!m.live) return; const a = this.armed; this.remove(m); a.fx.boom(m.p.clone().add(V(0, .12, 0)), V(Math.sin(m.yaw), .25, Math.cos(m.yaw)).normalize()); a.sounds('boom', m.p, 1.5); const me = a.walk.root.position, far = me.distanceTo(m.p); if (far < 22) a.jolt = Math.max(a.jolt ?? 0, .05 * (1 - far / 22)); if (!m.own) return; if (tell) a.drive.net?.tellOther({ t: 'mine', do: 'boom', id: m.id });
    for (const b of a.bodies()) { const p = b.spots('hips'); if (!p || Math.abs(p.y - m.p.y - .9) > 2) continue; const n = harmAt(m.yaw, p.x - m.p.x, p.z - m.p.z); if (n) { b.hit(n, 'body', p.clone().sub(m.p).setY(0).normalize(), 'claymore'); a.marked(n > 90); } }
    const n = harmAt(m.yaw, me.x - m.p.x, me.z - m.p.z); if (n && a.drive.state === 'foot') a.hurt(n, me.clone().sub(m.p).setY(0).normalize(), 'Your own claymore'); if (!a.mode) this.back = (this.back ?? 0) + 1, this.wait = 6;
  }
  /** Shots can set it off too. */
  cast(from, dir, take) { for (const m of this.list) { const c = m.p.clone().add(V(0, .11, 0)), e = from.clone().sub(c), h = e.dot(dir), k = h * h - e.lengthSq() + .13 * .13; if (k < 0) continue; const t = -h - Math.sqrt(k); if (t > 0) take(t, () => ({ point: from.clone().addScaledVector(dir, t), normal: dir.clone().negate(), kind: 'metal', mine: m })); } }
  struck(m) { if (m.own) this.boom(m); else this.armed.drive.net?.tellOther({ t: 'mine', do: 'shot', id: m.id }); }
  heard(m) {
    const ok = Number.isInteger(m.id) && m.id > 0 && m.id < 1e6; if (!ok) return; const a = this.armed, it = this.list.find((x) => x.id === m.id && !x.own);
    if (m.do === 'set') { if (it || !a.fx || !a.drive.world || this.list.filter((x) => !x.own).length > 6 || ![m.x, m.z, m.r].every((x) => Number.isFinite(x) && Math.abs(x) < 2000)) return; this.put({ p: V(m.x, a.drive.map.height(m.x, m.z), m.z), yaw: m.r, own: false, id: m.id }); } else if (m.do === 'gone' && it) this.remove(it); else if (m.do === 'boom' && it) this.boom(it); else if (m.do === 'shot') { const mine = this.list.find((x) => x.id === m.id && x.own); if (mine) this.boom(mine); }
  }
  /** Kneeling 0..1, and where the hand goes, while one is being set down. */
  tick(dt) {
    const a = this.armed, w = a.walk, s = this.placing; if (this.wait > 0 && (this.wait -= dt) <= 0 && this.back) { this.left = a.mode ? Math.min(MINE.most, this.left + this.back) : this.left + this.back; this.back = 0; }
    if (s) { s.t += dt / MINE.set; if (!a.free || w.held.size > 0 && s.t < .4) this.placing = null; else if (s.t > .52 && !s.done) { s.done = true; this.left--; const y = w.root.rotation.y, p = w.root.position.clone().add(V(Math.sin(y) * .56, 0, Math.cos(y) * .56)); p.y = a.drive.map.height(p.x, p.z); const m = this.put({ p, yaw: y, own: true, id: ++this.n }); a.sounds('plant', null, .8); a.drive.net?.tellOther({ t: 'mine', do: 'set', id: m.id, x: +p.x.toFixed(2), z: +p.z.toFixed(2), r: +y.toFixed(3) }); a.drive.refresh(); } if (s.t >= 1) this.placing = null; }
    w.kneel = s ? Math.sin(Math.PI * clamp(s.t, 0, 1)) ** .7 : Math.max(0, (w.kneel ?? 0) - dt * 4);
    for (const m of [...this.list]) { const was = m.t; m.t += dt; if (was < MINE.arm && m.t >= MINE.arm) a.sounds('beep', m.p, .5); if (!m.own || m.t < MINE.arm) continue; if (m.fuse !== undefined) { if ((m.fuse -= dt) <= 0) this.boom(m); continue; }
      for (const b of a.bodies()) { const p = b.spots('hips'); if (!p || b.friend) continue; const dx = p.x - m.p.x, dz = p.z - m.p.z; if (Math.hypot(dx, dz) < MINE.reach && Math.abs(near(Math.atan2(dx, dz) - m.yaw)) < MINE.wide && Math.abs(p.y - m.p.y - .9) < 1.6) { m.fuse = .22; a.sounds('dry', m.p, 1.4); break; } } }
  }
}
