// How a bowling lane sounds, worked out from what it is made of: a pin is 38 cm of coated maple, a lane is a big slab, the walls beside the pins are panels.
// Every blow is a short push (the harder, the shorter) on a set of ringing modes. No recordings. Pure maths: lanesound.js plays it.
const { sin, cos, exp, min, max, abs, PI, round, floor, sqrt, tanh } = Math;
/** Dice that always fall the same way, so that every start sounds alike. */
const dice = (s = 9) => () => (s = (s * 48271) % 2147483647) / 2147483647;

/** Lets a push ring. modes: [frequency, how long it takes to fall to a third in ms, how loud]; push: how long the contact lasts in ms. */
export function ring(rate, modes, push, len, R = Math.random, spread = .05) {
  const n = round(len * rate), out = new Float32Array(n), c = max(2, round(push / 1000 * rate)), P = new Float32Array(c); let sum = 0; for (let i = 0; i < c; i++) sum += P[i] = sin(PI * (i + .5) / c) ** 2; const own = 1 + spread * (R() * 2 - 1);
  for (const [f0, ms, g] of modes) {
    const f = f0 * own * (1 + spread * .25 * (R() * 2 - 1)); if (f > rate * .45) continue; const w = 2 * PI * f / rate, r = exp(-1000 / (ms * (.88 + .24 * R()) * rate)), a = 2 * r * cos(w), b = -r * r, k = g * sin(w) * (.85 + .3 * R()) / sum; let y1 = 0, y2 = 0;
    for (let i = 0; i < n; i++) { const y = a * y1 + b * y2 + (i < c ? P[i] * k : 0); y2 = y1; y1 = y; out[i] += y; }
  }
  return out;
}
/** A band of noise as a function: call it for every sample. */
const band = (rate, f, q) => { const w = 2 * PI * f / rate, al = sin(w) / (2 * q), a0 = 1 + al, b = al / a0, a1 = 2 * cos(w) / a0, a2 = -(1 - al) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return (x) => { const y = b * (x - x2) + a1 * y1 + a2 * y2; x2 = x1; x1 = x; y2 = y1; return y1 = y; }; };
/** Adds a rush of air or a scrape: f, q the band, up and down in ms. */
export function rush(out, rate, R, { f, q = .8, up = .3, down = 5, g = 1, at = 0, to = f }) { const s = round(at * rate), k = band(rate, f, q), k2 = to === f ? null : band(rate, to, q), n = min(out.length - s, round((up + down * 7) / 1000 * rate)), U = up / 1000 * rate, D = down / 1000 * rate; for (let i = 0; i < n; i++) { const x = R() * 2 - 1, e = i < U ? i / U : exp(-(i - U) / D), m = k2 ? i / n : 0; out[s + i] += g * e * (k(x) * (1 - m) + (k2 ? k2(x) * m : 0)); } return out; }
const lay = (out, x, at, g, rate, pace = 1) => { const s = round(at * rate), n = min(floor(x.length / pace) - 1, out.length - s); for (let i = 0; i < n; i++) { const p = i * pace, j = floor(p), k = p - j; out[s + i] += g * (x[j] + (x[j + 1] - x[j]) * k); } return out; };
/** The pins stand in a box that is open to the front: every blow comes back from its walls within a few thousandths of a second, duller each time. */
const boxed = (x, rate, much = 1) => { const y = Float32Array.from(x), n = x.length; for (const [ms, g, dull] of [[3.1, .30, .5], [4.6, -.26, .4], [7.9, .20, .3], [12.3, .13, .22]]) { const d = round(ms / 1000 * rate); let l = 0; for (let i = d; i < n; i++) { l += (x[i - d] - l) * dull; y[i] += much * g * l; } } return y; };
const peak = (x) => { let p = 1e-9; for (const v of x) p = max(p, abs(v)); return p; };
/** As loud as wanted, without a step at the end. */
const level = (x, g) => { const k = g / peak(x), n = x.length, e = min(n, 400); for (let i = 0; i < n; i++) x[i] *= k * (i > n - e ? (n - i) / e : 1); return x; };
/** Takes the lowest rumble away, which small loudspeakers only choke on. */
const thin = (x, rate, f) => { const k = 1 - exp(-2 * PI * f / rate); let a = 0; for (let i = 0; i < x.length; i++) { a += (x[i] - a) * k; x[i] -= a; } return x; };
const dull = (x, rate, f) => { const k = 1 - exp(-2 * PI * f / rate); let a = 0, b = 0; for (let i = 0; i < x.length; i++) { a += (x[i] - a) * k; b += (a - b) * k; x[i] = b; } return x; };

// ---------------------------------------------------------------- what rings, and how
/** Maple with a narrow neck: it bends at 1.3, 2.9 and 4.8 kHz, twice each because it is never quite round, and the plastic coat lets nothing ring for long. */
const PIN = [[1285, 8.5, 1], [1352, 7, .7], [2110, 5, .55], [2890, 4.8, 1.05], [3080, 4.2, .75], [3720, 3.4, .7], [4780, 2.9, .95], [5650, 2.3, .6], [6900, 1.9, .65], [8600, 1.4, .4], [612, 8, .42], [236, 11, .16]];
const some = (k, L = PIN) => L.map(([f, ms, g]) => [f, ms, g * k]);
const BALLON = [[178, 15, .60], [305, 11, .62], [468, 8, .52], [760, 5, .34], [1710, 3, .25]], DECK = [[132, 20, .42], [214, 17, .62], [332, 13, .62], [476, 9, .52], [820, 5, .36], [1240, 3.5, .2]], WALL = [[104, 36, .34], [149, 33, .46], [197, 30, .58], [262, 25, .62], [344, 20, .56], [451, 15, .5], [604, 11, .42], [880, 7, .26]], CUSHION = [[82, 30, .35], [131, 25, .7], [212, 16, .7], [340, 10, .4]];
/** Three hands: soft, firm and hard; the harder, the shorter the contact and the brighter the sound. */
const HAND = [{ push: .40, snap: .20 }, { push: .20, snap: .50 }, { push: .11, snap: .85 }];
const blow = (rate, R, modes, h, len, much = 1) => { const { push, snap } = HAND[h], x = ring(rate, modes, push * (.9 + .2 * R()), len, R, .08); rush(x, rate, R, { f: 4000 + 1400 * R(), q: .6, up: .1, down: 1.4, g: snap * 1.7 }); thin(x, rate, 110); return boxed(x, rate, much); };

/** Everything that is heard once: name to a list of takes. yields between the pieces so that the page goes on. */
function* pieces(rate) {
  const R = dice(77), K = {}, takes = function* (name, n, f, g) { const L = K[name] = []; for (let i = 0; i < n; i++) { L.push(level(f(i), g * (.94 + .12 * R()))); yield; } };
  for (let h = 0; h < 3; h++) {
    const loud = [.42, .62, .85][h];
    yield* takes('ball' + h, 4, () => blow(rate, R, [...BALLON, ...some(1.0)], h, .20), loud); yield* takes('pin' + h, 6, () => blow(rate, R, [...some(1), ...some(.55).map(([f, m, g]) => [f * (.94 + .12 * R()), m, g])], h, .16), loud);
    yield* takes('deck' + h, 4, () => blow(rate, R, [...DECK, ...some(.42)], h, .18, .6), loud); yield* takes('side' + h, 3, () => blow(rate, R, [...WALL, ...some(.36)], h, .26, .8), loud);
  }
  // the pit: a heavy cushion with a curtain in front, everything in it is dull
  yield* takes('back', 3, () => { const x = ring(rate, [...CUSHION, ...some(.10)], 2.4, .28, R); rush(x, rate, R, { f: 260, q: .7, up: 2, down: 26, g: .9 }); return thin(dull(x, rate, 1300), rate, 90); }, .30);
  yield* takes('pit', 2, () => { const x = ring(rate, [[58, 60, .55], [87, 50, .8], [134, 36, .8], [212, 22, .7], [330, 13, .45], [520, 8, .22]], 1.9, .62, R); rush(x, rate, R, { f: 300, q: .6, up: 2, down: 46, g: 1.7 }); rush(x, rate, R, { f: 900, q: .7, up: 10, down: 55, g: .8, at: .045 }); return thin(x, rate, 70); }, .62);
  yield* takes('drop', 4, () => dull(blow(rate, R, [...some(1), ...some(.28, CUSHION)], 0, .15, 1.4), rate, 2600), .24);                 // a pin that falls among the others down there
  // the ball leaves the hand, the bowler's shoes, the ball in the gutter
  yield* takes('land', 3, () => { const x = new Float32Array(round(rate * .55)), one = () => ring(rate, [[92, 40, .55], [138, 33, .75], [206, 25, .85], [312, 16, .75], [468, 10, .55], [720, 6, .4], [1180, 3.5, .28], [1900, 2, .16]], .75, .30, R); lay(x, one(), 0, 1, rate); lay(x, one(), .085 + .03 * R(), .34, rate); lay(x, one(), .155 + .03 * R(), .12, rate); rush(x, rate, R, { f: 1500, q: .7, up: .4, down: 3, g: .30 }); return x; }, .85);
  yield* takes('step', 5, () => { const x = ring(rate, [[124, 15, .6], [193, 13, .8], [296, 9, .6], [470, 6, .4], [810, 4, .22]], 1.7, .14, R); rush(x, rate, R, { f: 900 + 500 * R(), q: .7, up: 1.5, down: 9, g: .26 }); return x; }, .34);
  yield* takes('slide', 2, () => { const x = new Float32Array(round(rate * .52)); rush(x, rate, R, { f: 1500, to: 2700, q: .9, up: 110, down: 62, g: 1 }); rush(x, rate, R, { f: 420, q: .8, up: 60, down: 45, g: .4 }); return x; }, .17);
  const TUB = [[118, 50, .5], [177, 42, .7], [291, 34, .9], [432, 24, .85], [645, 16, .65], [1030, 9, .5], [1620, 5, .3]];
  yield* takes('gutter', 2, () => { const x = new Float32Array(round(rate * .75)); for (const [at, g] of [[0, 1], [.105, .55], [.19, .32], [.262, .18]]) lay(x, ring(rate, TUB, .7, .4, R), at + .012 * R(), g, rate); rush(x, rate, R, { f: 1300, q: .8, up: .5, down: 6, g: .35 }); return x; }, .72);
  // the machine: the bar comes down, the pins are swept away, ten new ones are put down, the ball comes back
  yield* takes('bar', 2, () => { const x = ring(rate, [[172, 34, .9], [305, 28, .7], [712, 26, .45], [1138, 34, .32], [1846, 24, .30], [2790, 15, .22]], .34, .42, R); lay(x, ring(rate, [[150, 26, .6], [880, 16, .5]], .6, .2, R), .062, .4, rate); return x; }, .42);
  yield* takes('tumble', 2, () => { const x = new Float32Array(round(rate * 1.15)); rush(x, rate, R, { f: 520, q: .7, up: 160, down: 95, g: .5 }); for (let i = 0; i < 17; i++) { const at = .05 + .85 * R() ** .8, k = i % 3 ? K.pin0[i % 6] : K.drop[i % 4]; lay(x, k, at, .35 + .6 * R(), rate, .84 + .3 * R()); } return dull(x, rate, 3400); }, .50);
  yield* takes('set', 2, () => { const x = new Float32Array(round(rate * 1.0)); for (let i = 0; i < 10; i++) lay(x, K[i % 2 ? 'deck0' : 'deck1'][i % 4], .50 + .055 * R() + (i % 4) * .005, .7 + .5 * R(), rate, .92 + .2 * R()); lay(x, ring(rate, [[140, 30, .7], [262, 24, .8], [905, 14, .5]], .7, .3, R), .02, .42, rate); lay(x, ring(rate, [[196, 26, .8], [410, 18, .7], [1290, 12, .5]], .6, .3, R), .74, .36, rate); return x; }, .46);
  yield* takes('clack', 3, () => { const x = ring(rate, [[1135, 8, 1], [1790, 6.5, .8], [2580, 5, .5], [264, 11, .5], [520, 8, .35], [3900, 3, .4]], .17, .14, R); rush(x, rate, R, { f: 3200, q: .8, up: .1, down: .9, g: .3 }); return x; }, .55);
  yield* takes('lift', 1, () => { const x = new Float32Array(round(rate * .95)); rush(x, rate, R, { f: 240, to: 430, q: 1.6, up: 260, down: 90, g: 1.4 }); rush(x, rate, R, { f: 900, q: 1, up: 200, down: 80, g: .22 }); lay(x, ring(rate, [[108, 34, 1], [182, 26, .7], [330, 15, .4]], 2.4, .3, R), .60, .9, rate); return x; }, .42);
  yield* takes('whoosh', 1, () => { const x = new Float32Array(round(rate * .95)); rush(x, rate, R, { f: 190, to: 900, q: .7, up: 330, down: 85, g: 1 }); return x; }, .30);
  yield* crowd(rate, R, K);
  return K;
}
/** People clapping: everyone at their own pace with their own hands, and one or two who call out. */
function* crowd(rate, R, K) {
  for (const [name, people, sec, g] of [['clap', 9, 1.9, .34], ['cheers', 17, 3.0, .55]]) {
    const n = round(rate * sec), out = [new Float32Array(n), new Float32Array(n)]; for (let p = 0; p < people; p++) {
      const beat = 1 / (3.5 + 1.5 * R()), f = 850 + 1500 * R(), q = 1.1 + 1.3 * R(), side = R(), loud = .45 + .55 * R(), end = sec * (.62 + .30 * R()), late = .02 + .38 * R() ** 1.4; let c = 0; for (let t = late; t < end; t += beat * (.93 + .14 * R())) { if (!(++c % 3)) yield; const x = new Float32Array(round(rate * .07)), e = min(1, (end - t) / .5) * loud * (.8 + .4 * R()); rush(x, rate, R, { f: f * (.96 + .08 * R()), q, up: .5, down: 6.5, g: 1 }); rush(x, rate, R, { f: f * .52, q: 1, up: .8, down: 9, g: .35 }); lay(out[0], x, t, e * sqrt(1 - side), rate); lay(out[1], x, t + .0004, e * sqrt(side), rate); } yield; }
    if (name === 'cheers') for (let v = 0; v < 4; v++) { const at = .08 + .34 * R(), len = .55 + .5 * R(), f0 = 330 + 250 * R(), side = .2 + .6 * R(), m = round(len * rate); let ph = 0; const mouth = [band(rate, 480 + 160 * R(), 3), band(rate, 1050 + 250 * R(), 5)]; for (let i = 0; i < m; i++) { if (!(i & 8191)) yield; const t = i / m, f = f0 * (1 + .42 * sin(PI * min(1, t * 1.25)) - .10 * t) * (1 + .012 * sin(2 * PI * 5.6 * i / rate)); ph += f / rate; const saw = 2 * (ph % 1) - 1 + .10 * (R() * 2 - 1), e = min(1, t * 9) * min(1, (1 - t) * 3.2), y = (mouth[0](saw) + .45 * mouth[1](saw)) * e * .13, s = round(at * rate) + i; if (s < n) { out[0][s] += y * (1 - side); out[1][s] += y * side; } } yield; }
    const p = max(peak(out[0]), peak(out[1])); for (const x of out) for (let i = 0; i < n; i++) x[i] = tanh(x[i] / p * 1.5) * g; K[name] = [out];
  }
}

// ---------------------------------------------------------------- what goes on for as long as something moves
export const TURN = 8 / (2 * PI * .1085);      // turns a second of a ball at 8 metres a second: the loop is made for that speed
/** Noise that begins again without a seam, seen through some bands; lift(i): how loud at every sample. */
function* seamless(rate, n, bands, R, lift = null, top = 2400) {
  const x = new Float32Array(n), y = new Float32Array(n), c = 1 - exp(-2 * PI * top / rate); for (let i = 0; i < n; i++) x[i] = R() * 2 - 1; yield; for (const [f, q, g] of bands) { const k = band(rate, f, q); for (let i = -min(n, 24000); i < n; i++) { if (!(i & 16383)) yield; const v = k(x[i < 0 ? i + n : i]); if (i >= 0) y[i] += v * g; } }
  let a = 0; for (let i = n - 400; i < n; i++) a += (y[i] - a) * c; for (let i = 0; i < n; i++) { if (!(i & 32767)) yield; a += (y[i] - a) * c; y[i] = lift ? a * lift(i) : a; } return y; }
/** Small knocks spread over a loop, running on over its end. */
const knocks = (out, rate, list) => { const n = out.length; for (const [at, x, g] of list) { const s = round(at * rate); for (let i = 0; i < x.length; i++) out[(s + i) % n] += x[i] * g; } return out; };
const even = (x, g) => { let s = 0; for (const v of x) s += v * v; const k = g / sqrt(s / x.length + 1e-12); for (let i = 0; i < x.length; i++) x[i] = tanh(x[i] * k * 1.05); return x; };
function* loops(rate) {
  const R = dice(1234), W = 2 * PI, L = {};
  // on the lane: the slab hums, the surface whispers, and with every turn the finger holes come round
  { const turns = 35, n = round(rate * turns / TURN), t = (i) => W * i / n, slow = [3, 7, 11].map((k) => [k, R() * W]), lift = (i) => (1 + .17 * sin(t(i) * turns) + .08 * sin(t(i) * turns * 2 + 1)) * (1 + .09 * slow.reduce((s, [k, p]) => s + sin(t(i) * k + p), 0)); const x = yield* seamless(rate, n, [[64, 1.1, 1.0], [112, 1.4, 1.1], [188, 1.5, .95], [345, 1.1, .62], [720, .9, .24], [1900, .8, .045]], R, lift); knocks(x, rate, Array.from({ length: 46 }, () => [R() * n / rate, ring(rate, [[92, 24, .8], [148, 18, .7], [236, 13, .5], [410, 8, .25]], 1.6, .12, R), .05 + .10 * R()])); yield; L.roll = even(x, .20); yield; }
  // in the gutter: a hollow channel, the ball knocks from side to side
  { const n = round(rate * 2.4), x = yield* seamless(rate, n, [[119, 7, .9], [236, 8, 1.0], [361, 9, .8], [522, 9, .5], [790, 8, .3], [1650, 1.2, .07]], R, (i) => 1 + .25 * sin(W * 12 * i / n) + .14 * sin(W * 29 * i / n + 2)); knocks(x, rate, Array.from({ length: 26 }, (_, i) => [(i + .7 * R()) * 2.4 / 26, ring(rate, [[177, 24, 1], [291, 20, .8], [432, 14, .6], [1030, 7, .25]], 1.1, .14, R), .05 + .09 * R()])); yield; L.gutter = even(x, .21); yield; }
  // the ball on its way back under the floor
  { const n = round(rate * 2.2), x = yield* seamless(rate, n, [[58, 1.6, 1], [94, 2.2, .9], [151, 2.4, .5], [330, 1, .07]], R, (i) => 1 + .3 * sin(W * 9 * i / n)); knocks(x, rate, Array.from({ length: 12 }, (_, i) => [(i + .12 * R()) * 2.2 / 12, ring(rate, [[74, 30, 1], [126, 22, .7], [214, 14, .3]], 3, .16, R), .16 + .08 * R()])); yield; L.under = even(x, .20); yield; }
  // the machine behind the pins: a motor, its belt, a chain
  { const n = round(rate * 2), x = yield* seamless(rate, n, [[610, 1.4, .42], [1480, 2, .10], [140, 1.5, .5]], R, (i) => 1 + .2 * sin(W * 17 * i / n)); for (const [k, g] of [[116, .050], [232, .034], [348, .018], [466, .020], [932, .008]]) { const p = R() * W; for (let i = 0; i < n; i++) x[i] += g * sin(W * k * i / n + p) * (1 + .3 * sin(W * 17 * i / n)); yield; } knocks(x, rate, Array.from({ length: 18 }, (_, i) => [i * 2 / 18 + .004 * R(), ring(rate, [[1420, 5, 1], [2310, 4, .7], [410, 9, .6]], .5, .06, R), .06 + .03 * R()])); yield; L.machine = even(x, .16); yield; }
  return L;
}

/** The echo of the hall, for the left and the right ear: first single walls, then a cloud that loses its brightness first. */
export function* hall(rate, sec = 1.35) {
  const R = dice(4711), n = round(rate * sec), ears = []; for (let e = 0; e < 2; e++) { const out = new Float32Array(n), pre = round(rate * .011); for (const [f, q, g, t60] of [[230, .5, 1.0, 1.25], [900, .6, .95, 1.0], [2600, .6, .55, .62], [5600, .7, .22, .36]]) { const k = band(rate, f, q); for (let i = pre; i < n; i++) { if (!(i & 8191)) yield; const t = (i - pre) / rate; out[i] += g * k(R() * 2 - 1) * exp(-6.9 * t / t60) * min(1, t / .018 + .15); } yield; }
    let l = 0; const early = new Float32Array(n); for (const [ms, g] of [[9.4, .55], [14.8, -.48], [21.6, .42], [27.9, .36], [36.2, -.30], [47.5, .24], [61.8, .20], [83, -.15]]) { const i = round((ms * (e ? 1.07 : 1) + .6 * R()) / 1000 * rate); early[i] = g * (R() < .5 ? .85 : 1); } for (let i = 0; i < n; i++) { l += (early[i] - l) * .45; out[i] += l * 2.2; } ears.push(out); yield; }
  return ears;
}

// ---------------------------------------------------------------- the strike on the lane next door
/** How hard a hit was, as one of the three hands, and how loud: v in metres a second. */
export const HARD = { ball: [1.6, 3.8, 6.2], pin: [.75, 1.9, 3.8], deck: [.9, 1.9, 3.6], side: [.8, 1.8, 3.4] };
export function hand(what, v) { const [a, b, full] = HARD[what]; return { h: v < a ? 0 : v < b ? 1 : 2, g: min(1.25, max(.05, (v / full) ** .8)) }; }
/** A whole throw heard from far away. hits: [what, speed, seconds since the first]. */
export function distant(rate, K, hits) { const x = new Float32Array(round(rate * 1.6)), R = dice(hits.length + 5); for (const [w, v, at] of hits) { if (at > 1.2) continue; if (w === 'pit' || w === 'back') lay(x, K[w][0], at, .7, rate); else if (HARD[w]) { const { h, g } = hand(w, v), L = K[w + h]; lay(x, L[floor(R() * L.length)], at, g, rate, .94 + .12 * R()); } } return level(dull(x, rate, 1700), .5); }

/** Everything, a little at a time. hits: lists of hits for the strikes far away. */
export function* kit(rate, hits = []) { const once = yield* pieces(rate), long = yield* loops(rate), ears = yield* hall(rate); once.far = hits.map((h) => distant(rate, once, h)); yield; return { once, long, ears }; }
