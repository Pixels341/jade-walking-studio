// A claw machine: eight animals on a heap, a claw on a rope, and how well it grips. The one who plays decides, the other computer only shows it.
// u: to the right for whoever plays, v: towards the glass in front, metres from the middle of the machine. The chute is in front on the left.
const { min, max, sin, hypot } = Math, clamp = (x, a, b) => min(b, max(a, x)), smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const EDGE = [-.31, .31, -.28, .28], CHUTE = [-.29, .28], HIGH = 1.58, SPEED = .20;
const dice = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** Where the animals lie: k: which one, u, v, turn, tilt. */
export function heap(seed) {
  const r = dice(seed * 7919 + 11), order = [0, 1, 2, 3, 4, 5, 6, 7]; for (let i = 7; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } const spots = [[-.21, -.20], [0, -.21], [.21, -.20], [-.24, .01], [-.03, .0], [.20, .0], [.04, .20], [.24, .20]];
  return order.map((k, i) => ({ k, u: spots[i][0] + (r() - .5) * .05, v: spots[i][1] + (r() - .5) * .05, y: .915 + .03 * r(), turn: r() * 6.28, tilt: (r() - .5) * .9, gone: false, fly: null }));
}
/** How an animal lies in the heap: place and turn. */
export const rest = (t) => ({ p: [t.u, t.y + .035 * Math.abs(t.tilt), t.v], r: [t.tilt, t.turn, t.tilt * .4] });
/** What the claw gets at (u, v): the nearest animal, or null; hold: 0 to 1, how sure the grip is. luck: 0 to 1. slip: when it lets go on the way, or 0. */
export function grab(toys, u, v, luck) {
  let best = null, far = 1e9; for (const t of toys) { if (t.gone) continue; const d = hypot(t.u - u, t.v - v); if (d < far) { far = d; best = t; } } if (!best || far > .085) return { k: -1, hold: 0, slip: 0 };
  const hold = clamp(1 - (far / .085) ** 1.6, 0, 1), chance = .30 + .62 * hold; return { k: best.k, hold, slip: luck < chance ? 0 : 1.9 + 1.5 * ((luck - chance) / (1 - chance)) };
}
export const TIMES = { down: 1.05, shut: 1.42, up: 2.45, over: 3.75, open: 4.05, fall: 4.55, end: 5.5 };
/** Where the claw is t seconds after the button: { u, v, y, open }. from: where it was, deep: how far it goes down. */
export function way(t, from, deep) {
  const T = TIMES, d = smooth(t / T.down), s = smooth((t - T.down) / (T.shut - T.down)), r = smooth((t - T.shut) / (T.up - T.shut)), o = smooth((t - T.up) / (T.over - T.up)), a = smooth((t - T.over) / (T.open - T.over)), y = HIGH + (deep - HIGH) * d + (HIGH - deep) * r;
  return { u: from[0] + (CHUTE[0] - from[0]) * o + .010 * sin(t * 9) * (t > T.shut && t < T.up ? 1 - r : 0), v: from[1] + (CHUTE[1] - from[1]) * o, y, open: (1 - s) + a };
}
