// How you move with the grapple, the glider and the small parachute. Pure maths. v is a speed { x, y, z } in m/s, o how you lie in the air.
const { sin, cos, hypot, atan2, asin, exp, min, max, abs, sqrt } = Math, near = (a) => atan2(sin(a), cos(a)), clamp = (x, a, b) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k;
/** far: reach in metres. out: how fast the hook flies. reel: how fast it pulls you in. go: how quickly it gets there. tow: how hard it pulls a glider. */
export const HOOK = { far: 130, out: 110, reel: 32, go: 34, tow: 27, most: 54 };
/** level, dive and climb: the angles of flight. drag so that it glides about 27 m/s. stall: slower than this the nose drops. */
export const WING = { level: -.17, dive: -1.02, climb: .55, drag: .00285, turn: 1.25, stall: 11 }, G = 9.81;
export const dir = (yaw, pitch) => ({ x: sin(yaw) * cos(pitch), y: sin(pitch), z: cos(yaw) * cos(pitch) });

/** The glider. o: { yaw, pitch, turn }. turn: 1 left, -1 right. dive, up: 0 to 1. */
export function glide(v, o, dt, { turn = 0, dive = 0, up = 0 } = {}) {
  const k = (r) => 1 - exp(-dt * r); o.turn = (o.turn ?? 0) + (turn - (o.turn ?? 0)) * k(4.2); let s = max(1, hypot(v.x, v.y, v.z)); const spin = o.turn * WING.turn * clamp(24 / s, .62, 1.15); o.yaw = near(o.yaw + spin * dt);
  let want = dive > 0 ? mix(WING.level, WING.dive, dive) : up > 0 ? mix(WING.level, WING.climb, up) : WING.level; if (s < WING.stall + 4) want = min(want, mix(-.8, want, clamp((s - WING.stall + 2) / 6, 0, 1))); o.pitch = (o.pitch ?? 0) + (want - (o.pitch ?? 0)) * k(up || dive ? 3.6 : 2.4);
  const acc = -G * 1.22 * v.y / s - WING.drag * s * s - .8 * abs(o.turn), d = dir(o.yaw, o.pitch), q = k(3.6); s = max(3, s + acc * dt); let x = v.x / hypot(v.x, v.y, v.z || 1e-6), y = v.y / hypot(v.x, v.y, v.z || 1e-6), z = v.z / hypot(v.x, v.y, v.z || 1e-6); x += (d.x - x) * q; y += (d.y - y) * q; z += (d.z - z) * q; const n = hypot(x, y, z) || 1; v.x = x / n * s; v.y = y / n * s; v.z = z / n * s; o.speed = s; return v;
}
/** The rope pulls while you glide or hang under the parachute: more speed, and it keeps you up. to: from you to the hook. True when it should let go. */
export function tow(v, o, to, dt, chute = false) {
  const d = hypot(to.x, to.y, to.z) || 1, x = to.x / d, y = to.y / d, z = to.z / d, a = HOOK.tow * (chute ? .8 : 1) * dt; v.x += x * a; v.z += z * a; v.y += y * a * (y < 0 ? .22 : 1) + (y < .25 ? 5.5 : 2) * dt; const s = hypot(v.x, v.y, v.z), most = chute ? 24 : HOOK.most; if (s > most) { const q = most / s; v.x *= q; v.y *= q; v.z *= q; }
  if (!chute) { const yaw = atan2(v.x, v.z); o.yaw = near(o.yaw + near(yaw - o.yaw) * (1 - exp(-dt * 3))); o.pitch += (asin(clamp(v.y / max(1, s), -1, 1)) - o.pitch) * (1 - exp(-dt * 5)); } return d < 13 || (v.x * x + v.y * y + v.z * z) / max(1, s) < .15;
}
/** Hooked on: straight towards the hook, faster and faster, and gently at the end. to: from you to the place. m.s: how fast it reels. */
export function reel(v, m, to, dt) { const d = hypot(to.x, to.y, to.z) || 1; m.s = min(HOOK.reel, (m.s ?? 6) + HOOK.go * dt); const s = min(m.s, 4 + d * 4.2), q = 1 - exp(-dt * (7 + 3.2 * max(0, 9 - d))), arc = min(2.4, d * .07); v.x += (to.x / d * s - v.x) * q; v.y += (to.y / d * s + arc - v.y) * q; v.z += (to.z / d * s - v.z) * q; return d; }
/** Falling free. push: { x, z } where you lean to, length 0 to 1. */
export function fall(v, dt, push = { x: 0, z: 0 }) { const s = hypot(v.x, v.y, v.z), k = .0030 * s; v.x += (push.x * 9 - v.x * k) * dt; v.z += (push.z * 9 - v.z * k) * dt; v.y += (-G * 1.12 - v.y * k) * dt; return v; }
/** The small parachute. o: { yaw, turn, go, slow, bank, pitch, open }. */
export function chute(v, o, dt, { turn = 0, go = 0, slow = 0, high = 99 } = {}) {
  const k = (r) => 1 - exp(-dt * r), to = (n, x, r) => { o[n] = (o[n] ?? 0) + (x - (o[n] ?? 0)) * k(r); }; to('open', 1, 3.6); to('turn', turn, 2.8); to('go', go, 1.8); to('slow', slow, 2.4); o.yaw = near(o.yaw + o.turn * 1.15 * dt); const flare = clamp((5 - high) / 4, 0, 1), f = (9 + 5 * o.go - 5.4 * o.slow) * (1 - .5 * flare), sink = (4.6 + 3.6 * o.go - 1.9 * o.slow + 2.2 * abs(o.turn)) * (1 - .6 * flare), firm = k(.5 + 1.5 * o.open); v.x += (sin(o.yaw) * f - v.x) * firm; v.z += (cos(o.yaw) * f - v.z) * firm; v.y += (-sink - v.y) * k(.4 + 2.4 * o.open); to('bank', -o.turn * .55, 3); to('lean', .16 * o.go - .2 * o.slow - .16 * flare, 2.5); o.flare = flare; return v;
}
