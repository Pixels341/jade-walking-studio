// The outfits: each person has their own set, every file fits its person, and hairstyle and outfit can both cover the same body.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import test from 'node:test'; import * as THREE from 'three';
import { choices, OUTFITS, outfitOf } from '../src/outfit/list.js'; import { unpackOutfit } from '../src/outfit/unpack.js'; import { readOutfit } from '../src/outfit/wardrobe.js'; import { cover, left, whole } from '../src/shown.js';

const people = ['jade', 'd', 'pixels', 'robin'], made = JSON.parse(fs.readFileSync(new URL('../wear/outfits.json', import.meta.url))), file = (n) => new URL(`../outfits/${n}.bin`, import.meta.url), all = (it) => { let r; do r = it.next(); while (!r.done); return r.value; };
const cut = people.flatMap((p) => OUTFITS[p].filter((o) => !o.dye).map((o) => [p, o.id]));
test('outfits: everybody has seven of their own besides what they came in, each with its own name', () => { for (const p of people) { const l = choices(p); assert.equal(l.length, 8, p); assert.equal(l[0].id, ''); assert.equal(new Set(l.map((o) => o.id)).size, 8); assert.equal(new Set(l.map((o) => o.name)).size, 8); } });
test('outfits: no two people have the same outfit', () => { const names = people.flatMap((p) => OUTFITS[p].map((o) => o.name)); assert.equal(new Set(names).size, names.length); });
test('outfits: the list in the app and the one they are made from are the same', () => { for (const p of people) assert.deepEqual(OUTFITS[p].map((o) => o.id).sort(), Object.keys(made[p]).sort(), p); });
test('outfits: only what a person really has is taken from outside', () => { assert.equal(readOutfit('d', 'aloha'), 'aloha'); for (const [p, id] of [['jade', 'aloha'], ['d', 'nothing'], ['nobody', 'aloha'], ['d', 7], [null, 'aloha'], ['__proto__', 'length'], ['constructor', 'name'], ['d', undefined]]) assert.equal(readOutfit(p, id), '', `${p} ${id}`); assert.equal(outfitOf('d', ''), null); });
test('outfits: a file for every one that is not dyed, and the relief of every garment in them', () => {
  const b = fs.readFileSync(file('relief')), n = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + n)); assert.equal(n % 4, 0); for (const [k, [at, l]] of Object.entries(head)) { assert.equal(at % 4, 0); assert.equal(b.subarray(4 + n + at, 4 + n + at + 4).toString(), 'RIFF', k); assert.ok(4 + n + at + l <= b.length); }
  for (const [p, id] of cut) { const f = fs.readFileSync(file(`${p}-${id}`)), h = JSON.parse(f.subarray(4, 4 + f.readUInt32LE(0))); assert.equal(h.person, p); assert.equal(h.id, id); for (const m of h.meshes) if (m.relief) assert.ok(head[m.relief], m.relief); }
});
for (const p of people) test(`outfits: what ${p} can wear is whole, hangs on the joints and covers a real part of the body`, () => {
  for (const [, id] of cut.filter(([q]) => q === p)) {
    const o = all(unpackOutfit(new Uint8Array(fs.readFileSync(file(`${p}-${id}`))))), why = `${p} ${id}`, box = new THREE.Box3(); assert.ok(o.parts.length >= 3, why);
    for (const m of o.parts) {
      const n = m.attributes.position.count, w = m.attributes.skinWeight.array; box.union(m.box); assert.equal(m.joint.length, 4 * n, why); assert.ok(m.index.array.every((i) => i < n), why + ' index'); assert.ok(m.joint.every((j) => j < m.joints.length), why + ' joints'); for (let i = 0; i < n; i++) assert.equal(w[4 * i] + w[4 * i + 1] + w[4 * i + 2] + w[4 * i + 3], 255, `${why} ${m.name} ${i}`); assert.ok(m.attributes.position.array.every(Number.isFinite), why); if (m.picture) assert.equal(String.fromCharCode(...m.picture.slice(8, 12)), 'WEBP');
    }
    const tall = box.max.y - box.min.y; assert.ok(tall > 1.25 && tall < 1.75, `${why} ${tall}`); let shown = 0, sum = 0; for (const b of o.body) { sum += b.n; if (b.all) shown += b.n; else { let t = 0; for (let i = 0; i < b.runs.length; i += 2) { assert.ok(b.runs[i] >= t, why); t = b.runs[i] + b.runs[i + 1]; shown += b.runs[i + 1]; } assert.ok(t <= b.n, why); } } assert.ok(shown > .03 * sum && shown < .9 * sum, `${why} ${shown / sum}`);
  }
});
test('outfits: hairstyle and outfit leave only what neither covers, and taking them off gives everything back', () => {
  assert.deepEqual([...left(6, [{ gone: [1] }, { runs: [0, 3, 5, 1] }])], [1, 0, 1, 0, 0, 1]); assert.deepEqual([...left(3, [{ runs: [] }])], [0, 0, 0]); assert.deepEqual([...left(3, [])], [1, 1, 1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3)); g.setIndex([0, 1, 2, 3, 4, 5, 0, 2, 4]); const o = { geometry: g }; cover(o, 'hair', { key: 'a', gone: [0] }); assert.equal(o.geometry.index.count, 6); cover(o, 'outfit', { key: 'b', runs: [0, 2] }); assert.deepEqual([...o.geometry.index.array], [3, 4, 5]); assert.equal(whole(o), g); cover(o, 'hair', null); assert.equal(o.geometry.index.count, 6); cover(o, 'outfit', null); assert.equal(o.geometry, g);
});
