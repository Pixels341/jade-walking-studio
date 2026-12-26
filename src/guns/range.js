// The shooting range on the car park: steel plates that swing, figures that fall over, cans, bottles and a target with rings.
import { prune } from '../prune.js';
import * as THREE from 'three';
import { flat, piece, shape } from './kit.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ray = new THREE.Raycaster();
/** Middle of the range; she shoots towards -z. */
export const RANGE = { x: -10, z: -24.6, stand: { x: -10, z: -13.5 } };
export function rings() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#efe6cf'; g.fillRect(0, 0, 512, 512); const tone = ['#f3efe4', '#f3efe4', '#22252b', '#22252b', '#2f7fd0', '#2f7fd0', '#d8362f', '#d8362f', '#f4c51d', '#f4c51d']; tone.forEach((t, i) => { const r = 250 * (1 - i / 10); g.beginPath(); g.arc(256, 256, r, 0, 7); g.fillStyle = t; g.fill(); g.lineWidth = 2; g.strokeStyle = i === 2 || i === 3 ? '#e8e8e8' : '#1b1b1d'; g.stroke(); if (i < 9) { g.fillStyle = i === 2 || i === 3 || i === 4 || i === 5 || i === 6 || i === 7 ? '#fff' : '#1b1b1d'; g.font = '600 15px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [x, y] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) g.fillText(i + 1, 256 + x * (r - 12), 256 + y * (r - 12)); } }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export class Range {
  constructor(armed) {
    this.armed = armed; const root = this.root = prune(new THREE.Group()); root.name = 'Shooting range'; root.position.set(RANGE.x, armed.drive.map.height(RANGE.x, RANGE.z), RANGE.z); this.items = []; this.points = 0; const fine = this.fine = new THREE.Group(); root.add(fine); const put = (name, x, y, z, turn = 0) => { const o = piece(name); o.position.set(x, y, z); o.rotation.y = turn; fine.add(o); return o; }, item = (o, d) => { Object.assign(d, { o, home: o.position.clone(), turn: o.quaternion.clone() }); o.userData.item = d; this.items.push(d); return d; };
    [[-2.95, 1.0], [-1.95, 1.18], [-.95, 1.0]].forEach(([x, s], i) => { put('stand', x, 0, .05); const o = put('plate', x, 1.39, .17); o.children.length; o.traverse((m) => { if (m.isMesh) m.position.y -= .158; }); item(o, { type: 'plate', a: 0, w: 0 }); });
    [[-2.45, -1.0], [-1.45, -1.0]].forEach(([x, z]) => { put('popper_foot', x, .028, z); item(put('popper', x, .035, z), { type: 'popper', a: 0, w: 0, wait: 0 }); });
    put('bench', 1.25, 0, 0); ['bottle', 'canr', 'bottleb', 'canb', 'bottle', 'canr', 'bottleb', 'canb'].forEach((n, i) => item(put(n, .25 + i * .285, .807, -.02 + .05 * (i % 2), i), { type: n.startsWith('can') ? 'can' : 'bottle', brown: n === 'bottleb', v: V(), w: V(), moving: false, wait: 0 }));
    const board = put('board', 3.45, 0, -.55), face = new THREE.Mesh(new THREE.CircleGeometry(.56, 48), new THREE.MeshStandardMaterial({ map: rings(), roughness: .9 })); face.position.set(0, 1.2, .0312); face.receiveShadow = true; face.name = 'Rings'; board.add(face); item(board, { type: 'board', face });
    const bales = []; for (let row = 0; row < 3; row++) for (let i = 0; i < 7 - (row & 1); i++) bales.push(new THREE.Matrix4().makeRotationY(((i * 5 + row) % 3 - 1) * .02).setPosition(-3.15 + i * 1.05 + (row & 1) * .52, row * .425, -1.95 + ((i * 7 + row * 3) % 5 - 2) * .02)); for (const [g, m] of shape('bale')) { const s = new THREE.InstancedMesh(g, m, bales.length); bales.forEach((b, i) => s.setMatrixAt(i, b)); s.castShadow = s.receiveShadow = true; s.computeBoundingSphere(); s.name = 'bale'; root.add(s); }
    this.far = flat('range', () => [fine]); this.far.visible = false; root.add(this.far); { const o = this.afar = new THREE.Mesh(face.geometry, face.material); o.position.set(3.45, 1.2, -.508); o.receiveShadow = true; o.name = 'Rings'; o.raycast = () => {}; o.visible = false; root.add(o); } this.solids = []; const solid = (x, z, r, top) => { const s = armed.drive.map.addSolid(RANGE.x + x, RANGE.z + z, r, root.position.y + top); this.solids.push(s); }; for (let i = 0; i < 9; i++) solid(-3.4 + i * .85, -1.95, .42, 1.3); for (let i = 0; i < 5; i++) solid(.25 + i * .5, 0, .30, .82); for (const x of [-2.95, -1.95, -.95]) solid(x, .05, .14, 1.4); for (const x of [-2.45, -1.45]) solid(x, -1, .16, .6); solid(3.45, -.55, .5, 1.8); root.traverse((o) => { if (o.isMesh && o.material.name === 'straw') o.material.name = 'straw'; });
  }
  show(on) { this.root.visible = on; for (const s of this.solids) s.off = !on; }
  /** Everything stands again. */
  reset() { for (const d of this.items) this.stand(d); this.points = 0; }
  stand(d) { d.o.position.copy(d.home); d.o.quaternion.copy(d.turn); d.o.visible = true; d.a = d.w = 0; if (d.v) { d.v.set(0, 0, 0); d.w = V(); } d.moving = false; d.wait = 0; }
  cast(from, dir, take) {
    if (!this.root.visible) return; const c = this.root.position; if (Math.hypot(from.x - c.x, from.z - c.z) > 260) return; ray.set(from, dir); ray.near = 0; ray.far = 300; this.root.updateMatrixWorld(true); for (const h of ray.intersectObject(this.root, true)) { let o = h.object, d = null; for (let p = o; p && p !== this.root; p = p.parent) { if (!p.visible && p !== this.fine) { o = null; break; } if (p.userData.item) d = p.userData.item; } if (!o || !h.face) continue; const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.dot(dir) > 0) n.negate(); const m = h.object.material.name; take(h.distance, () => ({ point: h.point.clone(), normal: n, object: h.object, target: d, kind: m === 'straw' ? 'straw' : /wood/.test(m) ? 'wood' : d?.type === 'bottle' ? 'glass' : h.object.name === 'Rings' ? 'straw' : 'metal' })); break; }
  }
  /** One of the targets was hit. Returns what to say about it. */
  hit(d, h, dir, quiet = false) {
    const { fx, sounds } = this.armed; if (d.type === 'plate') { d.w += -5.6 * Math.sign(dir.z || -1); sounds('ping', h.point); return 'Plate'; } if (d.type === 'popper') { if (d.wait) return null; d.w = -2.2; d.wait = .01; sounds('ping', h.point, .8); return 'Down'; }
    if (d.type === 'can') { d.moving = true; d.wait ||= .01; d.v.addScaledVector(dir, 3.4 + Math.random() * 1.6).add(V((Math.random() - .5) * .9, 2.3 + Math.random(), 0)); d.w.set(-14 + Math.random() * 6, (Math.random() - .5) * 16, (Math.random() - .5) * 12); sounds('tin', h.point); return 'Can'; }
    if (d.type === 'bottle') { if (!d.o.visible) return null; d.o.visible = false; d.wait = .01; fx.shatter(d.o.getWorldPosition(V()).add(V(0, .1, 0)), d.brown); sounds('shatter', h.point); return 'Bottle'; }
    if (d.type === 'board') { sounds('thud', h.point, .7); const p = d.face.worldToLocal(h.point.clone()), r = Math.hypot(p.x, p.y) / .56 * 512 / 500; if (h.object !== d.face || r > 1) return null; const n = Math.max(1, Math.min(10, 10 - Math.floor(r * 10))); return n === 10 ? 'Bullseye, 10' : `${n} points`; } return null;
  }
  update(dt) {
    if (!this.root.visible) return; const busy = this.items.some((d) => d.wait || d.a || d.moving || (typeof d.w === 'number' && d.w) || !d.o.visible), away = this.armed.stage.camera.position.distanceTo(this.root.position) > (busy ? 34 : 15) /* the simple version shows everything at rest */; this.fine.visible = !away; this.far.visible = this.afar.visible = away; const X = V(1, 0, 0); for (const d of this.items) {
      if (d.type === 'plate' && (d.w || d.a)) { d.w += (-d.a * 34 - d.w * .75) * dt; d.a += d.w * dt; if (Math.abs(d.a) + Math.abs(d.w) < .004) d.a = d.w = 0; d.o.quaternion.copy(d.turn).multiply(new THREE.Quaternion().setFromAxisAngle(X, d.a)); }
      if (d.type === 'popper' && d.wait) { d.wait += dt; if (d.wait < 4) { d.w += -9 * Math.max(.2, Math.sin(-d.a)) * dt; d.a = Math.max(-1.52, d.a + d.w * dt); if (d.a <= -1.52) { if (d.w < -1) this.armed.sounds('clank', d.o.getWorldPosition(V()), .5); d.w = 0; } } else { d.a = Math.min(0, d.a + dt * 1.7); if (d.a === 0) d.wait = 0; } d.o.quaternion.copy(d.turn).multiply(new THREE.Quaternion().setFromAxisAngle(X, d.a)); }
      if (d.type === 'can' && d.moving) { d.v.y -= 9.81 * dt; d.o.position.addScaledVector(d.v, dt); const a = d.w.length(); if (a > .01) d.o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(d.w.clone().divideScalar(a), a * dt)); const up = Math.abs(V(0, 1, 0).applyQuaternion(d.o.quaternion).y), low = .033 * (1 - up) + .0; if (d.o.position.z < -1.6 && d.o.position.y < 1.3) { d.o.position.z = -1.6; d.v.z = Math.abs(d.v.z) * .25; } if (d.o.position.y < low) { if (d.v.y < -1) this.armed.sounds('tink', d.o.getWorldPosition(V()), .5); d.o.position.y = low; d.v.y *= -.38; d.v.x *= .7; d.v.z *= .7; d.w.multiplyScalar(.7); if (d.v.lengthSq() < .06) { d.moving = false; const side = V(0, 1, 0).applyQuaternion(d.o.quaternion).setY(0); if (side.lengthSq() < .01) side.set(1, 0, 0); d.o.quaternion.setFromUnitVectors(V(0, 1, 0), side.normalize()); d.o.position.y = .033; } } }
      if ((d.type === 'can' || d.type === 'bottle') && d.wait) { d.wait += dt; if (d.wait > 12 && !d.moving) this.stand(d); }
    }
  }
}
