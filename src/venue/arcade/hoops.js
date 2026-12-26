// Shooting hoops against the clock: small balls, a rim, a board. Pure maths. x to the side, y up from the floor, z from the player towards the board. Metres.
const { hypot, sin, cos, min, max, abs } = Math, clamp = (x, a, b) => min(b, max(a, x));
export const BALL = .088, RIM = { y: 2.06, z: 2.20, r: .195 }, BOARD = { z: 2.46, half: .44, low: 1.98, high: 2.68 }, FROM = [0, 1.62, .02], TIME = 45, HOT = 15, BALLS = 4, HOME = .75, ARC = 1.0, SLOW = 3.4, FAST = 6.2, STEP = 1 / 240;
const G = 9.81;
/** side: to the left or right (radians), power 0-1. */
export function toss({ side, power, x = 0 }) { const v = SLOW + (FAST - SLOW) * power, h = cos(ARC) * v; return { p: [FROM[0] + x, FROM[1], FROM[2]], v: [sin(side) * h, sin(ARC) * v, cos(side) * h], t: 0, in: false, touched: 0, done: false }; }
/** The power that drops straight through the ring. */
export const PERFECT = (() => { const d = RIM.z - FROM[2], u = RIM.y - FROM[1], v = Math.sqrt(G * d * d / (2 * cos(ARC) ** 2 * (d * Math.tan(ARC) - u))); return (v - SLOW) / (FAST - SLOW); })();
/** One moment of a ball in the air. log(what, power). Returns true in the moment it goes through. */
export function fly(b, log = null, h = STEP) {
  if (b.done) return false; const { p, v } = b, was = p[1]; b.t += h; v[1] -= G * h; for (let i = 0; i < 3; i++) p[i] += v[i] * h;
  const dx = p[0], dz = p[2] - RIM.z, d = hypot(dx, dz) || 1e-6, rx = dx / d * RIM.r, rz = dz / d * RIM.r, ex = dx - rx, ey = p[1] - RIM.y, ez = dz - rz, e = hypot(ex, ey, ez), thick = BALL + .009; if (e < thick && e > 1e-6) { const n = [ex / e, ey / e, ez / e], vn = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; for (let i = 0; i < 3; i++) p[i] += n[i] * (thick - e); if (vn < 0) { for (let i = 0; i < 3; i++) v[i] -= 1.55 * vn * n[i]; b.touched++; if (vn < -.4) log?.('rim', clamp(-vn / 5, .1, 1)); } }
  if (p[2] > BOARD.z - BALL && p[1] > BOARD.low - BALL && p[1] < BOARD.high + BALL && abs(p[0]) < BOARD.half + BALL && v[2] > 0) { p[2] = BOARD.z - BALL; if (v[2] > .4) log?.('backboard', clamp(v[2] / 4, .1, 1)); v[2] *= -.62; b.touched++; } if (p[2] > BOARD.z + .1) { p[2] = BOARD.z + .1; v[2] *= -.3; } if (abs(p[0]) > .50 - BALL && p[2] > .2) { p[0] = Math.sign(p[0]) * (.50 - BALL); v[0] *= -.4; }
  let made = false; if (!b.in && was >= RIM.y - .03 && p[1] < RIM.y - .03 && d < RIM.r - .01 && v[1] < 0) { b.in = made = true; v[0] *= .25; v[2] *= .25; v[1] *= .7; log?.('swish', b.touched ? .6 : 1); }
  if (p[1] < .98 + .12 * clamp(p[2] / 2.5, 0, 1) || b.t > 4) b.done = true; return made;
}
/** One round on one machine. */
export class Round {
  constructor(log = null) { this.log = log; this.score = 0; this.left = TIME; this.balls = []; this.ready = BALLS; this.back = []; this.streak = 0; }
  get hot() { return this.left <= HOT; } get over() { return this.left <= 0 && !this.balls.length; }
  throw(o) { if (this.ready < 1 || this.left <= 0) return false; this.ready--; this.balls.push(toss(o)); return true; }
  /** worth: what a hit counts when it is mine. */
  step(dt, counts = true) { if (this.left > 0) this.left = max(0, this.left - dt); this.rest = min((this.rest ?? 0) + dt, .1); while (this.rest >= STEP) { this.rest -= STEP; for (const b of this.balls) if (fly(b, this.log) && counts) { this.streak++; this.score += this.hot ? 3 : 2; this.made = true; this.clean = !b.touched; } } for (const b of this.balls) if (b.done) { this.back.push({ t: HOME, x: b.p[0], z: b.p[2] }); this.log?.('bounce', .6); if (!b.in && counts) { if (this.streak > 2) this.log?.('cold', .7); this.streak = 0; } } this.balls = this.balls.filter((b) => !b.done); this.back = this.back.filter((q) => (q.t -= dt) > 0 || (this.ready++, false)); }
}
