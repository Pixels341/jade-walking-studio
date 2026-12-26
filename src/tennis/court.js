// The tennis court between the first road and the lake: where it stands and how it is measured.
// Its own directions: x across (east), z along (south), y up from its surface; the net stands at z = 0. Metres.
const { hypot, abs, max, min } = Math;
export const COURT = { name: 'Tennis court', x: 17.3, z: 4.6, y: 0, half: [8.3, 17] };
/** Half the length, half the width for one and for two on a side, how far the service line is from the net. */
export const LONG = 11.885, SINGLE = 4.115, DOUBLE = 5.485, SERVICE = 6.40, NET = { low: .914, post: 1.07, out: 6.40 };
/** The way in: on the road side beside the net, half as wide as this. */
export const GATE = .72, FENCE = 3.0;
/** How high the net is there; 0 beside the posts. */
export const netAt = (x) => { const a = abs(x); return a > NET.out ? 0 : NET.low + (NET.post - NET.low) * a / NET.out; };
const WIDE = .05, BASE = .10;
/** What is painted there: 'line', 'in' or 'out'. Every line belongs to the field it closes. */
export function paint(x, z) {
  const a = abs(x), b = abs(z), long = b <= LONG, on = (v, at, w = WIDE) => v <= at && v >= at - w;
  if (a <= DOUBLE && on(b, LONG, BASE)) return 'line'; if (long && (on(a, DOUBLE) || on(a, SINGLE))) return 'line';
  if (a <= SINGLE && on(b, SERVICE)) return 'line'; if (a <= WIDE / 2 && (b <= SERVICE || (long && b >= LONG - .20))) return 'line';
  return a <= DOUBLE && long ? 'in' : 'out';
}

/** The court where it stands on the map. */
export class Court {
  constructor() { Object.assign(this, COURT); this.top = this.y + .12; this.clear = [-14, -7, 0, 7, 14].flatMap((b) => [-3.5, 3.5].map((a) => [this.x + a, this.z + b, 8.2])); this.boxes = [[this.x - 8.6, this.x + 8.6, this.z - 17.3, this.z + 17.3], [4.2, this.x - 8, this.z - 1.05, this.z + 1.05]]; }
  spot(x, z, y = 0) { return { x: this.x + x, y: this.top + y, z: this.z + z }; }
  inside(x, z, more = 0) { return abs(x - this.x) < this.half[0] + more && abs(z - this.z) < this.half[1] + more; }
  /** The paved way from the road to the gate. */
  apron(x, z) { return x > 3.6 && x <= this.x - this.half[0] && abs(z - this.z) < GATE + .25; }
  far(x, z) { return hypot(max(0, abs(x - this.x) - this.half[0]), max(0, abs(z - this.z) - this.half[1])); }
}
/** Somebody stays on their own half, inside the fence. side: -1 or 1, the half along z. */
export function keep(p, side) { p.x = min(COURT.half[0] - .5, max(.5 - COURT.half[0], p.x)); const z = min(COURT.half[1] - .45, max(.55, p.z * side)); p.z = z * side; return p; }
