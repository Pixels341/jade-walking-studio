// Whole matches with the game's own rules (tennis.js), without a picture: a test player whose swings are off by some hundredths of a second against the computer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COURT, keep } from '../src/tennis/court.js';
import { Ball } from '../src/tennis/ball.js';
import { Rally, Score } from '../src/tennis/score.js';
import { BEST } from '../src/tennis/shots.js';
import { LEVELS, Player, Tennis } from '../src/tennis/tennis.js';

const g = () => Math.sqrt(-2 * Math.log(1 - Math.random() * .9999)) * Math.cos(2 * Math.PI * Math.random());
export function play({ level = 'normal', length = 'set', err = .06, aim = +(process.env.AIM ?? .08), most = 3000 } = {}) {
  const T = Object.create(Tennis.prototype), C = { ...COURT, top: .12 }, log = []; Object.assign(T, { d: { map: { court: C }, sound: {}, toast() {} }, on: true, ball: new Ball(), rally: new Rally(), track: [], score: new Score(length, 0), faults: 0, settings: { kind: 'cpu', length, level, mine: 0 }, level: LEVELS[level], time: 0, debt: 0, moves: [] });
  T.players = [new Player(0, 'me', 'A'), new Player(1, 'cpu', 'B')]; for (const P of T.players) { P.swing = { go() {}, high: 2.3, size: 1, busy: false }; Object.assign(P.p, T.home(P)); } T.swingOf = (P) => P.swing; T.hand = (P) => ({ x: P.p.x, y: 1.6, z: P.p.z - P.side * .4 }); T.call = () => {}; T.write = () => {}; let hits = 0, clock = 0; const gone = T.gone.bind(T), settle = T.settle.bind(T), later = globalThis.setTimeout;
  T.gone = (P, s) => { hits++; gone(P, s); }; T.settle = (m) => { log.push({ to: m.to, why: m.why, hits, by: T.rally.by }); hits = 0; globalThis.setTimeout = () => 0; settle(m); globalThis.setTimeout = later; }; T.next(); const dt = 1 / 60, me = T.players[0];
  while (T.phase !== 'over' && clock < most) { clock += dt; T.time += dt; T.flow(dt); const n = Math.floor((T.debt += dt) * 240 + 1e-6); T.debt -= n / 240; for (let i = 0; i < n; i++) T.tickBall(); for (const P of T.players) { const go = T.steer(P); P.p.x += go.x * go.pace * dt; P.p.z += go.z * go.pace * dt; keep(P.p, P.side); }
    if (T.server === me) { if (T.phase === 'ready' && T.wait > .5) { T.press('drive'); me.off = g() * err * .6; } else if (T.phase === 'toss' && me.toss?.free && !me.hit && me.toss.f >= me.toss.best - .18 + me.off) T.press('drive'); } if (T.phase === 'rally' && T.rally.by === 1 && !me.hit && me.plan?.at) { if (me.bot !== me.plan) { me.bot = me.plan; const o = T.players[1].p, open = o.x * me.side > 0 ? -1 : 1; me.off = g() * err + aim * Math.random() * open * (me.plan.kind === 'back' ? -1 : 1); } if (me.due - T.time <= BEST - me.off && T.time >= me.again) T.press('drive', .5); } }
  const pts = log.filter((l) => l.to !== null), why = {}; for (const l of log) { const k = `${l.to === null ? '-' : l.to ? 'cpu' : 'me'} ${l.why}`; why[k] = (why[k] ?? 0) + 1; } return { over: T.phase === 'over', winner: T.score.winner, games: T.score.games, clock, points: pts.length, mine: pts.filter((l) => l.to === 0).length / pts.length, rally: pts.reduce((a, l) => a + l.hits, 0) / pts.length, why };
}
if (process.env.STATS) for (const level of (process.env.LEVEL ?? 'easy,normal,strong').split(',')) for (const err of (process.env.ERR ?? '.07').split(',').map(Number)) { const all = [], n = +process.env.STATS, why = {}; for (let i = 0; i < n; i++) all.push(play({ level, err, length: 'short' })); for (const a of all) for (const k in a.why) why[k] = (why[k] ?? 0) + a.why[k]; const m = (k) => (all.reduce((s, a) => s + a[k], 0) / n), t = m('points') * n; console.log(level, err, 'won', all.filter((a) => a.winner === 0).length + '/' + n, 'points', m('mine').toFixed(2), 'rally', m('rally').toFixed(1), 'min', (m('clock') / 60).toFixed(1), JSON.stringify(Object.fromEntries(Object.entries(why).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, Math.round(v / t * 100)])))); }
else {
  test('a match against the computer comes to an end', () => { const r = play({ level: 'normal', length: 'short', err: .06 }); assert.ok(r.over, JSON.stringify(r)); assert.ok(r.points >= 12); });
}
