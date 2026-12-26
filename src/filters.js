// One Euro filter (Casiez et al. 2012) over a flat array of values.
// Low jitter when still, low lag when moving fast.
export class OneEuroBank {
  constructor(size, { minCutoff = 1.5, beta = 1, dCutoff = 1 } = {}) {
    this.size = size;
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
    this.quietBand = 0;
    this.x = new Float64Array(size);
    this.dx = new Float64Array(size);
    this.out = new Float64Array(size);
    this.t = -1;
  }

  setParams(minCutoff, beta, quietBand = 0) {
    this.quietBand = quietBand;
    this.minCutoff = minCutoff;
    this.beta = beta;
  }

  reset() {
    this.t = -1;
  }

  static alpha(cutoff, dt) {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / dt);
  }

  /** @param values array-like of numbers, @param t time in seconds. Returns the filtered array (reused). */
  filter(values, t) {
    if (this.t < 0) {
      for (let i = 0; i < this.size; i++) {
        this.x[i] = values[i];
        this.dx[i] = 0;
        this.out[i] = values[i];
      }
      this.t = t;
      return this.out;
    }
    const dt = Math.max(1e-3, t - this.t);
    this.t = t;
    const ad = OneEuroBank.alpha(this.dCutoff, dt);
    for (let i = 0; i < this.size; i++) {
      const delta = values[i] - this.x[i];
      // Ignore detector noise at rest; blend smoothly out of the quiet band
      // so intentional movement has no permanently subtracted threshold.
      const blend = this.quietBand > 0
        ? Math.min(1, Math.max(0, (Math.abs(delta) / this.quietBand - 1) / 2))
        : 1;
      const v = this.x[i] + delta * blend;
      const d = (v - this.x[i]) / dt;
      this.dx[i] += ad * (d - this.dx[i]);
      const cutoff = this.minCutoff + this.beta * Math.abs(this.dx[i]);
      const a = OneEuroBank.alpha(cutoff, dt);
      this.x[i] += a * (v - this.x[i]);
      this.out[i] = this.x[i];
    }
    return this.out;
  }
}

/**
 * Follows points (groups of values that belong together, such as x, y and z) along with their speed, so that they can be shown where they are
 * by now and not where the camera last saw them. Held still, a point does not tremble; as soon as it really moves, the measurement counts almost fully.
 */
export class Follower {
  /** parts: which values belong together, as [first, how many, noise]; noise is how far they jump about while nothing moves. */
  constructor(size, parts) {
    this.size = size; this.parts = parts; this.x = new Float64Array(size); this.v = new Float64Array(size); this.out = new Float64Array(size); this.live = new Float64Array(parts.length); this.last = new Float64Array(size); this.go = new Float64Array(parts.length); this.t = -1;
    this.setParams({});
  }
  /** noise: all thresholds together. calm: how much of a new measurement counts while nothing moves, quick: in motion. turn: how fast the speed is believed. reach: how far ahead it is used, in seconds. */
  setParams({ noise = 1, calm = 0.18, quick = 0.80, turn = 0.45, reach = 0.09, soft = 2.5 }) { Object.assign(this, { noise, calm, quick, turn, reach, soft }); }
  reset() { this.t = -1; }
  filter(values, t) {
    const { x, v, parts } = this;
    if (this.t < 0) { for (let i = 0; i < this.size; i++) { x[i] = this.out[i] = this.last[i] = values[i]; v[i] = 0; } this.live.fill(0); this.go.fill(0); this.t = t; return this.out; }
    const dt = Math.min(.25, Math.max(1e-3, t - this.t)), late = dt * 30; this.t = t;
    for (let k = 0; k < parts.length; k++) {
      const [p, m, noise] = parts[k], n = p + m; let off = 0, step = 0;
      for (let i = p; i < n; i++) { off += (values[i] - x[i] - v[i] * dt) ** 2; step += (values[i] - x[i]) ** 2; }
      // 0: only noise, 1: a real movement
      const now = Math.min(1, Math.max(0, (Math.sqrt(Math.max(off, step)) / (noise * this.noise) - 1) / this.soft)), on = this.live[k] = Math.max(now, this.live[k] * Math.exp(-dt / .07));
      const a = 1 - (1 - (this.calm + (this.quick - this.calm) * on)) ** late, b = this.turn * on * Math.min(1, late);
      // a movement that is slowing down is not carried on at full speed
      let along = 0, speed = 1e-12; for (let i = p; i < n; i++) { along += v[i] * (values[i] - this.last[i]) / dt; speed += v[i] * v[i]; this.last[i] = values[i]; }
      this.go[k] += (Math.min(1, Math.max(0, along / speed * 1.3 - .1)) - this.go[k]) * .75;
      for (let i = p; i < n; i++) { const r = values[i] - x[i] - v[i] * dt; x[i] += v[i] * dt + a * r; v[i] = (v[i] + b * r / dt) * (1 - (1 - on) * Math.min(1, dt * 14)); this.out[i] = x[i]; }
    }
    return this.out;
  }
  /** Where everything is at the time t, a little after the last measurement; never more than a hand's breadth further on. */
  at(t) { const s = Math.max(0, t - this.t), lead = this.t < 0 ? 0 : this.reach * (1 - Math.exp(-s / this.reach)); for (let k = 0; k < this.parts.length; k++) { const [p, m] = this.parts[k], g = lead * this.go[k]; let far = 0; for (let i = p; i < p + m; i++) far += this.v[i] ** 2; const f = g * Math.min(1, .07 / (g * Math.sqrt(far) + 1e-9)); for (let i = p; i < p + m; i++) this.out[i] = this.x[i] + this.v[i] * f; } return this.out; }
}
