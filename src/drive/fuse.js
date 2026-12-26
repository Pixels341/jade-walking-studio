// Still things with the same surface become one piece: the graphics card draws one large piece as fast as one small one, but every single piece costs the processor time.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const ONE = new THREE.Matrix4();
/** What two things must have in common to become one. */
const key = (o) => [o.material.uuid, o.renderOrder, o.castShadow, o.receiveShadow, Object.hasOwn(o, 'raycast'), o.isInstancedMesh ? o.geometry.uuid + !!o.instanceColor : !!o.geometry.index + Object.entries(o.geometry.attributes).map(([k, a]) => k + a.itemSize + a.array.constructor.name + a.normalized).sort().join()].join('|');
const fits = (o) => o.isMesh && o.visible && !o.isSkinnedMesh && !Array.isArray(o.material) && !o.children.length && !o.userData.moves && !o.userData.set && !Object.keys(o.geometry.morphAttributes).length;

/** Several shapes in one, each where it stands. */
export function joined(list) {
  const g = mergeGeometries(list.map((o) => (o.matrix.equals(ONE) ? o.geometry : o.geometry.clone().applyMatrix4(o.matrix)))); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
function many(list) {
  const n = list.reduce((s, o) => s + o.count, 0), a = list[0], r = new THREE.InstancedMesh(a.geometry, a.material, n), m = new THREE.Matrix4(), c = new THREE.Color(); let i = 0;
  for (const o of list) for (let k = 0; k < o.count; k++, i++) { o.getMatrixAt(k, m); r.setMatrixAt(i, m.premultiply(o.matrix)); if (o.instanceColor) { o.getColorAt(k, c); r.setColorAt(i, c); } } r.computeBoundingSphere(); return r;
}
/** Joins what may be joined among the things that hang on root itself. pick: which of them. Things that move, or are switched on and off, must not be among them. Returns the new pieces. */
export function fuse(root, pick = () => true, { size = Infinity } = {}) {
  const sets = new Map(), out = []; for (const o of root.children) { if (!fits(o) || !pick(o)) continue; if (o.matrixAutoUpdate) o.updateMatrix(); const k = key(o); (sets.get(k) ?? sets.set(k, []).get(k)).push(o); }
  for (const all of sets.values()) for (let i = 0; i < all.length; i += size) {
    const list = all.slice(i, i + size), [a] = list; if (list.length < 2) continue; const o = a.isInstancedMesh ? many(list) : new THREE.Mesh(joined(list), a.material); Object.assign(o, { name: a.name, renderOrder: a.renderOrder, castShadow: a.castShadow, receiveShadow: a.receiveShadow }); if (Object.hasOwn(a, 'raycast')) o.raycast = a.raycast;
    o.matrixAutoUpdate = a.matrixAutoUpdate; o.matrixWorldAutoUpdate = a.matrixWorldAutoUpdate; root.add(o); o.updateMatrixWorld(true); out.push(o); const kept = new Set([o.geometry]); for (const b of list) { root.remove(b); if (b.isInstancedMesh) b.dispose(); if (!kept.has(b.geometry)) b.geometry.dispose(); }
  }
  return out;
}
