// Going into the lake: rings on the water, drops that fly up and fall back, and drops that run off somebody who is soaked.
import * as THREE from 'three';
import { WATER } from './map.js';

const V = () => new THREE.Vector3(), rnd = (a = 1) => (Math.random() * 2 - 1) * a, MANY = 900, RINGS = 90, A = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(), S = V(), C = new THREE.Color();
const PARTS = [['leftFoot', .06], ['rightFoot', .06], ['leftLowerLeg', .06], ['rightLowerLeg', .06], ['leftHand', .04], ['rightHand', .04], ['hips', .15], ['chest', .15], ['head', .10]];

export class Splash {
  constructor(scene, map) {
    this.map = map; this.n = 0; this.d = new Float32Array(MANY * 8); const g = new THREE.IcosahedronGeometry(1, 1), m = new THREE.MeshStandardMaterial({ color: '#dcebf2', roughness: .06, transparent: true, opacity: .5, depthWrite: false, envMapIntensity: 1.6 }); m.name = 'water drops';
    this.mesh = new THREE.InstancedMesh(g, m, MANY); this.mesh.count = 0; this.mesh.setColorAt(0, C.setRGB(1, 1, 1)); this.mesh.name = 'Water in the air'; const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.fade = new THREE.InstancedBufferAttribute(new Float32Array(RINGS), 1); flat.setAttribute('fade', this.fade);
    const r = new THREE.MeshBasicMaterial({ color: '#cfe4ee', transparent: true, depthWrite: false, toneMapped: true }); r.name = 'water rings'; r.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float fade; varying float vF; varying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = fade; vP = position.xz * 2.;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vF; varying vec2 vP;').replace('#include <map_fragment>', '{ float d = length( vP ); float a = exp( - pow( ( d - .86 ) * 16., 2. ) ) + .45 * exp( - pow( ( d - .62 ) * 15., 2. ) ) + .2 * exp( - pow( ( d - .40 ) * 14., 2. ) ); diffuseColor.a = a * vF; }'); };
    this.flat = new THREE.InstancedMesh(flat, r, RINGS); this.flat.count = 0; this.flat.renderOrder = 3; this.flat.name = 'Rings on the lake'; for (const o of [this.mesh, this.flat]) { o.frustumCulled = false; o.raycast = () => {}; scene.add(o); } this.rings = []; this.people = new Map();
  }
  drop(x, y, z, vx, vy, vz, size, mud = 0) { if (this.n < MANY) this.d.set([x, y, z, vx, vy, vz, size, mud], this.n++ * 8); }
  ring(x, z, power) { if (this.rings.length >= RINGS) this.rings.shift(); this.rings.push({ x, z, t: 0, p: power, all: .9 + 1.1 * power }); }
  burst(x, z, vx, vz, power) { const many = Math.round(4 + 70 * power * power + 10 * power); for (let i = 0; i < many; i++) { const a = Math.random() * 6.283, o = (.25 + Math.random()) * (.5 + 1.5 * power); this.drop(x + Math.cos(a) * .08, WATER + .01, z + Math.sin(a) * .08, vx * .3 + Math.cos(a) * o, (.7 + 2.9 * power) * (.35 + .8 * Math.random()), vz * .3 + Math.sin(a) * o, .003 + .007 * Math.random() ** 2 * (.6 + power)); } }
  /** A person in or beside the water. node(name): the joint. */
  person(id, node, size, dt) {
    const hips = node('hips'), map = this.map; if (!hips || !(dt > 0) || map.course) return; const e = hips.matrixWorld.elements; if (WATER - map.terrain(e[12], e[14]) < -.5) { this.people.delete(id); return; } let s = this.people.get(id); const fresh = !s; if (!s) this.people.set(id, s = { was: PARTS.map(V), wake: 0, quiet: 0 }); s.wake -= dt; s.quiet -= dt;
    PARTS.forEach(([name, r], i) => { const n = node(name); if (!n) return; A.setFromMatrixPosition(n.matrixWorld); const w = s.was[i], vx = (A.x - w.x) / dt, vy = (A.y - w.y) / dt, vz = (A.z - w.z) / dt, was = w.y - r * size < WATER, now = A.y - r * size < WATER, speed = Math.hypot(vx, vy, vz); w.copy(A); if (fresh || speed > 40 || WATER - map.terrain(A.x, A.z) < .015) return;
      if (now && !was) { const big = r > .09 ? 1 : .42, hit = Math.min(1, speed / 3.6) * big; this.ring(A.x, A.z, .25 + .75 * hit); this.burst(A.x, A.z, vx, vz, hit); if (s.quiet < 0 || hit > .5) { s.quiet = .12; this.say?.(hit > .5 ? 'splash' : 'splosh', A, .35 + .65 * hit); } }
      else if (now && A.y + r * size > WATER && Math.hypot(vx, vz) > .35 && s.wake < 0) { s.wake = .16; this.ring(A.x, A.z, .25 + Math.min(.45, Math.hypot(vx, vz) * .16)); if (speed > 1.2) this.burst(A.x, A.z, vx, vz, Math.min(.3, speed * .08)); }
    });
  }
  /** Water runs off somebody wet: wet 0..1. */
  drip(node, wet, dt) { if (Math.random() > dt * 26 * wet) return; const names = ['leftHand', 'rightHand', 'leftLowerArm', 'rightLowerArm', 'hips', 'leftLowerLeg', 'rightLowerLeg', 'head'], n = node(names[Math.random() * names.length | 0]); if (!n) return; A.setFromMatrixPosition(n.matrixWorld); this.drop(A.x + rnd(.07), A.y - .03, A.z + rnd(.07), 0, 0, 0, .0018 + .0016 * Math.random()); }
  update(dt) {
    const { d, map } = this; for (let i = 0; i < this.n; i++) { const o = i * 8; d[o + 4] -= 9.81 * dt; for (let k = 0; k < 3; k++) d[o + k] += d[o + 3 + k] * dt; const floor = map.course ? -99 : map.height(d[o], d[o + 2]), y = Math.max(floor, WATER); if (d[o + 1] < y && d[o + 4] < 0) { if (y === WATER && Math.random() < .10) this.ring(d[o], d[o + 2], .06); this.n--; if (i < this.n) { d.copyWithin(o, this.n * 8, this.n * 8 + 8); i--; } continue; } const long = Math.min(2.2, 1 + Math.abs(d[o + 4]) * .16), r = d[o + 6]; this.mesh.setMatrixAt(i, M.compose(P.set(d[o], d[o + 1], d[o + 2]), Q.identity(), S.set(r / Math.sqrt(long), r * long, r / Math.sqrt(long)))); const m = d[o + 7]; this.mesh.setColorAt(i, C.setRGB(1 - .86 * m, 1 - .91 * m, 1 - .95 * m)); }
    this.mesh.count = this.n; if (this.n) this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true; this.rings = this.rings.filter((r) => (r.t += dt) < r.all); this.rings.forEach((r, i) => { const k = r.t / r.all, w = .10 + (.5 + 2.6 * r.p) * Math.sqrt(k); this.flat.setMatrixAt(i, M.compose(P.set(r.x, WATER + .006 + i * .00004, r.z), Q.identity(), S.set(w, 1, w))); this.fade.setX(i, (.10 + .34 * r.p) * (1 - k) ** 1.5); }); this.flat.count = this.rings.length; if (this.rings.length) this.flat.instanceMatrix.needsUpdate = this.fade.needsUpdate = true;
  }
}
