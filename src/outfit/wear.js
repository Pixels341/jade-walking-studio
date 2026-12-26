// A person's outfit: other clothes on the same joints, and of the body below only what one still sees.
import * as THREE from 'three';
import { chinOf, seeing } from '../eyes.js';
import { soil, soiled } from '../grime.js';
import { cloth, soft } from '../look.js';
import { cover, whole } from '../shown.js';
import { Drape } from './drape.js';
import { dye } from './dye.js';
import { calmly } from '../calm.js';
import { outfitOf } from './list.js';
import { beneath, woven } from './fabric.js';
import { compose } from './mix.js';
import { closet, develop, relief } from './unpack.js';

const flat = (n) => n.replace(/\s/g, '_').replace(/[[\].:/]/g, '');   // the names of joints as three.js keeps them

export class Outfit {
  /** body: { scene, person, bones: { head … }, near: what looking through these eyes changes, dirt: () => what makes this body dirty } */
  constructor(body) { this.body = body; this.id = ''; this.turn = 0; this.parts = []; this.dyed = null; this.meshes = []; body.scene.traverse((o) => { if (o.isMesh && !o.userData.hairdo && !o.userData.outfit) this.meshes.push(o); }); }
  /** id: '' = the clothes they came in. settle: gets things ready for drawing before they are seen. */
  async wear(id = '', settle = null) {
    const turn = ++this.turn; if (id === this.id) return; const { person, scene, bones, near } = this.body, spec = outfitOf(person, id); if (!spec) { this.off(); return; }
    if (spec.dye) { const next = dye(this.meshes, person, id), { u } = this.body.dirt?.() ?? {}; if (u) for (const m of new Set(next.map((d) => d.now))) soil(m, u); if (settle) await Promise.resolve(settle({ name: 'Dyed', traverse: (f) => next.forEach(({ o, now }) => f(Object.create(o, { material: { value: now } }))) })).catch(() => {}); if (turn !== this.turn) { forget(next); return; } this.off(turn); this.dyed = next; for (const d of next) { d.o.material = d.now; plain(d.was); plain(d.now); } this.clean(); this.id = id; return; }
    // one outfit, or pieces of several
    const slots = spec.mix ? Object.entries(spec.mix).filter(([, v]) => v) : [['top', id]], kept = [...new Set(slots.map(([, v]) => closet(person, v)))], [bumps, ...all] = await Promise.all([relief(), ...kept.map((k) => k.job)]); if (turn !== this.turn) return; for (const k of kept) k.worn++;   // so that nobody clears it away meanwhile
    const back = () => { for (const k of kept) k.worn--; }, of = Object.fromEntries(slots.map(([s, v]) => [s, all.find((o) => o.id === v)])), made = of.top; let list; try { list = spec.mix ? await calmly(compose(spec.mix, of), 5, 5) : made.parts.map((part) => ({ part })); await Promise.all(list.map(({ part }) => develop(part))); } catch (e) { back(); throw e; } if (turn !== this.turn) { back(); return; }
    const like = this.meshes.find((o) => o.isSkinnedMesh && o.skeleton.bones.includes(bones.head)), { skeleton } = like, at = new Map(skeleton.bones.map((b, i) => [flat(b.name), i])), light = this.meshes.map((o) => [o.material].flat()[0]).find((m) => m.isMeshStandardMaterial)?.envMapIntensity ?? 1, high = chinOf(skeleton, bones.head), dirt = this.body.dirt?.(), parts = [];
    const { fabric } = this.body, band = list.find(({ part }) => part.band)?.part.band, skirt = list.find(({ part }) => part.name === 'skirt')?.part; let hem = 9; if (skirt) { const { array } = skirt.attributes.position; for (let i = 1; i < array.length; i += 3) hem = Math.min(hem, array[i]); }
    for (const { part: p, position, index } of list) {
      const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(p.attributes)) g.setAttribute(k, a); g.setIndex(p.index); if (position) g.setAttribute('position', g.userData.position = new THREE.BufferAttribute(position, 3)); if (index) g.setIndex(g.userData.index = new THREE.BufferAttribute(index, 1)); g.boundingBox = p.box; g.boundingSphere = p.ball; const drape = p.grid ? new Drape(p.grid, like, () => this.body.manager) : p.on ? parts.find((o) => o.name === `Outfit ${p.on}`).userData.drape : null, map = p.joints.map((n) => { const i = at.get(flat(n)); if (i === undefined) throw new Error(`outfit ${id}: no joint ${n}`); return i; }); g.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from(p.joint, drape ? undefined : (j) => map[j]), 4));
      if (fabric?.ready) { let low = 9; if (band && (p.name === 'vest' || p.name === 'tee')) { const P = g.attributes.position.array; for (const i of g.index.array) low = Math.min(low, P[3 * i + 1]); } await calmly(fabric.lay(g, p.name, low < 9 && low > band.y - .05 ? band.y : 0), 5, 4); if (turn !== this.turn) { this.free(parts); back(); return; } }
      const m = new THREE.MeshStandardMaterial({ name: `Outfit ${p.name}`, map: p.map ?? null, normalMap: p.relief ? bumps[p.relief] : null, roughness: p.map ? 1 : p.rough, vertexColors: !p.map, envMapIntensity: light, side: THREE.DoubleSide }); if (p.name === 'skin' || p.skin) soft(m); else { cloth(m, p.map ? { tile: 1 / (p.scale * .030), hide: p.hide } : null); if (fabric?.ready) woven(m, fabric.u); } if (skirt && /^(under|legs|skin)$/.test(p.name)) beneath(m, hem); if (near) seeing(m, near, high); if (dirt?.u) soil(m, dirt.u);
      const o = new THREE.SkinnedMesh(g, m); o.name = m.name; o.userData.outfit = true; o.bind(drape?.skeleton ?? skeleton, like.bindMatrix); o.userData.drape = p.on ? null : drape; o.userData.bag = p.bag; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; parts.push(o);
    }
    const box = new THREE.Group(); box.name = 'Outfit'; box.userData.outfit = true; box.add(...parts); if (settle) { box.visible = false; scene.add(box); await Promise.resolve(settle(box)).catch(() => {}); if (turn !== this.turn) { box.removeFromParent(); this.free(parts); back(); return; } box.visible = true; } else scene.add(box);
    // ready: now all at once
    this.off(turn); this.worn = kept; this.box = box; this.parts = parts; this.id = id; this.bare(made.body); if (dirt !== this.body.dirt?.()) this.clean();
  }
  /** A bag on the back is put down where one sits. */
  carry(on) { for (const o of this.parts) if (o.userData.bag) o.visible = on; }
  /** Of the body below stays what one still sees. */
  bare(list) {
    this.list = list; const wait = new Map(); if (list) for (const p of list) { const k = p.mat + ' ' + p.n; wait.has(k) ? wait.get(k).push(p) : wait.set(k, [p]); }
    for (const o of this.meshes) { const p = list && wait.get([o.material].flat()[0].name + ' ' + whole(o).index?.count / 3)?.shift(); cover(o, 'outfit', p && !p.all ? { key: `outfit ${this.id}`, runs: p.runs } : null); }
  }
  /** Clothes that were in the closet while somebody got dirty get dirty now. */
  clean() { const u = this.body.dirt?.()?.u; if (u) for (const o of [...this.meshes, ...this.parts]) for (const m of [o.material].flat()) if (!soiled(m)) soil(m, u); }
  free(parts) { for (const o of parts) { const { userData: { position, index }, attributes: a } = o.geometry, g = new THREE.BufferGeometry(); if (position) g.setAttribute('position', position); if (index) g.setIndex(index); for (const k of ['skinIndex', 'swayTo', 'swayOut']) if (a[k]) { g.setAttribute(k, a[k]); o.geometry.deleteAttribute(k); } g.dispose(); o.material.dispose(); if (o.userData.drape) o.skeleton.dispose(); } }
  /** Back in what they came in. */
  off(turn = ++this.turn) { this.turn = turn; if (this.dyed) { for (const d of this.dyed) d.o.material = d.was; forget(this.dyed); this.dyed = null; this.clean(); } if (this.box) { this.box.removeFromParent(); this.free(this.parts); this.parts = []; this.box = null; this.bare(null); for (const k of this.worn) k.worn--; this.worn = null; } this.id = ''; }
  /** Does something while the person looks as they were loaded: a second body is copied from that. */
  aside(what) {
    const { box, list } = this, dyed = this.dyed ?? []; for (const d of dyed) d.o.material = d.was; if (box) { box.removeFromParent(); this.bare(null); }
    try { return what(); } finally { for (const d of dyed) d.o.material = d.now; if (box) { this.body.scene.add(box); this.bare(list); } }
  }
  drop() { this.turn++; if (this.box) this.bare(null); this.box?.removeFromParent(); this.free(this.parts); this.parts = []; if (this.worn) for (const k of this.worn) k.worn--; this.worn = this.box = null; }
}
/** Without what the room they are in mirrors in them (drive/diner.js, drive/shop.js): that comes back with the next picture. */
const plain = (m) => { const own = m.userData.own; m.envMap = null; if (own) { m.envMapIntensity = own[1]; delete m.userData.own; } };
const forget = (list) => { for (const m of new Set(list.map((d) => d.now))) m.dispose(); };
