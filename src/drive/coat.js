// The paint of one car: colour, finish, design and the pictures on it. Everything is worked out from where a point lies on
// the car, so a stripe or a picture runs on across doors, hood and fenders, and stays on a door when it opens.
import * as THREE from 'three';
import { SHEET, draw, tone } from './art.js';
import { MAX, inkOf } from './look.js';

const KIND = { twin: 1, wide: 2, sills: 3, twotone: 4, hood: 5, rust: 6 }, FINISH = { metal: 1, candy: 2, pearl: 3, shift: 4, chrome: 5, carbon: 6 };
/** clearcoat, how rough the clearcoat is, how rough and how metallic the paint under it is */
const LACQUER = { gloss: [1, .03, .30, 0], wax: [.62, .29, .44, 0], metal: [1, .04, .36, .72], candy: [1, .02, .26, .92], pearl: [1, .03, .34, .22], shift: [1, .03, .30, .55], matte: [0, 0, .66, 0], chrome: [0, 0, .045, 1], carbon: [1, .03, .42, .1] };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0);

const HEAD = `
varying vec3 vCar, vCarN;`;
const PARS = `${HEAD}
uniform int cKind, cFinish, cCount; uniform vec3 cInk; uniform vec4 cSize; uniform float cArtOn; uniform sampler2D cArt;
uniform vec4 cPicA[ ${MAX} ], cPicB[ ${MAX} ], cPicC[ ${MAX} ], cPicD[ ${MAX} ]; uniform highp sampler2DArray cPics; uniform int cMark;
vec3 coatLight( vec3 c ) { return mix( c / 12.92, pow( ( c + .055 ) / 1.055, vec3( 2.4 ) ), step( .04045, c ) ); }
float coatHash( vec3 p ) { p = fract( p * vec3( .1031, .1030, .0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
float coatNoise( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( mix( coatHash( i ), coatHash( i + vec3( 1, 0, 0 ) ), f.x ), mix( coatHash( i + vec3( 0, 1, 0 ) ), coatHash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( coatHash( i + vec3( 0, 0, 1 ) ), coatHash( i + vec3( 1, 0, 1 ) ), f.x ), mix( coatHash( i + vec3( 0, 1, 1 ) ), coatHash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
float coatBand( float v, float a, float b ) { float e = max( fwidth( v ) * .75, 1e-5 ); return smoothstep( a - e, a + e, v ) * ( 1. - smoothstep( b - e, b + e, v ) ); }
/** Woven carbon: x light or dark thread, y how rounded it is there. */
vec3 coatWeave( vec3 p, vec3 n ) { vec3 a = abs( n ); vec2 u = a.y > max( a.x, a.z ) ? p.xz : a.x > a.z ? p.zy : p.xy; u /= .0052; float far = smoothstep( .35, 1.1, max( fwidth( u.x ), fwidth( u.y ) ) ); vec2 c = floor( u ), f = fract( u ) - .5; float w = step( 2., mod( c.x + c.y, 4. ) ); return vec3( mix( w, .5, far ), mix( w > .5 ? f.x : f.y, 0., far ), w ); }
void coatPaint( inout vec3 col, inout float rough, inout float metal, inout vec3 nrm, vec3 view ) {
  vec3 p = vCar, N = normalize( vCarN ); float ax = abs( p.x ), wrap = 0., weave = 0., facing = clamp( dot( nrm, view ), 0., 1. );
  if ( cKind == 1 ) col = mix( col, cInk, max( coatBand( ax, .070, .285 ), coatBand( ax, .312, .326 ) ) );
  else if ( cKind == 2 ) col = mix( col, cInk, max( 1. - smoothstep( .255, .257 + fwidth( ax ), ax ), coatBand( ax, .280, .294 ) ) );
  else if ( cKind == 3 ) { float s = smoothstep( .40, .55, abs( N.x ) ); col = mix( col, cInk, s * max( coatBand( p.y, cSize.z - .245, cSize.z - .135 ), coatBand( p.y, cSize.z - .118, cSize.z - .106 ) ) ); }
  else if ( cKind == 4 ) { float b = p.y - cSize.z - .035 * p.z / cSize.y; col = mix( col, cInk, 1. - smoothstep( -fwidth( b ), fwidth( b ), b ) ); col = mix( col, vec3( .72, .74, .76 ), coatBand( b, -.007, .007 ) ); }
  else if ( cKind == 5 ) weave = ( 1. - smoothstep( .655, .657 + fwidth( ax ), ax ) ) * step( .30, N.y );
  else if ( cKind == 6 ) { float n = coatNoise( p * 3.1 ) * .5 + coatNoise( p * 8.3 + 4. ) * .27 + coatNoise( p * 24. ) * .15 + coatNoise( p * 70. ) * .08, low = 1. - smoothstep( .25, .75, p.y ), r = smoothstep( .47, .535, n + .16 * low + .05 * N.y ), edge = smoothstep( .425, .48, n + .16 * low + .05 * N.y ) - r; vec3 rust = mix( vec3( .20, .062, .018 ), vec3( .075, .022, .010 ), coatNoise( p * 15. + 9. ) ) * ( .65 + .7 * coatNoise( p * 160. ) ); col = mix( mix( col, vec3( dot( col, vec3( .33 ) ) ), .28 ) * .82 + .012, vec3( .16, .14, .12 ), edge * .8 ); col = mix( col, rust, r ); wrap = r; rough = mix( rough + .22, .92, r ); metal *= 1. - r; nrm = normalize( nrm + r * .35 * ( vec3( coatNoise( p * 190. ), coatNoise( p * 190. + 7. ), coatNoise( p * 190. + 13. ) ) - .5 ) ); }
  if ( cArtOn > .5 ) {
    float over = cSize.x - ax, f = smoothstep( .60, .74, abs( N.z ) ); vec2 side = vec2( p.z, p.y + max( 0., over ) ), nose = vec2( p.z + sign( p.z ) * over, p.y ), k = vec2( .5 / cSize.w, 1. / ${SHEET.high.toFixed(1)} );
    vec4 a = texture2D( cArt, side * k + vec2( .5, 0. ) ), b = texture2D( cArt, nose * k + vec2( .5, 0. ) ); a = mix( a, b, f ); if ( a.a > .002 ) col = mix( col, coatLight( clamp( a.rgb / a.a, 0., 1. ) ), a.a );
  }
  vec3 plain = col; float r0 = rough;
  if ( cFinish == 6 ) weave = 1.;
  if ( cFinish == 1 ) { float near = 1. - smoothstep( .0012, .0045, max( fwidth( p.x ) + fwidth( p.z ), fwidth( p.y ) ) ); vec3 c = floor( p * 720. ); nrm = normalize( nrm + near * .34 * ( vec3( coatHash( c ), coatHash( c + 11. ), coatHash( c + 23. ) ) - .5 ) ); col *= 1.06; }
  else if ( cFinish == 2 ) { col = pow( col, vec3( 1.22 ) ) * 1.55; col *= .55 + .55 * facing; }
  else if ( cFinish == 3 ) { float e = 1. - facing; col = mix( col, mix( vec3( .95, .72, .88 ), vec3( .55, .78, 1. ), smoothstep( .15, .8, e ) ), .10 + .42 * e * sqrt( e ) ); }
  else if ( cFinish == 4 ) col = mix( col, cInk, smoothstep( .12, .72, 1. - facing ) );
  else if ( cFinish == 5 ) { float hi = max( col.r, max( col.g, col.b ) ); col = mix( vec3( .93 ), col / max( hi, .02 ), .55 ) * mix( .22, 1., smoothstep( 0., .5, hi ) ); }
  if ( weave > 0. ) { vec3 w = coatWeave( p, N ); vec3 carbon = mix( vec3( .010 ), vec3( .040 ), w.x ) * ( 1. - 1.1 * w.y * w.y ); carbon = cFinish == 6 ? carbon * mix( vec3( 1. ), plain * 2.2, .55 ) + plain * .035 : carbon; col = mix( col, carbon, weave ); rough = mix( rough, .34 + .12 * w.x, weave ); metal = mix( metal, .35, weave ); nrm = normalize( nrm + weave * .30 * w.y * ( w.z > .5 ? dFdx( p.zxy ) : dFdy( p.zxy ) ) / max( length( fwidth( p ) ), 1e-5 ) ); }
  for ( int i = 0; i < ${MAX}; i ++ ) { if ( i >= cCount ) break; vec4 A = cPicA[ i ], B = cPicB[ i ], C = cPicC[ i ], D = cPicD[ i ];
    for ( int s = 0; s < 2; s ++ ) { if ( s == 1 && D.w < .5 ) break; float m = s == 1 ? -1. : 1.; vec3 q = vec3( p.x * m, p.y, p.z ) - A.xyz, n = vec3( N.x * m, N.y, N.z ); float deep = dot( q, D.xyz ), fit = dot( n, D.xyz ), size = max( A.w, B.w );
      if ( fit < -.25 || abs( deep ) > mix( min( 2. * size, .9 ), .16, smoothstep( .5, .92, fit ) ) ) continue;
      vec2 u = ( vec2( dot( q, B.xyz ), dot( q, C.xyz ) ) + vec2( dot( n, B.xyz ), dot( n, C.xyz ) ) * abs( deep ) ) / vec2( A.w, B.w ) * .5; u.x *= m; vec2 e = fwidth( u ) + 1e-5, in2 = smoothstep( vec2( .5 ) + e, vec2( .5 ) - e, abs( u ) ); float in1 = in2.x * in2.y; if ( in1 <= 0. ) { continue; }
      vec4 t = textureGrad( cPics, vec3( clamp( u + .5, .001, .999 ), C.w ), clamp( dFdx( u ), -.2, .2 ), clamp( dFdy( u ), -.2, .2 ) ); float a = t.a * in1; if ( t.a > .002 ) { col = mix( col, coatLight( clamp( t.rgb / t.a, 0., 1. ) ), a ); metal *= 1. - a; rough = mix( rough, cFinish == 5 ? .30 : max( r0, .30 ), a ); }
      if ( cMark == i ) { vec2 w = abs( u ) * 2.; float d = max( w.x, w.y ), z = max( e.x, e.y ) * 2.; float l = smoothstep( 1. - 7. * z, 1. - 5. * z, d ); col = mix( col, vec3( 1. ), l * in1 * .9 ); }
    } }
}
`;
const BODY = `
  { vec3 coatN = normal; coatPaint( diffuseColor.rgb, roughnessFactor, metalnessFactor, normal, normalize( vViewPosition ) ); }`;
const empty = (() => { let a, b; return { art: () => (a ??= Object.assign(new THREE.DataTexture(new Uint8Array(4), 1, 1), { needsUpdate: true })), pics: () => (b ??= Object.assign(new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1), { needsUpdate: true })) }; })();

/** Which way a picture stands that is stuck on a surface looking along to: [right, up]. On a side it stands upright, on the hood you read it from in front of the car and on the trunk from behind. */
export function upright(to, z, turn = 0) {
  const d = to.clone().normalize(), flat = Y.clone().addScaledVector(d, -d.y), lean = flat.length(), away = V(0, 0, z >= 0 ? -1 : 1); away.addScaledVector(d, -d.dot(away)); const k = THREE.MathUtils.smoothstep(lean, .30, .62);
  const up = flat.normalize().multiplyScalar(k).addScaledVector(away.lengthSq() > 1e-6 ? away.normalize() : V(), 1 - k); up.addScaledVector(d, -d.dot(up)); if (up.lengthSq() < 1e-6) up.copy(away); up.normalize(); const right = up.clone().cross(d).normalize();
  const c = Math.cos(turn), s = Math.sin(turn); return [right.clone().multiplyScalar(c).addScaledVector(up, s), up.multiplyScalar(c).addScaledVector(right, -s)];
}

export class Coat {
  constructor(view) {
    this.view = view; this.spec = view.spec; this.skins = []; this.hubs = []; const { body } = view, inv = body.matrixWorld.clone().invert(), m = new THREE.Matrix4(), n = new THREE.Matrix3();
    view.root.traverse((o) => {
      if (!o.isMesh || !/^(paint|stripe\d?)$/.test(o.material.name)) return; let up = o; while (up && up !== body && !/^wheel_/.test(up.name)) up = up.parent; const item = { o, was: o.material, stripe: o.material.name !== 'paint' }; if (up !== body) { this.hubs.push(item); return; }
      m.multiplyMatrices(inv, o.matrixWorld); item.rest = m.clone(); this.skins.push(item); const g = o.geometry; if (g.attributes.carAt) return;
      const p = g.attributes.position, q = g.attributes.normal, at = new Float32Array(p.count * 3), nr = new Int8Array(p.count * 4), v = V(); n.getNormalMatrix(m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(at, i * 3); v.fromBufferAttribute(q, i).applyMatrix3(n).normalize(); nr[i * 4] = Math.round(v.x * 127); nr[i * 4 + 1] = Math.round(v.y * 127); nr[i * 4 + 2] = Math.round(v.z * 127); }
      g.setAttribute('carAt', new THREE.BufferAttribute(at, 3)); g.setAttribute('carN', new THREE.BufferAttribute(nr, 4, true));
    });
    this.first = this.skins.find((s) => !s.stripe)?.was; this.bands = [...new Set(this.skins.filter((s) => s.stripe).map((s) => s.was))]; this.pictures = [];
  }
  make() {
    const u = this.uniforms = { cKind: { value: 0 }, cFinish: { value: 0 }, cCount: { value: 0 }, cMark: { value: -1 }, cInk: { value: new THREE.Color() }, cSize: { value: new THREE.Vector4(this.spec.half[0], this.spec.half[1], this.spec.belt ?? .58, 3) }, cArtOn: { value: 0 }, cArt: { value: empty.art() }, cPics: { value: empty.pics() } }; for (const k of 'ABCD') u['cPic' + k] = { value: Array.from({ length: MAX }, () => new THREE.Vector4()) };
    const dress = (from, key) => { const m = from.clone(); m.name = 'coat'; m.defines = { ...m.defines }; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 carAt, carN;' + HEAD).replace('#include <project_vertex>', '#include <project_vertex>\nvCar = carAt; vCarN = carN;'); s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + PARS).replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\n' + BODY); }; m.customProgramCacheKey = () => 'jade-coat' + key; return m; };
    this.main = dress(this.first, 'a'); this.sides = new Map(this.bands.map((b) => [b, dress(b, 'a')])); this.hub = this.first.clone(); this.map = this.first.map; this.relief = this.first.normalMap;
  }
  /** colour: '#rrggbb', or null for the car's own. look: see look.js. pics: the store the pictures come from. */
  set(colour, look, pics) {
    this.colour = colour; this.look = look; if (!this.first) return; const design = look?.design ?? 'original', finish = look?.finish ?? 'original', list = look?.pictures ?? [], special = finish !== 'original' || design !== 'original' || list.length > 0;
    if (!colour && !special) { for (const s of [...this.skins, ...this.hubs]) s.o.material = s.was; return; }
    if (!this.main) this.make(); const u = this.uniforms, bare = !!this.map, L = LACQUER[finish] ?? (bare && colour ? [1, .04, .40, .5] : null), steel = bare && !colour && !L;
    for (const m of [this.main, this.hub]) { const f = this.first; if (colour) m.color.set(colour); else if (finish === 'chrome') m.color.set('#dfe2e6'); else m.color.copy(bare && L ? new THREE.Color('#a9adb2') : f.color); const map = steel ? this.map : null, relief = steel ? this.relief : null, fresh = m.map !== map || m.normalMap !== relief; m.map = map; m.normalMap = relief; [m.clearcoat, m.clearcoatRoughness, m.roughness, m.metalness] = L ?? [f.clearcoat, f.clearcoatRoughness, f.roughness, f.metalness]; m.envMapIntensity = L ? 1 : f.envMapIntensity; if (fresh) m.needsUpdate = true; }
    for (const [f, m] of this.sides) { m.color.copy(f.color); [m.clearcoat, m.clearcoatRoughness, m.roughness, m.metalness] = L ?? [f.clearcoat ?? 0, f.clearcoatRoughness ?? 0, f.roughness, f.metalness]; }
    for (const s of this.skins) s.o.material = s.stripe && design === 'original' ? this.sides.get(s.was) : this.main; for (const s of this.hubs) s.o.material = this.hub;
    const ink = inkOf(look ?? {}); u.cInk.value.set(ink); u.cKind.value = KIND[design] ?? 0; u.cFinish.value = FINISH[finish] ?? 0; this.paint(design, ink); this.pics = pics; this.place();
  }
  /** Draws the design on its sheet, if it is one that is drawn. */
  paint(design, ink) {
    const u = this.uniforms, key = design + ink; if (this.sheet === key) return; this.sheet = key; const drawn = !KIND[design] && !['original', 'none'].includes(design); u.cArtOn.value = drawn ? 1 : 0; if (!drawn) { this.art?.dispose(); this.art = null; u.cArt.value = empty.art(); return; }
    const c = this.canvas ??= document.createElement('canvas'); c.width = SHEET.w; c.height = SHEET.h; u.cSize.value.w = draw(design, c, { half: this.spec.half, ink }); this.art?.dispose(); const t = this.art = new THREE.CanvasTexture(c); t.premultiplyAlpha = true; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; u.cArt.value = t;
  }
  /** Puts the pictures where the look says. Those that are still on their way are left out. */
  place() {
    const u = this.uniforms; if (!u) return; const list = (this.look?.pictures ?? []).map((p, n) => ({ p, n, im: this.pics?.get(p.id) })).filter((x) => x.im), ids = [...new Set(list.map((x) => x.p.id))], key = ids.join(); if (key !== this.roll) { this.roll = key; this.film?.dispose(); this.film = ids.length ? film(ids.map((id) => this.pics.get(id))) : null; u.cPics.value = this.film ?? empty.pics(); }
    u.cCount.value = list.length; this.shown = list.map((x) => x.n); u.cMark.value = this.shown.indexOf(this.marked ?? -1);
    list.forEach(({ p, im }, i) => { const d = V(...p.to).normalize(), [r, up] = upright(d, p.at[2], p.turn), big = Math.max(im.width, im.height), w = p.size / 2 * im.width / big, h = p.size / 2 * im.height / big; u.cPicA.value[i].set(...p.at, w); u.cPicB.value[i].set(r.x, r.y, r.z, h); u.cPicC.value[i].set(up.x, up.y, up.z, ids.indexOf(p.id)); u.cPicD.value[i].set(d.x, d.y, d.z, p.both ? 1 : 0); });
  }
  /** Draws a frame round one picture. */
  mark(n) { this.marked = n; if (this.uniforms) this.uniforms.cMark.value = this.shown?.indexOf(n) ?? -1; }
  /** Where a ray meets the paint: { at, to } in the car's frame, or null. to is evened out over the surface around it. */
  hit(ray) {
    let best = null; for (const s of this.skins) for (const h of ray.intersectObject(s.o, false)) if (h.distance < (best?.distance ?? 1e9)) best = { ...h, s }; if (!best) return null; const g = best.object.geometry.attributes, { a, b, c } = best.face, at = best.object.worldToLocal(best.point.clone()).applyMatrix4(best.s.rest), n = V(); for (const i of [a, b, c]) n.add(V().fromBufferAttribute(g.carN, i)); n.normalize();
    const eye = best.object.worldToLocal(ray.ray.origin.clone()).applyMatrix4(best.s.rest).sub(at); if (eye.dot(n) < 0) return null; const e = this.even(at, n); return { at, to: e };
  }
  even(at, n) {
    if (!this.cells) { const C = this.cells = new Map(), v = V(); for (const s of this.skins) { const { carAt: p, carN: q } = s.o.geometry.attributes; for (let i = 0; i < p.count; i += 2) { v.fromBufferAttribute(p, i); const k = [v.x, v.y, v.z].map((c) => Math.floor(c / .06)).join(), o = C.get(k) ?? C.set(k, V()).get(k); o.add(v.fromBufferAttribute(q, i)); } } }
    const sum = n.clone().multiplyScalar(2), [i, j, k] = [at.x, at.y, at.z].map((c) => Math.floor(c / .06)); for (let x = -2; x < 3; x++) for (let y = -2; y < 3; y++) for (let z = -2; z < 3; z++) { const o = this.cells.get([i + x, j + y, k + z].join()); if (!o) continue; const l = o.length(); if (l > 0 && o.dot(n) / l > .55) sum.addScaledVector(o, 1 / l); } return sum.normalize();
  }
  dispose() { this.main?.dispose(); for (const m of this.sides?.values() ?? []) m.dispose(); this.hub?.dispose(); this.art?.dispose(); this.film?.dispose(); }
}
const SIDE = 1024;
/** All pictures of a car in one stack, each stretched to a square. Colours are kept with their alpha, so edges have no dark rim. */
function film(images) {
  const c = document.createElement('canvas'); c.width = c.height = SIDE; const g = c.getContext('2d', { willReadFrequently: true }), all = new Uint8Array(SIDE * SIDE * 4 * images.length); images.forEach((im, n) => { g.clearRect(0, 0, SIDE, SIDE); g.save(); g.translate(0, SIDE); g.scale(1, -1); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, SIDE, SIDE); g.restore(); const d = g.getImageData(0, 0, SIDE, SIDE).data; for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; if (a < 255) { d[i] = d[i] * a / 255; d[i + 1] = d[i + 1] * a / 255; d[i + 2] = d[i + 2] * a / 255; } } all.set(d, SIDE * SIDE * 4 * n); });
  const t = new THREE.DataArrayTexture(all, SIDE, SIDE, images.length); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
export { film, tone };
