// The other player: a second Jade with her own car, moved by the small packets that arrive about 30 times a second.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { VRMSpringBoneJoint, VRMSpringBoneManager } from '@pixiv/three-vrm';
import { POSED_BONES } from '../avatar.js';
import { Car } from './car.js';
import { CarView } from './carview.js';
import { Hair } from './hair.js';
import { Grime } from '../grime.js';
import { CARS } from './cars.js';
import { dress, hairOf, sameHair } from '../hair/salon.js';
import { Fabric } from '../outfit/fabric.js';
import { attire, wornBy } from '../outfit/wardrobe.js';
import { clean } from './controls.js';
import { clamp } from './map.js';

export const FACE = ['aa', 'ih', 'ou', 'ee', 'oh', 'blinkLeft', 'blinkRight', 'happy'];
const CAR = ['x', 'z', 'yaw', 'vx', 'vz', 'steer', 'turn', 'roll', 'pitch', 'bump', 'gas', 'brake', 'slip', 'side', 'door', 'door2', 'lift', 'fold', 'bank', 'nose'], LIMIT = { lift: 340, fold: 1, bank: 1, nose: 1, x: 3000, z: 3000, yaw: 1e5, vx: 150, vz: 150, steer: 1, turn: 1, roll: 1, pitch: 1, bump: 1, gas: 1, brake: 1, slip: 100, side: 30, door: 1.6, door2: 1.6 };
const ROOT = 7, B = POSED_BONES.length, HEAD = 16;
export const FLAGS = ['riding', 'on', 'head', 'left', 'right', 'horn', 'reversing', 'hand', 'aboard', 'busy', 'locked', 'flying', 'gone', 'shop', 'passenger', 'back', 'hindL', 'hindR'], SIZE = HEAD + 4 * (CAR.length + ROOT + 3) + 6 * B + FACE.length;

/** door2 is the passenger's door of the OTHER player's car, when the sender uses it. aboard: she sits in the other player's car.
 * s: { time, model, flags, car, root:{p,q}, hips, bones(name)->Quaternion, face(name)->0..1 } */
export function pack(s) {
  const v = new DataView(new ArrayBuffer(SIZE)); let o = HEAD; v.setUint8(0, 2); v.setUint8(1, s.model ?? 0); v.setUint8(2, s.weapon ?? 0); v.setFloat64(4, s.time); v.setUint32(12, FLAGS.reduce((a, f, i) => a | (s.flags[f] ? 1 << i : 0), 0));
  const put = (x) => { v.setFloat32(o, x); o += 4; }; for (const k of CAR) put(s.car[k] ?? 0); put(s.root.p.x); put(s.root.p.y); put(s.root.p.z); for (const k of 'xyzw') put(s.root.q[k]); put(s.hips.x); put(s.hips.y); put(s.hips.z);
  for (const n of POSED_BONES) { const q = s.bones(n), w = !q ? 0 : q.w < 0 ? -32767 : 32767; for (const k of 'xyz') { v.setInt16(o, q ? Math.round(clamp(q[k], -1, 1) * w) : 0); o += 2; } }
  for (const n of FACE) v.setUint8(o++, Math.round(clamp(s.face(n) || 0, 0, 1) * 255)); return v.buffer;
}
/** Returns null for anything that is not a sound packet: it comes from another computer, so nothing in it is trusted. */
export function unpack(buffer) {
  if (!(buffer instanceof ArrayBuffer) || buffer.byteLength !== SIZE) return null; const v = new DataView(buffer); if (v.getUint8(0) !== 2 || !CARS[v.getUint8(1)]) return null; let o = HEAD, good = true;
  const get = (m) => { const x = v.getFloat32(o); o += 4; if (!Number.isFinite(x)) good = false; return clamp(x, -m, m); }, time = v.getFloat64(4), bits = v.getUint32(12); if (!Number.isFinite(time)) return null;
  const car = {}; for (const k of CAR) car[k] = get(LIMIT[k]); const p = new THREE.Vector3(get(3000), get(900), get(3000)), q = new THREE.Quaternion(get(1), get(1), get(1), get(1)); if (q.length() < .5) good = false; q.normalize(); const hips = new THREE.Vector3(get(4), get(4), get(4)); if (!good) return null;
  const bones = POSED_BONES.map(() => { const x = v.getInt16(o) / 32767, y = v.getInt16(o + 2) / 32767, z = v.getInt16(o + 4) / 32767; o += 6; return new THREE.Quaternion(x, y, z, Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z))).normalize(); });
  return { time, model: v.getUint8(1), weapon: v.getUint8(2) & 7, flags: Object.fromEntries(FLAGS.map((f, i) => [f, !!(bits >> i & 1)])), car, root: { p, q }, hips, bones, face: FACE.map(() => v.getUint8(o++) / 255) };
}
const near = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const turned = new THREE.Quaternion(), still = new THREE.Quaternion();
/** A second body that shares the loaded model's shapes and textures, so it costs little memory. */
export function twin(avatar) {
  const { vrm } = avatar, from = vrm.scene, pair = new Map(), walk = (a, b) => { pair.set(a, b); a.children.forEach((c, i) => b.children[i] && walk(c, b.children[i])); return b; }, copy = () => walk(from, clone(from)), bare = () => (avatar.hairdo ? avatar.hairdo.aside(copy) : copy()), scene = avatar.outfit ? avatar.outfit.aside(bare) : bare();
  const rig = vrm.humanoid._normalizedHumanBones, limbs = POSED_BONES.map((n) => { const a = vrm.humanoid.getNormalizedBoneNode(n), r = vrm.humanoid.getRawBoneNode(n); if (!a || !r) return null; const pw = rig._parentWorldRotations[n]; return { name: n, node: pair.get(a), raw: pair.get(r), pw, back: pw.clone().invert(), turn: rig._boneRotations[n] }; });
  const manager = new VRMSpringBoneManager(), groups = new Map();
  for (const j of avatar.hairdo?.own() ?? vrm.springBoneManager?.joints ?? []) {
    const sets = j.colliderGroups.map((g) => { if (!groups.has(g)) groups.set(g, { name: g.name, colliders: g.colliders.map((c) => { const t = pair.get(c); t.shape = c.shape; return t; }) }); return groups.get(g); });
    const gravity = j.userGravity, k = new VRMSpringBoneJoint(pair.get(j.bone), j.child ? pair.get(j.child) : null, { ...j.settings, gravityDir: gravity ? gravity.clone().normalize() : j.settings.gravityDir, gravityPower: gravity ? gravity.length() : j.settings.gravityPower }, sets);
    k._initialLocalMatrix.copy(j._initialLocalMatrix); k._initialLocalRotation.copy(j._initialLocalRotation); k._initialLocalChildPosition.copy(j._initialLocalChildPosition); k._boneAxis.copy(j._boneAxis); k._worldSpaceBoneLength = j._worldSpaceBoneLength; manager.addJoint(k);
  }
  const face = FACE.map((n) => (vrm.expressionManager?.getExpression(n)?.binds ?? []).filter((b) => b.primitives && Number.isInteger(b.index)).flatMap((b) => b.primitives.map((m) => [pair.get(m), b.index, b.weight])).filter(([m]) => m?.morphTargetInfluences));
  // the half-way joints that keep shoulders and hips round
  const half = [...(vrm.nodeConstraintManager?.constraints ?? [])].filter((c) => c.source && c.destination).map((c) => ({ node: pair.get(c.destination), from: pair.get(c.source), rest: c._dstRestQuat.clone(), back: c._invSrcRestQuat.clone(), weight: c.weight }));
  scene.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.visible = true; } }); return { scene, limbs, half, manager, face, person: avatar.person, rest: avatar.rest, raw: Object.fromEntries(Object.entries(avatar.raw ?? {}).map(([n, b]) => [n, pair.get(b)])), ...(avatar.fabric?.ready ? { fabric: new Fabric({ scene, manager, joints: Object.fromEntries(Object.entries(avatar.joints).map(([n, b]) => [n, pair.get(b)])) }, avatar.fabric) } : {}) };
}
/** The name over the other player's head. draw(share, down): how much health is left, shown only once something is missing. */
function label(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 72; const g = c.getContext('2d'); const draw = (share, down) => {
    const hurt = down || share < .995, y = hurt ? 30 : 37; g.clearRect(0, 0, 256, 72); g.fillStyle = 'rgba(20,24,38,.78)'; g.beginPath(); g.roundRect(4, 8, 248, 56, 28); g.fill(); g.fillStyle = down ? '#ff5a5a' : '#ff9ccb'; g.beginPath(); g.arc(38, 36, 9, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '600 ' + (hurt ? 26 : 30) + 'px system-ui'; g.textBaseline = 'middle'; g.fillText(down ? text + ' is down' : text, 60, y, 176);
    if (hurt) { g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.roundRect(60, 47, 166, 8, 4); g.fill(); if (share > .01) { g.fillStyle = share > .55 ? '#6fe39a' : share > .28 ? '#ffc857' : '#ff5a5a'; g.beginPath(); g.roundRect(60, 47, Math.max(8, 166 * share), 8, 4); g.fill(); } }
  }; draw(1, false);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); s.renderOrder = 20; s.userData.draw = (...a) => { draw(...a); t.needsUpdate = true; }; return s;
}

export class Remote {
  constructor({ scene, avatar, source, fetch, map, colour, start, name, settle, shown, worn }) {
    this.worn = worn; this.settle = settle ?? (async () => {}); this.shown = shown; this.avatar = avatar; this.map = map; this.coats = CARS.map((c) => (c.bare ? null : colour ?? null)); this.fetch = fetch; this.name = name; this.model = CARS.indexOf(source.spec); this.car = new Car(map, start, source.spec); this.view = this.clean(new CarView(source.scene.clone(true), map, { spec: source.spec, soiled: true })); this.paint(); this.body = twin(avatar); this.root = new THREE.Group(); this.root.add(this.body.scene); this.tag = label(name); this.group = new THREE.Group(); this.group.name = 'Other player'; this.group.add(this.view.root, this.view.puffs.points, this.root, this.tag); this.group.visible = false; scene.add(this.group); this.ready = false; { const { body } = this; Grime.slowly(body.scene, false).then((g) => { if (this.body === body && !this.gone) { this.dirt = body.dirt = g; this.dirtOf = body; } else g.dispose(); }).catch((e) => console.error(e)).then(() => this.settle(this.group)).finally(() => { this.ready = true; if (this.styled) this.comb(this.styled); if (this.clad) this.clothe(this.clad); }); }
    this.hair = new Hair(() => this.body.manager, this.root); this.queue = []; this.flags = {}; this.seen = null; this.meshes = []; this.gather();
  }
  /** Everything of theirs that can throw a shadow. */
  gather() { const was = new Map(this.meshes); this.meshes = []; this.body.scene.traverse((o) => { if (o.isMesh) this.meshes.push([o, was.get(o) ?? o.castShadow]); }); this.shade = undefined; }
  /** The other player has another hairstyle. */
  async comb(hair) { this.styled = hair; const { body } = this; if (!body.person || sameHair(hairOf(body), hair)) return; body.dirt ??= this.dirt; await dress(body, hair, this.settle).catch((e) => console.error(e)); if (this.gone || this.body !== body) return; this.gather(); }
  /** The other player has other clothes on. */
  async clothe(id) { this.clad = id; const { body } = this; if (!body.person || wornBy(body) === id) return; body.dirt ??= this.dirt; await attire(body, id, this.settle).catch((e) => console.error(e)); if (this.gone || this.body !== body) return; this.gather(); this.print(); this.worn?.(); }
  /** The other player's own pictures on their clothes. They are for what these wear now: while the next outfit is still on its way they wait. */
  print(list = this.prints, pics = this.printed) { this.prints = list; this.printed = pics; const f = this.body.fabric; if (list && pics && f?.ready && wornBy(this.body) === (this.clad ?? '')) f.prints.set(list, pics); }
  /** The other player says how much health is left. */
  life(health, down) { const share = clamp(health / 100, 0, 1), key = `${Math.round(share * 60)}${down ? 'd' : ''}`; if (key === this.lives) return; this.lives = key; this.tag.userData.draw(share, down); }
  receive(buffer, now) {
    const s = unpack(buffer); if (!s) return; if (this.queue.length && s.time <= this.queue.at(-1).time) return; const lag = now - s.time; this.offset = this.offset === undefined ? lag : Math.min(this.offset + .02, lag); if (lag - this.offset > 5000) this.offset = lag; this.queue.push(s); if (this.queue.length > 90) this.queue.shift(); this.heard = now;
  }
  /** The other player is, or became, another person. */
  async be(avatar, hair = { style: '', color: '' }, outfit = '') {
    // got ready in the background; until then they stay who they were
    const next = this.next = twin(avatar); next.scene.visible = false; this.root.add(next.scene); this.styled = hair; this.clad = outfit; const soil = await Grime.slowly(next.scene, false).catch((e) => console.error(e)); next.dirt = soil ?? null; await this.settle(next.scene).catch(() => {}); if (!this.gone && this.next === next) { await attire(next, outfit, this.settle).catch((e) => console.error(e)); await dress(next, hair, this.settle).catch((e) => console.error(e)); } if (this.gone || this.next !== next) { next.scene.removeFromParent(); next.outfit?.drop(); soil?.dispose(); return; } this.dirt?.dispose(); this.dirt = soil ?? null; this.dirtOf = next;
    this.avatar = avatar; const old = this.body; old.scene.removeFromParent(); old.hairdo?.drop(); old.outfit?.drop(); for (const m of this.meshes) m[0].skeleton?.dispose?.(); this.body = next; next.scene.visible = true; this.meshes = []; old.fabric?.prints?.drop(); this.gather(); this.print(); this.settled = false; this.hair.riding = false; this.worn?.(); if (this.styled !== hair) this.comb(this.styled); if (this.clad !== outfit) this.clothe(this.clad);
  }
  /** Where a joint of the other player is, and how it is turned against its rest. */
  spot(name) { return this.limb(name)?.node.getWorldPosition(new THREE.Vector3()) ?? null; }
  turn(name) { return this.limb(name)?.node.getWorldQuaternion(new THREE.Quaternion()).multiply(this.avatar.restRotInv) ?? null; }
  limb(name) { return this.body.limbs[POSED_BONES.indexOf(name)] ?? null; }
  /** The other player took a different car. */
  async change(model) {
    this.model = model; const source = await this.fetch(CARS[model].id).catch(() => null); if (this.model !== model || this.gone) return; if (!source) { this.missing = model; return; }
    const view = this.clean(new CarView(source.scene.clone(true), this.map, { spec: source.spec, soiled: true })); view.root.visible = false; this.paint(this.coats, view); await this.settle(view.root).catch(() => {}); if (this.model !== model || this.gone) { view.dispose(); return; } const old = this.view; this.view = view; view.root.visible = true; this.paint(); this.car.spec = source.spec; this.group.add(this.view.root, this.view.puffs.points); old.dispose(); this.changed = true; if (this.seen) this.cabin(this.seen);
  }
  /** Paints the car in the colour the other player chose for it. */
  paint(coats = this.coats, view = this.view) { this.coats = coats; const { spec } = view; view.paint(coats[CARS.indexOf(spec)], this.looks?.[spec.id], this.pics); }
  /** Things that are put on the car later are got ready before they are seen. */
  clean(view) { view.prepare = (list) => Promise.resolve(this.settle({ traverse: (f) => list.forEach((o) => o.traverse(f)) })).catch(() => {}); return view; }
  /** What the other player chose in the shop, for each of their cars. */
  dress(looks, pics) { this.looks = looks; this.pics = pics; this.paint(); }
  /** What is switched on in the other player's car. */
  cabin(m) { this.seen = m; if (m.model === this.model && this.view.spec === CARS[this.model]) this.view.state = clean(m.s, this.view.spec); }
  /** Plays the other player's movement about a tenth of a second behind, so it stays smooth. */
  update(dt, now, ctx) {
    const Q = this.queue; if (!Q.length) return; const t = now - this.offset - 95; while (Q.length > 2 && Q[1].time <= t) Q.shift();
    const a = Q[0], b = Q[1] ?? a, span = b.time - a.time, far = Math.hypot(b.car.x - a.car.x, b.car.z - a.car.z) > 9 || a.flags.riding !== b.flags.riding || a.flags.aboard !== b.flags.aboard || a.flags.gone !== b.flags.gone, k = span > 0 ? clamp((t - a.time) / span, 0, 1) : 0, n = far ? (k < 1 ? 0 : 1) : k, late = clamp((t - b.time) / 1000, 0, .25), c = this.car, s = n >= .5 ? b : a;
    for (const f of CAR) if (!f.startsWith('door')) c[f] = f === 'yaw' ? a.car.yaw + near(b.car.yaw - a.car.yaw) * n : a.car[f] + (b.car[f] - a.car[f]) * n; if (!Q[1] || k >= 1) { c.x += c.vx * late; c.z += c.vz * late; }
    if (s.model !== this.model) this.change(s.model); const speed = c.forward; if (dt > 0) c.accel += (clamp((speed - (this.speed ?? speed)) / dt, -13, 13) - c.accel) * (1 - Math.exp(-dt * 7)); this.speed = speed;
    this.door2 = a.car.door2 + (b.car.door2 - a.car.door2) * n; c.reversing = s.flags.reversing; c.hand = s.flags.hand; c.flying = s.flags.flying; const gone = s.flags.gone || !!ctx.apart; if (c.gone !== gone) { c.gone = gone; c.goneFor = 0; this.settled = false; } c.sway = ctx.time; c.settle(); c.spin = c.spin.map((w) => (w + c.forward / c.spec.radius * dt * (1 - c.fold)) % (2 * Math.PI)); this.view.ridden = s.flags.riding && !s.flags.aboard && !s.flags.passenger; this.view.place(c, dt); this.view.door(a.car.door + (b.car.door - a.car.door) * n); if (s.flags.passenger || (this.view.spec.auto && !ctx.beside)) this.view.door2(this.door2); else if (this.beside && !s.flags.passenger) this.view.door2(0); this.beside = s.flags.passenger; this.weapon = s.weapon;
    if (s.flags.on && this.flags.on === false) { this.view.flare = this.view.spec.engine.idle * 1.25; ctx.sound?.(this.view.spec.auto ? 'podon' : 'start', c); } if (this.flags.riding !== undefined) { const was = this.view.spec.auto ? 0 : this.door ?? 0; if (was > .04 && this.view.open <= .04) ctx.sound?.('door', c); if (!this.view.spec.auto && was < .02 && this.view.open >= .02) ctx.sound?.('latch', c); } this.door = this.view.open; this.flags = s.flags;
    // Jade
    if (s.flags.riding) { const at = s.flags.aboard ? ctx.mine : this.view; this.root.position.copy(new THREE.Vector3(s.flags.aboard || s.flags.passenger ? -at.spec.hip.x : at.spec.hip.x, 0, 0).applyMatrix4(at.body.matrixWorld)); at.body.getWorldQuaternion(this.root.quaternion); } else { this.root.position.lerpVectors(a.root.p, b.root.p, n); this.root.quaternion.copy(a.root.q).slerp(b.root.q, n); this.stick?.(this.root); }
    const apart = this.root.position.distanceTo(ctx.camera.position), close = apart < 170 && !ctx.apart; this.body.scene.visible = close; this.tag.visible = !ctx.apart; if (!this.group.visible && this.ready && (this.view.spec === CARS[s.model] || this.missing === s.model)) { this.group.visible = true; this.shown?.(); }
    if (close) {
      this.body.limbs.forEach((l, i) => { if (!l) return; l.node.quaternion.copy(a.bones[i]).slerp(b.bones[i], n); l.raw.quaternion.copy(l.node.quaternion).multiply(l.pw).premultiply(l.back).multiply(l.turn); }); for (const h of this.body.half) { turned.copy(h.back).multiply(h.from.quaternion); h.node.quaternion.copy(h.rest).multiply(still.identity().slerp(turned, h.weight)); } const hips = this.body.limbs[0]; hips.node.position.lerpVectors(a.hips, b.hips, n); this.root.updateMatrixWorld(true); hips.raw.position.copy(hips.node.getWorldPosition(new THREE.Vector3()).applyMatrix4(hips.raw.parent.matrixWorld.clone().invert())); hips.raw.updateMatrixWorld(true);
      if (this.hair.riding !== !!s.flags.riding) this.hair.ride(!!s.flags.riding); this.hair.wind(s.flags.aboard ? ctx.me : c, ctx.time, (s.flags.aboard ? ctx.mine : this.view).closed ? .12 : 1); this.hair.go(); if (far || !this.settled) { this.settled = true; this.hair.reset(); } this.body.manager.update(Math.min(dt, .05));
      this.body.face.forEach((list, i) => list.forEach(([m, x]) => { m.morphTargetInfluences[x] = 0; })); this.body.face.forEach((list, i) => { const v = a.face[i] + (b.face[i] - a.face[i]) * n; for (const [m, x, w] of list) m.morphTargetInfluences[x] += v * w; });
    }
    const shade = apart < 14; if (shade !== this.shade) { this.shade = shade; for (const [m, was] of this.meshes) m.castShadow = was && shade; }
    this.view.update(dt, c, { on: s.flags.on, head: s.flags.head, left: s.flags.left, right: s.flags.right, horn: s.flags.horn, ...(s.flags.aboard ? null : ctx.own) }, { ...ctx, others: ctx.me.gone ? [] : [ctx.me] });
    const head = this.spot('head'), rise = head ? head.y - this.root.position.y + .42 : 2.05; this.above = this.above === undefined || Math.abs(this.above - rise) > 1.6 ? rise : this.above + (rise - this.above) * .12;   // over the head, also when somebody lies or sits
    const top = this.root.position.clone().setY(this.root.position.y + this.above), size = clamp(apart * .060, .42, 6); if (head) { top.x = head.x; top.z = head.z; } this.tag.position.copy(top).y += size * .2; this.tag.scale.set(size, size * .281, 1); this.tag.material.opacity = clamp((apart - 2.5) / 2.5, 0, 1) * (now - this.heard > 2500 ? .35 : 1);
  }
  dispose() { this.gone = true; this.body.fabric?.prints?.drop(); this.body.hairdo?.drop(); this.body.outfit?.drop(); this.view.dispose(); this.group.removeFromParent(); this.tag.material.map.dispose(); this.tag.material.dispose(); for (const m of this.meshes) m[0].skeleton?.dispose?.(); }
}
