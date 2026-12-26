// The automatic picture size: it helps where the graphics card is too slow, and leaves everything alone where that would change nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Fit, LEAST, STEPS } from '../src/photo/fit.js';

/** A computer: how long the processor and the graphics card (for a full picture) need, and how many pictures its screen shows. */
function play(fit, { cpu, gpu, base = 0, hz = 120, height = 2160, seconds = 60, noise = .06 }) {
  let seed = 3, t = 0, changes = 0; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), frame = 1000 / hz, seen = [];
  while (t < seconds * 1000) { const c = cpu * (1 + (rnd() - .5) * noise), g = base + gpu * fit.k ** 2 * (1 + (rnd() - .5) * noise), gap = Math.max(frame, c, g); t += gap; if (fit.tick(gap, c, height)) changes++; seen.push(fit.k); } return { changes, end: seen.at(-1), low: Math.min(...seen), late: seen.slice(-Math.floor(seen.length / 3)) };
}
/** Until the game knows what the screen can do. */
const warm = (o = {}) => { const f = new Fit(); play(f, { cpu: 3, gpu: 3, seconds: 5, ...o }); return f; };

test('a fast screen is recognized', () => { assert.equal(warm().screen, 120); assert.equal(warm({ hz: 60 }).screen, 60); assert.equal(warm({ hz: 144 }).screen, 144); assert.ok(Math.abs(warm({ hz: 144 }).goal - 1000 / 120 * 1.09) < 1e-9); });
test('that the screen could show more is found out even if the graphics card never kept up with it', () => { const f = new Fit(), r = play(f, { cpu: 5, gpu: 16 }); assert.equal(f.screen, 120); assert.ok(16 * r.end ** 2 <= 9.1, 'step ' + r.end); const g = new Fit(), s = play(g, { cpu: 5, gpu: 8, hz: 60 }); assert.equal(s.end, 1); assert.ok(s.changes <= 2, s.changes + ' changes'); });
test('a graphics card that is too slow gets fewer dots, and the pictures come in time', () => { const f = warm(), r = play(f, { cpu: 5, gpu: 14 }); assert.ok(r.end < .85 && r.end >= .54, 'step ' + r.end); assert.ok(14 * r.end ** 2 <= 9.1, 'time ' + 14 * r.end ** 2); });
test('if the processor is what takes long, the picture stays as fine as it was', () => { const f = warm(), r = play(f, { cpu: 23, gpu: 9, seconds: 120 }); assert.equal(r.low, 1); });
test('if fewer dots do not help, they are given back', () => { const f = warm(), r = play(f, { cpu: 9, gpu: .5, base: 16, seconds: 90 }); assert.equal(r.end, 1); assert.ok(r.changes <= 5, r.changes + ' changes'); });
test('as soon as there is time again, the picture gets fine again', () => { const f = warm(); play(f, { cpu: 5, gpu: 14 }); assert.ok(f.k < 1); play(f, { cpu: 5, gpu: 6, seconds: 150 }); assert.equal(f.k, 1); });
test('at the edge it does not swing to and fro', () => { const f = warm(), r = play(f, { cpu: 5, gpu: 12, seconds: 600 }); assert.ok(r.changes < 24, r.changes + ' changes in ten minutes'); });
test('when the memory of the card is full, the long waits count even if the usual picture comes in time', () => {
  const f = warm(), run = (tight, seconds) => { let t = 0, n = 0, long = 0; const from = seconds * 500; while (t < seconds * 1000) { const wait = tight && ++n % 14 === 0 ? 105 * Math.max(0, f.k ** 2 - .45) / .55 : 0, gap = 25 + wait; t += gap; if (t > from && wait > 40) long++; f.tick(gap, 24 + wait, 2160); } return long; };
  run(true, 60); assert.ok(f.k <= .72, 'step ' + f.k); assert.equal(run(true, 60), 0); run(false, 900); assert.equal(f.k, 1);
});
test('a normal screen is never drawn with fewer dots', () => { const f = warm(), r = play(f, { cpu: 5, gpu: 30, height: 1080 }); assert.equal(r.low, 1); assert.ok(STEPS.every((k) => k > 0 && k <= 1)); assert.equal(f.last(LEAST), 0); });
test('a smaller window puts it right at once, and a pause does not count', () => { const f = warm(); play(f, { cpu: 5, gpu: 20 }); assert.ok(f.k < 1); assert.equal(f.tick(9, 4, 1080), true); assert.equal(f.k, 1); assert.equal(f.tick(4000, 4, 2160), false); });
