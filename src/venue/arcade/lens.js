// The camera of the arcade. Every move begins and ends softly, and it goes round what it looks at instead of cutting through it.
// A game says where it wants to be: { p, t, fov, roll, kind, quick, soft, blend, cut }. When `kind` changes, a slow glide begins that grows into `quick`.
const { sin, cos, exp, atan2, hypot, min, max, PI } = Math, near = (a) => atan2(sin(a), cos(a)), sound = (o) => [o.p.x, o.p.y, o.p.z, o.t.x, o.t.y, o.t.z, o.fov ?? 50].every(Number.isFinite), smooth = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };

/** A number that follows another one like a weight on a spring that never swings over. w: how stiff; the lag behind something that moves is 2 / w seconds. */
export class Spring {
  constructor(x = 0) { this.set(x); }
  set(x) { this.x = x; this.v = 0; return x; }
  to(goal, w, dt) { const e = exp(-w * dt), d = this.x - goal, q = (this.v + w * d) * dt; this.v = (this.v - w * q) * e; return this.x = goal + (d + q) * e; }
}

export class Lens {
  constructor(still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false) { this.still = still; this.s = Object.fromEntries(['x', 'y', 'z', 'yaw', 'up', 'r', 'fov', 'roll'].map((k) => [k, new Spring()])); this.stop(); }
  stop() { this.good = null; this.on = false; this.kind = null; this.age = 0; this.trauma = 0; this.punch = 0; this.time = 0; }
  /** Begins where another camera is: it looks along dir. */
  start(p, dir, fov, far = 2.4) { this.stop(); this.put({ x: p.x + dir.x * far, y: p.y + dir.y * far, z: p.z + dir.z * far }, p, fov); this.on = true; }
  put(t, p, fov) { const s = this.s, ox = p.x - t.x, oz = p.z - t.z; s.x.set(t.x); s.y.set(t.y); s.z.set(t.z); s.yaw.set(atan2(ox, oz)); s.up.set(p.y - t.y); s.r.set(hypot(ox, oz)); s.fov.set(fov); s.roll.set(0); }
  /** A knock, 0 to 1: a hard hit shakes the picture for a moment. */
  shake(k) { if (!this.still && k > 0) this.trauma = min(1, max(this.trauma, k)); }
  /** The picture jumps closer by some degrees and comes back. */
  kick(deg) { if (!this.still && Number.isFinite(deg)) this.punch = max(-9, min(9, this.punch + deg)); }
  /** Moves on; returns { p, t, fov, roll }. */
  follow(o, dt) {
    // a place that is no place is passed over: the last good one stands
    if (sound(o)) this.good = o; else if (this.good) o = this.good; else o = { ...o, p: { x: 0, y: 2, z: 3 }, t: { x: 0, y: 1, z: 0 }, fov: 50 }; if (!Number.isFinite(dt)) dt = 0; if (!Object.values(this.s).every((s) => Number.isFinite(s.x) && Number.isFinite(s.v))) this.on = false;
    const { p, t } = o, s = this.s, fov = o.fov ?? 50, ox = p.x - t.x, oz = p.z - t.z; dt = min(dt, .1); this.time += dt; if (!this.on || o.cut) { this.put(t, p, fov); this.on = true; this.kind = o.kind; this.age = 9; }
    if (o.kind !== this.kind) { this.kind = o.kind; this.age = 0; this.soft = o.soft ?? 3.6; this.blend = o.blend ?? 1.1; } this.age += dt;
    const full = 2 * (o.quick ?? 14), slow = min(full, this.soft ?? 3.6), w = slow * (full / slow) ** smooth(this.age / (this.blend ?? 1.1)); s.x.to(t.x, w, dt); s.y.to(t.y, w, dt); s.z.to(t.z, w, dt); s.yaw.to(s.yaw.x + near(atan2(ox, oz) - s.yaw.x), w, dt); s.up.to(p.y - t.y, w, dt); s.r.to(hypot(ox, oz), w, dt); s.fov.to(fov, min(w, 16), dt); s.roll.to(this.still || !Number.isFinite(o.roll) ? 0 : o.roll, min(w, 7), dt);
    this.trauma = max(0, this.trauma - dt * 1.7); this.punch *= exp(-dt * 6); const k = this.trauma ** 2, n = this.time, wob = (a, b, c) => (sin(n * a + c) + .6 * sin(n * b + c * 2.7)) / 1.6, r = max(.05, s.r.x), at = { x: s.x.x, y: s.y.x, z: s.z.x }, yaw = s.yaw.x + k * .010 * wob(61, 97, 1);
    return { p: { x: at.x + sin(yaw) * r, y: at.y + s.up.x + k * .030 * wob(73, 113, 2), z: at.z + cos(yaw) * r }, t: { x: at.x, y: at.y + k * .022 * wob(67, 89, 4), z: at.z }, fov: s.fov.x - this.punch, roll: s.roll.x + k * .020 * wob(53, 83, 3) };
  }
}
export { smooth };
