// Mixing outfits: any top with any bottom and any shoes, fitted to each other without a screen.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import test from 'node:test';
import { OUTFITS, outfitOf } from '../src/outfit/list.js'; import { compose, mixed, mixId, offers, readMix, startMix } from '../src/outfit/mix.js'; import { unpackOutfit } from '../src/outfit/unpack.js'; import { readOutfit } from '../src/outfit/wardrobe.js';

const all = (it) => { let r; do r = it.next(); while (!r.done); return r.value; }, files = new Map(), file = (p, id) => { const k = `${p}-${id}`; if (!files.has(k)) files.set(k, all(unpackOutfit(new Uint8Array(fs.readFileSync(new URL(`../outfits/${k}.bin`, import.meta.url)))))); return files.get(k); };
test('mix: is written as one word, and only pieces this person has are taken', () => {
  const m = { top: 'rose', low: 'plaid', feet: 'street', tie: 'bell', bag: '' }, id = mixed(m); assert.equal(id, 'mix:rose,plaid,street,bell,-'); assert.deepEqual(readMix(OUTFITS.jade, id), m); assert.equal(readOutfit('jade', id), id); assert.equal(outfitOf('jade', id).mix.low, 'plaid');
  for (const bad of ['mix:rose,plaid,street,bell', 'mix:rose,plaid,street,rose,-', 'mix:desert,plaid,street,-,-', 'mix:nothing,plaid,street,-,-', 'mix:-,plaid,street,-,-', 'mix:rose,plaid,street,-,-,', 'mix:__proto__,plaid,street,-,-', 7, null]) assert.equal(readMix(OUTFITS.jade, bad), null, String(bad)); assert.equal(readOutfit('robin', id), '');
});
test('mix: starts with what is worn, and is the outfit itself when all of it is from one', () => { const l = OUTFITS.jade; for (const o of offers(l, 'top')) assert.equal(mixId(l, startMix(l, o.id)), o.id); const m = startMix(l, 'bell'); m.bag = ''; assert.match(mixId(l, m), /^mix:/); assert.ok(readMix(l, mixId(l, startMix(l, '')) ) || outfitOf('jade', mixId(l, startMix(l, '')))); });
for (const p of Object.keys(OUTFITS)) test(`mix: ${p}'s pieces fit each other`, () => {
  const l = offers(OUTFITS[p], 'top').map((o) => o.id), n = l.length, ties = offers(OUTFITS[p], 'tie'), bags = offers(OUTFITS[p], 'bag');
  for (let i = 0; i < n; i++) for (const [a, b] of [[1, 2], [5, 3], [n - 4, 4]]) {
    const m = { top: l[i], low: l[(i + a) % n], feet: l[(i + b) % n], tie: ties.length ? ties[i % ties.length].id : '', bag: bags.length && i % 2 ? bags[0].id : '' }, of = Object.fromEntries(Object.entries(m).filter(([, v]) => v).map(([k, v]) => [k, file(p, v)])), list = all(compose(m, of)), why = `${p} ${mixed(m)}`;
    assert.ok(list.length >= 4, why); assert.equal(list.filter(({ part }) => ['vest', 'tee', 'hoodie'].includes(part.name)).length, 1, why); assert.equal(list.filter(({ part }) => ['slim', 'jeans', 'cargo', 'skirt'].includes(part.name)).length, 1, why); assert.equal(list.filter(({ part }) => ['boots', 'sneak', 'dshoe', 'shoes'].includes(part.name)).length, 1, why);
    const trousers = !list.some(({ part }) => part.name === 'skirt') && !of.low.parts.some((q) => q.name === 'legs'); if (!trousers) assert.equal(list.filter(({ part }) => part.name === 'legs').length, 1, why + ' legs');
    for (const { part, position, index } of list) { const was = part.attributes.position.array, P = position ?? was; assert.equal(P.length, was.length); if (index) { assert.ok(index.length % 3 === 0 && index.length > 300, `${why} ${part.name} ${index.length}`); let top = 0; for (const v of index) top = Math.max(top, v); assert.ok(top < P.length / 3, why); } let far = 0; if (position) { for (const v of P) if (!Number.isFinite(v)) assert.fail(`${why} ${part.name} not a number`); for (const v of index ?? part.index.array) for (let k = 3 * v; k < 3 * v + 3; k++) far = Math.max(far, Math.abs(P[k] - was[k])); } assert.ok(far < .15, `${why} ${part.name} moved ${far.toFixed(3)}`); }
  }
});
