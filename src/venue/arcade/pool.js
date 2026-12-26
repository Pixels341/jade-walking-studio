// Pool: how the balls roll, spin, bounce and drop, the rules of eight-ball, and a computer that plays it. Pure maths.
// x along the table, y across, metres, from the middle of the cloth. Ball 0 is the cue ball, 1-7 are solid, 8 is black, 9-15 are striped.
const { abs, hypot, min, max, sqrt, sin, cos, atan2, PI } = Math, clamp = (x, a, b) => min(b, max(a, x));
export const LONG = 2.24, WIDE = 1.12, R = .0286, STEP = 1 / 480, FASTEST = 7.6;
const G = 9.81, SLIDE = .20, ROLL = .0115, SPIN = 9, HX = LONG / 2, HY = WIDE / 2, CORNER = .090, SIDE = .067, SPOT = -LONG / 4;
/** Middle of each pocket and how near a ball has to come to fall. */
export const POCKETS = [[-HX - .022, -HY - .022, .062], [0, -HY - .040, .058], [HX + .022, -HY - .022, .062], [-HX - .022, HY + .022, .062], [0, HY + .040, .058], [HX + .022, HY + .022, .062]];
/** The cushions as lines, with the slanted ends beside the pockets. */
export const RAILS = (() => {
  const L = []; for (const s of [-1, 1]) for (const e of [-1, 1]) { const a = [e * SIDE, s * HY], b = [e * (HX - CORNER), s * HY]; L.push([a, b], [a, [e * (SIDE - .012), s * (HY + .05)]], [b, [e * (HX - CORNER + .046), s * (HY + .05)]]); }
  for (const e of [-1, 1]) { const a = [e * HX, -HY + CORNER], b = [e * HX, HY - CORNER]; L.push([a, b], [a, [e * (HX + .05), -HY + CORNER - .046]], [b, [e * (HX + .05), HY - CORNER + .046]]); } return L;
})();
const ball = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, in: false });
/** The balls set up for the break. seed: which ball lies where. */
export function rack(seed = 1) {
  let s = seed * 9301 + 49297; const r = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, rest = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15]; for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  // the black ball in the middle, one of each kind in the back corners
  const place = Array(15).fill(0); place[4] = 8; const pull = (f) => rest.splice(rest.findIndex(f), 1)[0]; const c = r() < .5; place[10] = pull((n) => (n < 8) === c); place[14] = pull((n) => (n < 8) !== c); for (let i = 0; i < 15; i++) if (!place[i]) place[i] = rest.pop();
  const B = Array(16); B[0] = ball(SPOT, 0); const d = R * 2 + .0004; let i = 0; for (let row = 0; row < 5; row++) for (let k = 0; k <= row; k++) B[place[i++]] = ball(LONG / 4 + row * d * .8661, (k - row / 2) * d); return B;
}
export const copy = (B) => B.map((b) => ({ ...b }));
/** Positions only, for sending: [x, y] or 0 for a ball that is gone. */
export const pack = (B) => B.map((b) => (b.in ? 0 : [Math.round(b.x * 1e5) / 1e5, Math.round(b.y * 1e5) / 1e5]));
export function unpack(L) { if (!Array.isArray(L) || L.length !== 16) return null; return L.map((q) => { if (!Array.isArray(q)) return { ...ball(0, 0), in: true }; const [x, y] = q.map(Number); return ball(Number.isFinite(x) ? clamp(x, -HX, HX) : 0, Number.isFinite(y) ? clamp(y, -HY, HY) : 0); }); }
/** The tip meets the cue ball. angle: where it goes, power 0-1, side and high: where the tip hits, -1 to 1. */
export function strike(b, { angle, power, side = 0, high = 0 }) { const v = .25 + (FASTEST - .25) * power ** 1.45, c = cos(angle), s = sin(angle), h = high * .52, w = 2.5 * v / R; b.vx = v * c; b.vy = v * s; b.wx = -s * h * w; b.wy = c * h * w; b.wz = -side * .42 * w; }

/** One moving table. log(what, power, ball) is called for sounds. */
export class Table {
  constructor(balls, log = null) { this.b = balls; this.log = log; this.clear(); }
  clear() { this.first = 0; this.sunk = []; this.rail = false; this.time = 0; this.still = false; }
  step(h = STEP) {
    const B = this.b; let any = false; this.time += h;
    for (const b of B) {
      if (b.in) continue; const v = hypot(b.vx, b.vy), ux = b.vx - R * b.wy, uy = b.vy + R * b.wx, u = hypot(ux, uy); if (v < .003 && u < .006 && abs(b.wz) < .3) { b.vx = b.vy = b.wx = b.wy = b.wz = 0; continue; } any = true;
      if (u > .008) { const a = min(SLIDE * G * h, u / 3.5), x = ux / u, y = uy / u; b.vx -= a * x; b.vy -= a * y; b.wx -= 2.5 * a * y / R; b.wy += 2.5 * a * x / R; }
      else { const k = max(0, 1 - ROLL * G * h / max(v, 1e-6)); b.vx *= k; b.vy *= k; b.wx = -b.vy / R; b.wy = b.vx / R; }
      b.wz -= clamp(b.wz, -SPIN * h, SPIN * h); b.x += b.vx * h; b.y += b.vy * h;
    }
    if (!any) { this.still = true; return false; }
    for (let i = 0; i < 16; i++) { const p = B[i]; if (p.in) continue; for (let j = i + 1; j < 16; j++) { const q = B[j]; if (q.in) continue; const dx = q.x - p.x, dy = q.y - p.y; if (abs(dx) > 2 * R || abs(dy) > 2 * R) continue; const d = hypot(dx, dy); if (d >= 2 * R || d < 1e-9) continue; this.meet(p, q, dx / d, dy / d, d, i, j); } }
    for (const [i, b] of B.entries()) {
      if (b.in || (abs(b.x) < HX - R - .002 && abs(b.y) < HY - R - .002)) continue;
      for (const [x, y, r] of POCKETS) if (hypot(b.x - x, b.y - y) < r || abs(b.x) > HX + .055 || abs(b.y) > HY + .062) { b.in = true; this.sunk.push(i); this.log?.('pocket', clamp(hypot(b.vx, b.vy) / 3, .25, 1), i, [x, y]); b.vx = b.vy = b.wx = b.wy = b.wz = 0; break; } if (b.in) continue;
      for (const [p, q] of RAILS) this.bounce(b, p, q);
    } return true;
  }
  meet(p, q, x, y, d, i, j) {
    const gap = (2 * R - d) / 2; p.x -= x * gap; p.y -= y * gap; q.x += x * gap; q.y += y * gap; const vn = (p.vx - q.vx) * x + (p.vy - q.vy) * y; if (vn <= 0) return; const jn = vn * .97, tx = -y, ty = x;
    // the balls rub a little: a turning ball pulls the other one along
    const slip = (p.vx - q.vx) * tx + (p.vy - q.vy) * ty + R * (p.wz + q.wz), jt = clamp(slip / 7, -.05 * jn, .05 * jn); p.vx -= jn * x + jt * tx; p.vy -= jn * y + jt * ty; q.vx += jn * x + jt * tx; q.vy += jn * y + jt * ty; p.wz -= 2.5 * jt / R; q.wz -= 2.5 * jt / R;
    if (i === 0 && !this.first) this.first = j; if (this.first) this.hitAt ??= this.time; if (vn > .03) this.log?.('click', clamp(vn / 4, .05, 1), j, [p.x, p.y]);
  }
  bounce(b, [ax, ay], [bx, by]) {
    const lx = bx - ax, ly = by - ay, t = clamp(((b.x - ax) * lx + (b.y - ay) * ly) / (lx * lx + ly * ly), 0, 1), dx = b.x - ax - lx * t, dy = b.y - ay - ly * t, d = hypot(dx, dy); if (d >= R || d < 1e-9) return; const x = dx / d, y = dy / d; b.x += x * (R - d); b.y += y * (R - d); const vn = b.vx * x + b.vy * y; if (vn >= 0) return;
    const e = .86 - .05 * min(3, -vn), jn = -(1 + e) * vn, tx = -y, ty = x, slip = b.vx * tx + b.vy * ty - R * b.wz, jt = clamp(-slip * 2 / 7, -.16 * jn, .16 * jn); b.vx += jn * x + jt * tx; b.vy += jn * y + jt * ty; b.wz -= 2.5 * jt / R; b.wx = b.wx * .35 - b.vy / R * .65; b.wy = b.wy * .35 + b.vx / R * .65; if (this.first) this.rail = true; if (vn < -.05) this.log?.('cushion', clamp(-vn / 4, .05, 1), 0, [b.x, b.y]);
  }
  /** Until everything lies still. */
  settle(most = 24) { while (this.time < most && this.step()); return this; }
}
/** Where the cue ball would go: { x, y: middle of the cue ball at the first contact, ball: which one or 0, to: the direction that ball leaves in, far }. */
export function sight(B, angle) {
  const c = B[0], dx = cos(angle), dy = sin(angle); let far = 9, hit = 0; for (let i = 1; i < 16; i++) { const b = B[i]; if (b.in) continue; const px = b.x - c.x, py = b.y - c.y, m = px * dx + py * dy, q = px * px + py * py - m * m; if (m <= 0 || q >= 4 * R * R) continue; const t = m - sqrt(4 * R * R - q); if (t < far) { far = t; hit = i; } }
  for (const [p, d, e] of [[c.x, dx, HX], [c.y, dy, HY]]) if (abs(d) > 1e-6) { const t = ((d > 0 ? e - R : -e + R) - p) / d; if (t > 0 && t < far) { far = t; hit = 0; } }
  const x = c.x + dx * far, y = c.y + dy * far, to = hit ? atan2(B[hit].y - y, B[hit].x - x) : 0; return { x, y, ball: hit, to, far };
}
/** Whether the cue ball may lie there; behind: only behind the line, for the break. */
export const free = (B, x, y, behind = false) => abs(x) < HX - R && abs(y) < HY - R && (!behind || x <= SPOT + 1e-6) && B.every((b, i) => !i || b.in || hypot(b.x - x, b.y - y) > 2 * R + .001);
export function nearestFree(B, x, y, behind = false) { x = clamp(x, -HX + R + .002, behind ? SPOT : HX - R - .002); y = clamp(y, -HY + R + .002, HY - R - .002); if (free(B, x, y, behind)) return [x, y]; for (let r = .01; r < 1; r += .01) for (let k = 0; k < 24; k++) { const a = k / 24 * 2 * PI, p = x + r * cos(a), q = y + r * sin(a); if (free(B, p, q, behind)) return [p, q]; } return [x, y]; }

// ---------------------------------------------------------------- the rules of eight-ball
export const kind = (n) => (n === 8 ? 'eight' : n < 8 ? 'solid' : 'stripe');
/** turn: whose shot; group: what each player has to sink; phase: break, aim, place (ball in hand) or over. */
export const start = (turn = 0) => ({ turn, group: [null, null], phase: 'break', winner: -1, note: '' });
export const left = (B, group) => B.filter((b, i) => i && i !== 8 && !b.in && kind(i) === group).length;
/** What the player may hit first. */
export function targets(s, B) { const g = s.group[s.turn], own = B.map((_, i) => i).filter((i) => i && !B[i].in && (g ? kind(i) === g : i !== 8)); return own.length ? own : B[8].in ? [] : [8]; }
/** After a shot. was: the state before, before: the balls before, t: the table after it. Returns the new state; may set balls back. */
export function judge(was, before, t) {
  const B = t.b, s = { ...was, group: [...was.group], note: '' }, me = was.turn, you = 1 - me, sunk = t.sunk.filter((n) => n), white = t.sunk.includes(0), may = targets(was, before); let foul = '';
  if (white) foul = 'Scratch'; else if (!t.first) foul = 'No ball was hit'; else if (was.phase !== 'break' && !may.includes(t.first)) foul = t.first === 8 ? 'The eight was hit first' : 'Wrong ball first'; else if (!t.rail && !sunk.length && was.phase !== 'break') foul = 'No ball reached a cushion';
  if (white) { B[0].in = false; const [x, y] = nearestFree(B, SPOT, 0); B[0].x = x; B[0].y = y; }
  if (sunk.includes(8)) { if (was.phase === 'break') { B[8].in = false; const [x, y] = nearestFree(B, LONG / 4, 0); B[8].x = x; B[8].y = y; } else { const fair = !foul && was.group[me] && left(before, was.group[me]) === 0; s.phase = 'over'; s.winner = fair ? me : you; s.note = fair ? 'The eight is in' : foul ? `${foul} on the eight` : 'The eight went in too early'; return s; } }
  const real = sunk.filter((n) => n !== 8); if (!s.group[0] && real.length && !foul && was.phase !== 'break') { const g = kind(real[0]); s.group[me] = g; s.group[you] = g === 'solid' ? 'stripe' : 'solid'; s.note = `${g === 'solid' ? 'Solids' : 'Stripes'}`; }
  const again = !foul && (was.phase === 'break' || !s.group[me] ? real.length > 0 : real.some((n) => kind(n) === s.group[me])); if (!again) s.turn = you; s.phase = foul ? 'place' : 'aim'; if (foul) s.note = foul; return s;
}

// ---------------------------------------------------------------- a computer that plays
const clear = (B, x0, y0, x1, y1, not) => { const lx = x1 - x0, ly = y1 - y0, q = lx * lx + ly * ly || 1e-9; return B.every((b, i) => { if (b.in || not.includes(i)) return true; const t = clamp(((b.x - x0) * lx + (b.y - y0) * ly) / q, 0, 1); return hypot(b.x - x0 - lx * t, b.y - y0 - ly * t) > 2 * R - .001; }); };
/** Its next shot: { angle, power, side, high }, worked out in small bits. off: how much its hand shakes. */
export function* ponder(s, B, random = Math.random, off = .010) {
  const shake = () => (random() + random() + random() - 1.5) * off; if (s.phase === 'break') return { angle: atan2(-B[0].y, LONG / 4 - B[0].x) + shake() * .6, power: .92 + random() * .08, side: 0, high: .1 };
  const c = B[0], list = []; for (const n of targets(s, B)) for (const [px, py] of POCKETS) { const b = B[n], a = atan2(py - b.y, px - b.x), gx = b.x - cos(a) * 2 * R, gy = b.y - sin(a) * 2 * R, to = atan2(gy - c.y, gx - c.x), cut = abs(atan2(sin(a - to), cos(a - to))); if (cut > 1.25 || !clear(B, c.x, c.y, gx, gy, [0, n]) || !clear(B, b.x, b.y, px, py, [0, n])) continue; const d1 = hypot(gx - c.x, gy - c.y), d2 = hypot(px - b.x, py - b.y); list.push({ angle: to, power: clamp(.30 + .15 * (d1 * .5 + d2) / cos(cut), .3, .85), worth: cos(cut) * 1.4 - d1 * .16 - d2 * .3 }); }
  list.sort((a, b) => b.worth - a.worth); for (const q of list.slice(0, 5)) { yield; const t = new Table(copy(B)); strike(t.b[0], q); t.settle(16); const r = judge(s, B, t); if (r.phase !== 'place' && !(r.phase === 'over' && r.winner !== s.turn) && (r.turn === s.turn || r.phase === 'over')) return { angle: q.angle + shake(), power: q.power * (1 + shake() * 3), side: 0, high: 0 }; }
  // nothing to sink: at least hit something of its own
  let best = null; for (let k = 0; k < 72; k++) { const angle = k / 72 * 2 * PI + random() * .05, e = sight(B, angle); if (!targets(s, B).includes(e.ball)) continue; yield; const t = new Table(copy(B)); strike(t.b[0], { angle, power: .42 }); t.settle(8); const r = judge(s, B, t), w = (r.phase === 'aim' ? 1 : 0) + (r.phase === 'over' ? (r.winner === s.turn ? 3 : -5) : 0) + random() * .2; if (!best || w > best.w) best = { angle, w }; if (w > 1) break; }
  if (best) return { angle: best.angle + shake(), power: .42, side: 0, high: 0 }; const n = targets(s, B)[0] ?? 8; return { angle: atan2(B[n].y - c.y, B[n].x - c.x) + shake(), power: .5, side: 0, high: 0 };
}
/** The same at once. */
export function think(...a) { const j = ponder(...a); for (;;) { const r = j.next(); if (r.done) return r.value; } }
/** Where it puts the cue ball when it has it in hand. */
export function putDown(s, B) { let best = [SPOT, 0], worth = -9; for (const n of targets(s, B)) for (const [px, py] of POCKETS) { const b = B[n], a = atan2(py - b.y, px - b.x); for (const d of [.18, .32, .5]) { const x = b.x - cos(a) * d, y = b.y - sin(a) * d; if (!free(B, x, y) || !clear(B, x, y, b.x, b.y, [0, n]) || !clear(B, b.x, b.y, px, py, [0, n])) continue; const w = -hypot(px - b.x, py - b.y) - abs(d - .32) * .5; if (w > worth) { worth = w; best = [x, y]; } } } return best[0] === SPOT ? nearestFree(B, SPOT, 0) : best; }
