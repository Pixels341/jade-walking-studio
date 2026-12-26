// The skate park beside the first road: a bowl in a raised deck, quarter pipes, a fun box, stairs with a handrail, a ledge and rails.
// Only its shape: how high it is at a point, which way it slopes, and what you can slide along. a runs along it (south), b across (east). Metres.
const { hypot, sqrt, max, min, abs } = Math, clamp = (x, a, b) => min(b, max(a, x));
export const PARK = { name: 'Skate park', x: 25.5, z: -74, y: .76, half: [12.5, 22], gate: { a0: -.8, a1: 2.4 } };
export const DECK = 1.7, BEND = 2.0, STAIRS = { a0: -5.5, step: .32, n: 8, b0: -6, b1: -1.5 }, BANK = { a0: -5.5, a1: -1.2, b0: -12.5, b1: -6 }, END = { a: 19.7, b1: 10 }, SIDE = { b: 11.3, a0: 0, a1: 15, high: 1.0, bend: 1.6 }, BOX = { a0: 4, a1: 6.4, a2: 9.6, a3: 12, b0: -2.6, b1: 3.4, high: .75 }, LEDGE = { a0: 3.6, a1: 9.2, b0: 7.0, b1: 7.7, high: .42 }, RISE = { a0: 16.5, a1: 19.7, b0: 10, b1: 12.5 };
const run = (H, R) => sqrt(R * R - (R - H) ** 2), BOWL = [[-14.3, -3.3, 6.3], [-13.3, 5.0, 5.2]];
/** Metres to the edge of the bowl, below 0 in it, and which way out is. */
export function rim(a, b) {
  const D = BOWL.map(([x, y, r]) => hypot(a - x, b - y) - r), k = 2.2, h = clamp(.5 + .5 * (D[1] - D[0]) / k, 0, 1), d = D[1] * (1 - h) + D[0] * h - k * h * (1 - h), g = BOWL.map(([x, y]) => { const l = hypot(a - x, b - y) || 1; return [(a - x) / l, (b - y) / l]; }), ga = g[1][0] * (1 - h) + g[0][0] * h, gb = g[1][1] * (1 - h) + g[0][1] * h; return [d, ga, gb];
}
/** A quarter of a pipe: t metres before its edge (0 at the edge, more further in). Height and steepness. */
export function bend(t, H = DECK, R = BEND) { const w = run(H, R); if (t <= 0) return [H, 0]; const u = w - t; if (u <= 0) return [0, 0]; const y = R - sqrt(R * R - u * u); return [y, u / sqrt(R * R - u * u)]; }
export const reach = run;
/** Height over the plate, and how it rises along a and b. */
export function shape(a, b) {
  if (a <= -5.5) { const [d, ga, gb] = rim(a, b); if (d >= 0) return [DECK, 0, 0]; const [h, s] = bend(-d); return [h, s * ga, s * gb]; }
  if (a < BANK.a1 && b < BANK.b1) { const s = DECK / (BANK.a1 - BANK.a0); return [DECK - s * (a - BANK.a0), -s, 0]; }
  if (b >= STAIRS.b0 && b < STAIRS.b1 && a < STAIRS.a0 + STAIRS.n * STAIRS.step) { const s = DECK / (STAIRS.n * STAIRS.step); return [DECK - s * (a - STAIRS.a0), -s, 0]; }
  if (b >= STAIRS.b1 && a < -5.5 + run(DECK, BEND)) { const [h, s] = bend(a + 5.5); return [h, -s, 0]; }
  if (b >= RISE.b0 && a > RISE.a0) { if (a >= RISE.a1) return [DECK, 0, 0]; const s = DECK / (RISE.a1 - RISE.a0); return [s * (a - RISE.a0), s, 0]; }
  if (a > END.a - run(DECK, BEND)) { const [h, s] = bend(END.a - a); return [h, s, 0]; }
  if (a > SIDE.a0 && a < SIDE.a1 && b > SIDE.b - run(SIDE.high, SIDE.bend)) { const [h, s] = bend(SIDE.b - b, SIDE.high, SIDE.bend); return [h, 0, s]; }
  if (a > BOX.a0 && a < BOX.a3 && b > BOX.b0 && b < BOX.b1) { const s = BOX.high / (BOX.a1 - BOX.a0); return a < BOX.a1 ? [s * (a - BOX.a0), s, 0] : a > BOX.a2 ? [BOX.high - s * (a - BOX.a2), -s, 0] : [BOX.high, 0, 0]; }
  if (a > LEDGE.a0 && a < LEDGE.a1 && b > LEDGE.b0 && b < LEDGE.b1) return [LEDGE.high, 0, 0];
  return [0, 0, 0];
}
const r = (name, a0, b0, h0, a1, b1, h1, kind = 'rail') => ({ name, kind, p: [[a0, b0, h0], [a1, b1, h1]] });
/** Everything you can slide along: from one end to the other, [a, b, height]. */
export const RAILS = [
  r('flat rail', 3, -7.6, .40, 9.4, -7.6, .40), r('handrail', -5.9, -3.75, DECK + .52, -2.5, -3.75, .52), r('box rail', 5.6, .4, BOX.high + .38, 10.4, .4, BOX.high + .38),
  r('box edge', BOX.a1, BOX.b0, BOX.high, BOX.a2, BOX.b0, BOX.high, 'edge'), r('box edge', BOX.a1, BOX.b1, BOX.high, BOX.a2, BOX.b1, BOX.high, 'edge'), r('ledge', LEDGE.a0, LEDGE.b0, LEDGE.high, LEDGE.a1, LEDGE.b0, LEDGE.high, 'edge'), r('ledge', LEDGE.a0, LEDGE.b1, LEDGE.high, LEDGE.a1, LEDGE.b1, LEDGE.high, 'edge'),
  r('coping', -5.5, STAIRS.b1, DECK, -5.5, 12.5, DECK, 'coping'), r('coping', END.a, -12.5, DECK, END.a, END.b1, DECK, 'coping'), r('coping', SIDE.a0, SIDE.b, SIDE.high, SIDE.a1, SIDE.b, SIDE.high, 'coping'),
];

/** The park where it stands on the map. */
export class Park {
  constructor() { Object.assign(this, PARK); this.top = this.y + .12; this.clear = [-17, -8.5, 0, 8.5, 17].flatMap((a) => [-6, 6].map((b) => [this.x + b, this.z + a, 10])).concat([4.5, 7, 9.5, 12].map((x) => [x, this.z + .8, 5.9])); this.rails = RAILS.map((q) => ({ ...q, a: this.spot(...q.p[0]), b: this.spot(...q.p[1]) })); }
  /** From the park to the world. */
  spot(a, b, h = 0) { return { x: this.x + b, y: this.top + h, z: this.z + a }; }
  inside(x, z, more = 0) { return abs(x - this.x) < this.half[0] + more && abs(z - this.z) < this.half[1] + more; }
  /** The paved way from the road to the gate. */
  apron(x, z) { return x > 3.6 && x <= this.x - this.half[0] && z > this.z + this.gate.a0 - .2 && z < this.z + this.gate.a1 + .2; }
  /** How far a point is from it, metres. */
  far(x, z) { return hypot(max(0, abs(x - this.x) - this.half[0]), max(0, abs(z - this.z) - this.half[1])); }
  rise(x, z) { return this.inside(x, z) ? shape(z - this.z, x - this.x)[0] : 0; }
  /** Height and direction (upright vector) of its surface there; null outside. */
  at(x, z) { if (!this.inside(x, z)) return null; const [h, sa, sb] = shape(z - this.z, x - this.x), l = 1 / hypot(sa, sb, 1); return { y: this.top + h, n: [-sb * l, l, -sa * l] }; }
  /** Nobody walks up where it is too steep: down again to where feet hold. */
  hold(p, most = 1.15) { if (!this.inside(p.x, p.z) || p.y > this.top + DECK + .6) return; for (let i = 0; i < 60; i++) { const [, sa, sb] = shape(p.z - this.z, p.x - this.x), s = hypot(sa, sb); if (s <= most) return; p.x -= sb / s * .03; p.z -= sa / s * .03; } }
}

