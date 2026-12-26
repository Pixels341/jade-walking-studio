// Dirt on a person: mud, how wet it still is, and dust. Grass rubs mud off, the lake washes it off and leaves clothes, skin and hair wet. It is kept in a small block of cells around the body in its rest pose, so skin,
// clothes and hair get dirty exactly where they touched something, and keep it wherever they move.
import * as THREE from 'three';
import { WATER } from './drive/map.js';
import { calmly } from './calm.js';
import { weaveOf } from './outfit/fabric.js';

/** How a material was drawn before any dirt, and the materials that show dirt. */
const clean = new WeakMap(), dirty = new WeakSet(), before = new WeakMap();

const CELL = .032, NEAR = .024, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const CLEAN = /cornea|lens|lash|eye|iris|teeth|tooth|tongue|mouth|lid shade/i;

export const NOISE3 = `float gh( vec3 p ) { p = fract( p * vec3( .1031, .1030, .0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
float gn( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( mix( gh( i ), gh( i + vec3( 1, 0, 0 ) ), f.x ), mix( gh( i + vec3( 0, 1, 0 ) ), gh( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( gh( i + vec3( 0, 0, 1 ) ), gh( i + vec3( 1, 0, 1 ) ), f.x ), mix( gh( i + vec3( 0, 1, 1 ) ), gh( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }`;

/** Adds the dirt to a material. u: the uniforms of one person. */
export function soil(m, u) {
  if (!m.isMeshStandardMaterial || CLEAN.test(m.name)) return m; const was = m.onBeforeCompile, key = m.customProgramCacheKey?.() ?? ''; dirty.add(m); before.set(m, [was, () => key]);
  m.onBeforeCompile = (s, r) => {
    was?.call(m, s, r); Object.assign(s.uniforms, u); const put = (k, a, b, before) => { if (!s[k].includes(a)) throw new Error('shader: ' + a); s[k] = s[k].replace(a, before ? b + a : a + b); };
    put('vertexShader', '#include <common>', '\nprecision highp sampler3D; uniform sampler3D gDirt; uniform vec3 gFrom, gSize; uniform float gOn; varying vec3 vGrime, vRest;');
    put('vertexShader', '#include <begin_vertex>', `\nvRest = position;
#ifdef USE_SKINNING
  vRest = ( bindMatrix * vec4( position, 1. ) ).xyz;
#endif
  vGrime = gOn > .5 ? textureLod( gDirt, ( vRest - gFrom ) / gSize, 0. ).rgb : vec3( 0. );`);
    put('fragmentShader', '#include <common>', '\nvarying vec3 vGrime, vRest; ' + NOISE3);
    put('fragmentShader', '#include <metalnessmap_fragment>', `
  float gCover = 0., gWet = 0., gHigh = 0., gBead = 0.;
  if ( vGrime.r + vGrime.g + vGrime.b > .004 ) {
    float g1 = gn( vRest * 24. ), g2 = gn( vRest * 71. + 9. ), g3 = gn( vRest * 260. ), g0 = gn( vRest * 9. + 4. ), gm = g0 * .26 + g1 * .32 + g2 * .26 + g3 * .16; vec3 gc = diffuseColor.rgb;
    float gd = clamp( vGrime.b * ( .55 + .9 * g1 ) - .08 * g2, 0., 1. ); vec3 dust = mix( vec3( .155, .118, .078 ), vec3( .205, .165, .118 ), g2 ); gc = mix( gc, mix( gc * .72, dust, .62 ), gd * .85 );
    float over = vGrime.r * 1.32 - gm - .08; gCover = smoothstep( .0, .16, over ) * ( .80 + .20 * smoothstep( .1, .4, over + ( g3 - .5 ) * .3 ) ); float thin = smoothstep( 0., .6, vGrime.r * 1.5 - gm * .7 ) * ( .42 + .4 * g2 ); gWet = smoothstep( .08, .75, vGrime.g + ( g1 - .5 ) * .45 );
    vec3 mud = mix( mix( vec3( .215, .155, .104 ), vec3( .165, .115, .074 ), g2 ), mix( vec3( .054, .034, .0205 ), vec3( .038, .0235, .014 ), g1 ), gWet ) * ( .66 + .34 * g3 + .36 * g0 );
    gc = mix( gc, mix( gc * mix( vec3( .74, .64, .52 ), vec3( .50, .42, .32 ), gWet ), mud * 1.7 + .02 * gc, .42 ), thin * ( 1. - gCover ) ); { vec3 q = sqrt( diffuseColor.rgb ); float bare = smoothstep( .06, .16, q.r - q.b ) * smoothstep( .30, .48, q.r ), soak = smoothstep( .05, .8, vGrime.g + ( g1 - .5 ) * .3 ) * ( 1. - gCover ); gc *= mix( 1., mix( .46, .86, bare ), soak ); roughnessFactor = mix( roughnessFactor, mix( .34 + .16 * g2, .20 + .22 * g2, bare ), soak ); gBead = soak * smoothstep( .74, .90, gn( vRest * 560. ) ) * smoothstep( .45, .7, g1 ) * bare * exp( - length( vViewPosition ) * .35 ); } diffuseColor.rgb = mix( gc, mud, gCover );
    roughnessFactor = mix( mix( roughnessFactor, .9, gd * .7 ), mix( .94, .34 + .34 * g2 + .12 * g3, gWet ), max( gCover, thin * .6 * gWet ) ); metalnessFactor *= 1. - gCover; gHigh = gCover * ( .0010 + .0030 * smoothstep( 0., .5, over ) * ( .5 + g1 ) + .0016 * g2 + .0007 * g3 ) + gBead * .00042;
  }`);
    put('fragmentShader', '#include <clearcoat_normal_fragment_begin>', `if ( gCover + gBead > .01 ) { vec3 gx = dFdx( - vViewPosition ), gy = dFdy( - vViewPosition ), a = cross( gy, normal ), b = cross( normal, gx ); float det = dot( gx, a ), dx = dFdx( gHigh ), dy = dFdy( gHigh ); vec3 gg = sign( det ) * ( dx * a + dy * b ); normal = normalize( abs( det ) * normal - clamp( gg, - abs( det ) * 1.4, abs( det ) * 1.4 ) ); }\n`, true);
    if (s.fragmentShader.includes('float lookSkin = 0.')) put('fragmentShader', '#include <lights_physical_fragment>', 'lookSkin *= 1. - gCover; lookCloth *= 1. - gCover;\n', true);
  }; m.customProgramCacheKey = () => key + '|grime'; m.needsUpdate = true; return m;
}
/** What a material does to its shader when it is clean. */
export const unsoiled = (m) => before.get(m) ?? [m.onBeforeCompile, m.customProgramCacheKey];
/** Whether a material shows dirt already. */
export const soiled = (m) => dirty.has(m);
/** The same material once more, for somebody else who gets dirty by themselves. */
const twinOf = (m, scene) => { const n = m.clone(), [make, key] = clean.get(m) ?? [m.onBeforeCompile, m.customProgramCacheKey]; n.customProgramCacheKey = key; n.onBeforeCompile = (s, r) => { make?.call(n, s, r); if (s.uniforms.eyesNear) s.uniforms.eyesNear = { value: 0 }; const w = weaveOf(scene); if (w && s.uniforms.swD) Object.assign(s.uniforms, w); }; return n; };   // you do not look through their eyes (see eyes.js)

export class Grime {
  /** scene: the body with its skinned meshes. own: true if it may change the materials it finds, false to make copies of its own. */
  constructor(scene, own = true, whole = true) { this.job = this.steps(scene, own); if (whole) { while (!this.job.next().done); this.job = null; } }
  /** The same, a little at a time. */
  static async slowly(scene, own) { const g = new Grime(scene, own, false); await calmly(g.job); g.job = null; return g; }
  *steps(scene, own) {
    const meshes = []; const hairdo = []; scene.traverse((o) => { if (o.isSkinnedMesh) (o.userData.hairdo || o.userData.outfit ? hairdo : meshes).push(o); }); const box = new THREE.Box3(), v = V(); this.scene = scene;
    for (const o of meshes) { if (!o.geometry.boundingBox) { const b = new THREE.Box3(), p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { b.expandByPoint(v.fromBufferAttribute(p, i)); if (i % 4000 === 0) yield; } o.geometry.boundingBox = b; } if (![o.material].flat().some((m) => m.isMeshStandardMaterial && !CLEAN.test(m.name))) continue; box.union(o.geometry.boundingBox.clone().applyMatrix4(o.bindMatrix)); } box.expandByScalar(CELL * 1.5); const size = box.getSize(V()), dim = this.dim = size.toArray().map((x) => Math.max(2, Math.ceil(x / CELL))); this.from = box.min.clone(); this.data = new Uint8Array(dim[0] * dim[1] * dim[2] * 4); this.val = new Float32Array(dim[0] * dim[1] * dim[2] * 3);
    const t = this.tex = new THREE.Data3DTexture(this.data, ...dim); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; this.u = { gDirt: { value: t }, gFrom: { value: this.from }, gSize: { value: V(dim[0] * CELL, dim[1] * CELL, dim[2] * CELL) }, gOn: { value: 0 } };
    const done = new Map(), mine = (m) => { if (!done.has(m)) { let n = m; if (!own) n = twinOf(m, scene); else if (clean.has(m)) [m.onBeforeCompile, m.customProgramCacheKey] = clean.get(m); else clean.set(m, [m.onBeforeCompile, m.customProgramCacheKey]); done.set(m, soil(n, this.u)); } return done.get(m); }; for (const o of [...meshes, ...hairdo]) o.material = Array.isArray(o.material) ? o.material.map(mine) : mine(o.material);   // another hairstyle or outfit gets dirty too, but comes and goes (hair/wear.js, outfit/wear.js)
    // points all over the surface, about one in every little cube, with the bones that move them
    const seen = new Set(), at = [], bone = [], weight = [], set = []; this.sets = []; for (const o of meshes) {
      if (![o.material].flat().some((m) => dirty.has(m))) continue; let s = this.sets.findIndex((x) => x.k === o.skeleton && x.b.equals(o.bindMatrix)); if (s < 0) { s = this.sets.length; this.sets.push({ k: o.skeleton, b: o.bindMatrix, m: null }); } const g = o.geometry.attributes, p = g.position, hair = /hair|strand/i.test(o.name + [o.material].flat()[0].name); for (let i = 0; i < p.count; i += hair ? 3 : 1) { if (i % 3000 === 0) yield; v.fromBufferAttribute(p, i).applyMatrix4(o.bindMatrix); const key = ((v.x + 4) / NEAR | 0) + 1e3 * ((v.y + 4) / NEAR | 0) + 1e6 * ((v.z + 4) / NEAR | 0); if (seen.has(key)) continue; seen.add(key); at.push(v.x, v.y, v.z); set.push(s); for (const c of 'XYZW') { bone.push(g.skinIndex['get' + c](i)); weight.push(g.skinWeight['get' + c](i)); } }
    }
    this.n = set.length; this.rest = Float32Array.from(at); this.bone = Uint16Array.from(bone); this.weight = Float32Array.from(weight); this.set = Uint8Array.from(set); this.soak = 0; { const top = box.max.y, s = Math.sin; this.most = Float32Array.from(set, (_, i) => { const x = at[i * 3], y = at[i * 3 + 1], z = at[i * 3 + 2], n = .5 + .27 * s(x * 17 + 2.1 * s(z * 13 + y * 9)) * s(y * 15 + 1.7 * s(x * 11)) + .23 * s(x * 37 + y * 29 + 1.3 * s(z * 41)) * s(y * 43 - z * 31), head = clamp((y - (top - .36)) / .06, 0, 1); return clamp(.06 + .72 * n + .10 * head, 0, 1) * (1 - .22 * head); }); } this.world = new Float32Array(this.n * 3); this.turn = 0; this.dirty = false; this.load = 0; this.wait = 0; this.level = 0; this.cellOf = new Int32Array(this.n * 4); const [X, Y] = dim; for (let i = 0; i < this.n; i++) { if (i % 500 === 0) yield; const c = [0, 1, 2].map((k) => (at[i * 3 + k] - this.from.getComponent(k)) / CELL - .5), f = c.map(Math.floor), q = c.map((a, k) => (a - f[k] > .5 ? 1 : 0)), far = [0, 1, 2].sort((a, b) => Math.abs(c[b] - f[b] - .5) - Math.abs(c[a] - f[a] - .5)), id = (o) => clamp(f[0] + o[0], 0, X - 1) + X * clamp(f[1] + o[1], 0, Y - 1) + X * Y * clamp(f[2] + o[2], 0, dim[2] - 1); this.cellOf[i * 4] = id(q); far.reverse().forEach((k, j) => { const o = [...q]; o[k] = 1 - o[k]; this.cellOf[i * 4 + 1 + j] = id(o); }); } const near4 = new Set(this.cellOf), near8 = new Set(near4); this.cells = near4.size; for (let i = 0; i < this.n; i++) { if (i % 1000 === 0) yield; const f = [0, 1, 2].map((k) => Math.floor((at[i * 3 + k] - this.from.getComponent(k)) / CELL - .5)); for (let c = 0; c < 8; c++) near8.add(clamp(f[0] + (c & 1), 0, X - 1) + X * clamp(f[1] + (c >> 1 & 1), 0, Y - 1) + X * Y * clamp(f[2] + (c >> 2), 0, dim[2] - 1)); } this.list = Int32Array.from(near8); // the places at the surface first, then those around them
  }
  /** Where the points are now. Only one part in every call, so it costs little. */
  pose(part = 3) {
    this.scene.getWorldPosition(this.at ??= V()); for (const s of this.sets) s.m = s.k.boneMatrices; const a = this.turn = (this.turn + 1) % part, { rest, bone, weight, world } = this; for (let i = a; i < this.n; i += part) { const M = this.sets[this.set[i]].m, x = rest[i * 3], y = rest[i * 3 + 1], z = rest[i * 3 + 2]; let X = 0, Y = 0, Z = 0; for (let k = 0; k < 4; k++) { const w = weight[i * 4 + k]; if (!w) continue; const e = bone[i * 4 + k] * 16; X += w * (M[e] * x + M[e + 4] * y + M[e + 8] * z + M[e + 12]); Y += w * (M[e + 1] * x + M[e + 5] * y + M[e + 9] * z + M[e + 13]); Z += w * (M[e + 2] * x + M[e + 6] * y + M[e + 10] * z + M[e + 14]); } world[i * 3] = X; world[i * 3 + 1] = Y; world[i * 3 + 2] = Z; } return [a, part];
  }
  /** kind: 0 mud, 1 wet, 2 dust. Never less than before. */
  add(i, kind, n, most = 1, wide = 4) { for (let k = 0; k < wide; k++) { const c = this.cellOf[i * 4 + k] * 3 + kind, v = this.val[c], to = k ? n * .8 : n; if (v < most) { this.val[c] = Math.min(most, v + (most - v) * to); this.dirty = true; } } }
  /** What the body touches now. map: the ground. down: 0..1, lying on it. moved: how fast it slides over it. */
  touch(map, dt, { down = false, moved = 0, flying = false } = {}) {
    if (!(dt > 0)) return; const root = this.scene.getWorldPosition(this.at ??= V()), pit = map.course ? null : map.mud.pit(root.x, root.z); const deep = pit || map.course ? 0 : WATER - map.terrain(root.x, root.z); if (deep > .02) { this.water(dt, deep); this.dry(dt); return; } const paved = down && !pit ? map.paved(root.x, root.z) : 0; if (down && !pit && !(paved > .5)) { this.grass(map, root, dt, moved); this.dry(dt); return; } if (!pit && !down) { if (flying) this.pose(); this.dry(dt); return; } const [a, part] = this.pose(), t = dt * part, w = this.world, slow = 1 - Math.exp(-t * 4.2), dust = (1 - Math.exp(-t * (.10 + moved * .9))) * .6, limit = .42, more = (this.soak = pit && down ? Math.min(1, this.soak + dt / 24) : this.soak) * .62, band = down ? .05 : .13, hAt = pit ? 0 : map.height(root.x, root.z), ex = pit ? 0 : (map.height(root.x + .4, root.z) - map.height(root.x - .4, root.z)) / .8, ez = pit ? 0 : (map.height(root.x, root.z + .4) - map.height(root.x, root.z - .4)) / .8;
    for (let i = a; i < this.n; i += part) { const x = w[i * 3], y = w[i * 3 + 1], z = w[i * 3 + 2]; if (pit) { if (!pit.inside(x, z)) continue; const m = pit.read(pit.much, x, z); if (m < .3) continue; const h = pit.level + pit.read(pit.high, x, z), d = Math.max(h, pit.level + (m > .6 ? -.105 : -9)) - y; if (d < -band) continue; const deep = d > -.006 ? 1 : (1 + d / band) * .8, cap = down ? this.most[i] : Math.max(.74, this.most[i]); this.add(i, 0, slow * deep, (cap + (1 - cap) * more) * (.45 + .55 * deep)); this.add(i, 1, Math.min(1, slow * 1.6), .55 + .45 * deep); } else { if (down === false) continue; const d = hAt + ex * (x - root.x) + ez * (z - root.z) - y; if (d > -.02) this.add(i, 2, dust * this.most[i] * 1.5, limit * (.5 + .5 * this.most[i])); } }
    // walking throws small drops against boots and legs
    if (pit && !down && moved > .5) for (let k = Math.random() < dt * moved * 34 ? 5 : 0; k; k--) { const i = Math.random() * this.n | 0, up = w[i * 3 + 1] - root.y, high = .52 * Math.random() ** 1.6; for (let j = 0; j < 60; j++) { const q = (i + j * 7) % this.n, y = w[q * 3 + 1] - root.y; if (y > 0 && y < high) { this.add(q, 0, .30 + .3 * Math.random(), .74, 1 + (Math.random() * 3 | 0)); this.add(q, 1, .9, 1); break; } } } this.dry(dt);
  }
  /** Less than before, for one place: mud, wet and dust. */
  less(i, mud, wet) { for (let k = 0; k < 4; k++) { const c = this.cellOf[i * 4 + k] * 3, v = this.val; v[c] *= mud; v[c + 1] *= wet; v[c + 2] *= mud; } this.dirty = true; }
  /** The hose: clean and wet where the water hits. p: where, r: how wide it spreads. */
  rinse(p, r, dt) { const [a, part] = this.pose(), w = this.world, k = Math.exp(-dt * part * 4.5), more = Math.min(1, dt * part * 8), R = r * r; for (let i = a; i < this.n; i += part) { const x = w[i * 3] - p.x, y = w[i * 3 + 1] - p.y, z = w[i * 3 + 2] - p.z, q = x * x + z * z; if (q > R || y > r || (y < -.55 || (y < -r && q > R * .4))) continue; this.less(i, y < -r ? .5 + .5 * k : k, 1); this.add(i, 1, y < -r ? more * .5 : more, 1); } this.soak *= Math.exp(-dt * .5); }
  /** Everything under water gets washed and soaked; the deeper somebody stands in it, the sooner the rest is clean too. */
  water(dt, deep) { const up = deep > .3 ? Math.exp(-dt * .55 * Math.min(1.3, deep)) : 1, [a, part] = this.pose(), t = dt * part, w = this.world, off = Math.exp(-t * 1.1), v = this.val; for (let i = a; i < this.n; i += part) { if (w[i * 3 + 1] > WATER + .01) continue; for (let k = 0; k < 4; k++) { const c = this.cellOf[i * 4 + k] * 3; v[c] = v[c] < .02 ? 0 : v[c] * off; v[c + 2] = v[c + 2] < .02 ? 0 : v[c + 2] * off; v[c + 1] += (1 - v[c + 1]) * Math.min(1, t * 9); } } if (up < 1) { const soaked = (1 - up) * .55; for (const c of this.list) { const i = c * 3; v[i] = v[i] < .03 ? 0 : v[i] * up; v[i + 2] = v[i + 2] < .03 ? 0 : v[i + 2] * up; v[i + 1] += Math.max(0, .75 - v[i + 1]) * soaked; } } this.soak = 0; this.dirty = true; }
  /** Crawling and rolling in the grass: it rubs the mud off where the body touches it, and dries. */
  grass(map, root, dt, moved) {
    const [a, part] = this.pose(), t = dt * part, w = this.world, go = Math.min(1.6, moved), rub = Math.exp(-t * (.10 + 1.5 * go)), towel = Math.exp(-t * (.12 + 1.3 * go)), h = map.height(root.x, root.z), ex = (map.height(root.x + .4, root.z) - map.height(root.x - .4, root.z)) / .8, ez = (map.height(root.x, root.z + .4) - map.height(root.x, root.z - .4)) / .8;
    for (let i = a; i < this.n; i += part) if (w[i * 3 + 1] - h - ex * (w[i * 3] - root.x) - ez * (w[i * 3 + 2] - root.z) < .09) this.less(i, rub, towel);
    // the blades reach nearly everywhere, and what is loose falls off
    const all = Math.exp(-dt * .11 * go), air = Math.exp(-dt * .13 * go), v = this.val; for (const c of this.list) { const i = c * 3; v[i] = v[i] < .03 ? 0 : v[i] * all; v[i + 1] *= air; v[i + 2] = v[i + 2] < .03 ? 0 : v[i + 2] * all; } this.soak *= all; this.dirty = true;
  }
  /** Drops that fly against somebody. True if they stick. */
  caught(x, y, z, size) {
    const c = this.at; if (!c || this.scene.parent?.visible === false || Math.abs(x - c.x) > 1.3 || Math.abs(z - c.z) > 1.3 || y < c.y - .1 || y > c.y + 2.2) return false; const w = this.world, r = .035 + size * 1.6; let best = -1, least = r * r; for (let i = 0; i < this.n; i += 2) { const a = w[i * 3] - x, b = w[i * 3 + 1] - y, d = w[i * 3 + 2] - z, q = a * a + b * b + d * d; if (q < least) { least = q; best = i; } } if (best < 0) return false; const k = Math.min(.7, .24 + size * 12); this.add(best, 0, k, .86, size > .012 ? 4 : 2); this.add(best, 1, .9, 1, 4); return true;
  }
  /** Mud slowly dries; what changed goes to the picture. */
  dry(dt) {
    if ((this.wait -= dt) > 0) return; const step = .05 - Math.min(0, this.wait); this.wait = .05; if (!this.dirty && !(this.wetness > .01)) return; const v = this.val, d = this.data, k = Math.exp(-step / 95); let wet = 0, all = 0, mud = 0, water = 0; for (let j = 0, { list } = this; j < list.length; j++) { const a = list[j] * 3, o = list[j] * 4; if (v[a + 1] > 0) { v[a + 1] *= k; if (v[a + 1] < .01) v[a + 1] = 0; wet = Math.max(wet, v[a + 1]); } d[o] = v[a] * 255; d[o + 1] = v[a + 1] * 255; d[o + 2] = v[a + 2] * 255; if (j >= this.cells) continue; all += v[a] + v[a + 2] * .5; mud += v[a] * (.8 + .2 * v[a + 1]); water += v[a + 1] * Math.max(0, 1 - 1.4 * v[a]); } this.wetness = wet; this.level = all; this.wetShare = water / this.cells; this.mudShare = mud / this.cells; this.load = clamp((mud / this.cells - .03) / .55 + .45 * this.wetShare, 0, 1); this.u.gOn.value = all + wet > .01 ? 1 : 0; this.tex.needsUpdate = true; this.dirty = false;
  }
  /** load: 0..1, how much mud hangs on the whole body, and with it the weight. */
  get isDirty() { return this.level > 6; }
  /** Clean and dry at once. */
  wash() { this.val.fill(0); this.data.fill(0); this.soak = 0; this.dirty = true; this.wait = 0; this.dry(.001); }
  dispose() { this.tex.dispose(); }
}
