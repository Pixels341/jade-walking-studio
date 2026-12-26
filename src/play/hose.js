// The wash place: a reel with a long hose and a spray gun that both players can take, the water, and what gets clean and wet from it.
import * as THREE from 'three';
import { clamp } from '../math.js';
import { Gun, flat, piece, shape } from '../guns/kit.js';
import { GUNS } from '../guns/hold.js';
import { PARTS, capsule } from '../guns/hits.js';
import { canvas } from '../drive/canvas.js';
import { SHADE, Mist, Stream, Wet } from './water.js';
import { Rope, along, throwAt, within } from './rope.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a = 1) => (Math.random() * 2 - 1) * a, UP = V(0, 1, 0), Y180 = Math.PI;
/** Where the reel stands in each time, looking at the car park. */
const SPOTS = { now: [-33, 27.45], fifties: [-41.7, 27.45], recent: [-29, 27.45], soon: [-32, 27.45], city: [-28.3, 27.45], far: [-29.5, 27.45] };
const OUT = V(-.10, .93, .185), HOME = V(.426, 1.011, -.112), TAIL = V(0, -.132, -.028), BUCKET = [.72, 0, .10], BAY = 3.9, LONG = 27, SPEED = [25, 15], REACH = [11, 5.2], SAY = .08;
const COLD = ['Hey! That is cold!', 'I just did my hair!', 'Not me, the car!', 'All right, I am awake now!', 'Very funny.'];

/** The sign over the reel. */
function sign() { return canvas(1024, 352, (g, w, h) => { g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, w, h); g.fillStyle = '#0d4f9e'; g.beginPath(); g.moveTo(130, 62); g.bezierCurveTo(130, 62, 208, 168, 208, 214); g.arc(130, 214, 78, 0, Math.PI); g.bezierCurveTo(52, 168, 130, 62, 130, 62); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.arc(130, 212, 48, .5, 1.6); g.stroke(); g.fillStyle = '#0d4f9e'; g.textBaseline = 'middle'; g.font = '800 142px system-ui'; g.fillText('CAR WASH', 246, 142, 740); g.font = '600 62px system-ui'; g.fillStyle = '#d8541e'; g.fillText('Free water. Take the hose!', 250, 262, 730); }); }
/** Paint on the ground: an outline, a word and a drain. */
function bay() {
  return canvas(768, 1024, (g, w, h) => {
    const m = w / 4.8, damp = g.createRadialGradient(w / 2, h * .52, 60, w / 2, h * .52, w * .56); damp.addColorStop(0, 'rgba(6,7,9,.50)'); damp.addColorStop(.7, 'rgba(6,7,9,.28)'); damp.addColorStop(1, 'rgba(6,7,9,0)'); g.fillStyle = damp; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(222,226,230,.86)'; g.lineWidth = .10 * m; g.lineJoin = 'round'; g.beginPath(); g.moveTo(.12 * m, .10 * m); g.lineTo(.12 * m, h - .12 * m); g.moveTo(w - .12 * m, .10 * m); g.lineTo(w - .12 * m, h - .12 * m); g.stroke();
    g.save(); g.globalAlpha = .82; g.fillStyle = '#4f9be0'; g.textAlign = 'center'; g.font = `800 ${.92 * m}px system-ui`; g.fillText('WASH', w / 2, h - .34 * m); g.restore();
    const cx = w / 2, cy = h * .46, r = .30 * m; g.fillStyle = '#17191c'; g.fillRect(cx - r * 1.12, cy - r * 1.12, r * 2.24, r * 2.24); g.fillStyle = '#4c5055'; g.fillRect(cx - r, cy - r, r * 2, r * 2); g.fillStyle = '#050506'; for (let i = 0; i < 7; i++) g.fillRect(cx - r * .86, cy - r * .84 + i * r * .255, r * 1.72, r * .135);
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${.10 + .35 * Math.random()})`; const s = 1 + Math.random() * 5; g.fillRect(Math.random() * w, Math.random() * h, s, s * (.4 + Math.random())); }
  });
}

export class Hose {
  constructor(play) {
    this.play = play; const { drive: d } = play, { map, world } = d, root = world.root; this.drive = d; this.at = V(); this.group = new THREE.Group(); this.group.name = 'Wash place'; root.add(this.group);
    const reel = this.reel = piece('reel'), drum = this.drum = piece('reel_drum'), pail = piece('bucket'); drum.position.set(0, .96, 0); pail.position.set(...BUCKET); pail.rotation.y = .5; const board = new THREE.Mesh(new THREE.PlaneGeometry(.90, .30), new THREE.MeshStandardMaterial({ map: sign(), roughness: .42 })); board.position.set(0, 1.95, -.1415); board.name = 'Sign'; this.near = new THREE.Group(); this.near.add(reel, drum, pail); this.group.add(this.near, board);
    this.distant = flat('washplace', () => { const a = reel.clone(true), b = drum.clone(true), c = pail.clone(true); return [a, b, c]; }); this.group.add(this.distant);
    const paint = new THREE.MeshStandardMaterial({ map: bay(), transparent: true, depthWrite: false, roughness: .55, envMapIntensity: .4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); paint.name = 'wash bay'; this.floor = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 6.4).rotateX(-Math.PI / 2), paint); this.floor.name = 'Car park'; this.floor.receiveShadow = true; this.floor.raycast = () => {}; this.floor.renderOrder = 1; root.add(this.floor);
    // the gun when nobody has it
    this.gun = new Gun('hose'); this.gun.root.matrixAutoUpdate = true; this.gun.root.visible = true; this.gun.root.rotation.order = 'YXZ'; this.gun.root.name = 'Spray gun'; root.add(this.gun.root);
    // the hose
    this.rope = new Rope(); this.tube(shape('reel_drum').find(([, m]) => m.name === 'hosey')?.[1] ?? new THREE.MeshStandardMaterial({ color: '#e0a020', roughness: .5 })); root.add(this.line);
    this.stream = new Stream(); root.add(this.stream.mesh); this.wet = new Wet(map); root.add(this.wet.mesh); this.mist = new Mist(); root.add(this.mist.mesh);
    this.solids = []; for (const [era, [x, z]] of Object.entries(SPOTS)) { const g = map.height(x, z); this.solids.push(Object.assign(map.addSolid(x, z, .34, g + 2.1), { era }), Object.assign(map.addSolid(x - BUCKET[0], z - BUCKET[2], .16, g + .36), { era })); }
    this.spray = false; this.wide = 0; this.on = 0; this.owner = null; this.their = { on: false, at: V(), wide: 0, seen: -9 }; this.sent = 0; this.done = 0; this.turn = 0; this.aim = null; this.told = 0; this.left = null; this.dust = 0;
    d.use.add({ at: () => (this.group.visible ? this.at : null), r: 1.9, words: () => (this.play.busy ? null : this.mine ? 'Hang up the hose' : this.owner === 'them' ? null : 'Take the hose'), go: () => { if (this.mine) d.armed.stow(); else this.take(); } });
    this.place(); this.home();
  }
  /** It is in your hands (or on its way there). */
  get mine() { return this.drive.armed.gun === 'hose'; }
  get canUse() { return this.group.visible && !this.play.busy && !this.drive.visit.inside; }
  take() { const d = this.drive; if (!this.canUse) return; this.hinted = true; if (this.owner === 'them') { d.toast(`${d.other} has the hose.`, 'info', 2500); return; } d.sound.once('latch', undefined, .6); d.armed.take('hose').then(() => { if (this.mine && !this.taught) { this.taught = true; d.toast('Hold the left mouse button for water, the right one for a wide spray. E puts the hose back.', 'info', 6000); } }); }
  /** Another time, a game or the track: is it there at all, and where? */
  place() {
    const d = this.drive, era = d.world?.era, spot = SPOTS[era], on = !!spot && !d.track?.on, { map } = d; if (on && this.era !== era) { this.era = era; const [x, z] = spot; this.at.set(x, map.height(x, z), z); this.group.position.copy(this.at); this.group.rotation.y = Y180; this.floor.position.set(x, .004, z - BAY); this.floor.rotation.y = Y180; this.group.updateMatrixWorld(true); this.wet.clear(); this.home(); }
    for (const s of this.solids) s.off = !on || s.era !== era; this.group.visible = this.floor.visible = this.line.visible = this.gun.root.visible = on; if (!on) { this.quit(); if (this.mine) d.armed.stow(); }
  }
  /** The gun hangs in its cup. */
  home() { this.loose = null; const r = this.gun.root; r.position.copy(HOME).applyMatrix4(this.group.matrixWorld); r.rotation.set(Math.PI / 2, Math.PI / 2, 0); r.updateMatrixWorld(true); this.rope.lay(this.outlet(), this.tail(r), 1.5); this.drawn = -1; }
  outlet() { return (this.o ??= V()).copy(OUT).applyMatrix4(this.group.matrixWorld); }
  tail(o) { return V().copy(TAIL).applyMatrix4(o.matrixWorld); }
  /** Nobody sprays any more, and it is quiet. */
  quit() { this.spray = false; this.their.on = false; this.on = 0; this.aim = null; this.stream.mesh.visible = false; this.hush(); }

  // ---------------------------------------------------------------- the hose on the ground
  tube(material) {
    const { n } = this.rope, SIDES = 7, rings = this.rings = (n - 1) * 2 + 1, g = new THREE.BufferGeometry(), idx = []; this.pos = new THREE.BufferAttribute(new Float32Array(rings * SIDES * 3), 3).setUsage(THREE.DynamicDrawUsage); this.nor = new THREE.BufferAttribute(new Float32Array(rings * SIDES * 3), 3).setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < rings - 1; i++) for (let k = 0; k < SIDES; k++) { const a = i * SIDES + k, b = i * SIDES + (k + 1) % SIDES; idx.push(a, b, a + SIDES, b, b + SIDES, a + SIDES); }
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setIndex(idx); this.line = new THREE.Mesh(g, material); this.line.name = 'Hose'; this.line.castShadow = this.line.receiveShadow = true; this.line.frustumCulled = false; this.line.raycast = () => {}; this.sides = SIDES;
  }
  draw() {
    const { p, n, r } = this.rope, { rings, sides } = this, P = this.pos.array, N = this.nor.array, at = V(), t = V(), a = V(1, 0, 0), b = V(), get = (i, k) => p[clamp(i, 0, n - 1) * 3 + k];
    for (let j = 0; j < rings; j++) {
      const i = j >> 1, half = j & 1; for (let k = 0; k < 3; k++) { const p0 = get(i - 1, k), p1 = get(i, k), p2 = get(i + 1, k), p3 = get(i + 2, k); at.setComponent(k, half ? (9 * (p1 + p2) - p0 - p3) / 16 : p1); t.setComponent(k, half ? p2 - p1 : p2 - p0); } if (t.lengthSq() < 1e-12) t.set(0, 1, 0); t.normalize(); a.addScaledVector(t, -a.dot(t)); if (a.lengthSq() < 1e-6) a.set(t.y, -t.x, .01).addScaledVector(t, -.01 * t.z); a.normalize(); b.crossVectors(t, a);
      for (let k = 0; k < sides; k++) { const w = k / sides * 6.2832, c = Math.cos(w), s = Math.sin(w), o = (j * sides + k) * 3; for (let m = 0; m < 3; m++) { const v = a.getComponent(m) * c + b.getComponent(m) * s; N[o + m] = v; P[o + m] = at.getComponent(m) + v * r; } }
    }
    this.pos.needsUpdate = this.nor.needsUpdate = true;
  }
  /** Who has the gun, and the hose behind it. */
  carry(dt) {
    const d = this.drive, { armed } = d, { rope } = this, mine = armed.arms?.id === 'hose' && armed.arms.gun?.root.visible ? armed.arms.gun.root : null, r = d.remote, theirs = r && !d.apart && r.weapon === 5 && r.group.visible && armed.their?.id === 'hose' && armed.their.gun?.root.visible ? armed.their.gun.root : null;
    // both at once: the guest lets go
    if (theirs && this.mine && this.owner === 'them') { armed.stow(); d.toast(`${d.other} was quicker and has the hose.`, 'info', 3000); } else if (theirs && this.mine && d.net?.role === 'guest' && this.owner !== 'me') armed.stow();
    const was = this.owner, held = this.owner === 'them' && theirs ? theirs : mine ?? theirs; this.owner = !held ? null : held === mine ? 'me' : 'them'; const a = this.outlet();
    if (held) { this.loose = null; this.held = held; } else if (was) { const e = this.held ? this.tail(this.held) : a.clone(); if (Math.hypot(e.x - a.x, e.z - a.z) < 2.4) { this.home(); d.sound.once('latch', this.pan(this.at), .6); } else this.loose = 0; }
    this.gun.root.visible = this.group.visible && !held; const { map } = d, floor = this.ground ??= (x, z) => map.height(x, z), cars = [d.car, r?.car].filter((c) => c && !c.gone && !(c.lift > .5)), push = (p) => { if (p.y > 1.25) return false; let hit = false; for (const c of cars) if (Math.abs(p.x - c.x) + Math.abs(p.z - c.z) < 5 && c.pushOut(p, .02)) hit = true; return hit; };
    if (this.loose !== null && this.loose !== undefined) { // it is wound up, and the gun slides along behind it
      this.loose += dt; const step = dt * Math.min(15, 4 + this.loose * 14); rope.long = Math.max(1.4, rope.long - step); this.wind(-step); rope.step(dt, a, null, floor, push); const n = rope.n * 3, q = this.gun.root, e = V(rope.p[n - 3], rope.p[n - 2], rope.p[n - 1]), w = e.clone().sub(V(rope.p[n - 24], rope.p[n - 23], rope.p[n - 22])); q.rotation.set(.10, Math.atan2(w.x, w.z), 1.35); q.position.set(0, 0, 0); q.updateMatrixWorld(true); q.position.copy(e.sub(this.tail(q))); q.position.y = Math.max(q.position.y, map.height(q.position.x, q.position.z) + .03); q.updateMatrixWorld(true); this.draw(); if (rope.long <= 1.41 || this.loose > 6) { this.home(); this.draw(); d.sound.once('latch', this.pan(this.at), .7); } return;
    }
    this.idle = held ? 0 : (this.idle ?? 0) + dt; if (!held && this.drawn === 1 && (rope.rest > .5 || this.idle > 5)) return; const b = this.tail(held ?? this.gun.root); if (held) { const more = rope.feed(dt, Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)); this.wind(more); }
    rope.step(dt, a, b, floor, push); this.draw(); this.drawn = held ? 0 : 1;
  }
  /** The drum turns with what comes off it. */
  wind(more) { if (Math.abs(more) < 1e-5) return; this.drum.rotation.x += more / .181; this.turn += Math.abs(more); if (this.turn > .30) { this.turn = 0; this.drive.sound.once('tick', this.pan(this.at), .16); } }
  /** Nobody gets further away than the hose is long. p: where they stand. */
  leash(p) { if (!this.mine || !this.group.visible) return; const x = p.x - this.at.x, z = p.z - this.at.z, l = Math.hypot(x, z); if (l <= LONG) return; p.x = this.at.x + x / l * LONG; p.z = this.at.z + z / l * LONG; if (!(this.told > 0)) { this.told = 6; this.drive.toast('The hose does not reach any further. Bring the car closer.', 'info', 3000); } }

  // ---------------------------------------------------------------- water
  /** Your own spraying: called with the weapons, before the arms are placed. */
  press(dt, on, wide) { this.spray = on; this.wide += ((wide ? 1 : 0) - this.wide) * (1 - Math.exp(-dt * 12)); }
  /** The way the gun points right now: { q } for the hands. */
  get turned() { const a = this.aim; if (!a || !this.mine) return null; return new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.asin(clamp(a.y, -1, 1)), Math.atan2(a.x, a.z), 0, 'YXZ')); }
  /** Everything the water can meet on its way: { s, point, normal, kind, car, view, body } */
  flight(from, dir, speed, far, stop, who) {
    const d = this.drive, { map } = d, r = d.remote, cars = []; for (const [k, view, car] of [['mine', d.own, d.car], ['theirs', r?.view, r?.car]]) if (view?.root.visible && car && !car.gone && !(k === 'theirs' && (!r.group.visible || d.apart)) && Math.hypot(car.x - from.x, car.z - from.z) < far + 3.5) { const inv = (view.body ?? view.root).matrixWorld.clone().invert(); cars.push({ k, view, inv, box: view.spec.half }); }
    const people = this.people(who).filter((b) => { const p = b.at(); return p && Math.hypot(p.x - from.x, p.z - from.z) < far + 1; }), step = .45, a = V(from.x, from.y, from.z), b = V(), way = V(); let best = null;
    for (let s = 0; s < far && !best; s += step) {
      const e = Math.min(far, s + step); along(from, dir, speed, e, b); way.copy(b).sub(a); const l = way.length(); way.divideScalar(l || 1); let t = l; const take = (at, make) => { if (at !== null && at >= 0 && at < t) { t = at; best = make(); } };
      for (const c of cars) { const g = c.view.mire?.grid; if (!g) continue; const f = a.clone().applyMatrix4(c.inv), w = way.clone().transformDirection(c.inv), h = g.meet([f.x, f.y, f.z], [w.x, w.y, w.z], l); if (h) take(h.t, () => ({ kind: 'metal', car: c, normal: V(...g.normal(h.cell, [w.x, w.y, w.z])).transformDirection(c.view.root.matrixWorld) })); }
      for (const m of people) for (const [p, q, rad, , more] of PARTS) { const u = m.spot(p), v = m.spot(q) ?? u; if (!u) continue; const end = more ? u.clone().add(u.clone().sub(v).setLength(.12)) : u, h = capsule(a, way, end, v, rad); if (h !== null) take(h, () => ({ kind: 'cloth', body: m, normal: way.clone().negate() })); }
      if (stop && s < stop.s && e >= stop.s) take(Math.max(0, stop.s - s), () => { const h = { kind: stop.kind ?? 'stone', normal: stop.normal ?? way.clone().negate(), object: stop.object, instance: stop.instance }; for (const c of cars) { const f = V(stop.x, stop.y, stop.z).applyMatrix4(c.inv); if (Math.abs(f.x) < c.box[0] + .08 && Math.abs(f.z) < c.box[1] + .08 && f.y < 2.2) { h.car = c; h.kind = 'metal'; } } return h; });
      const g0 = map.height(a.x, a.z), g1 = map.height(b.x, b.z); if (b.y < g1) { const k = clamp((a.y - g0) / Math.max(1e-4, a.y - g0 - (b.y - g1)), 0, 1); take(l * k, () => ({ kind: map.paved(b.x, b.z) > .5 ? 'ground' : 'soil', normal: UP.clone() })); }
      if (b.y < -1.5 && map.terrain(b.x, b.z) < -1.5 && a.y >= -1.5) take(l * (a.y + 1.5) / Math.max(1e-4, a.y - b.y), () => ({ kind: 'water', normal: UP.clone() }));
      if (best) { best.s = s + step * t / (l || 1); best.point = a.clone().addScaledVector(way, t); best.way = way.clone(); } a.copy(b);
    }
    return best;
  }
  /** Everybody who can get wet. who: whose water it is; nobody hits themselves. */
  people(who) {
    const d = this.drive, r = d.remote, list = []; if (who === 'them' && d.state === 'foot' && d.stage.avatar) { const h = d.stage.avatar.vrm.humanoid; list.push({ me: true, dirt: d.dirt, at: () => d.walk.root.position, spot: (n) => { const o = h.getNormalizedBoneNode(n); return o ? V().setFromMatrixPosition(o.matrixWorld) : null; } }); }
    if (who === 'me' && r?.group.visible && !d.apart && !r.flags.riding && r.body?.scene.visible) list.push({ dirt: r.dirt, at: () => r.root.position, spot: (n) => r.spot(n) }); for (const f of this.play.folk.list ?? []) if (f.body.root.visible) list.push({ folk: f, at: () => f.body.position, spot: (n) => { const o = f.body.nodes.get(n); return o ? V().setFromMatrixPosition(o.matrixWorld) : null; } }); return list;
  }
  /** One frame of water from a gun. to: where it is aimed. */
  pour(dt, who, from, barrel, to, wide, solid) {
    const speed = SPEED[0] + (SPEED[1] - SPEED[0]) * wide, far = REACH[0] + (REACH[1] - REACH[0]) * wide, want = throwAt(from, to, speed), dir = V(), { x, y, z } = barrel ? within(want, barrel, .30) : want; dir.set(x, y, z); if (who === 'me') this.aim = want; const s = Math.hypot(to.x - from.x, to.z - from.z) / Math.max(.05, Math.hypot(dir.x, dir.z)), stop = solid && s < far ? { ...solid, x: to.x, y: to.y, z: to.z, s } : null;
    const h = this.flight(from, dir, speed, far, stop, who); this.stream.set(from, dir, speed, h?.s ?? far, wide, !!h); if (!h) { if (Math.random() < dt * 60) { const e = along(from, dir, speed, far * (.8 + .2 * Math.random())); this.drop(V(e.x, e.y, e.z), dir.clone().multiplyScalar(speed * .5), .4, 0, 2); } return null; }
    const { point: p, normal: n } = h, d = this.drive, hard = 1 - .55 * wide, reach = .27 + .23 * wide; let off = 0;
    if (h.car) { // washing
      const m = h.car.view.mire, q = p.clone().applyMatrix4(h.car.inv); h.res = m?.hose([q.x, q.y, q.z], dt, reach, 1 - .30 * wide) ?? null; off = h.res?.off ?? 0; const under = p.clone().addScaledVector(n.clone().setY(0), .10); this.wet.add(under.x + rnd(.22), under.z + rnd(.22), dt * 1.5, off); if (Math.random() < dt * (30 + 90 * off)) this.drop(V(under.x + rnd(.25), Math.max(p.y * Math.random(), .25), under.z + rnd(.25)), V(n.x * .3, -.4, n.z * .3), .15, off, 1);
    } else if (h.body) { const { dirt, folk, me } = h.body; dirt?.rinse?.(p, .17 + .12 * wide, dt); this.wet.add(p.x + rnd(.25), p.z + rnd(.25), dt * .9, 0); if (folk && !(this.dust > 0)) { this.dust = 7; folk.body.wave = 0; d.toast(`${folk.body.name}: “${COLD[Math.random() * COLD.length | 0]}”`, 'info', 2600); } if (me && !(this.dust > 0)) { this.dust = 9; d.toast(`${d.other} is hosing you down.`, 'info', 2200); } }
    else if (h.kind === 'ground' || h.kind === 'soil') this.wet.add(p.x + rnd(.12 + .3 * wide), p.z + rnd(.12 + .3 * wide), dt * 3.2, h.kind === 'soil' ? .5 : 0); else if (h.kind !== 'water') this.wet.add(p.x + n.x * .1 + rnd(.2), p.z + n.z * .1 + rnd(.2), dt, 0);
    const set = h.object?.isInstancedMesh && d.world.props.find((o) => o.mesh === h.object), o = set?.items[h.instance]; if (o && !(wide > .6)) { o.v.addScaledVector(h.way, dt * 9).add(V(0, dt * 2, 0)); o.w.set(h.way.z, 0, -h.way.x).multiplyScalar(1.4); o.moving = o.down = true; }
    this.drops = (this.drops ?? 0) + dt * (h.kind === 'cloth' ? 130 : 260) * hard; for (; this.drops > 1; this.drops--) this.drop(p, n, 1, off, 0); this.puffs = (this.puffs ?? 0) + dt * (44 + 30 * wide); for (; this.puffs > 1; this.puffs--) this.mist.add(p.x + n.x * .05 + rnd(.06), p.y + n.y * .05 + rnd(.06), p.z + n.z * .05 + rnd(.06), n.x * .9 + rnd(.7), n.y * .7 + .35 + rnd(.4), n.z * .9 + rnd(.7), .16 + .2 * wide);
    if (h.kind === 'water' && Math.random() < dt * 14) d.world.splash.ring?.(p.x, p.z, .22); return h;
  }
  /** Drops. how 0: they jump off where the water hits, 1: they run off, 2: they come out of the end of the stream. */
  drop(p, n, power, mud, how) { const { splash } = this.drive.world, a = V(rnd(), rnd(), rnd()), v = how ? n.clone().addScaledVector(a, how === 1 ? .25 : 1.2) : n.clone().multiplyScalar(.5 + 2.2 * Math.random()).addScaledVector(a.addScaledVector(n, -a.dot(n) * .8), 1.9).add(V(0, .8, 0)); splash.drop(p.x + n.x * .02, p.y + (how ? 0 : n.y * .02), p.z + n.z * .02, v.x * power ** .5, v.y, v.z * power ** .5, .0016 + .0052 * Math.random() ** 2, Math.random() < mud * 1.3 ? .35 + .65 * Math.random() : 0); }

  // ---------------------------------------------------------------- sound and the other player
  /** A place in the stereo picture for a short sound. */
  pan(at) { const { sound, stage } = this.drive; if (!sound.ctx) return undefined; const d = at.clone().sub(stage.camera.position), far = d.length(); return sound.spot(far > .5 ? d.dot(V(1, 0, 0).applyQuaternion(stage.camera.quaternion)) / far * .8 : 0); }
  noise(level, hit, kind) {
    const { sound } = this.drive; if (!sound.ctx || !sound.noise) return; if (!this.loops) { if (!(level > 0)) return; const to = sound.way('steps', sound.room); this.loops = { jet: sound.hiss('highpass', 3400, .3, to), body: sound.hiss('bandpass', 1250, .6, to), drum: sound.hiss('bandpass', 420, 1.1, to), wash: sound.hiss('bandpass', 2300, .5, to) }; }
    const L = this.loops, set = (k, v) => sound.ease(L[k].g, +v.toFixed(3)), beat = .86 + .14 * Math.sin(this.time * 31) * Math.sin(this.time * 7.3); set('jet', level * .055); set('body', level * .075); set('drum', kind === 'metal' ? hit * .30 * beat : 0); set('wash', kind && kind !== 'metal' ? hit * .085 : hit * .03); const f = kind === 'metal' ? 430 : 700; if (L.drum.b.frequency.value !== f) L.drum.b.frequency.value = f;
  }
  hush() { if (this.loops) for (const l of Object.values(this.loops)) this.drive.sound.ease(l.g, 0); }
  tell(on, to, wide, solid) { const { net } = this.drive; if (!net || (!on && !this.telling)) return; this.sent -= this.dt; if (on === this.telling && this.sent > 0) return; this.telling = on; this.sent = SAY; net.tellOther(on ? { t: 'hose', on: 1, e: [to.x, to.y, to.z].map((x) => +x.toFixed(2)), w: +wideOf(wide), s: solid ? 1 : 0 } : { t: 'hose', on: 0 }); }
  /** From the other player's app: only checked numbers are used. */
  heard(m) {
    if (m.t !== 'hose') return false; const d = this.drive; if (d.apart) return true; if (m.done === 'mine' || m.done === 'yours') { const mire = (m.done === 'mine' ? d.remote?.view : d.own)?.mire; if (mire) mire.ending = true; if (m.done === 'yours') d.toast(`${d.other} washed your ${d.own.spec.saddle ? d.own.spec.kind : 'car'}.`, 'ok', 3000); return true; }
    const T = this.their; if (m.on === 0) { T.on = false; return true; } if (!Array.isArray(m.e) || m.e.length !== 3 || !m.e.every((x) => Number.isFinite(x) && Math.abs(x) < 3000) || !Number.isFinite(m.w)) return true; T.on = true; T.goal = V(...m.e); if (!(this.time - T.seen < .5)) T.at.copy(T.goal); T.wide = clamp(m.w, 0, 1); T.solid = m.s === 1; T.seen = this.time; return true;
  }

  // ---------------------------------------------------------------- every frame
  update(dt) {
    const d = this.drive, { armed } = d; this.dt = dt; this.time = (this.time ?? 0) + dt; this.told -= dt; this.dust -= dt; SHADE.value = 1 - .93 * (d.night ?? 0); const cam = d.stage.camera; this.wet.update(dt); this.mist.update(dt, cam); if (this.stay > 0) this.stay -= dt; if (!this.group.visible) return;
    if (this.mine && !this.canUse) armed.stow(); const far = cam.position.distanceTo(this.at), close = far < 13; this.near.visible = close; this.distant.visible = !close; this.carry(dt);
    // the shape of both vehicles, while there is time
    if (this.owner || far < 22) { if (d.own?.mire?.prepare(this.owner ? 5 : 2) && d.remote?.group.visible) d.remote.view.mire?.prepare(3); }
    const me = this.owner === 'me' && this.spray, T = this.their; if (T.on && this.time - T.seen > .6) T.on = false; const them = this.owner === 'them' && T.on, id = me ? 'me' : them ? 'them' : null; this.on += ((id ? 1 : 0) - this.on) * (1 - Math.exp(-dt * (id ? 16 : 11))); let hit = null; this.left = null;
    if (id) {
      const arms = me ? armed.arms : armed.their, from = arms.spot(GUNS.hose.muzzle), back = arms.spot([GUNS.hose.muzzle[0], GUNS.hose.muzzle[1], .1]), barrel = from.clone().sub(back).normalize(); let to, wide, solid = null;
      if (me) { const { from: eye, dir } = armed.line(), n = armed.aimAt ?? 120, h = armed.aimHit; to = eye.clone().addScaledVector(dir, h ? n : 30); if (h && h.kind !== 'soil') solid = { kind: h.kind === 'stone' && h.normal?.y > .9 && !h.object ? 'ground' : h.kind, normal: h.normal, object: h.object, instance: h.instance }; wide = this.wide; if (to.distanceTo(from) < .35 || to.clone().sub(from).dot(barrel) < 0) to = from.clone().addScaledVector(barrel, 3); } else { T.at.lerp(T.goal, 1 - Math.exp(-dt * 18)); to = T.at; wide = T.wide; solid = T.solid ? {} : null; }
      if (this.flow !== id) { this.flow = id; d.sound.once('squelch', this.pan(from), .25); } hit = this.pour(dt, id, from, barrel, to, wide, solid); if (me) this.tell(true, to, wide, !!solid); arms.kick[0] = .003 + .003 * Math.random(); arms.kick[1] = .002 * Math.random();
      if (hit?.car) { const res = hit.car.res ?? hit.res, own = hit.car.k === 'mine'; if (me && res) { this.left = res.left; this.seen = { left: res.left, car: hit.car.k }; this.stay = 2.5; if (res.done) { const s = hit.car.view.spec, name = s.saddle ? s.kind : 'car'; d.toast(own ? `All clean! Your ${name} shines again.` : `All clean! ${d.other} can be happy.`, 'ok', 3500); d.sound.once('lap', undefined, .6); d.net?.tellOther({ t: 'hose', done: own ? 'mine' : 'yours' }); this.seen.left = 0; d.refresh(); } } }
    } else { this.flow = null; this.aim = this.mine ? this.aim : null; if (this.on < .02) this.stream.mesh.visible = false; else this.stream.fade(this.on); } if (!me) this.tell(false);
    this.stream.update(dt, this.on); const ear = hit?.point ?? (this.owner ? this.tail(this.held) : this.at), loud = 1 / (1 + (cam.position.distanceTo(ear) / 9) ** 1.6); this.noise(id ? loud : 0, id && hit ? loud : 0, hit?.kind);
    // a word to somebody who gets out of a muddy car
    const dirty = d.state === 'foot' && d.own?.mire?.isDirty && !this.mine && !this.play.busy && !this.hinted; this.wait = dirty ? (this.wait ?? 0) + dt : 0; if (this.wait > 1.6 && Math.hypot(d.car.x - this.at.x, d.car.z - this.at.z) < 60) { this.hinted = true; d.toast(this.era === 'fifties' ? 'Quite some mud! The hose to wash it off is at the gas station, under the sign CAR WASH.' : 'Quite some mud! The hose to wash it off is by the paint shop, under the sign CAR WASH.', 'info', 5500); }
  }
  /** What stands beside the health: { big, small }. */
  readout() { const s = this.stay > 0 ? this.seen : null; return !s ? ['', ''] : s.left > 0 ? [Math.min(99, Math.floor(100 * (1 - s.left) / .92)) + '%', 'clean'] : ['100%', 'clean']; }
}
const wideOf = (w) => w.toFixed(2);
