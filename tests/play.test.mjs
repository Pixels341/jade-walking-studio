// Jumping, mud, bullets, the race and the battle: everything that can be checked with numbers alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { Vector3 as V } from 'three';
import { Jump, STAND } from '../src/jump.js';
import { CARS } from '../src/drive/cars.js';
import { Car } from '../src/drive/car.js';
import { DriveMap } from '../src/drive/map.js';
import { PITS } from '../src/drive/mud.js';
import { Course, HALF } from '../src/race/course.js';
import { LEVELS, Lap, Pilot, clockText, order } from '../src/race/pilot.js';
import { plan, zoneAt } from '../src/fight/ground.js';
import { capsule } from '../src/guns/hits.js';
import { MINE, harmAt } from '../src/guns/mines.js';
import { GUNS, Hold } from '../src/guns/hold.js';
import { KEYS } from '../src/menu/keys.js';

const fly = (run, load) => { const j = new Jump(() => []); assert.ok(j.start(run, 0, load)); let top = 0, t = 0, left = 0, landed = 0; while (j.on && t < 4) { top = Math.max(top, j.step(1 / 120)); left += j.left; landed += j.landed; t += 1 / 120; } assert.equal(left, 1); assert.equal(landed, 1); return top; };
test('a jump leaves the ground once, comes down once, and mud makes it lower', () => {
  const clean = fly(0, 0), muddy = fly(0, 1); assert.ok(Math.abs(clean - STAND.speed ** 2 / 19.62) < .01, String(clean)); assert.ok(clean > .4 && clean < .6); assert.ok(muddy < clean * .75, `${muddy} against ${clean}`); assert.ok(fly(1, 0) > clean);
  const j = new Jump(() => []); j.start(); for (let i = 0; i < 40; i++) j.step(1 / 60); assert.equal(j.start(), false, 'jumps again in the air');
});
const map = new DriveMap(), go = (car, seconds, input) => { for (let i = 0; i < seconds * 60; i++) car.step(1 / 60, input); return car; };
test('mud slows every vehicle down and makes its wheels spin; bike and four-wheeler cope best', () => {
  const p = PITS[0], speed = {}; assert.ok(map.mud.at(p.x, p.z) > .6); assert.equal(map.mud.at(p.x + 60, p.z), 0);
  for (const spec of CARS.filter((c) => !c.copter)) { const car = new Car(map, { x: p.x, z: p.z + 6, yaw: Math.PI }, spec); let whirl = 0; for (let i = 0; i < 90; i++) { car.step(1 / 60, { drive: 1 }); whirl = Math.max(whirl, car.whirl); } const dry = go(new Car(map, { x: 0, z: 40, yaw: 0 }, spec), 1.5, { drive: 1 }); speed[spec.id] = car.forward / dry.forward; assert.ok(car.forward > .8, spec.id + ' cannot get out: ' + car.forward); assert.ok(car.forward < dry.forward, spec.id); if (!spec.saddle) assert.ok(whirl > 2, `${spec.id} wheels do not spin: ${whirl}`); }
  const cars = CARS.filter((c) => !c.saddle && !c.copter).map((c) => speed[c.id]); for (const id of ['dirtbike', 'quad']) assert.ok(speed[id] > Math.max(...cars), id + ' ' + speed[id].toFixed(2) + ' against ' + Math.max(...cars).toFixed(2));
});
const course = new Course(), track = new DriveMap(); track.lend(course);
test('every vehicle gets round the race track by itself, at every level, and a better driver is quicker', () => {
  const times = {}; for (const spec of CARS.filter((c) => !c.copter)) for (const level of Object.keys(LEVELS)) {
    const car = new Car(track, course.at(-8, 2.5), spec), pilot = new Pilot(course, car, { level, talent: .6, seed: 3 }); let t = 0, wide = 0, saved = 0; while (pilot.lap.laps < 1 && t < 260) { car.step(1 / 60, pilot.think(1 / 60, [], 0)); pilot.lap.tick(1 / 60); if (pilot.lost) { pilot.rescue(); saved++; } if (Math.abs(pilot.lap.o) > HALF + .5) wide += 1 / 60; t += 1 / 60; }
    assert.ok(t < 200, `${spec.id} ${level}: ${t.toFixed(0)} s`); assert.equal(saved, 0, spec.id + ' had to be lifted back'); assert.ok(wide < 2.5, `${spec.id} ${level}: ${wide.toFixed(1)} s off the track`); (times[spec.id] ??= []).push(t);
  } for (const [id, [easy, medium, hard]] of Object.entries(times)) assert.ok(easy > medium && medium > hard, `${id}: ${[easy, medium, hard].map((x) => x.toFixed(1))}`);
});
test('eight drivers race each other to the end without anybody getting stuck', () => {
  const all = CARS.slice(0, 8).map((spec, i) => { const car = new Car(track, course.at(-6 - 4 * i, i % 2 ? 3 : -3), spec); return new Pilot(course, car, { level: 'medium', talent: i / 8, seed: i + 1 }); }), done = new Map(); for (const p of all) p.car.others = all.filter((q) => q !== p).map((q) => q.car);
  let t = 0; for (; t < 240 && done.size < 8; t += 1 / 60) for (const p of all) { p.car.step(1 / 60, p.think(1 / 60, all.filter((q) => q !== p).map((q) => q.lap), 0)); p.lap.tick(1 / 60); if (p.lost) p.rescue(); if (p.lap.laps >= 1 && !done.has(p)) done.set(p, t); }
  assert.equal(done.size, 8, `only ${done.size} finished`); const l = order(all.map((p) => ({ lap: p.lap, done: done.get(p) }))); for (let i = 1; i < l.length; i++) assert.ok(l[i].done >= l[i - 1].done);
});
test('finished first, then by distance; driving backwards is noticed', () => {
  const L = (run, done = null) => ({ lap: { run }, done }); assert.deepEqual(order([L(5), L(90), L(80, 71), L(80, 70), L(40)]).map((x) => x.done ?? x.lap.run), [70, 71, 90, 40, 5]); assert.equal(clockText(72.61), '1:12.61'); assert.equal(clockText(9.5), '0:09.50');
  const p = course.at(40, 0), car = new Car(track, { ...p, yaw: p.yaw + Math.PI }, CARS[0]), lap = new Lap(course, car); for (let i = 0; i < 180; i++) { car.step(1 / 60, { drive: .6 }); lap.tick(1 / 60); } assert.ok(lap.wrong > .5); assert.equal(lap.laps, 0);
});
test('every circle of the safe zone lies inside the one before, both players get the same, and it closes without a jump', () => {
  for (let seed = 1; seed < 60; seed++) { const all = plan(seed, { x: 5, z: -8, r: 120 }); assert.deepEqual(all, plan(seed, { x: 5, z: -8, r: 120 })); for (let i = 1; i < all.length; i++) { const a = all[i - 1], b = all[i]; assert.ok(Math.hypot(a.x - b.x, a.z - b.z) + b.r <= a.r + 1e-6); assert.ok(b.from >= a.to && b.to > b.from); } let was = zoneAt(all, 0); for (let t = 0; t < all.at(-1).to + 5; t += .5) { const z = zoneAt(all, t); assert.ok(z.r <= was.r + 1e-9 && was.r - z.r < 3 && Math.hypot(z.x - was.x, z.z - was.z) < 4, `jumps at ${t}`); was = z; } assert.ok(was.last && was.r < 5); }
});
test('a bullet meets a body where it should, and misses where it should', () => {
  const a = new V(0, 1.5, 5), b = new V(0, .9, 5), o = new V(0, 1.2, 0), d = (x, y, z) => new V(x, y, z).normalize(); assert.ok(Math.abs(capsule(o, d(0, 0, 1), a, b, .175) - 4.825) < 1e-6); assert.equal(capsule(o, d(.2, 0, 1), a, b, .175), null); assert.equal(capsule(o, d(0, .5, 1), a, b, .175), null); assert.ok(capsule(o, d(0, .07, 1), a, b, .175) < 5);
  const round = capsule(new V(0, 1.6, 0), d(0, 0, 1), a, b, .175); assert.ok(round > 4.8 && round < 5, 'over the shoulder ' + round); for (const g of ['goshawk', 'nightjar', 'talon', 'lanner']) assert.ok(GUNS[g].name);
});
test('a claymore does its harm in front', () => { assert.ok(harmAt(0, 0, 1) > 100); assert.ok(harmAt(0, 0, 1) > 2 * harmAt(0, 0, -1)); assert.equal(harmAt(0, 0, MINE.blast + .1), 0); assert.equal(harmAt(0, 0, -MINE.blast * .6), 0); assert.ok(Math.abs(harmAt(1.2, Math.sin(1.2) * 3, Math.cos(1.2) * 3) - harmAt(0, 0, 3)) <= 1); });
test('every button of the menu leads somewhere, and everything the app looks for is there', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), ids = [...page.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]), pages = new Set([...page.matchAll(/data-page="?([\w-]+)/g)].map((m) => m[1])); assert.equal(new Set(ids).size, ids.length, 'an id is used twice'); const tiles = readFileSync(new URL('../src/menu/menu.js', import.meta.url), 'utf8').match(/TILES = (\[\[.*?\]\])/s)[1], goes = [...tiles.matchAll(/\['(\w+)', '/g)].map((m) => m[1]); assert.ok(goes.length >= 8); for (const g of goes) assert.ok(pages.has(g) || g === 'shop' || g === 'map', 'no page ' + g);
  const files = (dir) => readdirSync(dir).flatMap((f) => { const p = new URL(f, dir); return statSync(p).isDirectory() ? files(new URL(f + '/', dir)) : f.endsWith('.js') ? [p] : []; }), all = files(new URL('../src/', import.meta.url)).map((f) => readFileSync(f, 'utf8')).join('\n'), made = new Set([...all.matchAll(/id="([\w-]+)"|\.id = '([\w-]+)'/g)].map((m) => m[1] ?? m[2])); for (const [, id] of readFileSync(new URL('../src/main.js', import.meta.url), 'utf8').matchAll(/\$\('([\w-]+)'\)/g)) assert.ok(ids.includes(id) || made.has(id), 'nothing is called ' + id);
  for (const c of CARS) assert.ok(statSync(new URL(`../src/menu/pics/${c.id}.webp`, import.meta.url)).size > 2000); assert.ok(Object.keys(KEYS).length >= 3);
});
const crowd = Object.entries(JSON.parse(readFileSync(new URL('./people.json', import.meta.url)))).map(([person, at]) => { const rest = Object.fromEntries(Object.entries(at).map(([k, p]) => [k, new V(...p)])); return { person, rest, has: (n) => n in rest, restPos: (n) => rest[n]?.clone() ?? null }; });
test('both guns point exactly where somebody looks, and the resting rifle points forward', () => {
  for (const who of crowd) for (const gun of ['goshawk', 'nightjar', 'lanner']) for (const [raise, yaw, pitch] of [[1, 0, 0], [1, .3, 0], [1, -.3, 0], [1, 0, .5], [1, 0, -.5], [0, 0, 0]]) {
    const h = new Hold(who), D = {}; h.pose(D, new V(), { gun, out: 1, raise, run: 0, yaw, pitch, kick: [0, 0], reload: null, finger: 0, pull: 0, breath: 0, strike: null, own: 0, busy: 0 });
    const m = h.place(gun, new V(), D.rightHand), way = new V(0, 0, 1).transformDirection(m), look = new V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)), off = way.angleTo(look) * 57.3; if (raise) assert.ok(off < .5, `${who.person} ${gun} yaw ${yaw} pitch ${pitch}: ${off.toFixed(1)} degrees off`); else if (gun === 'goshawk') assert.ok(off < 20, `${who.person} at rest: ${off.toFixed(0)} degrees off`);
  }
});
test('no finger of the other hand gets near the line of the rifle sights', () => {
  for (const who of crowd) { const h = new Hold(who), L = h.fits.goshawk.left, j = (n) => who.restPos('left' + n), base = j('Hand'), from = L.c.clone().sub(L.hand.hold.clone().applyQuaternion(L.want)); let top = -1;
    for (const f of ['Thumb', 'Index', 'Middle', 'Ring', 'Little']) { const names = (f === 'Thumb' ? ['Metacarpal', 'Proximal', 'Distal'] : ['Proximal', 'Intermediate', 'Distal']).map((n) => f + n), turns = f === 'Thumb' ? L.thumb : L.curls[f]; const at = j(names[0]).sub(base).applyQuaternion(L.want).add(from); top = Math.max(top, at.y); for (let i = 0; i < 3; i++) { at.add((i < 2 ? j(names[i + 1]).sub(j(names[i])) : j(names[2]).sub(j(names[1]))).applyQuaternion(L.want.clone().multiply(turns[i]))); top = Math.max(top, at.y); } }
    assert.ok(top < GUNS.goshawk.sight[1] - .05, `${who.person}: ${(top * 100).toFixed(1)} cm`); }
});
test('with help from the steering somebody with keys only stays on the track, in every vehicle', () => {
  for (const spec of CARS.filter((c) => !c.copter)) { const car = new Car(track, course.at(-8, 0), spec), lap = new Lap(course, car), pace = course.pace(spec.feel.grip * .83, 8, 60), late = []; let t = 0, wide = 0, key = 0, was = car.yaw; while (lap.laps < 1 && t < 200) {
    const v = Math.max(0, car.forward), to = lap.i + (5 + v * .6) / course.step, p = course.at(to, course.value(course.line, to) * .8), a = Math.atan2(p.x - car.x, p.z - car.z) - car.yaw, turn = car.yaw - was; was = car.yaw; late.push([Math.atan2(Math.sin(a), Math.cos(a)), course.value(pace, lap.i + v * .5 / course.step) * 1.35, v]); const [seen, goal, then] = late[Math.max(0, late.length - 13)], need = seen - turn * 18;
    if (key ? Math.sign(need) !== key || Math.abs(need) < .012 : Math.abs(need) > .05) key = key ? 0 : Math.sign(need); car.step(1 / 60, { drive: then > goal * 1.06 ? -1 : then > goal ? 0 : 1, steer: key, ease: 1 }); lap.tick(1 / 60); if (Math.abs(lap.o) > HALF) wide += 1 / 60; t += 1 / 60; } assert.ok(t < 110, `${spec.id}: ${t.toFixed(0)} s`); assert.ok(wide < 3, `${spec.id}: ${wide.toFixed(1)} s off the track`); }
});
