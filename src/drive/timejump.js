// The steel car's jump through time: blue lightning from 83 mph, gone at 88, two straight lines of fire where its wheels were, back ten seconds later.
import * as THREE from 'three';
import { clamp, mix, smooth } from './map.js';

export const SPARK = 83, JUMP = 88, AWAY = 10, MPH = 2.23694;
const TRAIL = { from: -30, to: 9, gap: .40, burn: 13.5, scorch: 34 };
/** How strongly the car sparks at a speed in mph: nothing below 83, everything at 88. */
export const sparkLevel = (mph) => (mph < SPARK ? 0 : .35 + .65 * clamp((mph - SPARK) / (JUMP - SPARK), 0, 1));
/** Where the fire burns: two straight lines along the wheels, on the road or level in the air. Nothing burns on the lake. */
export function trail(map, car) {
  const out = [], air = car.lift > .35, half = air ? .905 : car.spec.track; for (const side of [1, -1]) for (let q = TRAIL.from; q <= TRAIL.to; q += TRAIL.gap) { const [x, z] = car.at(side * half, q), ground = map.height(x, z), wet = map.beyond(x, z) > 0; if (wet && !air) continue; out.push({ side, q, x, z, y: air ? Math.max(car.y + .10, ground) : ground, air }); } return out;
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), r = () => Math.random() - .5;
const SS = 'float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}', OUT = '\n#include <colorspace_fragment>\n}';

/** Glowing lines that always face the camera: lightning and flying sparks. */
class Bolts {
  constructor(max = 1500) {
    this.max = max; this.n = 0; const g = new THREE.BufferGeometry(), index = new Uint32Array(max * 6); for (let i = 0; i < max; i++) index.set([0, 1, 2, 2, 1, 3].map((k) => i * 4 + k), i * 6);
    for (const k of ['position', 'along', 'look']) { this[k] = new THREE.BufferAttribute(new Float32Array(max * 12), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, this[k]); } g.setIndex(new THREE.BufferAttribute(index, 1)); g.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute vec3 along,look;varying float k,p;void main(){vec4 a=modelViewMatrix*vec4(position,1.);vec3 t=(modelViewMatrix*vec4(along,0.)).xyz,s=cross(t,a.xyz);float l=length(s);s=l>1e-6?s/l:vec3(1.,0.,0.);float far=max(.05,-a.z);k=look.x;p=look.z*clamp((far-.45)/.9,0.,1.);a.xyz+=s*look.x*clamp(look.y,far*.0042,far*.0125);gl_Position=projectionMatrix*a;}',
      fragmentShader: SS + 'varying float k,p;void main(){float d=abs(k),core=ss(.34,.06,d),halo=pow(1.-d,2.4);gl_FragColor=vec4((vec3(.02,.17,1.)*halo*1.35+vec3(.26,.58,1.)*core*1.55)*p,1.);' + OUT })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; this.mesh.name = 'Lightning';
  }
  line(a, b, width, power) {
    if (this.n >= this.max) return; const i = this.n++ * 4, P = this.position.array, A = this.along.array, L = this.look.array, x = b.x - a.x, y = b.y - a.y, z = b.z - a.z;
    for (let k = 0; k < 4; k++) { const o = (i + k) * 3, p = k < 2 ? a : b; P[o] = p.x; P[o + 1] = p.y; P[o + 2] = p.z; A[o] = x; A[o + 1] = y; A[o + 2] = z; L[o] = k % 2 ? 1 : -1; L[o + 1] = width; L[o + 2] = power; }
  }
  done() { const g = this.mesh.geometry; g.setDrawRange(0, this.n * 6); this.mesh.visible = this.n > 0; if (this.n) for (const k of ['position', 'along', 'look']) { this[k].clearUpdateRanges(); this[k].addUpdateRange(0, this.n * 12); this[k].needsUpdate = true; } this.n = 0; }
}

/** Two burning lines on the ground and the marks they leave. */
class Fire {
  constructor(group) {
    const most = 2 * (Math.floor((TRAIL.to - TRAIL.from) / TRAIL.gap) + 2), g = new THREE.InstancedBufferGeometry(); this.most = most; this.age = 1e3; this.time = { value: 0 }; this.age_ = { value: 1e3 }; this.day = { value: 1 };
    g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, -.5, 1, 0, .5, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); this.at = new THREE.InstancedBufferAttribute(new Float32Array(most * 2 * 3), 3); this.look = new THREE.InstancedBufferAttribute(new Float32Array(most * 2 * 3), 3); g.setAttribute('at', this.at); g.setAttribute('look', this.look); g.instanceCount = 0;
    const uniforms = { time: this.time, age: this.age_, day: this.day }, both = { transparent: true, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide, uniforms }, NOISE = SS + 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}float fbm(vec2 p){return n2(p)*.6+n2(p*2.1+7.)*.4;}';
    this.flames = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...both,
      vertexShader: `attribute vec3 at,look;uniform float age,time;varying vec2 u;varying float s,b;${SS}void main(){s=look.x;float t=age-look.y;b=ss(0.,.22,t)*(1.-ss(${(TRAIL.burn - 5).toFixed(1)}+3.*fract(s*7.3),${TRAIL.burn.toFixed(1)},age));float burst=1.+.6*exp(-max(t,0.)*2.6);vec3 right=normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]));float hi=look.z*(.35+.65*b)*burst*(.88+.18*sin(time*7.+s*40.));u=vec2(position.x*2.,position.y);vec3 p=at+right*(position.x*look.z*1.05+position.y*position.y*.12*sin(time*2.3+s*20.))+vec3(0.,(position.y-.06)*hi,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(b<.004)gl_Position=vec4(2.,2.,2.,1.);}`,
      fragmentShader: `uniform float time,day;varying vec2 u;varying float s,b;${NOISE}void main(){float n=fbm(vec2(u.x*1.5+s*31.,u.y*1.7-time*2.1+s*17.)),m=fbm(vec2(u.x*3.4-s*11.,u.y*3.2-time*3.4)),x=u.x+(n-.5)*1.25*u.y,w=mix(.80,.05,pow(u.y,.75))*mix(.35,1.,ss(0.,.24,u.y)),f=1.-abs(x)/w;f=ss(0.,.60,f)*ss(1.02,.30,u.y+(m-.45)*.75)*ss(-.02,.16,u.y+abs(u.x)*-.10);f*=.55+.75*m;f=clamp(f,0.,1.)*b;vec3 c=mix(vec3(.95,.09,.004),vec3(1.,.36,.03),ss(.05,.45,f));c=mix(c,vec3(1.,.74,.26),ss(.52,1.02,f)*(1.-u.y*.8));c+=vec3(.05,.12,.9)*ss(.16,.02,u.y)*f*.5;gl_FragColor=vec4(c*f*mix(1.35,1.12,day),f*mix(.40,.92,day));${OUT}` }));
    const n = most * 2, strip = new THREE.BufferGeometry(); this.pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.mark = new THREE.BufferAttribute(new Float32Array(n * 3), 3); strip.setAttribute('position', this.pos); strip.setAttribute('mark', this.mark); this.index = new THREE.BufferAttribute(new Uint16Array(most * 6), 1); strip.setIndex(this.index);
    this.marks = new THREE.Mesh(strip, new THREE.ShaderMaterial({ ...both, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      vertexShader: 'attribute vec3 mark;varying vec3 k;void main(){k=mark;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float time,age,day;varying vec3 k;${NOISE}void main(){float t=age-k.z,on=ss(0.,.15,t),hot=on*(1.-ss(5.,${(TRAIL.burn + 3).toFixed(1)},age)),e=fbm(vec2(k.x*2.,k.y*3.)+time*.35),soft=ss(1.,.35,abs(k.x)+(e-.5)*.5),ends=ss(${TRAIL.from.toFixed(1)},${(TRAIL.from + 3).toFixed(1)},k.y)*ss(${TRAIL.to.toFixed(1)},${(TRAIL.to - 1.5).toFixed(1)},k.y),burnt=.72*on*soft*ends*(1.-ss(${TRAIL.burn.toFixed(1)},${TRAIL.scorch.toFixed(1)},age));vec3 c=mix(vec3(.9,.10,.01),vec3(1.,.52,.08),e)*hot*soft*ends*(.35+1.1*e*e*2.);gl_FragColor=vec4(c,burnt);${OUT}` }));
    for (const m of [this.marks, this.flames]) { m.frustumCulled = false; m.visible = false; group.add(m); } this.marks.renderOrder = 3; this.flames.renderOrder = 6; this.marks.name = 'Burnt lines'; this.flames.name = 'Fire';
  }
  get burning() { return this.age < TRAIL.burn; }
  start(map, car) {
    const list = this.points = trail(map, car), late = (q) => (q - TRAIL.from) / 62; this.age = 0; let n = 0; const s = Math.sin(car.yaw), c = Math.cos(car.yaw);
    for (const p of list) { const end = smooth(TRAIL.from, TRAIL.from + 5, p.q) * smooth(TRAIL.to + .3, TRAIL.to - 3, p.q); for (let k = 0; k < 2; k++) { const a = r() * TRAIL.gap; this.at.setXYZ(n, p.x + a * s + r() * .10 * c, p.y, p.z + a * c - r() * .10 * s); this.look.setXYZ(n, Math.random(), late(p.q), ((list[0].air ? .58 : .40) + .55 * Math.random()) * (.45 + .55 * end)); n++; } }
    this.flames.geometry.instanceCount = n; this.at.needsUpdate = this.look.needsUpdate = true; let i = 0; list.forEach((p, j) => { for (const e of [1, -1]) { const o = j * 2 + (e < 0 ? 1 : 0), x = p.x + e * .17 * c, z = p.z - e * .17 * s; this.pos.setXYZ(o, x, p.air ? p.y : map.height(x, z) + .012, z); this.mark.setXYZ(o, e, p.q, late(p.q)); } const next = list[j + 1]; if (next && next.side === p.side && next.q - p.q < TRAIL.gap * 1.5) { for (const v of [0, 1, 2, 2, 1, 3]) this.index.setX(i++, j * 2 + v); } });
    this.marks.geometry.setDrawRange(0, i); this.pos.needsUpdate = this.mark.needsUpdate = this.index.needsUpdate = true; this.air = !!list[0]?.air;
  }
  update(dt, time, night) { this.age += dt; this.age_.value = this.age; this.time.value = time; this.day.value = 1 - night; this.flames.visible = this.age < TRAIL.burn; this.marks.visible = !this.air && this.age < TRAIL.scorch; }
}

/** Points on the outside of a car, so the lightning follows its shape. */
function shell(view) {
  if (view.shell) return view.shell; const out = [], back = view.body.matrixWorld.clone().invert(), p = V(), n = V();
  view.body.traverse((o) => { if (!o.isMesh || !/^(paint|bumper|vent)$/.test(o.material.name)) return; const M = back.clone().multiply(o.matrixWorld), N = new THREE.Matrix3().getNormalMatrix(M), P = o.geometry.attributes.position, Q = o.geometry.attributes.normal, want = clamp(Math.round(P.count / 60), 20, 420); for (let i = 0; i < want; i++) { const k = Math.floor(Math.random() * P.count); p.fromBufferAttribute(P, k).applyMatrix4(M); n.fromBufferAttribute(Q, k).applyMatrix3(N).normalize(); if (n.x * p.x + n.y * (p.y - .55) + n.z * p.z * .5 > .12) out.push({ p: p.clone(), n: n.clone() }); } });
  return view.shell = out;
}
let round; function dot() { if (round) return round; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), a = g.createRadialGradient(64, 64, 0, 64, 64, 64); a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(.18, 'rgba(255,255,255,.55)'); a.addColorStop(.5, 'rgba(255,255,255,.13)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); return round = new THREE.CanvasTexture(c); }

export class TimeFx {
  constructor(parent, map) {
    this.map = map; const g = this.group = new THREE.Group(); g.name = 'Time jump'; parent.add(g); this.bolts = new Bolts(); g.add(this.bolts.mesh); this.fires = Array.from({ length: 4 }, () => new Fire(g)); this.next = 0; this.cars = new Map();
    this.light = new THREE.PointLight(0xffffff, 0, 30, 1.5); g.add(this.light);          // always there, so nothing has to be rebuilt when it lights up
    this.sprite = (colour) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot(), color: colour, blending: THREE.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false })); s.visible = false; s.renderOrder = 8; g.add(s); return s; };
    this.kits = [0, 1].map(() => ({ glow: this.sprite(0x2f6dff), nose: this.sprite(0x9cc4ff), flash: this.sprite(0xdcebff) }));
  }
  kit(car) { let k = this.cars.get(car); if (!k) { if (this.cars.size > 1) this.cars.delete(this.cars.keys().next().value); const used = [...this.cars.values()].map((o) => o.kit), kit = this.kits.find((o) => !used.includes(o)) ?? this.kits[0]; k = { kit, arcs: [], bits: [], due: 0, spray: 0, flash: 9, at: V(), level: 0, dim: 1 }; this.cars.set(car, k); } return k; }
  vanish(car) { this.fires[this.next].start(this.map, car); this.next = (this.next + 1) % this.fires.length; this.burst(car); }
  arrive(car) { this.burst(car); this.kit(car).tail = .55; }
  /** Nothing burns in a time that was reached just now. */
  clear() { for (const f of this.fires) f.age = 1e3; }
  burst(car) { const k = this.kit(car); k.flash = 0; k.at.set(car.x, car.y + .7, car.z); }
  get burning() { return this.fires.filter((f) => f.burning && f.points?.length); }
  /** list: [{ car, view, level }] */
  update(dt, list, { time, night, camera, puffs }) {
    const B = this.bolts, a = V(), b = V(), n = V(), flick = .62 + .38 * Math.random(); let best = { v: 0 }; const offer = (v, at, colour) => { const w = v / (6 + at.distanceTo(camera.position)); if (w > best.v) best = { v: w, power: v, at: at.clone(), colour }; };
    for (const { car, view, level: now } of list) {
      const k = this.kit(car), M = view.body.matrixWorld, fly = V(car.vx, 0, car.vz); k.tail = Math.max(0, (k.tail ?? 0) - dt); const level = k.level = Math.max(now, k.tail * 1.5);
      if (level > 0) {
        const S = shell(view); k.due += dt * (70 + 330 * level); while (k.due >= 1 && S.length) {
          k.due--; const f = S[Math.floor(Math.random() * S.length)], kind = Math.random(); let to = null, tn = f.n;
          if (kind < .13 && car.lift < .4) { const s = Math.random() < .5 ? 1 : -1, z = (Math.random() < .5 ? 1 : -1) * car.spec.wheelbase / 2 + r() * .7; k.arcs.push({ p: V(s * .92, .30 + Math.random() * .25, z), q: V(s * (1.0 + Math.random() * .6), .02, z + r() * .9), n: V(s, .3, 0), h: .12, age: 0, life: .05 + Math.random() * .08, w: .05 }); continue; }
          if (kind < .24) { const x = r() * 1.5, y = .42 + Math.random() * .35; k.arcs.push({ p: V(x, y, 2.08), q: V(x * 1.25 + r() * .5, y + r() * .7, 2.7 + Math.random() * 1.1), n: V(0, .7, .7), h: .2, age: 0, life: .04 + Math.random() * .07, w: .06 }); continue; }
          for (let i = 0; i < 14; i++) { const o = S[Math.floor(Math.random() * S.length)], d = o.p.distanceTo(f.p); if (d > .45 && d < 1.9 && o.n.dot(f.n) > -.1) { to = o; tn = o.n; break; } } if (to) k.arcs.push({ p: f.p, q: to.p, n: f.n.clone().add(tn).normalize(), h: .07 + Math.random() * .20, age: 0, life: .05 + Math.random() * .12, w: .055 + .05 * Math.random() });
        }
        k.spray += dt * (60 + 420 * level * level); while (k.spray >= 1 && S.length) { k.spray--; const f = S[Math.floor(Math.random() * S.length)], p = f.p.clone().applyMatrix4(M), v = f.n.clone().transformDirection(M).multiplyScalar(1.5 + Math.random() * 4.5).addScaledVector(fly, .62 + .25 * Math.random()).add(V(r() * 3, 1 + Math.random() * 2.5, r() * 3)); if (k.bits.length < 260) k.bits.push({ p, v, age: 0, life: .22 + Math.random() * .45 }); }
      }
      k.arcs = k.arcs.filter((o) => (o.age += dt) < o.life); k.bits = k.bits.filter((o) => (o.age += dt) < o.life);
      for (const o of k.arcs) { const parts = 9, far = o.p.distanceTo(o.q), fade = Math.min(1, (1 - o.age / o.life) * 2.2) * (.75 + .5 * Math.random()); for (let i = 0; i <= parts; i++) { const t = i / parts, bow = Math.sin(Math.PI * t); b.lerpVectors(o.p, o.q, t).addScaledVector(o.n, .025 + o.h * bow); if (i && i < parts) b.add(n.set(r(), r(), r()).multiplyScalar(far * .20)); b.applyMatrix4(M); if (i) { B.line(a, b, o.w, fade); if (i === 5 && far > .8) B.line(b, n.set(r(), r(), r()).multiplyScalar(far * .5).add(b), o.w * .6, fade * .6); } a.copy(b); } }
      for (const o of k.bits) { o.v.y -= 9.8 * dt; o.p.addScaledVector(o.v, dt); const floor = o.p.y < car.floor + .02 && car.lift < 3; if (floor && o.v.y < 0) { o.p.y = car.floor + .02; o.v.y *= -.35; } b.copy(o.v).addScaledVector(fly, -.55).multiplyScalar(-.022).add(o.p); B.line(o.p, b, .020, 1.25 * (1 - o.age / o.life)); }
      const { glow, nose, flash } = k.kit, middle = V(0, .62, 0).applyMatrix4(M); glow.visible = nose.visible = level > .01; if (glow.visible) { glow.position.copy(middle); glow.scale.set(7.2, 4.6, 1); glow.material.opacity = level * mix(.34, .30, night) * flick; nose.position.copy(V(0, .55, 2.45).applyMatrix4(M)); nose.scale.set(2.9 * (.8 + .3 * flick), 1.7, 1); nose.material.opacity = level * level * .55 * flick; offer(level * mix(95, 60, night) * flick, V(0, 1.3, 2.3).applyMatrix4(M), [.30, .52, 1]); }
      k.flash += dt; const t = k.flash; flash.visible = t < .75; if (flash.visible) { const pulse = Math.max(0, ...[0, .15, .30].map((at) => (t < at ? 0 : Math.exp(-(t - at) * 9)))); flash.position.copy(k.at); flash.scale.set(mix(7, 20, Math.min(1, t * 2)), mix(4, 11, Math.min(1, t * 2)), 1); flash.material.opacity = Math.min(1, pulse * 1.15); offer(900 * pulse, k.at, [.75, .87, 1]); }
    }
    for (const f of this.fires) { f.update(dt, time, night); if (!f.burning || !f.points?.length) continue; const fade = 1 - smooth(TRAIL.burn - 5, TRAIL.burn, f.age), i = f.points.reduce((m, p, j) => { const d = Math.hypot(p.x - camera.position.x, p.z - camera.position.z), e = Math.abs(d - 7); return e < m[0] ? [e, j] : m; }, [1e9, 0])[1], p = f.points[i]; offer(mix(26, 34, night) * fade * (.82 + .18 * Math.sin(time * 13) * Math.sin(time * 7.7)) * smooth(0, .4, f.age), V(p.x, p.y + .9, p.z), [1, .46, .13]);
      f.smoke = (f.smoke ?? 0) + dt * 11 * fade; while (f.smoke >= 1) { f.smoke--; const q = f.points[Math.floor(Math.random() * f.points.length)]; puffs?.add(V(q.x + r() * .2, q.y + .45, q.z + r() * .2), V(.3 + r() * .4, 1.3 + Math.random() * .8, r() * .4), 1.6 + Math.random() * 1.3, .28, 1.5 + Math.random() * .9, .055); } }
    if (best.v > 0) { this.light.position.copy(best.at); this.light.color.setRGB(...best.colour); this.light.intensity = best.power; } else this.light.intensity = 0; B.done();
  }
}
