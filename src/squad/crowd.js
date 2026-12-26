// Many zombies at once. What they can do is worked out once, with the same walking and falling as everybody else, and kept as rows of a picture:
// one row holds where all joints are at one moment. The graphics card puts each zombie into the row it is told, so a crowd costs as much as a few people.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { alignQuat, clamp } from '../math.js';
import { Body, measure } from '../play/body.js';
import { calmly } from '../calm.js';
import { sturdy } from '../sturdy.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), TAU = Math.PI * 2, smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const rot = (x, y = 0, z = 0) => Q().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), FPS = 30, sets = new Map();
/** Who they were. */
export const FACES = ['d', 'pixels', 'robin'];
/** Joints that shots, blows and slime ask for. */
export const SPOTS = ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head', 'leftUpperArm', 'leftLowerArm', 'leftHand', 'rightUpperArm', 'rightLowerArm', 'rightHand', 'leftUpperLeg', 'leftLowerLeg', 'leftFoot', 'rightUpperLeg', 'rightLowerLeg', 'rightFoot'];
const UPPER = (n) => !/hips|Leg|Foot|Toes/.test(n), ARM = /Shoulder|Arm|Hand|Thumb|Index|Middle|Ring|Little/;

/** Turns part of a pose: every joint above the hips goes along. */
const lean = (D, q, which = UPPER) => { for (const n in D) if (which(n)) D[n] = D[n].clone().premultiply(q); };
/** Puts an arm where it should point: both directions in the frame of the whole body. */
function arm(frame, D, side, up, low, k = 1) {
  const R = (n) => frame.restPos(n), a = R(side + 'UpperArm'), b = R(side + 'LowerArm'), c = R(side + 'Hand'); if (!a || !b || !c) return; const back = V(0, 0, -1), pole = V(side === 'left' ? .5 : -.5, -.8, -.3), one = alignQuat(b.clone().sub(a).normalize(), back, up.clone().normalize(), pole), two = alignQuat(c.clone().sub(b).normalize(), back, low.clone().normalize(), pole), was = D[side + 'Hand'] ?? D[side + 'LowerArm'] ?? Q();
  const put = (n, q) => { D[n] = (D[n] ?? q).clone().slerp(q, k); }; put(side + 'UpperArm', one); put(side + 'LowerArm', two); const hand = two.clone().multiply(rot(.35)); const turned = hand.clone().multiply(was.clone().invert()); for (const n of Object.keys(D)) if (n.startsWith(side) && /Thumb|Index|Middle|Ring|Little/.test(n)) put(n, turned.clone().multiply(D[n])); put(side + 'Hand', hand);
}
/** The bearing of the dead: bent, the head to one side, the arms half forward. much: 0..1, reach: how far the arms stretch out. */
function dead(frame, D, t, { much = 1, reach = .5, tilt = 1, sway = 0 } = {}) {
  lean(D, rot(.20 * much, Math.sin(t * TAU) * .05 * much, sway * .06 + .05 * tilt * much)); const h = rot(-.18 * much + Math.sin(t * TAU * 2) * .03, .16 * tilt * much, .26 * tilt * much); for (const n of ['neck', 'head']) if (D[n]) D[n] = D[n].clone().multiply(n === 'neck' ? Q().slerp(h, .45) : h);
  for (const [side, s, o] of [['left', 1, 0], ['right', -1, .5]]) { const w = Math.sin((t + o) * TAU) * .16, f = reach * (side === (tilt > 0 ? 'left' : 'right') ? 1 : .62); arm(frame, D, side, V(s * .30, -1 + f * .95 + w * .3, .12 + f + w), V(s * .02, -.55 + f * .8 + w * .5, .55 + f * .6), .82 * much); }
}

/** Plays everything once and writes it down, with a pause after each movement so that the browser can go on answering. */
function* bake(set) {
  const stage = new THREE.Group(), body = new Body(set, stage, {}), rows = [], spots = [], clips = {}, base = body.show.bind(body), frame = body.frame, skin = body.meshes.find((m) => m.isSkinnedMesh), bones = skin.skeleton.bones, m = new THREE.Matrix4(), back = new THREE.Matrix4(), p = V(); let change = null, last = null;
  body.show = (D, offset) => { last = [D, offset.clone()]; const E = { ...D }, o = offset.clone(); change?.(E, o); base(E, o); }; body.root.visible = true; const fresh = () => { body.put(0, 0, 0, 0); change = null; for (let i = 0; i < 40; i++) body.step(1 / 30, {}); };
  const write = () => {
    back.copy(body.root.matrixWorld).invert(); const row = new Float32Array(bones.length * 12); bones.forEach((b, i) => { m.multiplyMatrices(b.matrixWorld, skin.skeleton.boneInverses[i]).premultiply(back).multiply(skin.bindMatrix); const e = m.elements; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) row[i * 12 + r * 4 + c] = e[c * 4 + r]; }); rows.push(row); for (const n of SPOTS) { const o = body.nodes.get(n); if (o) p.setFromMatrixPosition(o.matrixWorld).applyMatrix4(back); else p.set(0, 1, 0); spots.push(p.x, p.y, p.z); }
  };
  const clip = (name, n, loop, more = {}) => { clips[name] = { from: rows.length, n, loop, time: n / FPS, ...more }; };
  // walking and running: one step of each leg, taken at even parts of it
  const gait = (name, n, pace, run, bend) => {
    fresh(); let t = 0; change = (D, o) => bend(D, o, t); const opt = { go: V(0, 0, pace), run }; for (let i = 0; i < 90; i++) { t = body.walk.phase; body.step(1 / 60, opt); } while (!(body.walk.phase < .02)) { t = body.walk.phase; body.step(1 / 400, opt); }
    const z0 = body.root.position.z; let far = 0, was = body.walk.phase, turn = 0; const start = rows.length; for (let i = 0; i < n; i++) { for (let k = 0; k < 4000 && was + turn < i / n; k++) { const a = body.walk.phase; t = a; body.step(1 / 600, opt); if (body.walk.phase < a) turn++; was = body.walk.phase; } write(); } while (turn < 1) { const a = body.walk.phase; body.step(1 / 600, opt); if (body.walk.phase < a) turn++; } far = body.root.position.z - z0; clips[name] = { from: start, n, loop: true, time: n / FPS, far };
  };
  const still = (name, n, loop, fn, more) => { fresh(); body.step(1 / 30, {}); const [D, o] = last; clip(name, n, loop, more); for (let i = 0; i < n; i++) { const E = { ...D }, off = o.clone(); fn(E, off, loop ? i / n : i / (n - 1)); base(E, off); write(); } };
  gait('walk', 40, .62, 0, (D, o, t) => { dead(frame, D, t, { reach: .28, sway: Math.sin(t * TAU) }); o.y -= .015 + .012 * Math.max(0, Math.sin(t * TAU)); });
  yield; gait('run', 26, 1, .42, (D, o, t) => dead(frame, D, t, { much: .85, reach: .62, tilt: -.7, sway: Math.sin(t * TAU) }));
  yield; gait('sprint', 22, 1, .85, (D, o, t) => dead(frame, D, t, { much: .7, reach: .95, tilt: .6, sway: Math.sin(t * TAU) }));
  yield; still('idle', 90, true, (D, o, t) => { dead(frame, D, t, { reach: .05, sway: Math.sin(t * TAU) * 1.4 }); lean(D, rot(.03 * Math.sin(t * TAU * 2), .10 * Math.sin(t * TAU), 0)); });
  // a blow with both arms, the hands come down at .45
  yield; still('swipe', 24, false, (D, o, t) => { dead(frame, D, t * .3, { much: .8, reach: .4 }); const up = smooth(t / .32) * (1 - smooth((t - .36) / .16)), hit = smooth((t - .34) / .14) * (1 - smooth((t - .62) / .38)); lean(D, rot(-.22 * up + .42 * hit, .22 * up - .30 * hit, 0)); for (const [side, s] of [['left', 1], ['right', -1]]) { arm(frame, D, side, V(s * .35, .55, .75), V(s * -.05, .95, .30), up); arm(frame, D, side, V(s * .18, -.25, 1), V(-s * .35, -.55, 1), hit); } });
  yield; still('howl', 66, false, (D, o, t) => { dead(frame, D, t, { much: 1, reach: .1 }); const k = smooth(t / .18) * (1 - smooth((t - .86) / .14)), shake = Math.sin(t * 90) * .02 * k; lean(D, rot(-.42 * k + shake, shake, 0)); for (const n of ['neck', 'head']) if (D[n]) D[n] = D[n].clone().multiply(rot(-.38 * k)); for (const [side, s] of [['left', 1], ['right', -1]]) arm(frame, D, side, V(s * .85, -.45, -.25), V(s * .5, -.55, .65), k); o.y -= .05 * k; });
  yield; still('reel', 14, false, (D, o, t) => { const k = Math.sin(Math.min(1, t * 1.15) * Math.PI) * (1 - t * .3); dead(frame, D, 0, { reach: .4 }); lean(D, rot(-.55 * k, .30 * k, .10 * k)); for (const n of ['neck', 'head']) if (D[n]) D[n] = D[n].clone().multiply(rot(-.25 * k, .2 * k, 0)); o.z -= .10 * k; });
  // going down: on the back as people do when they are hit, and forward out of a run
  yield; { fresh(); change = (D) => { const w = 1 - smooth(body.fall.t / .5); if (w > .01) { const E = { ...D }; dead(frame, E, 0, { reach: .4 }); for (const n in D) D[n] = D[n].clone().slerp(E[n], w); } }; clip('back', 42, false); body.fall.drop(1e9); for (let i = 0; i < 42; i++) { body.step(1 / FPS, {}); write(); } }
  yield; { fresh(); frame.bones = frame.map; const lie = body.walk.prone; lie.prepare(frame); lie.up = () => false; let t = 0; change = (D, o) => { const w = smooth(t / .4); dead(frame, D, 0, { much: 1 - w, reach: .6 }); }; const opt = { go: V(0, 0, 1), run: .42 }; for (let i = 0; i < 50; i++) body.step(1 / 30, opt); const z = body.root.position.z; lie.down(); clip('front', 42, false); for (let i = 0; i < 42; i++) { t = i / FPS; lie.limp = smooth((t - .35) / .45); body.step(1 / FPS, i < 6 ? opt : {}); const far = body.root.position.z - z; body.root.position.z = 0; body.root.updateMatrixWorld(true); write(); body.root.position.z = z + far; clips.front.slide = far; } }
  yield; const wide = bones.length * 3, data = new Float32Array(wide * rows.length * 4); rows.forEach((r, i) => data.set(r, i * wide * 4)); const map = new THREE.DataTexture(data, wide, rows.length, THREE.RGBAFormat, THREE.FloatType); map.needsUpdate = true; const out = { map, clips, rows: rows.length, spots: new Float32Array(spots), geometry: skin.geometry, material: skin.material, height: set.height, waist: frame.restPos('hips').y / skin.matrixWorld.getMaxScaleOnAxis() + .055 }; body.dispose(); return out;
}

const HEAD = `
attribute vec4 iPlace; attribute vec4 iPose; attribute vec4 iLook; attribute vec4 iDye; attribute vec4 iLegs; attribute vec4 cloth; uniform highp sampler2D uJoints;
mat4 zJoint( float b, int row ) { int x = int( b + .5 ) * 3; vec4 a = texelFetch( uJoints, ivec2( x, row ), 0 ), c = texelFetch( uJoints, ivec2( x + 1, row ), 0 ), d = texelFetch( uJoints, ivec2( x + 2, row ), 0 ); return mat4( a.x, c.x, d.x, 0., a.y, c.y, d.y, 0., a.z, c.z, d.z, 0., a.w, c.w, d.w, 1. ); }
mat4 zSkin( float row ) { int r = int( row + .5 ); return zJoint( skinIndex.x, r ) * skinWeight.x + zJoint( skinIndex.y, r ) * skinWeight.y + zJoint( skinIndex.z, r ) * skinWeight.z + zJoint( skinIndex.w, r ) * skinWeight.w; }
mat4 zPut() { mat4 m = zSkin( iPose.x ) * ( 1. - iPose.z ) + zSkin( iPose.y ) * iPose.z; float s = sin( iPlace.w ), c = cos( iPlace.w ), k = iPose.w; return mat4( c * k, 0., -s * k, 0., 0., k, 0., 0., s * k, 0., c * k, 0., iPlace.xyz, 1. ) * m; }
`;
/** Shared by the picture and the shadow. */
function moved(material, map, shade, waist = 1) {
  material.onBeforeCompile = (s) => {
    s.uniforms.uJoints = { value: map }; s.uniforms.uWaist = { value: waist }; const put = (a, b) => { if (!s.vertexShader.includes(a)) throw new Error('shader: ' + a); s.vertexShader = s.vertexShader.replace(a, b); }; put('#include <common>', '#include <common>\nattribute vec4 skinIndex; attribute vec4 skinWeight;\n' + HEAD + (shade ? '' : 'varying vec4 vLook, vDye; varying vec3 vRest, vLegs; varying float vSeed; uniform float uWaist;'));
    if (shade) put('#include <begin_vertex>', 'vec3 transformed = ( zPut() * vec4( position, 1. ) ).xyz;');
    else {
      put('#include <beginnormal_vertex>', 'mat4 zM = zPut(); vLook = iLook; vDye = vec4( iDye.rgb, iDye.a * cloth.r ); vLegs = iLegs.rgb; vSeed = iLegs.a; vRest = vec3( position.x, position.y / uWaist, position.z ); vec3 objectNormal = normalize( mat3( zM ) * normal );'); put('#include <begin_vertex>', 'vec3 transformed = ( zM * vec4( position, 1. ) ).xyz;');
      // every one a little different: paler or darker clothes and skin, flushed when just hit, gone in the end
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vLook, vDye; varying vec3 vRest, vLegs; varying float vSeed;\nfloat zHash( vec3 p ) { return fract( sin( dot( p, vec3( 127.1, 311.7, 74.7 ) ) ) * 43758.5453 ); }\nfloat zNoise( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( mix( zHash( i ), zHash( i + vec3( 1, 0, 0 ) ), f.x ), mix( zHash( i + vec3( 0, 1, 0 ) ), zHash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( zHash( i + vec3( 0, 0, 1 ) ), zHash( i + vec3( 1, 0, 1 ) ), f.x ), mix( zHash( i + vec3( 0, 1, 1 ) ), zHash( i + vec3( 1 ) ), f.x ), f.y ), f.z ); }').replace('#include <color_fragment>', '#include <color_fragment>\n{ float k = dot( diffuseColor.rgb, vec3( .3, .6, .1 ) ), red = smoothstep( .03, .10, diffuseColor.r - max( diffuseColor.g, diffuseColor.b ) ); // a shirt and trousers in two colours, the shoes stay; worn, dirty towards the ground, and stained\nfloat n = zNoise( vRest * 9. + vSeed * 37. ), fine = zNoise( vRest * 34. + vSeed * 11. ), low = 1. - vRest.y; vec3 dye = mix( vLegs, vDye.rgb, smoothstep( .985, 1.0, vRest.y + ( fine - .5 ) * .01 ) ) * ( .5 + .9 * smoothstep( .0, .16, k ) ) * ( .72 + .42 * fine ); dye = mix( dye, vec3( .055, .042, .028 ), clamp( smoothstep( .45, .9, n * .7 + low * .55 + fine * .2 ) * .85, 0., 1. ) ); float spill = smoothstep( .68, .80, zNoise( vRest * 5.5 + vSeed * 53. ) + .16 * smoothstep( .15, .5, 1. - abs( vRest.y - 1.3 ) * 2.2 ) ); dye = mix( dye, vec3( .026, .003, .003 ) * ( .7 + .6 * fine ), spill * .85 ); diffuseColor.rgb = mix( diffuseColor.rgb, dye, vDye.a * ( 1. - red ) * smoothstep( .10, .125, vRest.y ) ); float g = dot( diffuseColor.rgb, vec3( .3, .6, .1 ) ); diffuseColor.rgb = mix( vec3( g ), diffuseColor.rgb, vLook.y ) * vLook.x; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .30, .02, .02 ), vLook.z * .55 ); }').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif ( vLook.w < 1. && fract( 52.9829 * fract( dot( gl_FragCoord.xy, vec2( .06711, .00584 ) ) ) ) > vLook.w ) discard;');
    }
  }; material.customProgramCacheKey = () => 'crowd' + (shade ? 'shade' : ''); return material;
}

/** Fetches one of the dead and everything they can do, once. */
export function loadDead(who) {
  if (!sets.has(who)) { const job = window.jadeAsset('dead-' + who).then((b) => sturdy(new GLTFLoader()).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '')).then((g) => calmly(bake(measure(who, g)))); job.catch(() => sets.delete(who)); sets.set(who, job); } return sets.get(who);
}

/** One draw call for each face, and one for its shadows. */
export class Crowd {
  constructor(list, scene, most = 72) {
    this.root = new THREE.Group(); this.root.name = 'Crowd'; this.list = list; this.most = most; this.parts = list.map((set) => {
      const g = new THREE.InstancedBufferGeometry(); g.index = set.geometry.index; for (const n of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) g.setAttribute(n, set.geometry.attributes[n]); g.setAttribute('cloth', set.geometry.attributes.color); const at = {}; for (const n of ['iPlace', 'iPose', 'iLook', 'iDye', 'iLegs']) { const a = at[n] = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); } g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(V(), 1e6);
      const look = moved(new THREE.MeshStandardMaterial({ map: set.material.map, normalMap: set.material.normalMap ?? null, roughness: .86, metalness: 0, envMapIntensity: .6 }), set.map, false, set.waist), m = new THREE.Mesh(g, look); m.name = 'Dead'; m.customDepthMaterial = moved(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), set.map, true); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.raycast = () => {}; const p = { m, g, at, set, near: 0 }; m.onBeforeShadow = () => { p.all = g.instanceCount; g.instanceCount = p.near; }; m.onAfterShadow = () => { g.instanceCount = p.all; }; this.root.add(m); return p;
    }); scene.add(this.root); this.ball = new THREE.Sphere(V(), 1.4);
  }
  /** Only those that can be seen, or whose shadow could be; the near ones first, because only they throw a sharp shadow. all: { face, x, y, z, yaw, size, a, b, mix, light, colour, hurt, solid, dye: the shirt [r, g, b, how much], legs: the trousers [r, g, b, a number that makes the stains different] }. */
  draw(all, camera, frustum, far = 170) {
    const n = this.parts.map(() => 0), c = camera.position, { ball } = this; for (const turn of [0, 1]) { if (turn) this.parts.forEach((p, k) => { p.near = n[k]; }); for (const o of all) { const p = this.parts[o.face], i = n[o.face]; if (i >= this.most || o.hidden) continue; const dx = o.x - c.x, dz = o.z - c.z, d = dx * dx + dz * dz; if (d > far * far || (d > 900) !== !!turn) continue; if (d > 200) { ball.center.set(o.x, o.y + .9, o.z); if (!frustum.intersectsSphere(ball)) continue; } n[o.face]++; p.at.iPlace.setXYZW(i, o.x, o.y, o.z, o.yaw); p.at.iPose.setXYZW(i, o.a, o.b, o.mix, o.size); p.at.iLook.setXYZW(i, o.light, o.colour, o.hurt, o.solid); p.at.iDye.setXYZW(i, ...o.dye); p.at.iLegs.setXYZW(i, ...o.legs); } }
    this.shown = 0; this.parts.forEach((p, k) => { p.g.instanceCount = n[k]; p.m.visible = n[k] > 0; this.shown += n[k]; if (n[k]) for (const a of Object.values(p.at)) { a.clearUpdateRanges(); a.addUpdateRange(0, n[k] * 4); a.needsUpdate = true; } });
  }
  dispose() { this.root.removeFromParent(); for (const p of this.parts) { p.g.dispose(); p.m.material.dispose(); p.m.customDepthMaterial.dispose(); } }
}
