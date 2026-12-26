import test from 'node:test';
import assert from 'node:assert/strict';
import { CELL, Wash, soilAt } from '../src/drive/wash.js';

const spec = { base: 1.35, radius: .33, long: 2.2, saddle: false }, wheels = [[.75, 1.35], [-.75, 1.35], [.75, -1.35], [-.75, -1.35]];
/** A plain box as a car. */
function box() {
  const w = new Wash({ half: [.9, 2.2], high: 1.4 }, spec, wheels), X = [-.9, .9], Y = [.15, 1.3], Z = [-2.2, 2.2], quad = (a, b, c, d) => { w.triangle(a, b, c); w.triangle(a, c, d); };
  for (const x of X) quad([x, Y[0], Z[0]], [x, Y[1], Z[0]], [x, Y[1], Z[1]], [x, Y[0], Z[1]]); for (const z of Z) quad([X[0], Y[0], z], [X[1], Y[0], z], [X[1], Y[1], z], [X[0], Y[1], z]); quad([X[0], Y[1], Z[0]], [X[1], Y[1], Z[0]], [X[1], Y[1], Z[1]], [X[0], Y[1], Z[1]]); w.close(); return w;
}
const shoot = (w, from, to, dt, wide) => { const d = to.map((v, k) => v - from[k]), l = Math.hypot(...d), dir = d.map((v) => v / l), h = w.meet(from, dir, 12); if (!h) return null; const p = from.map((v, k) => v + dir[k] * h.t); return { ...h, p, off: w.spray(p, dt, wide) }; };

test('water stops at the side it comes from', () => {
  const w = box(), h = w.meet([4, .8, 0], [-1, 0, 0], 12); assert.ok(h); assert.ok(Math.abs(4 - h.t - .9) < CELL * 1.2); assert.ok(w.normal(h.cell, [-1, 0, 0])[0] > .9); assert.equal(w.meet([4, 3, 0], [-1, 0, 0], 12), null); assert.equal(w.meet([4, .8, 0], [1, 0, 0], 12), null);
});
test('only the place that is hit gets clean, and what lies below it a little', () => {
  const w = box(); w.judge(1, 1); assert.ok(w.share > .999); for (let i = 0; i < 40; i++) shoot(w, [4, .9, .3], [.9, .9, .3], 1 / 60); const at = (x, y, z) => w.left[w.cell(x, y, z)];
  assert.ok(at(.9, .9, .3) < .1, 'hit'); assert.ok(at(.9, .5, .3) < .75, 'below'); assert.ok(at(.9, .5, .3) > at(.9, .9, .3)); assert.equal(at(-.9, .9, .3), 1); assert.ok(at(.9, .9, 1.4) > .98, 'beside'); w.count(); assert.ok(w.share < 1 && w.share > .8);
});
test('somebody who walks round the car once has it nearly clean, in a sensible time', () => {
  const w = box(); w.judge(1, 1); let t = 0; const go = (from, to, a, b) => { const n = Math.ceil(Math.hypot(...a.map((v, k) => b[k] - v)) / .9 * 60); for (let i = 0; i <= n; i++) { const m = a.map((v, k) => v + (b[k] - v) * i / n); shoot(w, from.map((v, k) => v || m[k]), m, 1 / 60, .26); t += 1 / 60; } };
  for (const y of [.85, .42]) { go([3.5, 1.1, 0], 0, [.9, y, -2.2], [.9, y, 2.2]); go([0, 1.1, 4.5], 0, [.9, y, 2.2], [-.9, y, 2.2]); go([-3.5, 1.1, 0], 0, [-.9, y, 2.2], [-.9, y, -2.2]); go([0, 1.1, -4.5], 0, [-.9, y, -2.2], [.9, y, -2.2]); }
  w.count(); assert.ok(w.share < .16, 'left ' + w.share); assert.ok(t > 15 && t < 45, 'seconds ' + t);
});
test('new mud covers the clean places again, and drying ends', () => {
  const w = box(); w.judge(1, 1); for (let i = 0; i < 30; i++) shoot(w, [4, .9, .3], [.9, .9, .3], 1 / 60); w.dry(.1); assert.ok(w.damp); for (let i = 0; i < 200; i++) w.soil(.05); assert.equal(w.touched, false); assert.equal(w.left[w.cell(.9, .9, .3)], 1); for (let i = 0; i < 40; i++) w.dry(4); assert.equal(w.dry(1), false); assert.equal(w.damp, false);
});
test('a turning wheel spreads what is left all around', () => {
  const w = box(); for (let i = 0; i < 30; i++) shoot(w, [4, .5, 1.35], [.9, .5, 1.35], 1 / 60); const q = [w.cell(.8, .55, 1.35), w.cell(.8, .1, 1.35)], gap = Math.abs(w.left[q[0]] - w.left[q[1]]); for (let i = 0; i < 60; i++) w.roll(.1); assert.ok(gap > .2); assert.ok(Math.abs(w.left[q[0]] - w.left[q[1]]) < .02);
});
test('the picture gets bytes, and only when something changed', () => {
  const w = box(); assert.ok(w.bake()); assert.equal(w.bake(), false); assert.equal(w.data[0], 255); w.spray([.9, .9, .3], .5); assert.ok(w.bake()); assert.ok(w.data[w.cell(.9, .9, .3) * 2] < 40); assert.ok(w.data[w.cell(.9, .9, .3) * 2 + 1] > 200);
});
test('mud sits low and behind the wheels, nowhere on the roof', () => { assert.ok(soilAt(.85, .35, -1.9, 1, spec) > .6); assert.ok(soilAt(.0, 1.3, 0, 1, spec) < .02); assert.ok(soilAt(.3, .4, .7, .5, { ...spec, saddle: true }) > .2); });
