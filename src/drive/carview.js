// What you see of one car: body, wheels, doors, instruments, lamps, headlight beam and smoke.
import * as THREE from 'three';
import { clamp, mix } from './map.js';
import { WHEEL_TURN } from './seat.js';
import { CARS } from './cars.js';
import { lean } from '../prune.js';
import { Dash, Pod, engine } from './dash.js';
import { Puffs } from './puffs.js';
import { Controls, fresh } from './controls.js';
import { wheelAt } from './flight.js';
import { Coat } from './coat.js';
import { Rims, loadRims } from './rims.js';
import { Mire } from './mire.js';
import { Glow } from './glow.js';
import { Puddle } from './puddle.js';
import { Parts } from './parts.js';
import { Plates } from './plates.js';
import { SIDES, halves, swing } from './gates.js';
import { Rotor } from './rotor.js';
import { Cockpit } from './cockpit.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PIVOT = .32, PARTS = /^(body|interior|windscreen|steering|lever|needle_[a-z]+|door_[LR]|hind_[LR]|gate_[LR]|stand|wheel_..|caliper_..)$/, LAMPS = /^((led|ledred|amber|seq[abc])_[LR]|red|reverse|projector|hoverg|tailglow)$/, WHEELS = ['FL', 'FR', 'RL', 'RR'];
let glowTexture, beamTexture;
function glowMap() { if (glowTexture) return glowTexture; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), a = g.createRadialGradient(64, 64, 0, 64, 64, 64); a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(.10, 'rgba(255,255,255,.62)'); a.addColorStop(.32, 'rgba(255,255,255,.15)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); return glowTexture = new THREE.CanvasTexture(c); }
let shadeTexture;
function shadeMap() { if (shadeTexture) return shadeTexture; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), a = g.createRadialGradient(32, 32, 2, 32, 32, 32); a.addColorStop(0, 'rgba(0,0,0,1)'); a.addColorStop(.5, 'rgba(0,0,0,.72)'); a.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = a; g.fillRect(0, 0, 64, 64); return shadeTexture = new THREE.CanvasTexture(c); }
const sorted = new WeakMap();
/** Fixed glass is one piece in the models: this puts the windscreen first and the other windows after it, so they can differ. */
function split(o, view) {
  const g = o.geometry; if (sorted.has(g)) return sorted.get(g); const p = g.attributes.position, ix = g.index?.array ?? Uint32Array.from({ length: p.count }, (_, i) => i), a = [], b = [], m = view.body.matrixWorld.clone().invert().multiply(o.matrixWorld), v = [V(), V(), V()], from = view.spec.eye[2] + .16;
  for (let i = 0; i < ix.length; i += 3) { for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, ix[i + k]).applyMatrix4(m); const z = (v[0].z + v[1].z + v[2].z) / 3, n = v[1].sub(v[0]).cross(v[2].sub(v[0])).normalize(); (z > from && Math.abs(n.x) < .74 ? a : b).push(ix[i], ix[i + 1], ix[i + 2]); }
  const n = new THREE.BufferGeometry(); for (const [k, x] of Object.entries(g.attributes)) n.setAttribute(k, x); n.setIndex([...a, ...b]); n.addGroup(0, a.length, 0); n.addGroup(a.length, b.length, 1); sorted.set(g, n); return n;
}
const BEAM = { angle: .88, x: .70, y: 1.12, z: 2.36, dip: .30 };
/** Low-beam pattern of one lamp: spreads wide right from the bumper, reaches about 45 m, soft at the sides, cut off just below level. */
function beamMap() {
  if (beamTexture) return beamTexture; const n = 512, d = new Uint8Array(n * n * 4), half = Math.tan(BEAM.angle), soft = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i / (n - 1) * 2 - 1) * half, y = (j / (n - 1) * 2 - 1) * half, fall = Math.cos(BEAM.dip) * -y + Math.sin(BEAM.dip), ahead = Math.cos(BEAM.dip) + Math.sin(BEAM.dip) * y, down = Math.atan2(fall, Math.hypot(ahead, x)), side = Math.abs(Math.atan2(x, ahead));
    const reach = down > .004 ? BEAM.y / Math.tan(down) : 300, even = .005 + Math.min(1, (reach / 27) ** 1.85), cut = soft((down - .010) / .016), spread = .24 * soft((1.02 - side) / .75) + .76 * Math.exp(-((side / .20) ** 2)), rim = soft((1 - Math.hypot(x, y) / half) * 3.2);
    const v = 255 * clamp(even * cut * spread * rim, 0, 1) ** (1 / 2.2); d.set([v, v * .988, v * .955, 255], (j * n + i) * 4);
  }
  const t = beamTexture = new THREE.DataTexture(d, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
/** The pair of beams of one car. Also used, switched off, to keep a place for the second player's lamps. */
export function beams({ x, z } = BEAM) {
  return [1, -1].map((s) => { const b = new THREE.SpotLight(0xfff6e8, 0, 120, BEAM.angle, 0, 1.2); b.map = beamMap(); b.position.set(s * x, BEAM.y, z); b.target.position.set(s * x, BEAM.y - 10 * Math.tan(BEAM.dip), z + 10); return b; });
}
/** Faint light hanging in the night air in front of a lamp. */
function shaft() {
  const g = new THREE.CylinderGeometry(2.1, .055, 9.5, 40, 1, true); g.translate(0, 4.75, 0); g.rotateX(Math.PI / 2); g.scale(1.15, .42, 1); g.rotateX(.045); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { power: { value: 0 } },
    vertexShader: 'varying float t;varying vec3 n,e;void main(){vec4 p=modelViewMatrix*vec4(position,1.);t=position.z/9.5;n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying float t;varying vec3 n,e;uniform float power;void main(){float k=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(vec3(1.,.97,.90)*power*pow(1.-clamp(t,0.,1.),2.4)*k*k,1.);\n#include <colorspace_fragment>\n}' })); m.renderOrder = 4; m.visible = false; return m;
}

const cleared = new WeakMap();   // the insides without their shift knob: one copy for every car of a kind
const LIT = new Map();   // where the lamps of each kind of car sit: found once
export class CarView {
  constructor(source, map, { spec = CARS[0], live = false, soiled = false } = {}) {
    this.map = map; this.spec = spec; const root = this.root = lean(new THREE.Group()), body = this.body = new THREE.Group(); root.name = 'Car'; root.add(body); this.part = {}; const named = [], loose = [];
    source.traverse((o) => { if (PARTS.test(o.name)) named.push(o); else if (o.userData.kind) loose.push(o); }); for (const o of named) { this.part[o.name] = o; (/^(wheel|caliper)/.test(o.name) ? root : body).add(o); }
    const own = new Map(); this.lamp = {};
    for (const [name, p] of [...Object.entries(this.part), ...loose.filter((o) => o.userData.kind === 'popup').map((o) => ['popup', o])]) p.traverse((o) => {
      if (!o.isMesh) return; const m = o.material; o.receiveShadow = true; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); o.castShadow = !m.transparent && !name.startsWith('needle') && o.geometry.boundingSphere.radius * o.getWorldScale(new THREE.Vector3()).x > .13;
      if (m.transparent) { m.depthWrite = false; m.side = THREE.DoubleSide; }
      if (/^(leather|perf|suede|carpet|plastic|fabric|rubber|satin|gloss|pinline|keys|carbon|speaker|button|belt|grey)/.test(m.name) && name !== 'body') m.envMapIntensity = .75;
      const lamp = LAMPS.test(m.name) && (m.name !== 'red' || name === 'body' || name.startsWith('gate')); if (!lamp) return;
      const key = m.name; if (!own.has(key)) { const c = m.clone(); own.set(key, c); this.lamp[m.name] = c; c.emissiveIntensity = 0; c.emissive.setRGB(...(/red|tail/.test(m.name) ? [1, .012, .006] : /^seq/.test(m.name) ? [1, .065, .016] : /amber/.test(m.name) ? [1, .34, .02] : m.name === 'hoverg' ? [.74, .86, .05] : [1, .97, .90])); } o.material = own.get(key);
    });
    this.struts = {}; for (const o of loose) if (o.userData.kind === 'strut') { this.struts[o.name.slice(8)] = o; o.userData.from = o.position.clone(); o.visible = false; root.add(o); o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); }
    const turning = loose.filter((o) => o.userData.kind === 'rotor'); if (turning.length) this.rotor = new Rotor(this, turning); this.controls = new Controls(loose.filter((o) => !['strut', 'rotor'].includes(o.userData.kind)), this.part, body, spec); this.state = fresh(spec); this.rest = Object.fromEntries(WHEELS.map((n) => [n, [this.part['wheel_' + n].position.x, spec.radius]]));
    this.wheelAngle = 0; this.tilt = 0; this.axles = spec.bike ? [this.part.wheel_FL, this.part.wheel_RL].map((o) => o.position.clone()) : null; this.open = this.open2 = this.back = this.backTo = 0; this.hind = { L: 0, R: 0 }; this.hindTo = { L: 0, R: 0 }; if (spec.auto) { this.goal = [0, 0]; this.pace = [0, 0]; } this.rpm = spec.engine.idle; this.gear = 1; this.blink = 0; this.due = (spec.pipes ?? [spec.exhaust[0], -spec.exhaust[0]]).map(() => 0); this.level = { head: 0, brake: 0, reverse: 0, left: 0, right: 0 };
    if (live) this.live();
    // glows sit on the real lamps
    const ray = new THREE.Raycaster(), skin = []; root.updateMatrixWorld(true); this.part.body?.traverse((o) => o.isMesh && skin.push(o)); if (spec.saddle) this.part.steering?.traverse((o) => o.isMesh && skin.push(o)); for (const k of ['gate_L', 'gate_R']) this.part[k]?.traverse((o) => o.isMesh && skin.push(o)); const pod = this.controls.byId.get('popup'), raise = (v) => pod?.node.quaternion.setFromAxisAngle(pod.axis, pod.amount * v); if (pod) { raise(1); pod.node.traverse((o) => o.isMesh && skin.push(o)); root.updateMatrixWorld(true); } const surface = (x, y, dir) => { const key = [spec.id, x, y, dir].join(); if (!LIT.has(key)) { ray.set(V(x, y, dir * 5), V(0, 0, -dir)); LIT.set(key, ray.intersectObjects(skin, false)[0]?.point.z ?? dir * (spec.half[1] - .1)); } return LIT.get(key); };
    this.glows = []; const glow = (kind, x, y, dir, colour, size) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), color: colour, blending: THREE.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false })); s.position.set(x, y, surface(x, y, dir) + dir * .035); s.scale.setScalar(size); s.visible = false; body.add(s); if (pod && kind === 'head') pod.node.attach(s); const gate = dir < 0 && x && y > .62 ? this.part['gate_' + (x > 0 ? 'L' : 'R')] : null; gate?.attach(s); this.glows.push({ s, kind, dir, size, gate }); };
    const tint = { head: 0xf4f7ff, brake: 0xff1a0c, reverse: 0xffffff, front: 0xff8a12, rear: spec.rearSignal === 'red' ? 0xff2a10 : 0xff8a12 };
    for (const [kind, x, y, dir, size] of spec.glows) for (const s of x ? [1, -1] : [1]) { const side = s > 0 ? 'left' : 'right'; glow(kind === 'front' ? side : kind === 'rear' ? side + 'Rear' : kind, s * x, y, dir, tint[kind], size); }
    this.beams = beams(spec.beam); for (const b of this.beams) body.add(b, b.target); this.shafts = [1, -1].map((k) => { const m = shaft(); m.position.set(k * spec.shaft[0], spec.shaft[1], surface(k * spec.shaft[0], spec.shaft[1], 1) - .01); body.add(m); return m; }); raise(0); root.updateMatrixWorld(true); this.coat = new Coat(this); this.rims = new Rims(this); this.parts = new Parts(this); this.plates = new Plates(this); this.panes = []; root.traverse((o) => { if (o.isMesh && /^t?glass/.test(o.material.name) && o.parent?.name !== 'interior' && o.name !== 'interior') this.panes.push({ o, m: o.material, g: o.geometry }); }); this.mire = soiled ? new Mire(this) : null;
    this.puffs = new Puffs(150); if (spec.flies) this.fliers();
  }
  /** Glow of the folded wheels, their light on the ground, and the soft shadow that shows where the car is over the ground. */
  fliers() {
    const sprite = (colour) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), color: colour, blending: THREE.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false })); s.visible = false; this.root.add(s); return s; };
    const flat = (o) => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: glowMap(), transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, ...o })); m.visible = false; m.frustumCulled = false; this.puffs.points.add(m); return m; };
    this.hover = { hubs: WHEELS.map(() => sprite(0xd8ff3a)), arches: WHEELS.map(() => sprite(0x7a2cff)), pool: flat({ color: 0x8a5cff, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }), shade: flat({ color: 0x000000 }) };
    // the glow picture is white on clear, so the shadow uses only its softness
    this.hover.shade.material.map = shadeMap();
  }
  knobs() { const l = [], s = new THREE.Vector3(); for (const c of this.controls.all) c.node.traverse((o) => { if (o.isMesh && o.visible && o.geometry.boundingSphere.radius * o.getWorldScale(s).x < .045) l.push(o); }); return l; }
  /** Switches the instruments and the map screen on. */
  live() { this.dash ??= this.spec.saddle ? new Pod(this.part, this.spec) : this.spec.copter ? new Cockpit(this.part, this.map, this.spec) : new Dash(this.part, this.map, this.spec); }
  /** A different body colour, or null for the original, and everything else that was chosen in the shop. */
  paint(colour, look, pics) {
    this.look = look; this.tone = colour; this.coat.set(colour, look, pics); const { coat } = this, skin = coat.main && coat.skins.some((s) => s.o.material === coat.main) ? coat.hub : coat.first; if (!this.rims.set(look, skin)) loadRims().then(() => { if (!this.over) { this.rims.set(this.look, skin); this.mire?.fit(); } this.fresh?.(); }).catch((e) => console.warn('wheels', e.message)); this.shade(look?.tint ?? 0); this.lights(look, pics); this.parts.set(look); this.plates.set(look?.plate ?? null, pics); this.mire?.fit();
  }
  /** Takes the built-in shift knob off the lever, or puts it back. */
  bareKnob(off) {
    const K = this.spec.knob; if (!K || !!this.bared === off) return; if (!off) { for (const [o, g] of this.bared) o.geometry = g; this.bared = null; return; }
    this.bared = []; const [x, y, z] = K.at, inv = this.body.matrixWorld.clone().invert(), a = V(), box = new THREE.Box3(V(x - K.r, y, z - K.r), V(x + K.r, y + K.h + .02, z + K.r)); this.part.interior?.traverse((o) => { if (!o.isMesh) return; const kept = cleared.get(o.geometry); if (kept) { if (kept !== o.geometry) { this.bared.push([o, o.geometry]); o.geometry = kept; } return; } const g = o.geometry, p = g.attributes.position, m = inv.clone().multiply(o.matrixWorld); if (!g.boundingBox) g.computeBoundingBox(); if (!g.boundingBox.clone().applyMatrix4(m).intersectsBox(box)) { cleared.set(g, g); return; }
      const ix = g.index?.array ?? Uint32Array.from({ length: p.count }, (_, i) => i), left = [], in_ = new Uint8Array(p.count); let cut = 0; for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i).applyMatrix4(m); in_[i] = a.y > y - .0005 && a.y < y + K.h + .02 && (K.column ? Math.abs(a.x - x) < K.r && Math.hypot(a.y - y - .001, a.z - z) < K.r : Math.hypot(a.x - x, a.z - z) < K.r) ? 1 : 0; } for (let i = 0; i < ix.length; i += 3) if (in_[ix[i]] && in_[ix[i + 1]] && in_[ix[i + 2]]) cut++; else left.push(ix[i], ix[i + 1], ix[i + 2]); if (!cut) { cleared.set(g, g); return; }
      const n = new THREE.BufferGeometry(); for (const [k, v] of Object.entries(g.attributes)) n.setAttribute(k, v); n.setIndex(left); n.boundingSphere = g.boundingSphere; n.boundingBox = g.boundingBox; cleared.set(g, n); this.bared.push([o, g]); o.geometry = n; });
  }
  /** Darker side and rear windows. The windscreen stays clear. */
  shade(n) {
    if (n === (this.tinted ?? 0)) return; this.tinted = n; for (const p of this.panes) { let up = p.o; while (up && up !== this.root && up.name !== 'windscreen') up = up.parent; const front = up?.name === 'windscreen'; if (!n) { p.o.material = p.m; p.o.geometry = p.g; continue; } p.dark ??= p.m.clone(); p.dark.color.set('#050607'); p.dark.opacity = Math.max(p.m.transparent ? p.m.opacity : 0, [0, .45, .74, .93][n]); p.dark.transparent = true; if (front) { p.o.geometry = split(p.o, this); p.o.material = [p.m, p.dark]; } else p.o.material = p.dark; }
  }
  /** Tubes under the car and lamps in its doors that throw a picture on the ground. */
  lights(look, pics) {
    if (look?.glow) this.tubes ??= new Glow(this.spec.saddle ? this.body : this.root, this.spec); if (look?.door && !this.spec.saddle) this.puddle ??= new Puddle(this, this.puffs.points, (x, z) => this.map.height(x, z)); this.puddle?.set(look, pics);
  }
  /** The scene is left: nothing here lights anything any more. */
  dark() { this.tubes?.free(); }
  place(c, dt) {
    const { bike, saddle } = this.spec, s = Math.sin(c.yaw), k = Math.cos(c.yaw), ahead = V(s, c.slopeAhead, k).normalize(), left = V(k, bike ? 0 : c.slopeSide, -s), up = ahead.clone().cross(left).normalize(); left.crossVectors(up, ahead);
    this.root.position.set(c.x, c.y, c.z); this.root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(left, up, ahead));
    if (c.lift > 0) { const lean = new THREE.Quaternion().setFromEuler(new THREE.Euler(c.nose, 0, c.bank)), mid = this.rotor ? 1.6 : .62, pivot = V(0, mid, 0).applyQuaternion(this.root.quaternion); this.root.quaternion.multiply(lean); this.root.position.add(pivot).sub(V(0, mid, 0).applyQuaternion(this.root.quaternion)); if (c.speed < 9) this.root.position.y += .035 * (1 - c.speed / 9) * Math.min(1, c.lift) * Math.sin((c.sway ?? 0) * 1.7); }
    // a bike leans as a whole, about the line where its tyres touch the ground; standing, it rests on its stand
    if (bike) { const idle = 1 - clamp(c.speed / 1.8, 0, 1), rest = idle * idle * (3 - 2 * idle); this.tilt = c.roll - .11 * rest; this.root.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), this.tilt)); this.under?.quaternion.setFromAxisAngle(V(0, 0, 1), -this.tilt); const o = this.part.stand; if (o) { const down = rest * (this.ridden ? 0 : 1); this.prop = dt ? (this.prop ?? down) + (down - (this.prop ?? down)) * (1 - Math.exp(-dt * 7)) : this.prop ?? down; const [up, out] = this.spec.stand; o.quaternion.identity().slerp(new THREE.Quaternion().setFromUnitVectors(V(...up).normalize(), V(...out).normalize()), this.prop); } }
    this.body.rotation.set(c.pitch, 0, bike ? 0 : c.roll); this.body.position.set(0, PIVOT + c.bump, 0).sub(V(0, PIVOT, 0).applyQuaternion(this.body.quaternion));
    if (saddle) this.wheelAngle += (c.steer - this.wheelAngle) * (dt ? 1 - Math.exp(-dt * 20) : 1);
    if (bike) { const q = this.body.quaternion, bar = new THREE.Quaternion().setFromAxisAngle(this.spec.axis, this.wheelAngle); this.axles.forEach((p, i) => { const w = this.part[i ? 'wheel_RL' : 'wheel_FL'], at = p.clone(); if (!i) at.sub(this.spec.wheel).applyQuaternion(bar).add(this.spec.wheel); w.position.copy(at.applyQuaternion(q).add(this.body.position)); w.quaternion.copy(q); if (!i) w.quaternion.multiply(bar); w.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), c.spin[i * 2])); }); }
    else WHEELS.forEach((n, i) => { const w = this.part['wheel_' + n], b = this.part['caliper_' + n], steer = i < 2 ? c.steer : 0; w.rotation.set(c.spin[i], steer, 0, 'YXZ'); w.position.y = this.spec.radius + c.wheelLift[i]; if (b) { b.rotation.set(0, steer, 0); b.position.set(this.rest[n][0], w.position.y, w.position.z); } w.position.x = this.rest[n][0]; if (c.fold > 0) this.foldWheel(n, i % 2 ? -1 : 1, c); else if (this.struts[n]) this.struts[n].visible = false; });
    if (!saddle) { const want = c.turn * WHEEL_TURN * mix(1, .45, clamp(c.speed / 30, 0, 1)); this.wheelAngle += (want - this.wheelAngle) * (dt ? 1 - Math.exp(-dt * 14) : 1); } if (!this.rotor) this.part.steering?.quaternion.setFromAxisAngle(this.spec.axis, this.wheelAngle); if (c.gone) this.root.position.y -= 400;   // away in another time: out of sight, with everybody in it
    this.root.updateMatrixWorld(true);
  }
  /** Swings a wheel out from under its arch until it lies flat, with the strut reaching down to it. s: 1 on the left */
  foldWheel(n, s, c) {
    const w = this.part['wheel_' + n], b = this.part['caliper_' + n], [x, y, tilt] = wheelAt(c.fold, s * this.rest[n][0], w.position.y), over = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -s * tilt); for (const o of [w, b]) if (o) { o.position.x = s * x; o.position.y = y; o.quaternion.premultiply(over); }
    const strut = this.struts[n]; if (!strut) return; const hub = V(-s * .070, 0, 0).applyQuaternion(over).add(w.position), way = hub.sub(strut.userData.from), far = way.length(); strut.visible = c.fold > .04; strut.quaternion.setFromUnitVectors(V(0, -1, 0), way.divideScalar(far)); strut.scale.y = far / strut.userData.amount;
  }
  door(open) { if (this.spec.auto) { this.goal[0] = open; return; } this.hang(this.part.door_L, open, 1); this.open = open; }
  /** The passenger's door. */
  door2(open) { if (this.spec.auto) { this.goal[1] = open; return; } this.hang(this.part.door_R, open, -1); this.open2 = open; }
  /** The two doors at the back: 0 shut, 1 open. */
  gates(v) { this.back = v; halves(v).forEach((k, i) => { const o = this.part[i ? 'gate_R' : 'gate_L']; if (o) o.rotation.y = (i ? 1 : -1) * k * this.spec.gates; }); }
  /** The second door on one side, 'L' or 'R': 0 shut, 1 open. */
  rear(id, v) { this.hind[id] = v; const o = this.part['hind_' + id]; if (o) o.rotation.y = -SIDES[id] * swing(v) * this.spec.hind.open; }
  hang(door, open, side) { const f = this.spec.fly; if (!door) return; if (f) door.quaternion.setFromAxisAngle(V(f[0], f[1] * side, f[2]), open); else door.rotation[this.spec.gull ? 'z' : 'y'] = (this.spec.gull ? open : -open) * side; }
  /** Doors with a motor go where they are told to be by themselves, softly at both ends. at once: without the way there. */
  motors(dt) { const O = this.spec.open; for (const [i, key] of [[0, 'open'], [1, 'open2']]) { const v = this[key], to = this.goal[i]; if (v === to) { this.pace[i] = 0; continue; } const want = clamp((to - v) * 5, -O / .8, O / .8); this.pace[i] += clamp(want - this.pace[i], -dt * O * 5, dt * O * 5); let n = v + this.pace[i] * dt; if (Math.abs(to - n) < .004 || dt > 1) { n = to; } this[key] = n; this.hang(i ? this.part.door_R : this.part.door_L, n, i ? -1 : 1); } }
  /** Whether a door with a motor is on its way. */
  get swinging() { return !!this.goal && (this.goal[0] !== this.open || this.goal[1] !== this.open2); }
  /** A parked car has no lamps of its own in the scene: with one more or less of them every material would have to be built again, and the picture would stop. */
  lamps(on) { if (!on && this.goal) { this.goal = [0, 0]; this.motors(9); } const l = this.controls.light; for (const b of this.beams) if (on) this.body.add(b, b.target); else { b.removeFromParent(); b.target.removeFromParent(); } if (on) this.body.add(l); else l.removeFromParent(); }
  dispose() { this.over = true; this.rotor?.dispose(); this.mire?.dispose(); this.controls.dispose(); this.coat.dispose(); this.rims.dispose(); this.parts.dispose(); this.plates.dispose(); for (const p of this.panes) p.dark?.dispose(); this.tubes?.dispose(); this.puddle?.dispose(); this.root.removeFromParent(); this.puffs.points.removeFromParent(); this.puffs.points.geometry.dispose(); this.puffs.points.material.dispose(); this.dash?.dispose(); for (const b of this.beams) b.dispose(); }
  /** True with a roof over the seats. */
  get closed() { return this.spec.roof || (this.controls.moved.top ?? 0) > .8; }
  /** sw: { on, head, left, right, horn, steam, tilt, dimmed, height, muted } switches. Returns true on the click of the indicator relay. */
  update(dt, c, sw, { night, camera, height, time, others }) {
    if (this.goal) this.motors(dt);
    // knobs and switches are too small to see from outside
    const near = camera.position.distanceToSquared(this.root.position) < 17; if (near !== this.fine) { this.fine = near; this.tiny ??= this.knobs(); for (const o of this.tiny) o.visible = near; }
    const far = c.feel?.stretch ?? 1; let [gear, rpm] = engine((Math.abs(c.forward) + Math.abs(c.whirl ?? 0)) / far, sw.on ? c.gas : 0, this.gear, this.spec.engine); if (this.manual) { gear = this.manual; rpm = clamp(Math.abs(c.forward) / far / this.spec.engine.gears[gear - 1] * this.spec.engine.full, this.spec.engine.idle, this.spec.engine.top); } this.gear = gear; this.rpm += ((sw.on ? Math.max(rpm, this.flare ?? 0) : 0) - this.rpm) * (1 - Math.exp(-dt * 8)); this.flare = Math.max(0, (this.flare ?? 0) - dt * 1500);
    if (this.rotor) { this.rotor.update(dt, c, !!sw.on, { night, time, puffs: this.puffs, camera }); this.rpm = this.rotor.k * (880 + 50 * c.gas + 30 * Math.max(0, c.slip)); }
    let click = false; if (sw.left || sw.right) { const was = this.blink % .72 < .38 && this.blink > 0; this.blink += dt; click = (this.blink % .72 < .38) !== was; } else this.blink = 0; const flash = this.blink > 0 && this.blink % .72 < .38 ? 1 : 0;
    const L = this.level, ease = (n, v, r) => { L[n] += (v - L[n]) * (1 - Math.exp(-dt * r)); }, braking = sw.on ? clamp(c.brake * 1.7, 0, 1) : 0; ease('head', sw.head && this.controls.risen > .92 ? 1 : 0, 16); ease('brake', braking, 26); ease('reverse', sw.on && c.reversing ? 1 : 0, 22); ease('left', sw.left ? flash : 0, 32); ease('right', sw.right ? flash : 0, 32);
    const m = this.lamp, set = (n, v) => { if (m[n]) m[n].emissiveIntensity = v; }, dim = mix(1, .62, night);
    for (const [q, side, use] of [['L', 'left', sw.left], ['R', 'right', sw.right]]) { set('ledred_' + q, dim * (use && this.spec.rearSignal === 'red' ? .12 + 3.0 * L[side] : .02 + .55 * L.head + 1.75 * L.brake)); set('amber_' + q, .04 + .35 * L.head + 3.2 * L[side]); for (let i = 0; i < 3 && m.tailglow; i++) { const t = this.blink % .72; set('seq' + 'abc'[i] + '_' + q, dim * (use ? (this.blink > 0 && t >= i * .11 && t < .47 ? 3.4 : .10) : .03 + .95 * L.head + 2.6 * L.brake)); } const led = m['led_' + q], turn = use && this.spec.stripSignal; if (led) { led.emissive.setRGB(1, turn ? .36 : .97, turn ? .03 : .90); led.emissiveIntensity = turn ? .1 + 3 * L[side] : .55 + 3.6 * L.head; } }
    set('red', .01 + .10 * L.head + 1.5 * L.brake); set('tailglow', dim * (.01 + .42 * L.head + 1.25 * L.brake)); set('reverse', .02 + 3.2 * L.reverse); set('projector', .02 + 9 * L.head);
    let dip = 1; for (const o of others) { const dx = o.x - c.x, dz = o.z - c.z, a = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw), l = Math.abs(dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw)); if (a > 1 && l < 3 + a * .4) dip = Math.min(dip, mix(.07, 1, clamp((a - 6) / 34, 0, 1))); } this.dip = (this.dip ?? 1) + (dip - (this.dip ?? 1)) * (1 - Math.exp(-dt * 4));   // lamps dip for a car just ahead, so it is not blown out
    for (const b of this.beams) b.intensity = L.head * this.dip * mix(110, 2900, night); for (const m of this.shafts) { m.visible = L.head * night > .02; m.material.uniforms.power.value = .045 * L.head * night; } const shine = mix(.42, 1, night), eye = camera.position, at = V(), face = V();
    for (const g of this.glows) { const v = g.kind === 'brake' ? L.brake * mix(1.9, 1, night) + .30 * L.head * night : g.kind.endsWith('Rear') ? L[g.kind.slice(0, -4)] * .8 : L[g.kind]; if (v < .01) { g.s.visible = false; continue; } g.s.getWorldPosition(at); face.set(0, 0, g.dir).transformDirection((g.gate ?? this.body).matrixWorld); const toward = clamp(face.dot(eye.clone().sub(at).normalize()) * 1.5 - .1, 0, 1); g.s.visible = toward > .01; g.s.material.opacity = Math.min(1, v * shine * toward); g.s.scale.setScalar(g.size * mix(.7, 1.15, night)); }
    this.parts.update(dt, c, { time, head: L.head, near: eye.distanceTo(this.root.position) }); const lit = Math.max(night, this.lit ?? 0); this.tubes?.update(time, this.look, lit, this.root.visible && !c.gone, c.lift ?? 0); this.puddle?.update(dt, c, lit, this.lit ? c.y : null);
    set('hoverg', .02 + (sw.on ? 1.5 : .3) * c.fold * mix(.75, 1, night)); if (this.hover) this.glowWheels(c, night, camera);
    this.controls.update(dt, this.state, { spark: this.spark ?? 0, on: !!sw.on, head: !!sw.head, left: !!sw.left, right: !!sw.right, flash, night, mph: Math.abs(c.forward) * 2.23694, rpm: clamp(this.rpm / this.spec.dial.rpm, 0, 1), gas: c.gas, time, near: eye.distanceTo(this.root.position) < 13, doors: Math.max(this.open, this.open2, this.back), horn: sw.horn, steam: sw.steam, tilt: sw.tilt ?? 0, dimmed: sw.dimmed, height: sw.height, muted: sw.muted, fold: c.fold, flying: c.flying });
    this.smoke(dt, c, sw, camera, height, night); this.dash?.update(dt, c, { time, on: sw.on, others, rpm: this.rpm, rotor: this.rotor?.k, gear: c.airborne ? 'F' : this.gear, s: this.state, left: sw.left, right: sw.right, head: sw.head, tone: this.tone }); return click;
  }
  glowWheels(c, night, camera) {
    const H = this.hover, k = c.gone ? 0 : c.fold, show = k > .02, power = mix(.42, .85, night); WHEELS.forEach((n, i) => { const s = i % 2 ? -1 : 1, w = this.part['wheel_' + n], a = H.hubs[i], b = H.arches[i]; a.visible = b.visible = show; if (!show) return; a.position.copy(w.position).add(V(0, .10 * k, 0)); a.scale.setScalar(.95); a.material.opacity = .34 * k * power; b.position.set(s * .80, .56, w.position.z); b.scale.setScalar(1.25); b.material.opacity = .55 * k * power; });
    const near = c.gone ? 0 : c.lift ?? 0, low = k * clamp(1 - near / 7, 0, 1); H.pool.visible = low > .01; if (H.pool.visible) { H.pool.position.set(c.x, c.floor + .05, c.z); H.pool.rotation.y = c.yaw; H.pool.scale.set(5.6 + near, 1, 8 + near); H.pool.material.opacity = low * mix(.10, .60, night); }
    const dark = clamp((near - 2.5) / 4, 0, 1) * clamp(1 - near / 90, .25, 1) * (1 - night) * .5; H.shade.visible = dark > .01; if (H.shade.visible) { H.shade.position.set(c.x, c.floor + .06, c.z); H.shade.rotation.y = c.yaw; H.shade.scale.set(3.2 + near * .05, 1, 6 + near * .05); H.shade.material.opacity = dark; }
  }
  smoke(dt, c, sw, camera, height, night) {
    const back = V(-Math.sin(c.yaw), 0, -Math.cos(c.yaw)), r = () => Math.random() - .5, make = (p) => V(...p).applyMatrix4(this.body.matrixWorld), k = Math.min(1, this.rpm / this.spec.engine.full), [ex, ey, ez] = this.spec.exhaust, pipes = this.spec.pipes ?? [ex, -ex], [half, axle] = [this.spec.track, -this.spec.wheelbase / 2];
    if (sw.steam) for (const x of [.545, -.545]) for (let i = 0; i < 2; i++) this.puffs.add(make([x + r() * .3, 1.16 + r() * .2, -2.16]), V(c.vx * .5, .5, c.vz * .5).addScaledVector(back, 3 + r() * 2).add(V(r(), .4 + r() * .5, r())), .8 + Math.random() * .7, .12, 1.1 + Math.random() * .6, .12);
    if (sw.on && c.fold < .5) pipes.forEach((x, i) => { this.due[i] += dt * 2 / Math.max(2, pipes.length) * (6 + 18 * c.gas * k + (this.flare > 0 ? 20 : 0)); while (this.due[i] >= 1) { this.due[i]--; const push = 1.1 + 2.6 * k; this.puffs.add(make([x + r() * .03, ey + r() * .03, ez]), V(c.vx * .55, 0, c.vz * .55).addScaledVector(back, push + r() * .5).add(V(r() * .35, .08 + Math.random() * .2, r() * .35)), .6 + Math.random() * .6, .05, .34 + .35 * k + Math.random() * .2, .035 + .045 * c.gas + (this.flare > 0 ? .055 : 0)); } });
    const paved = this.map.paved(c.x, c.z), slide = clamp((Math.abs(c.slip) - 1.8) / 4, 0, 1) + (c.hand && c.speed > 6 ? .5 : 0), dust = (1 - paved) * (1 - Math.min(1, (c.mud ?? 0) * 3)) * clamp(c.speed / 14, 0, 1), rate = paved > .5 ? 46 * slide : 34 * dust; this.tyre = (this.tyre ?? 0) + dt * (c.lift > .05 ? 0 : rate); while (this.tyre >= 1) { this.tyre--; const x = Math.random() < .5 ? half : -half; this.puffs.add(make([x, .10, axle]), V(c.vx * .25 + r(), .35 + Math.random() * .5, c.vz * .25 + r()), .9 + Math.random() * .9, .35, 1.7 + Math.random(), paved > .5 ? .20 : .22, paved > .5 ? 0 : 1); }
    this.puffs.update(dt, camera, height, mix(.92, .10, night));
  }
}
