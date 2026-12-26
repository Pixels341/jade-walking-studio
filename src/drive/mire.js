// Mud on a car: thrown up behind the wheels, over the sills, the tail and the nose, with drops farther up. It dries and turns pale.
import * as THREE from 'three';
import { glows } from './glow.js';
import { NOISE3 } from '../grime.js';
import { CELL, Wash } from './wash.js';

const SKIP = /^(interior|steering|needle|popup)/, FORK = /^steering$/, V = new THREE.Vector3(), COVER = `
  float mCover = 0.; vec2 mW = mRun.x > .5 ? texture( mWash, ( vWash - mLo ) * mInv ).rg : vec2( 1., 0. );
  if ( mMud.x + mMud.y > .004 ) {
    vec3 p = vMire; float n1 = gn( p * vec3( 7., 9., 4.5 ) + 3. ), n2 = gn( p * 26. ), n3 = gn( p * 88. ), n = n1 * .46 + n2 * .34 + n3 * .20, a = 0., near = 0., still = clamp( mW.x + ( n2 - .5 ) * 1.6 * mW.x * ( 1. - mW.x ), 0., 1. ), some = smoothstep( .02, .30, still );
#if MPART == 1
    float r = length( p.yz ) / mAxle.y; a = mMud.y * ( .42 + .55 * smoothstep( .72, .98, r ) ); near = mMud.y;
#else
    float low = 1. - smoothstep( .10, .80, p.y ), fan = 0.; for ( int i = 0; i < 2; i ++ ) { float d = ( i == 0 ? mAxle.x : - mAxle.x ) - p.z, h = p.y - mAxle.y; fan = max( fan, smoothstep( -.62, -.15, d ) * ( 1. - smoothstep( .15, 1.55, d ) ) * ( 1. - smoothstep( -.05, .62, h + .22 * max( d, 0. ) ) ) ); } fan *= smoothstep( .35, .60, abs( p.x ) );
    float tail = smoothstep( mAxle.z - .50, mAxle.z - .06, - p.z ) * ( 1. - smoothstep( .30, 1.10, p.y ) ), nose = smoothstep( mAxle.z - .50, mAxle.z - .05, p.z ) * ( 1. - smoothstep( .18, .72, p.y ) );
    near = clamp( .12 + .55 * low + fan + tail + .6 * nose, 0., 1. ); a = mMud.x * ( .50 * low * low + .92 * fan + .80 * tail + .52 * nose );
    if ( mAxle.w > .5 ) { float l = 1. - smoothstep( .30, 1.12, p.y ), under = smoothstep( mAxle.x - .55, mAxle.x + .30, abs( p.z ) ) * ( 1. - smoothstep( .55, 1.02, p.y ) ); near = clamp( .22 + .78 * l + .4 * under, 0., 1. ); a = mMud.x * ( .72 * l + .34 * under ); }
#if MPART == 2
    a *= .35; near = .30;
#endif
#endif
    a *= still; near *= some;
    float over = a * 1.42 - n - .04; vec3 q = p * vec3( 1., 1., .6 ); float s = gn( q * 46. ), t = gn( q * 118. + 5. ), k = clamp( mMud.x * near, 0., 1. ), drop = smoothstep( 0., .045, s - mix( .97, .70, k ) ) * step( .01, k ), fleck = smoothstep( 0., .05, t - mix( .99, .77, k ) ) * step( .01, k );
    float sheet = smoothstep( 0., .12, over ); mCover = max( sheet, max( drop, fleck ) * .96 ); float film = smoothstep( -.42, .12, over ) * .45 * some, wet = smoothstep( .05, .8, max( mMud.z, mW.y * 1.1 ) + ( n1 - .5 ) * .4 );
    vec3 mud = mix( mix( vec3( .215, .155, .104 ), vec3( .165, .115, .074 ), n2 ), mix( vec3( .054, .034, .0205 ), vec3( .038, .0235, .014 ), n1 ), wet ) * ( .70 + .34 * n3 + .28 * n2 );
    float full = max( mCover, film ); diffuseColor.rgb = mix( mix( diffuseColor.rgb, mud * 1.35, film ), mud, mCover ); roughnessFactor = mix( roughnessFactor, mix( .94, .36 + .30 * n2, wet ), full ); metalnessFactor *= 1. - full; diffuseColor.a = mix( diffuseColor.a, 1., max( mCover, film * .7 ) );
    float high = sheet * ( .0012 + .0040 * smoothstep( 0., .5, over ) + .0018 * n2 + .0008 * n3 ) + max( drop, fleck ) * .0014; vec3 gx = dFdx( - vViewPosition ), gy = dFdy( - vViewPosition ), ca = cross( gy, normal ), cb = cross( normal, gx ); float det = dot( gx, ca ); vec3 gg = sign( det ) * ( dFdx( high ) * ca + dFdy( high ) * cb ); normal = normalize( abs( det ) * normal - clamp( gg, - abs( det ) * 1.2, abs( det ) * 1.2 ) ); mCover = full;
  }
  vec3 dx = dFdx( vWash ), dy = dFdy( vWash ), gx1 = dFdx( - vViewPosition ), gy1 = dFdy( - vViewPosition );
  if ( mW.y > .012 ) { // water: a thin film, streaks that run down and drops that stay
    vec3 p = vWash; float px = length( abs( dx ) + abs( dy ) ), w = mW.y * ( 1. - .75 * mCover ), kr = smoothstep( .10, .75, mW.y ) * ( 1. - smoothstep( .006, .020, px ) ), kb = smoothstep( .02, .35, mW.y ) * ( 1. - smoothstep( .0016, .0052, px ) ); const float e = .0012; vec2 h0 = drops( p ), hx = drops( p + vec3( e, 0., 0. ) ), hy = drops( p + vec3( 0., e, 0. ) ), hz = drops( p + vec3( 0., 0., e ) );
    float st = h0.x * kr, bd = h0.y * kb; vec2 hi = vec2( kr * .0013, kb * .0019 ); vec3 slope = vec3( dot( hx - h0, hi ), dot( hy - h0, hi ), dot( hz - h0, hi ) ) / e; float wetter = clamp( w * ( .55 + .45 * max( st, bd ) ), 0., 1. ); vec3 ca = cross( gy1, normal ), cb = cross( normal, gx1 ); float det = dot( gx1, ca ); vec3 gg = clamp( sign( det ) * ( dot( slope, dx ) * ca + dot( slope, dy ) * cb ), - abs( det ) * .9, abs( det ) * .9 ) * ( 1. - mCover ); vec3 wn = abs( det ) > 1e-12 ? normalize( abs( det ) * normal - gg ) : normal;
    roughnessFactor = mix( roughnessFactor, .07, wetter * .9 ); diffuseColor.rgb *= 1. - .16 * wetter; normal = wn;
#ifdef USE_CLEARCOAT
    clearcoatNormal = normalize( mix( clearcoatNormal, wn, min( 1., st + bd ) ) );
#endif
#if MPART == 2
    diffuseColor.a = max( diffuseColor.a, min( .30, .34 * bd + .16 * st ) );
#endif
  }
`;
const PLAIN = new THREE.Data3DTexture(new Uint8Array([255, 0]), 1, 1, 1); PLAIN.format = THREE.RGFormat; PLAIN.unpackAlignment = 1; PLAIN.needsUpdate = true;

function soil(m, u, part) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey?.() ?? '';
  m.onBeforeCompile = (s, r) => {
    was?.call(m, s, r); Object.assign(s.uniforms, u); const put = (k, a, b, before) => { if (!s[k].includes(a)) throw new Error('shader: ' + a); s[k] = s[k].replace(a, before ? b + a : a + b); };
    put('vertexShader', '#include <common>', `\nvarying vec3 vMire; varying vec3 vWash; uniform mat4 mCar;${part === 1 || /attribute vec3 carAt/.test(s.vertexShader) ? '' : ' attribute vec3 carAt;'}`); put('vertexShader', '#include <begin_vertex>', `\nvMire = ${part === 1 ? 'position' : 'carAt'}; vWash = ${part === 1 ? '( mCar * modelMatrix * vec4( position, 1. ) ).xyz' : 'carAt'};`);
    put('fragmentShader', '#include <common>', `\n#define MPART ${part}\nvarying vec3 vMire; varying vec3 vWash; uniform vec3 mMud, mLo, mInv; uniform vec4 mAxle, mRun; uniform highp sampler3D mWash;\n${NOISE3}\nvec2 drops( vec3 p ) { vec3 c = p * 64. + vec3( 0., 0., p.y * 9. ), i = floor( c ), f = c - i, h = fract( sin( vec3( dot( i, vec3( 127.1, 311.7, 74.7 ) ), dot( i, vec3( 269.5, 183.3, 246.1 ) ), dot( i, vec3( 113.5, 271.9, 124.6 ) ) ) ) * 43758.5453 ); float r = .14 + .32 * h.z * h.z, d = length( ( f - .5 - ( h - .5 ) * ( .96 - 2. * r ) ) * vec3( 1., .82, 1. ) ); return vec2( smoothstep( .50, .80, gn( vec3( p.x * 26., p.y * 3.4 + mRun.y, p.z * 26. ) ) ), smoothstep( r, r * .35, d ) * step( .30, h.x ) ); }`); put('fragmentShader', '#include <emissivemap_fragment>', COVER, true); put('fragmentShader', '#include <emissivemap_fragment>', '\ntotalEmissiveRadiance *= 1. - .8 * mCover;');
    put('fragmentShader', '#include <lights_physical_fragment>', '\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= 1. - mCover;\n#endif'); if (part === 1) glows(s, .012);
  }; m.customProgramCacheKey = () => key + '|mire' + part; m.needsUpdate = true;
}

export class Mire {
  constructor(view) {
    this.view = view; const { spec, root } = view; this.mud = this.wheel = this.wet = 0; this.u = { mMud: { value: new THREE.Vector3() }, mAxle: { value: new THREE.Vector4(spec.wheelbase / 2, spec.radius, spec.half[1], spec.saddle ? 1 : 0) }, mWash: { value: PLAIN }, mLo: { value: new THREE.Vector3() }, mInv: { value: new THREE.Vector3(1, 1, 1) }, mRun: { value: new THREE.Vector4() }, mCar: { value: new THREE.Matrix4() } }; this.grid = null; this.tick = 0; this.shared = new Set(); this.copies = new Map(); this.done = new WeakSet(); this.mine = [];
    const inv = view.body.matrixWorld.clone().invert(), m = new THREE.Matrix4(); this.each((o, part) => { this.shared.add(o.material); if (part === 1 || o.geometry.attributes.carAt) return; const p = o.geometry.attributes.position, at = new Float32Array(p.count * 3); m.multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < p.count; i++) V.fromBufferAttribute(p, i).applyMatrix4(m).toArray(at, i * 3); o.geometry.setAttribute('carAt', new THREE.BufferAttribute(at, 3)); });
    for (const l of Object.values(view.lamp)) this.shared.delete(l);
  }
  each(fn) { for (const [name, top] of Object.entries(this.view.part)) { if (SKIP.test(name) && !(this.view.spec.saddle && FORK.test(name))) continue; const part = /^(wheel|caliper)/.test(name) ? 1 : name === 'windscreen' ? 2 : 0; top.traverse((o) => { if (o.isMesh && !o.userData.fitted && ![o.material].flat().some((m) => !m.isMeshStandardMaterial)) fn(o, part); }); } }
  /** After the paint, the glass or the wheels have changed: everything outside can get dirty. */
  fit() { this.each((o, part) => { o.material = Array.isArray(o.material) ? o.material.map((m) => this.own(m, part)) : this.own(o.material, part); }); for (const o of this.view.parts?.meshes() ?? []) this.dress(o); }
  /** Something from the shop that was fitted on: its material may belong to other vehicles too, so it gets a copy. */
  dress(o) { if (o.userData.clean || !o.geometry.attributes.carAt) return; if (!this.done.has(o.material) && o.material.name !== 'part trim') this.shared.add(o.material); o.material = this.own(o.material, 0); }
  own(m, part) {
    if (this.done.has(m)) return m; if (this.shared.has(m)) { const k = m.uuid + part; let c = this.copies.get(k); if (!c) { c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; soil(c, this.u, part); this.copies.set(k, c); this.done.add(c); this.mine.push(c); } return c; } soil(m, this.u, part); this.done.add(m); return m;
  }
  /** Works out where the outside of the vehicle is, a few milliseconds at a time. True when it is done. */
  prepare(ms = 4) { if (this.grid) return true; this.job ??= this.work(); const end = performance.now() + ms; while (performance.now() < end) if (this.job.next().done) { this.job = null; break; } return !!this.grid; }
  * work() {
    const { spec, root } = this.view, inv = root.matrixWorld.clone().invert(), list = [], wheels = []; let high = .5; this.each((o, part) => { const g = o.geometry; list.push([g, part === 1 ? inv.clone().multiply(o.matrixWorld) : null]); if (g.attributes.carAt) for (let i = 0, p = g.attributes.carAt; i < p.count; i += 3) high = Math.max(high, p.getY(i)); }); for (const [name, top] of Object.entries(this.view.part)) if (/^wheel/.test(name)) { V.setFromMatrixPosition(top.matrixWorld).applyMatrix4(inv); wheels.push([V.x, V.z]); }
    const w = new Wash({ half: spec.half, high: Math.min(2.4, high) }, { base: spec.wheelbase / 2, radius: spec.radius, long: spec.half[1], saddle: !!spec.saddle }, wheels), a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0]; let n = 0;
    for (const [g, m] of list) { const p = m ? g.attributes.position : g.attributes.carAt, I = g.index, many = I ? I.count : p.count, get = (i, out) => { V.fromBufferAttribute(p, I ? I.getX(i) : i); if (m) V.applyMatrix4(m); V.toArray(out); }; for (let i = 0; i + 2 < many; i += 3) { get(i, a); get(i + 1, b); get(i + 2, c); w.triangle(a, b, c); if (++n % 400 === 0) yield; } }
    w.close(); yield; const t = this.tex = new THREE.Data3DTexture(w.data, ...w.dim); t.format = THREE.RGFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; w.bake(); t.needsUpdate = true; this.u.mWash.value = t; this.u.mLo.value.set(...w.lo); this.u.mInv.value.set(...w.dim.map((x) => 1 / (x * CELL))); this.u.mRun.value.x = 1; this.grid = w;
  }
  /** Water from the hose at p, in the vehicle's own frame. Returns { off: how much mud just came off, left: 0..1 of all of it, done } */
  hose(p, dt, wide, power) {
    const g = this.grid; if (!g) return null; if (Math.abs(g.fresh - this.mud - this.wheel) > .03 && !this.ending) g.judge(this.mud, this.wheel); const off = g.spray(p, dt, wide, power); let done = false; if ((this.look = (this.look ?? 0) - dt) <= 0) { this.look = .12; g.count(); if (!this.ending && this.mud + this.wheel > 0 && g.share < .08) { this.ending = done = true; } } return { off: this.mud + this.wheel > .02 ? off : 0, left: this.mud + this.wheel > 0 && !this.ending ? g.share : 0, done };
  }
  /** Right before the picture: where the vehicle is, for its wheels. */
  sync() { if (this.grid) this.u.mCar.value.copy(this.view.root.matrixWorld).invert(); }
  /** much: how muddy it is under the wheels, fast: how much of it flies. */
  splash(dt, much, fast, slide) { this.ending = false; if (this.grid?.touched) { this.more = (this.more ?? 0) + dt * much * (.10 + .035 * fast + .05 * slide); if (this.more > .02) { this.grid.soil(Math.min(.6, this.more)); this.more = 0; } } this.wheel = Math.min(1, this.wheel + dt * much * (1 + fast * .3)); this.mud = Math.min(1, this.mud + dt * much * (.018 * fast + .035 * slide) * (1.15 - this.mud)); this.wet += (1 - this.wet) * Math.min(1, dt * 3); }
  update(dt, speed, out) { this.wet *= Math.exp(-dt / 70); if (out) this.wheel = Math.max(this.wheel - dt * speed * .012 * this.wheel, Math.min(this.wheel, .42)); if (this.ending) { this.rinse(dt * 1.6); if (!this.mud && !this.wheel) this.ending = false; } this.u.mMud.value.set(this.mud, this.wheel, this.wet); const g = this.grid; if (!g) return; if (speed > .3 && g.touched) g.roll(Math.min(1, dt * speed * 2)); if (g.changed || g.damp) { this.tick += dt; if (this.tick > .2) { g.dry(this.tick); this.tick = 0; } this.u.mRun.value.y = (this.u.mRun.value.y + dt * 1.5) % 256; if ((this.due = (this.due ?? 0) - dt) <= 0 && g.bake()) { this.due = .03; this.tex.needsUpdate = true; } } }
  get isDirty() { const k = this.grid?.touched ? this.grid.share : 1; return !this.ending && (this.mud * k > .05 || this.wheel * k > .1); }
  /** Washed bit by bit, as in the paint shop. */
  rinse(dt) { const k = Math.exp(-dt * 1.5); this.mud = this.mud < .01 ? 0 : this.mud * k; this.wheel = this.wheel < .01 ? 0 : this.wheel * k; if (!this.mud && !this.wheel) this.grid?.clear(); }
  wash() { this.mud = this.wheel = this.wet = 0; this.ending = false; if (this.grid) { this.grid.clear(); this.grid.wet.fill(0); this.grid.changed = true; } this.u.mMud.value.set(0, 0, 0); }
  dispose() { for (const m of this.mine) m.dispose(); this.tex?.dispose(); }
}
