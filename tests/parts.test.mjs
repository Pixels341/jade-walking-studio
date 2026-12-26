// Things that can be put on a car: every one of them is built for every vehicle, on a simple stand-in for its bodywork.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CARS } from '../src/drive/cars.js';
import { Kit, SLOTS, TRIMS, addPart, slotsFor } from '../src/drive/parts.js';
import { Skin } from '../src/drive/skin.js';
import { LONGEST } from '../src/drive/net.js';
import { HORNS, MAX, isPlain, plain, readLook } from '../src/drive/look.js';

/** A car made of boxes: a body with a raised cabin of glass and a roof. */
export function dummy(spec) {
  const [w, l] = spec.half, m = (n) => Object.assign(new THREE.MeshBasicMaterial(), { name: n }), box = (x, y, z, at, name) => { const o = new THREE.Mesh(new THREE.BoxGeometry(x, y, z, 6, 6, 12), m(name)); o.position.set(...at); return o; }, body = new THREE.Group(), shell = new THREE.Group(); body.add(shell);
  shell.add(box(2 * w, .60, 2 * l, [0, .55, 0], 'paint')); if (!spec.saddle) { const g = box(2 * w - .4, .28, 1.5, [0, .98, -.1], 'glass'); shell.add(g); if (spec.roof) shell.add(box(2 * w - .5, .06, 1.2, [0, 1.14, -.1], 'paint')); } body.updateMatrixWorld(true); return { spec, body, part: { body: shell } };
}
const measure = (pieces) => { const b = new THREE.Box3(); for (const [g] of pieces) { g.computeBoundingBox(); b.union(g.boundingBox); } return b; };
for (const spec of CARS.filter((c) => !c.copter)) test(`every part can be made for the ${spec.name}`, () => {
  const skin = new Skin(dummy(spec)); let n = 0; for (const s of slotsFor(spec)) for (const [id, name, make, fits] of s.options) { if (fits && !fits(spec, skin)) continue; const k = new Kit(skin, spec); try { make(k); } catch (e) { e.message = `${s.id} ${id}: ${e.message}`; throw e; } n++;
    const all = [...k.pieces, ...k.moving.flatMap((m) => m.pieces)]; assert.ok(all.length || k.moving.length, `${s.id} ${id} is empty`); let count = 0; for (const [g, mat] of all) { const p = g.attributes.position; count += p.count / 3; assert.ok(p.array.every(Number.isFinite), `${s.id} ${id}: a point is nowhere`); assert.ok(g.attributes.normal.array.every(Number.isFinite), `${s.id} ${id}: a direction is missing`); assert.equal(typeof mat, 'string'); } assert.ok(count < 60000, `${s.id} ${id} is heavy: ${count}`); assert.ok(name.length < 20);
    if (k.pieces.length) { const b = measure(k.pieces), [w, l] = spec.half; assert.ok(b.min.y > .10, `${s.id} ${id} is ${b.min.y.toFixed(2)} above the ground`); assert.ok(b.max.x < w + .16 && b.min.x > -w - .16, `${s.id} ${id} sticks out: ${b.min.x.toFixed(2)} to ${b.max.x.toFixed(2)}`); assert.ok(b.max.z < l + .35 && b.min.z > -l - .35, `${s.id} ${id}: ${b.min.z.toFixed(2)} to ${b.max.z.toFixed(2)}`); assert.ok(b.max.y < 2.2); } }
  assert.ok(n >= (spec.saddle ? 6 : 30), `only ${n}`);
});
test('names are the same everywhere and only once', () => { assert.equal(new Set(SLOTS.map((s) => s.id)).size, SLOTS.length); for (const s of SLOTS) { assert.equal(new Set(s.options.map((o) => o[0])).size, s.options.length); for (const [id] of s.options) assert.deepEqual(readLook({ parts: { [s.id]: id } }).parts, { [s.id]: id }); } for (const [t] of TRIMS) assert.equal(readLook({ trim: t }).trim, t); for (const [h] of HORNS) assert.equal(readLook({ horn: h }).horn, h); });
test('parts from another computer are checked', () => {
  assert.deepEqual(readLook({ parts: { spoiler: 'gt', 'no good': 'x', hood: '<b>', roof: 3, trunk: 'none', __proto__: null } }).parts, { spoiler: 'gt' }); for (const p of [null, 3, 'a', [1], undefined]) assert.deepEqual(readLook({ parts: p }).parts, {}); assert.equal(readLook({ trim: 'url(x)' }).trim, 'black'); assert.equal(readLook({ trim: '#ABCDEF' }).trim, '#abcdef'); assert.equal(readLook({ horn: 'constructor' }).horn, 'original');
  assert.ok(isPlain(plain())); assert.ok(!isPlain({ ...plain(), parts: { hood: 'scoop' } })); assert.equal(JSON.stringify(readLook({ parts: { b: 'x', a: 'y' } })), JSON.stringify(readLook({ parts: { a: 'y', b: 'x' } })));
});
test('a car with everything on it still fits into one message', () => { const picture = { id: 'abcdef0123456789', at: [-1.912, -.621, -1.221], to: [-.988, -.123, -.099], turn: -1.235, size: 1.235, both: false }; const l = readLook({ design: 'blossom', parts: Object.fromEntries(Array.from({ length: 24 }, (_, i) => ['a'.repeat(22) + String.fromCharCode(97 + i), 'b'.repeat(24)])), pictures: Array(MAX).fill(picture) }); assert.equal(Object.keys(l.parts).length, 24); assert.ok(JSON.stringify({ t: 'look', car: 'convertible', look: l }).length < LONGEST); });
test('a script can add a part and a place of its own', () => { const n = SLOTS.length; addPart('spoiler', { id: 'mine', name: 'Mine', make: (k) => k.add(new THREE.BoxGeometry(1, .1, .2), 'trim', { at: [0, 1, -2] }) }); assert.equal(SLOTS.length, n); assert.ok(SLOTS.find((s) => s.id === 'spoiler').options.some((o) => o[0] === 'mine')); addPart({ id: 'flagpole', name: 'Flagpole' }, { id: 'tall', name: 'Tall', make: () => {} }); assert.equal(SLOTS.length, n + 1); assert.throws(() => addPart('spoiler', { id: 'Not Good', make() {} })); assert.throws(() => addPart('spoiler', { id: 'ok' })); });
