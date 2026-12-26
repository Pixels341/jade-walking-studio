// What came with 2.8: the bigger country, the nearest door, the start from the plane, parachutes, the announcer, voices, and the lights of the vehicles.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 as V } from 'three';
import { DriveMap, WATER, rng } from '../src/drive/map.js';
import { Car } from '../src/drive/car.js';
import { CARS } from '../src/drive/cars.js';
import { Sound } from '../src/drive/sound.js';
import { mouthOf } from '../src/drive/talk.js';
import { BEAMS, DOORS, otherOf, picturesOf, plain, readLook } from '../src/drive/look.js';
import { LAMPS } from '../src/drive/puddle.js';
import { FIRST, PATTERNS, madeUp, readDesign } from '../src/fight/chute.js';
import { SKY, route } from '../src/fight/drop.js';
import { Announcer } from '../src/fight/announcer.js';
globalThis.location ??= { hash: '', search: '', protocol: 'file:' }; const { Drive } = await import('../src/drive/drive.js');

const map = new DriveMap(), roads = map.land.roads;
test('today there is far more country, with more roads and more mud; the other times keep the valley', () => {
  assert.ok(roads.length >= 7, String(roads.length)); assert.ok(roads.reduce((s, r) => s + r.length, 0) > 5000); const now = map.mud.pits.length, reach = map.edge(-1200, 0); assert.ok(now >= 15, String(now)); assert.ok(reach < 0);
  map.today(false); assert.ok(map.edge(-1200, 0) > 0); assert.equal(map.mud.pits.length, 3); map.today(true); assert.equal(map.mud.pits.length, now);
});
test('every road is dry, smooth enough for a car and starts and ends at another road', () => {
  for (const r of roads) { let steep = 0; r.pts.forEach((p, i) => { const y = map.terrain(p.x, p.z); assert.ok(y > WATER + .8 || r.pts[i].y > WATER + 2, `${r.id} is under water at ${p.x.toFixed()}, ${p.z.toFixed()}`); if (i) steep = Math.max(steep, Math.abs(p.y - r.pts[i - 1].y) / r.step); }); assert.ok(steep < (r.trail ? .23 : .1), r.id + ' ' + steep.toFixed(3)); for (const p of [r.pts[0], r.pts.at(-1)]) assert.ok(Math.min(map.sample(map.dist, p.x, p.z), ...roads.filter((o) => o !== r).flatMap((o) => o.pts.map((q) => Math.hypot(q.x - p.x, q.z - p.z)))) < 9, r.id + ' ends in the open'); }
});
test('a bike leans into the corner before it turns, on the side it turns to', () => {
  const spec = CARS.find((c) => c.id === 'dirtbike'); for (const side of [1, -1]) { const car = new Car(map, { x: -30, z: -20, yaw: 0 }, spec); for (let i = 0; i < 90; i++) car.step(1 / 60, { drive: 1 }); const yaw = car.yaw; let lean = 0; for (let i = 0; i < 6; i++) { car.step(1 / 60, { drive: 1, steer: side }); } lean = -car.roll * side; const turned = (car.yaw - yaw) * side; assert.ok(lean > .02, 'lean ' + lean); assert.ok(lean > turned, `${lean} against ${turned}`); for (let i = 0; i < 30; i++) car.step(1 / 60, { drive: 1, steer: side }); assert.ok((car.yaw - yaw) * side > .1); assert.ok(-car.roll * side > .3 && -car.roll * side < 1); }
});
test('F takes the nearest door, on whichever side it is', () => {
  const spec = CARS[0], at = (x, z, flags = null, theirs = null) => { const car = new Car(map, { x: 0, z: 40, yaw: 0 }, spec), me = { walk: { root: { position: new V(x, 0, z) } }, car, spec, own: { spec }, play: { mode: null }, remote: theirs ? { car: new Car(map, { x: theirs, z: 40, yaw: 0 }, spec), view: { spec }, flags: flags ?? {} } : flags ? { flags, car: { gone: true }, view: { spec } } : null }; me.doors = Drive.prototype.doors; return Drive.prototype.closest.call(me); };
  assert.equal(at(3, 40).side, 1); assert.equal(at(-3, 40).side, -1); assert.equal(at(-3, 40, { aboard: true }).side, 1); const d = at(9, 40, {}, 12); assert.equal(d.theirs, true); assert.equal(d.side, -1); assert.equal(at(9, 40, { locked: true }, 12).theirs, false); assert.equal(at(-20, 40, {}, 12).theirs, false);
});
test('a parachute design from another computer is cleaned, and computer opponents always get the same one', () => {
  for (const x of [null, 7, 'a', [], {}]) assert.deepEqual(readDesign(x), { ...FIRST, smoke: x && typeof x === 'object' ? null : FIRST.smoke });
  const d = readDesign({ shape: '../x', pattern: 'checks', a: 'red', b: '#ABCDEF', picture: 'javascript:1', size: 1e9, words: '<b>Hello</b> everybody out there', smoke: '#123456', evil: 1 }); assert.equal(d.shape, FIRST.shape); assert.equal(d.pattern, 'checks'); assert.equal(d.a, FIRST.a); assert.equal(d.b, '#abcdef'); assert.equal(d.picture, null); assert.equal(d.size, 1); assert.ok(d.words.length <= 14 && !/[<>]/.test(d.words)); assert.equal(d.smoke, null); assert.ok(!('evil' in d));
  assert.deepEqual(madeUp(rng(5)), madeUp(rng(5))); for (let i = 0; i < 40; i++) { const m = madeUp(rng(i)); assert.deepEqual(readDesign(m), m); } assert.equal(new Set(PATTERNS.map((p) => p[0])).size, PATTERNS.length);
});
test('the plane flies well above the ground, and everybody jumps between ramp and last call', () => {
  const A = { x: -20, z: 10, r: 200 }; for (let seed = 1; seed < 60; seed++) { const spots = Array.from({ length: 12 }, (_, i) => [A.x + 150 * Math.sin(i), A.z + 150 * Math.cos(i)]), all = spots.map((_, i) => ({ kind: i ? 'bot' : 'me' })), w = route(rng(seed), A, map, all, spots); assert.deepEqual(route(rng(seed), A, map, all, spots), w); for (let s = SKY.from; s < SKY.last + 160; s += 20) assert.ok(w.h - map.height(w.x + Math.sin(w.a) * s, w.z + Math.cos(w.a) * s) > 60, 'too low ' + seed); w.jumps.slice(1).forEach((t) => { const s = SKY.from + SKY.speed * t; assert.ok(s >= SKY.open && s <= SKY.last, seed + ' ' + s); }); }
});
test('the announcer says what matters most, never two at once, and never forgets who won', () => {
  globalThis.window ??= {}; window.jadeAsset = () => Promise.reject(new Error('no sound here')); const sound = { ctx: null, muted: false }, a = new Announcer(sound), kinds = () => a.said.map((s) => s[1].replace(/\d+$/, '')); a.say('ko'); assert.deepEqual(kinds(), ['ko']); a.now = { rank: 2, end: 1.2 }; a.c = { currentTime: 0 }; a.say('crate'); a.say('win'); assert.ok(kinds().includes('win') || a.next?.kind === 'win' || a.then?.kind === 'win'); a.now = null; for (let i = 0; i < 80; i++) a.update(.1); assert.ok(kinds().includes('win')); const n = a.said.length; a.on = false; assert.equal(a.say('ko'), false); assert.equal(a.said.length, n);
});
test('a voice opens the mouth, silence closes it, and an ee looks different from an oo', () => {
  const quiet = mouthOf(1e-9, 1e-9, 1e-9, 1e-9, 0); for (const v of Object.values(quiet)) assert.equal(Math.abs(v), 0); const ee = mouthOf(1, .02, .6, .05, 1), oo = mouthOf(1, .04, .001, .0001, 1), ah = mouthOf(1, 1, .03, .002, 1); assert.ok(ee.ee > oo.ee); assert.ok(oo.ou > ee.ou); assert.ok(ah.aa > .6 && ah.aa > oo.aa); for (const m of [ee, oo, ah]) for (const v of Object.values(m)) assert.ok(v >= 0 && v <= 1);
});
test('short sounds are taken apart when they end, so hundreds of shots leave nothing behind', () => {
  const s = Object.create(Sound.prototype), node = () => ({ off: 0, disconnect() { this.off++; } }), shared = [node()], group = { n: 0, nodes: shared }, all = []; for (let i = 0; i < 300; i++) { const src = node(), g = node(); s.keep(src, [g], group); all.push(src, g); } assert.equal(s.busy, 300); for (const x of all) x.onended?.(); assert.equal(s.busy, 0); assert.ok(all.every((x) => x.off === 1)); assert.equal(shared[0].off, 1);
});
test('the lights of a vehicle: every door picture can be painted, own ones are asked for, odd values are refused', () => {
  assert.deepEqual(DOORS.map((d) => d[0]).sort(), Object.keys(LAMPS).sort()); const own = '0123456789abcdef', l = readLook({ glow: '#FF2E88', glow2: 'x', beam: 'evil', shine: 99, door: own, wide: -4, pictures: [{ id: 'abcdef0123456789', at: [0, 1, 0], to: [0, 0, 1], turn: 0, size: .4 }] });
  assert.equal(l.glow, '#ff2e88'); assert.equal(l.glow2, null); assert.equal(l.beam, 'steady'); assert.equal(l.shine, 2); assert.equal(l.door, own); assert.equal(l.wide, 0); assert.deepEqual(picturesOf(l), ['abcdef0123456789', own]); assert.deepEqual(picturesOf(null), []); assert.equal(readLook({ door: '<b>' }).door, null); assert.deepEqual(readLook(plain()), plain());
  for (const glow of ['#e9e9e4', '#c4101a', '#1f5fd8', '#ff2e88', null]) assert.match(otherOf({ glow }), /^#[0-9a-f]{6}$/); assert.notEqual(otherOf({ glow: '#1f5fd8' }), '#1f5fd8'); assert.equal(new Set(BEAMS.map((b) => b[0])).size, 5);
});
