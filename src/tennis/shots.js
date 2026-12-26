// Which shot somebody plays and where they have to stand for it. side: -1 or 1, the half of the court they are on (along z).
import { LONG, SERVICE, SINGLE, keep } from './court.js';
import { aim } from './ball.js';

const { hypot, abs, max, min, sign, PI, log, sqrt, cos } = Math, clamp = (x, a, b) => min(b, max(a, x));
/** Like luck: around 0, mostly within 1. */
export const luck = (r) => clamp(sqrt(-2 * log(1 - r() * .9999)) * cos(2 * PI * r()), -2.4, 2.4);
/** Where a ball is met best, seen from whoever hits it: to the right, forward and up. */
export const MEET = { fore: { out: .74, on: .46, up: .95 }, back: { out: -.62, on: .50, up: .95 }, over: { out: .16, on: .42, up: 2.35 } };
export const REACH = 1.55;
/** From the court to a person who looks at the net: right, forward. */
export const seen = (p, me, side) => ({ out: (p.x - me.x) * side, on: (me.z - p.z) * side });
/** Which stroke suits a ball there. */
export const strokeFor = (s, y) => (y > 1.82 && abs(s.out) < 1.1 ? 'over' : s.out >= .06 ? 'fore' : 'back');
/** How badly placed a ball is for a stroke; 0 is perfect. */
export function strain(s, y, kind = strokeFor(s, y)) { const m = MEET[kind]; return hypot((s.out - m.out) * (abs(s.out) > abs(m.out) ? 1 : .55), (s.on - m.on) * .9, max(0, abs(y - m.up) - .28) * .55); }
/** Whether arm and racket get there. */
export const within = (s, y) => abs(s.out) < REACH && s.on > -.55 && s.on < 1.35 && y > .10 && y < 2.85 && hypot(s.out, max(0, s.on), max(0, y - 1.3)) < 1.95;

/**
 * The best place to meet a ball: { x, z, t, kind, at: the point where it is hit }. way: its path. from: where the person is, speed: how fast they run, wait: before they set off.
 * Looks for a place they get to in time, with the ball at the right height, near where they already are.
 */
export function meet(way, from, side, { speed = 5, wait = .1, net = false } = {}) {
  let best = null, least = 1e9; for (const q of way) {
    if (q.z * side < .35 || q.n > 1 || q.y < .25 || q.y > 2.7) continue; if (!q.n && !net && q.y < 1.9 && abs(q.z) > 5.4) continue;   // let it bounce, unless near the net or for a smash
    for (const kind of q.y > 1.95 ? ['over'] : ['fore', 'back']) { const m = MEET[kind], spot = keep({ x: q.x - m.out * side, z: q.z + m.on * side }, side), d = hypot(spot.x - from.x, spot.z - from.z), late = wait + d / speed - q.t, cost = (late > 0 ? 3 + 12 * late : 0) + abs(q.y - m.up) * 1.25 + d * .16 + (kind === 'back' ? .16 : 0) + (kind === 'over' ? .25 : 0) + (q.n ? 0 : .35) + q.t * .12 + strain(seen(q, spot, side), q.y, kind); if (cost < least) { least = cost; best = { x: spot.x, z: spot.z, t: q.t, kind, at: { x: q.x, y: q.y, z: q.z }, late }; } }
  } return best;
}

/**
 * The shot itself. how: 'drive', 'slice', 'lob'; to: { side: -1 left .. 1 right as the hitter sees it, deep: -1 short .. 1 deep }; power 0..1; good 0..1: how well it was hit; r: random numbers.
 * -> { v, n, to, how }
 */
export function shot(p, side, { how = 'drive', to = {}, power = .5, good = 1, stroke = 'fore', volley = false, low = false, r = Math.random } = {}) {
  const left = clamp(to.side ?? 0, -1.5, 1.5), deep = clamp(to.deep ?? 0, -1, 1), away = -side, smash = stroke === 'over' && how === 'drive'; let x = left * side * (SINGLE - .62), z, o;
  if (how === 'lob') { z = LONG - 1.5 + .4 * deep; x *= .75; o = { high: .92 + .10 * power, n: .15 }; }
  else if (how === 'slice') { if (deep < -.4) { z = 2.5; o = { pace: 11.5, n: -.75, clear: .22 }; } else { z = 8.6 + 1.5 * deep; o = { pace: 15.5 + 6 * power, n: -.55, clear: .18 }; } }
  else if (smash) { z = 8.2 + 1.8 * deep; o = { pace: 29 + 13 * power, n: .15, clear: .10 }; }
  else if (volley) { z = 8.0 + 2.2 * deep; o = { pace: 16 + 9 * power, n: -.15, clear: .16 }; }
  else { z = deep < -.4 ? 6.2 : 9.0 + 1.55 * max(0, deep); o = { pace: 19 + 16 * power, n: .34 + .50 * power, clear: .22 + .25 * (1 - power) }; if (deep < -.4) o.pace *= .84; }
  const off = (1 - good) ** 1.4, wide = .20 + 1.9 * off, tall = .30 + 2.5 * off; x += luck(r) * wide * .62; z += luck(r) * tall * .62; if (o.pace) o.pace *= 1 - .22 * off; if (low || (off > .3 && r() < off * .42)) { o.clear = -.34; delete o.high; o.pace ??= 14; } // badly hit balls also end in the net
  z = max(1.0, z) * away; return { v: aim(p, { x, z }, o), n: o.n, to: { x, z }, how: smash ? 'smash' : volley && how === 'drive' ? 'volley' : how };
}
/** You run by yourself and only swing: the best moment to start is BEST seconds before the ball is there; up to EARLY before and LATE after that it is still hit. */
export const BEST = .20, EARLY = .24, LATE = .20;
/** What the moment does. off: seconds after the best one (below 0: early); force 0..1: how hard the swing was. A forehand hit early goes left, late right; a backhand the other way round. Far off it goes wide. */
export function timed(off, kind = 'fore', force = .6) { const q = max(0, 1 - abs(off) / .24), hand = kind === 'back' ? -1 : 1; return { side: clamp(off / .12, -1.5, 1.5) * hand, power: clamp(.28 + .46 * q + .30 * force, .15, 1), good: .80 + .20 * q, deep: .2 + .6 * q, word: abs(off) < .035 ? 'Perfect' : abs(off) > .14 ? (off < 0 ? 'Much too early' : 'Much too late') : off < -.07 ? 'Early' : off > .07 ? 'Late' : 'Good' }; }
/** The same for the serve: the ball is hit best at one height; early goes left, late right. */
export const served = (off, force = .6) => ({ side: clamp(off / .10, -1, 1), power: clamp(1 - abs(off) / .20, .15, 1) * (.8 + .2 * force) });
/** The box a serve has to go into. even: the first point of a game and every second after it. -> { x0, x1, z0, z1 } */
export function box(side, even) { const s = even ? -side : side, a = s * SINGLE, z = -side * SERVICE; return { x0: min(0, a), x1: max(0, a), z0: min(0, z), z1: max(0, z) }; }
/** Where the server stands, and where the other one waits. */
export const servePlace = (side, even) => ({ x: (even ? side : -side) * 1.05, z: side * (LONG + .32) }), waitPlace = (side, even) => ({ x: (even ? side : -side) * 3.25, z: side * (LONG + .75) });
/** to.side: -1 .. 1 as the server sees it. good: how well the ball was met. */
export function serve(p, side, even, { to = 0, power = .8, good = 1, second = false, r = Math.random } = {}) {
  const s = even ? -side : side, view = to * side, mid = SINGLE / 2, x = s * mid + view * (mid - .55), off = (1 - good) ** 1.3; const tx = x + luck(r) * (.13 + 1.15 * off), tz = (SERVICE - .78 - .5 * (second ? 1 : 0) + luck(r) * (.24 + 1.35 * off)) * -side;
  const o = { pace: (second ? 27 : 33) + (second ? 9 : 20) * power * (.55 + .45 * good), n: second ? .62 : .16, clear: off > .35 && r() < off * .6 ? -.3 : second ? .22 : .09 }; return { v: aim(p, { x: tx, z: tz }, o), n: o.n, to: { x: tx, z: tz }, how: 'serve' };
}
export const HOW = ['drive', 'slice', 'lob', 'smash', 'volley', 'serve'], dir = sign;
