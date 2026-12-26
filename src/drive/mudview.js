// How the mud holes look: a fine wet surface that shows every print and rut, puddles that mirror the sky, and rings on the water.
import * as THREE from 'three';
import { glows } from './glow.js';
import { FINE, POOL, mudAmount } from './mud.js';
import { AIR, HOLE, NOISE, picture } from './land.js';

const STEP = 2, RINGS = 10, CUT = 256, MOST = 6, FAR = 185;

function material(pit, tex, rings) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 1, transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); m.name = 'mud';
  const u = { mH: { value: tex }, mC: { value: picture('soil') }, mN: { value: picture('soil_n') }, mBox: { value: new THREE.Vector4(pit.x0, pit.z0, pit.w * FINE, pit.h * FINE) }, mRing: rings };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, AIR); const box = 'uniform sampler2D mH; uniform vec4 mBox; vec2 mUv( vec2 p ) { return ( p - mBox.xy + .5 * ' + FINE.toFixed(4) + ' ) / mBox.zw; }\n';
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorld; ' + box).replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 mq = texture2D( mH, mUv( transformed.xz ) ); transformed.y += max( mq.r, ' + (POOL - .002).toFixed(4) + ' * step( .6, mq.g ) - step( mq.g, .6 ) ); vWorld = transformed;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWorld; uniform sampler2D mC, mN; uniform vec4 mRing[ ${RINGS} ]; uniform float uTime; ${NOISE}\n${box}`)
      .replace('#include <map_fragment>', `vec2 mw = vWorld.xz, mt = mUv( mw ), mp = ${FINE.toFixed(4)} / mBox.zw; vec4 mq = texture2D( mH, mt ); if ( mq.g < .02 ) discard;
      float ma = texture2D( mH, mt + vec2( mp.x, 0. ) ).r, mb = texture2D( mH, mt - vec2( mp.x, 0. ) ).r, mc = texture2D( mH, mt + vec2( 0., mp.y ) ).r, md = texture2D( mH, mt - vec2( 0., mp.y ) ).r, mfar = smoothstep( 5., 38., length( vViewPosition ) );
      vec2 mslope = vec2( ma - mb, mc - md ) / ${(2 * FINE).toFixed(4)}; float mcurve = ( ma + mb + mc + md ) * .25 - mq.r;
      vec2 mw2 = vec2( mw.x * .8 - mw.y * .6, mw.x * .6 + mw.y * .8 ); vec3 s1 = texture2D( mC, mw * .62 ).rgb, s2 = texture2D( mC, mw2 * .17 ).rgb; float grit = dot( s1, vec3( .33 ) ) / .06, mn1 = ln2( mw * 1.7 ), mn2 = ln2( mw * .31 + 4. ), fine = ln2( mw * 21. );
      float mdeep = ${POOL.toFixed(4)} - mq.r + ( grit - 1. ) * .0035, pool = smoothstep( -.003, .006, mdeep ) * step( .55, mq.g ), above = max( 0., - mdeep );
      float wet = clamp( 1.18 - above * 5.6 + ( mn1 - .5 ) * .55 + ( mn2 - .5 ) * .7 + mq.b * .62 - mcurve * -9., 0., 1. ) * smoothstep( .15, .7, mq.g );
      vec3 dry = mix( vec3( .150, .105, .068 ), vec3( .205, .150, .102 ), mn2 ), damp = mix( vec3( .046, .029, .0175 ), vec3( .066, .042, .025 ), mn1 );
      vec3 mud = mix( dry, damp, smoothstep( 0., .62, wet ) ) * mix( clamp( .52 + .48 * grit, .4, 1.9 ), 1., .45 * wet ) * ( .88 + .24 * fine );
      mud *= 1. - clamp( mcurve * 13., -.25, .42 );
      vec3 murk = mix( vec3( .050, .033, .020 ), vec3( .082, .058, .037 ), mn2 ); mud = mix( mud, mix( mud * .62, murk, 1. - exp( - max( mdeep, 0. ) * 34. ) ), pool );
      diffuseColor.rgb = mud; diffuseColor.a = smoothstep( .06, .34, mq.g + ( grit - 1. ) * .10 + ( fine - .5 ) * .10 );`)
      .replace('#include <roughnessmap_fragment>', `float film = smoothstep( .30, .95, wet ); float roughnessFactor = mix( mix( .93, .30, film ) + ( fine - .5 ) * .10 * film + ( 1. - film ) * .04, .045, pool );
      roughnessFactor = min( 1., roughnessFactor + mfar * .10 * ( 1. - pool ) );`)
      .replace('#include <normal_fragment_maps>', `{ vec3 a1 = texture2D( mN, vec2( mw.x, - mw.y ) * .62 ).xyz * 2. - 1.; float g = mix( .95, .40, film ) * ( 1. - pool ) * ( 1. - .6 * mq.b ); vec2 sl = mslope * ( 1. - pool ) * 1.15;
        vec2 e = vec2( .045, 0. ); float w0 = ln2( mw * 9. ), wx = ln2( ( mw + e.xy ) * 9. ) - w0, wz = ln2( ( mw + e.yx ) * 9. ) - w0; sl += vec2( wx, wz ) * .30 * film * ( 1. - pool ) * ( 1. - mfar );
        if ( pool > 0. ) { vec2 t = vec2( uTime * .11, - uTime * .07 ), q = mw * 5.; float r0 = ln2( q + t ), rx = ln2( q + t + vec2( .12, 0. ) ) - r0, rz = ln2( q + t + vec2( 0., .12 ) ) - r0; vec2 w = vec2( rx, rz ) * .085;
          for ( int i = 0; i < ${RINGS}; i ++ ) { vec4 r = mRing[ i ]; if ( r.w <= 0. ) continue; vec2 d = mw - r.xy; float l = length( d ) + 1e-3, f = l - r.z * .62; w += d / l * sin( f * 46. ) * exp( - f * f * 34. ) * exp( - r.z * 1.7 ) * r.w * .30 / ( .5 + l ); } sl += w * pool; }
        vec3 up = normalize( vec3( - sl.x + a1.x * g, 1., - sl.y - a1.y * g ) ); normal = normalize( ( viewMatrix * vec4( up, 0. ) ).xyz ); }`);
    glows(s);
  }; m.customProgramCacheKey = () => 'jademud'; return m;
}

export class MudView {
  constructor(world) {
    this.mud = world.map.mud; this.world = world; this.rings = { value: Array.from({ length: RINGS }, () => new THREE.Vector4()) }; this.holes = new Map(); this.slots = Array(MOST).fill(null); this.mask = new Uint8Array(CUT * CUT * MOST); const t = this.cuts = new THREE.DataTexture(this.mask, CUT * MOST, CUT, THREE.RedFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; HOLE.hC.value = t;
  }
  *first() {
    for (const p of this.mud.always) { p.make(); yield* this.hole(p); } this.near(new THREE.Vector3(...[-15, 2, 3]), 0);
  }
  /** Only the holes near you are there in full. The others are prepared on the way to them, for ms at a time, and from far away you see dark wet ground. */
  near(eye, ms = 3) {
    const list = this.mud.pits.map((p) => ({ p, d: Math.hypot(p.x - eye.x, p.z - eye.z, Math.max(0, eye.y - p.level) * .7) - Math.max(p.rx, p.rz) })).filter((o) => o.d < FAR).sort((a, b) => a.d - b.d).slice(0, MOST), end = performance.now() + ms; let on = list.filter((o) => this.holes.has(o.p)).map((o) => o.p);
    if (ms) for (const { p } of list) { if (this.holes.has(p)) continue; if (!p.work(Math.max(.5, end - performance.now()))) break; if (this.job?.p !== p) this.job = { p, run: this.hole(p) }; let done = false; do done = this.job.run.next().done; while (!done && performance.now() < end); if (done) { this.job = null; on.push(p); } break; }
    // which part of the picture belongs to which hole
    for (let i = 0; i < MOST; i++) if (this.slots[i] && !on.includes(this.slots[i])) { this.holes.get(this.slots[i]).mesh.visible = false; this.slots[i] = null; HOLE.hB.value[i].set(1e6, 1e6, 1, 1); }
    for (const p of on) if (!this.slots.includes(p)) { const i = this.slots.indexOf(null), o = this.holes.get(p); if (i < 0) break; this.slots[i] = p; for (let j = 0; j < CUT; j++) this.mask.set(o.mask.subarray(j * CUT, (j + 1) * CUT), (j * MOST + i) * CUT); this.cuts.needsUpdate = true; HOLE.hB.value[i].set(p.x0, p.z0, 1 / (p.w * FINE), 1 / (p.h * FINE)); o.mesh.visible = true; o.used = performance.now(); }
    if (this.holes.size > 16) { const old = [...this.holes.values()].filter((o) => !this.slots.includes(o.p) && !this.mud.always.includes(o.p)).sort((a, b) => a.used - b.used)[0]; if (old) { old.mesh.removeFromParent(); old.mesh.geometry.dispose(); old.mesh.material.dispose(); old.t.dispose(); this.holes.delete(old.p); } }
  }
  *hole(p) {
    const { w, h } = p, data = new Uint16Array(w * h * 4), t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; const o = { p, data, t, used: 0 }; for (let j = 0; j < h; j += 24) { this.write(o, j, Math.min(h - 1, j + 23), true); yield; } t.needsUpdate = true;
    o.mask = new Uint8Array(CUT * CUT); for (let j = 0; j < CUT; j++) { if (j % 16 === 0) yield; for (let i = 0; i < CUT; i++) o.mask[j * CUT + i] = mudAmount(p, p.x0 + (i + .5) / CUT * p.w * FINE, p.z0 + (j + .5) / CUT * p.h * FINE) > .40 ? 255 : 0; }
    const a = Math.floor((w - 1) / STEP) + 1, b = Math.floor((h - 1) / STEP) + 1, at = new Int32Array(a * b).fill(-1), pos = [], idx = []; const point = (i, j) => { const k = j * a + i; if (at[k] < 0) { at[k] = pos.length / 3; pos.push(p.x0 + i * STEP * FINE, p.level, p.z0 + j * STEP * FINE); } return at[k]; }, m = (i, j) => p.much[j * STEP * w + i * STEP] > 0;
    for (let j = 0; j < b - 1; j++) { if (j % 12 === 0) yield; for (let i = 0; i < a - 1; i++) { if (!(m(i, j) || m(i + 1, j) || m(i, j + 1) || m(i + 1, j + 1))) continue; const q = point(i, j), r = point(i + 1, j), s = point(i, j + 1), u = point(i + 1, j + 1); idx.push(q, s, r, r, s, u); } }
    yield;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx); g.computeBoundingSphere();
    o.mesh = this.world.add(g, material(p, t, this.rings), 'Mud'); o.mesh.renderOrder = -6; o.mesh.visible = false; p.lo = p.h; p.hi = -1; this.holes.set(p, o);
  }
  write(o, j0, j1, all = false) {
    const { p, data } = o, half = THREE.DataUtils.toHalfFloat, w = p.w; for (let k = j0 * w, end = (j1 + 1) * w; k < end; k++) { data[k * 4] = half(p.high[k]); if (all) data[k * 4 + 1] = half(p.much[k]); data[k * 4 + 2] = half(p.fresh[k]); }
  }
  update(dt, camera) {
    if (camera) this.near(camera.position); this.mud.update(dt); for (const o of this.holes.values()) { const { p } = o; if (p.hi < p.lo) continue; this.write(o, p.lo, p.hi); for (let j = p.lo; j <= p.hi; j++) o.t.addUpdateRange(j * p.w * 4, p.w * 4); o.t.needsUpdate = true; p.lo = p.h; p.hi = -1; }
    this.rings.value.forEach((v, i) => { const r = this.mud.rings[i]; r ? v.set(r.x, r.z, r.t, r.power) : v.set(0, 0, 0, 0); });
  }
}
