// The grapple (Z), the glider (Space in the air) and the small parachute (E in the air), for walking about outside.
// Z hooks on to whatever you look at and reels you in: roofs, walls, trees, cars, helicopters. Space lets go early and throws you into the glide.
// In the air Z pulls you along. Under a helicopter or a ceiling you end up standing on it with your head down.
import * as THREE from 'three';
import { Chute, loadDesign, readDesign } from '../fight/chute.js';
import { Rush } from '../fight/drop.js';
import { WATER } from '../drive/map.js';
import { Gear } from './gear.js';
import { Traffic } from './traffic.js';
import { GUNS } from '../guns/hold.js';
import { HOOK, chute, fall, glide, reel, tow } from './moves.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), { sin, cos, min, max, abs, hypot, atan2, exp, PI } = Math, near = (a) => atan2(sin(a), cos(a)), clamp = (x, a, b) => min(b, max(a, x)), num = (x, m) => (Number.isFinite(x) ? clamp(x, -m, m) : 0), spot3 = (a) => (Array.isArray(a) && a.length === 3 ? V(num(a[0], 3000), num(a[1], 900), num(a[2], 3000)) : null);
export const IDLE = 0, REEL = 1, FALL = 2, GLIDE = 3, CHUTE = 4, CLING = 5, UNDER = 6, TOP = 7;
const POSE = [null, 'pull', 'fall', 'wing', 'hang', 'cling', 'under', 'surf'], HIP = .92;
const FAR = [null, { d: 4.9, s: .30, h: .25, fov: 58 }, { d: 4.9, s: 0, h: .2, fov: 57 }, { d: 6.0, s: 0, h: .75, fov: 60 }, { d: 9.0, s: 0, h: 1.8, fov: 55 }, { d: 3.5, s: .5, h: .15, fov: 52 }, { d: 4.6, s: .4, h: -.35, fov: 58, aimed: { d: 2.3, s: .80, h: -.25, fov: 42 } }, { d: 5.6, s: .3, h: .5, fov: 54, aimed: { d: 2.2, s: .62, h: .22, fov: 42 } }];
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html; document.body.append(t.content.firstChild); return document.body.lastChild; };

export class Air {
  constructor(drive) {
    this.d = drive; this.s = IDLE; this.v = V(); this.o = {}; this.hook = null; this.at = null; this.deck = false; this.t = 0; this.their = { s: IDLE }; this.look = 0; this.wind = new Rush(drive.sound); this.traffic = new Traffic(this); this.mark = el('<div id="hook-mark" class="ui hidden"><i></i><i></i><i></i><i></i><kbd>Z</kbd></div>'); this.hint = el('<div id="air-hint" class="ui"></div>');
    addEventListener('mousedown', (e) => { if (e.button === 1 && drive.over?.locked) { e.preventDefault(); this.key(); } });
  }
  get on() { return this.s !== IDLE; }
  get usable() { const d = this.d; return d.active && !d.loading && !d.away && d.state === 'foot' && !d.garage.on && !d.visit.inside && !d.play.busy && !d.play.mode && !d.armed.down && !!d.world; }
  /** Holding on to something and ready to shoot: head down under it, or low on top of it. */
  get steady() { return (this.s === UNDER || this.s === TOP) && (this.at?.t ?? 0) > .55; }
  get p() { return this.d.walk.root.position; }
  get tall() { return (this.d.walk.prone.S ?? 1); }
  chest() { return this.p.clone().addScaledVector(Y, 1.15 * this.tall); }
  /** The models are made while nobody waits for them. */
  prepare() { if (this.gear) return; const { stage } = this.d; this.gear = new Gear(stage.scene); this.other = new Gear(stage.scene); this.sail = new Chute(stage.scene, loadDesign(), { fine: true }); this.sail2 = new Chute(stage.scene, readDesign(null), { fine: true }); for (const g of [this.gear, this.other, this.sail, this.sail2]) { const r = g.root === stage.scene ? g.all : g.root; stage.compiled({ traverse: (f) => { r.traverse(f); if (g.bag) g.bag.traverse(f); } }).catch(() => {}).then(() => { g.ready = true; }); } }
  // ---------------------------------------------------------------- what the hook meets
  cast(from, dir, far, rough = true) { return this.d.armed.hits.cast(from, dir, far, { rough }); }
  /** Where you look at, if the hook reaches it. */
  aim() {
    const { over, stage } = this.d, cam = stage.camera, dir = cam.getWorldDirection(V()), from = cam.position.clone(), back = max(.2, this.chest().sub(from).dot(dir)); from.addScaledVector(dir, back); const seen = this.cast(from, dir, HOOK.far), h = this.near(seen, from, dir) ?? seen; if (!h || h.kind === 'water') return null; const far = h.point.distanceTo(this.chest()); if (far > HOOK.far || (far < 2.2 && !h.object)) return null; return h;
  }
  views() { const d = this.d, list = [d.own]; if (d.remote?.group.visible && !d.apart) list.push(d.remote.view); for (const e of d.parked ?? []) if (e.view) list.push(e.view); return [...list.filter((v) => v?.root.visible), ...this.traffic.views()]; }
  /** Close enough counts: a vehicle right beside the line, when nothing stands in front of it. */
  near(seen, from, dir) {
    if (seen && this.vehicleOf(seen)) return null; const far = seen && seen.kind !== 'water' ? seen.point.distanceTo(from) : HOOK.far; let best = null, least = 1; for (const view of this.views()) { const low = this.room(view) > 2.3, M = view.body.matrixWorld, { half, copter, boxes } = view.spec, c = V(0, low ? (boxes ? boxes[0][2] : copter ? .4 : .2) : .9, 0).applyMatrix4(M), q = c.clone().sub(from), along = q.dot(dir); if (along < 9 || along > far + 3 || along > HOOK.far) continue; const miss = Math.sqrt(max(0, q.lengthSq() - along * along)) / (min(3, half[1] * .8) + along * .035); if (miss < least) { least = miss; best = { point: c, normal: V(0, low ? -1 : .4, 0).add(low ? V() : V(-dir.x, 0, -dir.z)).normalize(), kind: 'metal', view }; } }
    if (best) { const to = best.point.clone().sub(from), d = to.length(), o = this.cast(from, to.divideScalar(d), d - 2.2); if (o && o.kind !== 'water' && this.vehicleOf(o) !== best.view) return null; } return best;
  }
  vehicleOf(h) { return h.view ?? (h.object ? null : this.vehicle(h.point)); }
  /** Which vehicle a point belongs to. */
  vehicle(p) { let best = null, least = .6; for (const v of this.views()) { const q = p.clone().applyMatrix4(v.body.matrixWorld.clone().invert()), { half, copter, boxes } = v.spec; let e = 9; if (boxes) { for (const [x0, x1, y0, y1, z0, z1] of boxes) e = min(e, hypot(max(0, q.x - x1, x0 - q.x), max(0, q.y - y1, y0 - q.y), max(0, q.z - z1, z0 - q.z))); } else { const [z0, z1] = copter?.long ?? [-half[1], half[1]]; e = hypot(max(0, abs(q.x) - half[0]), max(0, q.y - (copter ? 3.6 : 2.1), -q.y), max(0, q.z - z1, z0 - q.z)); } if (e < least) { least = e; best = v; } } return best; }
  /** The place on a vehicle where you end up: head down under it when it is in the air, otherwise on its roof or its back. { view, l: in its own frame, under, area: where you can walk } */
  seat(view, h) {
    const M = view.body.matrixWorld, inv = M.clone().invert(), q = h.point.clone().applyMatrix4(inv), above = h.normal.y > .5 && this.p.y > h.point.y - 1; if (above) { const l = this.roof(view, q); if (l) return { view, l, under: false }; } if (this.room(view) > 2.3) { const a = this.belly(view, q); if (a) return { view, area: a, l: this.keepIn(a, q), under: true }; } const l = this.roof(view, q); return l && { view, l, under: false };
  }
  /** Metres of air under a vehicle. */
  room(view) { const M = view.body.matrixWorld, y = view.spec.boxes ? view.spec.boxes[0][2] : view.spec.copter ? .4 : .2, p = V(0, y, 0).applyMatrix4(M); return p.y - max(this.d.map.height(p.x, p.z), WATER); }
  keepIn(a, l) { l.x = clamp(l.x, a.x0, a.x1); l.z = clamp(l.z, a.z0, a.z1); l.y = a.y(l.x, l.z); return l; }
  /** The flat part of its underside: { x0, x1, z0, z1, y(x, z) } or null. */
  belly(view, q) {
    const { spec } = view; if (spec.under) return spec.under(q); if (spec.copter) { const b = spec.copter.belly; return { x0: -b.x, x1: b.x, z0: b.z0, z1: b.z1, y: () => b.y }; } if (spec.saddle) return null;
    let y = .19; const M = view.body.matrixWorld, up = V(0, 1, 0).transformDirection(M); this.d.armed.hits.shell(view, V(0, -1.2, 0).applyMatrix4(M), up, 2.4, (t) => { if (t !== null && t < 1.9) y = t - 1.2; }); return { x0: -(spec.half[0] - .45), x1: spec.half[0] - .45, z0: -(spec.half[1] - .8), z1: spec.half[1] - .8, y: () => y };
  }
  /** Where you can hold on on top, or null: not where the blades of a helicopter turn. */
  roof(view, q) {
    const { spec } = view; if (spec.top) return spec.top(q); if (spec.copter) return null; if (spec.saddle) { const h = spec.rear?.hip ?? spec.hip; return V(0, h.y - .05, h.z); }
    const M = view.body.matrixWorld, inv = M.clone().invert(); let best = null; for (const z of [.2, -.1, -.4, -.7, -1, -spec.half[1] * .72]) { const from = V(0, 3, z).applyMatrix4(M), down = V(0, -1, 0).transformDirection(M); let h = null; this.d.armed.hits.shell(view, from, down, 3, (t, make) => { if (t !== null) h = { t, ...make() }; }); if (!h) continue; const l = h.point.applyMatrix4(inv); if (l.y > .75 && (!best || l.y > best.y + .04)) best = l; } return best;
  }
  /** C: from the top of something in the air round to its underside, and back up. */
  swing(quiet) {
    const { d, at } = this, v = at?.view; if (!v || !this.usable || (!quiet && !this.steady)) return false; const under = !at.under, q = at.l.clone(), say = (t) => { if (!quiet) d.toast(t, 'info', 2600); }; if (under && this.room(v) < 2.3) { say('There is no room under it. That works as soon as it is up in the air.'); return false; }
    const area = under ? this.belly(v, q) : null, l = under ? area && this.keepIn(area, q) : this.roof(v, q); if (!l) { say(under ? 'There is nothing to stand on down there.' : v.spec.copter ? 'The blades are up there. Stay under it.' : 'There is nothing to hold on to up there.'); return false; }
    this.keep(); d.armed.stow?.(); Object.assign(at, { under, l, area, t: 0, from: this.p.clone(), round: (at.l.x < 0 ? -1 : 1) * (min(v.spec.half[0], 2) + .7), tilt: d.walk.sky.pitch, turn: d.walk.root.quaternion.clone(), last: null, yaw: near(at.yaw + PI), go: 0 }); d.sound.once('land', undefined, .5); this.enter(under ? UNDER : TOP); return true;
  }
  // ---------------------------------------------------------------- keys
  /** Z: hook on, or let go. */
  key() {
    const d = this.d; if (!this.usable) { if (d.active && d.state === 'foot' && d.play.mode) d.toast('No grapple while a game is running.', 'info', 2600); return; } this.prepare(); if (d.walk.prone.on) { d.walk.prone.up(); return; } if (!d.over.view) { d.over.set(1); return; }
    const h = this.aim(); if (!h) { if (this.hook) { this.let(); return; } d.sound.once('hookshot', undefined, .5); d.toast(this.s ? 'Nothing within reach.' : 'Nothing within reach there. Look at the ground, a wall, a roof, a tree or a vehicle.', 'info', 2200); return; }
    const view = h.view ?? (h.object ? null : this.vehicle(h.point)), seat = view && this.seat(view, h), mine = { p: h.point.clone(), n: h.normal.clone(), t: 0, far: h.point.distanceTo(this.chest()), seat, view, l: view ? h.point.clone().applyMatrix4(view.body.matrixWorld.clone().invert()) : null, on: false }; this.hook = mine; this.pulled = 0; d.sound.once('hookshot', undefined, .9); this.keep(); d.armed.stow?.(); this.tell();
  }
  /** Lets the line go. */
  let() { if (!this.hook) return; this.hook = null; this.d.sound.once('hookoff', undefined, .6); this.tell(); }
  /** Space. True if it meant something up here. */
  space() {
    const { d } = this; if (!this.usable) return this.on; if (!this.on) return this.edge(); if (this.t < .12 || d.armed.down) return true; const { v } = this, high = this.high();
    if (this.s === REEL) { this.let(); v.y = max(v.y, 0) + 6.5; if (high > 1.2 || v.length() > 9) this.wings(); else this.enter(FALL); }
    else if (this.s === FALL) { if (high > 2.2 || v.length() > 14) this.wings(); } else if (this.s === GLIDE) this.enter(FALL); else if (this.s === CHUTE) { this.sail.drop(); this.enter(FALL); }
    else if (this.s === CLING) { const n = this.at.n; v.set(n.x * 4.5, 5.2, n.z * 4.5); this.o.yaw = atan2(n.x, n.z); this.enter(FALL); } else if (this.s === UNDER || this.s === TOP) { this.off(); if (this.up) { v.y = max(v.y, 0) + 5.4; } this.enter(FALL); } return true;
  }
  /** E in the air: the small parachute. */
  canopy() { if (!this.on) return false; if (!this.usable) return true; if (this.s === CHUTE) { this.sail.drop(); this.enter(FALL); } else if ([REEL, FALL, GLIDE].includes(this.s) && (this.high() > 6 || this.s === REEL)) { if (this.s === REEL) { this.let(); this.v.y = max(this.v.y, 0) + 6; } this.sail.be(loadDesign()); this.o = { yaw: this.o.yaw ?? this.yaw, open: 0 }; this.wind.whump(); this.enter(CHUTE); } return true; }
  wings() { const { v } = this; this.o = { yaw: v.x || v.z ? atan2(v.x, v.z) : this.yaw, pitch: clamp(Math.asin(clamp(v.y / max(1, v.length()), -1, 1)), -1.1, .7), turn: 0 }; if (v.length() < 7) v.add(V(sin(this.o.yaw), 0, cos(this.o.yaw)).multiplyScalar(5)); this.d.sound.once('wingopen', undefined, .9); this.enter(GLIDE); }
  get yaw() { return this.d.walk.root.rotation.y; }
  /** On an edge with nothing in front of it a jump is a real one: off the roof or the cliff. */
  edge() { const { d } = this, w = d.walk, r = w.root.rotation.y, go = d.pushing?.() ?? V(sin(r), 0, cos(r)), p = this.p; if (w.prone.on || w.jump.on || w.bent) return false; const far = this.deck ? 2.2 : 5, drop = p.y - (this.under(p.clone().addScaledVector(go, far)) ?? d.map.height(p.x + go.x * far, p.z + go.z * far)); if (drop < (this.deck ? 1.6 : 3.4)) return false; this.prepare(); const s = 2.2 + 5 * w.weight * max(.3, w.run); this.v.set(go.x * s, 5.0, go.z * s); this.o = { yaw: atan2(go.x, go.z) }; this.deck = false; this.enter(FALL); d.sound.once('hop', undefined, .5); return true; }
  // ---------------------------------------------------------------- from one state to the next
  enter(s) {
    const { d } = this, { walk, over } = d, was = this.s; this.s = s; this.t = 0; if (s === IDLE) { over.far = null; over.follow = null; this.hint.classList.remove('on'); this.lens(false); this.tell(); this.draw(); return; }
    if (!was) { walk.prone.reset(); walk.held.delete('KeyC'); walk.squat = false; walk.stand(); this.keep(); d.armed.stow?.(); if (!over.view) over.set(1, true); this.o.yaw ??= this.yaw; } walk.sky.go(s === TOP && this.at?.view?.spec.saddle ? 'perch' : POSE[s], !was || s === UNDER || s === TOP || s === CLING); over.far = FAR[s]; over.follow = s === UNDER ? () => this.eyes() : null; if (was === GLIDE && s !== GLIDE) d.sound.once('wingshut', undefined, .6); if (was === CHUTE && s !== CHUTE) this.sail.drop(); this.keys(); this.tell();
  }
  /** What was in the hands comes back as soon as they are free. */
  keep() { const g = this.d.armed.gun; if (g && !GUNS[g]?.tool) this.kept = g; }
  draw() { const { armed } = this.d, k = this.kept; if (!k || armed.gun || !armed.free || !this.d.active) return; this.kept = null; armed.take(k); }
  /** Head down the camera stays below what you hang from, however steeply you look down. */
  below() { const F = FAR[UNDER], k = max(this.at?.view?.spec.boxes ? .45 : 0, clamp((-this.d.over.pitch - .05) / .75, 0, 1)), m = (a, b) => a + (b - a) * k; return { ...F, d: m(F.d, 1.75), s: m(F.s, .95), h: m(F.h, -.75), aimed: { ...F.aimed, d: m(F.aimed.d, 1.15), s: m(F.aimed.s, .72), h: m(F.aimed.h, -.72) } }; }
  /** The camera under a helicopter looks at the middle of the body. */
  eyes() { const u = V(0, 1, 0).applyQuaternion(this.d.walk.root.quaternion), p = this.p.clone().addScaledVector(u, HIP * this.tall); p.y -= 1.42; return p; }
  /** Lets go of a vehicle or a ceiling: its speed is yours. */
  off() { const { root } = this.d.walk, a = this.at; this.keep(); this.o = { yaw: atan2(this.v.x, this.v.z) || this.yaw }; if (a) { this.v.copy(a.v ?? V()); this.up = !a.under; if (a.under) root.position.addScaledVector(V(0, 1, 0).applyQuaternion(root.quaternion), HIP * this.tall).y -= HIP * this.tall; } root.rotation.set(0, near(this.o.yaw), 0); this.at = null; }
  /** On the ground or on a roof. */
  land(y, deck) {
    const { d, v } = this, { walk } = d, p = this.p, fast = hypot(v.x, v.z), deep = !deck && d.map.depth(p.x, p.z) > .9; this.hook = null; p.y = y; if (deep) { d.world.splash?.burst(p.x, p.z, v.x * .2, v.z * .2, 1); d.sound.once('splash', undefined, 1); d.map.standing(p); d.map.shore(p, .5); p.y = d.map.height(p.x, p.z); d.hold(.35); }
    walk.root.rotation.set(0, near(this.o.yaw ?? this.yaw), 0); walk.touch(clamp(max(fast / 11, -v.y / 22), .15, 1)); if (fast > 4 && !deep) { walk.weight = 1; walk.run = clamp(fast / 9, .3, 1); } d.sound.once(-v.y > 13 || fast > 20 ? 'thump' : 'land', undefined, clamp(.4 + abs(v.y) * .03, .4, 1)); this.deck = !!deck; v.set(0, 0, 0); this.enter(IDLE); this.wind.stop(); d.over.y = undefined;
  }
  /** Everything stops: another place, a game, a car. */
  clear() { this.hook = this.at = this.kept = null; this.deck = false; this.v.set(0, 0, 0); this.sail?.drop(); const { walk, over } = this.d; if (POSE.includes(walk.sky.mode) && this.s && !this.d.play.mode) walk.sky.go(null); walk.root.rotation.set(0, walk.root.rotation.y, 0); if (this.s) { this.s = IDLE; over.far = null; over.follow = null; } this.lens(false); this.wind.stop(); this.hint.classList.remove('on'); this.tell(); }
  // ---------------------------------------------------------------- the ground under you
  /** The height of a roof or the like under a point, or null. */
  under(p, up = .75, far = 2.3) { const h = this.d.armed.hits.cast(V(p.x, p.y + up, p.z), V(0, -1, 0), far, { rough: true, ground: false }); return h && h.normal.y > .45 && h.kind !== 'water' ? h.point.y : null; }
  high() { const p = this.p; return p.y - max(this.d.map.height(p.x, p.z), WATER); }
  /** While walking: the roof you stand on. */
  floor(p) {
    if (!this.deck) return null; const d = this.d, g = d.map.height(p.x, p.z); if (d.visit.inside || p.y - g < .22) { this.deck = false; return null; } const y = this.under(p); if (y !== null && y > g) return y; if (p.y - g < .8) { this.deck = false; return null; }
    this.deck = false; const w = d.walk, s = 5.4 * w.weight * max(.25, w.run), r = this.yaw; this.v.set(sin(r) * s, w.jump.on ? 2 : 0, cos(r) * s); this.o = { yaw: r }; this.enter(FALL); return p.y;
  }
  // ---------------------------------------------------------------- every frame
  tick(dt) {
    this.traffic.update(dt); const { d } = this, { walk, over, map } = d; if (!this.usable) { if (this.on && (d.play.mode || d.visit.inside || d.state !== 'foot')) this.clear(); else if (!this.on) this.hook = null; if (!this.on || d.loading) return; } if (this.on && !walk.sky.on) { this.clear(); return; } if (!this.on && !this.hook) return; if (this.on) { if (d.armed.down && this.s >= CLING) { if (this.s !== CLING) this.off(); this.at = null; this.enter(FALL); } if (this.s !== UNDER && this.s !== TOP) d.armed.safe = max(d.armed.safe ?? 0, .3); this.t += dt; }
    const p = this.p, { v } = this, down = (...k) => (d.loading ? 0 : k.some((x) => walk.held.has(x)) ? 1 : 0), go = down('KeyW', 'ArrowUp'), back = down('KeyS', 'ArrowDown'), side = down('KeyA', 'ArrowLeft') - down('KeyD', 'ArrowRight'), k = (r) => 1 - exp(-dt * r), h = this.hook;
    if (h) { h.t += dt; if (h.view) { if (!h.view.root.visible || !h.view.root.parent) { this.let(); return; } h.p.copy(h.l).applyMatrix4(h.view.body.matrixWorld); } if (!h.on && h.t * HOOK.out > h.far) { h.on = true; d.sound.once('hookhit', undefined, clamp(1.1 - h.far / 130, .35, 1)); if (this.s === IDLE || this.s === CLING || this.s === UNDER || this.s === TOP || this.s === FALL) { if (this.s === UNDER || this.s === TOP) this.off(); this.at = null; if (!this.on) { v.set(0, 3.5, 0); p.y += .02; this.o = { yaw: this.yaw }; this.deck = false; } this.m = { s: clamp(v.length(), 5, 24) }; this.enter(REEL); } } }
    if (!this.on) return; const want = { fast: 9 }, was = p.clone(), o = this.o; o.yaw ??= this.yaw; let turn = o.yaw;
    if (this.s === REEL) {
      const g = this.goal(), to = g.p.clone().sub(p), far = reel(v, this.m, to, dt), flat = hypot(to.x, to.z), rope = h.p.clone().sub(this.chest()); if (flat > .7) o.yaw = near(o.yaw + near(atan2(to.x, to.z) - o.yaw) * k(10)); turn = o.yaw; const lean = PI / 2 - atan2(rope.y, hypot(rope.x, rope.z)); want.pitch = clamp(lean * .92, 0, 1.75) * clamp(far / 4, 0, 1); want.fast = 8; if (far < (g.kind === 'ground' ? 1.0 : .55) || (this.t > .5 && far < 3 && v.length() < 1.2) || this.t > 7) { this.arrive(g); return; }
    } else if (this.s === FALL) {
      const lean = d.pushing(); fall(v, dt, lean ?? undefined); const fast = hypot(v.x, v.z); if (fast > 3) o.yaw = near(o.yaw + near(atan2(v.x, v.z) - o.yaw) * k(3)); turn = o.yaw; const steep = clamp(-v.y / 24, 0, 1), dive = go * steep; want.dive = dive; want.pitch = -1.25 * (1 - steep); want.turn = side * .5; if (h?.on) { this.m = { s: clamp(v.length(), 6, 24) }; this.enter(REEL); return; }
    } else if (this.s === GLIDE) {
      const b = near(over.yaw - o.yaw), y0 = o.yaw; if (h?.on) { const to = h.p.clone().sub(this.chest()); this.pulled += dt; if (tow(v, o, to, dt) || this.pulled > 3.2) this.let(); } const high = this.high(); glide(v, o, dt, { turn: side, dive: go, up: max(back, high < 5 && v.y < 0 && !go ? .45 : 0) }); const spun = near(o.yaw - y0); over.yaw = near(over.yaw + spun); this.still = d.time - (this.looked ?? 0) > 1.1 && !h ? 1 : 0; if (abs(b - (this.aside ?? b)) > .004) this.looked = d.time; this.aside = near(over.yaw - o.yaw); if (this.still) { over.yaw = near(over.yaw - this.aside * k(1.3)); over.pitch += (clamp(o.pitch * .55 - .10, -.7, .3) - over.pitch) * k(1.1); this.aside = near(over.yaw - o.yaw); }
      turn = o.yaw; want.pitch = -Math.asin(clamp(v.y / max(1, v.length()), -1, 1)) - .10; want.roll = -o.turn * .85; want.fast = 7; const s = v.length(), f = FAR[GLIDE]; over.far = { ...f, d: f.d + clamp((s - 20) / 30, 0, 1) * 1.2, fov: f.fov + clamp((s - 18) / 34, 0, 1) * 16 };
    } else if (this.s === CHUTE) {
      if (h?.on) { this.pulled += dt; if (tow(v, o, h.p.clone().sub(this.chest()), dt, true) || this.pulled > 4) this.let(); } const y0 = o.yaw; chute(v, o, dt, { turn: side, go, slow: back, high: this.high() }); over.yaw = near(over.yaw + near(o.yaw - y0)); turn = o.yaw; Object.assign(want, { turn: o.turn, dive: o.go, brake: o.slow, land: o.flare, roll: o.bank * .85, pitch: o.lean * .7, fast: 5 });
    } else { this.held(dt, { go, back, side, want }); if (this.on) { walk.sky.want = want; this.sounds(dt); this.words(); } return; }
    // moves, and meets what is in the way
    const step = v.clone().multiplyScalar(dt), long = step.length(), mid = this.chest(); if (long > 1e-4 && this.s !== REEL) { const dir = step.clone().divideScalar(long), x = this.d.armed.hits.cast(mid, dir, long + .55, { rough: true, ground: false }); if (x && x.normal.dot(dir) < 0) { if (x.normal.y > .55 && v.y < 0) { p.set(x.point.x, x.point.y, x.point.z); this.land(x.point.y, true); return; } const n = x.normal.clone().setY(x.normal.y * .4).normalize(), into = v.dot(n); if (into < 0) { if (into < -9) d.sound.once('thump', undefined, .5); v.addScaledVector(n, -into * 1.25); step.copy(v).multiplyScalar(dt); if (this.s === GLIDE && into < -14) this.enter(FALL); } } }
    p.add(step); const W = map.wide ?? { x0: -300, x1: 480, z0: -400, z1: 400 }; p.x = clamp(p.x, W.x0 + 60, W.x1 - 60); p.z = clamp(p.z, W.z0 + 60, W.z1 - 60); if (p.y > 640) { p.y = 640; v.y = min(0, v.y); }
    const ground = map.height(p.x, p.z); if (this.s === REEL) { if (p.y < ground + .05) { p.y = ground + .05; v.y = max(v.y, 0); } if (p.y - ground < 9) map.keepOut(p, .25, 1); if (this.t > .6 && p.distanceTo(was) < dt * .8) { this.stuck = (this.stuck ?? 0) + dt; if (this.stuck > .5) { this.stuck = 0; this.arrive(this.goal()); return; } } else this.stuck = 0; }
    else { if (v.y <= 0 && this.s !== GLIDE) { const y = this.under(p, .9, .9 + max(.1, -step.y)); if (y !== null && y > ground + .3 && p.y <= y + .06) { this.land(y, true); return; } } if (p.y - ground < 9) map.keepOut(p); if (p.y <= max(ground, WATER - .9) + .03) { this.land(ground, false); return; } }
    walk.root.rotation.set(0, turn, 0); walk.sky.want = want; this.sounds(dt); this.words();
  }
  /** Where the line takes you: { p: where the feet go, kind }. */
  goal() {
    const h = this.hook, n = h.n, S = this.tall; if (h.seat) { const a = h.seat, M = a.view.body.matrixWorld, p = a.l.clone().applyMatrix4(M); if (a.under) p.y -= 1.95 * S; else p.y += .12; return { p, kind: a.under ? 'under' : 'top' }; } if (n.y > .55) return { p: h.p.clone().setY(h.p.y + .08), kind: 'ground' }; if (n.y < -.55) return { p: h.p.clone().setY(h.p.y - 1.95 * S), kind: 'under' }; const f = V(n.x, 0, n.z).normalize(); return { p: h.p.clone().addScaledVector(f, .42 * S).setY(max(h.p.y - 1.45 * S, this.d.map.height(h.p.x + f.x * .4, h.p.z + f.z * .4))), kind: 'wall' };
  }
  arrive({ p, kind }) {
    const { d, v } = this, h = this.hook, { map } = d; if (!h) { this.enter(FALL); return; } const land = map.height(p.x, p.z); if (h.view && !h.seat) { this.let(); v.multiplyScalar(.2); this.enter(FALL); return; }
    if (kind === 'ground') { this.p.set(p.x, h.p.y, p.z); this.land(h.p.y, h.p.y > land + .25); return; } d.sound.once('land', undefined, .7);
    if (kind === 'wall') { const f = V(h.n.x, 0, h.n.z).normalize(); this.hook = null; v.set(0, 0, 0); this.at = { n: f, from: this.p.clone(), to: p.clone(), t: 0 }; if (p.y <= land + .35) { this.p.copy(p).setY(land); this.o.yaw = atan2(-f.x, -f.z); this.land(land, false); return; } const y = this.ledge(p, f, 2.5); this.o.yaw = atan2(-f.x, -f.z); if (y) this.at.up = y; this.enter(CLING); return; }
    this.at = h.seat ? { ...h.seat, l: h.seat.l.clone(), t: 0, walk: 0, side: 0, yaw: near(this.o.yaw - atan2(h.view.body.matrixWorld.elements[8], h.view.body.matrixWorld.elements[10])) } : { view: null, l: h.p.clone(), under: true, t: 0, walk: 0, yaw: this.o.yaw }; this.at.from = this.p.clone(); this.at.v = V(); this.hook = null; this.enter(this.at.under ? UNDER : TOP);
  }
  /** The upper edge of a wall in front of p, if it can be reached. */
  ledge(p, f, up) { const q = p.clone().addScaledVector(f, -.75 * this.tall), y = this.under(q.setY(p.y + up), .1, up - .1); return y !== null ? V(q.x, y, q.z) : null; }
  /** Holding on: to a wall, under something, or on top of something that moves. */
  held(dt, { go, back, side, want }) {
    const { d, at, v } = this, { walk } = d, p = this.p, S = this.tall, k = (r) => 1 - exp(-dt * r); at.t += dt; want.swift = 11;
    if (this.s === CLING) {
      const e = min(1, at.t / .16); if (at.up && at.t > .22) { at.over = (at.over ?? 0) + dt / .55; const q = min(1, at.over), u = q * q * (3 - 2 * q); p.lerpVectors(at.to, at.up, max(0, u * 1.35 - .35)); p.y = at.to.y + (at.up.y - at.to.y) * min(1, u * 1.35); want.stride = sin(PI * q); want.step = q * 7; if (q >= 1) { p.copy(at.up); this.v.set(-at.n.x, 0, -at.n.z); this.at = null; this.land(p.y, true); } return; }
      p.lerpVectors(at.from, at.to, e); if (e >= 1) { const c = go - back; if (c) { const y = at.to.y + c * 1.9 * dt, there = this.d.armed.hits.cast(V(at.to.x, y + 1.3 * S, at.to.z), at.n.clone().negate(), 1.3, { rough: true, ground: false }); if (y <= d.map.height(p.x, p.z) + .05) { this.v.set(0, 0, 0); this.o.yaw = this.yaw; this.at = null; this.land(d.map.height(p.x, p.z), false); return; } if (there || c < 0) at.to.y = y; const u = c > 0 && this.ledge(at.to, at.n, 1.9); if (u) { at.up = u; at.t = .3; } at.step = (at.step ?? 0) + dt * 9 * c; want.stride = .8; want.step = at.step; } } walk.root.rotation.set(0, atan2(-at.n.x, -at.n.z), 0); return;
    }
    if (at.view && (!at.view.root.visible || !at.view.root.parent)) { this.off(); this.enter(FALL); return; }
    const M = at.view ? at.view.body.matrixWorld : null, q = new THREE.Quaternion(); if (M) M.decompose(V(), q, V()); const back_ = q.clone().invert(), { armed, over } = d, gun = this.steady && !!armed.arms?.id && !over.orbit, S2 = 2 * HIP * S; if (this.steady && this.kept) this.draw();
    // with a weapon the body turns to where you look, without one to where you walk. Head down its front is the back of the frame.
    const facing = (w) => { const l = w.clone().applyQuaternion(back_); return at.under ? atan2(-l.x, -l.z) : atan2(l.x, l.z); }, face = (w, r) => { at.yaw = near(at.yaw + near(facing(w) - at.yaw) * k(r)); }; if (gun) face(d.stage.camera.getWorldDirection(V()), 9);
    // a few steps up there: W is away from the camera
    if (at.under && at.t > .55) { const push = armed.down ? null : d.pushing(); at.go = (at.go ?? 0) + ((push ? 1 : 0) - (at.go ?? 0)) * k(9); if (push) { const l = push.clone().applyQuaternion(back_), s = 1.35 * dt; if (!gun) face(push, 7); if (at.area) { at.l.x += l.x * s; at.l.z += l.z * s; this.keepIn(at.area, at.l); } else if (!M) { const n = at.l.clone().add(V(push.x * s, 0, push.z * s)), up = armed.hits.cast(n.clone().setY(n.y - .8), Y, 1.4, { rough: true, ground: false }); if (up && up.normal.y < -.5) at.l.copy(n).setY(up.point.y); } } at.walk += dt * 8.5 * at.go; want.stride = at.go * .8; want.step = at.walk; }
    const w = at.l.clone(); if (M) w.applyMatrix4(M); at.tilt ??= walk.sky.pitch; at.turn ??= new THREE.Quaternion().setFromAxisAngle(Y, near(this.o.yaw)); const e = min(1, at.t / .5), u = e * e * (3 - 2 * e), full = q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(Y, at.yaw)), upright = V(0, 1, 0).applyQuaternion(full), spot = at.under ? w.clone().addScaledVector(upright, -S2) : w, last = at.last;
    want.pitch = walk.sky.pitch = at.tilt + ((at.under ? -PI : 0) - at.tilt) * u; want.fast = 60; if (M && u < 1 && last) at.from.add(w.clone().sub(last)); p.lerpVectors(at.from, spot, u); if (at.round && u < 1) p.addScaledVector(V(1, 0, 0).applyQuaternion(q), at.round * sin(PI * u));
    at.last = w.clone(); if (last && dt > 0) { at.v.lerp(w.clone().sub(last).divideScalar(dt), k(8)); v.copy(at.v); } walk.root.quaternion.copy(at.turn).slerp(full, u);
    if (at.under) over.far = this.below();
    // nothing shakes you off, but there has to be room for your head: up onto the roof, or down onto your feet
    if (at.under && u >= 1 && p.y + S2 - 1.75 * S < d.map.height(p.x, p.z)) { if (M && at.view.spec.id !== 'plane' && this.swing(true)) return; this.off(); this.enter(FALL); return; }
  }
  /** F: into the helicopter you hang from. True if that is what it meant. */
  board() { if (!this.on) return false; const a = this.at; if (this.s === UNDER && a?.view?.spec.copter) { this.d.climbIn(a.view); return true; } if (this.s === TOP || this.s === UNDER) { this.off(); this.enter(FALL); } return true; }
  // ---------------------------------------------------------------- words, sounds
  keys() { const z = ['Z', 'grapple'], list = [[], [['Space', 'let go and glide'], ['E', 'parachute'], ['Z', 'hook on somewhere else']], [['Space', 'glider'], ['E', 'parachute'], z], [['W', 'dive'], ['S', 'up'], ['A', ''], ['D', 'turn'], ['Z', 'pull yourself along'], ['Space', 'close'], ['E', 'parachute']], [['W', 'faster'], ['S', 'slower'], ['A', ''], ['D', 'turn'], ['Z', 'pull'], ['E', 'let go']], [['W', 'climb'], ['Space', 'jump off'], z], [['W A S D', 'walk'], ...(this.at?.view?.spec.copter ? [['F', 'climb in']] : this.at?.view && !this.at.view.spec.boxes?.length ? [['C', 'up on top']] : []), ['1', 'to 4 weapons'], ['Space', 'let go'], z], [...(this.at?.view && this.room(this.at.view) > 2.3 ? [['C', 'swing underneath']] : []), ['1', 'to 4 weapons'], ['Space', 'jump off'], z]][this.s]; this.hint.innerHTML = `<b></b>${list.map(([a, t]) => `<span><kbd>${a}</kbd>${t ? ' ' + t : ''}</span>`).join('')}`; this.num = this.hint.querySelector('b'); this.hint.classList.toggle('on', this.t < 1 || this.on); this.said = null; }
  words() { const s = this.s === GLIDE || this.s === FALL ? `${Math.round(this.v.length() * 2.237)} mph` : this.s === CHUTE ? `${Math.round(max(0, this.high()) * 3.28 / 10) * 10} ft` : ''; if (s !== this.said) { this.said = s; this.num.textContent = s; this.num.style.display = s ? '' : 'none'; } }
  sounds(dt) { const s = this.v.length(); this.wind.update(dt, { engine: 999, wind: clamp((s - 4) / 42, 0, 1.2) * (this.s === CHUTE ? .5 : 1) }); if (this.s === REEL || (this.hook?.on && this.s !== IDLE)) { this.zip = (this.zip ?? 0) - dt; if (this.zip <= 0) { this.zip = .16; this.d.sound.once('reel', undefined, .55); } } }
  lens(on) { if (on === !!this.wideLens) return; this.wideLens = on; const c = this.d.stage.camera; c.far = on ? 3200 : 1500; c.updateProjectionMatrix(); }
  /** After the bodies have moved: line, cloth and canopy of both players, and the mark in the middle of the picture. */
  after(dt) {
    const { d } = this, { stage, remote } = d, eye = stage.camera.position, a = stage.avatar; if (!this.gear) { if (d.state === 'foot' && !d.loading && !stage.busy && (this.idle = (this.idle ?? 0) + dt) > 4) this.prepare(); return; } if (this.on) this.lens(this.high() > 14);
    const bone = (n) => a?.bones.get(n)?.node, h = this.hook, tip = h && this.tip(h, () => bone('leftHand')?.getWorldPosition(V())), out = d.active && !!a && !d.garage.on, foot = d.state === 'foot' || d.state === 'walkTo'; this.gear.update(dt, { spot: (n) => bone(n)?.getWorldPosition(V()) ?? null, turn: (n) => bone(n)?.getWorldQuaternion(new THREE.Quaternion()).multiply(a.restRotInv) ?? null, seen: out && d.world?.root.visible !== false, wear: foot && !d.visit.inside && !d.over.own, wings: this.s === GLIDE, hook: tip, eye, speed: this.v.length() });
    if (this.s === CHUTE) { const S = this.tall, q = V(0, 1.42 * S, 0); this.sail.place(this.p.clone().add(q), this.o.yaw, this.o.bank ?? 0, this.o.lean ?? 0, this.o.open ?? 0); } this.sail.update(dt); this.sail.mat.emissiveIntensity = this.sail2.mat.emissiveIntensity = .16 * (1 - (d.night ?? 0)) + .02;
    { const t = this.their, r = remote?.group.visible && !d.apart && remote.body.scene.visible ? remote : null, view = (w, k) => (w === 1 ? r.view : w === 2 ? d.own : w === 3 ? this.traffic.byId(k) : null); let hook = null; if (r && t.h) { t.k = (t.k ?? 0) + dt; const v = view(t.h.w, t.h.k), end = v ? t.h.p.clone().applyMatrix4(v.body.matrixWorld) : t.h.p; hook = this.tip({ p: end, t: t.k, far: end.distanceTo(r.root.position), on: t.k * HOOK.out > end.distanceTo(r.root.position) }, () => r.spot('leftHand')); } this.other.update(dt, { spot: (n) => r?.spot(n), turn: (n) => r?.turn(n), seen: !!r, wear: !!r && !r.flags.riding, wings: !!r && t.s === GLIDE, hook, eye, speed: 24 }); if (r && t.s === CHUTE) { t.open = min(1, (t.open ?? 0) + dt * 1.4); this.sail2.place(r.root.position.clone().add(V(0, 1.42, 0)), new THREE.Euler().setFromQuaternion(r.root.quaternion, 'YXZ').y, 0, 0, t.open); } else if (t.open) { t.open = 0; this.sail2.drop(); } this.sail2.update(dt); }
    // what the hook would catch
    const ask = this.usable && d.over.on && !d.over.orbit && !d.over.scoped && !d.over.aiming && this.gear.ready; if (!ask) { if (this.shown) { this.shown = false; this.mark.classList.add('hidden'); } return; } if ((this.look -= dt) > 0) return; this.look = this.on ? .09 : .16; const t = this.aim(), show = !!t && !(h && !h.on); if (show !== !!this.shown) { this.shown = show; this.mark.classList.toggle('hidden', !show); } if (show) { const big = this.on || t.normal.y < .5 || t.point.y > this.p.y + 3; if (big !== this.big) { this.big = big; this.mark.classList.toggle('far', !big); } }
  }
  /** Where the claw is while it flies out. */
  tip(h, hand) { if (h.on) return h.p; const from = hand(); return from ? from.lerp(h.p, clamp(h.t * HOOK.out / max(1, h.far), 0, 1)) : null; }
  // ---------------------------------------------------------------- the other player
  tell() { const { d, hook: h, at } = this; if (d.net?.state !== 'open') return; const w = (view) => (!view ? 0 : view === d.own ? 1 : view === d.remote?.view ? 2 : view.id && this.traffic.byId(view.id) === view ? 3 : 0), r = (v) => [v.x, v.y, v.z].map((x) => Math.round(x * 100) / 100); d.net.tellOther({ t: 'air', s: this.s, h: h ? { w: w(h.view), k: h.view?.id, p: r(w(h.view) ? h.l : h.p) } : 0, u: at && w(at.view) ? { w: w(at.view), k: at.view.id, p: r(at.l), y: Math.round(at.yaw * 100) / 100, u: at.under ? 1 : 0 } : 0 }); this.told = at ? at.l.clone() : null; }
  /** Every so often while you walk about under a helicopter. */
  again(dt) { if (this.at?.l && this.told && this.d.net?.state === 'open' && (this.wait = (this.wait ?? 0) - dt) <= 0 && this.at.l.distanceTo(this.told) > .03) { this.wait = .1; this.tell(); } }
  heard(m) {
    if (m.take) { this.traffic.drop(); return; } const t = this.their, h = m.h && typeof m.h === 'object' ? m.h : null, u = m.u && typeof m.u === 'object' ? m.u : null, p = h && spot3(h.p); t.s = Number.isInteger(m.s) ? clamp(m.s, 0, 7) : 0; if (p) { if (!t.h || t.h.p.distanceTo(p) > .5) t.k = 0; t.h = { w: num(h.w, 3) | 0, k: h.k, p }; } else t.h = null; const l = u && spot3(u.p); t.u = l ? { w: num(u.w, 3) | 0, k: u.k, l, y: num(u.y, 7), under: !!u.u } : null; if (t.h || t.s) this.prepare(); if (this.d.remote) this.d.remote.stick = t.u?.w ? (root) => this.stick(root) : null;
  }
  /** The other player hangs from a vehicle: exactly there, not where they were a moment ago. */
  stick(root) { const { u } = this.their, d = this.d, v = u && (u.w === 1 ? d.remote?.view : u.w === 3 ? this.traffic.byId(u.k) : d.own); if (!v) return; const M = v.body.matrixWorld, q = new THREE.Quaternion(); M.decompose(V(), q, V()); u.now = (u.now ?? u.l.clone()).lerp(u.l, .2); root.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(Y, u.y)); root.position.copy(u.now).applyMatrix4(M); if (u.under) root.position.addScaledVector(V(0, 1, 0).applyQuaternion(root.quaternion), -2 * HIP * (d.remote.avatar.legs ?? this.tall)); }
}
