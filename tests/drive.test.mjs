import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { DriveMap, START, WATER } from '../src/drive/map.js';
import { Car } from '../src/drive/car.js';
import { Entry, SECONDS, wayRound } from '../src/drive/entry.js';
import { HOLDS, Seat } from '../src/drive/seat.js';
import { engine } from '../src/drive/dash.js';
import { engineLoop } from '../src/drive/sound.js';
import { isCode, newCode } from '../src/drive/net.js';
import { CARS } from '../src/drive/cars.js';
import { clear } from '../src/drive/flight.js';
import { readDate } from '../src/drive/cabin.js';
import { COLORS, colorName, loadPaints, readCoats } from '../src/drive/paint.js';
import { AWAY, sparkLevel, trail } from '../src/drive/timejump.js';
import { clean, fresh } from '../src/drive/controls.js';
import { FACE, SIZE, pack, unpack } from '../src/drive/remote.js';
import { POSED_BONES } from '../src/avatar.js';

const map = new DriveMap(), run = (car, seconds, input) => { for (let i = 0; i < seconds * 60; i++) car.step(1 / 60, typeof input === 'function' ? input(i / 60) : input); };

test('the road is a smooth closed loop above the water', () => {
  for (let i = 0; i < map.count; i++) { const a = map.road[i], b = map.road[(i + 1) % map.count], d = Math.hypot(a.x - b.x, a.z - b.z), rise = Math.abs(map.height(a.x, a.z) - map.height(b.x, b.z)); assert.ok(d < 3, 'gap in the road'); assert.ok(rise / d < .10, 'too steep'); assert.ok(map.height(a.x, a.z) > WATER + .5); }
});
test('the car accelerates, brakes to a stop, stays parked and reverses slowly', () => {
  const car = new Car(map, START); run(car, 2, { drive: 1 }); assert.ok(car.forward > 9 && car.forward < 20, String(car.forward)); assert.ok(car.gas > .9); run(car, .4, { drive: -1 }); assert.ok(car.brake > .8, 'brake lamps need this'); run(car, 3, { hand: 1 }); assert.ok(car.speed < .01);
  const { x, z } = car; run(car, 5, {}); assert.ok(Math.hypot(car.x - x, car.z - z) < .01, 'rolled away'); run(car, 2, { drive: -1 }); assert.ok(car.reversing && car.forward < -1 && car.forward > -11);
});
test('it parks on the steepest part of the road', () => {
  let best = 0, at = 0; for (let i = 0; i < map.count; i++) { const a = map.road[i], b = map.road[(i + 1) % map.count], g = Math.abs(map.height(a.x, a.z) - map.height(b.x, b.z)) / Math.hypot(a.x - b.x, a.z - b.z); if (g > best) { best = g; at = i; } }
  const p = map.road[at], d = map.direction(at), car = new Car(map, { x: p.x, z: p.z, yaw: Math.atan2(d.x, d.z) }); run(car, 6, {}); assert.ok(Math.hypot(car.x - p.x, car.z - p.z) < .05);
});
test('steering left turns the car to its left', () => { const car = new Car(map, START), yaw = car.yaw; run(car, 1.2, { drive: 1, steer: 1 }); assert.ok(car.yaw > yaw + .1); });
test('a zero-length frame changes nothing', () => { const car = new Car(map, START), before = JSON.stringify([car.x, car.z, car.yaw, car.roll]); car.step(0, { drive: 1, steer: 1 }); assert.equal(JSON.stringify([car.x, car.z, car.yaw, car.roll]), before); });
test('two cars push each other apart and never overlap for long', () => {
  const a = new Car(map, START), b = new Car(map, { x: START.x + 14 * Math.sin(START.yaw), z: START.z + 14 * Math.cos(START.yaw), yaw: START.yaw + 1.2 }); a.others = [b]; b.others = [a]; let worst = 99, hit = 0;
  for (let i = 0; i < 240; i++) { a.step(1 / 60, { drive: i < 120 ? 1 : 0 }); b.step(1 / 60, {}); worst = Math.min(worst, Math.hypot(a.x - b.x, a.z - b.z)); hit = Math.max(hit, a.hit); } assert.ok(hit > 1, 'no contact felt'); assert.ok(worst > 1.5, 'overlap ' + worst); assert.ok(Number.isFinite(a.x + b.x + a.yaw));
});
test('walkers are kept out of the bodywork', () => { const car = new Car(map, START), p = { x: car.x, z: car.z }; assert.ok(car.pushOut(p)); assert.ok(Math.hypot(p.x - car.x, p.z - car.z) > 1.2); assert.equal(car.pushOut({ x: car.x + 9, z: car.z }), false); });
test('the walk to the door goes round the car from any side', () => {
  for (let a = 0; a < 6.28; a += .2) { const from = [Math.cos(a) * 4.2, Math.sin(a) * 4.2], path = [from, ...wayRound(from, [CARS[0].approach.x, CARS[0].approach.z], CARS[0].half), [CARS[0].mark.x, CARS[0].mark.z]]; for (let i = 1; i < path.length; i++) for (let k = 0; k <= 40; k++) { const x = path[i - 1][0] + (path[i][0] - path[i - 1][0]) * k / 40, z = path[i - 1][1] + (path[i][1] - path[i - 1][1]) * k / 40; assert.ok(!(Math.abs(x) < 1.0 && Math.abs(z) < 2.4), `crosses the car from ${a.toFixed(1)}`); } }
});
const seated = () => Seat.prototype.steering.call({ car: CARS[0], lean: 0, push: 0, foot: 0, rear: 0 });
test('getting in is one smooth motion that ends in the driving pose with the door shut', () => {
  const e = new Entry(seated(), CARS[0], false); let last = e.sample(0, 0), open = 0;
  for (let t = 1 / 60; t <= SECONDS; t += 1 / 60) { const P = e.sample(Math.min(t, SECONDS), 0), d = Math.hypot(...P.hips.map((v, i) => v - last.hips[i])); assert.ok(d < .035, `hips jump ${d.toFixed(3)} at ${t.toFixed(2)}`); for (const s of ['left', 'right']) { const f = Math.hypot(...[0, 1, 2].map((i) => P[s][i] - last[s][i])); assert.ok(f < .075, `${s} foot jumps ${f.toFixed(3)} at ${t.toFixed(2)}`); } assert.ok(Math.abs(P.door - last.door) < .08); open = Math.max(open, P.door); last = P; }
  assert.ok(open > .8, 'door hardly opens'); const end = e.sample(SECONDS, 0), want = seated(); assert.ok(Math.abs(end.door) < 1e-6); want.hips.forEach((v, i) => assert.ok(Math.abs(v - end.hips[i]) < .004)); for (const s of ['left', 'right']) want[s].forEach((v, i) => assert.ok(Math.abs(v - end[s][i]) < .02));
});
test('both hands stay on the rim while the wheel turns', () => { for (const turn of [-1.75, -.6, 0, .6, 1.75]) for (const sign of [1, -1]) { const g = HOLDS.rim({ car: CARS[0], turn, sign }); assert.ok(Math.abs(g.p.distanceTo(new THREE.Vector3(.370, .862, .020)) - .183) < 1e-6); } });
test('engine speed follows road speed through the gears', () => { let gear = 1, rpm, top = 0; for (let v = 0; v < 70; v += .1) { [gear, rpm] = engine(v, 1, gear); assert.ok(rpm >= 780 && rpm <= 7600); top = Math.max(top, gear); } assert.ok(top >= 5); assert.equal(engine(0, 0, 1)[1], 780); });
test('the engine sound has the firing rhythm of a V8', () => {
  let s = 1; const rand = () => (s = s * 16807 % 2147483647) / 2147483647, rate = 24000, rpm = 2100, x = engineLoop(rate, rpm, 1, rand); assert.ok(x.every(Number.isFinite)); assert.ok(Math.max(...x.map(Math.abs)) < 1.2);
  const power = (f) => { let a = 0, b = 0; x.forEach((v, i) => { a += v * Math.cos(2 * Math.PI * f * i / rate); b += v * Math.sin(2 * Math.PI * f * i / rate); }); return Math.hypot(a, b); }, fire = rpm / 60 * 4; assert.ok(power(fire) > 3 * power(fire * 1.083), 'no clear firing note'); assert.ok(Math.abs(x[0] - x.at(-1)) < .35, 'click where the loop closes');
});
test('codes are exactly four digits', () => { for (let i = 0; i < 500; i++) assert.ok(isCode(newCode())); for (const c of ['123', '12345', '12a4', '', null, 1234, ' 123']) assert.equal(isCode(c), false); });
const sample = () => ({ time: 1234.5, flags: { riding: true, on: true, head: false, left: true, right: false, horn: true, reversing: false, hand: false, aboard: true, busy: false, locked: false, flying: true, gone: true, shop: true, passenger: false, back: true, hindL: true, hindR: false }, model: 1, car: { lift: 12, fold: 1, bank: -.3, nose: .1, door2: .2,  x: 12.25, z: -7.5, yaw: 1.5, vx: 3, vz: -4, steer: .2, turn: -.4, gas: .5, brake: 0, door: .75 }, root: { p: new THREE.Vector3(1, 2, 3), q: new THREE.Quaternion(0, .6, 0, .8) }, hips: new THREE.Vector3(0, .9, .1), bones: (n) => new THREE.Quaternion().setFromEuler(new THREE.Euler(POSED_BONES.indexOf(n) * .05, .3, -.8)), face: (n) => (n === 'aa' ? .5 : 0) });
test('a movement packet survives the trip', () => {
  const s = sample(), b = pack(s), r = unpack(b); assert.equal(b.byteLength, SIZE); assert.ok(SIZE < 700); assert.deepEqual(r.flags, s.flags); for (const k of Object.keys(s.car)) assert.ok(Math.abs(r.car[k] - s.car[k]) < 1e-5, k); POSED_BONES.forEach((n, i) => assert.ok(r.bones[i].angleTo(s.bones(n)) < .002, n)); assert.ok(Math.abs(r.face[FACE.indexOf('aa')] - .5) < .01);
});
test('damaged or hostile packets are refused or kept within limits', () => {
  assert.equal(unpack('text'), null); assert.equal(unpack(new ArrayBuffer(5)), null); assert.equal(unpack(new ArrayBuffer(SIZE)), null); const s = sample(); s.car.x = NaN; assert.equal(unpack(pack(s)), null); const h = sample(); h.car.x = 1e30; h.car.vx = -1e30; const r = unpack(pack(h)); assert.equal(r.car.x, 3000); assert.equal(r.car.vx, -150);
  for (let k = 0; k < 300; k++) { const u = new Uint8Array(SIZE).map(() => Math.random() * 256); u[0] = 2; u[1] = k % CARS.length; const x = unpack(u.buffer); if (x) { assert.ok(Object.values(x.car).every((v) => Number.isFinite(v) && Math.abs(v) <= 1e5)); assert.ok(x.bones.every((q) => Math.abs(q.length() - 1) < 1e-6)); } }
});

const coupe = CARS.find((c) => c.flies), flying = (at = START) => { const car = new Car(map, at, coupe); assert.ok(car.takeOff()); run(car, 3, {}); return car; };
test('only the steel car can fly; it rises, folds its wheels and hovers in place', () => { assert.equal(new Car(map, START, CARS[0]).takeOff(), false); const car = flying(); assert.equal(car.fold, 1); assert.ok(car.lift > 1 && car.lift < 2, String(car.lift)); assert.ok(Math.hypot(car.x - START.x, car.z - START.z) < .2); });
test('it climbs, reaches 88 mph and stays under the ceiling', () => { const car = flying(); run(car, 4, { rise: 1 }); assert.ok(car.lift > 20); run(car, 8, { drive: 1, steer: .25 }); assert.ok(car.speed * 2.237 > 88, String(car.speed)); run(car, 20, { rise: 1 }); assert.ok(car.high < 82); });
test('it never flies into the ground or out of the map', () => { const car = flying(); let low = 99; for (let i = 0; i < 60 * 90; i++) { car.step(1 / 60, { drive: 1, steer: Math.sin(i / 260) * .5, rise: i % 900 < 200 ? -1 : 0 }); low = Math.min(low, car.y - map.height(car.x, car.z)); assert.ok(!map.outside(car.x, car.z)); } assert.ok(low > .1, String(low)); });
test('it lands softly on open ground and drives on', () => { const car = flying(); run(car, 2, { rise: 1 }); car.land(); run(car, 14, {}); assert.equal(car.airborne, false); assert.equal(car.fold, 0); assert.ok(Math.abs(car.y - car.floor) < 1e-6); run(car, 2, { drive: 1 }); assert.ok(car.forward > 5); });
test('it waits above water instead of landing', () => { const car = new Car(map, { x: 66, z: 6, yaw: 0 }, coupe); car.takeOff(); run(car, 3, {}); car.land(); run(car, 12, {}); assert.equal(clear(car), false); assert.ok(car.lift > 2.5 && car.airborne); });
test('keypad dates are read strictly', () => { assert.equal(new Date(readDate('072019692017')).toISOString(), '1969-07-20T20:17:00.000Z'); assert.ok(readDate('02292024')); for (const t of ['02292023', '13011999', '0101', '010119992460', '', '04311999']) assert.equal(readDate(t), null, t); });
test('switch states from another computer are cleaned', () => { const a = clean({ volume: 9, station: -4, dest: Infinity, typed: '12<b>', evil: 1, radio: NaN }, coupe); assert.equal(a.volume, 1); assert.equal(a.station, 0); assert.equal(a.typed, '12'); assert.equal(a.evil, undefined); assert.equal(a.dest, fresh(coupe).dest); assert.equal(a.radio, 0); assert.deepEqual(clean(null, coupe), fresh(coupe)); });
test('a car that ends up in the lake or at the edge can always drive out again', () => {
  let stuck = 0, wet = 0; for (const spec of CARS.filter((c) => !c.copter)) for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, car = new Car(map, { x: 66 + 60 * Math.cos(a), z: 6 + 60 * Math.sin(a), yaw: a + Math.PI }, spec); if (map.blocked(car.x, car.z)) continue; run(car, 9, (t) => ({ drive: 1, steer: Math.sin(t * 2 + k) })); for (const p of [spec.half[1] - .22, 0]) assert.ok(map.beyond(...car.at(0, p)) < 1.5, 'drove into the lake'); if (map.beyond(...car.at(0, spec.half[1] - .22)) > -.4) wet++; const { x, z } = car; let best = 0; for (const drive of [-1, 1]) for (let i = 0; i < 25; i++) { run(car, .1, { drive }); best = Math.max(best, Math.hypot(car.x - x, car.z - z)); } if (best < 1) stuck++; }
  assert.ok(wet > 5, 'the shore was not reached ' + wet); assert.equal(stuck, 0, 'stuck ' + stuck);
});
test('colours are remembered per car, and only real colours are accepted', () => {
  assert.deepEqual(loadPaints('{"coupe":"#0F3FA6","roadster":"original","convertible":"red","x":"#000000"}'), { coupe: '#0f3fa6', roadster: 'original' }); for (const t of ['', 'null', '[]', '{', '7']) assert.deepEqual(loadPaints(t), {});
  const nine = (...a) => [...a, ...CARS.slice(a.length).map(() => null)]; assert.deepEqual(readCoats(nine(null, '#a80d14', '#0A0B0D')), nine(null, '#a80d14', '#0A0B0D')); for (const c of [null, [], nine('#fff'), [null, null], nine(null, null, 'url(x)'), nine({}), [...nine(), null], 'abc']) assert.equal(readCoats(c), null); assert.equal(colorName('original'), 'Original'); assert.equal(colorName(COLORS[3][1]), 'Red'); assert.equal(colorName('#123456'), 'Your own color');
});
test('sparks start at 83 mph and are strongest at 88', () => { assert.equal(sparkLevel(82.9), 0); assert.ok(sparkLevel(83) > .3); assert.ok(sparkLevel(86) > sparkLevel(84)); assert.equal(sparkLevel(88), 1); assert.equal(sparkLevel(120), 1); assert.equal(AWAY, 10); });
test('the steel car reaches 88 on a straight, and the charge takes two to four seconds', () => {
  const flat = Object.create(map); Object.assign(flat, { height: () => 0, paved: () => 1, near: () => [], beyond: () => -9, terrain: () => 0, outside: () => false }); for (const air of [false, true]) { const car = new Car(flat, { x: 0, z: 0, yaw: 0 }, coupe); if (air) { car.takeOff(); run(car, 3, {}); } let a = 0, b = 0; for (let t = 0; t < 40 && !b; t += 1 / 60) { car.step(1 / 60, { drive: 1, build: true }); const m = car.speed * 2.23694; if (m >= 83) a ||= t; if (m >= 88) b = t; } assert.ok(b && b < 12, 'too slow ' + b); assert.ok(b - a > 2 && b - a < 4, String(b - a)); }
});
test('a car that has jumped stays away, touches nothing and comes back where it left', () => {
  const car = new Car(map, START, coupe), other = new Car(map, { ...START, yaw: 0 }); car.vx = 30; car.vz = 20; car.others = [other]; other.others = [car]; const { x, z } = car; car.vanish(); run(car, 3, { drive: 1 }); run(other, 1, {}); assert.deepEqual([car.x, car.z, car.speed], [x, z, 0]); assert.equal(car.pushOut({ x, z }), false); assert.ok(Math.hypot(other.x - x, other.z - z) < .01, 'pushed by a car that is not there'); car.arrive(); assert.equal(car.gone, false); assert.ok(Math.abs(car.vx - 24) < 1e-9 && Math.abs(car.vz - 16) < 1e-9); car.vanish(); car.reset(); assert.equal(car.gone, false);
});
test('the fire burns in two straight lines where the wheels were', () => {
  const car = new Car(map, START, coupe), p = trail(map, car), s = Math.sin(car.yaw), c = Math.cos(car.yaw); assert.ok(p.length > 120); for (const o of p) { const dx = o.x - car.x, dz = o.z - car.z; assert.ok(Math.abs(Math.abs(dx * c - dz * s) - coupe.track) < 1e-6, 'not straight'); assert.ok(Math.abs(o.y - map.height(o.x, o.z)) < 1e-9); }
  const sky = new Car(map, START, coupe); sky.takeOff(); run(sky, 3, { rise: 1 }); assert.ok(trail(map, sky).every((o) => o.y >= sky.y)); const shore = new Car(map, { x: 66, z: 6, yaw: 0 }, coupe); assert.equal(trail(map, shore).length, 0, 'fire on the lake');
});
