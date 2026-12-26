// Long hair stays on top of the body: every point of a strand is looked up in a small map of the space around the clothes (person/hull.mjs)
// and moved out if it would lie inside. The arms are round shapes between their joints. All of it is worked out where the strands are drawn.
import * as THREE from 'three';

const clean = (o) => (o.userData?.name ?? o.name).replaceAll('_', ' ');
const HEAD = `
uniform sampler3D hMap, hShare; uniform vec3 hFrom, hSize; uniform float hFar; uniform vec4 hSpine; uniform vec4 hSoft[2]; uniform vec4 hArm[8]; uniform vec3 hBone[2]; uniform float hTop;
vec3 hIn( mat4 m, vec3 p ) { mat3 r = mat3( m ); return ( p - m[3].xyz ) * r / dot( r[0], r[0] ); }
// closer than three millimetres does not exist; the order of the strands stays as it is
float hFit( float d ) { float e = d - .0030; return .0030 + .5 * ( e + sqrt( e * e + .00004 ) ); }
vec3 hRod( vec3 p, vec3 a, vec3 b, float ra, float rb, vec3 out1 ) {
  vec3 u = b - a, q = p - a; float t = clamp( dot( q, u ) / dot( u, u ), 0., 1. ); vec3 w = q - u * t; float l = length( w ), r = mix( ra, rb, t ), d = l - r; if ( d > .03 ) return p;
  vec3 n = normalize( w / max( l, 1e-4 ) + out1 * .7 * ( 1. - smoothstep( 0., 1., l / r ) ) ); return p + n * ( hFit( d ) - d );
}
vec3 hullOut( vec3 p ) {
  mat4 A = getBoneMatrix( hSpine.x ); vec3 q = hIn( A, p ); float k = smoothstep( hTop, hTop - .06, q.y ); if ( k <= 0. ) return p; vec3 was = p; mat3 R = mat3( A );
  // the arms first, then the body
  vec3 fore = normalize( R * vec3( 0., .25, 1. ) );
  for ( int i = 0; i < 2; i ++ ) { mat4 U = getBoneMatrix( hBone[i].x ), L = getBoneMatrix( hBone[i].y ), H = getBoneMatrix( hBone[i].z ); vec4 a0 = hArm[i * 4], b0 = hArm[i * 4 + 1], c0 = hArm[i * 4 + 2], d0 = hArm[i * 4 + 3];
    vec3 a = ( U * vec4( a0.xyz, 1. ) ).xyz, b = ( L * vec4( b0.xyz, 1. ) ).xyz, c = ( H * vec4( c0.xyz, 1. ) ).xyz, d = ( H * vec4( d0.xyz, 1. ) ).xyz;
    p = hRod( p, mix( a, b, .18 ), b, a0.w, b0.w, fore ); p = hRod( p, b, c, b0.w, c0.w, fore ); p = hRod( p, c, d, c0.w, d0.w, fore ); }
  // where this point would be if she stood as she was modelled: the cloth beside it says how much it follows each joint of the back
  mat4 B = getBoneMatrix( hSpine.y ), C = getBoneMatrix( hSpine.z ), D = getBoneMatrix( hSpine.w ); q = hIn( A, p ); vec3 qb = hIn( B, p ), qc = hIn( C, p ), qd = hIn( D, p ), r = q;
  for ( int i = 0; i < 2; i ++ ) { vec4 w = texture( hShare, ( r - hFrom ) / hSize ); w /= max( w.x + w.y + w.z + w.w, .01 ); r = q * w.x + qb * w.y + qc * w.z + qd * w.w; }
  vec3 s = r; for ( int i = 0; i < 2; i ++ ) if ( hSoft[i].w >= 0. ) { vec3 c = hSoft[i].xyz, e = r - c; s -= ( hIn( A, ( getBoneMatrix( hSoft[i].w ) * vec4( c, 1. ) ).xyz ) - c ) * .8 * exp( - dot( e, e ) / .0055 ); }
  vec4 m = texture( hMap, ( s - hFrom ) / hSize ); float d = ( m.a * 2. - 1. ) * hFar; if ( d < .03 ) p += normalize( R * ( m.rgb * 2. - 1. ) ) * ( hFit( d ) - d );
  return mix( was, p, k );
}`;

/** The same for hair that is grown here (hair/wear.js). d: { map, share, dim, from, step, far, arms, soft }; no: the numbers of the joints in the skeleton of the hair { spine: 4, arms: [[upper arm, forearm, hand], ...], soft: [..] }; top: height of the chin in the model */
export function hullOf(d, no, top) {
  const box = (view) => { const t = new THREE.Data3DTexture(view, ...d.dim); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }, of = (v, w) => new THREE.Vector4(...v, w);
  return { hTop: { value: top }, hMap: { value: box(d.map) }, hShare: { value: box(d.share) }, hFrom: { value: new THREE.Vector3(...d.from) }, hSize: { value: new THREE.Vector3(...d.dim).multiplyScalar(d.step) }, hFar: { value: d.far }, hSpine: { value: new THREE.Vector4(...no.spine) }, hSoft: { value: [0, 1].map((i) => d.soft[i] ? of(d.soft[i].at, no.soft[i]) : of([0, 0, 0], -1)) }, hArm: { value: d.arms.flatMap((a) => a.at.map((p, i) => of(p, a.r[i]))) }, hBone: { value: no.arms.map((a) => new THREE.Vector3(...a)) } };
}
/** Puts it into a shader. moved: what else happens to a point once its joints have moved it (before it is kept out) */
export function hullInto(s, uniforms, moved = '') {
  if (uniforms) Object.assign(s.uniforms, uniforms); const last = 'transformed = ( bindMatrixInverse * skinned ).xyz;', chunk = THREE.ShaderChunk.skinning_vertex; if (!chunk.includes(last)) throw new Error('shader: ' + last);
  s.vertexShader = s.vertexShader.replace('#include <skinning_pars_vertex>', '#include <skinning_pars_vertex>\n' + (uniforms ? HEAD : '')).replace('#include <skinning_vertex>', chunk.replace(last, moved + (uniforms ? 'skinned.xyz = hullOut( skinned.xyz );\n' : '') + last));
}

/** gltf: what the loader made. Does nothing for a person without such a map. */
export async function keepOut(gltf, vrm) {
  const h = gltf.asset?.extras?.hull; if (!h) return null; const data = new Uint8Array(await gltf.parser.getDependency('bufferView', h.view));
  const box = (view) => { const t = new THREE.Data3DTexture(view, ...h.dim); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }, t = box(data), t2 = box(new Uint8Array(await gltf.parser.getDependency('bufferView', h.share)));
  const hair = []; vrm.scene.traverse((o) => { if (o.isSkinnedMesh && / hair (strands|under-layer)$/.test(o.material.name)) hair.push(o); }); let u = null;
  // joints that no point hangs on are left out when a model is loaded: the arms need theirs back
  const need = [...h.spine, ...h.arms.flatMap((a) => a.names), ...h.soft.map((s) => s.name)], skin = gltf.parser.json.skins[0], inv = await gltf.parser.getDependency('accessor', skin.inverseBindMatrices), all = new Map(); vrm.scene.traverse((o) => { if (o.isBone || o.isObject3D) all.set(clean(o), o); });
  for (const k of new Set(hair.map((o) => o.skeleton))) for (const n of need) { if (k.bones.some((b) => clean(b) === n) || !all.has(n)) continue; const i = skin.joints.findIndex((j) => gltf.parser.json.nodes[j].name === n); if (i < 0) continue; k.bones.push(all.get(n)); k.boneInverses.push(new THREE.Matrix4().fromArray(inv.array, 16 * i)); k.boneMatrices = null; k.boneTexture?.dispose(); k.boneTexture = null; k.init(); }
  for (const o of hair) {
    const no = (n) => o.skeleton.bones.findIndex((b) => clean(b) === n), of = (v, w) => new THREE.Vector4(...v, w);
    const mine = { hTop: { value: 1.52 }, hMap: { value: t }, hShare: { value: t2 }, hFrom: { value: new THREE.Vector3(...h.from) }, hSize: { value: new THREE.Vector3(...h.dim).multiplyScalar(h.step) }, hFar: { value: h.far }, hSpine: { value: new THREE.Vector4(...h.spine.map(no)) }, hSoft: { value: [0, 1].map((i) => h.soft[i] ? of(h.soft[i].at, no(h.soft[i].name)) : of([0, 0, 0], -1)) }, hArm: { value: h.arms.flatMap((a) => a.at.map((p, i) => of(p, a.r[i]))) }, hBone: { value: h.arms.map((a) => new THREE.Vector3(...a.names.map(no))) } }; u = mine;
    if ([...h.spine, ...h.arms.flatMap((a) => a.names)].some((n) => no(n) < 0)) { console.warn('hull: a bone is missing'); return null; }
    const m = o.material, was = m.onBeforeCompile, key = m.customProgramCacheKey?.() ?? ''; m.onBeforeCompile = (s, r) => {
      was?.call(m, s, r); Object.assign(s.uniforms, mine); const last = 'transformed = ( bindMatrixInverse * skinned ).xyz;', chunk = THREE.ShaderChunk.skinning_vertex; if (!chunk.includes(last)) throw new Error('shader: ' + last);
      s.vertexShader = s.vertexShader.replace('#include <skinning_pars_vertex>', '#include <skinning_pars_vertex>\n' + HEAD).replace('#include <skinning_vertex>', chunk.replace(last, 'skinned.xyz = hullOut( skinned.xyz );\n' + last));
    }; m.customProgramCacheKey = () => key + '|hull';
  }
  return u;
}
