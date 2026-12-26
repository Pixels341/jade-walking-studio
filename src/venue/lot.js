// Walk-in buildings on one floor beside the first road: the barber shop and the arcade. Where they stand, the level ground under them, their walls, their door and what is in the way.
// Pure maths like map.js. a runs along the front (to the right, seen from the road), b towards the road. Metres. land/salon.py and land/arcade.py build them from the same numbers.
const { abs, hypot, max, min } = Math, clamp = (x, a, b) => min(b, max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const FLOOR = .15;
/** half: half its width, deep: how far back it reaches, roof: height of the roof, top: of the ceiling, door: middle, half its width, height; path: how far the paving reaches to the road, half its width. */
export const SITES = [
  { id: 'arcade', name: 'Neon Alley', x: -15, z: -42, y: 0, half: 12, deep: 33.4, roof: 5.3, top: 4.2, door: { a: 0, half: 1.05, high: 2.35 }, path: { b: 7.6, half: 3.2 }, bell: 'slide', shut: 'slideshut', leaves: [{ model: 'arcadedoor', a: -.525, b: -.10, slide: -.98 }, { model: 'arcadedoor', a: .525, b: -.10, slide: .98 }] },
  { id: 'salon', name: 'Fresh Cuts', x: -12, z: -62, y: .12, half: 4.6, deep: 7.6, roof: 4.3, top: 3.1, door: { a: 0, half: .50, high: 2.15 }, path: { b: 5.6, half: 1.5 }, bell: 'bell', shut: 'latch', leaves: [{ model: 'salondoor', a: -.49, b: -.09, turn: 1.5 }] },
];
const WALL = .20;

export class Lot {
  constructor(o) {
    Object.assign(this, o); this.rooms = null; this.open = 0; const p = (a, b, r) => [this.x + b, this.z - a, r], L = this.clear = []; for (let a = -this.half; a <= this.half + .1; a += this.half / Math.ceil(this.half / 4)) for (let b = 3; b > -this.deep - 1; b -= 5) L.push(p(a, b, 6.2));
    this.boxes = [[this.x - this.deep - .4, this.x + 1.7, this.z - this.half - .4, this.z + this.half + .4], [this.x + 1.5, this.x + this.path.b, this.z - this.path.half, this.z + this.path.half]];
  }
  spot(a, b, h = 0) { return { x: this.x + b, y: this.y + h, z: this.z - a }; }
  a(z) { return this.z - z; }
  b(x) { return x - this.x; }
  /** How far a point is from the level ground. */
  far(x, z) { const b = this.b(x); return hypot(max(0, abs(this.a(z)) - this.half - .8), max(0, -this.deep - 1 - b, b - 4)); }
  near(x, z, more = 0) { return abs(this.a(z)) < this.half + 2 + more && this.b(x) > -this.deep - 2 - more && this.b(x) < this.path.b + 1 + more; }
  /** Height of the floor or the paving over the level ground; null where grass grows. */
  rise(x, z) { const a = abs(this.a(z)), b = this.b(x); if (b > this.path.b || b < -this.deep || a > this.half) return null; if (b <= 0) return FLOOR; if (b < 1.6) return a < this.half ? mix(FLOOR, .10, smooth(.2, 1.5, b)) : null; return a < this.path.half ? .10 : null; }
  roofed(x, z) { return abs(this.a(z)) < this.half && this.b(x) > -this.deep && this.b(x) < 0 ? this.y + this.roof : 0; }
  mown(x, z) { return this.near(x, z, 3); }
  furnish(what) { this.rooms = what; this.open = 0; }
  within(p, more = 0) { const h = p.y - this.y, b = this.b(p.x); return !!this.rooms && abs(this.a(p.z)) < this.half + more && b > -this.deep - more && b < more && h > -.4 && h < this.top; }
  level(p) { return this.within(p) ? this.y + FLOOR : null; }
  /** Moves somebody out of walls and furniture. True when there was something in the way. */
  push(p, pad = .24) {
    if (!this.within(p, .9)) return false; const h = p.y - this.y, G = min(pad, .24), D = this.door; let a = this.a(p.z), b = this.b(p.x), any = false;
    const out = (a0, a1, b0, b1) => { const x = clamp(a, a0, a1), z = clamp(b, b0, b1), dx = a - x, dz = b - z, d = hypot(dx, dz); if (d >= G - 1e-5) return false; if (d > 1e-5) { a = x + dx / d * G; b = z + dz / d * G; } else { const s = [[a - a0, -1, 0], [a1 - a, 1, 0], [b - b0, 0, -1], [b1 - b, 0, 1]].sort((m, n) => m[0] - n[0])[0]; if (s[1]) a = s[1] < 0 ? a0 - G : a1 + G; else b = s[2] < 0 ? b0 - G : b1 + G; } return true; };
    const A = this.half, B = -this.deep, walls = [[-A, -A + WALL, B, 0], [A - WALL, A, B, 0], [-A, A, B, B + WALL], [-A, D.a - D.half, -WALL, 0], [D.a + D.half, A, -WALL, 0]];
    for (let n = 0; n < 4; n++) { let hit = false; if (h < this.roof - .2) for (const w of walls) hit = out(...w) || hit; for (const [a0, a1, b0, b1, y0, y1] of this.rooms.blocks) if (y1 > h + .35 && y0 < h + 1.45) hit = out(a0, a1, b0, b1) || hit; for (const q of this.moving?.() ?? []) hit = out(...q) || hit; if (this.open < .5) hit = out(D.a - D.half, D.a + D.half, -.14, -.04) || hit; if (!hit) break; any = true; }
    if (any) { p.x = this.x + b; p.z = this.z - a; } return any;
  }
  /** Somebody is at the door and wants through. */
  doorway(p, near = 1.7) { const a = this.a(p.z), b = this.b(p.x), h = p.y - this.y; return abs(a - this.door.a) < this.door.half + .5 && b > -near && b < near && h > -.5 && h < 2.2; }
  /** For the camera: in a wall, the floor, the ceiling or a tall piece of furniture. */
  shuts(p) {
    const a = this.a(p.z), b = this.b(p.x), h = p.y - this.y, D = this.door; if (h < 0 || h > this.roof + .1 || abs(a) > this.half + .08 || b > .08 || b < -this.deep - .08) return false; if (!this.rooms) return true;
    if (h < FLOOR + .10 || h > this.top - .06) return true; if (abs(a - D.a) < D.half && b > -WALL - .1 && h < D.high) return this.open < .5; if (abs(a) > this.half - WALL - .06 || b > -WALL - .06 || b < -this.deep + WALL + .06) return true;
    for (const [a0, a1, b0, b1, y0, y1, wall] of this.rooms.blocks) if (wall && wall !== 'step' && a > a0 - .07 && a < a1 + .07 && b > b0 - .07 && b < b1 + .07 && h > y0 && h < y1) return true; return false;
  }
  /** Where a shot meets the inside: { far, n: which way the surface looks (along a, along b, up), kind } or null when it leaves through the open door. */
  hit(from, dir, reach = 60) {
    if (!this.within(from)) return null; const o = [this.a(from.z), this.b(from.x), from.y - this.y], v = [-dir.z, dir.x, dir.y]; let far = reach, side = null, kind = '';
    const box = (lo, hi, of) => { let t0 = 0, t1 = far, w = null; for (let i = 0; i < 3; i++) { if (abs(v[i]) < 1e-7) { if (o[i] < lo[i] || o[i] > hi[i]) return; continue; } const p = (lo[i] - o[i]) / v[i], q = (hi[i] - o[i]) / v[i], s = min(p, q); if (s > t0) { t0 = s; w = [0, 0, 0]; w[i] = -Math.sign(v[i]); } t1 = min(t1, max(p, q)); } if (w && t0 < t1 && t0 < far) { far = t0; side = w; kind = of; } };
    const A = this.half, B = -this.deep, T = this.top, D = this.door; for (const [a0, a1, b0, b1, y0, y1, wall] of this.rooms.blocks) if (wall !== 'step') box([a0, b0, y0], [a1, b1, y1], wall ? 'stone' : 'wood');
    box([-A, B, -1], [A, 0, FLOOR], 'wood'); box([-A, B, T], [A, 0, T + 1], 'wood'); box([-A, B, 0], [-A + WALL, 0, T], 'stone'); box([A - WALL, B, 0], [A, 0, T], 'stone'); box([-A, B, 0], [A, B + WALL, T], 'stone'); box([-A, -WALL, 0], [D.a - D.half, 0, T], 'stone'); box([D.a + D.half, -WALL, 0], [A, 0, T], 'stone'); box([D.a - D.half, -WALL, D.high], [D.a + D.half, 0, T], 'stone'); if (this.open < .5) box([D.a - D.half, -.14, 0], [D.a + D.half, -.04, D.high], 'wood');
    return side ? { far, n: side, kind } : null;
  }
  /** Round shapes along the walls, for cars: x, z, radius, height. */
  solids() { const L = [], r = .6, A = this.half - r, B = this.deep - r, row = (a0, b0, a1, b1) => { const n = Math.ceil(hypot(a1 - a0, b1 - b0) / .55); for (let i = 0; i <= n; i++) L.push([a0 + (a1 - a0) * i / n, b0 + (b1 - b0) * i / n, r, this.roof]); }; row(-A, -r, A, -r); row(-A, -B, A, -B); row(-A, -r, -A, -B); row(A, -r, A, -B); return L; }
}
function mix(a, b, k) { return a + (b - a) * k; }
/** The ground under all of them is made level; the road, the car park and the yards beside them stay as they are. */
export function levels(sites, map, x, z, h, dist, others = []) {
  for (const [i, L] of sites.entries()) { const d = L.far(x, z); if (d >= 16) continue; let keep = max(smooth(1.6, 16, d), 1 - smooth(5.4, 7.7, dist), 1 - smooth(0, 5, map.lotDistance(x, z))); for (const o of [...others, ...sites.filter((_, j) => j < i)]) keep = max(keep, 1 - smooth(.2, 5, o.far(x, z))); h = mix(L.y, h, keep); } return h;
}
