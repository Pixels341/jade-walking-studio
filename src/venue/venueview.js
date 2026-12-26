// What you see of the buildings people can walk into beside the first road: their models (land/salon.py, land/arcade.py), doors, signs, soft lights and mirrors. lot.js says where they stand.
import * as THREE from 'three';
import { heads } from '../drive/land.js';
import { lampions } from '../drive/lampions.js';
import { sortOut } from '../drive/cells.js';
import { Glass } from './glass.js';
import { Show } from './arcade/show.js';

export const TURN = Math.PI / 2;
/** A picture made of drawing commands, for signs and lettering. */
export function drawn(w, h, paint, { colour = true } = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); paint(g, w, h); const t = new THREE.CanvasTexture(c); if (colour) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const gold = (g, y0, y1) => { const l = g.createLinearGradient(0, y0, 0, y1); l.addColorStop(0, '#f6dc94'); l.addColorStop(.5, '#d9a846'); l.addColorStop(1, '#a8772a'); return l; };

export class VenueView {
  constructor(country) { this.country = country; this.list = []; }
  *steps() { for (const lot of this.country.map.sites) { const head = heads['land' + lot.id]; if (!head) continue; yield; const s = new Shop(this.country, lot, head); this.list.push(s); yield; s[lot.id]?.(); s.finish(); } }
  of(id) { return this.list.find((s) => s.lot.id === id) ?? null; }
  night(n) { for (const s of this.list) for (const m of s.lit) m.emissiveIntensity = m.userData.day + (m.userData.dark - m.userData.day) * n; }
  update(dt, eye) { for (const s of this.list) s.update(dt, eye); }
}

export class Shop {
  constructor(country, lot, head) {
    this.country = country; this.lot = lot; this.head = head; this.lit = []; this.inner = []; this.k = 0; const C = country, o = this.o = { reach: 'house', name: lot.name }; C.put(lot.id, [this.at()], { ...o, reach: [45, 70, 1e9], afar: true }); C.put(lot.id + 'in', [this.at()], { ...o, reach: [20, 40, 170], afar: true, shadow: false, solid: false }); this.rooms = C.sets.at(-1); lot.furnish(head.inside);
    this.group = new THREE.Group(); this.group.name = lot.name; this.group.position.set(lot.x, lot.y, lot.z); this.group.rotation.y = TURN; C.root.add(this.group);
    if (head.bulbs?.length) { this.bulbs = lampions(head.bulbs, lot.name); this.group.add(this.bulbs); }
    this.leaves = lot.leaves.map((l) => { const items = C.put(l.model, [this.at(l.a, l.b, l.h ?? .15)], { ...o, reach: [40, 1e9, 1e9] }); return { ...l, item: items[0], set: C.sets.at(-1) }; });
    for (const [a, b, r, h] of lot.solids()) { const p = lot.spot(a, b); C.solid(p.x, p.z, r, lot.y + h).house = lot; }
  }
  at(a = 0, b = 0, h = 0, turn = 0) { return { ...this.lot.spot(a, b, h), a: TURN + turn, s: 1 }; }
  put(id, items, o = {}) { this.country.put(id, items, { ...this.o, ...o }); return { items, set: this.country.sets.at(-1) }; }
  redo(set) { this.country.world.nature.land.redo(set); }
  /** A flat picture in the frame of the building: middle, size, turn. day, dark: how much it shines by itself. */
  board(map, [x, y, z], [w, h], { turn = 0, tilt = 0, day = 0, dark = .55, clear = false, rough = .5 } = {}) {
    const m = new THREE.MeshStandardMaterial({ map, roughness: rough, transparent: clear, depthWrite: !clear, side: clear ? THREE.DoubleSide : THREE.FrontSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: day }); m.userData = { day, dark }; this.lit.push(m); const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.set(tilt, turn, 0, 'YXZ'); o.name = this.lot.name; o.raycast = () => {}; o.receiveShadow = true; o.updateMatrix(); o.matrixAutoUpdate = false; this.group.add(o); if (z < -.5) this.inner.push(o); return o;
  }
  /** The door stands open this far, 0 to 1. */
  swing(k) { if (this.k === k) return; this.k = k; for (const l of this.leaves) { if (l.turn) l.item.a = TURN + k * l.turn; else { const p = this.lot.spot(l.a + k * l.slide, l.b); l.item.x = p.x; l.item.z = p.z; } this.redo(l.set); } }
  finish() { this.group.updateMatrixWorld(true); this.group.traverse((o) => { if (o.isMesh && !o.userData.moves) o.matrixWorldAutoUpdate = false; }); this.country.root.traverse((o) => { if (o.name === this.lot.name && o.isInstancedMesh) sortOut(o); }); }
  update(dt, eye) { const L = this.lot, d = this.far = Math.hypot(eye.x - L.x + L.deep / 2, eye.z - L.z); if (this.bulbs) this.bulbs.visible = d < 260; for (const o of this.inner) o.visible = d < 46;   // pictures on the walls inside
    for (const m of this.lit) if (m.transparent) m.visible = d < 60; if (this.glass) this.glass.mesh.visible = d < 45;
    this.tick?.(dt, eye, d);
    // both houses have glass only in the front: from the side and from behind nobody sees what is inside
    const see = this.seen = eye.x > L.x - .3 || L.near(eye.x, eye.z, .5), S = this.rooms; if (S && S.on !== see) S.on = see; if (!see) { for (const o of this.inner) o.visible = false; if (this.show) this.show.live.visible = false; } }

  // ---------------------------------------------------------------- the arcade
  arcade() {
    this.show = new Show(this, this.head.plan); this.tick = (dt, eye, d) => this.show.tick(dt, eye, d); let one = null;
    this.glasses = this.head.plan.spots.mirror.map((q) => { const g = Math.sign(q.a), p = (z, y) => { const o = this.lot.spot(q.x + g * .008, z, y); return new THREE.Vector3(o.x, o.y, o.z); }, w = g * q.w / 2, h = q.h / 2, m = new Glass([[p(q.z + w, q.y - h), p(q.z - w, q.y - h), p(q.z - w, q.y + h), p(q.z + w, q.y + h)]], new THREE.Vector3(0, 0, -g), one, [q.w, q.h]); one ??= m.target; this.country.root.add(m.mesh); return m; });
  }

  // ---------------------------------------------------------------- the barber shop
  salon() {
    const { lot: L, head } = this; this.poles = this.put('barberpole', [this.at(-.80, .10, 1.60)], { reach: [30, 1e9, 1e9] }); this.chairs = this.put('barberchair', head.stations.map((z) => this.at(-2.75, z, .15, -TURN)), { reach: 'house' });
    this.board(drawn(2048, 150, (g, w, h) => { g.fillStyle = '#16382f'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 118px Georgia, serif'; g.fillStyle = 'rgba(0,0,0,.45)'; g.fillText('Fresh Cuts', w / 2 + 5, h / 2 + 9); g.fillStyle = gold(g, 20, 130); g.fillText('Fresh Cuts', w / 2, h / 2 + 4); g.font = '600 46px Georgia, serif'; for (const [x, t] of [[w * .17, 'BARBER SHOP'], [w * .83, 'HAIR & COLOR']]) { g.fillStyle = gold(g, 50, 100); g.fillText(t, x, h / 2 + 4); } for (const x of [w * .33, w * .67]) { g.save(); g.translate(x, h / 2); g.rotate(Math.PI / 4); g.fillRect(-9, -9, 18, 18); g.restore(); } }), [0, 2.99, .075], [8.7, .56], { dark: .42 });
    const glass = (lines) => drawn(1024, 512, (g, w, h) => { g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [t, y, s, i] of lines) { g.font = `${i ? 'italic ' : ''}700 ${s}px Georgia, serif`; g.lineWidth = s * .16; g.lineJoin = 'round'; g.strokeStyle = 'rgba(16,40,33,.92)'; g.strokeText(t, w / 2, y); g.fillStyle = '#ffe9a8'; g.fillText(t, w / 2, y); } g.fillRect(w * .30, 226, w * .4, 5); });
    this.board(glass([['Walk in', 130, 120, true], ['HAIRCUTS  ·  COLOR', 300, 66], ['BRAIDS  ·  BUNS  ·  CURLS', 392, 50]]), [-2.51, 1.35, -.085], [1.9, .95], { clear: true, dark: .3 }); this.board(glass([['Any style', 130, 112, true], ['FOR EVERYBODY', 300, 74], ['OPEN DAY AND NIGHT', 392, 50]]), [2.51, 1.35, -.085], [1.9, .95], { clear: true, dark: .3 });
    this.board(drawn(256, 330, (g) => { g.fillStyle = '#f3ecd8'; g.fillRect(0, 0, 256, 330); g.strokeStyle = '#8e1b1f'; g.lineWidth = 8; g.strokeRect(10, 10, 236, 310); g.fillStyle = '#8e1b1f'; g.textAlign = 'center'; g.font = '700 58px Georgia, serif'; g.fillText('COME', 128, 118); g.fillText('IN', 128, 178); g.fillStyle = '#16382f'; g.font = '600 26px Georgia, serif'; g.fillText('We are open', 128, 252); }), [.30, 1.62, -.05], [.24, .31], { dark: .3 });
    // the mirrors of the three places, all in one plane
    const X = -4.4 + .037, w = .635, y0 = .15 + .965, y1 = .15 + 2.345, p = (y, z) => { const q = L.spot(X, z, y); return new THREE.Vector3(q.x, q.y, q.z); }; this.glass = new Glass(head.stations.map((z) => [p(y0, z + w), p(y0, z - w), p(y1, z - w), p(y1, z + w)]), new THREE.Vector3(0, 0, -1)); this.country.root.add(this.glass.mesh);
    this.tick = (dt, eye, d) => { if (d > 90) return; this.poles.items[0].a = TURN + (this.pole = ((this.pole ?? 0) + dt * 1.3) % 6.2832); this.redo(this.poles.set); };
  }
}
