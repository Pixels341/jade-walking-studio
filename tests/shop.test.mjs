// The paint shop: what is remembered about a car, pictures from another computer, and driving in and out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DESIGNS, MAX, WHEELS, isPlain, loadLooks, plain, readLook, saveLook } from '../src/drive/look.js';
import { HEAVY, PIECE, Pictures, nameOf } from '../src/drive/pictures.js';
import { CARS } from '../src/drive/cars.js';
import { DriveMap, PAD, SHOP } from '../src/drive/map.js';
import { Car } from '../src/drive/car.js';
import { FLAGS, pack, unpack } from '../src/drive/remote.js';
import { Garage, walls } from '../src/drive/garage.js';
import { DOOR, ROOM, insideShop } from '../src/drive/shop.js';

const picture = (i = 0) => ({ id: 'abcdef0123456789', at: [.912345 + i, .6212345, -1.2212345], to: [-.98765, .1234567, -.0987654], turn: -1.2345678, size: 1.2345678, both: true });
test('a look keeps only what the shop offers', () => {
  for (const x of [null, 3, 'a', [], undefined]) assert.equal(readLook(x), null); assert.deepEqual(readLook({}), plain()); assert.ok(isPlain(null) && isPlain(plain()));
  const l = readLook({ finish: '<b>', design: 'flames', ink: 'url(x)', wheel: 'mesh', rim: '#ABCDEF', tyre: 'constructor', glow: '#12345', tint: 99, pictures: [picture(), { ...picture(), id: '../x' }, { ...picture(), at: [1, 2] }, { ...picture(), size: 1e9, turn: NaN }, null], more: 1 });
  assert.equal(l.finish, 'original'); assert.equal(l.design, 'flames'); assert.equal(l.ink, null); assert.equal(l.wheel, 'mesh'); assert.equal(l.rim, '#abcdef'); assert.equal(l.tyre, 'original'); assert.equal(l.glow, null); assert.equal(l.tint, 3); assert.equal(l.pictures.length, 2); assert.equal(l.pictures[1].size, 3); assert.equal(l.pictures[1].turn, 0); assert.ok(!('more' in l));
  assert.deepEqual(readLook(JSON.parse(JSON.stringify(l))), l); assert.equal(new Set(DESIGNS.map((d) => d[0])).size, DESIGNS.length); assert.equal(new Set(WHEELS.map((d) => d[0])).size, WHEELS.length);
});
test('a look with every picture fits into one message', () => { const l = readLook({ design: 'blossom', pictures: Array.from({ length: 20 }, (_, i) => picture(i / 10)) }); assert.equal(l.pictures.length, MAX); assert.ok(JSON.stringify({ t: 'look', car: 'convertible', look: l }).length < 1900); });
test('looks are remembered for each car on its own', () => {
  const box = new Map(); globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) }; assert.ok(saveLook('gt', { ...plain(), design: 'tiger' })); assert.ok(saveLook('fins', { ...plain(), tint: 2 })); const l = loadLooks(); assert.equal(l.gt.design, 'tiger'); assert.equal(l.fins.tint, 2); assert.equal(l.sedan, undefined);
  assert.deepEqual(loadLooks('not json'), {}); assert.deepEqual(loadLooks('[1]'), {}); assert.deepEqual(loadLooks('null'), {}); globalThis.localStorage = { getItem() { throw Error('off'); }, setItem() { throw Error('off'); } }; assert.deepEqual(loadLooks(), {}); assert.equal(saveLook('gt', plain()), false);
});
test('a picture travels in pieces and only if it was asked for', async () => {
  globalThis.createImageBitmap = async () => ({ width: 300, height: 200 }); globalThis.document ??= { createElement: () => ({ getContext: () => ({ drawImage() {} }) }) };
  const data = 'data:image/webp;base64,' + 'QUJD'.repeat(9000), id = nameOf(data), a = new Pictures(); assert.match(id, /^[0-9a-f]{16}$/); assert.notEqual(id, nameOf(data + 'A')); a.data.set(id, data); const all = [...a.pieces(id)]; assert.ok(all.length > 20 && all.every((m) => JSON.stringify(m).length < 2000));
  let told = 0; const b = new Pictures({ ready: () => told++ }); for (const m of all) assert.equal(await b.take(m), false); assert.equal(b.get(id), undefined);          // nobody asked
  assert.deepEqual(b.missing([id, id]), [id]); assert.deepEqual(b.missing([id]), []); for (const m of all.slice(1)) assert.equal(await b.take(m), false); assert.equal(await b.take(all[3]), false); assert.equal(await b.take(all[0]), true); assert.equal(b.get(id).width, 300); assert.equal(told, 1);
  for (const change of [(m) => ({ ...m, n: -1 }), (m) => ({ ...m, of: 1e9 }), (m) => ({ ...m, d: 5 }), (m) => ({ ...m, d: 'x'.repeat(PIECE + 1) })]) { const c = new Pictures(); c.missing([id]); assert.equal(await c.take(change(all[0])), false); }
  const c = new Pictures(); c.missing([id]); let got = false; for (const m of all) got ||= await c.take(m.n === 5 ? { ...m, d: m.d.replace('QUJD', 'QUJE') } : m); assert.equal(got, false); assert.equal(c.get(id), undefined);                                     // changed on the way
  const page = 'data:text/html;base64,QUJD', d = new Pictures(); d.missing([nameOf(page)]); assert.equal(await d.take({ t: 'pic', id: nameOf(page), n: 0, of: 1, d: page }), false); assert.ok(Math.ceil(HEAVY * 1.36 / PIECE) < 300);
});
test('the other player can see that the shop is in use', () => { assert.ok(FLAGS.length <= 31); const s = { time: 5, model: 2, flags: { shop: true, on: true }, car: {}, root: { p: { x: 0, y: 0, z: 0 }, q: { x: 0, y: 0, z: 0, w: 1 } }, hips: { x: 0, y: 0, z: 0 }, bones: () => null, face: () => 0 }; const u = unpack(pack(s)); assert.equal(u.flags.shop, true); assert.equal(u.flags.gone, false); });

const map = new DriveMap(); for (const w of walls()) map.addSolid(...w); const gates = Array.from({ length: 9 }, (_, i) => map.addSolid(SHOP.x - 2.4 + i * .6, SHOP.z - SHOP.half[1] + .15, .16, SHOP.roof));
test('the plot is flat and paved, and wild where there is no shop yet', () => {
  for (const [x, z] of [[-15, 34], [-20, 28], [-10, 40], [-15, 27.2]]) { assert.ok(Math.abs(map.height(x, z)) < .02, `${x} ${z} ${map.height(x, z)}`); assert.equal(map.paved(x, z), 1); } map.shop = false; assert.ok(map.paved(-15, 34) < .01); assert.ok(map.height(-15, 34) < -.05); assert.equal(map.roofed(-15, 34), 0); map.shop = true; assert.equal(map.roofed(-15, 34), SHOP.roof); assert.equal(map.roofed(-15, 20), 0); assert.ok(PAD.x0 < SHOP.x - SHOP.half[0] && PAD.z1 > SHOP.z + SHOP.half[1]);
});
test('every car drives in at full speed, is slowed down and ends on the plate, and gets out again', () => {
  for (const spec of CARS.filter((c) => !c.copter)) for (const [x, z, yaw] of [[-15, 8, 0], [-16.2, -4, .02], [-14.1, 14, -.03]]) {
    for (const g of gates) g.off = true; const car = new Car(map, { x, z, yaw }, spec), box = { here: true, armed: true, drive: { car, state: 'drive', toast() {} }, on: false, enter() { this.on = true; } }; let worst = 0;
    for (let i = 0; i < 1200 && !box.on; i++) { car.step(1 / 60, Garage.prototype.guide.call(box, { drive: 1, steer: 0, hand: 0 })); worst = Math.max(worst, car.hit); Garage.prototype.watch.call(box, 1 / 60); }
    assert.ok(box.on, `${spec.id} from ${x} ${z}: stopped at ${car.x.toFixed(1)} ${car.z.toFixed(1)}`); assert.ok(worst < 1, `${spec.id} hit something: ${worst.toFixed(1)}`); assert.ok(insideShop({ x: car.x, y: 0, z: car.z })); assert.ok(car.z - spec.half[1] > SHOP.z - SHOP.half[1] + .2, 'the door can close');
    car.reset({ x: SHOP.x, z: SHOP.z, yaw: Math.PI }); worst = 0; for (let i = 0; i < 240; i++) { car.step(1 / 60, { drive: 1, steer: 0, hand: 0 }); worst = Math.max(worst, car.hit); } assert.ok(car.z < 20 && worst < 1, `${spec.id} out: ${car.z.toFixed(1)} ${worst.toFixed(1)}`);
    for (const g of gates) g.off = false;
  }
});
test('every car can turn on the plate without touching anything', () => { for (const spec of CARS.filter((c) => !c.copter)) for (let a = 0; a < 6.3; a += .1) { const car = new Car(map, { x: SHOP.x, z: SHOP.z, yaw: a }, spec); car.collide(); assert.ok(Math.hypot(car.x - SHOP.x, car.z - SHOP.z) < 1e-6, `${spec.id} at ${a.toFixed(1)}`); const [w, l] = spec.half; assert.ok(Math.hypot(w, l) < ROOM.x - .2); } });
test('walls and the shut door hold a car and a person back', () => {
  const car = new Car(map, { x: SHOP.x, z: 14, yaw: 0 }, CARS[3]); for (let i = 0; i < 600; i++) car.step(1 / 60, { drive: 1, steer: 0, hand: 0 }); assert.ok(car.z < SHOP.z - SHOP.half[1], `car at ${car.z}`);
  for (const [x, z, dx, dz] of [[-15, 24, 0, 1], [-23, 34, 1, 0], [-7, 34, -1, 0], [-15, 44, 0, -1]]) { const p = { x, y: 0, z }; for (let i = 0; i < 400; i++) { p.x += dx * .03; p.z += dz * .03; map.keepOut(p); } assert.ok(!insideShop(p, -.3), `got in from ${x} ${z}: ${p.x.toFixed(1)} ${p.z.toFixed(1)}`); } assert.ok(DOOR.half < ROOM.x);
});
test('a flying car stays above the roof and does not land on it', () => {
  const car = new Car(map, { x: SHOP.x, z: 5, yaw: 0 }, CARS.find((c) => c.flies)); car.takeOff(); for (let i = 0; i < 240; i++) car.step(1 / 60, { rise: 1 }); let low = 99; for (let i = 0; i < 900; i++) { car.step(1 / 60, { drive: Math.abs(car.z - SHOP.z) > 2 ? (car.z < SHOP.z ? .4 : -.4) : car.forward > .2 ? -1 : 0, rise: -1 }); if (map.roofed(car.x, car.z) && car.z > SHOP.z - 5) low = Math.min(low, car.y); } assert.ok(low > SHOP.roof, `down to ${low}`);
  car.x = SHOP.x; car.z = SHOP.z; car.vx = car.vz = 0; car.high = 8; car.land(); for (let i = 0; i < 600; i++) car.step(1 / 60, {}); assert.ok(car.y > SHOP.roof && !car.clear, `fell to ${car.y}`);
});
