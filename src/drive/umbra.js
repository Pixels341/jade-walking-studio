// The shadow of a car. Seen from the sun nobody can tell what a part is made of, so all parts of a car that throw a shadow are drawn as one (instead of more than a hundred, one after the other).
// Each part keeps its own place: wheels turn, doors open, and what is hidden throws no shadow.
import * as THREE from 'three';

const NONE = new THREE.Matrix4().makeScale(0, 0, 0), ONE = new THREE.Matrix4(), OFF = { ink: [THREE.FrontSide, THREE.DoubleSide].map((side) => new THREE.MeshBasicMaterial({ side, visible: false, name: 'umbra' })) };
/** These shapes exist only while shadows are drawn. */
export const cast = (on) => { for (const m of OFF.ink) m.visible = on; };

/** May this one be drawn with the others? Pictures with holes, bending things and crowds stay on their own. */
export const plain = (o) => o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.material.alphaTest && !o.material.alphaMap && !o.material.alphaToCoverage && !o.customDepthMaterial && !Object.keys(o.geometry.morphAttributes).length && !!o.geometry.attributes.position && !o.geometry.attributes.position.isInterleavedBufferAttribute;

class Bones extends THREE.Skeleton {
  constructor(parts, root) { super(parts, parts.map(() => ONE)); this.root = root; }
  update() {
    const to = this.boneMatrices, { root } = this; this.bones.forEach((o, i) => { let on = true; for (let p = o; p && p !== root; p = p.parent) if (!p.visible) { on = false; break; } (on ? o.matrixWorld : NONE).toArray(to, i * 16); }); if (this.boneTexture) this.boneTexture.needsUpdate = true;
  }
}

export class Umbra {
  constructor(root) { this.root = root; this.parts = []; this.meshes = []; this.mark = ''; this.n = Math.floor(Math.random() * 30); }
  /** Everything that throws a shadow here. Their own shadows are switched off as soon as they are in the big one. */
  gather() { const l = []; this.root.traverse((o) => { if ((o.castShadow || o.userData.umbra) && plain(o) && !o.userData.isUmbra) l.push(o); }); return l; }
  /** Looks now and then whether parts were added, changed or taken off. May: whether there is time to build now. Returns true when it did. */
  tick(may = true) {
    if (this.n++ % 30 && this.parts.length) return false; const l = this.gather(), mark = l.map((o) => o.id + ':' + o.geometry.id + ':' + o.material.side).join(); if (mark === this.mark) return false; if (!may) { this.n = 0; return false; } this.build(l); this.mark = mark; return true;
  }
  build(l) {
    this.clear(); this.parts = l; if (!l.length) return; const bones = new Bones(l, this.root); this.root.updateMatrixWorld(); const inv = this.root.matrixWorld.clone().invert(), ball = new THREE.Sphere(), all = new THREE.Sphere(); all.makeEmpty();
    for (const o of l) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); all.union(ball.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld).applyMatrix4(inv)); } all.radius = all.radius * 1.15 + .8;   // open doors reach further
    for (const two of [0, 1]) {
      const some = l.map((o, i) => [o, i]).filter(([o]) => (o.material.side === THREE.DoubleSide ? 1 : 0) === two); if (!some.length) continue; let n = 0, m = 0; for (const [{ geometry: g }] of some) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; }
      const P = new Float32Array(n * 3), J = new Uint16Array(n * 4), W = new Uint8Array(n * 4), X = n < 65536 ? new Uint16Array(m) : new Uint32Array(m); let a = 0, b = 0;
      for (const [{ geometry: g }, i] of some) { const p = g.attributes.position, c = p.count, ix = g.index?.array; if (p.array instanceof Float32Array && p.itemSize === 3) P.set(p.array.length === c * 3 ? p.array : p.array.subarray(0, c * 3), a * 3); else for (let k = 0; k < c; k++) { P[(a + k) * 3] = p.getX(k); P[(a + k) * 3 + 1] = p.getY(k); P[(a + k) * 3 + 2] = p.getZ(k); } for (let k = a; k < a + c; k++) { J[k * 4] = i; W[k * 4] = 255; } const e = ix ? g.index.count : c; if (ix) for (let k = 0; k < e; k++) X[b + k] = ix[k] + a; else for (let k = 0; k < e; k++) X[b + k] = a + k; a += c; b += e; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); g.setIndex(new THREE.BufferAttribute(X, 1)); g.boundingSphere = all.clone(); for (const at of [...Object.values(g.attributes), g.index]) at.onUpload(function () { this.array = null; });
      const o = new THREE.SkinnedMesh(g, OFF.ink[two]); o.bind(bones, ONE); o.boundingSphere = all.clone(); o.castShadow = true; o.receiveShadow = false; o.raycast = () => {}; o.name = 'Shadow'; o.userData.isUmbra = true; this.root.add(o); this.meshes.push(o);
    }
    this.bones = bones; for (const o of l) { o.castShadow = false; o.userData.umbra = true; }
  }
  clear() { for (const o of this.meshes) { o.removeFromParent(); o.geometry.dispose(); } this.bones?.dispose(); this.bones = null; this.meshes = []; for (const o of this.parts) if (o.userData.umbra) { o.userData.umbra = false; o.castShadow = true; } this.parts = []; this.mark = ''; }
}

/** The shadows of all cars in the scene. Only one is built at a time. */
export class Umbras {
  constructor() { this.all = new Map(); this.gone = 0; }
  tick(scene) {
    let may = true; for (const o of scene.children) { if (o.name !== 'Car' || !o.visible) continue; let u = this.all.get(o); if (!u) this.all.set(o, u = new Umbra(o)); if (u.tick(may)) may = false; }
    if (this.gone++ % 300 === 299) for (const [o, u] of this.all) if (!o.parent) { u.clear(); this.all.delete(o); }
  }
}
