// How the water of the hose looks: the stream, the fine mist where it hits, and the wet ground.
import * as THREE from 'three';
import { along } from './rope.js';

/** How bright it is outside, for what has no light of its own: 1 by day, nearly 0 at night. */
export const SHADE = { value: 1 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(), S = V(), NOISE = 'float wh( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); } float wn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( wh( i ), wh( i + vec2( 1, 0 ) ), f.x ), mix( wh( i + vec2( 0, 1 ) ), wh( i + vec2( 1, 1 ) ), f.x ), f.y ); }';
const RINGS = 34, SIDES = 12;

/** The stream from the gun: a tube that gets wider, falls a little, and tears into drops. */
export class Stream {
  constructor() {
    const g = this.g = new THREE.BufferGeometry(), idx = [], n = RINGS * (SIDES + 1); for (const [k, s] of [['position', 3], ['normal', 3], ['flow', 3]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage)); for (let i = 0; i < RINGS - 1; i++) for (let k = 0; k < SIDES; k++) { const a = i * (SIDES + 1) + k; idx.push(a, a + 1, a + SIDES + 1, a + 1, a + SIDES + 2, a + SIDES + 1); } g.setIndex(idx);
    this.u = { time: { value: 0 }, much: { value: 0 }, wide: { value: 0 } }; const m = new THREE.MeshStandardMaterial({ color: '#f1f7fb', roughness: .22, transparent: true, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.5 }); m.name = 'water stream'; m.forceSinglePass = true;
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { wTime: this.u.time, wMuch: this.u.much, wWide: this.u.wide }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 flow; varying vec3 vFlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlow = flow;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vFlow; uniform float wTime, wMuch, wWide; ${NOISE}`).replace('#include <map_fragment>', `{
      float s = vFlow.y, a = vFlow.x, run = s * 1.0 - wTime; float n1 = wn( vec2( a * 6., run * 3.2 ) ), n2 = wn( vec2( a * 15. + 3., run * 9. ) ), n3 = wn( vec2( a * 34. + 9., run * 24. ) ), torn = mix( smoothstep( .15, 4.2, s ), smoothstep( .05, 1.2, s ), wWide );
      float body = mix( .72 + .28 * n2, smoothstep( .40, .72, n1 * .40 + n2 * .36 + n3 * .30 ), torn ), face = abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) ); body *= mix( .45 + .55 * face, smoothstep( .1, .95, face ), max( torn, wWide ) );
      diffuseColor.a = clamp( body * mix( .95, .55, max( torn * .5, wWide ) ) * wMuch * vFlow.z, 0., .9 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 1. ), n3 * .5 ); }`); };
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'Water from the hose'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.raycast = () => {}; this.mesh.renderOrder = 4;
  }
  /** The way of the water: from, direction, speed, how far it gets, wide 0..1, and whether it ends at something. */
  set(from, dir, speed, far, wide, ends) {
    const { position: p, normal: n, flow: f } = this.g.attributes, at = {}, a = V(), b = V(), t = V(), next = {}; this.speed = speed; this.u.wide.value = wide; far += ends ? .05 : 0; for (let i = 0; i < RINGS; i++) {
      const k = i / (RINGS - 1), s = far * k ** 1.35, r = .0062 + s * (.0085 + .135 * wide) + (ends ? .018 * Math.exp(-(far - s) * 30) : 0); along(from, dir, speed, s, at); along(from, dir, speed, s + .02, next); t.set(next.x - at.x, next.y - at.y, next.z - at.z).normalize(); a.set(t.z, 0, -t.x).normalize(); if (!(a.lengthSq() > .1)) a.set(1, 0, 0); b.crossVectors(t, a); const fade = (ends ? 1 : 1 - k ** 3) * (1 - .55 * wide * k);
      for (let j = 0; j <= SIDES; j++) { const w = j / SIDES * 6.28319, c = Math.cos(w), q = Math.sin(w), o = i * (SIDES + 1) + j, x = a.x * c + b.x * q, y = a.y * c + b.y * q, z = a.z * c + b.z * q; n.setXYZ(o, x, y, z); p.setXYZ(o, at.x + x * r, at.y + y * r, at.z + z * r); f.setXYZ(o, Math.abs(j / SIDES * 2 - 1), s, fade); } }
    p.needsUpdate = n.needsUpdate = f.needsUpdate = true; this.mesh.visible = true;
  }
  fade() {}
  update(dt, much) { this.u.much.value = much; this.u.time.value = (this.u.time.value + dt * (this.speed ?? 20) * .62) % 4096; }
}

const PUFFS = 90;
/** Fine spray that hangs in the air for a moment. */
export class Mist {
  constructor() {
    this.list = []; const g = new THREE.PlaneGeometry(1, 1); this.look = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 2), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('look', this.look);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { shade: SHADE }, vertexShader: 'attribute vec2 look; varying vec2 vP, vL; void main() { vP = position.xy * 2.; vL = look; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1. ); }', fragmentShader: `varying vec2 vP, vL; uniform float shade; ${NOISE} void main() { float d = length( vP ), n = wn( vP * 2.2 + vL.y * 37. ) * .6 + wn( vP * 5. + vL.y * 11. ) * .4, a = smoothstep( 1., .1, d ) * smoothstep( .15, .85, n + .25 * ( 1. - d ) ); gl_FragColor = vec4( vec3( .78, .86, .97 ) * ( .03 + .97 * shade ), a * vL.x ); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }); m.name = 'mist';
    this.mesh = new THREE.InstancedMesh(g, m, PUFFS); this.mesh.name = 'Mist'; this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.raycast = () => {}; this.mesh.renderOrder = 5;
  }
  add(x, y, z, vx, vy, vz, size) { if (this.list.length >= PUFFS) return; this.list.push({ x, y, z, vx, vy, vz, size: size * (.7 + .6 * Math.random()), t: 0, all: .45 + .5 * Math.random(), seed: Math.random() }); }
  update(dt, camera) {
    if (!this.list.length && !this.mesh.count) return; const slow = Math.exp(-dt * 3.4); this.list = this.list.filter((p) => (p.t += dt) < p.all); this.list.forEach((p, i) => { p.vx *= slow; p.vy = p.vy * slow - .5 * dt; p.vz *= slow; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const k = p.t / p.all, s = p.size * (.7 + 2.1 * Math.sqrt(k)); this.mesh.setMatrixAt(i, M.compose(P.set(p.x, p.y, p.z), camera.quaternion, S.set(s, s, 1))); this.look.setXY(i, .34 * Math.min(1, k * 7) * (1 - k) ** 1.3, p.seed); }); this.mesh.count = this.list.length; this.mesh.instanceMatrix.needsUpdate = this.look.needsUpdate = true;
  }
}

const SPOTS = 200, APART = .42;
/** Dark, shiny patches on the ground that dry again. */
export class Wet {
  constructor(map) {
    this.map = map; this.list = []; this.cells = new Map(); const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.look = new THREE.InstancedBufferAttribute(new Float32Array(SPOTS * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('look', this.look);
    const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .10, transparent: true, depthWrite: false, envMapIntensity: .9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4 }); m.name = 'wet ground';
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 look; varying vec3 vLook; varying vec2 vAt, vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLook = look; vAt = position.xz * 2.; vOn = ( instanceMatrix * vec4( position, 1. ) ).xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vLook; varying vec2 vAt, vOn; ${NOISE}`).replace('#include <map_fragment>', '{ float d = length( vAt ), n = wn( vOn * 5. ) * .55 + wn( vOn * 17. ) * .30 + wn( vOn * 60. ) * .15, a = smoothstep( .0, .42, vLook.x * 1.30 - d - ( n - .5 ) * .85 ); diffuseColor = vec4( mix( vec3( .006, .0065, .0075 ), vec3( .050, .030, .017 ), clamp( vLook.y * ( .6 + .8 * n ), 0., 1. ) ), a * .44 ); }').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( .34, .07, smoothstep( .3, .9, vLook.x ) );'); };
    this.mesh = new THREE.InstancedMesh(g, m, SPOTS); this.mesh.name = 'Wet ground'; this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.raycast = () => {}; this.mesh.renderOrder = 2;
  }
  key(x, z) { return Math.round(x / APART) + ':' + Math.round(z / APART); }
  /** Water on the ground. much: how much of it, mud 0..1. */
  add(x, z, much, mud) {
    const k = this.key(x, z); let s = this.cells.get(k); if (!s) { const { map } = this, e = .3, a = map.height(x + e, z) - map.height(x - e, z), b = map.height(x, z + e) - map.height(x, z - e); if (map.terrain(x, z) < -1.5) return; if (this.list.length >= SPOTS) { let least = 0; for (let i = 1; i < this.list.length; i++) if (this.list[i].n < this.list[least].n) least = i; this.cells.delete(this.list[least].k); this.list.splice(least, 1); } s = { k, x: (Math.round(x / APART) + (Math.random() - .5) * .5) * APART, z: (Math.round(z / APART) + (Math.random() - .5) * .5) * APART, n: .12, mud: 0, q: new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(-a, 2 * e, -b).normalize()) }; s.y = map.height(s.x, s.z) + .006 + Math.random() * .003; this.list.push(s); this.cells.set(k, s); }
    s.n = Math.min(1, s.n + much); s.mud += (mud - s.mud) * Math.min(1, much * (mud > s.mud ? 3 : .7)); this.changed = true;
  }
  update(dt) {
    this.wait = (this.wait ?? 0) + dt; if (!this.list.length && !this.mesh.count) return; if (!this.changed && this.wait < .12) return; const step = this.wait; this.wait = 0; this.changed = false; this.list = this.list.filter((s) => { s.n -= step / 95; if (s.n > .03) return true; this.cells.delete(s.k); return false; });
    this.list.forEach((s, i) => { const w = 1.15; this.mesh.setMatrixAt(i, M.compose(P.set(s.x, s.y, s.z), s.q, S.set(w, 1, w))); this.look.setXYZ(i, s.n, s.mud, 0); }); this.mesh.count = this.list.length; this.mesh.instanceMatrix.needsUpdate = this.look.needsUpdate = true;
  }
  clear() { this.list = []; this.cells.clear(); this.mesh.count = 0; }
}
