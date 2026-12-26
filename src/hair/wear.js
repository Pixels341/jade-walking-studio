// A person's hairstyle: takes their own hair off, fills in the skin below it, and puts another one on. Everything is made here, from the shape of the head.
import * as THREE from 'three';
import { VRMSpringBoneCollider, VRMSpringBoneColliderShapeCapsule, VRMSpringBoneColliderShapeSphere, VRMSpringBoneJoint } from '@pixiv/three-vrm';
import { calmly } from '../calm.js';
import { hullInto, hullOf } from '../hull.js';
import { soft, strands } from '../look.js';
import { soil } from '../grime.js';
import { cover, whole } from '../shown.js';
import { grow, Scalp } from './grow.js';
import { heads } from './heads.js';
import { under } from './cut.js';
import { ears, lining, scalp } from './scalp.js';
import { styleById } from './styles.js';

const { max, min, abs } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), BODY = ['neck', 'upperChest', 'chest', 'spine', 'hips'], ARMS = ['left', 'right'].map((s) => ['UpperArm', 'LowerArm', 'Hand'].map((n) => s + n));
const EARS = { jade: { size: .90 }, d: { size: 1 }, robin: { size: .90 }, pixels: { size: 1 } }, BROWS = { jade: '#6b4537' };
const grown = new Map(), hulls = new Map(), KEEP = 3;   // what was grown last is kept: person + style
/** A head of hair is some twenty megabytes: those that nobody wears any more go, the oldest first. */
function tidy() { for (const [key, e] of grown) { if (grown.size <= KEEP) return; if (e.worn > 0 || !e.made) continue; e.made.g.dispose(); e.made.brows?.dispose(); grown.delete(key); } }

/** How single strands move against each other: they lag behind the head, swing back and flutter in the wind. */
const SWAY = 'attribute vec4 strand; uniform vec3 hSway, hGust, hSpin, hCrown; uniform float hTime;\n';
const MOVE = '{ float r = strand.x; vec3 d = hSway * ( .55 + .9 * r ) + hGust * sin( hTime * ( 9. + 8. * r ) + r * 40. + strand.y * 3. ) + cross( hSpin, skinned.xyz - hCrown ) * ( .5 + r ); skinned.xyz += d * color.a; }\n';

export class Hairdo {
  /** body: { scene, person, bones: { head, neck … as they are in the model }, rest: the same names -> where they are when the person stands as modelled, manager: the swinging joints, dirt: () => what makes this body dirty } */
  constructor(body) { this.body = body; this.parts = []; this.links = []; this.kept = null; this.meshes = []; this.style = ''; this.color = ''; this.turn = 0; body.scene.traverse((o) => { if (o.isMesh && !o.userData.hairdo && !o.userData.outfit) this.meshes.push(o); }); }
  /** Their own hair, its fine edge on the forehead, and everything the new skin lies over. on: false puts it back. */
  bare(h, on) {
    this.meshes.forEach((o, k) => { if (/ hair (strands|under-layer)$/.test([o.material].flat()[0].name) || h.hide.includes(k)) { o.visible = !on; o.userData.off = on; } const gone = h.drop[k], under = !!whole(o).userData.under; cover(o, 'hair', on && (gone || under) ? { key: 'hair', gone, under } : null); });
  }
  /** Finds out, once for every shape, which of its points lie under the new skin. Clothes never do: a collar stands around the neck and is seen. */
  *covered(h, H) { const v = V(), deep = -h.net.deep - .03; for (const o of this.meshes) { const m = [o.material].flat()[0], g = whole(o); if (!o.isSkinnedMesh || g.userData.under !== undefined || !m.isMeshStandardMaterial || / body\b/.test(m.name) || !/\|cut/.test(m.customProgramCacheKey())) continue; g.userData.under = yield* under(g.attributes.position, h, (p, i) => { v.fromBufferAttribute(p, i).applyMatrix4(o.bindMatrix); if (v.y < H.y + h.net.at[1] + deep) return null; return h.net.into([v.x - H.x, v.y - H.y, v.z - H.z]); }); } }
  /** In an outfit: then nobody looks down into their own collar. */
  get dressed() { return this.body.scene.children.some((o) => o.name === 'Outfit'); }
  /** Where the model lies while its points are bound: some models are stored lower than they stand. */
  get lie() { if (!this.lying) { const { bones, rest } = this.body, o = this.meshes.find((m) => m.skeleton?.bones.includes(bones.head)), k = o.skeleton; this.lying = rest.head.clone().multiply(k.boneInverses[k.bones.indexOf(bones.head)]).multiply(o.bindMatrix.clone().invert()); } return this.lying; }
  /** id: '' = their own hair. settle: gets things ready for drawing before they are seen. */
  async wear(id = '', color = '', settle = null) {
    const turn = ++this.turn, style = styleById(id); if (!style) { this.off(); this.tint(color); return; } if (this.style === id) { this.dye(color); return; }
    const all = await heads(), h = all[this.body.person]; if (!h || turn !== this.turn) return; const { bones, rest, scene } = this.body, M = this.lie, H = V().setFromMatrixPosition(rest.head).applyMatrix4(M.clone().invert()), key = this.body.person + ' ' + id;
    if (!grown.has(key)) { const e = { worn: 0, made: null }; e.job = (async () => { const S = new Scalp(h, H, h.hull), s = Object.create(style), g = await calmly(grow(S, s, 11)); return { g: geometry(g), root: g.root, chains: g.chains, bands: s.bands?.({ S, k: S.k }) ?? [], brows: BROWS[h.id] ? await calmly(brows(S)) : null, S }; })(); e.job.then((m) => { e.made = m; }, () => grown.delete(key)); grown.set(key, e); }
    const kept = grown.get(key); grown.delete(key); grown.set(key, kept);   // the newest is last
    const made = await kept.job; await calmly(this.covered(h, H)); if (turn !== this.turn) return;
    // the joints: the head, then those of the hair, then the body for what lies on it
    const inv = (m) => m.clone().invert().multiply(M), links = [], bone = [bones.head], back = [inv(rest.head)], ends = []; for (const [c, line] of made.chains.entries()) { let up = bones.head, at = rest.head.clone(); line.forEach((p, i) => { const w = V(...p).applyMatrix4(M), o = new THREE.Object3D(); o.name = `Hair ${id} ${c + 1} ${'ABCDEFGH'[i]}`; o.userData.hairdo = true; o.position.copy(w).applyMatrix4(at.clone().invert()); o.updateMatrix(); at = at.clone().multiply(o.matrix); o.hairUp = up; o.hairAt = at.clone(); if (i < line.length - 1) { bone.push(o); back.push(inv(at)); } links.push(o); up = o; }); ends.push(line.length); }
    const first = bone.length, names = [...BODY, ...ARMS.flat()].filter((n) => bones[n]); for (const n of names) { bone.push(bones[n]); back.push(inv(rest[n])); } const no = (n) => bone.indexOf(bones[n]), skeleton = new THREE.Skeleton(bone, back), skinBones = ['head', 'neck'], small = new THREE.Skeleton(skinBones.map((n) => bones[n]), skinBones.map((n) => inv(rest[n])));
    const u = { hSway: { value: V() }, hGust: { value: V() }, hSpin: { value: V() }, hCrown: { value: V() }, hTime: { value: 0 } }, parts = [], put = (g, m, name, k = small, shade = false) => { const o = new THREE.SkinnedMesh(g, m); o.name = name; o.userData.hairdo = true; o.bind(k, new THREE.Matrix4()); o.frustumCulled = false; o.receiveShadow = true; o.castShadow = shade; parts.push(o); return o; };
    /* the edge writes its depth, though it is see-through: below its full part there is nothing, and the picture's shading (photo.js) would take that for a deep hole and paint it black */
    const env = this.like()?.envMapIntensity ?? 1, skin = (rim) => near(rim ? .0012 : 0, soft(new THREE.MeshStandardMaterial({ name: 'Hair scalp skin', vertexColors: true, roughness: 1, envMapIntensity: env, transparent: rim, polygonOffset: rim, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
    const skins = scalp(h, H, made.root, style.scalp ?? .6).map((g, i) => put(g, skin(i === 1), 'Hair scalp', small, i === 0)); put(ears(h, all.ear, H, EARS[h.id]), skin(false), 'Hair ears', small, true); if (h.lining) put(lining(h, H, no('neck'), max(no('upperChest'), no('chest'))), new THREE.MeshStandardMaterial({ name: 'Hair lining', color: new THREE.Color(...h.lining.col).multiplyScalar(1.8), roughness: 1, envMapIntensity: env, side: THREE.DoubleSide }), 'Hair lining', skeleton).visible = !this.dressed;
    const look = (name, more = {}) => { const m = new THREE.MeshPhysicalMaterial({ name, vertexColors: true, roughness: style.gloss ?? .46, ior: 1.46, anisotropy: .78, envMapIntensity: env, side: THREE.DoubleSide, ...more }); strands(m); const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; m.customProgramCacheKey = () => key + '|both'; return m; };   // a strand has no back: it is lit the same from both sides
    { const m = look('Hair new'), was = m.onBeforeCompile, long = !!made.chains.length && !!h.hull; let hull = null; if (long) { hull = hulls.get(h.id); if (!hull) hulls.set(h.id, hull = hullOf(h.hull, { spine: BODY.slice(1).map(no), arms: ARMS.map((a) => a.map(no)), soft: [-1, -1] }, H.y - .008)); hull = { ...hull, hSpine: { value: new THREE.Vector4(...BODY.slice(1).map(no)) }, hBone: { value: ARMS.map((a) => V(...a.map(no))) } }; }
      m.onBeforeCompile = (s, r) => { was.call(m, s, r); Object.assign(s.uniforms, u); hullInto(s, hull, MOVE); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SWAY); }; m.customProgramCacheKey = () => 'hair-new' + long; const strandsOf = put(made.g, m, 'Hair new', skeleton, true); strandsOf.onBeforeRender = () => { if (this.u) this.live(); }; }
    for (const b of made.bands) { const c = b.chain ?? -1, n = c < 0 ? 0 : ends[c] - 1, j = c < 0 ? 0 : 1 + ends.slice(0, c).reduce((a, x) => a + x - 1, 0) + min(n - 1, Math.floor(b.place * n)); put(band(b, made.S, j), new THREE.MeshStandardMaterial({ name: 'Hair band', color: '#101012', roughness: .8 }), 'Hair band', skeleton, false); }
    if (made.brows) put(made.brows, near(.0055, look('Hair brows', { color: BROWS[h.id] })), 'Hair brows');
    const dirt = this.body.dirt?.(); if (dirt?.u) for (const o of parts) soil(o.material, dirt.u); const box = new THREE.Group(); box.userData.hairdo = true; box.add(...parts); 
    const mesh = parts.find((o) => o.name === 'Hair new'); this.paint(mesh, skins, h, made.root, style, color); if (settle) { box.visible = false; scene.add(box); await Promise.resolve(settle(box)).catch(() => {}); if (turn !== this.turn) { box.removeFromParent(); this.free(parts); return; } box.visible = true; } else scene.add(box);
    // ready: now all at once
    const joints = [...(this.body.manager?.joints ?? [])], center = joints[0]?.center ?? null; this.drop(); this.tint(''); this.bare(h, true); this.worn = kept; kept.worn++; tidy(); this.box = box; this.parts = parts; this.strands = mesh; this.inside = parts.find((o) => o.name === 'Hair lining'); this.skins = skins; this.u = u; this.h = h; this.root = made.root; this.style = id; this.color = color; this.hang(links, made.chains.map((c) => c.length), style.joints, center);
  }
  /** The swinging joints of the new hair take the place of those of the old. */
  hang(links, counts, { stiff = .5, drag = .5, fall = .3 } = {}, center = null) {
    const h = this.h, { manager, bones, rest } = this.body; if (!manager) return; this.kept ??= [...manager.joints].filter((j) => /^Hair/.test(j.bone.name) && !j.bone.userData.hairdo); for (const j of this.kept) manager.deleteJoint(j);
    for (const o of links) o.hairUp.add(o); bones.head.updateWorldMatrix(true, true); this.links = links; if (!links.length) return;
    const own = (n, shape) => { const c = new VRMSpringBoneCollider(shape); c.userData.hairdo = true; bones[n].add(c); links.push(c); return c; }, at = (n, p) => p.applyMatrix4(this.lie).applyMatrix4(rest[n].clone().invert()), S = this.h, up = V().setFromMatrixPosition(rest.head).applyMatrix4(this.lie.clone().invert()), spot = (y, z) => { const p = S.net.out([0, y, z]); return V(p[0] + up.x, p[1] + up.y, p[2] + up.z); };
    const trunk = h.hull ? this.trunk(h.hull, own, at) : [], colliders = [...trunk, own('head', new VRMSpringBoneColliderShapeSphere({ offset: at('head', spot(-.005, .012)), radius: .070 })), own('neck', new VRMSpringBoneColliderShapeCapsule({ offset: at('neck', spot(-.070, -.004)), tail: at('neck', spot(-.165, -.026)), radius: .054 }))], groups = [{ name: 'Head', colliders }];
    // nothing pushes the hair while it lies as it was combed
    { const w = links.filter((o) => !(o instanceof VRMSpringBoneCollider)).map((o) => V().setFromMatrixPosition(o.hairAt)), ab = V(), ap = V(); for (const c of colliders) { const s = c.shape, M = rest[Object.keys(bones).find((n) => bones[n] === c.parent)], a = s.offset.clone().applyMatrix4(M), b = (s.tail ?? s.offset).clone().applyMatrix4(M); ab.subVectors(b, a); const L = ab.lengthSq() || 1; for (const p of w) { const t = max(0, min(1, ap.subVectors(p, a).dot(ab) / L)), d = p.distanceTo(ap.copy(a).addScaledVector(ab, t)) - .013; if (d < s.radius) s.radius = max(.01, d); } } } bones.head.updateWorldMatrix(true, true); bones.neck.updateWorldMatrix(true, true);
    let k = 0; for (const n of counts) { for (let i = 0; i < n - 1; i++) { const j = new VRMSpringBoneJoint(links[k + i], links[k + i + 1], { hitRadius: .012, stiffness: stiff * (1 - .5 * i / n), gravityPower: fall, gravityDir: V(0, -1, 0), dragForce: drag }, groups); j.userGravity = V(0, -fall, 0); j.follows = true; j.center = center; j.setInitState(); manager.addJoint(j); } k += n; }
  }
  /** Shoulders, trunk and arms as round bodies that hair can lie on, as wide as the clothes are there. */
  trunk(d, own, at) {
    const { rest, bones } = this.body, M = this.lie.clone().invert(), spot = (n) => V().setFromMatrixPosition(rest[n]).applyMatrix4(M), away = (p) => { const g = [p.x, p.y, p.z].map((v, i) => Math.round((v - d.from[i]) / d.step - .5)); return g.some((v, i) => v < 0 || v >= d.dim[i]) ? 1 : (d.map[4 * (g[0] + d.dim[0] * (g[1] + d.dim[1] * g[2])) + 3] / 255 * 2 - 1) * d.far; }, wide = (p, x, y, z, most) => { for (let s = 0; s < most; s += .004) if (away(V(p.x + x * s, p.y + y * s, p.z + z * s)) > -.002) return s; return most; };
    const list = ['upperChest', 'chest', 'spine', 'hips'].filter((n) => bones[n]).map((n) => { const p = spot(n), f = wide(p, 0, 0, 1, .2), b = wide(p, 0, 0, -1, .2), w = min(wide(p, 1, 0, 0, .19), wide(p, -1, 0, 0, .19)), r = max(.05, (f + b) / 2); return { n, p: V(p.x, p.y, p.z + (f - b) / 2), r, x: max(0, w - r) }; }), out = [], tube = (n, a, b, r) => { if (r > .02) out.push(own(n, new VRMSpringBoneColliderShapeCapsule({ offset: at(n, a.clone()), tail: at(n, b.clone()), radius: r }))); };
    list.slice(1).forEach((b, i) => { const a = list[i]; for (const s of a.x + b.x > .02 ? [1, -1] : [1]) tube(a.n, V(a.p.x + s * a.x, a.p.y + (i ? 0 : .04), a.p.z), V(b.p.x + s * b.x, b.p.y, b.p.z), min(a.r, b.r)); });
    for (const s of ['left', 'right']) { const a = spot(s + 'UpperArm'), b = spot(s + 'LowerArm'), c = spot(s + 'Hand'), arm = d.arms[s === 'left' ? 0 : 1]?.r ?? [.06, .05, .04], i = V(a.x * .45, a.y + .01, a.z), top = max(.03, wide(V((a.x + i.x) / 2, a.y, a.z), 0, 1, 0, .12) - .006); tube('upperChest', i, a, top); tube(s + 'UpperArm', a, b, arm[1]); tube(s + 'LowerArm', b, c, arm[2]); } return out;
  }
  /** Another colour for the same hair. */
  dye(color) { if (!this.strands || color === this.color) return; this.color = color; this.paint(this.strands, this.skins, this.h, this.root, styleById(this.style), color); }
  paint(mesh, skins, h, root, style, color) {
    const c = new THREE.Color(color || this.ownColor()); mesh.material.color.copy(c).multiplyScalar(1.85); const k = style.scalp ?? .6, l = .3 * c.r + .59 * c.g + .11 * c.b, d = c.clone().multiplyScalar(.62), tint = (s, x, t) => s ** (1 - t) * max(.002, x) ** t;   // dark hair on fair skin looks dark long before it covers it
    for (const o of skins) { const a = o.geometry.attributes.color, x = a.array; for (let i = 0; i < root.length; i++) { const t = root[i] / 255 * k * (1 - .35 * min(1, l * 2)); for (let j = 0; j < 3; j++) x[4 * i + j] = 255 * tint((h.col[3 * i + j] / 255) ** 2, [d.r, d.g, d.b][j], t); } a.needsUpdate = true; }
  }
  /** Another colour for their own hair. */
  tint(color) {
    for (const [o, m] of this.dyed ?? []) { o.material.dispose(); o.material = m; } this.dyed = null; this.color = color; if (!color) return; const own = this.ownColor(), c = new THREE.Color(color).multiplyScalar(.72), k = new THREE.Color(c.r / max(own.r, .002), c.g / max(own.g, .002), c.b / max(own.b, .002)); this.dyed = [];
    for (const o of this.meshes) { const was = o.material; if (Array.isArray(was) || !/ hair (strands|under-layer)$/.test(was.name)) continue; const m = was.clone(); m.onBeforeCompile = was.onBeforeCompile; m.customProgramCacheKey = was.customProgramCacheKey; m.color.multiply(k); this.dyed.push([o, was]); o.material = m; }
  }
  /** Does something while the person looks as they were loaded: a second body is copied from that. */
  aside(what) {
    const { scene } = this.body, dyed = (this.dyed ?? []).map(([o, m]) => [o, o.material, m]); for (const [o, , m] of dyed) o.material = m; const top = this.links.filter((o) => !this.links.includes(o.parent)).map((o) => [o, o.parent]); this.box?.removeFromParent(); for (const [o] of top) o.removeFromParent(); if (this.box) this.bare(this.h, false);
    try { return what(); } finally { if (this.box) { this.bare(this.h, true); scene.add(this.box); } for (const [o, p] of top) p.add(o); for (const [o, m] of dyed) o.material = m; }
  }
  /** The swinging joints they have without a hairstyle. */
  own() { return [...[...(this.body.manager?.joints ?? [])].filter((j) => !j.bone.userData.hairdo), ...(this.box ? this.kept ?? [] : [])]; }
  /** What colour their own hair has: the middle of all its strands. */
  ownColor() { if (this.natural) return this.natural; const o = this.meshes.find((m) => / hair strands$/.test([m.material].flat()[0].name)), a = o?.geometry.attributes.color, c = new THREE.Color(.03, .02, .015); if (a) { let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < a.count; i += 97) { r += a.getX(i); g += a.getY(i); b += a.getZ(i); n++; } c.setRGB(r / n, g / n, b / n).multiply([o.material].flat()[0].color); } return this.natural = c; }
  like() { let m = null; for (const o of this.meshes) for (const x of [o.material].flat()) if (/ face$/.test(x.name)) m ??= x; return m; }
  /** Every picture: where the head went, and how the strands swing after it. */
  live() {
    const now = performance.now() / 1000, dt = now - (this.time ?? now - .016); if (dt < .004) return; this.time = now; if (this.inside) this.inside.visible = !this.dressed; const { head } = this.body.bones, e = head.matrixWorld, p = V(0, .13, 0).applyMatrix4(e), u = this.u, m = this.motion ??= { p: p.clone(), v: V(), s: V(), sv: V(), yaw: 0, spin: 0, sp: 0 }, x = V(0, 0, 1).transformDirection(e), yaw = Math.atan2(x.x, x.z);
    if (dt > .25 || p.distanceTo(m.p) > 4) { m.p.copy(p); m.v.set(0, 0, 0); m.s.set(0, 0, 0); m.sv.set(0, 0, 0); m.yaw = yaw; m.sp = m.spin = 0; u.hSway.value.set(0, 0, 0); u.hSpin.value.set(0, 0, 0); u.hCrown.value.copy(p); u.hGust.value.set(0, 0, 0); return; }
    const blow = this.body.manager?.blow, v = p.clone().sub(m.p).divideScalar(dt), acc = v.clone().sub(m.v).divideScalar(dt).clampLength(0, 60); m.p.copy(p); m.v.lerp(v, 1 - Math.exp(-dt * 25)); const aim = blow ? blow.clone().multiplyScalar(.030).addScaledVector(acc, -.0006) : m.v.clone().multiplyScalar(-.010).addScaledVector(acc, -.0005); aim.clampLength(0, .034);
    let w = yaw - m.yaw; m.yaw = yaw; w = Math.atan2(Math.sin(w), Math.cos(w)) / dt; const lag = max(-.35, min(.35, -w * .045)), N = max(1, Math.ceil(dt / .012)), t = dt / N; for (let i = 0; i < N; i++) { m.sv.addScaledVector(aim.clone().sub(m.s), 190 * t).multiplyScalar(Math.exp(-8 * t)); m.s.addScaledVector(m.sv, t); m.sp = (m.sp + (lag - m.spin) * 190 * t) * Math.exp(-8 * t); m.spin += m.sp * t; }
    m.s.clampLength(0, .045); u.hSway.value.copy(m.s); u.hSpin.value.set(0, max(-.5, min(.5, m.spin)), 0); u.hCrown.value.copy(p); u.hTime.value = now % 1000; const f = blow ? blow.length() * .010 : min(.005, m.v.length() * .0008); u.hGust.value.set(.7 * f, .4 * f, f);
  }
  free(parts) { for (const m of parts) { if (m.name !== 'Hair new' && m.name !== 'Hair brows') m.geometry.dispose(); m.material.dispose(); m.skeleton.dispose(); } }
  /** Takes the new hair off, but does not put the old back on. */
  drop() { const { manager } = this.body; if (manager) for (const j of [...manager.joints]) if (j.bone.userData.hairdo) manager.deleteJoint(j); this.box?.removeFromParent(); for (const o of this.links) o.removeFromParent(); this.free(this.parts); this.parts = []; this.links = []; this.box = this.strands = this.inside = null; if (this.worn) { this.worn.worn--; this.worn = null; tidy(); } }
  off() { this.turn++; if (!this.style) return; this.drop(); this.bare(this.h, false); for (const j of this.kept ?? []) this.body.manager.addJoint(j); this.kept = null; for (const j of this.body.manager?.joints ?? []) j.reset(); this.style = this.color = ''; }
}

/** The edge of the new skin always lies over the old, though it follows it only roughly: every point is drawn a little nearer to the camera, on the same line of sight. */
function near(by, m) { if (!by) return m; const was = m.onBeforeCompile, key = m.customProgramCacheKey?.() ?? ''; m.onBeforeCompile = (s, r) => { was?.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position = projectionMatrix * vec4( mvPosition.xyz * ( 1. - ' + by + ' / max( .05, length( mvPosition.xyz ) ) ), 1. );'); }; m.customProgramCacheKey = () => key + '|near'; return m; }
function geometry(d) { const g = new THREE.BufferGeometry(), n = d.position.length / 3, at = (k, a, s, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, s, norm)); at('position', d.position, 3); at('normal', d.normal, 4, true); at('tangent', d.tangent, 4, true); at('color', d.color, 4, true); at('strand', d.strand, 4, true); at('skinIndex', d.skinIndex, 4); at('skinWeight', d.skinWeight, 4, true); g.setIndex(new THREE.BufferAttribute(d.index, 1)); g.boundingSphere = new THREE.Sphere(V(d.position[0], d.position[1], d.position[2]), 1); g.boundingBox = new THREE.Box3().setFromCenterAndSize(g.boundingSphere.center, V(1.2, 1.2, 1.2)); g.userData.points = n; return g; }
/** an elastic band. joint: the one it hangs on */
function band({ at, dir, r, tube }, S, joint) {
  const g = new THREE.TorusGeometry(r, tube, 8, 24), n = g.attributes.position.count, J = new Uint8Array(4 * n), W = new Uint8Array(4 * n); for (let i = 0; i < n; i++) { J[4 * i] = joint; W[4 * i] = 255; } const p = S.net.out(at), d = S.net.out([at[0] + dir[0], at[1] + dir[1], at[2] + dir[2]]), z = V(d[0] - p[0], d[1] - p[1], d[2] - p[2]).normalize();
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), z)); g.translate(p[0] + S.H[0], p[1] + S.H[1], p[2] + S.H[2]); g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); return g;
}
/** Eyebrows, for somebody whose own lay under the old hair: short hairs along a line above each eye. */
function* brows(S) {
  const line = [[9, .0140], [17, .0185], [25, .0220], [31, .0230], [37, .0200], [42, .0155]], style = { points: 5, locks: 2, strands: 0 }, P = [], N = [], T = [], C = [], O = [], J = [], W = [], I = []; let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; void style;
  for (const side of [1, -1]) for (let i = 0; i < 340; i++) { const t = rnd() ** .9, k = t * (line.length - 1), j = min(line.length - 2, Math.floor(k)), f = k - j, a = line[j][0] + (line[j + 1][0] - line[j][0]) * f, e = line[j][1] + (line[j + 1][1] - line[j][1]) * f, wide = .0032 * (1 - .75 * t) * (t < .08 ? .6 + 5 * t : 1), y = e + (rnd() - .5) * 2 * wide, up = .9 - 1.15 * t + (rnd() - .5) * .3, L = .0062 * (.75 + .5 * rnd()) * (1 - .3 * t), v = P.length / 3, deg = L * Math.cos(up) / .085 * 57.3, tone = .75 + .5 * rnd();
    for (let q = 0; q < 3; q++) { const g = q / 2, p = S.spot(side * (a + deg * g), y + L * Math.sin(up) * g * (1 - .3 * g), .0009 + .0009 * g), n = S.net.out(S.out(p)).map((x, c) => x - S.net.at[c]), o = S.net.out(p).map((x, c) => x + S.H[c]), w = .00021 * (1 - .75 * g), dy = Math.cos(up), dx = -Math.sin(up) * side; for (const z of [-1, 1]) { P.push(o[0] + dx * w * z, o[1] + dy * w * z, o[2]); N.push(...n, 0); T.push(Math.cos(up) * side, Math.sin(up), 0, 1); C.push(tone, tone, tone, 0); O.push(0, 0, 0, 0); J.push(0, 0, 0, 0); W.push(1, 0, 0, 0); } if (q) { const b = v + 2 * q; I.push(b - 2, b - 1, b, b - 1, b + 1, b, b - 2, b, b - 1, b - 1, b, b + 1); } } if (i % 60 === 59) yield; }
  const g = new THREE.BufferGeometry(), F = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); F('position', P, 3); F('normal', N, 4); F('tangent', T, 4); F('color', C, 4); F('strand', O, 4); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(J, 4)); F('skinWeight', W, 4); g.setIndex(I); return g;
}
