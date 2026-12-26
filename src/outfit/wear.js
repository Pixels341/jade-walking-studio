// A person's outfit: other clothes on the same joints, and of the body below only what one still sees.
import * as THREE from 'three';
import { chinOf, seeing } from '../eyes.js';
import { soil, soiled } from '../grime.js';
import { cloth, soft } from '../look.js';
import { cover, whole } from '../shown.js';
import { dye } from './dye.js';
import { outfitOf } from './list.js';
import { closet, relief } from './unpack.js';

const flat = (n) => n.replace(/\s/g, '_').replace(/[[\].:/]/g, '');   // the names of joints as three.js keeps them

export class Outfit {
  /** body: { scene, person, bones: { head … }, near: what looking through these eyes changes, dirt: () => what makes this body dirty } */
  constructor(body) { this.body = body; this.id = ''; this.turn = 0; this.parts = []; this.dyed = null; this.meshes = []; body.scene.traverse((o) => { if (o.isMesh && !o.userData.hairdo && !o.userData.outfit) this.meshes.push(o); }); }
  /** id: '' = the clothes they came in. settle: gets things ready for drawing before they are seen. */
  async wear(id = '', settle = null) {
    const turn = ++this.turn; if (id === this.id) return; const { person, scene, bones, near } = this.body, spec = outfitOf(person, id); if (!spec) { this.off(); return; }
    if (spec.dye) { const next = dye(this.meshes, person, id), { u } = this.body.dirt?.() ?? {}; if (u) for (const m of new Set(next.map((d) => d.now))) soil(m, u); if (settle) await Promise.resolve(settle({ name: 'Dyed', traverse: (f) => next.forEach(({ o, now }) => f(Object.create(o, { material: { value: now } }))) })).catch(() => {}); if (turn !== this.turn) { forget(next); return; } this.off(turn); this.dyed = next; for (const d of next) { d.o.material = d.now; plain(d.was); plain(d.now); } this.clean(); this.id = id; return; }
    const kept = closet(person, id), [made, bumps] = await Promise.all([kept.job, relief()]); if (turn !== this.turn) return;
    const like = this.meshes.find((o) => o.isSkinnedMesh && o.skeleton.bones.includes(bones.head)), { skeleton } = like, at = new Map(skeleton.bones.map((b, i) => [flat(b.name), i])), light = this.meshes.map((o) => [o.material].flat()[0]).find((m) => m.isMeshStandardMaterial)?.envMapIntensity ?? 1, high = chinOf(skeleton, bones.head), dirt = this.body.dirt?.(), parts = [];
    for (const p of made.parts) {
      const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(p.attributes)) g.setAttribute(k, a); g.setIndex(p.index); g.boundingBox = p.box; g.boundingSphere = p.ball; const map = p.joints.map((n) => { const i = at.get(flat(n)); if (i === undefined) throw new Error(`outfit ${id}: no joint ${n}`); return i; }); g.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from(p.joint, (j) => map[j]), 4));
      const m = new THREE.MeshStandardMaterial({ name: `Outfit ${p.name}`, map: p.map ?? null, normalMap: p.relief ? bumps[p.relief] : null, roughness: p.map ? 1 : p.rough, vertexColors: !p.map, envMapIntensity: light, side: THREE.DoubleSide }); if (p.name === 'skin') soft(m); else cloth(m, p.map ? { tile: 1 / (p.scale * .030), hide: p.hide } : null); if (near) seeing(m, near, high); if (dirt?.u) soil(m, dirt.u);
      const o = new THREE.SkinnedMesh(g, m); o.name = m.name; o.userData.outfit = true; o.bind(skeleton, like.bindMatrix); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; parts.push(o);
    }
    const box = new THREE.Group(); box.name = 'Outfit'; box.userData.outfit = true; box.add(...parts); if (settle) { box.visible = false; scene.add(box); await Promise.resolve(settle(box)).catch(() => {}); if (turn !== this.turn) { box.removeFromParent(); this.free(parts); return; } box.visible = true; } else scene.add(box);
    // ready: now all at once
    this.off(turn); this.worn = kept; kept.worn++; this.box = box; this.parts = parts; this.id = id; this.bare(made.body); if (dirt !== this.body.dirt?.()) this.clean();
  }
  /** Of the body below stays what one still sees. */
  bare(list) {
    this.list = list; const wait = new Map(); if (list) for (const p of list) { const k = p.mat + ' ' + p.n; wait.has(k) ? wait.get(k).push(p) : wait.set(k, [p]); }
    for (const o of this.meshes) { const p = list && wait.get([o.material].flat()[0].name + ' ' + whole(o).index?.count / 3)?.shift(); cover(o, 'outfit', p && !p.all ? { key: `outfit ${this.id}`, runs: p.runs } : null); }
  }
  /** Clothes that were in the closet while somebody got dirty get dirty now. */
  clean() { const u = this.body.dirt?.()?.u; if (u) for (const o of [...this.meshes, ...this.parts]) for (const m of [o.material].flat()) if (!soiled(m)) soil(m, u); }
  free(parts) { for (const o of parts) { o.geometry.deleteAttribute('skinIndex'); o.material.dispose(); } }
  /** Back in what they came in. */
  off(turn = ++this.turn) { this.turn = turn; if (this.dyed) { for (const d of this.dyed) d.o.material = d.was; forget(this.dyed); this.dyed = null; this.clean(); } if (this.box) { this.box.removeFromParent(); this.free(this.parts); this.parts = []; this.box = null; this.bare(null); this.worn.worn--; this.worn = null; } this.id = ''; }
  /** Does something while the person looks as they were loaded: a second body is copied from that. */
  aside(what) {
    const { box, list } = this, dyed = this.dyed ?? []; for (const d of dyed) d.o.material = d.was; if (box) { box.removeFromParent(); this.bare(null); }
    try { return what(); } finally { for (const d of dyed) d.o.material = d.now; if (box) { this.body.scene.add(box); this.bare(list); } }
  }
  drop() { this.turn++; if (this.box) this.bare(null); this.box?.removeFromParent(); this.free(this.parts); this.parts = []; if (this.worn) this.worn.worn--; this.worn = this.box = null; }
}
/** Without what the room they are in mirrors in them (drive/diner.js, drive/shop.js): that comes back with the next picture. */
const plain = (m) => { const own = m.userData.own; m.envMap = null; if (own) { m.envMapIntensity = own[1]; delete m.userData.own; } };
const forget = (list) => { for (const m of new Set(list.map((d) => d.now))) m.dispose(); };
