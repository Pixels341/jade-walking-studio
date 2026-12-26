// What makes cloth of a material: it swings and ripples with every movement (sway.js), and it can carry your own pictures (print.js).
import * as THREE from 'three';
import { INK, press, Prints } from './print.js';
import { loosen, N, standing, Sway } from './sway.js';

const RIPPLE = `uniform vec4 swD[ ${N} ]; uniform float swT; attribute vec4 swayTo; attribute vec4 swayOut; varying vec3 vPrint, vPrintN;
// slope and height of small waves that run down the cloth
vec4 swRipple( vec3 p, float a ) { vec3 k1 = vec3( 34., -57., 27. ), k2 = vec3( -49., -38., 45. ), k3 = vec3( 13., -21., -17. ); float f1 = dot( p, k1 ) + swT * 7.3, f2 = dot( p, k2 ) + swT * 9.1 + 1.7, f3 = dot( p, k3 ) + swT * 3.7; return vec4( k1 * cos( f1 ) + .6 * k2 * cos( f2 ) + 1.4 * k3 * cos( f3 ), sin( f1 ) + .6 * sin( f2 ) + 1.4 * sin( f3 ) ) * a * .5; }
vec4 swAt() { return mix( swD[ int( swayTo.y * 255. + .5 ) ], swD[ int( swayTo.z * 255. + .5 ) ], swayTo.w ); }`;
const done = new WeakSet();
/** u: the numbers of one person (Fabric.u). own: the clothes they came in, one piece with the skin. */
export function woven(m, u, own = false) {
  if (!m.isMeshStandardMaterial || done.has(m)) return m; done.add(m); const was = m.onBeforeCompile, key = m.customProgramCacheKey?.() ?? '';
  m.onBeforeCompile = (s, r) => {
    was?.call(m, s, r); Object.assign(s.uniforms, u); const put = (k, a, b, first) => { if (!s[k].includes(a)) throw new Error('shader: ' + a); s[k] = s[k].replace(a, first ? b + a : a + b); };
    put('vertexShader', '#include <common>', '\n' + RIPPLE);
    put('vertexShader', '#include <beginnormal_vertex>', `
#ifdef USE_SKINNING
  vec4 swNow = vec4( 0. ), swWave = vec4( 0. ); vPrint = ( bindMatrix * vec4( position, 1. ) ).xyz; vPrintN = mat3( bindMatrix ) * objectNormal;
  if ( swayTo.x > 0. ) { swNow = swAt(); swWave = swRipple( vPrint, swNow.w * swayTo.x ); vec3 n = normalize( vPrintN ), o = normalize( swayOut.xyz ); n = normalize( n - dot( n, o ) * ( swWave.xyz - n * dot( swWave.xyz, n ) ) ); objectNormal = normalize( transpose( mat3( bindMatrix ) ) * n ); }
#endif`);
    put('vertexShader', '#include <skinning_vertex>', `
#ifdef USE_SKINNING
  if ( swayTo.x > 0. ) { mat3 toWorld = mat3( modelMatrix ); vec3 o = normalize( toWorld * ( mat3( skinMatrix ) * ( transpose( mat3( bindMatrix ) ) * swayOut.xyz ) ) ), d = swNow.xyz; float into = min( 0., dot( d, o ) ); d = ( d - o * into * .82 ) * swayTo.x + o * swWave.w; transformed += transpose( toWorld ) * d / dot( toWorld[ 0 ], toWorld[ 0 ] ); }
#endif`);
    if (inked) { put('fragmentShader', '#include <common>', '\n' + INK); put('fragmentShader', '#include <alphamap_fragment>', press(own), true); }
    if (same) put('fragmentShader', '#include <metalnessmap_pars_fragment>', '\n#define metalnessMap roughnessMap\n');   // one picture holds both, so it is read from one place: sixteen are all there are
  }; const inked = !/face|chin|nail|oral|inside|lid|teeth/i.test(m.name); if (inked) inks.set(m, own); const same = m.metalnessMap && m.metalnessMap === m.roughnessMap; m.customProgramCacheKey = () => `${key}|fabric${own ? 1 : 0}${inked ? 'p' : ''}${same ? 's' : ''}`; m.needsUpdate = true; return m;
}
/** What is worn below a skirt gives way to it: where both are nearly in the same place, the skirt is seen. hem: how high it ends at rest. */
export function beneath(m, hem) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey?.() ?? ''; m.onBeforeCompile = (s, r) => {
    was?.call(m, s, r); s.uniforms.swHem = { value: hem }; const a = '#include <project_vertex>'; if (!s.vertexShader.includes(a)) throw new Error('shader: ' + a);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float swHem;').replace(a, `${a}\n#ifdef USE_SKINNING\n  { vec4 q = projectionMatrix * vec4( mvPosition.xy, mvPosition.z - .024 * smoothstep( swHem, swHem + .10, ( bindMatrix * vec4( position, 1. ) ).y ), 1. ); gl_Position.z = q.z / q.w * gl_Position.w; }\n#endif`);
  }; m.customProgramCacheKey = () => key + '|beneath'; return m;
}
const inks = new WeakMap();
/** Can this material carry pictures? undefined: no. true: it is one piece with skin. */
export const inkOf = (m) => inks.get(m);
const SKIP = /hair|cornea|lens|lash|eye|iris|teeth|tooth|tongue|mouth|lid shade|brow|glass/i, weaves = new WeakMap();
/** The numbers for the second body of the other player: their cloth moves with them, not with you. */
export const weaveOf = (scene) => weaves.get(scene)?.u;

export class Fabric {
  /** body: { scene, joints, manager }. like: the cloth of the same person, if this is a second body of theirs. */
  constructor(body, like = null) {
    let S = null; body.scene.traverse((o) => { if (o.isSkinnedMesh && !S && Object.values(body.joints).every((b) => !b || o.skeleton.bones.includes(b) || b !== body.joints.hips) && o.skeleton.bones.includes(body.joints.hips) && o.skeleton.bones.includes(body.joints.leftLowerLeg)) S = o.skeleton; }); if (!S) return;
    this.S = S; this.body = like?.body ?? standing(body.joints, S); const { J } = this.body; if (!['hips', 'neck', 'spine', 'leftUpperArm', 'leftLowerArm', 'leftHand', 'rightUpperArm', 'rightLowerArm', 'rightHand', 'leftUpperLeg', 'leftLowerLeg', 'leftFoot', 'rightUpperLeg', 'rightLowerLeg', 'rightFoot'].every((n) => J[n])) { this.S = null; return; }
    this.sway = new Sway(this.body, body.joints, () => body.manager); this.prints = new Prints(J.head.y - .03); this.u = { ...this.sway.u, ...this.prints.u }; weaves.set(body.scene, this);
    const { sway } = this, was = S.update; S.update = function () { was.call(this); sway.move(); };   // three.js asks every skeleton for its joints just before drawing
  }
  get ready() { return !!this.S; }
  /** How the points of a piece of an outfit move. geometry: with skinIndex for this person's joints. */
  *lay(g, name, tuck = 0) {
    if (!this.S || !['tee', 'vest', 'hoodie', 'sleeve', 'collar', 'slim', 'jeans', 'cargo', 'tie', 'skirt', 'tied'].includes(name)) return; const free = name === 'skirt' || name === 'tied', { array } = g.attributes.skinWeight;
    const r = yield* loosen({ name, P: g.attributes.position.array, joint: free ? new Uint8Array(array.length) : g.attributes.skinIndex.array, weight: array, tuck }, this.body); g.setAttribute('swayTo', new THREE.BufferAttribute(r.to, 4, true)); g.setAttribute('swayOut', new THREE.BufferAttribute(r.out, 4, true));
  }
  /** The clothes a person came in. Their materials get ready at once, before they are drawn; how every point moves is worked out afterwards (own). */
  weave(meshes) { if (!this.S) return []; return meshes.filter((o) => { const m = [o.material].flat()[0]; if (!o.isSkinnedMesh || !m.isMeshStandardMaterial || SKIP.test(o.name + ' ' + m.name)) return false; for (const x of [o.material].flat()) woven(x, this.u, true); return true; }); }
  /** They are one piece with the skin: what has the colour of skin keeps still. meshes: from weave(). */
  *own(meshes) {
    for (const o of meshes) {
      const m = [o.material].flat()[0], g = o.geometry; if (g.attributes.swayTo || o.skeleton.bones.length !== this.S.bones.length) continue;
      const p = g.attributes.position, n = p.count, P = new Float32Array(3 * n), v = new THREE.Vector3(), J = new Uint16Array(4 * n), W = new Uint8Array(4 * n), { skinIndex: a, skinWeight: b } = g.attributes; for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.bindMatrix).toArray(P, 3 * i); for (let k = 0; k < 4; k++) { J[4 * i + k] = a.getComponent(i, k); W[4 * i + k] = Math.round(255 * b.getComponent(i, k)); } if (i % 6000 === 5999) yield; }
      const seen = skin(m, g); if (!seen) continue; const r = yield* loosen({ name: 'own', P, joint: J, weight: W, bare: seen }, this.body);
      // where two pieces of the picture meet there are two points at one place: they have to move together
      const at = new Map(), sum = [], of = new Uint32Array(n); for (let i = 0; i < n; i++) { const k = Math.round(P[3 * i] * 4e3) + 8192 + (Math.round(P[3 * i + 1] * 4e3) + 8192) * 16384 + (Math.round(P[3 * i + 2] * 4e3) + 8192) * 16384 * 16384; let c = at.get(k); if (c === undefined) { at.set(k, c = sum.length); sum.push(255); } of[i] = c; sum[c] = Math.min(sum[c], r.to[4 * i]); if (i % 6000 === 5999) yield; } for (let i = 0; i < n; i++) r.to[4 * i] = sum[of[i]];
      g.setAttribute('swayTo', new THREE.BufferAttribute(r.to, 4, true)); g.setAttribute('swayOut', new THREE.BufferAttribute(r.out, 4, true)); yield;
    }
  }
}
/** Tells for every point whether the picture has the colour of skin there. */
function skin(m, g) {
  const im = m.map?.image, uv = g.attributes.uv; if (!im || !uv || typeof document === 'undefined') return null; const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); let d; try { x.drawImage(im, 0, 0, S, S); d = x.getImageData(0, 0, S, S).data; } catch { return null; }
  const wrap = (v) => v - Math.floor(v), ease = (v, a, b) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); }; return (i) => { const u = wrap(uv.getX(i)), v = wrap(m.map.flipY ? 1 - uv.getY(i) : uv.getY(i)), k = 4 * (Math.min(S - 1, u * S | 0) + S * Math.min(S - 1, v * S | 0)), r = d[k] / 255, b = d[k + 2] / 255; return ease(r - b, .045, .11) * ease(r, .22, .36); };
}
