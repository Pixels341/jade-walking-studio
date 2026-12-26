// The brick house beside the first road, across from the skate park: where it stands, the level ground under it, its porch and steps to walk on, and what is in the way.
// Pure maths like map.js. a runs along its front (to the right, seen from the road), b towards the road. Metres. land/home.py builds it from the same numbers.
const { abs, hypot, max, min } = Math, clamp = (x, a, b) => min(b, max(a, x));
export const HOUSE = { name: 'Brick house', x: -24, z: -91, y: .70 };
/** Height of the porch floor; half its width, how far it reaches; the brick posts. */
export const PORCH = { floor: .99, half: 4.99, deep: 3.45, posts: [-4.6, -1.4, 1.8, 4.6], line: 3.06, thick: .78, ceiling: 3.54, rail: 1.62 };
/** The front steps, in the middle of the door: five of them; and the walls beside them. */
export const STEPS = { a: .20, half: .88, from: 3.31, run: 1.68, wall: .58, long: 1.12, high: .93 };
export const BODY = { a: 5.4, b0: -9.5, b1: 0, high: 9.2 };
/** The leaf of the front door: where it hangs, how wide it is, how far it swings into the hall. */
export const DOOR = { hinge: -.29, b: -.085, wide: .98, turn: 1.78, frame: [-.34, .74] };
/** The yard that is level: half its width, how far back and how far to the road. */
const YARD = { a: 11, b0: -12.5, b1: 11 };

export class Plot {
  constructor() {
    Object.assign(this, HOUSE); this.rooms = null; this.open = 0; const T = (a, b, r) => { const p = this.spot(a, b); return [p.x, p.z, r]; };
    /** where no tree or rock grows: x, z, radius */
    this.clear = [T(0, -5, 11.5), T(-6, 5, 7.5), T(6, 5, 7.5), T(.2, 11, 6), T(-9.4, 7.2, 5), ...TREES.map((t) => T(t[1], t[2], 4))];
    const box = (a0, a1, b0, b1) => { const p = this.spot(a0, b0), q = this.spot(a1, b1); return [min(p.x, q.x), max(p.x, q.x), min(p.z, q.z), max(p.z, q.z)]; };
    /** and no grass: x0 x1 z0 z1 */
    this.boxes = [box(-5.6, 5.9, -9.7, 3.6), box(-1.30, 1.70, 3.4, 5.1), box(-.75, 1.15, 5, 15.2), box(-4.3, -1.2, 3.95, 4.8), box(2.2, 5.45, 3.95, 4.8), box(-1, 1, -11.7, -9.5)];
  }
  /** From the house to the world. */
  spot(a, b, h = 0) { return { x: this.x + b, y: this.y + h, z: this.z - a }; }
  a(z) { return this.z - z; }
  b(x) { return x - this.x; }
  /** How far a point is from the level yard. */
  far(x, z) { const a = this.a(z), b = this.b(x); return hypot(max(0, abs(a) - YARD.a), max(0, YARD.b0 - b, b - YARD.b1)); }
  near(x, z, more = 0) { return abs(this.a(z)) < 16 + more && abs(this.b(x)) < 16 + more; }
  /** Height of brick or concrete under your feet over the yard; null where only grass grows. */
  rise(x, z) {
    const a = this.a(z), b = this.b(x); if (abs(a) > BODY.a || b > 15.2) return null; if (b < BODY.b0) { const d = BODY.b0 - b; return abs(a) < .9 && d < 2.2 ? (d < 1.05 ? .9 : .8 * (1 - (d - 1) / 1.2)) : null; } if (b <= 0) return PORCH.floor;
    if (b <= PORCH.deep && abs(a) <= PORCH.half) return PORCH.floor; const s = abs(a - STEPS.a);
    if (s < STEPS.half) return b < STEPS.from + STEPS.run ? clamp(1 - (b - STEPS.from) / STEPS.run, 0, 1) * PORCH.floor : b < 12.9 ? .02 : null; return s < STEPS.half + STEPS.wall && b < PORCH.deep + STEPS.long ? STEPS.high : null;
  }
  /** Height of the roof over a point. */
  roofed(x, z) { return abs(this.a(z)) < BODY.a && this.b(x) > BODY.b0 && this.b(x) < 0 ? this.y + BODY.high : 0; }
  /** On the porch, under its ceiling. */
  porch(p) { const a = this.a(p.z), b = this.b(p.x); return abs(a) < PORCH.half && b > 0 && b < PORCH.deep && p.y > this.y - .2 && p.y < this.y + PORCH.ceiling; }
  /** The lawn round the house is mown: no tall grass and no wild flowers. */
  mown(x, z) { return abs(this.a(z)) < 11.5 && this.b(x) > -11.5 && this.b(x) < 15; }
  // ---------------------------------------------------------------- the rooms
  /** what: floors, ceilings, stairs and everything in the way, as land/homein.py wrote it down. From then on people can go inside. */
  furnish(what) { this.rooms = what; this.open = 0; }
  /** Somebody in one of the rooms (or in the wall, half through the door). */
  within(p, more = 0) { const h = p.y - this.y; return !!this.rooms && abs(this.a(p.z)) < BODY.a + more && this.b(p.x) > BODY.b0 - more && this.b(p.x) < more && h > .55 && h < 6.75; }
  /** The floor under somebody in the house, in the world; null outside. Upstairs or downstairs is what p.y says. */
  level(p) {
    if (!this.within(p)) return null; const { floors: [low, high], stairs: [s0, s1, back, front], well } = this.rooms, a = this.a(p.z), b = this.b(p.x), h = p.y - this.y;
    if (a > s0 - .02 && a < s1 + .02 && b <= front + .15 && b >= back) { const y = low + clamp((front - b) / (front - back), 0, 1) * (high - low); if (b < well || h < high - .6) return this.y + y; } return this.y + (h > high - .6 ? high : low);
  }
  /** Moves somebody out of walls and furniture. True when there was something in the way. */
  push(p, pad = .24) {
    if (!this.rooms || !this.within(p, .9)) return false; const h = p.y - this.y, G = min(pad, .24); let a = this.a(p.z), b = this.b(p.x), any = false; const [low] = this.rooms.floors;
    const out = (a0, a1, b0, b1, pad) => { const x = clamp(a, a0, a1), z = clamp(b, b0, b1), dx = a - x, dz = b - z, d = hypot(dx, dz); if (d >= pad - 1e-5) return false; if (d > 1e-5) { a = x + dx / d * pad; b = z + dz / d * pad; } else { const s = [[a - a0, -1, 0], [a1 - a, 1, 0], [b - b0, 0, -1], [b1 - b, 0, 1]].sort((m, n) => m[0] - n[0])[0]; if (s[1]) a = s[1] < 0 ? a0 - pad : a1 + pad; else b = s[2] < 0 ? b0 - pad : b1 + pad; } return true; };
    for (let n = 0; n < 4; n++) {
      let hit = false; for (const [a0, a1, b0, b1, y0, y1] of this.rooms.blocks) if (y1 > h + .35 && y0 < h + 1.45) hit = out(a0, a1, b0, b1, G) || hit;
      if (h > low - .5 && h < low + 2) { if (this.open > .5) hit = out(DOOR.hinge - .22, DOOR.hinge - .02, DOOR.b - DOOR.wide, DOOR.b, G) || hit; else hit = out(DOOR.frame[0], DOOR.frame[1], -.14, -.03, G) || hit; } if (!hit) break; any = true;
    }
    if (any) { p.x = this.x + b; p.z = this.z - a; } return any;
  }
  /** Somebody stands where the door swings or closes. */
  doorway(p) { const a = this.a(p.z), b = this.b(p.x), h = p.y - this.y; return a > DOOR.hinge - .30 && a < DOOR.frame[1] + .15 && b > -1.35 && b < .30 && h > .5 && h < 2.6; }
  /** A point in a wall, a floor or a ceiling, for the camera of somebody near or in the house. */
  solidAt(p) {
    const a = this.a(p.z), b = this.b(p.x), h = p.y - this.y, { floors: [low, high], ceilings: [c0, c1], stairs: [s0, s1, back, front], well, blocks } = this.rooms, m = .07; if (h < low + .10 || h > c1 - .06) return true;
    if (h > c0 - .06 && h < high + .10 && !(a > s0 && a < s1 && b < well - .05 && b > back)) return true; if (a > s0 && a < s1 && b < front && b > back && h < low + (front - b) / (front - back) * (high - low) + .10) return true;
    for (const [a0, a1, b0, b1, y0, y1, wall] of blocks) if (wall && a > a0 - m && a < a1 + m && b > b0 - m && b < b1 + m && h > y0 && h < y1) return true; return !(this.open > .5) && a > DOOR.frame[0] && a < DOOR.frame[1] && b > -.20 && b < .06 && h < 3.3;
  }
  /** Where a shot meets the inside of the house: { far, n: which way the surface looks (along a, along b, up), kind: 'stone' or 'wood' }, or null when it leaves through the open door. from and dir in the world. */
  hit(from, dir, reach = 60) {
    if (!this.rooms || !this.within(from)) return null; const o = [this.a(from.z), this.b(from.x), from.y - this.y], v = [-dir.z, dir.x, dir.y], { floors: [low, high], ceilings: [c0, c1], stairs: [s0, s1, back, front], well, blocks } = this.rooms; let far = reach, side = null, kind = '';
    const box = (lo, hi, of = 'wood') => { let t0 = 0, t1 = far, w = null; for (let i = 0; i < 3; i++) { if (abs(v[i]) < 1e-7) { if (o[i] < lo[i] || o[i] > hi[i]) return; continue; } const p = (lo[i] - o[i]) / v[i], q = (hi[i] - o[i]) / v[i], s = min(p, q); if (s > t0) { t0 = s; w = [0, 0, 0]; w[i] = -Math.sign(v[i]); } t1 = min(t1, max(p, q)); } if (w && t0 < t1 && t0 < far) { far = t0; side = w; kind = of; } };
    for (const [a0, a1, b0, b1, y0, y1, wall] of blocks) box([a0, b0, y0], [a1, b1, y1], wall ? 'stone' : 'wood'); if (!(this.open > .5)) box([DOOR.frame[0], -.14, low], [DOOR.frame[1], -.03, 3.22]); const A = BODY.a, B = BODY.b0; box([-A, B, low - .5], [A, 0, low]); box([-A, B, c1], [A, 0, c1 + .5]); box([s1, B, c0], [A, 0, high]); box([-A, B, c0], [s0, 0, high]); box([s0, well, c0], [s1, 0, high]); box([s0, B, c0], [s1, back, high]);
    return side ? { far, n: side, kind } : null;
  }
  /** Whether a camera at p would be inside the house or in the roof of the porch. */
  shuts(p) { const a = abs(this.a(p.z)), b = this.b(p.x), h = p.y - this.y; if (this.rooms && h > .55 && h < 6.9 && a < BODY.a + .05 && b > BODY.b0 - .05 && b < .05) return this.solidAt(p); if (h < 0 || h > 8.6 || a > 6.4 || b > 4.2 || b < -10.5) return false; if (a < BODY.a + .1 && b > BODY.b0 - .1 && b < .16) return h < 6.9 + min(BODY.a - a, -b, b - BODY.b0) * .5; if (b > 0 && a < 5.8) return h > PORCH.ceiling - .1 && h < 4.0 + .3 * (4.1 - b); return h > 6.6 && h < 7.0; }
  /** Everything you cannot walk through: a, b, radius, height over the yard, how much wider it is above head height. */
  solids() {
    const L = [], row = (a0, b0, a1, b1, r, h, gap = r * .9) => { const n = Math.max(1, Math.ceil(hypot(a1 - a0, b1 - b0) / gap)); for (let i = 0; i <= n; i++) L.push([a0 + (a1 - a0) * i / n, b0 + (b1 - b0) * i / n, r, h, 0]); }, W = BODY, r = .5, P = PORCH, l = P.line + .20, S = STEPS;
    for (const b of [W.b1 - r, W.b0 + r]) row(-W.a + r, b, W.a - r, b, r, W.high); for (const a of [-W.a + r, W.a - r]) row(a, W.b0 + 1, a, W.b1 - 1, r, W.high); for (const a of [-2.6, 2.6]) for (const b of [-2.95, -6.55]) L.push([a, b, 2.35, W.high, 0]); L.push([5.72, -4.2, .46, 11, 0], [5.72, -4.8, .46, 11, 0]);
    for (const a of P.posts) { const q = P.thick / 2 - .20; for (const [i, j] of [[-q, -q], [q, -q], [-q, q], [q, q]]) L.push([a + i, P.line + j, .20, P.ceiling + .3, 0]); }
    for (const i of [0, 2]) row(P.posts[i] + .4, l, P.posts[i + 1] - .4, l, .17, P.rail, .2); for (const a of [-4.6, 4.6]) row(a, .1, a, 2.6, .17, P.rail, .2);
    for (const s of [-1, 1]) row(S.a + s * (S.half + S.wall / 2), P.deep + .29, S.a + s * (S.half + S.wall / 2), P.deep + S.long - .29, .29, S.high);
    for (const a of [-.84, .84]) row(a, -9.7, a, -10.6, .12, .75, .15); row(-3.85, 4.37, -1.70, 4.37, .62, 1.25); row(2.62, 4.37, 5.02, 4.37, .62, 1.25); row(-8.7, .15, -7.2, .15, .72, 1.05);
    L.push([-3.95, 2.0, .36, 1.9, 0], [-2.35, 2.05, .36, 1.9, 0], [3.35, 2.0, .36, 1.9, 0], [-3.12, 1.95, .24, 1.5, 0], [-.86, .56, .24, 2.2, 0], [1.26, .56, .24, 2.2, 0], [-.60, 1.12, .13, 1.45, 0], [1.38, 1.14, .13, 1.45, 0], [1.0, 1.02, .13, 1.45, 0], [-.48, 4.43, .14, .85, 0], [.84, 4.73, .14, .75, 0], [-6.35, 4.1, .16, 1.25, 0], [-9.4, 7.2, .24, 8, 1.4]);
    for (const [, a, b, s] of TREES) L.push([a, b, .30 * s, 12 * s, 1.6]); return L;
  }
}
/** The tall conifers behind and beside it: which one, a, b, size. */
export const TREES = [['spruce', 9.8, -3.2, 1.22], ['pine', 12.6, -7.5, 1.38], ['spruce', 9.2, -15.2, 1.34], ['pine', 4.6, -20.5, 1.45], ['spruce', -5.8, -20, 1.2], ['pine', -10.4, -13.6, 1.36], ['spruce', -12.4, -5.0, 1.12]];
