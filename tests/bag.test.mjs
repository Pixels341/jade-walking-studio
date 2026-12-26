import assert from 'node:assert/strict'; import test from 'node:test';
import { agree, readSlots, sums, unpacked } from '../src/bag/slots.js'; import { START_BAG, THINGS } from '../src/bag/things.js';
const arms = THINGS.filter((t) => t.gun).map((t) => t.id), start = Object.fromEntries(START_BAG);
const open = (o, items) => { const b = unpacked(o, items, START_BAG, arms, 32, 24); agree(b.slots, items, () => 9); return { ...b, items }; };

test('bag: what everybody begins with is there the first time and the next time', () => {
  assert.deepEqual(sums(open(null, {}).slots), start); assert.deepEqual(sums(open({ v: 2, slots: START_BAG }, { ...start }).slots), start);
});
test('bag: a bag emptied by an earlier version gets its things back once', () => {
  assert.deepEqual(open({ slots: START_BAG }, {}).items, start);                       // remembered, but without counts
  assert.deepEqual(open({ slots: readSlots([], 32) }, {}).items, start);               // emptied already
  assert.deepEqual(open({ slots: [['soda', 5]] }, { soda: 5 }).items, { ...start, soda: 5 });
});
test('bag: what was put away or used up on purpose stays that way', () => {
  assert.deepEqual(open({ slots: [['soda', 1]], stores: { trunk: [['rifle', 1]] } }, { soda: 1 }).items, { soda: 1 }); assert.deepEqual(open({ v: 2, slots: [] }, {}).items, {});
  assert.deepEqual(sums(open({ v: 2, slots: [], stores: { trunk: [['rifle', 1]], '../x': [['rifle', 9]] } }, {}).stores.trunk), { rifle: 1 });
});
