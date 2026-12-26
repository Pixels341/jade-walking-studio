// What flies by itself and can be hooked onto: a plane and a helicopter that go round over the country of today, and the flying cars and the train of the future.
// Plane and helicopter are where the clock says they are, so two players see them in the same place.
import * as THREE from 'three';
import { Plane } from '../fight/plane.js';
import { Rush } from '../fight/drop.js';
import { Car } from '../drive/car.js';
import { CarView } from '../drive/carview.js';
import { WATER } from '../drive/map.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { PI, sin, cos, abs, max, min, floor, hypot } = Math, TAU = 2 * PI;
/** Circles over the country: middle, radius, metres a second, metres above the hills, from where they start, which way round. */
export const WAYS = { plane: { x: -24, z: 560, R: 560, v: 36, high: 64, a: PI * 1.1, way: 1 }, copter: { x: 176, z: 24, R: 200, v: 15, high: 34, a: PI * .72, way: -1 } };
/** One of those circles as a function of time. */
export class Round {
  constructor(map, w) {
    this.w = w; const N = this.N = 80, raw = Array.from({ length: N }, (_, i) => { const a = i / N * TAU; let h = WATER; for (const r of [-40, 0, 40]) h = max(h, map.height(w.x + cos(a) * (w.R + r), w.z + sin(a) * (w.R + r))); return h; }); let q = raw.map((_, i) => max(...[-3, -2, -1, 0, 1, 2, 3].map((k) => raw[(i + k + N) % N]))); for (let n = 0; n < 14; n++) q = q.map((v, i) => (q[(i + N - 1) % N] + 2 * v + q[(i + 1) % N]) / 4); this.h = q.map((v) => v + w.high);
  }
  /** t in seconds: { p, yaw, bank, climb } */
  at(t) {
    const { w, h, N } = this, a = ((w.a + w.way * w.v / w.R * t) % TAU + TAU) % TAU, f = a / TAU * N, i = floor(f), u = f - i, g = (k) => h[((i + k) % N + N) % N], [p0, p1, p2, p3] = [g(-1), g(0), g(1), g(2)], y = p1 + .5 * u * (p2 - p0 + u * (2 * p0 - 5 * p1 + 4 * p2 - p3 + u * (3 * (p1 - p2) + p3 - p0))), slope = (p2 - p1) / (TAU * w.R / N) * w.way;
    return { p: V(w.x + cos(a) * w.R, y, w.z + sin(a) * w.R), yaw: Math.atan2(-sin(a) * w.way, cos(a) * w.way), bank: Math.atan(w.v * w.v / 9.81 / w.R) * w.way, climb: slope };
  }
}
// boxes a line can meet, in the plane's own frame: x, y, z from and to
const HULL = [[-1.55, 1.55, -1.52, 1.72, -5, 8], [-1.0, 1.0, -.4, 1.8, -8.4, -5], [-.6, .6, .7, 1.85, -11, -8.4], [-13.2, 13.2, 1.72, 2.12, -.5, 1.8], [3.7, 4.9, .96, 2.24, -1.5, 4], [-4.9, -3.7, .96, 2.24, -1.5, 4], [-.12, .12, 1.8, 5.6, -11, -7.4], [-4.6, 4.6, 1.9, 2.1, -11, -9.4], [-1.95, 1.95, -1.62, -.75, -1.6, 1.7]];
const flat = (x0, x1, z0, z1, y) => ({ x0, x1, z0, z1, y: typeof y === 'number' ? () => y : y }), WING = (x) => 1.60 + .038 * abs(x);
const PLANE = { id: 'plane', half: [1.6, 9], boxes: HULL, under: (q) => (abs(q.x) < 2.4 ? flat(-.75, .75, -3.1, 5.4, -1.52) : q.x > 0 ? flat(5.3, 11.6, .35, 1.35, WING) : flat(-11.6, -5.3, .35, 1.35, WING)), top: (q) => (abs(q.x) < 2 ? V(0, 1.72, min(5.5, max(2.6, q.z))) : V(max(-11, min(11, q.x)), 1.98 + .02 * abs(q.x), .7)) };
const FLYER = { id: 'flyer', half: [1, 2.5], boxes: [[-1, 1, .15, .95, -2.5, 2.6], [-.76, .76, .9, 1.42, -1.45, 1.4]], under: () => flat(-.65, .65, -1.6, 1.8, .15), top: () => V(0, 1.42, -.2) };
const TRAIN = { id: 'train', half: [1.3, 4.9], boxes: [[-1.25, 1.25, .3, 2.75, -4.8, 4.8]], under: () => null, top: (q) => V(0, 2.76, max(-3.4, min(3.4, q.z))) };
/** Where a line meets the outside of a box: [distance, axis, side] or null. */
export function box(f, w, [x0, x1, y0, y1, z0, z1], far) { let a = 0, b = far, n = 1, s = 1; for (const [i, p, d, lo, hi] of [[0, f.x, w.x, x0, x1], [1, f.y, w.y, y0, y1], [2, f.z, w.z, z0, z1]]) { if (abs(d) < 1e-9) { if (p < lo || p > hi) return null; continue; } const t0 = (lo - p) / d, t1 = (hi - p) / d, near = min(t0, t1); if (near > a) { a = near; n = i; s = d > 0 ? -1 : 1; } b = min(b, max(t0, t1)); } return a > 0 && a < b ? [a, n, s] : null; }

export class Traffic {
  constructor(air) { this.air = air; this.d = air.d; this.fleet = new Map(); this.gone = 0; }
  /** The clock both players share. */
  get clock() { return (performance.timeOrigin + performance.now() + (this.d.net?.skew ?? 0)) / 1000; }
  get here() { const d = this.d; return d.active && !!d.map?.wide && !d.map.course && !d.play.mode && (d.world?.era ?? 'now') === 'now'; }
  /** Made in the dark, before anybody sees the country. */
  make() { const { d } = this; if (this.plane || !d.map?.wide) return; const body = new Plane(d.stage.scene), v = { id: 'plane', spec: PLANE, root: body.root, body: body.root }; this.plane = { body, view: v, way: new Round(d.map, WAYS.plane) }; body.root.visible = false; this.hum = new Rush(d.sound); }
  /** The helicopter comes later, while you are already playing. */
  async call() {
    const { d } = this; if (this.copter || this.job) return; this.job = true; try { const source = await d.source('copter'), view = new CarView(source.scene.clone(true), d.map, { spec: source.spec, live: true, soiled: true }); view.lamps(false); view.root.visible = false; view.paint('#f2c230', null, d.garage.pics); view.dark(); await view.parts.job; d.stage.scene.add(view.root); view.id = 'copter'; await d.stage.compiled({ traverse: (f) => { view.root.traverse(f); view.puffs.points.traverse(f); } }, false, null, true); this.copter = { view, car: new Car(d.map, { x: 0, z: 0, yaw: 0 }, view.spec), way: new Round(d.map, WAYS.copter) }; } catch (e) { console.error(e); } finally { this.job = false; }
  }
  is(view) { return !!view && (view === this.plane?.view || view === this.copter?.view || !!view.fleet); }
  byId(id) { return id === 'plane' ? this.plane?.view : id === 'copter' ? this.copter?.view : null; }
  views() { return [this.plane?.view, this.copter?.view, ...[...this.fleet.values()].filter((v) => v.used)].filter((v) => v?.root.visible); }
  /** Somebody flies away with the helicopter: a new one comes some minutes later. */
  taken() { const c = this.copter; this.copter = null; this.gone = this.d.time + 200; return c; }
  drop() { const c = this.taken(); if (!c) return; c.view.root.visible = false; c.view.root.removeFromParent(); c.view.dispose(); }
  /** Before anybody hangs on: everything goes to where it is now. */
  update(dt) {
    const { d } = this, { here } = this, t = this.clock, cam = d.stage.camera.position; if (this.plane) { const { body, way } = this.plane; if (here) { const s = way.at(t); body.update(dt, { p: s.p, yaw: s.yaw, bank: s.bank, time: d.time }); body.root.rotation.x = -Math.atan(s.climb); body.root.updateMatrixWorld(true); this.plane.speed = way.w.v; } else body.root.visible = false; const far = here ? body.root.position.distanceTo(cam) : 1e4; if (far < 420) { this.humming = true; this.hum.update(dt, { engine: far * .55, wind: 0 }); } else if (this.humming) { this.humming = false; this.hum.stop(); } }
    if (here && !this.copter && !this.job && d.time > this.gone && d.state === 'foot' && !d.loading && (this.wait = (this.wait ?? 0) + dt) > 9) { this.wait = 0; this.call(); }
    const h = this.copter; if (h) { const v = h.view; v.root.visible = here; if (here) { const c = h.car, s = h.way.at(t), f = d.map.height(s.p.x, s.p.z), { w } = h.way; Object.assign(c, { x: s.p.x, z: s.p.z, yaw: s.yaw, vx: sin(s.yaw) * w.v, vz: cos(s.yaw) * w.v, high: s.p.y, lift: max(.01, s.p.y - f), flying: true, rotor: 1, bank: s.bank + .015 * sin(t * .9), nose: .07 + .01 * sin(t * .7), turn: -w.way * .1, gas: .35, brake: 0, slip: 0 }); c.settle(); v.place(c, dt); v.rotor?.update(dt, c, true, { night: d.night ?? 0, time: d.time, camera: d.stage.camera }); v.root.updateMatrixWorld(true); } this.sing(here, h); }
    this.future(dt);
  }
  sing(here, h) { const { sound } = this.d, far = here ? h.view.root.position.distanceTo(this.d.stage.camera.position) : 1e4; if (!sound.ctx) return; if (far > 420) { if (this.voice) { this.voice.stop(); this.voice = null; } return; } this.voice ??= sound.voice(false, 'copter'); const q = h.view.root.position.clone().sub(this.d.stage.camera.position), right = V(1, 0, 0).applyQuaternion(this.d.stage.camera.quaternion); this.voice.update({ rpm: 900, gas: .3, on: true, speed: 0, slip: 0, brake: 0, horn: false, paved: 1, fold: 0, lift: 9, gone: false, distance: far, pan: far > 1 ? q.dot(right) / far * .7 : 0 }); }
  /** The flying cars and the train of the future: one of them only becomes something to hold on to when it is hooked. */
  crowds() { const w = this.d.world, root = w?.eras?.get?.(w.era)?.root; if (!root?.visible) return []; if (this.of !== root) { for (const v of this.fleet.values()) v.root.visible = false; this.fleet.clear(); this.of = root; this.crowd = []; root.traverse((o) => { if (o.isInstancedMesh && (o.name === 'Flying cars' || o.name === 'Train') && !this.crowd.some((c) => c[0].instanceMatrix === o.instanceMatrix || (o.name === 'Train' && c[0].name === 'Train'))) this.crowd.push([o, o.name === 'Train' ? TRAIN : FLYER]); }); } return this.crowd; }
  future(dt) { if (!this.fleet.size) return; const { air } = this; for (const v of this.fleet.values()) { v.used = air.at?.view === v || air.hook?.view === v; if (!v.used) { v.was = null; continue; } this.pick(v, dt); } }
  /** Where it will be drawn in this picture: it moves on by one step after we look. */
  pick(v, dt) { const M = v.body.matrixWorld; v.mesh.getMatrixAt(v.i, M); M.premultiply(v.mesh.matrixWorld); const e = M.elements, raw = V(e[12], e[13], e[14]); v.root.visible = hypot(e[0], e[1], e[2]) > .2 && v.mesh.parent?.visible !== false; if (v.was && v.last > 0) { const go = raw.clone().sub(v.was).divideScalar(v.last); if (go.length() < 120) M.setPosition(raw.clone().addScaledVector(go, dt)); } v.was = raw; v.last = dt; }
  /** For bullets and the hook. */
  cast(from, dir, take, far = 900) {
    const at = (view, spec, M, more) => { const c = V().setFromMatrixPosition(M).sub(from), r = spec.id === 'plane' ? 17 : spec.half[1] * 2, along = c.dot(dir); if (along < -r || c.lengthSq() - along * along > r * r) return; const inv = M.clone().invert(), f = from.clone().applyMatrix4(inv), w = dir.clone().transformDirection(inv); let best = null; for (const b of spec.boxes) { const h = box(f, w, b, far); if (h && (!best || h[0] < best[0])) best = h; } if (best) { const p = f.clone().addScaledVector(w, best[0]).applyMatrix4(M); take(p.distanceTo(from), () => ({ point: p, normal: V(best[1] === 0 ? best[2] : 0, best[1] === 1 ? best[2] : 0, best[1] === 2 ? best[2] : 0).transformDirection(M), kind: 'metal', view: view ?? more() })); } };
    if (this.plane?.view.root.visible) at(this.plane.view, PLANE, this.plane.view.body.matrixWorld); const h = this.copter; if (h?.view.root.visible) { this.d.armed.hits.shell(h.view, from, dir, far, (t, make) => take(t, () => ({ ...make(), view: h.view }))); }
    const M = new THREE.Matrix4(); for (const [mesh, spec] of this.crowds()) for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, M); if (abs(M.elements[0]) + abs(M.elements[1]) + abs(M.elements[2]) < .2) continue; const X = M.clone(); at(null, spec, X, () => { const id = spec.id + i; let v = this.fleet.get(id); if (!v) this.fleet.set(id, v = { id, fleet: true, spec, mesh, i, root: { visible: true, parent: mesh }, body: { matrixWorld: X.clone() } }); if (!v.used) v.body.matrixWorld.copy(X); return v; }); }
  }
}
