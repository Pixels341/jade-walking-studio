import test from 'node:test';
import assert from 'node:assert/strict';
import { COURT, Court, LONG, SERVICE, SINGLE, netAt, paint } from '../src/tennis/court.js';
import { Ball, R, STEP, aim, lands, path } from '../src/tennis/ball.js';
import { MEET, box, meet, seen, serve, served, servePlace, shot, strain, strokeFor, timed, within } from '../src/tennis/shots.js';
import { Rally, Score } from '../src/tennis/score.js';

const rng = (s) => () => { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; s = Math.imul(s ^ s >>> 12, 0x297a2d39); return ((s ^ s >>> 15) >>> 0) / 4294967296; };

test('the lines are where they belong', () => {
  assert.equal(paint(0, LONG - .02), 'line'); assert.equal(paint(SINGLE - .01, 3), 'line'); assert.equal(paint(2, SERVICE - .01), 'line'); assert.equal(paint(0, 2), 'line'); assert.equal(paint(2, 3), 'in'); assert.equal(paint(4.8, 3), 'in'); assert.equal(paint(4.8, SERVICE - .01), 'in'); assert.equal(paint(0, 9), 'in'); assert.equal(paint(6, 3), 'out'); assert.equal(paint(0, LONG + .1), 'out');
  assert.ok(Math.abs(netAt(0) - .914) < 1e-9 && netAt(6.4) > 1.06 && netAt(7) === 0); const c = new Court(); assert.ok(c.inside(COURT.x, COURT.z) && c.apron(6, COURT.z) && !c.apron(6, COURT.z + 3)); assert.equal(c.far(COURT.x, COURT.z), 0);
});
test('a ball dropped from 2.54 m jumps up to about 1.4 m', () => { const b = new Ball().set({ x: 0, y: 2.54, z: 5 }, { x: 0, y: 0, z: 0 }); let up = 0, hit = false; for (let i = 0; i < 1.6 / STEP; i++) { if (b.step() === 'bounce') { if (hit) break; hit = true; } if (hit) up = Math.max(up, b.p.y); } assert.ok(up > 1.25 && up < 1.5, String(up)); });
test('the net stops a low ball and lets a high one pass', () => {
  const go = (y) => { const b = new Ball().set({ x: 0, y, z: -2 }, { x: 0, y: .5, z: 20 }), all = []; for (let i = 0; i < 400; i++) { const e = b.step(); if (e) all.push(e); } return [all, b.p.z]; };
  const [low, z] = go(.6); assert.equal(low[0], 'net'); assert.ok(z < 0); const [high, q] = go(1.6); assert.ok(!high.includes('net') && q > 0);
});
test('an aimed ball lands where it should and clears the net', () => {
  for (const [p, to, o] of [[{ x: 1, y: .9, z: -11 }, { x: -2, z: 9.5 }, { pace: 28, n: .6 }], [{ x: -3, y: .4, z: 10 }, { x: 3.2, z: -10 }, { pace: 30, n: .8 }], [{ x: 0, y: 1.1, z: -4 }, { x: 2, z: 3 }, { pace: 12, n: -.7 }], [{ x: 0, y: .8, z: 12 }, { x: 1, z: -10.4 }, { high: .95, n: .1 }]]) { const v = aim(p, to, o), l = lands(p, v, o.n); assert.ok(Math.hypot(l.x - to.x, l.z - to.z) < .22, JSON.stringify([l, to])); assert.ok(l.over > .1, String(l.over)); }
});
test('well hit shots go in, bad ones often do not', () => {
  const r = rng(7), rate = (good, how) => { let inn = 0; for (let i = 0; i < 160; i++) { const side = i % 2 ? 1 : -1, p = { x: (r() - .5) * 7, y: .5 + r() * .7, z: side * (9 + r() * 4) }, s = shot(p, side, { how, to: { side: [-1, 0, 1][i % 3], deep: [0, 1][i % 2] }, power: r(), good, r }), l = lands(p, s.v, s.n); if (l.over > -R * .4 && Math.abs(l.x) < SINGLE + R && Math.abs(l.z) < LONG + R && l.z * side < 0) inn++; } return inn / 160; };
  const fine = rate(1, 'drive'), bad = rate(.35, 'drive'); assert.ok(fine > .94, String(fine)); assert.ok(bad < .85, String(bad)); assert.ok(rate(1, 'slice') > .94); assert.ok(rate(1, 'lob') > .94);
});
test('aimed to the right it goes to the right as the hitter sees it', () => { for (const side of [-1, 1]) { const p = { x: 0, y: .9, z: side * 11 }, a = shot(p, side, { to: { side: 1 }, r: () => .5 }), b = shot(p, side, { to: { side: -1 }, r: () => .5 }); assert.ok(seen(a.to, { x: 0, z: 0 }, side).out > 2 && seen(b.to, { x: 0, z: 0 }, side).out < -2); } });
test('when you swing says where the ball goes', () => {
  for (const side of [-1, 1]) { const p = { x: 0, y: .9, z: side * 12 }, go = (off, kind) => { const m = timed(off, kind), s = shot(p, side, { to: { side: m.side, deep: m.deep }, power: m.power, good: m.good, stroke: kind, r: () => .5 }), l = lands(p, s.v, s.n); return { out: seen(l, { x: 0, z: 0 }, side).out, l, v: Math.hypot(s.v.x, s.v.z) }; };
    assert.ok(go(-.10, 'fore').out < -2, 'early forehand: left'); assert.ok(go(.12, 'fore').out > 2, 'late forehand: right'); assert.ok(go(-.12, 'back').out > 2, 'early backhand: right'); assert.ok(go(.12, 'back').out < -2, 'late backhand: left'); assert.ok(Math.abs(go(0, 'fore').out) < .6, 'on time: the middle');
    for (const k of ['fore', 'back']) for (const off of [-.12, -.07, 0, .07, .12]) { const { l } = go(off, k); assert.ok(Math.abs(l.x) < SINGLE && Math.abs(l.z) < LONG && l.z * side < 0 && l.over > 0, `${k} ${off} is in`); } assert.ok(Math.abs(go(-.23, 'fore').out) > SINGLE, 'far too early: out'); assert.ok(go(0, 'fore').v > go(.12, 'fore').v * 1.1, 'on time is fastest'); }
  assert.equal(timed(0).word, 'Perfect'); assert.ok(served(-.09).side < -.8 && served(.09).side > .8 && served(0).power > served(.1).power * 1.6);
});
test('serves go into the box across', () => {
  const r = rng(3); let inn = 0, fast = 0; for (let i = 0; i < 200; i++) { const side = i % 2 ? 1 : -1, even = i % 4 < 2, at = servePlace(side, even), s = serve({ ...at, y: 2.5 }, side, even, { to: [-1, 0, 1][i % 3], power: 1, good: 1, r }), l = lands({ ...at, y: 2.5 }, s.v, s.n), b = box(side, even); if (l.over > 0 && l.x > b.x0 && l.x < b.x1 && l.z > b.z0 && l.z < b.z1) inn++; fast = Math.max(fast, Math.hypot(s.v.x, s.v.y, s.v.z)); assert.ok(Math.sign(at.x) !== Math.sign(b.x0 + b.x1), 'across'); } assert.ok(inn / 200 > .8, String(inn)); assert.ok(fast > 40, String(fast));
});
test('somebody finds the place to meet a ball, and it is in reach there', () => {
  const r = rng(11); let ok = 0, n = 0; for (let i = 0; i < 80; i++) { const side = i % 2 ? 1 : -1, p = { x: (r() - .5) * 6, y: .9, z: -side * 11.5 }, s = shot(p, -side, { to: { side: (r() - .5) * 2, deep: r() }, power: r(), r }), b = new Ball().set(p, s.v, s.n), m = meet(path(b), { x: 0, z: side * 12.3 }, side, { speed: 5 }); assert.ok(m, 'a place'); n++; const q = seen(m.at, m, side); if (m.late < .05 && within(q, m.at.y) && strain(q, m.at.y, m.kind) < .5) ok++; } assert.ok(ok / n > .85, `${ok} of ${n}`);
  assert.equal(strokeFor({ out: .7, on: .4 }, 1), 'fore'); assert.equal(strokeFor({ out: -.6, on: .4 }, 1), 'back'); assert.equal(strokeFor({ out: .1, on: .3 }, 2.3), 'over'); assert.ok(strain({ out: MEET.fore.out, on: MEET.fore.on }, MEET.fore.up) < 1e-9);
});
test('counting: a game, deuce, advantage, the tiebreak', () => {
  const s = new Score('short', 0), N = ['A', 'B']; assert.equal(s.call(N), 'Love all'); s.win(0); assert.equal(s.call(N), '15 – love'); s.win(1); assert.equal(s.call(N), '15 all'); s.win(0); s.win(0); assert.deepEqual(s.shown(), ['40', '15']); s.win(1); s.win(1); assert.equal(s.call(N), 'Deuce'); s.win(1); assert.equal(s.call(N), 'Advantage B'); assert.equal(s.chance.what, 'Break point'); s.win(0); assert.equal(s.call(N), 'Deuce'); s.win(0); assert.equal(s.win(0), 'game'); assert.deepEqual(s.games, [1, 0]); assert.equal(s.server, 1);
  const game = (w) => { let r; for (let i = 0; i < 4; i++) r = s.win(w); return r; }; game(1); game(0); game(1); assert.ok(s.tie, 'two all'); assert.equal(s.server, 0); s.win(0); assert.equal(s.server, 1); s.win(0); assert.equal(s.server, 1); s.win(0); assert.equal(s.server, 0); for (let i = 0; i < 3; i++) s.win(0); assert.equal(s.chance.what, 'Match point'); assert.equal(s.win(0), 'match'); assert.equal(s.winner, 0); assert.deepEqual(Score.read(JSON.parse(JSON.stringify(s.pack()))).pack(), s.pack()); assert.equal(Score.read(['short', 1]), null); assert.equal(Score.read(null), null);
  const f = new Score('set'); for (let g = 0; g < 10; g++) for (let i = 0; i < 4; i++) f.win(g % 2); assert.deepEqual(f.games, [5, 5]); for (let i = 0; i < 4; i++) f.win(0); assert.equal(f.winner, null); for (let i = 0; i < 3; i++) f.win(0); assert.equal(f.win(0), 'match'); assert.deepEqual(f.games, [7, 5]);
});
test('who gets the point', () => {
  const t = new Rally(); t.hit(0, -1, true); assert.equal(t.event('bounce', { x: 2, z: 5 }), null); assert.deepEqual(t.event('bounce', { x: 2, z: 11 }), { to: 0, why: 'ace' }); t.hit(0, -1, true); assert.deepEqual(t.event('bounce', { x: -2, z: 5 }), { to: 1, why: 'fault' }); t.hit(0, -1, true); t.event('tape', {}); assert.deepEqual(t.event('bounce', { x: 2, z: 5 }), { to: null, why: 'let' });
  t.hit(1, 1); assert.deepEqual(t.event('bounce', { x: 0, z: 1 }), { to: 0, why: 'net' }); t.hit(1, 1); assert.deepEqual(t.event('bounce', { x: 4.3, z: -6 }), { to: 0, why: 'out' }); t.hit(1, 1); assert.equal(t.event('bounce', { x: 4.12, z: -6 }), null); assert.deepEqual(t.event('bounce', { x: 4.12, z: -9 }), { to: 1, why: 'winner' }); assert.equal(t.event('bounce', { x: 0, z: 0 }), null); t.hit(0, -1); assert.deepEqual(t.event('fence', { x: 0, z: 17 }), { to: 1, why: 'out' });
});
