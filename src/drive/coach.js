// A car has more than a hundred parts, and most of their materials differ only in colour, roughness, metal and light. All of those are drawn as one here:
// each part keeps its own place (wheels turn, doors open, hidden parts stay hidden), and a small table follows the original materials in every picture, so paint and lamps work as before.
// The parts themselves stay where they are, for shots, clicks and paint; they are only not drawn. As soon as one of them gets another material or shape they are drawn themselves again, until things are calm.
import * as THREE from 'three';
import { plain } from './umbra.js';

const MOST = 40, ROWS = 3, ONE = new THREE.Matrix4(), NONE = new THREE.Matrix4().makeScale(0, 0, 0), INV = new THREE.Matrix4(), M = new THREE.Matrix4(), CALM = 45;
/** Materials with a shader of their own stay on their own; only the mud is known here. */
const KNOWN = /^onBeforeCompile\(\)\s*\{\s*\}(\|mire[01])?$/, PICTURES = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'lightMap', 'bumpMap', 'alphaMap', 'displacementMap', 'clearcoatMap', 'clearcoatNormalMap', 'clearcoatRoughnessMap', 'specularColorMap', 'specularIntensityMap', 'transmissionMap', 'sheenColorMap', 'envMap'];
const still = (m) => m.visible && !m.transparent && m.opacity === 1 && !m.envMap;
export const simple = (m) => m.isMeshStandardMaterial && still(m) && !m.alphaTest && !m.vertexColors && !m.wireframe && !m.flatShading && m.depthWrite && m.depthTest && m.colorWrite && !m.stencilWrite && !m.polygonOffset && m.toneMapped && m.fog && m.blending === THREE.NormalBlending && !(m.sheen || m.transmission || m.iridescence || m.anisotropy || m.dispersion) && (m.specularIntensity ?? 1) === 1 && Math.abs((m.ior ?? 1.5) - 1.5) < 1e-6 && (!m.specularColor || (m.specularColor.r === 1 && m.specularColor.g === 1 && m.specularColor.b === 1)) && !PICTURES.some((k) => m[k]) && KNOWN.test(m.customProgramCacheKey());
const group = (o) => { const m = o.material; return [KNOWN.exec(m.customProgramCacheKey())[1] ?? '', m.side, +o.receiveShadow].join(); };

/** Where each part is, seen from the car: far from the middle of the map the numbers would be too coarse otherwise. */
class Places extends THREE.Skeleton {
  constructor(parts, root) { super(parts, parts.map(() => ONE)); this.root = root; }
  update() {
    const to = this.boneMatrices, { root, bones } = this; INV.copy(root.matrixWorld).invert(); for (let i = 0; i < bones.length; i++) { const o = bones[i]; let p = o; while (p && p !== root && p.visible) p = p.parent; (p === root ? M.multiplyMatrices(INV, o.matrixWorld) : NONE).toArray(to, i * 16); } if (this.boneTexture) this.boneTexture.needsUpdate = true;
  }
}

/** The one material. like: one of those it stands for; list: all of them, in the order of the table. */
function coat(like, list) {
  const table = new Float32Array(MOST * ROWS * 4), m = new THREE.MeshPhysicalMaterial({ clearcoat: 1, side: like.side }), key = like.customProgramCacheKey(), mud = /\|mire1$/.test(key); m.name = 'coach'; m.customProgramCacheKey = () => key + 'coach';
  m.onBeforeCompile = (s, r) => {
    like.onBeforeCompile.call(like, s, r); s.uniforms.cTable = { value: table }; const swap = (k, a, b) => { if (!s[k].includes(a)) console.error('three.js changed: one car', a); s[k] = s[k].replace(a, () => b); };
    swap('vertexShader', '#include <common>', `#include <common>\nattribute float slot; uniform vec4 cTable[ ${MOST * ROWS} ]; flat varying vec4 cA, cB, cC;`); swap('vertexShader', '#include <begin_vertex>', `#include <begin_vertex>\n{ int k = int( slot + .5 ) * ${ROWS}; cA = cTable[ k ]; cB = cTable[ k + 1 ]; cC = cTable[ k + 2 ]; }`);
    if (mud) swap('vertexShader', '( mCar * modelMatrix * vec4( position, 1. ) ).xyz', '( mCar * modelMatrix * ( boneMatX * vec4( position, 1. ) ) ).xyz');
    swap('fragmentShader', '#include <common>', '#include <common>\nflat varying vec4 cA, cB, cC;'); swap('fragmentShader', 'vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( cA.rgb, 1. );'); swap('fragmentShader', 'vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = cB.rgb;');
    swap('fragmentShader', '#include <roughnessmap_fragment>', 'float roughnessFactor = cA.a;'); swap('fragmentShader', '#include <metalnessmap_fragment>', 'float metalnessFactor = cB.a;');
    swap('fragmentShader', '#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat = cC.x; material.clearcoatRoughness = min( max( cC.y, .045 ) + geometryRoughness, 1. );');
  };
  const fill = () => { for (let i = 0; i < list.length; i++) { const a = list[i], k = i * ROWS * 4, e = a.emissiveIntensity; table[k] = a.color.r; table[k + 1] = a.color.g; table[k + 2] = a.color.b; table[k + 3] = a.roughness; table[k + 4] = a.emissive.r * e; table[k + 5] = a.emissive.g * e; table[k + 6] = a.emissive.b * e; table[k + 7] = a.metalness; table[k + 8] = a.clearcoat ?? 0; table[k + 9] = a.clearcoatRoughness ?? 0; } }; fill(); return { m, fill };
}

export class Coach {
  constructor(root) { this.root = root; this.parts = []; this.meshes = []; this.mark = ''; this.wait = CALM; this.job = null; this.on = false; }
  gather() { const l = []; this.root.traverse((o) => { if (plain(o) && !o.userData.isUmbra && o.frustumCulled && !o.renderOrder && o.geometry.attributes.normal && simple(o.material)) l.push(o); }); return l; }
  /** Whether all parts still are what they were when they were put together. */
  same() { for (const p of this.parts) if (p.o.material !== p.m || p.o.geometry !== p.g || !still(p.m)) return false; return true; }
  /** Draws the parts themselves again. */
  release() { this.job = null; for (const p of this.parts) p.o.userData.coach = false; for (const o of this.meshes) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } this.places?.dispose(); this.places = null; this.parts = []; this.meshes = []; this.mark = ''; this.on = false; this.wait = CALM; }
  /** A little of the work; compiled: makes a new thing ready to be drawn. Returns true when it used up the time for this picture. */
  tick(may, compiled) {
    if ((this.parts.length || this.job) && !this.same()) this.release(); if (--this.wait > 0) return false; if (!may) return false;
    if (this.job) { const end = performance.now() + 2.5; while (performance.now() < end) if (this.job.next().done) { this.job = null; break; } return true; }
    this.wait = CALM; const l = this.gather(), mark = l.map((o) => o.id + ':' + o.geometry.id + ':' + o.material.id).join(); if (mark === this.mark) return false; this.release(); this.mark = mark; if (l.length < 12) return false; this.wait = 0; this.job = this.build(l, compiled); return true;
  }
  * build(l, compiled) {
    this.parts = l.map((o) => ({ o, m: o.material, g: o.geometry })); const places = this.places = new Places(l, this.root), all = new THREE.Sphere(), ball = new THREE.Sphere(), sets = new Map(); all.makeEmpty(); this.root.updateMatrixWorld(); const inv = this.root.matrixWorld.clone().invert(); for (const o of l) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); all.union(ball.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld).applyMatrix4(inv)); } all.radius = all.radius * 1.15 + .8; yield;
    l.forEach((o, i) => { const base = group(o); for (let n = 0; ; n++) { const k = base + n; if (!sets.has(k)) sets.set(k, { list: [], mats: [] }); const s = sets.get(k); if (!s.mats.includes(o.material)) { if (s.mats.length >= MOST) continue; s.mats.push(o.material); } s.list.push([o, i, s.mats.indexOf(o.material)]); break; } });
    const made = []; for (const { list, mats } of sets.values()) {
      let n = 0, m = 0; for (const [{ geometry: g }] of list) { const c = g.attributes.position.count; n += c; m += g.index ? g.index.count : c; } const at = /\|mire0/.test(mats[0].customProgramCacheKey()), P = new Float32Array(n * 3), N = new Int16Array(n * 4), C = at ? new Float32Array(n * 3) : null, J = new Uint16Array(n * 4), W = new Uint8Array(n * 4), S = new Uint8Array(n), X = n < 65536 ? new Uint16Array(m) : new Uint32Array(m); let a = 0, b = 0;
      for (const [{ geometry: g }, i, slot] of list) {
        const p = g.attributes.position, q = g.attributes.normal, w = at ? g.attributes.carAt : null, c = p.count, ix = g.index; for (let k = 0, j = a; k < c; k++, j++) { P[j * 3] = p.getX(k); P[j * 3 + 1] = p.getY(k); P[j * 3 + 2] = p.getZ(k); N[j * 4] = q.getX(k) * 32767; N[j * 4 + 1] = q.getY(k) * 32767; N[j * 4 + 2] = q.getZ(k) * 32767; if (w) { C[j * 3] = w.getX(k); C[j * 3 + 1] = w.getY(k); C[j * 3 + 2] = w.getZ(k); } J[j * 4] = i; W[j * 4] = 255; S[j] = slot; if ((k & 4095) === 4095) yield; }
        if (ix) for (let k = 0; k < ix.count; k++) X[b++] = ix.getX(k) + a; else for (let k = 0; k < c; k++) X[b++] = a + k; a += c; yield;
      }
      const g = new THREE.BufferGeometry(); for (const [k, v, size, norm] of [['position', P, 3], ['normal', N, 4, true], ['carAt', C, 3], ['skinIndex', J, 4], ['skinWeight', W, 4, true], ['slot', S, 1]]) if (v) g.setAttribute(k, new THREE.BufferAttribute(v, size, !!norm)); g.setIndex(new THREE.BufferAttribute(X, 1)); g.boundingSphere = all.clone(); for (const x of [...Object.values(g.attributes), g.index]) x.onUpload(function () { this.array = null; });
      const { m: mat, fill } = coat(mats[0], mats), o = new THREE.SkinnedMesh(g, mat); o.bindMode = THREE.DetachedBindMode; o.bind(places, ONE); o.boundingSphere = all.clone(); o.receiveShadow = list[0][0].receiveShadow; o.castShadow = false; o.raycast = () => {}; o.name = 'Coach'; o.userData.isUmbra = true; o.onBeforeRender = fill; made.push(o); yield;
    }
    this.meshes = made; const { parts } = this; let ready = false; const box = new THREE.Group(); box.add(...made); Promise.resolve(compiled?.(box)).then(() => (ready = true), () => (ready = true)); while (!ready) { if (this.parts !== parts) return; yield; }
    for (const o of made) this.root.add(o); for (const p of parts) p.o.userData.coach = true; this.on = true;
  }
}

/** All cars in the scene, one after the other. */
export class Coaches {
  constructor(compiled) { this.compiled = compiled; this.all = new Map(); this.n = 0; }
  tick(scene) {
    let may = true; for (const o of scene.children) { if (o.name !== 'Car' || !o.visible) continue; let c = this.all.get(o); if (!c) this.all.set(o, c = new Coach(o)); if (c.tick(may, this.compiled)) may = false; }
    if (this.n++ % 300 === 299) for (const [o, c] of this.all) if (!o.parent) { c.release(); this.all.delete(o); }
  }
}
