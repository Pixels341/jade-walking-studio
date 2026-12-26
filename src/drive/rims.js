// Wheels from the shop: puts another wheel under a car, colours it and draws a band on the tyres.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const NAMES = ['FL', 'FR', 'RL', 'RR'], MAIN = { convertible: 'rim', coupe: 'alloy', roadster: 'gunmetal', sedan: 'alloy', midship: 'alloy', gt: 'alloy', fins: 'chrome', shark: 'chrome', burgundy: 'paint', fastback: 'gunmetal', muscle: 'gunmetal', hatch: 'rimsilver', pod: 'cover' };
const COLOURS = { chrome: ['#dfe2e5', 1, .06, 0], '#9a9da2': ['#9a9da2', .95, .30, .3], '#0c0d0f': ['#0c0d0f', .3, .34, .8], '#e4e4e0': ['#e4e4e0', 0, .36, .8], '#b98a2e': ['#c49132', 1, .24, .2], '#7a4a26': ['#8a532b', 1, .30, .2] };
let set = null, job = null;
/** Fetches the wheels once. */
export function loadRims() {
  return job ??= (async () => { const bytes = await window.jadeAsset('wheels'), g = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), ''); const out = new Map(); g.scene.traverse((o) => { if (o.name.startsWith('rim_')) out.set(o.name.slice(4), o); }); return set = out; })().catch((e) => { job = null; throw e; });
}
export const rimsReady = () => !!set;

const cache = new WeakMap();
/** What stays when the wheel is swapped: tyre, tread, inside and brake. */
function rest(o, fit) {
  const name = o.material.name; if (/^(tyre|liner|white|hoverg|wirew)$/.test(name)) return o.geometry; const g = o.geometry; if (cache.has(g)) return cache.get(g);
  const p = g.attributes.position, ix = g.index?.array ?? Uint32Array.from({ length: p.count }, (_, i) => i), keep = [], brake = /^(steel|satin)$/.test(name); for (let i = 0; i < ix.length; i += 3) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { x += p.getX(ix[i + k]) / 3; y += p.getY(ix[i + k]) / 3; z += p.getZ(ix[i + k]) / 3; } if (Math.hypot(y, z) > fit.r0 + .008 || (brake && Math.abs(x) < fit.hw && x * fit.side < fit.hw - .10)) keep.push(ix[i], ix[i + 1], ix[i + 2]); }
  const n = keep.length ? new THREE.BufferGeometry() : null; if (n) { for (const [k, a] of Object.entries(g.attributes)) n.setAttribute(k, a); n.setIndex(keep); n.boundingSphere = g.boundingSphere?.clone() ?? null; } cache.set(g, n); return n;
}

export class Rims {
  constructor(view) {
    this.view = view; this.wheels = view.spec.saddle || view.spec.copter ? [] : NAMES.map((n, i) => {
      const node = view.part['wheel_' + n], side = i % 2 ? -1 : 1, was = []; let hw = 0, r0 = 9, R = 0; if (!node) return null; node.traverse((o) => { if (!o.isMesh) return; was.push({ o, g: o.geometry }); if (o.material.name !== 'tyre') return; const p = o.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const r = Math.hypot(p.getY(k), p.getZ(k)); hw = Math.max(hw, p.getX(k) * side); r0 = Math.min(r0, r); R = Math.max(R, r); } });
      return { node, side, was, fit: { side, hw: hw - .009, r0: r0 + .004, R } };
    }); this.now = 'original'; this.tyre = 'original';
  }
  /** look: see look.js; body: the paint of the car, for wheels in its colour. Returns false while the wheels are still being fetched. */
  set(look, body) {
    if (this.view.spec.saddle || this.view.spec.copter) return true;
    const own = this.view.spec.id, want = look?.wheel ?? 'original', rim = look?.rim ?? 'original', id = want === 'original' ? (rim === 'original' ? 'original' : own) : want === own && rim === 'original' ? 'original' : want; this.band(look?.tyre ?? 'original'); if (id !== 'original' && !set) return false; const key = [id, rim, id === 'original' ? '' : body?.uuid].join(); if (key === this.now) return true; this.now = key; this.clear(); if (id === 'original') return true;
    const from = set.get(id); if (!from) return true; const { r0, hw } = from.userData, made = this.made = new Map(), dress = (m) => { if (!made.has(m)) made.set(m, this.colour(m, id, rim, body)); return made.get(m); };
    for (const w of this.wheels) { if (!w) continue; for (const { o, g } of w.was) { const k = rest(o, { ...w.fit, r0: w.fit.r0 }); if (k) o.geometry = k; else o.visible = false; } const c = from.clone(true); c.position.set(0, 0, 0); c.rotation.set(0, w.side < 0 ? Math.PI : 0, 0); c.scale.set(w.fit.hw / hw, w.fit.r0 / r0, w.fit.r0 / r0); c.traverse((o) => { if (o.isMesh) { o.material = dress(o.material); o.castShadow = o.receiveShadow = true; } }); w.node.add(c); w.rim = c; }
    return true;
  }
  colour(m, id, rim, body) {
    const name = m.name.split('|')[0], main = id in MAIN ? name === MAIN[id] : name === 'face', bright = name === 'lip' || (name === 'chrome' && !main); if (name === 'paint' && rim === 'original') return this.like(body, m); if (!main && !(bright && rim === '#0c0d0f')) { const c = m.clone(); c.envMapIntensity = 1; return c; } if (rim === 'original') return m.clone(); if (rim === 'body') return this.like(body, m);
    const [c, metal, rough, coat] = COLOURS[rim] ?? [rim, .1, .32, 1], n = new THREE.MeshPhysicalMaterial({ color: c, metalness: metal, roughness: rough, clearcoat: coat, clearcoatRoughness: .05 }); n.name = m.name; n.side = m.side; return n;
  }
  /** The paint of the body without its design, which belongs to the body's shape. */
  like(body, m) { const n = new THREE.MeshPhysicalMaterial({ color: body?.color ?? m.color, metalness: Math.min(body?.metalness ?? 0, .8), roughness: Math.max(body?.roughness ?? .3, .2), clearcoat: body?.clearcoat ?? 1, clearcoatRoughness: body?.clearcoatRoughness ?? .05 }); n.name = 'rimbody'; n.side = m.side; return n; }
  /** White walls and coloured lines. */
  band(style) {
    if (style === this.tyre) return; this.tyre = style; this.rubber ??= this.wheels.flatMap((w) => (w ? w.was.filter(({ o }) => /^(tyre|white)$/.test(o.material.name)).map(({ o }) => ({ o, w, m: o.material })) : [])); this.strip?.forEach((m) => m.dispose()); this.strip = null; if (style === 'original') { for (const r of this.rubber) r.o.material = r.m; return; }
    const base = this.rubber.find((r) => r.m.name === 'tyre').m, [lo, hi, colour] = { black: [2, 2, '#000000'], white: [.16, .64, '#d9d6cc'], thin: [.40, .50, '#dedbd2'], red: [.40, .50, '#c4141b'], gold: [.40, .50, '#d79a22'] }[style], mats = new Map();
    for (const r of this.rubber) { const { side, fit } = r.w, k = side + fit.r0.toFixed(3) + fit.R.toFixed(3); if (!mats.has(k)) { const m = base.clone(); m.name = r.m.name; const u = { tBand: { value: new THREE.Vector4(fit.r0 + lo * (fit.R - fit.r0), fit.r0 + hi * (fit.R - fit.r0), side, 0) }, tInk: { value: new THREE.Color(colour) } }; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTyre;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTyre = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTyre; uniform vec4 tBand; uniform vec3 tInk;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n{ float r = length( vTyre.yz ), e = max( fwidth( r ), 1e-5 ), a = smoothstep( tBand.x - e, tBand.x + e, r ) * ( 1. - smoothstep( tBand.y - e, tBand.y + e, r ) ) * step( .02, vTyre.x * tBand.z ); diffuseColor.rgb = mix( diffuseColor.rgb, tInk, a ); roughnessFactor = mix( roughnessFactor, .55, a ); }'); }; m.customProgramCacheKey = () => 'jade-tyre'; mats.set(k, m); } r.o.material = mats.get(k); } this.strip = [...mats.values()];
  }
  clear() { for (const w of this.wheels) { if (!w) continue; for (const { o, g } of w.was) { o.geometry = g; o.visible = true; } w.rim?.removeFromParent(); w.rim = null; } this.made?.forEach((m) => m.dispose()); this.made = null; }
  dispose() { this.clear(); this.strip?.forEach((m) => m.dispose()); }
}
/** A small photograph of every wheel. */
export function portraits(renderer, env, n = 112) {
  const out = new Map(); if (!set) return out; const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 9), rt = new THREE.WebGLRenderTarget(n, n, { samples: 4, type: THREE.UnsignedByteType }), was = renderer.getRenderTarget(), px = new Uint8Array(n * n * 4), c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), tone = renderer.toneMapping, clear = renderer.getClearAlpha(); scene.environment = env; scene.environmentIntensity = 1.5; const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(4, 5, 3); scene.add(sun); cam.position.set(4, .7, .9); cam.lookAt(0, 0, 0); renderer.toneMapping = THREE.NoToneMapping; renderer.setClearAlpha(0);
  for (const [id, node] of set) { const o = node.clone(true); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(.92 / node.userData.r0); o.traverse((m) => { if (m.isMesh && m.material.name.startsWith('paint')) m.material = Object.assign(m.material.clone(), { color: new THREE.Color('#5c0a1e') }); }); scene.add(o); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, n, n, px); scene.remove(o); const d = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = ((n - 1 - y) * n + x) * 4, j = (y * n + x) * 4, a = px[i + 3] / 255; for (let k = 0; k < 3; k++) { const v = a ? Math.min(1, px[i + k] / 255 / a) : 0; d.data[j + k] = 255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055); } d.data[j + 3] = px[i + 3]; } g.putImageData(d, 0, 0); out.set(id, c.toDataURL('image/png')); }
  renderer.setRenderTarget(was); renderer.toneMapping = tone; renderer.setClearAlpha(clear); rt.dispose(); return out;
}
