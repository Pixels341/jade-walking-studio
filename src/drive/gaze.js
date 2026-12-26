// The camera of the paint shop. It swings round the car on a soft spring to whatever is being changed, never through the
// bodywork, and can be sent somewhere else on the way without a jolt. Everything is in the car's own frame (x: driver's left,
// y: up, z: forward), so it also works while the plate turns.
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), near = (a) => a - TAU * Math.round(a / TAU), soft = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const PACE = 3.1, SWING = 1.5, SPAN = 3.2;      // how stiff the spring is, the fastest swing (rad/s), the fastest way in or out (m/s)

/** One number on a critically damped spring. */
class Spring { constructor(x) { this.x = x; this.v = 0; } step(dt, off, free = 1, most = 1e9) { this.v = clamp(this.v + (PACE * PACE * off * free - 2 * PACE * this.v) * dt, -most, most); this.x += this.v * dt; } }

export class Gaze {
  constructor() { this.on = false; }
  /** now and goal: { p: camera, t: what it looks at, wide }. half: half width and half length of the car. While it is already on its way only the goal changes. */
  go(now, goal, half) {
    const a = Math.atan2(goal.p[0], goal.p[2]); this.goal = { ...goal, a, r: Math.hypot(goal.p[0], goal.p[2]) }; this.half = half; this.time = 0; if (this.on) return; this.on = true; this.warm = 0;
    this.a = new Spring(Math.atan2(now.p[0], now.p[2])); this.r = new Spring(Math.hypot(now.p[0], now.p[2])); this.y = new Spring(now.p[1]); this.t = now.t.map((v) => new Spring(v)); this.w = new Spring(now.wide ?? .5);
  }
  stop() { this.on = false; }
  /** How far out the camera has to be at this angle to swing round the car. */
  clear(a) { return 1 / Math.hypot(Math.sin(a) / (this.half[0] + .62), Math.cos(a) / (this.half[1] + .55)); }
  /** One picture further. gate: false while the way in is still shut. Returns { p, t, wide }, and done once it is there. */
  step(dt, gate = true) {
    const n = Math.max(1, Math.ceil(dt / .008)), h = Math.min(dt, .1) / n, g = this.goal; this.time += dt;
    for (let i = 0; i < n; i++) {
      const da = near(g.a - this.a.x), out = Math.max(this.clear(this.a.x), this.clear(this.a.x + clamp(da, -.35, .35))), tight = g.r < this.clear(g.a), there = Math.abs(da) < .22 && Math.abs(g.p[1] - this.y.x) < .16, far = Math.abs(da) > .22;
      // in close, or inside: first straight out, then round, then straight in
      const free = far || (tight && !there) ? soft(.80, .97, this.r.x / out) : 1, goal = tight ? (there && gate ? g.r : Math.max(out * 1.07, Math.min(this.r.x, out * 1.25))) : far ? Math.max(g.r, out * 1.07) : g.r, set = soft(-.06, .6, this.warm += h);
      this.a.step(h, da, free * set, SWING); this.r.step(h, goal - this.r.x, set, SPAN); this.y.step(h, g.p[1] - this.y.x, Math.max(free, .15) * set, SPAN); this.t.forEach((s, k) => s.step(h, g.t[k] - s.x, set, SPAN)); this.w.step(h, (g.wide ?? .5) - this.w.x, set);
    }
    const off = Math.abs(near(g.a - this.a.x)) * g.r + Math.abs(g.r - this.r.x) + Math.abs(g.p[1] - this.y.x) + this.t.reduce((s, q, k) => s + Math.abs(g.t[k] - q.x), 0), rush = Math.abs(this.a.v) * g.r + Math.abs(this.r.v) + Math.abs(this.y.v); const done = (off < .012 && rush < .03) || this.time > 9; if (done) this.on = false;
    return done ? { p: g.p, t: g.t, wide: g.wide ?? .5, done } : { p: [Math.sin(this.a.x) * this.r.x, this.y.x, Math.cos(this.a.x) * this.r.x], t: this.t.map((s) => s.x), wide: this.w.x, done };
  }
}
/** True if the goal can already be seen well from here: the same thing, from the same side and about as close. any: every side will do. */
export function seen(now, goal, any = false) {
  const len = (a) => Math.hypot(...a), sub = (a, b) => a.map((v, i) => v - b[i]), g = sub(goal.p, goal.t), n = sub(now.p, now.t), G = len(g), N = len(n); if (len(sub(now.t, goal.t)) > .10 + .09 * G || N > G * 1.45 || N < G * .5) return false;
  return any || g.reduce((s, v, i) => s + v * n[i], 0) / G / N > .62;
}
/** A view of something of this size (r: half of it, across), from the side `from` points to. far: the nearest and the farthest it may be. */
export function closeUp(at, r, from, { wide = .42, far = [1.35, 4.3], low = .22 } = {}) {
  const l = Math.hypot(...from) || 1, d = clamp(r * 1.3 / wide, ...far), p = at.map((v, i) => v + from[i] / l * d); p[1] = Math.max(p[1], low, at[1] + .04); return [p, at, wide];
}
/** The side to look at a flat thing from: straight on, but never from exactly above and never from below. */
export function facing(at, to) { const [x, y, z] = to; if (y > .72) { const l = Math.hypot(at[0], at[2]) || 1, k = .75; return [x + k * at[0] / l + (Math.abs(at[0]) < .05 ? .35 : 0), y, z + k * at[2] / l]; } return [x, Math.max(y, .10) + .06, z]; }
