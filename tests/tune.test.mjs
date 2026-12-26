// What each vehicle can do and how it is adjusted, the paint shop's camera, license plates and shift knobs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CARS, carById } from '../src/drive/cars.js';
import { Car } from '../src/drive/car.js';
import { DriveMap, START } from '../src/drive/map.js';
import { DIALS, WHEELS_DRIVEN, feelOf, loadTunes, matched, measure, range, readTune, saveTune } from '../src/drive/tune.js';
import { Gaze, closeUp, facing, seen } from '../src/drive/gaze.js';
import { LONG, PLATES, plateGround, plateInk, readPlate } from '../src/drive/plates.js';
import { plain, readLook, isPlain } from '../src/drive/look.js';
import { SLOTS } from '../src/drive/parts.js';

const M = Object.fromEntries(CARS.map((c) => [c.id, measure(c.feel)])), map = new DriveMap(), car = (id, tune) => { const spec = carById(id), c = new Car(map, START, spec); if (tune) c.tuned = feelOf(spec, tune); return c; };
const wide = Object.create(map); Object.assign(wide, { height: () => 0, paved: () => 1, near: () => [], beyond: () => -9, terrain: () => 0, blocked: () => false, inside: () => false });
const flat = (id, tune) => { const spec = carById(id), c = new Car(wide, { x: 0, z: 0, yaw: 0 }, spec); if (tune) c.tuned = feelOf(spec, tune); return c; };

test('every vehicle has numbers of its own, and they add up', () => {
  const all = new Set(CARS.map((c) => JSON.stringify(c.stats))); assert.equal(all.size, CARS.length, 'two vehicles share their numbers');
  for (const c of CARS) { const m = M[c.id]; for (const d of DIALS) { const [a, b] = range(c, d); assert.ok(c.stats[d.id] >= a && c.stats[d.id] <= b, `${c.id} ${d.id}`); } assert.ok(WHEELS_DRIVEN.some(([id]) => id === c.stats.drive)); assert.ok(Math.abs(m.top - c.stats.top) < 4, `${c.id} top ${m.top}`); assert.ok(Math.abs(m.stop - c.stats.stop) < c.stats.stop * .05, `${c.id} stop ${m.stop}`); }
});
test('the numbers fit the kind of car', () => {
  const zero = (id) => M[id].zero; assert.ok(zero('fastback') < zero('sedan') && zero('sedan') < zero('gt') && zero('gt') < zero('burgundy') && zero('burgundy') < zero('fins') + 2); assert.ok(M.fastback.top > 155); assert.ok(M.fins.stop > M.fastback.stop * 1.4); assert.ok(M.fins.side < .75 && M.fastback.side > .95);
  assert.ok(carById('fins').stats.firm < carById('fastback').stats.firm); assert.ok(carById('dirtbike').stats.lb < 500); assert.ok(zero('muscle') < 5 && M.muscle.top > 160 && M.muscle.top < 200 && M.muscle.side > .88, 'the yellow coupe is a quick modern car'); assert.ok(carById('muscle').stats.lb > 3300); assert.ok(M.coupe.top > 100, 'the steel car has to pass 88 mph');
});
test('on the road they really do that', () => {
  for (const id of ['fastback', 'fins', 'sedan', 'coupe']) { const c = flat(id); let t = 0; for (; t < 30 && c.forward < 26.82; t += 1 / 60) c.step(1 / 60, { drive: 1 }); assert.ok(Math.abs(t - M[id].zero) < .6, `${id} ${t.toFixed(1)} s, on paper ${M[id].zero.toFixed(1)}`); const z = c.z; for (let i = 0; i < 900 && c.forward > .1; i++) c.step(1 / 60, { drive: -1 }); const feet = (c.z - z) / .3048; assert.ok(Math.abs(feet - M[id].stop) < M[id].stop * .15, `${id} stops in ${feet.toFixed(0)} ft, on paper ${M[id].stop.toFixed(0)}`); }
});
test('moving a dial changes the car, and only in that direction', () => {
  const base = measure(feelOf(carById('gt'))), m = (t) => measure(feelOf(carById('gt'), t)); assert.ok(m({ hp: 600 }).zero < base.zero - 1); assert.ok(m({ hp: 60 }).zero === null || m({ hp: 60 }).zero > base.zero + 3); assert.ok(m({ stop: 90 }).stop < base.stop - 20); assert.ok(m({ grip: 1.4 }).side > base.side + .3); assert.ok(m({ lb: 6000 }).zero > base.zero + 1); assert.ok(m({ top: 200, hp: 700 }).top > 190); assert.ok(m({ drive: 'all', hp: 600 }).zero < m({ drive: 'front', hp: 600 }).zero);
  const a = flat('gt'), b = flat('gt', { hp: 600 }); for (let i = 0; i < 240; i++) { a.step(1 / 60, { drive: 1 }); b.step(1 / 60, { drive: 1 }); } assert.ok(b.forward > a.forward + 5);
});
test('the widest settings never break the driving', () => {
  for (const spec of CARS) for (const end of [0, 1]) for (const drive of ['rear', 'front', 'all']) { const c = flat(spec.id, { ...Object.fromEntries(DIALS.map((d) => [d.id, range(spec, d)[end]])), drive }); for (let i = 0; i < 900; i++) c.step(1 / 60, { drive: i < 500 ? 1 : -1, steer: Math.sin(i / 40) }); for (const n of ['x', 'z', 'yaw', 'vx', 'vz', 'roll', 'pitch', 'bump', 'steer']) assert.ok(Number.isFinite(c[n]), `${spec.id} ${n}`); assert.ok(Math.abs(c.roll) < .5 && Math.abs(c.pitch) < .5, `${spec.id} ${end} rolls ${c.roll} ${c.pitch}`); }
});
test('only sound changes are kept, each car on its own', () => {
  const gt = carById('gt'); for (const x of [null, 5, 'a', [], {}, { hp: 'NaN' }, { hp: NaN }, { drive: 'up' }, { ...gt.stats }]) assert.equal(readTune(gt, x), null); assert.deepEqual(readTune(gt, { hp: 1e9, grip: -4, x: 3 }), { hp: range(gt, DIALS[0])[1], grip: .4 });
  const box = new Map(); globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) }; assert.ok(saveTune(CARS, gt, { hp: 333 })); assert.ok(saveTune(CARS, carById('fins'), { lb: 4000 })); assert.deepEqual(loadTunes(CARS), { gt: { hp: 333 }, fins: { lb: 4000 } }); assert.ok(saveTune(CARS, gt, null)); assert.deepEqual(loadTunes(CARS), { fins: { lb: 4000 } }); assert.deepEqual(loadTunes(CARS, 'junk'), {}); delete globalThis.localStorage;
  const F = matched(carById('fins').feel, carById('fastback').feel); assert.ok(measure(F).zero < M.fins.zero - 3); assert.equal(F.roll, carById('fins').feel.roll);
});
test('the shop camera gets there, smoothly and never through the car', () => {
  const half = [.95, 2.4], at = [{ p: [3, 1.6, 4.4], t: [0, .6, 0], wide: 1 }, { p: [0, .9, 3.4], t: [0, .55, 2.3], wide: .3 }, { p: [0, 1.0, -3.6], t: [0, .8, -2.3], wide: .3 }, { p: [2.4, .7, 1.4], t: [.8, .35, 1.4], wide: .4 }];
  for (const a of at) for (const b of at) { if (a === b) continue; const g = new Gaze(); g.go(a, b, half); let was = a.p, v0 = 0, t = 0, r; for (; t < 10; t += 1 / 60) { r = g.step(1 / 60); const v = Math.hypot(...r.p.map((q, i) => q - was[i])) * 60; assert.ok(v < 9, 'too fast ' + v); assert.ok(Math.abs(v - v0) < .9, 'a jolt ' + (v - v0)); assert.ok(!(Math.abs(r.p[0]) < half[0] && Math.abs(r.p[2]) < half[1] && r.p[1] < 1.3), 'through the car'); was = r.p; v0 = v; if (r.done) break; } assert.ok(r.done && t < 8, 'never arrives'); assert.ok(Math.hypot(...r.p.map((q, i) => q - b.p[i])) < .02); }
  const p = closeUp([0, 1, -2.2], .5, [0, .3, -1]); assert.ok(p && JSON.stringify(p).indexOf('null') < 0); assert.equal(facing([.8, .4, 1], [1, 0, 0]).length, 3); assert.equal(typeof seen, 'function');
});
test('a license plate keeps only what fits on it', () => {
  assert.equal(readPlate(null), null); assert.equal(readPlate({ style: 'nope' }), null); assert.equal(new Set(PLATES.map((p) => p[0])).size, PLATES.length); const p = readPlate({ style: 'classic', text: 'abcdefghijklmnop', top: 'x'.repeat(99), foot: 'y'.repeat(99), ink: 'url(x)', ground: '#ABCDEF' }); assert.equal(p.text, 'ABCDEFGH'); assert.equal(p.top.length, LONG.top); assert.equal(p.foot.length, LONG.foot); assert.equal(p.ink, null); assert.equal(p.ground, '#abcdef'); assert.deepEqual(readPlate(JSON.parse(JSON.stringify(p))), p);
  for (const [id] of PLATES) { assert.match(plateInk({ style: id }), /^#/); assert.match(plateGround({ style: id }), /^#/); } const l = readLook({ ...plain(), plate: { style: 'sunset', text: 'jade' }, knob: '#FF0000' }); assert.equal(l.plate.text, 'JADE'); assert.equal(l.knob, '#ff0000'); assert.ok(!isPlain(l)); assert.equal(readLook({}).plate, null);
});
test('every shift knob has a shape for every car', () => {
  const slot = SLOTS.find((s) => s.id === 'shifter'); assert.equal(slot.options.length, 16); assert.equal(new Set(slot.options.map((o) => o[0])).size, 16); for (const c of CARS.filter((q) => !q.saddle && !q.auto && !q.copter)) { assert.ok(c.knob && c.knob.at.length === 3 && c.knob.h > .02, c.id); assert.ok(Math.abs(c.knob.at[0]) < .6 && c.knob.at[1] > .3 && c.knob.at[1] < 1.2, c.id); } assert.ok(CARS.filter((q) => q.saddle).every((q) => !q.knob)); assert.ok(THREE.REVISION);
});
