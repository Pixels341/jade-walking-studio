// The gold car that drives itself: finds its way, keeps to its lane, stops where it should and goes round what is in the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DriveMap, START } from '../src/drive/map.js';
import { Car } from '../src/drive/car.js';
import { carById } from '../src/drive/cars.js';
import { Chauffeur, across } from '../src/drive/chauffeur.js';

const map = new DriveMap(), spec = carById('pod');
/** Drives until it is there. Gives how it went. */
function trip(to, from = START, things = [], most = 900) {
  const car = new Car(map, from, spec), c = new Chauffeur(map), length = c.go(to.x, to.z, car, things); assert.ok(length > 0, 'no way found'); let t = 0, word = null, off = 0, side = 0, fast = 0, stops = 0; const waits = [];
  while (t < most) { const i = c.think(1 / 60, car, things); if (c.word === 'wait') waits.push(t); if (c.word === 'there' || c.word === 'lost') { word = c.word; break; } car.step(1 / 60, i); t += 1 / 60; fast = Math.max(fast, car.speed); side = Math.max(side, Math.abs(car.side)); if (map.asphalt(car.x, car.z) > 6.4) off += 1 / 60; if (car.hit > 1) stops++; }
  return { car, t, word, off, side, fast, length, hits: stops, waits, left: c.left };
}
const roads = map.wide.roads, on = (id, f) => { const P = roads.find((r) => r.id === id).pts; return P[Math.round((P.length - 1) * f)]; };
test('it drives from the car park to far places on the map and stops there', () => {
  for (const [id, f] of [['coast', .5], ['east', .6], ['valley', .5]]) { const to = on(id, f), r = trip(to); assert.equal(r.word, 'there', `${id}: ${JSON.stringify({ ...r, car: 0 })}`); const d = Math.hypot(r.car.x - to.x, r.car.z - to.z); assert.ok(d < 6, `${id}: stopped ${d.toFixed(1)} m away`); assert.ok(r.hits === 0, `${id}: hit something`); assert.ok(r.off < 9, `${id}: ${r.off.toFixed(1)} s off the road`); assert.ok(r.side < 5.5, `${id}: too fast round a bend, ${r.side.toFixed(1)}`); assert.ok(r.fast > 15 && r.fast < 25, String(r.fast)); assert.ok(map.asphalt(r.car.x, r.car.z) < 5, 'not at the side of the road'); }
});
test('it keeps to the right', () => { const to = on('coast', .55), car = new Car(map, { x: on('coast', .45).x, z: on('coast', .45).z, yaw: 0 }, spec), c = new Chauffeur(map); c.go(to.x, to.z, car); let right = 0, n = 0; for (let t = 0; t < 60 && c.path; t += 1 / 60) { car.step(1 / 60, c.think(1 / 60, car)); const w = map.wide.closest(car.x, car.z), p = w.road.pts[w.i], s = (car.x - p.x) * Math.cos(car.yaw) - (car.z - p.z) * Math.sin(car.yaw); if (t > 9 && car.speed > 6) { n++; if (s < -1.2 && s > -4) right++; } } assert.ok(n > 200 && right / n > .95, `${right} of ${n}`); });
test('it comes back to the car park and to a viewpoint', () => { const pad = map.wide.pads[1], a = trip(pad); assert.equal(a.word, 'there'); assert.ok(Math.hypot(a.car.x - pad.x, a.car.z - pad.z) < 4); const b = trip({ x: -30, z: 0 }, { x: a.car.x, z: a.car.z, yaw: a.car.yaw }); assert.equal(b.word, 'there', JSON.stringify({ ...b, car: 0 })); assert.ok(Math.hypot(b.car.x + 30, b.car.z) < 4, `${b.car.x} ${b.car.z}`); assert.equal(a.hits + b.hits, 0); });
test('it turns round when the place lies behind it', () => { const p = on('coast', .5), q = on('coast', .47), r0 = on('coast', .505), yaw = Math.atan2(r0.x - p.x, r0.z - p.z), r = trip(q, { x: p.x, z: p.z, yaw }); assert.equal(r.word, 'there', JSON.stringify({ ...r, car: 0 })); assert.ok(Math.hypot(r.car.x - q.x, r.car.z - q.z) < 6); });
test('it waits for a parked car in its lane and then goes round it', () => { const P = roads.find((r) => r.id === 'coast').pts, a = Math.round(P.length * .5), p = P[a], q = P[a + 1], l = Math.hypot(q.x - p.x, q.z - p.z), k = P[a + 14], k2 = P[a + 15], l2 = Math.hypot(k2.x - k.x, k2.z - k.z), thing = { x: k.x - (k2.z - k.z) / l2 * 2.4, z: k.z + (k2.x - k.x) / l2 * 2.4, r: 1.6, vx: 0, vz: 0 }, r = trip(P[a + 45], { x: p.x - (q.z - p.z) / l * 2.4, z: p.z + (q.x - p.x) / l * 2.4, yaw: Math.atan2(q.x - p.x, q.z - p.z) }, [thing]); assert.equal(r.word, 'there', JSON.stringify({ ...r, car: 0 })); assert.ok(r.waits.length >= 1, 'did not stop first'); assert.ok(r.t < 70, String(r.t)); });
test('a way across the ground goes round what stands there', () => { const way = across(map, { x: -30, z: -10 }, { x: -30, z: 12 }, [{ x: -30, z: 1, r: 2 }]); assert.ok(way); assert.ok(way.every((p) => Math.hypot(p.x + 30, p.z - 1) > 2.6)); });
