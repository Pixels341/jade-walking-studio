// Your own pictures on clothes. A picture lies on the cloth as the person stands in their rest pose, so it moves with every fold.
import * as THREE from 'three';
import { film } from '../drive/coat.js';
import { isPicture } from '../drive/look.js';

export const PRINTS = 6, BIG = .60, SMALL = .04; const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), KEY = 'jade-prints';
const num = (v, a, b, d) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d), three = (l, most) => (Array.isArray(l) && l.length === 3 && l.every((v) => Number.isFinite(v) && Math.abs(v) <= most) ? l.map((v) => Math.round(v * 1e4) / 1e4) : null);
/** One picture, checked: which, where, facing where, which way is up, turned how far, how big. Null if it is none. */
function readPrint(p) { if (!p || typeof p !== 'object' || !isPicture(p.id)) return null; const at = three(p.at, 3), to = three(p.to, 1.01), up = three(p.up, 1.01); if (!at || !to || !up || Math.hypot(...to) < .5 || Math.hypot(...up) < .5) return null; return { id: p.id, at, to, up, turn: num(p.turn, -Math.PI, Math.PI, 0), size: num(p.size, SMALL, BIG, .18) }; }
export const readPrints = (l) => (Array.isArray(l) ? l.slice(0, PRINTS).map(readPrint).filter(Boolean) : []);
const load = () => { try { const o = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } }, name = (person, outfit) => `${person}|${outfit}`;
/** The pictures are kept for every outfit of every person. */
export const printsOf = (person, outfit) => readPrints(load()[name(person, outfit)]);
export function rememberPrints(person, outfit, list) { try { const all = load(), k = name(person, outfit); if (list.length) all[k] = readPrints(list); else delete all[k]; localStorage.setItem(KEY, JSON.stringify(all)); return true; } catch { return false; } }
/** Names of all pictures that are on any clothes. */
export const usedPrints = () => Object.values(load()).flatMap((l) => readPrints(l).map((p) => p.id));

let none = null; const nothing = () => (none ??= Object.assign(new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1), { needsUpdate: true }));
/** right and up of a picture as it lies on the cloth. */
export function axes(p) { const d = V(...p.to).normalize(), up = V(...p.up); up.addScaledVector(d, -d.dot(up)); if (up.lengthSq() < 1e-4) up.set(0, 0, 1).addScaledVector(d, -d.z); up.normalize(); const right = up.clone().cross(d).normalize(), c = Math.cos(p.turn), s = Math.sin(p.turn); return [right.clone().multiplyScalar(c).addScaledVector(up, s), up.clone().multiplyScalar(c).addScaledVector(right, -s), d]; }
export class Prints {
  constructor(chin = 9) { this.list = []; const v4 = () => Array.from({ length: PRINTS }, () => new THREE.Vector4()); this.u = { prCount: { value: 0 }, prMark: { value: -1 }, prChin: { value: chin }, prA: { value: v4() }, prB: { value: v4() }, prC: { value: v4() }, prD: { value: v4() }, prPics: { value: nothing() } }; }
  /** pics: the store they come from (drive/pictures.js). Those that are still on their way are left out. */
  set(list, pics) { this.list = list; this.pics = pics; this.place(); }
  place() {
    const { u, pics } = this, l = this.list.map((p, n) => ({ p, n, im: pics?.get(p.id) })).filter((x) => x.im), ids = [...new Set(l.map((x) => x.p.id))], key = ids.join(); if (key !== this.roll) { this.roll = key; this.film?.dispose(); this.film = ids.length ? film(ids.map((id) => pics.get(id))) : null; u.prPics.value = this.film ?? nothing(); }
    u.prCount.value = l.length; this.shown = l.map((x) => x.n); u.prMark.value = this.shown.indexOf(this.marked ?? -1); l.forEach(({ p, im }, i) => { const [r, up, d] = axes(p), big = Math.max(im.width, im.height), w = p.size / 2 * im.width / big, h = p.size / 2 * im.height / big; u.prA.value[i].set(...p.at, w); u.prB.value[i].set(r.x, r.y, r.z, h); u.prC.value[i].set(up.x, up.y, up.z, ids.indexOf(p.id)); u.prD.value[i].set(d.x, d.y, d.z, 0); });
  }
  /** Draws a frame round one of them. */
  mark(n) { this.marked = n; this.u.prMark.value = this.shown?.indexOf(n) ?? -1; }
  /** Which one is at this place of the cloth? The same sums as in the shader. */
  which(at, to) { for (let i = this.list.length - 1; i >= 0; i--) { const p = this.list[i], im = this.pics?.get(p.id); if (!im) continue; const [r, up, d] = axes(p), big = Math.max(im.width, im.height), q = V(...at).sub(V(...p.at)); if (to.dot(d) < .08 || Math.abs(q.dot(d)) > Math.min(.17, p.size * .75 + .03)) continue; if (Math.abs(q.dot(r)) < p.size / 2 * im.width / big && Math.abs(q.dot(up)) < p.size / 2 * im.height / big) return i; } return -1; }
  drop() { this.film?.dispose(); this.film = null; }
}
export const INK = `uniform int prCount, prMark; uniform float prChin; uniform vec4 prA[ ${PRINTS} ], prB[ ${PRINTS} ], prC[ ${PRINTS} ], prD[ ${PRINTS} ]; uniform highp sampler2DArray prPics; varying vec3 vPrint, vPrintN;
vec3 prLight( vec3 c ) { return mix( c / 12.92, pow( ( c + .055 ) / 1.055, vec3( 2.4 ) ), step( .04045, c ) ); }`;
/** own: clothes that are one piece with skin and hair: only where the colour is not that of skin. */
export const press = (own) => `
  if ( prCount > 0 && vPrint.y < prChin ) { vec3 prN = normalize( vPrintN ), prWas = diffuseColor.rgb, prX = dFdx( vPrint ), prY = dFdy( vPrint ); float prCloth = ${own ? '1.; { vec3 q = sqrt( diffuseColor.rgb ); prCloth = 1. - smoothstep( .05, .12, q.r - q.b ) * smoothstep( .28, .42, q.r ); }' : '1.;'}
    for ( int i = 0; i < ${PRINTS}; i ++ ) { if ( i >= prCount ) break; vec4 A = prA[ i ], B = prB[ i ], C = prC[ i ], D = prD[ i ]; vec3 q = vPrint - A.xyz; float fit = dot( prN, D.xyz ), size = max( A.w, B.w ) * 2.; vec2 k = .5 / vec2( A.w, B.w ), u = vec2( dot( q, B.xyz ), dot( q, C.xyz ) ) * k, gx = vec2( dot( prX, B.xyz ), dot( prX, C.xyz ) ) * k, gy = vec2( dot( prY, B.xyz ), dot( prY, C.xyz ) ) * k;
      if ( fit < .02 || abs( dot( q, D.xyz ) ) > min( .17, size * .75 + .03 ) ) continue; vec2 e = min( abs( gx ) + abs( gy ), .2 ) + 1e-5, in2 = 1. - smoothstep( vec2( .5 ) - e, vec2( .5 ), abs( u ) ); float in1 = in2.x * in2.y * smoothstep( .02, .16, fit ) * prCloth; if ( in1 <= 0. ) continue;
      vec4 t = textureGrad( prPics, vec3( clamp( u + .5, .001, .999 ), C.w ), clamp( gx, -.2, .2 ), clamp( gy, -.2, .2 ) ); if ( t.a > .002 ) { float grain = clamp( dot( diffuseColor.rgb, vec3( .3, .6, .1 ) ) / max( dot( prWas, vec3( .3, .6, .1 ) ), .001 ), .8, 1.2 ); diffuseColor.rgb = mix( diffuseColor.rgb, prLight( clamp( t.rgb / t.a, 0., 1. ) ) * grain * .94, t.a * in1 ); }
      if ( prMark == i ) { vec2 w = abs( u ) * 2.; float d = max( w.x, w.y ), z = max( e.x, e.y ) * 2.; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 1. ), smoothstep( 1. - 4. * z, 1. - 3. * z, d ) * in1 * .9 ); }
    } }
`;
