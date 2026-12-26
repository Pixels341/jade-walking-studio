// The Game API: what scripts may do, what is refused, and that a bad script cannot stop the game.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { GameAPI, parse, sendable, stateOf, titleOf } from '../src/api/api.js';
import { SLOTS, slotsFor } from '../src/drive/parts.js';
import { CARS } from '../src/drive/cars.js';
import { Marker, SHAPES } from '../src/api/markers.js';

// a canvas that only takes the calls
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (_, k) => (/Gradient/.test(k) ? () => ({ addColorStop() {} }) : () => {}), set: () => true }) }) };
const disk = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; };
const make = (store = disk()) => { const did = { sent: [], menus: [], taken: 0, things: [] }, api = new GameAPI({ printed: () => {}, player: () => ({ name: 'Jade' }), send: (m) => { did.sent.push(m); return true; }, menu: (m) => did.menus.push(m), interactable: (o) => { did.things.push(o); return () => { did.taken++; }; }, worldButton: () => () => {}, marker: (o) => { did.things.push(o); return { set: () => {}, remove: () => { did.taken++; } }; } }, store); return { api, did, store }; };
const heardOf = (api) => { const l = []; api.onEvent((n, d) => l.push([n, d])); return l; };

test('a line is taken apart into command, words and rest', () => {
  assert.deepEqual(parse('/give iron 5'), ['give', ['iron', '5'], 'iron 5']); assert.deepEqual(parse('/TAXI "Main Street" now'), ['taxi', ['Main Street', 'now'], '"Main Street" now']); assert.equal(parse('   '), null);
});
test('scripts get all four hooks, with their own object as this', () => {
  const { api } = make(), seen = []; api.registerScript({ name: 'A', n: 0, onStart(a) { seen.push(['start', a === api]); }, onTick(dt) { this.n += dt; }, onKeyDown(k) { seen.push(['key', k]); }, onEvent(n) { seen.push(['event', n]); } }); const s = api.scripts[0].s; api.tick(1); assert.equal(s.n, 0); api.start(); api.start(); api.tick(.5); api.tick(.25); api.key({ code: 'KeyG', defaultPrevented: false }); api.onEvent('party', {}); assert.equal(s.n, .75);
  assert.equal(seen.filter((x) => x[0] === 'start').length, 1); assert.ok(seen.some((x) => x[1] === 'KeyG') && seen.some((x) => x[1] === 'party') && seen.some((x) => x[1] === 'gameStarted')); let late = 0; api.registerScript({ name: 'B', onStart() { late++; } }); assert.equal(late, 1);
});
test('a script with mistakes is reported and switched off, the others go on', () => {
  const { api } = make(); let good = 0; api.registerScript({ name: 'Bad', onTick() { throw new Error('oops'); } }); api.registerScript({ name: 'Good', onTick() { good++; } }); api.start(); for (let i = 0; i < 60; i++) api.tick(.016); assert.equal(good, 60); const errors = api.log.filter((l) => l.kind === 'error'); assert.ok(errors.length >= 2 && errors.length < 8 && errors[0].text.includes('oops'));
});
test('commands and cheats: found whatever the case, cheats cost rating, a refused cheat does not', () => {
  const { api } = make(), log = heardOf(api); let got; api.registerCommand('Taxi', (a, rest) => { got = [a, rest]; return 'On its way'; }); assert.equal(api.run('/taxi to town'), true); assert.deepEqual(got, [['to', 'town'], 'to town']); assert.ok(api.log.some((l) => l.text === 'On its way')); assert.equal(api.run('/nothing'), false); assert.equal(api.run('/help taxi'), true);
  api.registerCheatCommand('rich', { ratingPenalty: 300, handler: () => { api.addCash(5); } }); api.registerCheatCommand('no', { ratingPenalty: 300, handler: () => false }); api.run('/rich'); api.run('/no'); assert.equal(api.getScore('criminal'), -300); assert.equal(api.getCash(), 5); assert.equal(log.filter((e) => e[0] === 'cheatUsed').length, 1);
});
test('rating: limits, titles and the two ends', () => {
  const { api } = make(), log = heardOf(api); api.addScore('criminal', 99999); assert.equal(api.getScore('criminal'), 10000); api.addScore('criminal', -99999); assert.equal(api.getScore('criminal'), -10000); assert.deepEqual(log.filter((e) => e[0] === 'onCriminalRatingThreshold').map((e) => e[1].state), ['ANGEL_ADMIN', 'CHICKEN']); assert.equal(stateOf(0), 'NORMAL');
  const good = new Set(), bad = new Set(); for (let i = 1; i <= 10; i++) { good.add(titleOf(i * 1000)); bad.add(titleOf(-i * 1000)); } assert.equal(good.size, 10); assert.equal(bad.size, 10); assert.equal(titleOf(999), titleOf(-999)); assert.throws(() => api.addScore('nothing', 1));
});
test('items and money are never less than nothing, and are remembered', () => {
  const store = disk(), { api } = make(store); assert.equal(api.giveItem('iron', 5), true); assert.equal(api.takeItem('iron', 9), false); assert.equal(api.countItem('iron'), 5); assert.throws(() => api.giveItem('unknown')); assert.equal(api.giveItem('iron', NaN), false); assert.equal(api.addCash(-1), false); assert.equal(api.addCash(120.4), true); api.addScore('criminal', 40);
  const again = make(store).api; assert.equal(again.countItem('iron'), 5); assert.equal(again.getCash(), 120); assert.equal(again.getScore('criminal'), 40); store.setItem('jade-save-1', '{"items":{"iron":-4,"gold":"x","<b>":3},"cash":-5,"scores":{"criminal":1e9}}'); const bent = make(store).api; assert.equal(bent.countItem('iron'), 0); assert.equal(bent.getItems().length, 0); assert.equal(bent.getCash(), 0); assert.equal(bent.getScore('criminal'), 10000); store.setItem('jade-save-1', 'nonsense'); assert.equal(make(store).api.getCash(), 0);
});
test('recipes take everything or nothing', () => {
  const { api } = make(); api.registerItem({ id: 'wrench', name: 'Wrench' }); api.registerRecipe({ benchType: 'toolbench', inputs: { iron: 3, gold: 1 }, output: { id: 'wrench', count: 2 } }); const [r] = api.recipesFor('toolbench'); api.giveItem('iron', 4); assert.equal(api.craft(r), false); assert.equal(api.countItem('iron'), 4); api.giveItem('gold', 1); assert.equal(api.craft(r), true); assert.deepEqual([api.countItem('iron'), api.countItem('gold'), api.countItem('wrench')], [1, 0, 2]);
});
test('things in the world: replaced, removed, and checked', () => {
  const { api, did } = make(); api.registerInteractable({ id: 'x', pos: [0, 0], onInteract() {} }); api.registerInteractable({ id: 'x', pos: [1, 0], onInteract() {} }); assert.equal(did.taken, 1); api.removeInteractable('x'); assert.equal(did.taken, 2); assert.throws(() => api.registerInteractable({ id: 'bad name!', onInteract() {} })); assert.throws(() => api.registerInteractable({ id: 'y' })); assert.throws(() => api.registerWorldButton({ id: 'b', onPress() {}, mesh: {} })); assert.throws(() => api.registerBlip({ id: 'b', visibility: 'SOMETIMES' })); api.registerBlip({ id: 'b', pos: [1, 2] }); assert.equal(api.blips.get('b').visibility, 'BOTH'); api.removeBlip('b'); assert.equal(api.blips.size, 0);
  let n = 0; api.openMenu({ title: 'T', choices: [{ text: 'a', go: () => { n++; } }, { text: 'b' }] }); did.menus[0].choices.forEach((c) => c.go()); assert.equal(n, 1);
});
test('markers of every shape notice who comes and goes', async () => {
  const you = { x: 9, y: 0, z: 0 }; for (const type of Object.keys(SHAPES)) { let inside = 0; const m = new Marker({ type, pos: [0, 0], scale: 2, enter: () => { inside++; }, exit: () => { inside--; } }, { height: ([x, z]) => new THREE.Vector3(x, 0, z), ready: async () => {} }); await null; await null; m.update(.016, 0, you, true); assert.equal(inside, 0, type); m.update(.016, 0, { x: 1, y: 0, z: 0 }, true); assert.equal(inside, 1, type); m.update(.016, 0, { x: 1, y: 0, z: 0 }, false); assert.equal(inside, 0, type); m.remove(); }
  assert.throws(() => new Marker({ type: 'nothing' }, {}), /nothing/);
});
test('only plain, short data travels, not too often, and what arrives is not trusted', () => {
  const { api, did } = make(), log = heardOf(api); assert.equal(sendable({ a: 'x'.repeat(5000) }), undefined); const ring = {}; ring.me = ring; assert.throws(() => api.broadcast('x', ring)); let ok = 0; for (let i = 0; i < 60; i++) if (api.broadcast('x', { i })) ok++; assert.equal(ok, 40); assert.equal(did.sent[0].t, 'api');
  api.heard({ n: 'ping', d: { n: 1, from: 'me' } }); assert.deepEqual(log.at(-1), ['ping', { n: 1, from: 'other' }]); const was = log.length; api.heard({ n: '<b>', d: 1 }); api.heard({ n: 7 }); assert.equal(log.length, was); for (let i = 0; i < 200; i++) api.heard({ n: 'flood', d: {} }); assert.ok(log.length - was <= 60);
});
test('a part from a script appears in the shop, and the guns of the cheat car do not', () => {
  const { api } = make(), car = CARS.find((c) => !c.saddle); api.registerCarCustomization({ slot: 'roof', id: 'test-light', name: 'Light', make() { throw new Error('bad part'); } }); const roof = SLOTS.find((s) => s.id === 'roof'), o = roof.options.find((x) => x[0] === 'test-light'); assert.ok(o); assert.doesNotThrow(() => o[2]({})); roof.options.splice(roof.options.indexOf(o), 1); assert.ok(!slotsFor(car).some((s) => s.id === 'front_guns')); assert.throws(() => api.registerCarCustomization({ slot: 'roof', id: 'x' }));
});
