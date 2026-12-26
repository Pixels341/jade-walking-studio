import test from 'node:test';import assert from 'node:assert/strict';
import * as B from '../src/venue/arcade/bowl.js';import * as R from '../src/venue/arcade/reel.js';import { kit, hand, HARD } from '../src/venue/arcade/clatter.js';
const all = (g) => { let r = g.next(), n = 0; while (!r.done) { n++; r = g.next(); } return [r.value, n]; }, list = (v) => (v instanceof Float32Array ? [v] : Array.isArray(v) ? v.flatMap(list) : v && typeof v === 'object' ? Object.values(v).flatMap(list) : []);
const RATE = 44100, thrown = (o, mask = 1023) => { const E = [], l = new B.Lane(mask, (...a) => E.push([...a, l.time])); l.roll(o); let n = 0; while (l.step() && n++ < 20000); return { l, E }; };
test('bowling sound: every piece is a clean, audible sound that dies away', () => {
  const [K, bites] = all(kit(RATE, [])); assert.ok(bites > 20, 'made in ' + bites + ' bites, so that the picture never stops');
  for (const [name, v] of Object.entries(K.once)) for (const x of list(v)) { let top = 0, bad = 0; for (const y of x) { if (!Number.isFinite(y)) bad++; top = Math.max(top, Math.abs(y)); } assert.equal(bad, 0, name); assert.ok(top > .02 && top < 2.5, name + ' peak ' + top); const end = x.subarray(-32).reduce((m, y) => Math.max(m, Math.abs(y)), 0); assert.ok(end < .06 * Math.max(1, top), name + ' ends with a click ' + end); }
});
test('bowling sound: what goes on has no seam', () => {
  const [K] = all(kit(RATE, [])); for (const [name, v] of Object.entries(K.long)) for (const x of list(v)) { let step = 0; for (let i = 1; i < x.length; i++) step = Math.max(step, Math.abs(x[i] - x[i - 1])); assert.ok(Math.abs(x[0] - x[x.length - 1]) <= step * 1.01, name + ' seam'); }
});
test('bowling sound: harder hits are louder and brighter', () => { for (const w of Object.keys(HARD)) { let g = 0, h = 0; for (let v = .1; v < 9; v += .1) { const o = hand(w, v); assert.ok(o.g >= g && o.h >= h && o.h <= 2, w); g = o.g; h = o.h; } } });
test('bowling sound: the lane tells of every contact with a place and a speed', () => {
  const { E } = thrown({ x: -.25, angle: -.0135, speed: 7.8, spin: .7 }), n = (w) => E.filter((e) => e[0] === w).length;
  for (const [w, v, x, z] of E) { assert.ok(typeof w === 'string' && [v, x, z].every(Number.isFinite), JSON.stringify([w, v, x, z])); assert.ok(v >= 0 && v < 25 && z > -1 && z < 20.5 && Math.abs(x) < 1.6, JSON.stringify([w, v, x, z])); }
  assert.ok(n('ball') >= 1 && n('pin') > 8 && n('deck') > 5 && n('drop') > 3, 'ball ' + n('ball') + ' pin ' + n('pin')); assert.equal(E.find((e) => ['ball', 'pin'].includes(e[0]))[0], 'ball', 'the ball comes first');
  const g = thrown({ x: .30, angle: .05, speed: 7.4, spin: 0 }); assert.equal(g.E.filter((e) => e[0] === 'gutter').length, 1); assert.ok(!g.E.some((e) => e[0] === 'ball'));
});
test('bowling replay: the lane worked out again falls exactly the same way', () => { for (const x of [-.25, -.1, .06]) { const o = { x, angle: x / 20, speed: 7.8, spin: .6 }, a = thrown(o), b = thrown(o); assert.equal(a.l.hit, b.l.hit); assert.deepEqual(a.E, b.E); assert.equal(a.l.standing, b.l.standing); } });
test('bowling camera: every shot is a real place, never in a wall, the ball return, the wood or the panel', () => {
  for (const name of Object.keys(R.SHOTS)) for (let lane = 0; lane < 4; lane++) for (const s of [-1, 1]) for (const aim of [-.42, 0, .42]) for (let t = 0; t < 5; t += .25) for (let z = .1; z < 19.7; z += 1.4) {
    if (['lead', 'chase', 'glide'].includes(name) && z > R.TURN_TO + .3) continue;   // then the pins have the picture
    const side = lane % 2 ? 1 : -1, pz = -3.4 + Math.min(3.1, t * 2.4), o = R.shot(name, { side, room: lane === 1 || lane === 2, s, x: aim, z, px: aim - .19, pz, aim, q: Math.min(1, t), t }), [x, h, l] = o.p, tag = name + ' lane ' + lane + ' ' + JSON.stringify(o.p);
    assert.ok([...o.p, ...o.t, o.fov, o.roll ?? 0].every(Number.isFinite), tag); assert.ok(o.fov > 25 && o.fov < 95 && h > .10 && h < 2.6, tag); assert.ok(l < 19.68, tag); assert.ok(Math.hypot(...o.p.map((v, i) => v - o.t[i])) > .3, tag);
    if (lane === 0) assert.ok(x > -1.18, tag + ' wall'); if (name === 'lead' || name === 'chase' || name === 'glide') continue;
    if (l > 17.84) assert.ok(h < .945 && Math.abs(x) < .76, tag + ' inside the pin box'); const hood = -side * .95; assert.ok(!(l < -1.8 && l > -3.5 && h < .82 && Math.abs(x - hood) < .22), tag + ' ball return');
  }
});
test('bowling camera: a throw looks different each time, and the replay never shows the same side again', () => { const L = [0, 1, 2, 3].map((n) => R.take(n)); assert.equal(new Set(L.map((k) => k.hit)).size > 2, true); for (let n = 0; n < 12; n++) { const k = R.take(n); for (const w of ['run', 'ball', 'hit']) assert.ok(R.SHOTS[k[w]], k[w]); const r = R.again(n, k.hit); assert.ok(R.SHOTS[r]); assert.notEqual(r, k.hit); assert.equal(R.take(n, true), R.CALM); } });
test('bowling camera: time slows before the pins and runs normally when they are hit', () => { assert.equal(R.pace(10, 0), 1); assert.ok(R.pace(17.9, 0) < .5); assert.equal(R.pace(17.9, 2.4), 1); for (let z = 0; z < 20; z += .1) assert.ok(R.pace(z, 0) >= .35 && R.pace(z, 0) <= 1); });
