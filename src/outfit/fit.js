// Pieces of different outfits on top of each other, the way wear/dress.py lays them when an outfit is made: a shirt over trousers or tucked into a skirt,
// trouser legs around shoes, legs into boots. Only numbers, so it can be tested without a screen.
const { PI, abs, atan2, hypot, max, min, floor, exp, sin, cos } = Math, TAU = 2 * PI, clamp = (x, a, b) => max(a, min(b, x)), step = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const NAN = NaN, percentile = (l, q) => { if (!l.length) return NAN; const s = Float64Array.from(l).sort(), i = q / 100 * (s.length - 1), j = floor(i); return s[j] + ((s[j + 1] ?? s[j]) - s[j]) * (i - j); };
/** Reads a table that goes around once. */
const round = (t, a) => { const n = t.length, u = (a + PI) / TAU * n - .5, i = floor(u), f = u - i; return t[((i % n) + n) % n] * (1 - f) + t[((i + 1) % n + n) % n] * f; };
const blur = (t) => t.map((v, i) => (t.at(i - 1) + 2 * v + t[(i + 1) % t.length]) / 4), wide = (t, f = max) => t.map((v, i) => f(t.at(i - 1), v, t[(i + 1) % t.length]));

/** The middle of the trunk at every height. */
export class Axis {
  constructor(fit) { this.y = fit.y; this.c = fit.c; }
  z(y) { const { y: Y, c } = this; if (y <= Y[0]) return c[0]; for (let i = 1; i < Y.length; i++) if (y <= Y[i]) return c[i - 1] + (c[i] - c[i - 1]) * (y - Y[i - 1]) / (Y[i] - Y[i - 1]); return c.at(-1); }
}
/** A piece as it is without the others: { P, I } with everything that is otherwise hidden. */
export function loose(part) {
  const P = Float32Array.from(part.attributes.position.array), l = part.loose; if (l) for (let k = 0; k < l.at.length; k++) for (let c = 0; c < 3; c++) P[3 * l.at[k] + c] += l.by[3 * k + c] * 2e-5;
  const I = part.index.array; if (!part.rest) return { P, I }; const J = new I.constructor(I.length + part.rest.length); J.set(I); J.set(part.rest, I.length); return { P, I: J };
}
/** Which points hang on the arms. */
export function onArms(part, arms) {
  const set = new Set(arms), is = part.joints.map((n) => set.has(n)), n = part.attributes.position.count, w = part.attributes.skinWeight.array, out = new Uint8Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < 4; k++) if (is[part.joint[4 * i + k]]) s += w[4 * i + k]; out[i] = s > 76 ? 1 : 0; } return out;
}
const faces = (I, keep) => { const out = new I.constructor(I.length); let n = 0; for (let t = 0; t < I.length; t += 3) if (keep(I[t], I[t + 1], I[t + 2])) { out[n++] = I[t]; out[n++] = I[t + 1]; out[n++] = I[t + 2]; } return out.slice(0, n); };

const N = 96, DY = .01;
/** The height of a shirt's lower edge around the body. */
export function hemline(P, arm, A) {
  const h = new Array(N).fill(9); let low = 9; for (let i = 0; i < arm.length; i++) if (!arm[i]) low = min(low, P[3 * i + 1]); for (let i = 0; i < arm.length; i++) { const y = P[3 * i + 1]; if (arm[i] || y > low + .16) continue; const b = floor((atan2(P[3 * i], P[3 * i + 2] - A.z(y)) + PI) / TAU * N) % N; if (y < h[b]) h[b] = y; }
  const mid = percentile(h.filter((v) => v < 5), 50), t = h.map((v) => (v > 5 ? mid : v)); return t.map((_, i) => { let s = 0; for (let k = -3; k <= 3; k++) s += t[(i + k + N) % N]; return s / 7; });
}
/** The upper piece lies over the lower one. Changes P. below: points of the lower piece. */
export function over(P, arm, below, A, gap = .006, most = .035) {
  let y0 = 9; for (let i = 0; i < arm.length; i++) if (!arm[i]) y0 = min(y0, P[3 * i + 1]); y0 -= .02; const n = 40, far = new Float32Array(N * n), near = new Float32Array(N * n).fill(9), at = (x, y, z) => { const j = floor((y - y0) / DY); return j < 0 || j >= n ? -1 : (floor((atan2(x, z) + PI) / TAU * N) % N) * n + j; };
  for (let i = 0; i < below.length; i += 3) { const x = below[i], y = below[i + 1]; if (abs(x) > .27) continue; const z = below[i + 2] - A.z(y), k = at(x, y, z); if (k >= 0) far[k] = max(far[k], hypot(x, z)); } for (let i = 0; i < arm.length; i++) { if (arm[i]) continue; const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2] - A.z(y), k = at(x, y, z); if (k >= 0) near[k] = min(near[k], hypot(x, z)); }
  const F = far.slice(); for (let i = 0; i < N; i++) for (let j = 0; j < n; j++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (j + b >= 0 && j + b < n) F[i * n + j] = max(F[i * n + j], far[((i + a + N) % N) * n + j + b]);
  let d = F.map((f, k) => (near[k] < 5 && f > 0 ? clamp(f + gap - near[k], 0, most) : 0)); const ring = (f) => { const o = new Float32Array(d.length); for (let i = 0; i < N; i++) for (let j = 0; j < n; j++) o[i * n + j] = f(i, j); d = o; }, g = (i, j) => d[((i + N) % N) * n + j];
  for (let q = 0; q < 3; q++) ring((i, j) => max(g(i, j), (g(i + 1, j) + g(i, j) + g(i - 1, j)) / 3)); for (let i = 0; i < N; i++) { for (let j = 1; j < n; j++) d[i * n + j] = max(d[i * n + j], d[i * n + j - 1] * .9); for (let j = n - 2; j >= 0; j--) d[i * n + j] = max(d[i * n + j], d[i * n + j + 1] * .8); }
  const w = Array.from({ length: 9 }, (_, k) => exp(-((k - 4) ** 2) / 6)), sum = w.reduce((a, b) => a + b); ring((i, j) => w.reduce((s, v, k) => s + v * g(i + k - 4, j), 0) / sum);
  for (let i = 0; i < arm.length; i++) { if (arm[i]) continue; const x = P[3 * i], y = P[3 * i + 1]; if (y >= y0 + n * DY) continue; const c = A.z(y), z = P[3 * i + 2] - c, r = hypot(x, z), u = (atan2(x, z) + PI) / TAU * N - .5, i0 = floor(u), fu = u - i0, v = clamp((y - y0) / DY - .5, 0, n - 1.001), j = floor(v), fv = v - j, e = (g(i0, j) * (1 - fu) + g(i0 + 1, j) * fu) * (1 - fv) + (g(i0, j + 1) * (1 - fu) + g(i0 + 1, j + 1) * fu) * fv, k = 1 + e / max(r, .02); P[3 * i] = x * k; P[3 * i + 2] = c + z * k; }
}
/** Tucked into the band of a skirt. Changes P and gives back the triangles that are left. */
export function tuck(P, I, arm, band, A) {
  for (let i = 0; i < arm.length; i++) { const y = P[3 * i + 1]; if (arm[i] || y > band.y + .13) continue; const c = A.z(y), x = P[3 * i], z = P[3 * i + 2] - c, a = atan2(x, z), up = max(0, y - band.y), lim = line(band.a, band.r, a) - .0032 + .010 * step(up / .03) + max(0, up - .010) * .75, k = min(1, lim / max(hypot(x, z), .02)); P[3 * i] = x * k; P[3 * i + 2] = c + z * k; }
  const low = band.y - .02, on = (i) => arm[i] || P[3 * i + 1] > low; return faces(I, (a, b, c) => on(a) || on(b) || on(c));
}
/** A table over angles that goes around. */
function line(a, r, x) { const n = a.length; if (x < a[0] || x >= a[n - 1]) { const gap = a[0] + TAU - a[n - 1], f = ((x < a[0] ? x + TAU : x) - a[n - 1]) / gap; return r[n - 1] + (r[0] - r[n - 1]) * f; } const u = (x - a[0]) / (a[n - 1] - a[0]) * (n - 1), i = min(n - 2, floor(u)); return r[i] + (r[i + 1] - r[i]) * (u - i); }
/** What of the lower piece is below the shirt goes. */
export const under = (P, I, hem, A) => { const up = new Float32Array(P.length / 3); for (let i = 0; i < up.length; i++) { const y = P[3 * i + 1]; up[i] = y - hem[floor((atan2(P[3 * i], P[3 * i + 2] - A.z(y)) + PI) / TAU * N) % N]; } return faces(I, (a, b, c) => up[a] < .035 || up[b] < .035 || up[c] < .035); };

const NA = 48, slot = (a) => floor((a + PI) / TAU * NA) % NA;
/** below: what is worn on the feet; the hem never ends above it. In front, trouser legs are uneven where the shoes were that they were made with. With other shoes they get a new, straight hem above that. */
export function trim(L, ground, below = []) {
  const { P } = L, ROWS = 24, H = .008, high = (k) => { let y = -9; for (const Q of below) for (let i = 0; i < Q.length; i += 3) if (Q[i] * k > .02) y = max(y, Q[i + 1]); return y < -8 ? 9 : y; }; for (const k of [1, -1]) {
    const mine = (i) => P[3 * i] * k > .02 && P[3 * i + 1] < ground + .34, ys = []; for (const i of L.I) if (mine(i)) ys.push(P[3 * i + 1]); const hem = percentile(ys, 1.5), y0 = hem - .02; let cx = 0, cz = 0, n = 0; for (const i of L.I) { const y = P[3 * i + 1]; if (mine(i) && y > hem + .05 && y < hem + .14) { cx += P[3 * i]; cz += P[3 * i + 2]; n++; } } if (!n) continue; cx /= n; cz /= n;
    const full = new Uint8Array(NA * ROWS), put = (x, y, z) => { const r = floor((y - y0) / H); if (r >= 0 && r < ROWS) full[slot(atan2(x - cx, z - cz)) * ROWS + r] = 1; };
    for (let t = 0; t < L.I.length; t += 3) { const [a, b, c] = [L.I[t], L.I[t + 1], L.I[t + 2]]; if (!mine(a) || !mine(b) || !mine(c) || min(P[3 * a + 1], P[3 * b + 1], P[3 * c + 1]) > y0 + ROWS * H) continue; for (const [u, v] of [[1, 0], [0, 1], [0, 0], [.5, .5], [.5, 0], [0, .5], [.33, .33], [.67, .17], [.17, .67], [.17, .17]]) { const w = 1 - u - v, q = (e) => P[3 * a + e] * u + P[3 * b + e] * v + P[3 * c + e] * w; put(q(0), q(1), q(2)); } }
    const open = []; for (let s = 0; s < NA; s++) { let r = ROWS - 6; while (r >= 0 && (full[s * ROWS + r] || (full[s * ROWS + r - 1] && full[s * ROWS + r + 1]))) r--; open.push(y0 + (r + 1) * H); } const cut = min(max(percentile(open, 97) + .003, hem + .008), hem + .10, high(k) - .014);
    const low = new Uint8Array(P.length / 3); for (let i = 0; i < low.length; i++) if (mine(i) && P[3 * i + 1] < cut) low[i] = 1; L.I = faces(L.I, (a, b, c) => !(low[a] && low[b] && low[c]));
    for (let i = 0; i < low.length; i++) { if (!mine(i)) continue; if (low[i]) P[3 * i + 1] = cut; const g = .0022 * step((cut + .016 - P[3 * i + 1]) / .006), x = P[3 * i] - cx, z = P[3 * i + 2] - cz, r = hypot(x, z) || 1; P[3 * i] += x / r * g; P[3 * i + 2] += z / r * g; }
  } return L;
}
/** Trouser legs lie around the shoes, and the shafts of boots stay inside them. Changes both; gives back the triangles of the shoes that are left, and how high the hems are. */
export function shod(L, S, ground) {
  const hems = []; let I = S.I; for (const k of [1, -1]) {
    const w = []; for (let i = 0; i < L.P.length / 3; i++) if (L.P[3 * i] * k > .02 && L.P[3 * i + 1] < ground + .30) w.push(i); const hem = percentile(w.map((i) => L.P[3 * i + 1]), 1.5); hems.push(hem); const top = [], X = S.P; for (let i = 0; i < X.length; i += 3) if (X[i] * k > 0 && X[i + 1] > hem - .03 && X[i + 1] < hem + .05) top.push(i); if (top.length <= 20) continue;
    let a0 = 9, a1 = -9; for (const i of top) { a0 = min(a0, X[i]); a1 = max(a1, X[i]); } const z = top.map((i) => X[i + 2]), z0 = percentile(z, 3), cx = (a0 + a1) / 2, cz = (z0 + min(percentile(z, 97), z0 + .13)) / 2; let far = new Array(NA).fill(0); for (const i of top) { const s = slot(atan2(X[i] - cx, X[i + 2] - cz)); far[s] = max(far[s], hypot(X[i] - cx, X[i + 2] - cz)); } far = blur(wide(far)).map((v) => v + .0065);
    const Z = L.P, near = (lo) => { const t = new Array(NA).fill(9); for (const i of w) { const y = Z[3 * i + 1]; if (y >= hem + .06 || y < lo) continue; const s = slot(atan2(Z[3 * i] - cx, Z[3 * i + 2] - cz)); t[s] = min(t[s], hypot(Z[3 * i] - cx, Z[3 * i + 2] - cz)); } const m = percentile(t.filter((v) => v < 5), 50); return t.map((v) => (v > 5 ? m : v)); };
    let e = far.map(((n) => (v, i) => clamp(v - n[i] - .003, 0, .058))(near(-9))); e = blur(e.map((v, i) => max(v, (e.at(i - 1) + e[(i + 1) % NA]) / 2)));
    for (const i of w) { const x = Z[3 * i] - cx, q = Z[3 * i + 2] - cz, f = 1 + round(e, atan2(x, q)) * step(1 - (Z[3 * i + 1] - hem - .05) / .08) / max(hypot(x, q), .02); Z[3 * i] = cx + x * f; Z[3 * i + 2] = cz + q * f; }
    const lim = wide(near(hem - .02), min).map((v) => max(v - .006, .046));
    // toe and instep stay outside, the trouser leg rests on them: there the shoe goes in only from higher up
    let from = new Array(NA).fill(hem); for (let i = 0; i < X.length; i += 3) { const y = X[i + 1]; if (X[i] * k <= 0 || y < hem - .03 || y > hem + .12) continue; const x = X[i] - cx, q = X[i + 2] - cz, a = atan2(x, q); if (abs(a) < 1.35 && hypot(x, q) > round(lim, a) + .022) { const s = slot(a); from[s] = max(from[s], y + .006); } } from = blur(blur(wide(from)));
    const up = X.slice(); for (let i = 0; i < X.length; i += 3) { if (X[i] * k <= 0) continue; const x = X[i] - cx, q = X[i + 2] - cz, g = step((X[i + 1] - round(from, atan2(x, q)) + .022) / .02); if (!g) continue; const f = 1 + (min(1, round(lim, atan2(x, q)) / max(hypot(x, q), .01)) - 1) * g; X[i] = cx + x * f; X[i + 2] = cz + q * f; }
    const high = (i) => up[3 * i] * k > 0 && up[3 * i + 1] > round(from, atan2(up[3 * i] - cx, up[3 * i + 2] - cz)) + .03; I = faces(I, (a, b, c) => !(high(a) && high(b) && high(c)));
  } return { I, hems };
}
/** Bare legs and socks go into shoes made for somebody else's outfit. list: [{ P, I }]; gives back the triangles that are left of each. */
export function into(list, S) {
  const cut = [], X = S.P; for (const k of [1, -1]) {
    let y1 = -9; for (let i = 0; i < X.length; i += 3) if (X[i] * k > 0) y1 = max(y1, X[i + 1]); const rim = []; for (let i = 0; i < X.length; i += 3) if (X[i] * k > 0 && X[i + 1] > y1 - .03) rim.push(i); const q = (c, p) => percentile(rim.map((i) => X[i + c]), p), x0 = q(0, 4), x1 = q(0, 96), z0 = q(2, 4), z1 = q(2, 96), cx = (x0 + x1) / 2, cz = max(z0 + .042, min((z0 + z1) / 2, z0 + .062)), polar = rim.map((i) => [atan2(X[i] - cx, X[i + 2] - cz), hypot(X[i] - cx, X[i + 2] - cz)]);
    const lim = blur(Array.from({ length: NA }, (_, s) => { const a = -PI + (s + .5) / NA * TAU, l = polar.filter(([b]) => abs(atan2(sin(b - a), cos(b - a))) < .35).map((v) => v[1]); return l.length ? percentile(l, 15) : .05; })).map((v) => v - .0045), deep = y1 - .034; cut.push([k, deep]);
    // the middle of the leg at every height
    const bins = 40, sum = Array.from({ length: bins }, () => [0, 0, 0]), b0 = y1 - .15; for (const { P } of list) for (let i = 0; i < P.length; i += 3) { if (P[i] * k <= 0) continue; const b = floor((P[i + 1] - b0) / .01); if (b < 0 || b >= bins) continue; sum[b][0] += P[i]; sum[b][1] += P[i + 2]; sum[b][2]++; } const mid = sum.map(([x, z, n]) => (n ? [x / n, z / n] : null)), at = (y) => { const b = clamp(floor((y - b0) / .01), 0, bins - 1); for (let d = 0; d < bins; d++) { const m = mid[b + d] ?? mid[b - d]; if (m) return m; } return [cx, cz]; };
    for (const { P } of list) for (let i = 0; i < P.length; i += 3) { const y = P[i + 1]; if (P[i] * k <= 0 || y > y1 + .10) continue; const [mx, mz] = at(y), w = step((y1 + .10 - y) / .10), nx = mx + (cx - mx) * w, nz = mz + (cz - mz) * w, x = P[i] - mx, z = P[i + 2] - mz, r = hypot(x, z), g = (1 + (min(1, round(lim, atan2(x, z)) / max(r, .01)) - 1) * step((y1 + .035 - y) / .03)) * (1 - .22 * step((y1 - .006 - y) / .028)); P[i] = nx + x * g; P[i + 2] = nz + z * g; }
  }
  const gone = (P) => (i) => cut.some(([k, d]) => P[3 * i] * k > 0 && P[3 * i + 1] < d); return list.map(({ P, I }) => { const g = gone(P); return faces(I, (a, b, c) => !(g(a) && g(b) && g(c))); });
}
/** Only what is below this height, for each leg. */
export const below = (P, I, hems, more = .05) => { const hid = (i) => P[3 * i + 1] > hems[P[3 * i] > 0 ? 0 : 1] + more; return faces(I, (a, b, c) => !(hid(a) && hid(b) && hid(c))); };
/** What was laid on one shirt lies on another: moved by how much farther that one reaches out there. */
export function onto(P, own, other, A) {
  const n = 80, lo = other.low, reach = (s) => { const t = new Float32Array(N * n); for (let i = 0; i < s.arm.length; i++) { if (s.arm[i]) continue; const y = s.P[3 * i + 1], j = floor((y - lo) / DY); if (j < 0 || j >= n) continue; const x = s.P[3 * i], z = s.P[3 * i + 2] - A.z(y), k = (floor((atan2(x, z) + PI) / TAU * N) % N) * n + j; t[k] = max(t[k], hypot(x, z)); } return t; }, a = reach(own), b = reach(other); let d = a.map((v, k) => (v && b[k] ? clamp(b[k] - v, -.02, .06) : 0));
  for (let q = 0; q < 6; q++) { const o = d.slice(); for (let i = 0; i < N; i++) for (let j = 0; j < n; j++) { const g = (u, v) => o[((u + N) % N) * n + clamp(v, 0, n - 1)]; const s = (g(i - 1, j) + g(i + 1, j) + g(i, j - 1) + g(i, j + 1)) / 4; d[i * n + j] = max(o[i * n + j], s) * .5 + s * .5; } }
  for (let i = 0; i < P.length; i += 3) { const y = P[i + 1], c = A.z(y), x = P[i], z = P[i + 2] - c, r = hypot(x, z), j = clamp(floor((y - lo) / DY), 0, n - 1), e = d[(floor((atan2(x, z) + PI) / TAU * N) % N) * n + j], k = 1 + e / max(r, .03); P[i] = x * k; P[i + 2] = c + z * k; }
}
