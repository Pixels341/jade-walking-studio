// Bowling: a heavy ball with spin on an oiled lane, ten pins that knock each other over, and the score sheet. Pure maths.
// x across the lane (0 in the middle), y up, z down the lane from the foul line. Metres, kilograms, seconds.
const { abs, hypot, min, max, sqrt, sin, cos } = Math, clamp = (x, a, b) => min(b, max(a, x));
export const HALF = .527, GUTTER = .235, HEAD = 18.288, DECK = 19.16, BACK = 19.72, BALL = .1085, TALL = .381, STEP = 1 / 480, FASTEST = 9.4;
const EDGE = HALF + GUTTER, RAIL = .462, G = 9.81, MASS = 1.53, HEAVY = 6.4, COM = .147, IT = .0140, IA = .0021, FOOT = .0280, DEEP = .09, PIT = -.30;
/** Where the pins stand: number 1 in front, then row by row from left to right (seen from the bowler, whose left is +x here). */
export const SPOTS = (() => { const L = []; for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) L.push([(r / 2 - k) * .3048, HEAD + r * .26396]); return L; })();
/** The shape of a pin as balls along its middle: height, radius. */
const SHAPE = [[.052, .0478], [.114, .0605], [.176, .0490], [.222, .0310], [.262, .0232], [.345, .0325]].map(([h, r]) => [h - COM, r]), REACH = .245;
/** Its outline for drawing: radius, height. */
export const OUTLINE = [[0, 0], [.0240, 0], [.0262, .0022], [.0358, .019], [.0496, .057], [.0573, .0857], [.0605, .1143], [.0580, .149], [.0470, .184], [.0314, .219], [.0250, .238], [.0228, .254], [.0237, .276], [.0266, .298], [.0306, .321], [.0323, .343], [.0300, .361], [.0215, .3745], [.0110, .3798], [0, .381]];
const RING = Array.from({ length: 8 }, (_, i) => [cos(i * Math.PI / 4) * FOOT, -COM, sin(i * Math.PI / 4) * FOOT]);

/** Turning with a quaternion q = [x, y, z, w]. */
const turned = (q, x, y, z, o) => { const [a, b, c, w] = q, tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); o[0] = x + w * tx + b * tz - c * ty; o[1] = y + w * ty + c * tx - a * tz; o[2] = z + w * tz + a * ty - b * tx; return o; };
class Pin {
  constructor(n) { this.n = n; const [x, z] = SPOTS[n]; Object.assign(this, { p: [x, COM, z], q: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0], up: [0, 1, 0], asleep: true, still: 0, gone: false }); this.dots = SHAPE.map(() => [0, 0, 0]); this.see(); }
  see() { const { p, q, up } = this; turned(q, 0, 1, 0, up); SHAPE.forEach(([h], i) => { const d = this.dots[i]; d[0] = p[0] + up[0] * h; d[1] = p[1] + up[1] * h; d[2] = p[2] + up[2] * h; }); }
  /** How much a push at arm r along n changes the speed there. */
  give(r, n) { const c0 = r[1] * n[2] - r[2] * n[1], c1 = r[2] * n[0] - r[0] * n[2], c2 = r[0] * n[1] - r[1] * n[0], u = this.up, a = c0 * u[0] + c1 * u[1] + c2 * u[2]; return 1 / MASS + (c0 * c0 + c1 * c1 + c2 * c2 - a * a) / IT + a * a / IA; }
  push(r, n, j) { const { v, w, up: u } = this; v[0] += n[0] * j / MASS; v[1] += n[1] * j / MASS; v[2] += n[2] * j / MASS; const c0 = (r[1] * n[2] - r[2] * n[1]) * j, c1 = (r[2] * n[0] - r[0] * n[2]) * j, c2 = (r[0] * n[1] - r[1] * n[0]) * j, a = c0 * u[0] + c1 * u[1] + c2 * u[2], k = a * (1 / IA - 1 / IT); w[0] += c0 / IT + u[0] * k; w[1] += c1 / IT + u[1] * k; w[2] += c2 / IT + u[2] * k; }
  at(r, o) { const { v, w } = this; o[0] = v[0] + w[1] * r[2] - w[2] * r[1]; o[1] = v[1] + w[2] * r[0] - w[0] * r[2]; o[2] = v[2] + w[0] * r[1] - w[1] * r[0]; return o; }
  wake() { this.asleep = false; this.still = 0; }
  get standing() { const [x, y, z] = this.p; return !this.gone && this.up[1] > .93 && y > COM - .03 && y < COM + .06 && abs(x) < HALF + .02 && z < DECK + .03 && z > HEAD - .4; }
}
/** Height of the floor under a point: lane, gutter or pit. */
const ground = (x, z) => (z > DECK ? PIT : abs(x) > HALF ? -DEEP : 0);
const A = [0, 0, 0], B = [0, 0, 0], U = [0, 0, 0], RA = [0, 0, 0], RB = [0, 0, 0], N = [0, 0, 0], T = [0, 0, 0];

export class Lane {
  /** standing: which pins are there, as bits. log(what, speed, x, z) for sounds: ball or pin on a pin, a pin on the deck, the side or the back, the ball in the gutter or the pit. */
  constructor(standing = 1023, log = null) { this.log = log; this.set(standing); }
  set(standing) { this.pins = SPOTS.map((_, i) => { const p = new Pin(i); p.gone = !(standing >> i & 1); return p; }); this.ball = null; this.time = this.hit = 0; this.done = true; }
  /** x: where it is let go, angle: to the side, speed, spin -1 to 1 (it curves toward +x for a positive one), w: pounds, b: with bumpers, so that no ball gets into the gutter. */
  roll({ x, angle, speed, spin = 0, w = 14, b = 0 }) { this.ball = { heavy: w === 14 ? HEAVY : w * .4571, bump: !!b, p: [clamp(x, -HALF + .05, HALF - .05), BALL, .05], v: [sin(angle) * speed, 0, cos(angle) * speed], w: [speed / BALL * .42, 0, -spin * 24], q: [0, 0, 0, 1], gutter: 0, gone: false }; this.time = 0; this.hit = 0; this.done = false; this.calm = 0; }
  get standing() { return this.pins.reduce((m, p, i) => m | (p.standing ? 1 << i : 0), 0); }
  step(h = STEP) {
    if (this.done) return false; this.time += h; const b = this.ball; if (!b.gone) this.rollBall(b, h); const P = this.pins; for (const p of P) if (!p.gone && !p.asleep) { p.v[1] -= G * h; p.see(); }
    if (!b.gone && b.p[2] > HEAD - .4 && !b.gutter) for (const p of P) if (!p.gone) this.ballPin(b, p);
    for (let i = 0; i < 10; i++) { const p = P[i]; if (p.gone) continue; for (let j = i + 1; j < 10; j++) { const q = P[j]; if (q.gone || (p.asleep && q.asleep)) continue; const dx = p.p[0] - q.p[0], dy = p.p[1] - q.p[1], dz = p.p[2] - q.p[2]; if (dx * dx + dy * dy + dz * dz < 4 * REACH * REACH) this.pinPin(p, q); } }
    let busy = false; for (const p of P) { if (p.gone || p.asleep) continue; this.floor(p, h); this.move(p, h); const { v, w } = p, s = v[0] * v[0] + v[1] * v[1] + v[2] * v[2], r = w[0] * w[0] + w[1] * w[1] + w[2] * w[2]; if (s < .05 && r < 3 && (p.up[1] > .995 || p.up[1] < .5)) { const k = 1 - 5 * h; for (let i = 0; i < 3; i++) { v[i] *= k; w[i] *= k; } } if (s < .008 && r < .5) { p.still += h; if (p.still > .30) { p.asleep = true; v[0] = v[1] = v[2] = w[0] = w[1] = w[2] = 0; } } else p.still = 0; if (this.hit && this.time > this.hit + 1 && p.p[2] > DECK + .10 && p.p[1] < -.10) { p.gone = true; continue; }
      // a pin that lies and hardly rolls any more changes nothing; one that stands has to be still
      if (!p.asleep && p.p[2] < BACK - .3 && !(p.up[1] < .5 ? s < .30 : s < .010 && r < .5)) busy = true; }
    this.calm = busy ? 0 : this.calm + h; if (b.gone && (this.calm > .4 || this.hit && this.time > this.hit + 5) || this.time > 24) this.done = true; return !this.done;
  }
  rollBall(b, h) {
    const { p, v, w } = b; if (!b.gutter && p[2] < DECK) {
      const ux = v[0] + w[2] * BALL, uz = v[2] - w[0] * BALL, u = hypot(ux, uz), oil = p[2] < 11.5 ? .022 : p[2] < 13.5 ? .022 + (p[2] - 11.5) * .085 : .19, m = oil * G; if (u > .02) { const a = min(m * h, u / 3.5), x = ux / u, z = uz / u; v[0] -= a * x; v[2] -= a * z; w[2] -= 2.5 * a * x / BALL; w[0] += 2.5 * a * z / BALL; } else { const k = 1 - .008 * G * h / max(.3, hypot(v[0], v[2])); v[0] *= k; v[2] *= k; w[0] = v[2] / BALL; w[2] = -v[0] / BALL; }
      if (b.bump && abs(p[0]) > RAIL && p[2] < HEAD + .6) { const s = Math.sign(p[0]); p[0] = s * RAIL; if (v[0] * s > 0) { if (v[0] * s > .05) this.log?.('bumper', abs(v[0]), p[0], p[2]); v[0] *= -.62; w[2] *= -.35; } }
      if (abs(p[0]) > HALF) { b.gutter = Math.sign(p[0]); this.log?.('gutter', hypot(v[0], v[2]), p[0], p[2]); }
    } else if (b.gutter && p[2] < DECK) { const to = b.gutter * (HALF + GUTTER / 2); v[0] += ((to - p[0]) * 60 - v[0] * 9) * h; v[1] += (-DEEP + BALL + .012 - p[1]) * 400 * h - v[1] * 24 * h; v[2] *= 1 - .10 * h; w[0] = v[2] / BALL; w[2] = -v[0] / BALL; }
    else { v[1] -= G * h; v[2] += 3.5 * h; if (p[1] < PIT + BALL && v[1] < 0) { p[1] = PIT + BALL; v[1] *= -.2; } if (p[1] < 0 && p[2] < DECK + BALL) { p[2] = DECK + BALL; v[2] = max(0, v[2]); } }   // the floor of the pit runs down to the back
    if (v[2] < .5 && p[2] < DECK) v[2] += .4 * h; p[0] += v[0] * h; p[1] += v[1] * h; p[2] += v[2] * h; spin(b.q, w, h); if (abs(p[0]) > EDGE - BALL * .6 && p[2] > HEAD - .6) { p[0] = Math.sign(p[0]) * (EDGE - BALL * .6); v[0] *= -.4; }
    if (p[2] > BACK - BALL) { this.log?.('pit', hypot(v[1], v[2]), p[0], p[2]); b.gone = true; } }
  ballPin(b, p) {
    let deep = 0, k = -1; for (let i = 0; i < 6; i++) { const d = p.dots[i], x = d[0] - b.p[0], y = d[1] - b.p[1], z = d[2] - b.p[2], r = SHAPE[i][1] + BALL, s = x * x + y * y + z * z; if (s < r * r && r - sqrt(s) > deep) { deep = r - sqrt(s); k = i; } } if (k < 0) return; const d = p.dots[k], x = d[0] - b.p[0], y = d[1] - b.p[1], z = d[2] - b.p[2], s = hypot(x, y, z) || 1; N[0] = x / s; N[1] = y / s; N[2] = z / s;
    const r = SHAPE[k][1]; for (let i = 0; i < 3; i++) { RA[i] = d[i] - N[i] * r - p.p[i]; RB[i] = N[i] * BALL; p.p[i] += N[i] * deep * .9; } p.at(RA, A); const { v, w } = b; B[0] = v[0] + w[1] * RB[2] - w[2] * RB[1]; B[1] = v[1] + w[2] * RB[0] - w[0] * RB[2]; B[2] = v[2] + w[0] * RB[1] - w[1] * RB[0]; for (let i = 0; i < 3; i++) U[i] = A[i] - B[i]; const vn = U[0] * N[0] + U[1] * N[1] + U[2] * N[2]; if (vn >= 0) return; p.wake();
    const j = -(1 + .62) * vn / (p.give(RA, N) + 1 / b.heavy); p.push(RA, N, j); for (let i = 0; i < 3; i++) v[i] -= N[i] * j / b.heavy; if (v[1] > .15) v[1] = .15; if (b.p[1] <= BALL + 1e-4 && b.p[2] < DECK) v[1] = 0;
    this.rub(p, RA, U, vn, j * .12, null); if (!this.hit) this.hit = this.time; if (-vn > .3) this.log?.('ball', -vn, p.p[0], p.p[2]);
  }
  pinPin(p, q) {
    let deep = 0, k = -1, m = -1; for (let i = 0; i < 6; i++) { const a = p.dots[i], ra = SHAPE[i][1]; for (let j = 0; j < 6; j++) { const c = q.dots[j], r = ra + SHAPE[j][1], y = a[1] - c[1]; if (y > r || y < -r) continue; const x = a[0] - c[0], z = a[2] - c[2], s = x * x + y * y + z * z; if (s < r * r) { const g = r - sqrt(s); if (g > deep) { deep = g; k = i; m = j; } } } } if (k < 0) return;
    const a = p.dots[k], c = q.dots[m], s = hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) || 1; for (let i = 0; i < 3; i++) { N[i] = (a[i] - c[i]) / s; RA[i] = a[i] - N[i] * SHAPE[k][1] - p.p[i]; RB[i] = c[i] + N[i] * SHAPE[m][1] - q.p[i]; p.p[i] += N[i] * deep * .4; q.p[i] -= N[i] * deep * .4; }
    p.at(RA, A); q.at(RB, B); for (let i = 0; i < 3; i++) U[i] = A[i] - B[i]; const vn = U[0] * N[0] + U[1] * N[1] + U[2] * N[2]; if (vn >= -.002) return; if (vn < -.03) { p.wake(); q.wake(); } const j = -(1 + (vn < -.3 ? .5 : .1)) * vn / (p.give(RA, N) + q.give(RB, N)); p.push(RA, N, j); q.push(RB, N, -j); this.rub(p, RA, U, vn, j * .14, q, RB); if (vn < -.35) this.log?.('pin', -vn, p.p[0], p.p[2]);
  }
  /** Friction where two things touch, at most `most`. */
  rub(p, r, u, vn, most, q, rq) { let s = 0; for (let i = 0; i < 3; i++) { T[i] = u[i] - N[i] * vn; s += T[i] * T[i]; } s = sqrt(s); if (s < 1e-5) return; for (let i = 0; i < 3; i++) T[i] /= s; const j = min(most, s / (p.give(r, T) + (q ? q.give(rq, T) : 1 / HEAVY))); p.push(r, T, -j); q?.push(rq, T, j); }
  /** Lane, gutters, the side walls and the cushion at the back. */
  floor(p, h) {
    const touch = (x, y, z, gap, n0, n1, n2, bounce, grip, what) => {
      RA[0] = x - p.p[0]; RA[1] = y - p.p[1]; RA[2] = z - p.p[2]; N[0] = n0; N[1] = n1; N[2] = n2; p.at(RA, A); const vn = A[0] * n0 + A[1] * n1 + A[2] * n2, bias = min(1.2, max(0, gap - .0012) * .16 / h); if (vn >= bias) return; if (vn < -.45 && this.log && this.time - (p.rang ?? -1) > .014) { p.rang = this.time; this.log(what, -vn, p.p[0], p.p[2]); } const e = vn < -.5 ? bounce : 0, j = (bias - vn - e * vn) / p.give(RA, N); if (j <= 0) return; p.push(RA, N, j); p.at(RA, U); this.rub(p, RA, U, U[0] * n0 + U[1] * n1 + U[2] * n2, j * grip, null);
    };
    for (let n = 0; n < 3; n++) {
      const c = p.p, low = c[1] < .30; if (low && p.up[1] > .4) for (const o of RING) { turned(p.q, o[0], o[1], o[2], B); const x = c[0] + B[0], y = c[1] + B[1], z = c[2] + B[2], g = ground(x, z) - y; if (g > -.0004) touch(x, y, z, g, 0, 1, 0, .25, .34, z > DECK ? 'drop' : 'deck'); }
      for (let i = 0; i < 6; i++) { const [x, y, z] = p.dots[i], r = SHAPE[i][1]; if (low && !(p.up[1] > .97 && i < 2)) { const g = ground(x, z) + r - y; if (g > -.0004) touch(x, y - r, z, g, 0, 1, 0, .30, .38, z > DECK ? 'drop' : 'deck'); } const side = abs(x) + r - EDGE; if (side > 0 && z > HEAD - 1) touch(x + Math.sign(x) * r, y, z, side, -Math.sign(x), 0, 0, .30, .2, 'side'); if (z + r > BACK) touch(x, y, z + r, z + r - BACK, 0, 0, -1, .08, .5, 'back'); }
    }
  }
  move(p, h) { const { p: c, v, w } = p, W = hypot(w[0], w[1], w[2]); if (W > 60) for (let i = 0; i < 3; i++) w[i] *= 60 / W; const d = 1 - .25 * h; for (let i = 0; i < 3; i++) { c[i] += v[i] * h; w[i] *= d; } spin(p.q, w, h); p.see(); if (c[1] < PIT - .5 || c[2] > BACK + .5) p.gone = true; }
  /** Until everything lies still. */
  settle() { while (this.step()); return this.standing; }
}
function spin(q, w, h) { const [x, y, z, s] = q, a = w[0] * h / 2, b = w[1] * h / 2, c = w[2] * h / 2; q[0] += a * s + b * z - c * y; q[1] += b * s + c * x - a * z; q[2] += c * s + a * y - b * x; q[3] += -a * x - b * y - c * z; const l = 1 / hypot(q[0], q[1], q[2], q[3]); q[0] *= l; q[1] *= l; q[2] *= l; q[3] *= l; }
export const count = (mask) => { let n = 0; for (let i = 0; i < 10; i++) n += mask >> i & 1; return n; };

// ---------------------------------------------------------------- the score sheet
/** rolls: pins knocked over, one number for each ball. Returns ten frames { marks: ['X'] …, total or null } and what comes next. */
export function sheet(rolls) {
  const F = []; let i = 0, sum = 0, open = true; const pin = (k) => rolls[k], put = (n) => (n === 0 ? '–' : String(n));
  for (let f = 0; f < 10; f++) {
    const a = pin(i), b = pin(i + 1), c = pin(i + 2), marks = []; let got = null, used = 0, full = false;
    if (f < 9) { if (a === 10) { marks.push('', 'X'); used = 1; full = true; got = b === undefined || c === undefined ? null : 10 + b + c; } else { if (a !== undefined) { marks.push(put(a)); used = 1; } if (b !== undefined && a !== undefined) { marks.push(a + b === 10 ? '/' : put(b)); used = 2; full = true; got = a + b === 10 ? (c === undefined ? null : 10 + c) : a + b; } } }
    else { if (a !== undefined) { marks.push(a === 10 ? 'X' : put(a)); used = 1; } if (b !== undefined) { marks.push(a !== 10 && a + b === 10 ? '/' : b === 10 ? 'X' : put(b)); used = 2; } if (c !== undefined) { marks.push(c === 10 && (b === 10 || a + b === 10 || a !== 10) ? 'X' : a === 10 && b !== 10 && b + c === 10 ? '/' : put(c)); used = 3; } full = used === 3 || (used === 2 && a + b < 10); got = full ? a + b + (c ?? 0) : null; }
    if (got === null) open = false; if (open) sum += got; F.push({ marks, total: open && got !== null ? sum : null, full }); i += used; if (!full) { for (let g = f + 1; g < 10; g++) F.push({ marks: [], total: null, full: false }); break; }
  }
  const frame = F.findIndex((f) => !f.full); return { frames: F, frame: frame < 0 ? 10 : frame, over: frame < 0, total: F.reduce((t, f) => f.total ?? t, 0) };
}
/** Which pins stand for the next ball: after `standing` was left, in the frame that goes on. */
export function next(rolls, standing) { const s = sheet(rolls); if (s.over) return 1023; const m = s.frames[s.frame].marks.filter((q) => q !== ''); return m.length === 0 || standing === 0 ? 1023 : standing; }
/** A computer's throw. */
export function throwBall(standing, random = Math.random, skill = .6) {
  const off = () => (random() + random() + random() - 1.5) * (1.9 - skill), full = standing === 1023; if (full) return { x: -.25 + off() * .08, angle: -.0135 + off() * .009, speed: 7.8 + off() * .4, spin: .7 + off() * .12 };
  let x = 0, z = 0, n = 0; SPOTS.forEach(([a, b], i) => { if (standing >> i & 1) { const w = i < 3 ? 2 : 1; x += a * w; z += b * w; n += w; } }); x /= n || 1; z = z / (n || 1) || HEAD; const from = clamp(-x * .7, -.4, .4); return { x: from, angle: Math.atan2(x - from, z) + off() * .010, speed: 7.8, spin: 0 };
}
