// The shape of a head as a net around it: rows from the top of the skull down to the collar, columns around it (0 = the face, a quarter = their left).
// Above the middle of the skull a point is found by its direction from there, below it by its height and its direction from an axis that runs down into the neck.
export const NU = 192, TOP = 56, LOW = 88, NV = TOP + LOW + 1;
const { sin, cos, atan2, hypot, PI, max, min, floor } = Math;
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
/** h: { at: middle of the skull, seen from the joint of the head; roll; deep: how far down it goes; lean: how far the axis goes back on that way } */
export class Net {
  constructor(h) { Object.assign(this, h); this.c = cos(h.roll); this.s = sin(h.roll); }
  /** into the frame of the skull and back */
  into([x, y, z]) { x -= this.at[0]; y -= this.at[1]; z -= this.at[2]; return [x * this.c + y * this.s, -x * this.s + y * this.c, z]; }
  out([x, y, z]) { return [x * this.c - y * this.s + this.at[0], x * this.s + y * this.c + this.at[1], z + this.at[2]]; }
  axis(y) { return y >= 0 ? 0 : -this.lean * smooth(-y / this.deep * 1.15); }
  /** a point of the skull's frame as [column, row, distance] */
  of([x, y, z]) { const a = atan2(x, z - this.axis(y)) / (2 * PI) * NU, u = a < 0 ? a + NU : a; if (y >= 0) { const f = hypot(x, z); return [u, atan2(f, y) / (PI / 2) * TOP, hypot(f, y)]; } return [u, TOP - y / this.deep * LOW, hypot(x, z - this.axis(y))]; }
  point(u, v, r) { const a = u / NU * 2 * PI; if (v <= TOP) { const e = v / TOP * PI / 2; return [sin(a) * sin(e) * r, cos(e) * r, cos(a) * sin(e) * r]; } const y = -(v - TOP) / LOW * this.deep; return [sin(a) * r, y, cos(a) * r + this.axis(y)]; }
}
/** reads a field of the net between its points */
export function read(F, u, v, ch = 1, c = 0) { const a = floor(u), b = clamp(floor(v), 0, NV - 2), f = u - a, g = clamp(v - b), w = (k) => ((k % NU) + NU) % NU, q = (i, j) => F[ch * (j * NU + w(i)) + c]; return mix(mix(q(a, b), q(a + 1, b), f), mix(q(a, b + 1), q(a + 1, b + 1), f), g); }
