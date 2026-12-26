// The models: both guns with their moving parts, and what stands on the shooting range.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GUNS } from './hold.js';

let set = null, job = null;
/** Fetches the models once. */
export function loadKit() {
  return job ??= (async () => { const bytes = await window.jadeAsset('guns'), g = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), ''), out = new Map(); for (const o of [...g.scene.children]) { o.removeFromParent(); o.position.set(0, 0, 0); out.set(o.name, o); o.traverse((m) => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; if (m.material.name === 'lensr') m.material.opacity = .10; if (m.material.transparent || m.material.opacity < 1) { m.castShadow = false; m.material.transparent = true; m.material.depthWrite = false; m.material.forceSinglePass = true; } }); } return set = out; })().catch((e) => { job = null; throw e; });
}
export const kitReady = () => !!set;
export const piece = (name) => set.get(name).clone(true);
/** The shapes of a model in one, with a material for each part; for things there are many of. */
export function shape(name) { const o = set.get(name), out = []; o.updateMatrixWorld(true); o.traverse((m) => { if (m.isMesh) out.push([m.geometry, m.material]); }); return out; }

const FAR = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .52, metalness: .38 }), flats = new Map(); FAR.name = 'far';
/** Several things as one single mesh with the colours painted on: what is drawn of them from some metres on. */
export function flat(key, parts) {
  if (!flats.has(key)) { const list = []; for (const o of parts()) { o.updateMatrixWorld(true); o.traverse((m) => { if (!m.isMesh || m.material.transparent) return; const g = new THREE.BufferGeometry(), s = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, n = s.attributes.position.count, c = m.material.color, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3); for (const a of ['position', 'normal']) g.setAttribute(a, new THREE.BufferAttribute(new Float32Array(n * 3), 3).copyArray(Float32Array.from({ length: n * 3 }, (_, i) => s.attributes[a].getComponent(Math.floor(i / 3), i % 3)))); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.applyMatrix4(m.matrixWorld); list.push(g); }); } flats.set(key, mergeGeometries(list)); }
  const m = new THREE.Mesh(flats.get(key), FAR); m.castShadow = m.receiveShadow = true; m.raycast = () => {}; return m;
}

/** One gun: `root` is placed by the hand; slide, trigger and magazine move in it. */
export class Gun {
  constructor(id) {
    this.id = id; this.spec = GUNS[id]; this.root = new THREE.Group(); this.root.name = this.spec.name; this.root.matrixAutoUpdate = false; this.fine = new THREE.Group(); this.root.add(this.fine); const add = (n) => { const o = set.has(`${id}_${n}`) ? piece(`${id}_${n}`) : null; if (o) this.fine.add(o); return o; };
    this.body = add('body'); this.slide = add('slide') ?? add('bolt'); this.trigger = add('trigger'); this.mag = add('mag'); this.glass = add('glass'); if (this.spec.melee) this.mag = null; this.pivot = id === 'nightjar' ? [.031, .037] : [.040, .030]; this.back = 0; this.root.visible = false;
    if (this.glass && !this.spec.scope) { const dot = new THREE.Mesh(new THREE.CircleGeometry(.0011, 12), new THREE.MeshBasicMaterial({ color: '#ff3b30', toneMapped: false })); dot.position.set(0, .137, .0175); dot.rotation.y = Math.PI; this.fine.add(dot); }
  }
  /** From some metres on the gun is one piece. */
  simple(on) { if (on === !this.fine.visible) return; if (on) this.root.add(this.far ??= flat(this.id, () => ['body', 'slide', 'bolt', 'trigger', 'mag'].filter((n) => set.has(`${this.id}_${n}`)).map((n) => piece(`${this.id}_${n}`)))); this.fine.visible = !on; if (this.far) this.far.visible = on; }
  /** back: 0..1 how far the slide is open, pull: 0..1 trigger. mag: from the hold. lift: how far the handle of a bolt is up. */
  move(back, pull, mag, lift = 0) { const { slide, trigger } = this; if (slide) { slide.position.z = -this.spec.back * back; if (this.spec.bolt) { const a = -lift * this.spec.bolt.turn, h = this.spec.bolt.axis; slide.rotation.z = a; slide.position.x = h * Math.sin(a); slide.position.y = h * (1 - Math.cos(a)); } } if (trigger) { const a = .24 * pull, [y, z] = this.pivot, c = Math.cos(a), s = Math.sin(a); trigger.rotation.x = a; trigger.position.set(0, y - (y * c - z * s), z - (y * s + z * c)); } if (mag && this.mag) { this.mag.visible = mag.seen; this.mag.position.copy(mag.at); } }
  dispose() { this.root.removeFromParent(); }
}
