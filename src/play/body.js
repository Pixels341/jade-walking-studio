// A light body that moves by itself: people to talk to, opponents and drivers. It walks, holds guns, drives, is hit and falls exactly like the
// people you can be, only with fewer triangles and without the fine play of the face.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { fitPose, restLimbs } from '../anatomy.mjs';
import { POSED_BONES } from '../avatar.js';
import { DEFAULTS } from '../settings.js';
import { Limbs } from '../limbs.js';
import { clamp } from '../math.js';
import { BodySolver } from '../solver/body.js';
import { TrackingState } from '../tracking/state.js';
import { Walk } from '../walk.js';
import { Arms } from '../guns/arms.js';
import { Fall } from '../guns/fall.js';
import { sturdy } from '../sturdy.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), ONE = Q(), UP = V(0, 1, 0), sets = new Map(), plain = (o) => o.userData?.name ?? o.name, near = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const HUGE = { minX: -1e7, maxX: 1e7, minZ: -1e7, maxZ: 1e7 };

/** Fetches the light version of a person, once. */
export function loadLite(person) {
  if (!sets.has(person)) {
    const job = window.jadeAsset(person + '-lite').then((b) => sturdy(new GLTFLoader()).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '')).then((g) => measure(person, g)); job.catch(() => sets.delete(person)); sets.set(person, job);
  } return sets.get(person);
}
/** What is the same for every copy: how all joints stand at rest, facing +z. */
export function measure(person, g) {
  const { bones, half } = g.asset.extras, scene = g.scene, find = new Map(); scene.traverse((o) => { if (!find.has(plain(o))) find.set(plain(o), o); }); const at = (n) => find.get(bones[n]);
  scene.updateMatrixWorld(true); if (at('leftUpperArm').getWorldPosition(V()).x < at('rightUpperArm').getWorldPosition(V()).x) { scene.rotation.y += Math.PI; scene.updateMatrixWorld(true); }
  const list = []; for (const n of POSED_BONES) { const o = at(n); if (!o) continue; let up = null; for (let p = o.parent; p && !up; p = p.parent) up = list.find((b) => at(b.name) === p)?.name ?? null; const mine = o.getWorldQuaternion(Q()), over = o.parent.getWorldQuaternion(Q()); list.push({ name: n, node: plain(o), parent: up, rest: o.getWorldPosition(V()), pre: over.clone().invert(), post: mine, home: o.position.clone() }); }
  const hips = at('hips').parent, lin = new THREE.Matrix3().setFromMatrix4(hips.matrixWorld).invert(); const box = new THREE.Box3().setFromObject(scene);
  // joints that only go part of the way along with another one; those of the arms are moved by Limbs
  const along = half.filter(([n]) => !n.startsWith('Arm ')).map(([n, from, k]) => { const o = find.get(n), s = find.get(from); return o && s ? { node: n, from, k, rest: o.quaternion.clone(), back: s.quaternion.clone().invert() } : null; }).filter(Boolean);
  // three.js looks through everything that could be drawn: joints cannot, so it need not go through them
  const bare = (o) => { let any = !!o.isMesh; for (const c of o.children) any = bare(c) || any; if (!any && o.children.length + (o.isBone ? 1 : 0) > 0) o.visible = false; return any; }; bare(scene); scene.visible = true;
  scene.traverse((o) => { if (!o.isMesh) return; const m = o.material, hair = /hair|lash/i.test(m.name); m.envMapIntensity = .7; if (hair) { m.side = THREE.DoubleSide; if (m.transparent) { m.transparent = false; m.alphaTest = .42; } } });
  return { person, scene, list, along, lin, height: box.max.y, names: bones };
}

/** Another colour for clothes or hair; skin keeps its own. */
function dyed(m, dye, much = .85) {
  const n = m.clone(), c = new THREE.Color(dye); n.onBeforeCompile = (s) => { s.uniforms.uDye = { value: c }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uDye;').replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 k = diffuseColor.rgb; float hi = max( k.r, max( k.g, k.b ) ), lo = min( k.r, min( k.g, k.b ) ), sat = ( hi - lo ) / max( hi, .001 ), skin = step( k.b, k.g ) * smoothstep( .0, .05, k.r - k.g ) * smoothstep( .22, .34, sat ) * smoothstep( .10, .22, hi ) * ( 1. - smoothstep( .72, .88, sat ) ); float g = dot( k, vec3( .3, .55, .15 ) ); diffuseColor.rgb = mix( k, uDye * ( .10 + 1.5 * sqrt( g ) * ( .35 + g ) ), ${much.toFixed(2)} * ( 1. - skin ) ); }`); }; n.customProgramCacheKey = () => 'dyed' + much; return n;
}

/** What the pose code wants to know about a person. */
class Frame {
  constructor(set) { this.person = set.person; this.title = set.person; this.order = set.list; this.map = new Map(set.list.map((b) => [b.name, b])); this.headHeight = this.restPos('head')?.y ?? 1.4; this.height = set.height; this.restRotInv = ONE; }
  has(n) { return this.map.has(n); }
  restPos(n) { return this.map.get(n)?.rest ?? null; }
}

/** The pose puts all the joints in place by itself. When three.js asks again for the picture there is only something to do if the whole body was moved since. */
function still(root) {
  const all = root.updateMatrixWorld, p = V(1e9), q = Q(), s = V(); let old = true, list = null;
  root.updateMatrixWorld = function (force) { if (!this.visible && !force) { old = true; return; } if (!force && !old && q.equals(this.quaternion) && s.equals(this.scale)) {
      // only a step to the side: everything goes along by the same piece
      const x = this.position.x - p.x, y = this.position.y - p.y, z = this.position.z - p.z; if (!x && !y && !z) return; p.copy(this.position); this.updateMatrix(); list ??= (() => { const l = []; this.traverse((o) => l.push(o)); return l; })(); for (const o of list) { const e = o.matrixWorld.elements; e[12] += x; e[13] += y; e[14] += z; if (o.isSkinnedMesh) o.bindMatrixInverse.copy(o.matrixWorld).invert(); } return;
    } all.call(this, true); p.copy(this.position); q.copy(this.quaternion); s.copy(this.scale); old = false; };
}

export class Body {
  /** look: { cloth, hair: colours, size, name }. scene: where guns go. say(name, at): sounds of the gun. */
  constructor(set, scene, { cloth, hair, size = 1, name = set.person, say, drop } = {}) {
    this.set = set; this.name = name; this.root = new THREE.Group(); this.root.name = 'Person ' + name; still(this.root); this.frame = set.frame ??= new Frame(set); const own = this.scene = clone(set.scene), find = new Map(); own.traverse((o) => { if (!find.has(plain(o))) find.set(plain(o), o); });
    this.nodes = new Map(set.list.map((b) => [b.name, find.get(b.node)])); this.world = new Map(set.list.map((b) => [b.name, Q()])); this.along = set.along.map((h) => ({ ...h, node: find.get(h.node), from: find.get(h.from) })); this.limbs = Limbs.of({ scene: own, humanoid: { getRawBoneNode: (n) => this.nodes.get(n) } });
    this.mats = []; this.meshes = []; const shared = new Map(), bones = new Map(); own.traverse((o) => { if (!o.isMesh) return; this.meshes.push(o); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.raycast = () => {}; if (o.skeleton) { const key = o.skeleton.bones.map((b) => b.uuid).join(); if (bones.has(key)) o.skeleton = bones.get(key); else bones.set(key, o.skeleton); } const dye = /hair/i.test(o.material.name) ? hair : /body|Material_0|sleeve/i.test(o.material.name) ? cloth : null; if (!dye) return; const k = o.material.name; if (!shared.has(k)) { const m = dyed(o.material, dye, /hair/i.test(k) ? .9 : .8); shared.set(k, m); this.mats.push(m); } o.material = shared.get(k); });
    this.small = new Set(this.meshes.filter((m) => /nail|lash|lid|eye|underarm|teeth|mouth|tongue/i.test(m.material.name + ' ' + m.name) && !/skin|hair/i.test(m.material.name))); this.under = new Set(this.meshes.filter((m) => !this.small.has(m) && /below.the.hair|lens|glasses|eyes|brows|face hair/i.test(m.material.name + ' ' + m.name))); this.skeletons = [...bones.values()]; this.size = size; own.scale.multiplyScalar(size); this.root.add(own); scene.add(this.root); this.walk = new Walk(this.root); this.walk.prepare(this.frame); this.walk.space = HUGE; this.walk.auto = V(); this.track = new TrackingState(); this.solver = new BodySolver(); this.solver.prepare(this.frame); this.fall = new Fall(); this.time = Math.random() * 20; this.wait = 0; this.gaze = { yaw: 0, pitch: 0 }; this.wave = 0; this.arms = null; this.stageScene = scene; this.say = say; this.drop = drop; this.up = { run: 0 };
    for (let i = 0, n = 3 + Math.random() * 6; i < n; i++) this.solver.solve(this.track, DEFAULTS, i * 400, .4);
  }
  /** Leaves out what nobody can see from there: nails, lashes, eyes. */
  trim(far) { const on = far < 13, all = far < 26; if (on !== this.fine) { this.fine = on; for (const m of this.small) m.visible = on; } if (all !== this.whole) { this.whole = all; for (const m of this.under) m.visible = all; } }
  /** Gives the body hands that can hold a gun. */
  arm() { return this.arms ??= new Arms(this.frame, this.stageScene, { say: this.say, drop: this.drop }); }
  get position() { return this.root.position; }
  get yaw() { return this.root.rotation.y; }
  put(x, y, z, yaw = 0) { this.walk.reset(); this.walk.auto = V(); this.root.rotation.set(0, yaw, 0); this.root.position.set(x, y, z); this.fall.reset(); }
  /** go: direction and pace on the ground, or null. run 0..1. look: a point to look at. hands: { up, press, yaw, pitch }: the gun. seat: { seat, input } in a car. work: { p, busy }: both hands at a head, cutting hair. detail 0..1: less often when far away. */
  step(dt, { go = null, run = 0, face = null, look = null, hands = null, detail = 1, talk = 0, work = null } = {}) {
    this.time += dt; this.wait += dt; const every = detail > .75 ? 1 / 80 : detail > .35 ? 1 / 32 : detail > .1 ? 1 / 14 : 1 / 7; const at = this.root.position, off = this.drift ??= V(), vel = this.vel ??= V(); if (this.wait < every) { at.addScaledVector(vel, dt); off.addScaledVector(vel, dt); const g = this.arms?.gun; if (g?.root.visible) { g.root.matrix.elements[12] += vel.x * dt; g.root.matrix.elements[14] += vel.z * dt; g.root.matrixWorldNeedsUpdate = true; } return false; } at.x -= off.x; at.z -= off.z; off.set(0, 0, 0); dt = Math.min(this.wait, .2); this.wait = 0; const { walk, frame } = this, ox = at.x, oz = at.z;
    walk.auto.set(0, 0, 0); if (go) walk.auto.copy(go).setY(0).clampLength(0, 1); walk.hurry = run; walk.face = face; walk.still = this.fall.down; walk.calm = !!hands?.up;
    const pose = this.solver.solve(this.track, DEFAULTS, this.time * 1000, dt), D = pose.deltas; this.moving = walk.tick(dt, 0, false, pose, this.solver.status);
    if (look && !this.fall.down) { const p = this.root.position, dx = look.x - p.x, dz = look.z - p.z, far = Math.hypot(dx, dz), yaw = clamp(near(Math.atan2(dx, dz) - this.yaw), -1.15, 1.15), seen = Math.abs(near(Math.atan2(dx, dz) - this.yaw)) < 2; this.turn((seen ? yaw : 0), seen ? clamp(Math.atan2(look.y - (p.y + frame.headHeight * this.size), far), -.5, .5) : 0, dt); } else this.turn(0, 0, dt);
    if (Math.abs(this.gaze.yaw) + Math.abs(this.gaze.pitch) > .002) for (const [b, k] of [['neck', .38], ['head', 1]]) if (D[b]) D[b] = Q().setFromEuler(new THREE.Euler(-this.gaze.pitch * k, this.gaze.yaw * k, 0, 'YXZ')).multiply(D[b]);
    if (talk > 0) { const t = this.time, n = Math.sin(t * 2.3) * .06; if (D.head) D.head = Q().setFromEuler(new THREE.Euler(n * talk, Math.sin(t * 1.3) * .05 * talk, Math.sin(t * 1.7) * .03 * talk)).multiply(D.head); }
    const a = this.arms; if (a) { a.step(dt, { up: !!hands?.up, press: !!hands?.press, run: walk.weight * clamp((walk.run - .3) / .4, 0, 1), yaw: near((hands?.yaw ?? this.yaw) - this.yaw), pitch: hands?.pitch ?? 0 }); if (a.id && !walk.sky.on) a.pose(D, pose.offset, Math.sin(walk.stance?.breathPhase ?? 0)); }
    if (this.wave > 0) { this.wave = Math.max(0, this.wave - dt); const k = clamp(Math.min(this.wave, 1.9 - this.wave) * 3.2, 0, 1); (this.hello ??= this.arm().hold).touch(D, pose.offset, 'right', V(-.34 + .07 * Math.sin(this.time * 11), 1.56, .16), k); }
    this.busy = (this.busy ?? 0) + ((work ? 1 : 0) - (this.busy ?? 0)) * (1 - Math.exp(-dt * 4.5)); if (work) (this.job ??= V()).copy(work.p); if (this.busy > .004) { const h = this.hello ??= this.arm().hold, q = this.root.worldToLocal(this.job.clone()).divideScalar(this.size), t = this.time, w = work?.busy ? 1 : .25; h.touch(D, pose.offset, 'right', V(q.x - .10 + .03 * Math.sin(t * 1.9), q.y + .07 + .035 * Math.sin(t * 1.3) + .010 * w * Math.sin(t * 17), q.z - .10), this.busy); h.touch(D, pose.offset, 'left', V(q.x + .11 + .02 * Math.sin(t * 1.1), q.y + .03 + .03 * Math.sin(t * .9 + 1), q.z - .11), this.busy); }
    vel.set((at.x - ox) / dt, 0, (at.z - oz) / dt); this.extra?.(D, pose.offset, dt); const up = this.fall.step(dt); this.fall.pose(frame, D, pose.offset); this.show(D, pose.offset); return up ? 'up' : true;
  }
  turn(yaw, pitch, dt) { const k = 1 - Math.exp(-dt * 6); this.gaze.yaw += (yaw - this.gaze.yaw) * k; this.gaze.pitch += (pitch - this.gaze.pitch) * k; }
  /** Puts a pose on the bones. */
  show(D, offset) {
    fitPose(this.frame.limbRest ??= restLimbs(this.frame), D); for (const b of this.set.list) { const over = b.parent ? this.world.get(b.parent) : ONE, mine = this.world.get(b.name).copy(D[b.name] ?? over); this.nodes.get(b.name).quaternion.copy(b.pre).multiply(over.clone().invert()).multiply(mine).multiply(b.post); }
    this.nodes.get('hips').position.copy(offset).applyMatrix3(this.set.lin).add(this.set.list[0].home); this.limbs?.update(); for (const h of this.along) h.node.quaternion.copy(h.rest).multiply(Q().slerp(h.back.clone().multiply(h.from.quaternion), h.k));
    this.root.updateMatrixWorld(true); this.hold();
  }
  /** The gun goes into the hand. */
  hold() { const a = this.arms; if (!a?.id && !a?.guns) return; if (a.id) a.place(this.spot('rightHand'), this.root.getWorldQuaternion(Q()).multiply(this.world.get('rightHand')), this.root.visible && !this.walk.sky.on); }
  /** Where a joint is in the world. */
  spot(n) { return this.nodes.get(n)?.getWorldPosition(V()) ?? null; }
  /** The same as of the last pose, without asking all joints again. */
  joint(n) { const o = this.nodes.get(n); return o ? V().setFromMatrixPosition(o.matrixWorld) : null; }
  /** Nothing is drawn of somebody who is far away or behind the camera; shadows only close by. */
  view(camera, frustum, far = 260) { const c = this.ball ??= new THREE.Sphere(V(), 1.5); c.center.copy(this.root.position).y += .9; const d = camera.position.distanceTo(c.center); this.apart = d; this.root.visible = !this.hidden && d < far && (d < 7 || frustum.intersectsSphere(c)); this.trim(d); const shade = d < 16; if (shade !== this.shade) { this.shade = shade; for (const m of this.meshes) m.castShadow = shade && !this.small.has(m); } if (this.arms) for (const g of Object.values(this.arms.guns)) { if (!this.root.visible) g.root.visible = false; else g.simple?.(d > 7); } return d; }
  dispose() { this.root.removeFromParent(); this.arms?.dispose(); for (const m of this.mats) m.dispose(); for (const s of this.skeletons) s.dispose(); }
}
/** A colour for somebody's name over the head. */
export function nameTag(text, colour = '#8fd0ff') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 84; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: true, depthWrite: false, fog: false, toneMapped: false })); s.renderOrder = 19; s.name = 'Name';
  s.draw = (health = null) => { const g = c.getContext('2d'); g.clearRect(0, 0, 256, 84); g.font = '600 30px system-ui'; const w = Math.min(200, g.measureText(text).width) + 58, x = 128 - w / 2; g.fillStyle = 'rgba(18,22,34,.74)'; g.beginPath(); g.roundRect(x, 6, w, 50, 25); g.fill(); g.fillStyle = colour; g.beginPath(); g.arc(x + 26, 31, 8, 0, 7); g.fill(); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(text, x + 44, 32, 200); if (health !== null) { g.fillStyle = 'rgba(18,22,34,.74)'; g.fillRect(48, 64, 160, 12); g.fillStyle = health > 55 ? '#4be08a' : health > 25 ? '#f5b041' : '#ff5a52'; g.fillRect(50, 66, 156 * health / 100, 8); } t.needsUpdate = true; }; s.draw(); return s;
}
export { UP };
