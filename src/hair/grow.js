// Grows a head of hair: a few hundred locks are combed over the head (and lie on the clothes), and thousands of single strands follow the locks beside them.
// Everything is worked out in the frame of the skull (hair/net.js): x to their left, y up from the middle of the skull, z to the front. The same seed gives the same hair on every computer.
import { clamp, LOW, mix, NU, NV, read, smooth, TOP } from './net.js';

const { sin, cos, PI, hypot, floor, sqrt, min, max, abs, sign, atan2 } = Math, TAU = 2 * PI;
export const EYES = .022;      // so far below the middle of the skull are the eyes
export function dice(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const unit = (a) => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** a line through [x, y] points, for tables such as the hairline */
export const along = (l, x) => { if (x <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (x <= l[i][0]) return mix(l[i - 1][1], l[i][1], smooth((x - l[i - 1][0]) / (l[i][0] - l[i - 1][0]))); return l.at(-1)[1]; };
// where hair grows: degrees from the middle of the face -> height above the eyes, for a head that is .108 high above them
const LINE = [[0, .069], [24, .071], [40, .062], [50, .047], [58, .030], [66, -.006], [75, -.014], [81, .010], [92, .017], [102, .012], [110, -.026], [124, -.056], [150, -.074], [180, -.078]];

/** A head to grow hair on. H: where its joint is; clothes: { map, dim, from, step, far } round the shoulders, or nothing */
export class Scalp {
  constructor(h, H, clothes = null) { this.h = h; this.net = h.net; this.H = [H.x, H.y, H.z]; this.clothes = clothes; this.high = h.r[0] + EYES; this.k = this.high / .108; this.ear = h.id === 'jade' || h.id === 'robin' ? .9 : 1; }
  r(u, v) { return read(this.h.r, ((u % NU) + NU) % NU, clamp(v, 0, NV - 1)); }
  /** [degrees from the face, height above the eyes] */
  place(p) { const w = this.net.of(p), u = w[0]; return [min(u, NU - u) / NU * 360, p[1] + EYES]; }
  at(u, v, off = 0) { return this.net.point(u, v, this.r(u, v) + off); }
  /** a point by degrees (+ = their left) and height above the eyes */
  spot(deg, e, off = 0) { const u = ((deg / 360 * NU) + NU) % NU, y = e - EYES; if (y <= 0) return this.at(u, TOP - y / this.net.deep * LOW, off); let v = TOP / 2; for (let i = 0; i < 7; i++) { const s = clamp(y / this.r(u, v), 0, .9999); v = mix(v, TOP * Math.acos(s) / (PI / 2), .8); } return this.at(u, v, off); }
  out(p) { const w = this.net.of(p), u = w[0], v = clamp(w[1], 0, NV - 1), a = this.at(u + 1.5, v), b = this.at(u - 1.5, v), c = v > 1.5 ? this.at(u, v - 1.5) : this.at(u + NU / 2, 1.5 - v), d = this.at(u, min(NV - 1, v + 1.5)); if (v < 1) return unit([p[0], p[1], p[2]]); return unit(cross([a[0] - b[0], a[1] - b[1], a[2] - b[2]], [c[0] - d[0], c[1] - d[1], c[2] - d[2]])); }
  /** how thick hair grows at a root, 0..1 */
  grows(a, e, raise = 0, noise = 0) { return smooth((e / this.k - along(LINE, a) - raise + .004 + noise) / .009); }
  /** room that an ear takes up under hair which lies over it */
  bump(a, e) { return .021 * this.ear * Math.exp(-(((a - 99) / 17) ** 2) - ((e + .012) / .030) ** 2); }
  /** moves a point out of the head, the face and the clothes */
  push(p, off, { over = false, guard = 0, cloth = .004 } = {}) {
    let w = this.net.of(p); const y = p[1], e = y + EYES;
    if (w[1] < NV - 1) { let u = w[0], a = min(u, NU - u) / NU * 360; if (guard && e < .052 && e > -.14) { const g = guard * smooth((.052 - e) / .03) * smooth((e + .095) / .035); if (a < g) { a = g; u = w[0] < NU / 2 ? g / 360 * NU : NU - g / 360 * NU; } } const need = this.r(u, w[1]) + off + (over ? this.bump(a, e) : 0); if (w[2] < need || u !== w[0]) { p = this.net.point(u, w[1], max(need, w[2])); if (y >= 0 && w[1] <= TOP) { /* above the middle a point moves along its own ray */ } } }
    const c = this.clothes; if (!c || y > -.075) return p;
    const q = this.net.out(p).map((v, i) => v + this.H[i]);
    for (let n = 0; n < 2; n++) { const g = q.map((v, i) => clamp((v - c.from[i]) / c.step - .5, 0, c.dim[i] - 1.001)), [x, yy, z] = g.map(floor), f = [g[0] - x, g[1] - yy, g[2] - z], s = [0, 0, 0, 0]; if (q.some((v, i) => v < c.from[i] || v > c.from[i] + c.dim[i] * c.step)) break;
      for (let k = 0; k < 8; k++) { const i = 4 * (x + (k & 1) + c.dim[0] * (yy + (k >> 1 & 1) + c.dim[1] * (z + (k >> 2)))), t = (k & 1 ? f[0] : 1 - f[0]) * (k >> 1 & 1 ? f[1] : 1 - f[1]) * (k >> 2 ? f[2] : 1 - f[2]); for (let j = 0; j < 4; j++) s[j] += c.map[i + j] / 255 * t; }
      const d = (s[3] * 2 - 1) * c.far; if (d >= cloth + off * .6) break; const m = unit([s[0] * 2 - 1, s[1] * 2 - 1, s[2] * 2 - 1]); for (let i = 0; i < 3; i++) q[i] += m[i] * (cloth + off * .6 - d); }
    return this.net.into(q.map((v, i) => v - this.H[i]));
  }
  /** Combs one lock. way(p, t, a, e, out) -> where it wants to go. Stops after len metres, or where stop(p, a, e) says so. */
  comb(root, len, way, { ds = .008, bend = .45, off = () => .002, stop = null, first = null, ...how } = {}) {
    const P = [root.slice()], n0 = this.out(root); let d = first ?? n0, p = root; const N = max(2, Math.ceil(len / ds)), s = len / N;
    for (let i = 1; i <= N; i++) { const t = i / N, [a, e] = this.place(p), n = e > -.10 ? this.out(p) : unit([p[0], 0, p[2] - this.net.axis(p[1])]), w = unit(way(p, t, a, e, n)); d = unit([mix(d[0], w[0], bend), mix(d[1], w[1], bend), mix(d[2], w[2], bend)]);
      let q = this.push([p[0] + d[0] * s, p[1] + d[1] * s, p[2] + d[2] * s], off(t, a, e), how); const g = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = hypot(...g) || 1; d = [g[0] / l, g[1] / l, g[2] / l]; q = l > s * 1.6 ? [p[0] + d[0] * s * 1.6, p[1] + d[1] * s * 1.6, p[2] + d[2] * s * 1.6] : q; P.push(q); p = q; if (stop?.(q, a, e, t)) break; }
    return P;
  }
}
/** the part of a direction that runs along the head */
export const flat = (w, n) => { const k = dot(w, n); return [w[0] - n[0] * k, w[1] - n[1] * k, w[2] - n[2] * k]; };
export { cross, dot, unit };

/** the same line with K points at equal distances */
function even(P, K, marks = null) {
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])); const all = L.at(-1) || 1e-6, Q = []; let j = 1;
  for (let k = 0; k < K; k++) { const s = all * k / (K - 1); while (j < P.length - 1 && L[j] < s) j++; const f = clamp((s - L[j - 1]) / ((L[j] - L[j - 1]) || 1e-9)); Q.push([0, 1, 2].map((i) => mix(P[j - 1][i], P[j][i], f))); } return { Q, len: all, mark: marks === null ? null : L[marks] / all };
}

/**
 * style: see hair/styles.js. Yields now and then; returns what the graphics card needs.
 * position, normal, tangent, color (rgb = shade, a = how far this point can sway), strand (own number, place along the strand), joints and weights (0 = head, 1.. = the joints of the style's chains)
 */
export function* grow(S, style, seed = 7) {
  const rnd = dice(seed), ctx = { S, rnd, k: S.k, ...style }, K = style.points, net = S.net, h = S.h, chains = style.chains?.(ctx) ?? []; ctx.chains = chains;
  // where roots can be: every cell of the net by its area and how thick the hair grows there
  const cells = [], sum = [], root = new Uint8Array(NU * NV); let area = 0, live = 0;
  for (let v = 0; v < NV - 1; v++) for (let u = 0; u < NU; u++) { const c = S.at(u + .5, v + .5), [a, e] = S.place(c), g = S.grows(a, e, style.raise ?? 0) * (style.where?.(a, e, c, ctx) ?? 1); root[v * NU + u] = Math.round(255 * g); if (g < .02) continue; const r = h.r[v * NU + u], w = v <= TOP ? r * sin((v + .5) / TOP * PI / 2) * TAU / NU * r * PI / 2 / TOP : r * TAU / NU * net.deep / LOW; area += w * g; live += w; cells.push(u, v); sum.push(area); }
  const pick = () => { const x = rnd() * area; let lo = 0, hi = sum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; sum[m] < x ? lo = m + 1 : hi = m; } return [cells[2 * lo] + rnd(), cells[2 * lo + 1] + rnd()]; };
  yield;
  // the locks, evenly spread: of several places the one farthest from its neighbours is taken
  const locks = [], G = style.locks; for (let i = 0; i < G; i++) { let best = null, far = -1; for (let t = 0; t < 6; t++) { const [u, v] = pick(), p = S.at(u, v); let d = 9; for (const l of locks) { const q = l.root, e = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2; if (e < d) d = e; } if (d > far) { far = d; best = { u, v, root: p }; } } locks.push(best); }
  yield;
  for (const [i, l] of locks.entries()) {
    const [a, e] = S.place(l.root), side = sign(l.root[0] - (style.part ?? 0)) || 1; Object.assign(l, { a, e, side, group: style.group?.(l.root, a, e, ctx) ?? 0, number: i }); const got = style.lock(l, ctx), path = got.path ?? got, { Q, len, mark } = even(path, K, got.tie ?? null); Object.assign(l, { Q, len, mark, chain: got.chain ?? -1, phase: got.phase ?? rnd() * TAU, still: !!got.still, curl: got.curl ?? style.curl ?? null, twist: got.twist ?? null });
    // a frame that goes along with the lock: T along it, N away from the head, B across
    l.T = Q.map((_, j) => unit([0, 1, 2].map((c) => Q[min(K - 1, j + 1)][c] - Q[max(0, j - 1)][c]))); let n = S.out(Q[0]); l.N = l.T.map((t, j) => { const o = Q[j][1] > -.09 ? S.out(Q[j]) : unit([Q[j][0], 0, Q[j][2] - net.axis(max(-.19, Q[j][1]))]), w = flat([n[0] * .6 + o[0] * .4, n[1] * .6 + o[1] * .4, n[2] * .6 + o[2] * .4], t); return n = unit(w); }); l.B = l.T.map((t, j) => cross(t, l.N[j]));
    if (i % 12 === 11) yield;
  }
  // the strands
  const M = style.strands, V = M * K * 2, pos = new Float32Array(3 * V), nor = new Int8Array(4 * V), tan = new Int8Array(4 * V), col = new Uint8Array(4 * V), own = new Uint8Array(4 * V), ji = new Uint8Array(4 * V), jw = new Uint8Array(4 * V), index = new Uint32Array(M * (K - 1) * 6); let at = 0, vi = 0;
  const lerp = (A, x) => { const j = min(K - 2, floor(x)), f = x - j, a = A[j], b = A[j + 1]; return [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)]; }, line = Array.from({ length: K }, () => [0, 0, 0]), i8 = (v) => clamp(Math.round(v * 127), -127, 127), { width = .0011, thick = 0, frizz = .0015, clump = .6, spread = 1, safe = .0012 } = style;
  for (let m = 0; m < M; m++) {
    const [u, v] = pick(), p0 = S.at(u, v, -.0008), [a0, e0] = S.place(p0), sd = sign(p0[0] - (style.part ?? 0)) || 1, group = style.group?.(p0, a0, e0, ctx) ?? 0; let l = null, d1 = 9, l2 = null, d2 = 9;
    for (const q of locks) { if (q.group !== group || style.split !== undefined && q.side !== sd && p0[2] > style.split) continue; const r = q.root, d = (r[0] - p0[0]) ** 2 + (r[1] - p0[1]) ** 2 + (r[2] - p0[2]) ** 2; if (d < d1) { l2 = l; d2 = d1; l = q; d1 = d; } else if (d < d2) { l2 = q; d2 = d; } }
    l ??= locks[0]; if (l2 && rnd() < .5 * d1 / (d1 + d2) + (style.stray ?? .04)) l = l2;
    const o = [p0[0] - l.root[0], p0[1] - l.root[1], p0[2] - l.root[2]], ob = dot(o, l.B[0]) * spread, ot = dot(o, l.T[0]), lay = rnd() ** (style.pile ?? 1), cut = 1 - (style.uneven ?? .15) * rnd() ** 1.5, f1 = rnd() * TAU, f2 = rnd() * TAU, f3 = 2 + 5 * rnd(), n1 = rnd(), tone = 1 + (style.tone ?? .22) * (rnd() - .5) + (rnd() < .06 ? .22 : 0), r2 = sqrt(rnd()), f4 = rnd() * TAU, th = typeof thick === 'function' ? thick(a0, e0, ctx) : thick;
    const Tw = l.twist, stub = l.len < .03, Q0 = l.Q[0];   // stubble stands on its own root, not beside a lock
    for (let j = 0; j < K; j++) {
      const t = j / (K - 1) * cut, x = t * (K - 1), g = lerp(l.Q, x), N = lerp(l.N, x), B = lerp(l.B, x), T = lerp(l.T, x), c = style.close ? style.close(t, l, ctx) : 1 - clump * smooth(t / .55), body = th * lay * (style.body?.(t, l, ctx) ?? smooth(t / .25)); let b = stub ? 0 : ob * c, n = body, s = stub ? 0 : ot * mix(1 - .5 * (1 - c), max(0, 1 - 2.2 * t), smooth((l.len - .06) / .06));   // short hair stays where it grows
      if (Tw) { const [bb, nn] = Tw(t, m, r2, f4, l, ctx); b += bb; n += nn; }
      if (l.curl) { const { r, wave, open = 0, rise = .15 } = l.curl, ph = l.phase + (n1 - .5) * open + TAU * t * l.len / wave, k = r * smooth(t / rise) * (.8 + .4 * r2); b += k * sin(ph); n += k * (1 + cos(ph)) * (l.curl.flat ?? 1); }
      const z = frizz * t; b += z * (sin(f1 + t * f3 * 2) + .6 * sin(f2 + t * f3 * 5)); n += z * .7 * sin(f2 + t * f3 * 3);
      let q = [g[0] + B[0] * b + N[0] * n + T[0] * s, g[1] + B[1] * b + N[1] * n + T[1] * s, g[2] + B[2] * b + N[2] * n + T[2] * s]; if (stub) q = [q[0] - Q0[0] + p0[0], q[1] - Q0[1] + p0[1], q[2] - Q0[2] + p0[2]]; const k = smooth(t / .10); q = [mix(p0[0], q[0], k), mix(p0[1], q[1], k), mix(p0[2], q[2], k)];
      if (j && safe !== null) q = S.push(q, .0008 + min(safe + .4 * body, .02) * k, { over: style.over, guard: group === (style.fringe ?? -1) ? 0 : style.guard ?? 0, cloth: .0035 }); line[j] = q;
    }
    for (let j = 0; j < K; j++) {
      const q = line[j], a = line[max(0, j - 1)], b = line[min(K - 1, j + 1)], t = j / (K - 1), T = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), N0 = lerp(l.N, t * cut * (K - 1)), lean = (n1 - .5) * .9, B0 = lerp(l.B, t * cut * (K - 1)), N = unit(flat([N0[0] + B0[0] * lean, N0[1] + B0[1] * lean, N0[2] + B0[2] * lean], T)), W = cross(T, N), w = width * .5 * (.55 + .45 * smooth(t / .15)) * (1 - .8 * smooth((t - .62) / .38)) * (.8 + .4 * n1);
      const light = (style.root ?? .62) + (1 - (style.root ?? .62)) * smooth(t / .4), shade = clamp(tone * light * (.62 + .38 * lay) * (1 + (style.tips ?? .06) * t) * .78), out = net.out(q), No = turn(net, N), To = turn(net, T), Wo = turn(net, W), long = t * cut * l.len, flex = clamp((long / .30) ** 1.25 * (style.sway ?? 1));
      const [i4, w4] = hold(l, t * cut, q, chains, S);
      for (let s = -1; s < 2; s += 2) { for (let c = 0; c < 3; c++) { pos[3 * vi + c] = out[c] + S.H[c] + Wo[c] * w * s; nor[4 * vi + c] = i8(No[c] + Wo[c] * s * .28); tan[4 * vi + c] = i8(To[c]); col[4 * vi + c] = Math.round(255 * shade); } tan[4 * vi + 3] = 127; col[4 * vi + 3] = Math.round(255 * flex); own[4 * vi] = floor(n1 * 256); own[4 * vi + 1] = Math.round(255 * t); own[4 * vi + 2] = Math.round(255 * lay); for (let c = 0; c < 4; c++) { ji[4 * vi + c] = i4[c]; jw[4 * vi + c] = w4[c]; } vi++; }
      if (j) { const e = vi - 1, d = e - 1, c = e - 2, b2 = e - 3; index.set([b2, c, d, c, e, d], at); at += 6; }
    }
    if (m % 60 === 59) yield;
  }
  return { position: pos, normal: nor, tangent: tan, color: col, strand: own, skinIndex: ji, skinWeight: jw, index, root, chains: chains.map((c) => c.at.map((p) => net.out(p).map((v, i) => v + S.H[i]))), locks: locks.length };
}
const turn = (n, [x, y, z]) => [x * n.c - y * n.s, x * n.s + y * n.c, z];

/** Which joints move a point: [four joints, four weights of 255]. Joint 0 is the head; chain c has its first joint at 1 + the joints before it. */
function hold(l, t, q, chains, S) {
  if (!chains.length || l.still) return [[0, 0, 0, 0], [255, 0, 0, 0]]; const first = (c) => { let n = 1; for (let i = 0; i < c; i++) n += chains[i].at.length - 1; return n; }, on = [];
  const add = (c, s, w) => { const n = chains[c].at.length - 1, x = min(n - .001, max(0, s)) - .5, lo = floor(x), f = x - lo, j = (k) => k < 0 ? 0 : first(c) + min(n - 1, k); on.push([j(lo), (1 - f) * w], [j(lo + 1), f * w]); };
  if (l.chain >= 0) { if (l.mark === null || t <= l.mark) return [[0, 0, 0, 0], [255, 0, 0, 0]]; const c = l.chain; add(c, (t - l.mark) / (1 - l.mark) * (chains[c].at.length - 1), 1); }
  else { // loose hair hangs on the two chains beside it, by its height
    const a = atan2(q[0], q[2] - S.net.axis(max(-.19, q[1]))); let b = [], n = 0; for (const c of chains) { let d = abs(a - c.turn); if (d > PI) d = TAU - d; b.push([d, n++]); } b.sort((x, y) => x[0] - y[0]); const [A, C] = b, k = A[0] / (A[0] + C[0] + 1e-6);
    for (const [c, w] of [[A[1], 1 - k], [C[1], k]]) { const P = chains[c].at, y = q[1]; let s = 0; if (y < P[0][1]) { s = P.length - 1; for (let i = 1; i < P.length; i++) if (y >= P[i][1]) { s = i - 1 + (P[i - 1][1] - y) / (P[i - 1][1] - P[i][1]); break; } } if (y >= P[0][1]) on.push([0, w]); else add(c, s, w); } }
  const m = new Map(); for (const [j, w] of on) if (w > 0) m.set(j, (m.get(j) ?? 0) + w); const l4 = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), all = l4.reduce((s, x) => s + x[1], 0) || 1, w = l4.map((x) => Math.round(255 * x[1] / all)); w[0] += 255 - w.reduce((x, y) => x + y, 0); while (l4.length < 4) { l4.push([0, 0]); w.push(0); } return [l4.map((x) => x[0]), w];
}
