// What a bullet meets first: ground, trees, buildings, cars, targets or somebody.
import * as THREE from 'three';
import { meet } from '../drive/cells.js';
import { madeOf } from '../drive/land.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ray = new THREE.Raycaster(), UP = V(0, 1, 0);
const SKIP = new Set(['Sky', 'Hills', 'Grass', 'Small plants', 'Reeds', 'Wires', 'Lake', 'Tree shade', 'Road', 'Shoulder', 'Car park', 'Kerb', 'Time jump', 'Shots', 'Shooting range', 'Flying cars', 'Train', 'Mud', 'Mud splats', 'Water in the air', 'Rings on the lake', 'Wet ground', 'Mist', 'Bots', 'Rings', 'Zone', 'Marker', 'Words']);
const KIND = { rock: 'stone', concrete: 'stone', brick: 'stone', plaster: 'stone', paving: 'stone', asphalt: 'stone', gloss: 'metal', chrome: 'metal', rust: 'metal', panel: 'metal', shingle: 'wood', thatch: 'straw', rubber: 'cloth', room: 'stone', wood: 'wood', metal: 'metal', paint: 'metal', glass: 'glass', window: 'glass', glazed: 'glass', stone: 'stone', cloth: 'cloth', straw: 'straw', white: 'metal' };
export const PARTS = [['head', 'neck', .115, 'head', 1.25], ['upperChest', 'hips', .175, 'body'], ['leftUpperArm', 'leftLowerArm', .062, 'arm'], ['leftLowerArm', 'leftHand', .052, 'arm'], ['rightUpperArm', 'rightLowerArm', .062, 'arm'], ['rightLowerArm', 'rightHand', .052, 'arm'], ['leftUpperLeg', 'leftLowerLeg', .095, 'leg'], ['leftLowerLeg', 'leftFoot', .070, 'leg'], ['rightUpperLeg', 'rightLowerLeg', .095, 'leg'], ['rightLowerLeg', 'rightFoot', .070, 'leg']];

/** Distance along a ray to a capsule, or null. */
export function capsule(o, d, a, b, r) {
  const ab = b.clone().sub(a), ao = o.clone().sub(a), L = ab.lengthSq(), m = L > 1e-9 ? ab.dot(d) / L : 0, n = L > 1e-9 ? ab.dot(ao) / L : 0, q = d.clone().addScaledVector(ab, -m), w = ao.clone().addScaledVector(ab, -n), ball = (c) => { const e = o.clone().sub(c), h = e.dot(d), k = h * h - e.lengthSq() + r * r; return k < 0 ? null : -h - Math.sqrt(k); };
  const A = q.lengthSq(), B = q.dot(w), C = w.lengthSq() - r * r; if (A < 1e-9) return ball(a) ?? ball(b); const k = B * B - A * C; if (k < 0) { const s = [ball(a), ball(b)].filter((x) => x !== null && x >= 0); return s.length ? Math.min(...s) : null; } const t = (-B - Math.sqrt(k)) / A, at = t * m + n; if (at >= 0 && at <= 1) return t; return ball(at < 0 ? a : b);
}
/** Where a ray meets the ground, or null. */
export function ground(map, o, d, far) {
  let last = 0, was = o.y - map.height(o.x, o.z); if (was < 0) return null; for (let t = 0; t < far;) { t += Math.max(.35, Math.min(6, was * .5)); const x = o.x + d.x * t, z = o.z + d.z * t, y = o.y + d.y * t - map.height(x, z); if (y <= 0) { let a = last, b = t; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (o.y + d.y * m > map.height(o.x + d.x * m, o.z + d.z * m)) a = m; else b = m; } return b; } if (d.y > 0 && y > 90) return null; last = t; was = y; } return null;
}
/** bodies: [{ who, spots(name) -> position or null, off }]; more: other objects with a kind of their own [[object, info]] */
export class Hits {
  constructor(armed) { this.armed = armed; }
  /** rough: only for judging the distance. close: only what is right in front of the gun matters. */
  cast(from, dir, far, { bodies = [], ground: earth = true, rough = false, close = false } = {}) {
    const { drive, stage, range } = this.armed; let best = null; const take = (t, make) => { if (t !== null && t >= 0 && t < (best?.distance ?? far)) best = { distance: t, ...make() }; }, at = (t) => from.clone().addScaledVector(dir, t);
    if (drive.active) {
      const { map, world } = drive; if (earth) { const t = ground(map, from, dir, far), wet = dir.y < 0 ? (-1.5 - from.y) / dir.y : null; if (t !== null) take(t, () => { const p = at(t), e = .4; return { point: p, normal: V(map.height(p.x - e, p.z) - map.height(p.x + e, p.z), 2 * e, map.height(p.x, p.z - e) - map.height(p.x, p.z + e)).normalize(), kind: map.paved(p.x, p.z) > .5 ? 'stone' : 'soil' }; }); if (wet !== null && wet >= 0) { const p = at(wet); if (map.terrain(p.x, p.z) < -1.5) take(wet, () => ({ point: p, normal: UP.clone(), kind: 'water' })); } }
      const room = map.struck?.(from, dir, far); if (room) take(room.far, () => ({ point: at(room.far), normal: V(room.n[1], room.n[2], -room.n[0]), kind: room.kind })); const list = room ? [] : world.root.children.filter((o) => o.visible && !SKIP.has(o.name) && o.name && !o.name.startsWith('Hologram')); this.solid(list, from, dir, best?.distance ?? far, take); const cars = [drive.own, ...(drive.remote?.group.visible ? [drive.remote.view] : []), ...(drive.parked ?? []).filter((e) => e.view && Math.hypot(e.x - from.x, e.z - from.z) < 90).map((e) => e.view)].filter((v) => v.root.visible); if (rough) for (const v of cars) this.shell(v, from, dir, best?.distance ?? far, take); else this.solid(cars.map((v) => v.root), from, dir, best?.distance ?? far, take, 'metal');
    } else this.solid([stage.streamingRoom.root], from, dir, far, take);
    range?.cast(from, dir, take); this.armed.mines.cast(from, dir, take); for (const extra of this.armed.extras) extra.cast?.(from, dir, take);
    for (const b of bodies) { if (b.off) continue; if (b.at) { const e = b.at.clone().setY(b.at.y + .9).sub(from), h = Math.max(0, e.dot(dir)); if (e.addScaledVector(dir, -h).lengthSq() > 1.7) continue; } for (const [a, c, r, part, more] of PARTS) { const p = b.spots(a), q = b.spots(c) ?? p; if (!p) continue; const end = more ? p.clone().add(p.clone().sub(q).setLength(.12)) : p, t = capsule(from, dir, end, q, r); if (t !== null) take(t, () => ({ point: at(t), normal: dir.clone().negate(), kind: 'cloth', who: b, part })); } }
    return best;
  }
  /** A vehicle without its fine parts: the cells its outside goes through, or just its box until those are known. */
  shell(v, from, dir, far, take) {
    const { half } = v.spec, top = v.body ?? v.root, r = half[1] + 1, c = V().setFromMatrixPosition(top.matrixWorld).sub(from), along = c.dot(dir); if (along < -r || along - r > far || c.lengthSq() - along * along > r * r) return; const inv = top.matrixWorld.clone().invert(), f = from.clone().applyMatrix4(inv), w = dir.clone().transformDirection(inv); let h = null; if (v.mire?.prepare(3)) h = v.mire.grid.meet([f.x, f.y, f.z], [w.x, w.y, w.z], far); else { let a = 0, b = far; for (const [p, d, lo, hi] of [[f.x, w.x, -half[0], half[0]], [f.y, w.y, .15, 1.15], [f.z, w.z, -half[1], half[1]]]) { if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return; continue; } const s = (lo - p) / d, t = (hi - p) / d; a = Math.max(a, Math.min(s, t)); b = Math.min(b, Math.max(s, t)); } if (a < b) h = { t: a }; }
    if (h) take(h.t, () => ({ point: from.clone().addScaledVector(dir, h.t), normal: h.cell === undefined ? dir.clone().negate() : V(...v.mire.grid.normal(h.cell, [w.x, w.y, w.z])).transformDirection(top.matrixWorld), kind: 'metal' }));
  }
  solid(list, from, dir, far, take, kind) {
    ray.set(from, dir); ray.near = 0; ray.far = far; ray.camera = this.armed.stage.camera; const seen = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    const h = meet(list, ray).find((h) => h.face && !h.object.isPoints && h.object.material?.opacity !== 0 && !(h.object.material?.transparent && h.object.material.opacity < .08) && h.object.material?.blending !== THREE.AdditiveBlending && !h.object.material?.isShaderMaterial && !this.leaf(h.object) && seen(h.object)); if (!h) return;
    take(h.distance, () => { const m = [h.object.material].flat()[h.face.materialIndex ?? 0], made = madeOf(h), name = made ?? m?.name ?? '', n = h.face.normal.clone(); if (h.object.isInstancedMesh) { const M = new THREE.Matrix4(); h.object.getMatrixAt(h.instanceId, M); n.transformDirection(M); } n.transformDirection(h.object.matrixWorld); if (n.dot(dir) > 0) n.negate(); const trunk = /^(bark|wood|thatch)/.test(name); return { point: h.point.clone(), normal: n, object: h.object, instance: h.instanceId, kind: /glass|lens|clear/i.test(name) ? 'glass' : kind ?? (trunk ? 'wood' : KIND[name] ?? (m?.metalness > .5 ? 'metal' : 'stone')) }; });
  }
  /** Bullets go through leaves. */
  leaf(o) { return o.userData.part === 'leaf' || o.userData.part === 'blade'; }
}
