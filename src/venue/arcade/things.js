// Small models of the arcade (land/arcfood.py, land/arcmach.py) as things that can be moved: each is a few copies of one shape, placed in the frame of the building.
import * as THREE from 'three';
import { has, pieces, surface } from '../../drive/land.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), GONE = new THREE.Matrix4().makeScale(0, 0, 0);
/** Bites: up to four things at a time have pieces missing, each with six round holes. */
const CUTS = Array.from({ length: 6 }, () => ({ value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0)) })), cut = new Map();
function bitten(name, slot) {
  const key = name + slot; if (cut.has(key)) return cut.get(key); const b = surface(name), m = b.clone(); m.side = THREE.DoubleSide; m.name = name + ' bitten'; m.userData = {};
  m.onBeforeCompile = (s, r) => { b.onBeforeCompile(s, r); s.uniforms.uCuts = CUTS[slot]; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOwn;').replace('#include <project_vertex>', '#include <project_vertex>\nvOwn = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOwn; uniform vec4 uCuts[ 6 ];').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfor ( int i = 0; i < 6; i ++ ) { float w = uCuts[ i ].w * ( 1. + .07 * sin( vOwn.x * 900. + vOwn.y * 700. ) * sin( vOwn.z * 800. ) ); if ( w > 0. && distance( vOwn, uCuts[ i ].xyz ) < w ) discard; }'); };
  m.customProgramCacheKey = () => b.customProgramCacheKey() + 'cuts'; cut.set(key, m); return m;
}
/** What is lit by the hall also mirrors the hall: then nothing new has to be made ready for these. */
const inside = (mat) => mat.replace(/\*$/, '!');
export class Copies {
  /** parent: a group in the frame of the building. slot: its own set of bites. far: from which distance the simple version will do. */
  constructor(parent, id, n = 1, { slot = null, far = 5, shade = false, made = null, hide = 30, plain = false } = {}) {
    if (!made && !has(id)) console.error('no model', id); this.id = id; this.n = n; this.far = far; this.gone = hide * hide; this.slot = slot; this.root = new THREE.Group(); this.root.name = 'Neon Alley things'; parent.add(this.root); this.at = Array.from({ length: n }, () => new THREE.Vector3(0, -99, 0)); this.fine = null;
    this.lods = [0, 1].map((lod) => (made ?? pieces(id, lod, slot === null ? [] : null)).map(([own, g, mat]) => { const m = new THREE.InstancedMesh(g, made ? own : slot === null || /^(glass|glow|printlit)/.test(mat) ? surface(plain ? mat : inside(mat)) : bitten(inside(mat), slot), n); for (let i = 0; i < n; i++) m.setMatrixAt(i, GONE); m.name = 'Neon Alley things'; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = shade; m.raycast = () => {}; m.userData.moves = true; m.userData.part = mat; if (mat === 'glass') m.renderOrder = 2; m.visible = false; this.root.add(m); return m; }));
    this.on = new Set();
  }
  /** Where copy i is: a matrix, or place, turn (a quaternion or [y, x, z]) and size. */
  put(i, p, q = null, s = 1) {
    let m = p; if (!p.isMatrix4) { if (!q) Q.identity(); else if (q.isQuaternion) Q.copy(q); else Q.setFromEuler(E.set(q[1] ?? 0, q[0] ?? 0, q[2] ?? 0, 'YXZ')); m = M.compose(Array.isArray(p) ? P.set(...p) : P.copy(p), Q, S.setScalar(s)); }
    for (const l of this.lods) for (const o of l) { o.setMatrixAt(i, m); o.instanceMatrix.needsUpdate = true; } this.at[i].setFromMatrixPosition(m); if (!this.on.has(i)) { this.on.add(i); this.fresh = true; }
  }
  hide(i) { if (i === undefined) { for (let k = 0; k < this.n; k++) this.hide(k); return; } if (!this.on.delete(i)) return; for (const l of this.lods) for (const o of l) { o.setMatrixAt(i, GONE); o.instanceMatrix.needsUpdate = true; } this.fresh = true; }
  /** Moves the parts made of one surface, as when the fries in the box get fewer. */
  each(mat, f) { for (const l of this.lods) for (const o of l) if (o.userData.part.startsWith(mat)) f(o); }
  bites(list) { if (this.slot !== null) CUTS[this.slot].value.forEach((v, i) => (list?.[i] ? v.set(...list[i]) : v.set(0, 0, 0, 0))); }
  /** eye: the camera in the frame of the building. */
  tick(eye) { let near = 1e9; for (const i of this.on) near = Math.min(near, this.at[i].distanceToSquared(eye)); const k = !this.on.size || near > this.gone ? -1 : near < this.far * this.far ? 0 : 1; if (k === this.fine && !this.fresh) return; this.fine = k; this.fresh = false; this.lods.forEach((l, j) => { for (const o of l) o.visible = j === k; }); }
  drop() { this.root.removeFromParent(); for (const l of this.lods) for (const o of l) o.dispose(); }
}
/** Every set of copies in the hall, and the ones that are needed only now and then. */
export class Things {
  constructor(parent) { this.parent = parent; this.all = new Set(); this.kept = new Map(); this.eye = new THREE.Vector3(); this.made = {}; }
  /** parts: [[material, geometry, name]…] of something that is not a model from Blender. */
  make(id, parts) { this.made[id] = parts; }
  add(id, n = 1, o = {}) { const c = new Copies(o.parent ?? this.parent, id, n, { ...o, made: this.made[id] ?? null }); this.all.add(c); return c; }
  /** The one with this name, set of bites and owner, made once and used again. */
  own(id, slot = null, who = '') { const k = [id, slot, who].join(); if (!this.kept.has(k)) this.kept.set(k, this.add(id, 1, { slot, far: 4 })); return this.kept.get(k); }
  tick(eye) { this.parent.worldToLocal(this.eye.copy(eye)); for (const c of this.all) c.tick(this.eye); }
}
