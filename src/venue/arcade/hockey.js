// Air hockey: the puck, the two mallets, goals, and a computer that plays. Pure maths. x along the table, y across, metres, from the middle. Side 0 defends x < 0, side 1 x > 0.
const { abs, hypot, min, max, sign } = Math, clamp = (x, a, b) => min(b, max(a, x));
export const HX = 1.12, HY = .555, PUCK = .0413, MALLET = .0508, GOAL = .175, TOP = 6.4, WIN = 7;
const STEP = 1 / 480, HAND = 7;
export class Rink {
  /** log(what, power, x, y) for sounds. */
  constructor(log = null) { this.log = log; this.score = [0, 0]; this.m = [{ x: -HX * .72, y: 0, vx: 0, vy: 0 }, { x: HX * .72, y: 0, vx: 0, vy: 0 }]; this.want = this.m.map((m) => ({ x: m.x, y: m.y })); this.owner = 0; this.left = 0; this.serve(0); }
  /** The puck lies in front of this side. */
  serve(side) { this.p = { x: (side ? 1 : -1) * .30, y: 0, vx: 0, vy: 0 }; this.owner = side; this.out = 0; this.idle = 0; }
  /** Where a mallet wants to go; it stays in its own half. */
  aim(side, x, y) { const s = side ? 1 : -1, w = this.want[side]; w.x = s * clamp(s * x, .14, HX - MALLET); w.y = clamp(y, -HY + MALLET, HY - MALLET); }
  /** Moves everything on. goals: which sides count goals against themselves here. Returns the side that let one in, or -1. */
  step(dt, goals = [0, 1]) {
    this.left = min(this.left + dt, .1); let hit = -1; while (this.left >= STEP) { this.left -= STEP; for (let i = 0; i < 2; i++) { const m = this.m[i], w = this.want[i], dx = w.x - m.x, dy = w.y - m.y, d = hypot(dx, dy), go = min(d, HAND * STEP, d * .22 + .0002), vx = d > 1e-7 ? dx / d * go / STEP : 0, vy = d > 1e-7 ? dy / d * go / STEP : 0; m.vx += (vx - m.vx) * .5; m.vy += (vy - m.vy) * .5; if (d > 1e-7) { m.x += dx / d * go; m.y += dy / d * go; } } const g = this.slide(goals); if (g >= 0) hit = g; } return hit;
  }
  slide(goals) {
    const p = this.p, k = 1 - .16 * STEP; if (this.out) return -1; p.vx *= k; p.vy *= k; p.x += p.vx * STEP; p.y += p.vy * STEP;
    for (const m of this.m) { const dx = p.x - m.x, dy = p.y - m.y, d = hypot(dx, dy), r = PUCK + MALLET; if (d >= r) continue; const x = d > 1e-6 ? dx / d : -sign(m.x), y = d > 1e-6 ? dy / d : 0; p.x = m.x + x * r; p.y = m.y + y * r; const vn = (p.vx - m.vx) * x + (p.vy - m.vy) * y; if (vn < 0) { p.vx -= 1.82 * vn * x; p.vy -= 1.82 * vn * y; if (vn < -.12) this.log?.('puck', clamp(-vn / 5, .08, 1), p.x, p.y); } }
    const Y = HY - PUCK, X = HX - PUCK; if (abs(p.y) > Y) { p.y = sign(p.y) * Y; if (p.vy * p.y > 0) { if (abs(p.vy) > .15) this.log?.('board', clamp(abs(p.vy) / 5, .06, 1), p.x, p.y); p.vy *= -.90; p.vx *= .985; } }
    if (abs(p.x) > X) { const side = p.x > 0 ? 1 : 0; if (abs(p.y) < GOAL - PUCK * .35 || abs(p.x) > HX) { p.y = clamp(p.y, -GOAL + PUCK, GOAL - PUCK); if (abs(p.x) > HX + PUCK) { if (goals.includes(side)) { this.out = 1; p.vx = p.vy = 0; return side; } p.x = sign(p.x) * (HX + PUCK + .001); p.vx = p.vy = 0; } } else { p.x = sign(p.x) * X; if (p.vx * p.x > 0) { if (abs(p.vx) > .15) this.log?.('board', clamp(abs(p.vx) / 5, .06, 1), p.x, p.y); p.vx *= -.90; } } }
    // squeezed between a mallet and the wall it slips out sideways
    for (const m of this.m) { const dx = p.x - m.x, dy = p.y - m.y, d = hypot(dx, dy); if (d < PUCK + MALLET - .004) { p.vx += (abs(p.y) > Y - .01 ? -sign(m.x) : 0) * 2; p.vy += (abs(p.x) > X - .01 ? -sign(p.y || 1) : 0) * 2; } }
    const v = hypot(p.vx, p.vy); if (v > TOP) { p.vx *= TOP / v; p.vy *= TOP / v; } this.idle = v < .02 && hypot(p.x - this.m[0].x, p.y - this.m[0].y) > .4 && hypot(p.x - this.m[1].x, p.y - this.m[1].y) > .4 ? this.idle + STEP : 0; return -1;
  }
  /** After a goal: true when the game is over. */
  goal(against) { this.score[1 - against]++; return this.score[1 - against] >= WIN; }
  /** In which half the puck is. */
  get half() { return this.p.x < 0 ? 0 : 1; }
}
/** Moves the mallet of a side the way a decent player would. skill 0-1. */
export function play(r, side, dt, mind, random = Math.random, skill = .6) {
  const s = side ? 1 : -1, p = r.p, x = s * p.x, vx = s * p.vx, m = r.m[side], home = HX * .80; mind.t = (mind.t ?? 0) - dt; if (mind.t <= 0) { mind.t = .10 + (1 - skill) * .16 * random(); mind.off = (random() - .5) * (.13 - .08 * skill); mind.goal = (random() - .5) * .36; }
  let tx = home, ty = clamp(p.y * .62, -GOAL, GOAL), pace = 1.5 + 1.3 * skill;
  if (x > .02 && vx > .35) { let t = (home - x) / vx, y = p.y + p.vy * t; const L = HY - PUCK; for (let i = 0; i < 4 && abs(y) > L; i++) y = sign(y) * 2 * L - y; ty = clamp(y + mind.off, -GOAL - .08, GOAL + .08); pace = 2.2 + 1.6 * skill; }                      // on its way here: into its path
  else if (x > .05 && vx < .9 && x < HX - .03) { const ax = -s * HX - p.x, ay = mind.goal - p.y, d = hypot(ax, ay), bx = p.x - ax / d * .13, by = p.y - ay / d * .13; if (s * m.x < x + .03 && hypot(m.x - p.x, m.y - p.y) < .2) { tx = min(home, x + .2); ty = p.y + (m.y > p.y ? .13 : -.13); } else if (hypot(m.x - bx, m.y - by) < .05 || mind.hit > 0) { mind.hit = (mind.hit > 0 ? mind.hit : .20) - dt; tx = s * (p.x + ax / d * .07); ty = p.y + ay / d * .07 + mind.off * .25; pace = 2.6 + 2.2 * skill; } else { tx = s * bx; ty = by; pace = 2.1 + 1.2 * skill; } }  // slow in its own half: behind it, then hit
  else mind.hit = 0; const w = r.want[side], X = s * tx, dx = X - w.x, dy = ty - w.y, d = hypot(dx, dy), go = min(d, pace * dt); if (d > 1e-6) r.aim(side, w.x + dx / d * go, w.y + dy / d * go);
}
