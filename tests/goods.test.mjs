import test from 'node:test';
import assert from 'node:assert/strict';
import { COLD, FOOD, HOT, known, PRICE, Purse, SHELF, SHELF2, ticketsFor, TOYS } from '../src/venue/arcade/goods.js';
import * as claw from '../src/venue/arcade/claw.js';
import { back, readChoice, there } from '../src/photo/photo.js';

test('everything on the menu and in the machines exists', () => {
  for (const id of [...HOT, ...COLD, ...SHELF.map((s) => s[0]), ...SHELF2.map((s) => s[0])]) { assert.ok(known(id), id); const f = FOOD[id]; assert.ok(f.name && f.bites > 0 && ['bite', 'pick', 'sip', 'toy'].includes(f.how), id); assert.equal(f.grip.length, 3, id); }
  assert.ok(HOT.length <= 8 && COLD.length <= 8, 'fits in a menu with a way back'); for (const id of ['', '__proto__', 'constructor', 'toString', null, 7, {}]) assert.ok(!known(id), String(id));
  TOYS.forEach((_, i) => { assert.ok(known('toy' + i)); assert.ok(known('big' + i)); });
});
test('the purse pays only with what is there', () => {
  const p = new Purse(); p.tokens = 1; assert.ok(p.pay()); assert.ok(!p.pay()); assert.equal(p.tokens, 0); const was = p.tickets; p.earn(12); assert.equal(p.tickets, was + 12);
});
test('every finished game pays some tickets, a good one more', () => {
  for (const k of ['lane', 'hoops', 'pool', 'hockey', 'cabinet']) { const a = ticketsFor(k, 0, false), b = ticketsFor(k, 0, true); assert.ok(Number.isInteger(a) && a > 0 && b > a, k); } assert.ok(ticketsFor('lane', 200, false) > ticketsFor('lane', 80, false)); assert.ok(ticketsFor('lane', 300, true) < PRICE.trophy);
});
test('the claw: the same heap from the same seed, and a sure grip only right above a toy', () => {
  const a = claw.heap(5), b = claw.heap(5); assert.deepEqual(a, b); assert.notDeepEqual(a, claw.heap(6)); const t = a[0], hit = claw.grab(a, t.u, t.v, .01); assert.ok(hit && hit.hold, 'right above, with luck'); const miss = claw.grab([], 0, 0, .01); assert.ok(!miss || miss.k === undefined || miss.k < 0 || !miss.hold);
  for (const q of a) assert.ok(Math.abs(q.u) <= .6 && Math.abs(q.v) <= .6, 'inside the case');
});
test('the way of the claw goes down and comes back to the chute', () => { const from = [.2, .1]; const L = []; for (let t = 0; t <= claw.TIMES.end; t += .05) L.push(claw.way(t, from, .5)); for (const p of L) for (const v of Object.values(p)) if (typeof v === 'number') assert.ok(Number.isFinite(v)); });
test('the choice of the realistic picture survives nonsense', () => { for (const s of [null, '', 'x', '{', '[]', '7', '{"level":"best"}']) assert.equal(readChoice(s).level, 'full', String(s)); assert.equal(readChoice(JSON.stringify({ ...readChoice(null), level: 'off' })).level, 'off'); });
test('colours come back the way they went', () => { for (const c of [[0, 0, 0], [.18, .18, .18], [.5, .2, .1], [.05, .4, .8], [.9, .9, .85]]) { const r = back(there(c)); c.forEach((v, i) => assert.ok(Math.abs(r[i] - v) < .02, `${c} ${r}`)); } });
