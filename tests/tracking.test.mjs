import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Follower } from '../src/filters.js';
import { fromCrops, handCrops, heldCrops, plausibleHand, trackingProfile } from '../src/tracking/wide-profile.js';

const noise = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 - .5; }; })();

test('A moving point is shown where it is by now, a resting one does not tremble', () => {
  const f = new Follower(3, [[0, 2, .005], [2, 1, .009]]); f.setParams({ noise: 2.2, calm: .13, quick: .65, turn: .35, reach: .14 });
  for (let i = 0; i <= 30; i++) f.filter([i / 30 * 1.2, 0, 0], i / 30);                      // 1.2 metres a second
  assert.ok(Math.abs(f.at(1.04)[0] - 1.248) < .012, 'behind by ' + (1.248 - f.at(1.04)[0]));
  let far = 0; f.reset(); let last = null; for (let i = 0; i < 60; i++) { f.filter([noise() * .008, noise() * .008, noise() * .014], i / 30); const x = f.at(i / 30 + .04)[0]; if (last !== null) far = Math.max(far, Math.abs(x - last)); last = x; }
  assert.ok(far < .0015, 'trembles by ' + far);
});
test('A movement that ends does not shoot far beyond its end', () => {
  const f = new Follower(3, [[0, 3, .005]]); f.setParams({ noise: 2.2, calm: .13, quick: .65, turn: .35, reach: .14 }); let top = 0;
  for (let i = 0; i < 40; i++) { const t = i / 30, s = Math.min(1, t / .35), x = .5 * s * s * (3 - 2 * s); f.filter([x, 0, 0], t); for (const a of [.04, .055, .07]) top = Math.max(top, f.at(t + a)[0]); }
  assert.ok(top < .56, 'reached ' + top); assert.ok(Math.abs(f.at(40 / 30)[0] - .5) < .01);
});
test('Hands far from the camera get a square each, and what is found there lands in the right place', () => {
  const lm = Array.from({ length: 33 }, () => ({ x: .5, y: .5, z: 0, visibility: .9 })), put = (i, x, y) => { lm[i] = { x, y, z: 0, visibility: .9 }; };
  put(11, .55, .4); put(12, .45, .4); put(23, .53, .65); put(24, .47, .65); put(13, .65, .4); put(15, .75, .35); put(17, .77, .34); put(19, .77, .33); put(14, .35, .4); put(16, .25, .35); put(18, .23, .34); put(20, .23, .33);
  const crops = handCrops(lm, 1280, 720); assert.equal(crops.filter(Boolean).length, 2); assert.ok(crops[0].x < .76 * 1280 && crops[0].x + crops[0].size > .76 * 1280);
  const tile = 320, gap = 16, wide = 2 * tile + gap, at = (k, x, y) => ({ x: (k * (tile + gap) + (x * 1280 - crops[k].x) / crops[k].size * tile) / wide, y: (y * 720 - crops[k].y) / crops[k].size, z: 0 });
  const hand = (k, x, y) => ({ score: .9, label: '', world: [], landmarks: Array.from({ length: 21 }, (_, i) => at(k, x + i * .001, y)) });
  const out = fromCrops([hand(0, .75, .35), hand(1, .25, .35)], crops, tile, gap, 1280, 720); assert.equal(out.length, 2);
  assert.ok(Math.abs(out[0].landmarks[0].x - .75) < 1e-6 && Math.abs(out[1].landmarks[0].y - .35) < 1e-6); assert.ok(out.every((h) => plausibleHand(h, lm, 1280, 720)));
  assert.equal(plausibleHand({ landmarks: out[0].landmarks.map((l) => ({ ...l, x: .5, y: .9 })) }, lm, 1280, 720), false);
  assert.equal(heldCrops([{ x: crops[0].x + 2, y: crops[0].y, size: crops[0].size }, null], crops)[0], crops[0]);
  put(11, .75, .4); put(12, .25, .4); assert.equal(handCrops(lm, 1280, 720), null);       // close to the camera: the whole picture
});
test('Quick response uses the exact body model, unless the processor has to do the work', () => {
  const s = { fastResponse: true, poseModel: 'full', resolution: '1280x720', bodyMode: 'auto' };
  assert.equal(trackingProfile({ ...s, gpu: true }).poseModel, 'full'); assert.equal(trackingProfile({ ...s, gpu: false }).poseModel, 'lite');
});
