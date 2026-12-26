// Reads the outfits made by wear/pack.py: the pieces, their pictures, and what of the body is still seen under them.
import * as THREE from 'three';
import { calmly } from '../calm.js';

const KEEP = 3, closets = new Map(), rest = 20;   // what was worn last is kept
/** Outfits that nobody wears any more go, the oldest first. */
function tidy() { for (const [key, e] of closets) { if (closets.size <= KEEP) return; if (e.worn > 0 || !e.made) continue; for (const p of e.made.parts) { const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(p.attributes)) g.setAttribute(k, a); g.setIndex(p.index); g.dispose(); if (p.map) { p.map.dispose(); p.map.image.close?.(); } } closets.delete(key); } }
export function closet(person, id) {
  const key = `${person}-${id}`; let e = closets.get(key); if (e) { closets.delete(key); closets.set(key, e); return e; } e = { worn: 0, made: null }; closets.set(key, e); e.job = window.jadeAsset('outfit-' + key).then((b) => calmly(unpackOutfit(b))).then((o) => { e.made = o; setTimeout(tidy, rest); return o; }); e.job.catch(() => closets.delete(key)); return e;
}
/** The picture of a piece, made when somebody really wears it. */
export function develop(p) { return p.picture ? p.job ??= picture(p.picture, true).then((t) => { p.map = t; }).catch((e) => { p.job = null; throw e; }) : null; }
let bumps = null;
/** The relief of every garment, once for all outfits. */
export function relief() { return bumps ??= window.jadeAsset('outfit-relief').then(async (b) => { const { head, part } = open(b), out = {}; await Promise.all(Object.entries(head).map(async ([k, l]) => { out[k] = await picture(part(Uint8Array, l), false); })); return out; }).catch((e) => { bumps = null; throw e; }); }
async function picture(bytes, colour) {
  const blob = new Blob([bytes], { type: 'image/webp' }); let im = null; for (let n = 0; !im; n++) try { im = await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) { if (n > 2) throw e; await new Promise((r) => setTimeout(r, 200)); }
  const t = new THREE.Texture(im); t.flipY = false; t.premultiplyAlpha = false; t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t;
}
function open(bytes) { const b = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), n = new Uint32Array(b, 0, 1)[0], at = 4 + n; return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), part: (T, [o, l]) => new T(b, at + o, l) }; }
/** A little at a time; three.js only holds the numbers here, so it can be tested without a screen. */
export function* unpackOutfit(bytes) {
  const { head, part } = open(bytes), parts = [], body = head.body.map((p) => (p.all ? p : { ...p, runs: part(Uint32Array, p.runs) }));
  for (const m of head.meshes) {
    const { n } = m, at = part(Uint16Array, m.position), P = new Float32Array(3 * n), turn = part(Int8Array, m.normal), N = new Int8Array(4 * n); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { P[3 * i + k] = m.lo[k] + at[3 * i + k] * m.step[k]; N[4 * i + k] = turn[3 * i + k]; } if (i % 8000 === 7999) yield; }
    const attributes = { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(N, 4, true), skinWeight: new THREE.BufferAttribute(part(Uint8Array, m.weight), 4, true) }; if (m.uv) attributes.uv = new THREE.BufferAttribute(part(Uint16Array, m.uv), 2, true); if (m.color) { const c = part(Uint8Array, m.color); attributes.color = new THREE.BufferAttribute(Uint16Array.from(c, (v) => Math.round((v / 255) ** 2 * 65535)), 3, true); }
    const box = new THREE.Box3(new THREE.Vector3(...m.lo), new THREE.Vector3(...m.lo.map((v, k) => v + 65535 * m.step[k]))); parts.push({ name: m.name, cloth: m.cloth, relief: m.relief, scale: m.scale, rough: m.rough ?? .9, hide: m.hide ?? 0, skin: !!m.skin, on: m.on ?? null, bag: !!m.bag, grid: m.grid ? { ...m.grid, at: part(Float32Array, m.grid.at), wide: part(Float32Array, m.grid.wide), joint: part(Uint8Array, m.grid.joint), weight: part(Uint8Array, m.grid.weight) } : null, joints: m.joints, joint: part(Uint8Array, m.joint), attributes, index: new THREE.BufferAttribute(part(m.wide ? Uint32Array : Uint16Array, m.index), 1), picture: m.picture ? part(Uint8Array, m.picture) : null, rest: m.rest ? part(m.wide ? Uint32Array : Uint16Array, m.rest) : null, loose: m.loose ? { at: part(Uint32Array, m.loose.at), by: part(Int16Array, m.loose.by) } : null, band: m.band ?? null, box, ball: box.getBoundingSphere(new THREE.Sphere()) }); yield;
  }
  return { person: head.person, id: head.id, fit: head.fit, body, parts };
}
