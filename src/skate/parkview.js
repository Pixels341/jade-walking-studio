// What you see of the skate park. park.js says how it is shaped; every slope is built from the same numbers the board rolls on.
import * as THREE from 'three';
import { canvas } from '../drive/canvas.js';
import { ONE, grain, surface, together } from '../drive/land.js';
import { Mason } from '../drive/riviera.js';
import { BANK, BEND, BOX, DECK, END, LEDGE, RAILS, RISE, SIDE, STAIRS, reach, rim, shape } from './park.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { abs, acos, ceil, cos, hypot, max, min, round, sin, PI } = Math;
const FLOOR = '#b7b3a9', WALL = '#a19d93', TOP = '#aba79d', CORAL = '#d8664c', TEAL = '#4a9a95', SUN = '#e2ad45', INK = '#2a2d3a', STEEL = '#c2c7cd', FENCE = '#33505a', PICTURE = new Set(['bands', 'words', 'board']);
let poured = null;
/** Smooth concrete, coloured at its corners. */
const concrete = () => (poured ??= Object.assign(grain(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .80, envMapIntensity: .55 }), 'concrete', 2.6, .26, .22), { name: 'Poured concrete' }));
const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), EPS = 1e-4;
/** Where the lines over a curve lie: evenly along its arc. from: its foot, way: 1 or -1, towards its edge. */
const arc = (from, way, H, R, n = 14) => { const all = acos((R - H) / R); return Array.from({ length: n + 1 }, (_, i) => from + way * R * sin(all * i / n)); };

export class ParkView {
  constructor(country) { this.country = country; this.map = country.map; this.park = country.map.ramps; this.root = new THREE.Group(); this.root.name = 'Skate park'; country.root.add(this.root); }
  *steps() {
    const P = this.park, k = this.k = new Mason(); k.at(P.x, P.top, P.z); this.floor(); yield; this.bowl(); yield; this.ramps(); yield; this.sides(); this.stairs(); yield; this.rails(); this.fence(); yield; this.things(); this.finish(); this.path(); this.k = null;
  }
  // ---------------------------------------------------------------- pieces
  /** A net of points { p, n }, rows by columns, seen from where the normals point. ink(i, j): the colour of a field. */
  net(mat, rows, ink, { ao = 1, uv = null } = {}) {
    const { k } = this, L = k.list(mat), M = k.m, U = [0], W = [0]; for (let j = 1; j < rows[0].length; j++) U.push(U[j - 1] + rows[0][j].p.distanceTo(rows[0][j - 1].p) / 2.4); for (let i = 1; i < rows.length; i++) W.push(W[i - 1] + rows[i][0].p.distanceTo(rows[i - 1][0].p) / 2.4);
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < rows[0].length - 1; j++) {
      const at = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]], q = at.map(([a, b]) => rows[a][b]), out = q[1].p.clone().sub(q[0].p).cross(q[2].p.clone().sub(q[0].p)).add(q[2].p.clone().sub(q[0].p).cross(q[3].p.clone().sub(q[0].p))).dot(q[0].n.clone().add(q[2].n)) > 0, c = this.tint(typeof ink === 'function' ? ink(i, j) : ink, mat, ao);
      for (const e of out ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { const w = q[e].p.clone().applyMatrix4(M), n = q[e].n, [a, b] = at[e]; L.p.push(w.x, w.y, w.z); L.n.push(n.x, n.y, n.z); L.u.push(...(uv ? uv(q[e].p, a / (rows.length - 1), b / (rows[0].length - 1)) : [U[b], W[a]])); L.c.push(...c); }
    }
  }
  tint(ink, mat, ao) { if (mat !== 'concrete') return this.k.ink(ink, mat, ao); const c = new THREE.Color(ink); return [c.r * ao, c.g * ao, c.b * ao, 1]; }
  /** Part of the park as it is shaped, a little above the slabs so that the two never fight. */
  area(As, Bs, ink, mat = 'concrete', o) {
    const a0 = min(As[0], As.at(-1)) + EPS, a1 = max(As[0], As.at(-1)) - EPS, b0 = min(Bs[0], Bs.at(-1)) + EPS, b1 = max(Bs[0], Bs.at(-1)) - EPS; this.net(mat, As.map((a) => Bs.map((b) => { const [h, sa, sb] = shape(min(a1, max(a0, a)), min(b1, max(b0, b))), l = 1 / hypot(sa, sb, 1); return { p: V(b, h + .006, a), n: V(-sb * l, l, -sa * l) }; })), ink, o);
  }
  /** The upright faces along a line: wherever one side is higher than the other. outside: how low it goes there, for the edge of the park. */
  cliff(line, at, from, to, { outside = null, mat = 'concrete', ink = WALL, uv = null } = {}) {
    const n = ceil(abs(to - from) / .16), both = (s) => { const f = (e) => (line === 'b' ? shape(s, at + e) : shape(at + e, s))[0]; let l = f(-EPS), r = f(EPS); if (outside) (outside > 0 ? (r = -.34) : (l = -.34)); return [l, r]; }, pt = (s, h) => (line === 'b' ? V(at, h, s) : V(s, h, at)), lo = min(from, to) + EPS, hi = max(from, to) - EPS;
    for (let i = 0; i < n; i++) { const s = [from + (to - from) * i / n, from + (to - from) * (i + 1) / n], q = s.map((x) => both(min(hi, max(lo, x)))), left = q[0][0] + q[1][0] > q[0][1] + q[1][1]; if (max(abs(q[0][0] - q[0][1]), abs(q[1][0] - q[1][1])) < .008) continue; const w = left ? 1 : -1, N = line === 'b' ? V(w, 0, 0) : V(0, 0, w), row = (e) => s.map((x, j) => ({ p: pt(x, (e ? max : min)(...q[j]) + (e ? .006 : 0)), n: N })); this.net(mat, [row(0), row(1)], ink, { ao: .9, uv: uv ?? ((p) => [(line === 'b' ? p.z : p.x) / 2.4, p.y / 2.4]) }); }
  }
  /** A block of concrete. x, z: middle, y: underside. */
  block(w, h, d, x, y, z, ink) { const { k } = this, L = k.list('concrete'), n = L.c.length; k.box(w, h, d, x, y, z, ink, 'concrete'); const c = this.tint(ink, 'concrete', 1); for (let i = n; i < L.c.length; i += 4) for (let j = 0; j < 4; j++) L.c[i + j] = c[j]; }
  bar(p, q, r, colour, mat = 'metal', n = 10) { const d = q.clone().sub(p), l = d.length(), g = new THREE.CylinderGeometry(r, r, l, n, 1, false); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.divideScalar(l))); g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2); g.userData.size = [6.28 * r, l]; this.k.put(g, colour, mat); }
  // ---------------------------------------------------------------- the parts of the park
  /** Slabs of concrete with joints between them. */
  floor() {
    const { k } = this, A = 10, B = 8, a0 = -5.5, a1 = 22, da = (a1 - a0) / A, db = 25 / B, up = V(0, 1, 0), flat = (a, b, c, d, h) => [[{ p: V(b, h, a), n: up }, { p: V(d, h, a), n: up }], [{ p: V(b, h, c), n: up }, { p: V(d, h, c), n: up }]], c = new THREE.Color();
    this.net('concrete', flat(a0, -12.5, a1, 12.5, -.012), '#4b4842', { ao: .7 }); const uv = (p) => [p.x / 2.4, p.z / 2.4]; for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const t = .965 + .07 * abs(sin(i * 12.9898 + j * 78.233) * 43758.5453 % 1); c.set(FLOOR).multiplyScalar(t); const s = '#' + c.getHexString(); this.net('concrete', flat(a0 + i * da + .007, -12.5 + j * db + .007, a0 + (i + 1) * da - .007, -12.5 + (j + 1) * db - .007, 0), s, { uv }); }
    // the plate stands a little out of the ground all round
    for (const [w, d, x, z] of [[.02, 44, -12.51, 0], [.02, 44, 12.51, 0], [25, .02, 0, 22.01], [25, .02, 0, -22.01]]) this.block(w, .36, d, x, -.365, z, WALL);
  }
  /** The way out from the middle of the bowl in a direction until it is t metres to the edge. */
  edge(turn, t) { let lo = 0, hi = 12; const c = [-13.85, .6], at = (r) => [c[0] + cos(turn) * r, c[1] + sin(turn) * r]; for (let i = 0; i < 34; i++) { const r = (lo + hi) / 2; if (rim(...at(r))[0] < -t) lo = r; else hi = r; } return at((lo + hi) / 2); }
  bowl() {
    const N = 84, w = reach(DECK, BEND), all = acos((BEND - DECK) / BEND), turns = steps(0, 2 * PI, N), depth = [0, .035, .075, ...Array.from({ length: 13 }, (_, i) => (i + 1) / 13)].map((q) => w - BEND * sin(all * (1 - q))), ring = depth.map((t) => turns.map((a) => this.edge(a, max(t, EPS)))), up = V(0, 1, 0);
    const spot = ([a, b]) => { const [h, sa, sb] = shape(a, b), l = 1 / hypot(sa, sb, 1); return { p: V(b, h, a), n: V(-sb * l, l, -sa * l) }; }, rows = ring.map((r) => r.map(spot)); this.net('concrete', rows, (i, j) => (i < 2 ? (j % 2 ? '#2f7f9c' : '#3b93ad') : i % 5 === 4 ? '#c6d0cd' : '#cdd6d2')); const last = rows.at(-1), foot = { p: V(.6, 0, -13.85), n: up }; this.net('concrete', [last, last.map(() => foot)], '#c0c9c5', { uv: (p) => [p.x / 2.4, p.z / 2.4] });
    // the deck around it
    const hole = ring[0].slice(0, N).map(([a, b]) => new THREE.Vector2(b, a)), box = [[-12.5, -22], [12.5, -22], [12.5, -5.5], [-12.5, -5.5]].map(([x, y]) => new THREE.Vector2(x, y)), all2 = [...box, ...hole], tri = THREE.ShapeUtils.triangulateShape(box, [hole]), L = this.k.list('concrete'), c = this.tint(TOP, 'concrete', 1); for (const t of tri) { const [p, q, r] = t.map((i) => all2[i]), turn = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) > 0; for (const s of turn ? [p, r, q] : [p, q, r]) { const v = V(s.x, DECK, s.y).applyMatrix4(this.k.m); L.p.push(v.x, v.y, v.z); L.n.push(0, 1, 0); L.u.push(s.x / 2.4, s.y / 2.4); L.c.push(...c); } }
    // a pale kerb round the edge, and the steel pipe on it
    const outer = turns.map((a) => this.edge(a, -.30)), lift = (r, y) => r.map(([a, b]) => ({ p: V(b, y, a), n: up })); this.net('concrete', [lift(ring[0], DECK + .010), lift(outer, DECK + .010)], (i, j) => (j % 3 ? '#e2ddcf' : '#d6d0c0')); const pipe = new THREE.CatmullRomCurve3(ring[0].slice(0, N).map(([a, b]) => V(b, DECK + .004, a)), true); this.k.put(new THREE.TubeGeometry(pipe, 168, .028, 8, true), STEEL, 'metal');
  }
  ramps() {
    const w = reach(DECK, BEND), s = reach(SIDE.high, SIDE.bend), up = V(0, 1, 0), top = (a0, a1, b0, b1, h, ink = TOP) => this.net('concrete', [a0, a1].map((a) => [b0, b1].map((b) => ({ p: V(b, h + .004, a), n: up }))), ink, { uv: (p) => [p.x / 2.4, p.z / 2.4] });
    this.area(arc(-5.5 + w, -1, DECK, BEND), steps(STAIRS.b1, 12.5, 7), (i, j) => (i > 11 ? CORAL : j % 2 ? '#c4c0b5' : '#cbc7bc'));
    // the big one at the end: a painting from one side to the other
    this.area(arc(END.a - w, 1, DECK, BEND), steps(-12.5, END.b1, 9), '#ffffff', 'bands', { uv: (p, i, j) => [1 - j, i] }); top(END.a, 22, -12.5, 12.5, DECK);
    this.area([RISE.a0, RISE.a1], [RISE.b0, RISE.b1], TEAL); this.area([BANK.a0, -3.35, BANK.a1], [-12.5, -9.25, BANK.b1], (i, j) => ((i + j) % 2 ? SUN : '#d9d2c0'));
    this.area(steps(SIDE.a0, SIDE.a1, 6), arc(SIDE.b - s, 1, SIDE.high, SIDE.bend, 10), (i) => (i % 2 ? TEAL : '#5fa9a4')); top(SIDE.a0, SIDE.a1, SIDE.b, 12.5, SIDE.high);
    this.area([BOX.a0, BOX.a1], [BOX.b0, .4, BOX.b1], (i, j) => (j ? CORAL : '#e07d63')); this.area([BOX.a1, BOX.a2], [BOX.b0, BOX.b1], '#c9c5ba'); this.area([BOX.a2, BOX.a3], [BOX.b0, .4, BOX.b1], (i, j) => (j ? '#e07d63' : CORAL)); this.area([LEDGE.a0, LEDGE.a1], [LEDGE.b0, LEDGE.b1], '#ded9cc');
  }
  sides() {
    const wall = { outside: -1 }; this.cliff('b', -12.5, -22, -5.5, { ...wall, mat: 'words', ink: '#ffffff', uv: (p) => [(p.z + 22) / 16.5, (p.y + .34) / (DECK + .34)] }); this.cliff('b', -12.5, -5.5, 22, wall); this.cliff('b', 12.5, -22, 22, { outside: 1 }); this.cliff('a', -22, -12.5, 12.5, { outside: -1 }); this.cliff('a', 22, -12.5, 12.5, { outside: 1 });
    this.cliff('b', BANK.b1, -5.5, BANK.a1); this.cliff('b', STAIRS.b1, -5.5, -5.5 + reach(DECK, BEND) + .6); this.cliff('b', END.b1, RISE.a0, END.a); for (const a of [SIDE.a0, SIDE.a1]) this.cliff('a', a, SIDE.b - 1.6, 12.5); for (const b of [BOX.b0, BOX.b1]) this.cliff('b', b, BOX.a0, BOX.a3, { ink: '#8f8b82' }); for (const b of [LEDGE.b0, LEDGE.b1]) this.cliff('b', b, LEDGE.a0, LEDGE.a1, { ink: '#c4bfb2' }); for (const a of [LEDGE.a0, LEDGE.a1]) this.cliff('a', a, LEDGE.b0, LEDGE.b1, { ink: '#c4bfb2' });
  }
  stairs() { const { k } = this, { a0, step, n, b0, b1 } = STAIRS, h = DECK / n, w = b1 - b0, x = (b0 + b1) / 2; this.block(w, DECK, .02, x, 0, a0 - .012, '#b3afa5'); for (let i = 0; i < n - 1; i++) { const y = DECK - (i + 1) * h, z = a0 + (i + .5) * step; this.block(w, y, step, x, 0, z, i % 2 ? '#b3afa5' : '#bab6ac'); this.block(w - .02, .004, .035, x, y, z + step / 2 - .022, SUN); } }
  rails() {
    const { k } = this, at = ([a, b, h], y = 0) => V(b, h + y, a), post = (p, colour) => { const [h] = shape(p.z, p.x); this.bar(V(p.x, h, p.z), p, .024, colour, 'gloss'); k.box(.13, .012, .13, p.x, h + .002, p.z, '#6a6d72', 'metal'); }; for (const r of RAILS) {
      const [p, q] = [at(r.p[0], -.026), at(r.p[1], -.026)]; if (r.kind === 'coping') { this.bar(p.setY(p.y + .030), q.setY(q.y + .030), .028, STEEL); continue; } if (r.kind === 'edge') { const l = p.distanceTo(q); k.box(.045, .045, l, p.x + (r.p[0][1] === BOX.b1 || r.p[0][1] === LEDGE.b1 ? -.020 : .020), r.p[0][2] - .036, (p.z + q.z) / 2, STEEL, 'metal'); continue; }
      const colour = { 'flat rail': CORAL, handrail: SUN, 'box rail': TEAL }[r.name]; this.bar(p, q, .028, colour, 'gloss', 12); const n = r.name === 'handrail' ? 2 : 3; for (let i = 0; i < n; i++) post(p.clone().lerp(q, .06 + .88 * i / (n - 1)), colour);
    }
  }
  /** A low fence all round with one gap and a post in the middle of it, which keeps cars out. */
  fence() {
    const { park: P, country } = this, H = 1.08, lines = [[[-22, -12.4], [P.gate.a0, -12.4]], [[P.gate.a1, -12.4], [21.9, -12.4]], [[21.9, -12.4], [21.9, 12.4]], [[21.9, 12.4], [-21.9, 12.4]], [[-21.9, 12.4], [-21.9, -12.4]]], floor = (a, b) => shape(min(21.89, max(-21.89, a)), min(12.39, max(-12.39, b)))[0];
    for (const [p, q] of lines) { const l = hypot(q[0] - p[0], q[1] - p[1]), n = round(l / 1.95), at = (t) => { const a = p[0] + (q[0] - p[0]) * t, b = p[1] + (q[1] - p[1]) * t; return V(b, floor(a, b), a); }; let last = null; for (let i = 0; i <= n; i++) { const o = at(i / n), t = o.clone().setY(o.y + H); this.bar(o, t, .026, FENCE, 'gloss', 8); if (last) for (const y of [H, H * .72, H * .44, .16]) this.bar(last.clone().setY(last.y + y), o.clone().setY(o.y + y), y === H ? .026 : .013, FENCE, 'gloss', 7); last = o; } const m = ceil(l / .58); for (let i = 0; i <= m; i++) { const o = at(i / m); country.solid(P.x + o.x, P.z + o.z, .10, P.top + o.y + H); } }
    for (const a of [(P.gate.a0 + P.gate.a1) / 2]) { this.k.rod(.075, .075, .86, -12.4, 0, a, INK, 'gloss', 16); this.k.rod(.077, .077, .10, -12.4, .66, a, SUN, 'gloss', 16); this.k.ball(.075, -12.4, .86, a, INK, 'gloss', 14, .5); country.solid(P.x - 12.4, P.z + a, .09, P.top + .9); }
  }
  things() {
    const { k, park: P, country } = this, at = (a, b) => { const s = P.spot(a, b, shape(a, b)[0]); return [s.x, s.y, s.z]; }, benches = [[5.2, -11.7, PI / 2], [8.6, -11.7, PI / 2], [-20.9, 9.5, 0]].map(([a, b, t]) => { const [x, y, z] = at(a, b); for (const e of [-.5, 0, .5]) country.solid(x + (t ? 0 : e), z + (t ? e : 0), .28, y + .5); return { x, y, z, a: t, s: 1 }; }), bin = at(10.6, -11.9);
    country.put('bench', benches); country.put('bin', [{ x: bin[0], y: bin[1], z: bin[2], a: 1.2, s: 1 }]); country.solid(bin[0], bin[2], .28, bin[1] + .9);
    // the board beside the gate
    const z = P.gate.a0 - 1.9, x = -13.3; for (const s of [-1, 1]) this.bar(V(x, -.3, z + s * .86), V(x, 2.25, z + s * .86), .04, INK, 'gloss'); k.box(.05, 1.16, 1.86, x, 1.06, z, INK, 'plain'); const face = (dx, w) => this.net('board', [1.10, 2.18].map((y) => [-.89, .89].map((e) => ({ p: V(x + dx, y, z + e), n: V(w, 0, 0) }))), '#ffffff', { uv: (p, i, j) => [w < 0 ? j : 1 - j, i] }); face(-.028, -1); face(.028, 1); for (const s of [-1, 1]) country.solid(P.x + x, P.z + z + s * .86, .06, P.top + 2.2);
  }
  /** Paved from the road to the gate. */
  path() {
    const { map, park: P } = this, rows = [], up = V(0, 1, 0), z0 = P.z + P.gate.a0 - .15, z1 = P.z + P.gate.a1 + .15; this.k.at(0, 0, 0); for (const x of steps(4.4, P.x - 12.5, 18)) rows.push(steps(z0, z1, 3).map((z) => ({ p: V(x, map.height(x, z) + .012, z), n: up }))); this.net('concrete', rows, (i) => (i % 2 ? '#aaa69c' : '#b2aea4'), { uv: (p) => [p.x / 2.4, p.z / 2.4] }); this.finish();
  }
  // ---------------------------------------------------------------- paintings
  picture(name) {
    this.pictures ??= {}; if (this.pictures[name]) return this.pictures[name]; const paint = {
      bands: [2048, 256, (g, w, h) => { g.fillStyle = '#d6d0c2'; g.fillRect(0, 0, w, h); const list = [CORAL, SUN, TEAL, INK, '#efe8d8', '#e59ab0']; for (let i = 0; i < 26; i++) { g.fillStyle = list[(i * 5 + (i >> 2)) % 6]; const x = -260 + i * 96, b = 40 + (i * 37 % 46); g.beginPath(); g.moveTo(x, h); g.lineTo(x + b, h); g.lineTo(x + b + 210, 0); g.lineTo(x + 210, 0); g.fill(); } for (const [x, y, r, c] of [[300, 128, 86, '#efe8d8'], [300, 128, 58, CORAL], [1060, 150, 104, SUN], [1060, 150, 70, INK], [1060, 150, 34, '#efe8d8'], [1730, 116, 92, TEAL], [1730, 116, 60, '#efe8d8']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = '#c9c5ba'; g.fillRect(0, h - 14, w, 14); }],
      words: [2048, 256, (g, w, h) => { const s = g.createLinearGradient(0, 0, w, 0); s.addColorStop(0, '#2b6f86'); s.addColorStop(.5, '#4a9a95'); s.addColorStop(1, '#e2ad45'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.fillStyle = CORAL; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(i * 250 + 40, h, 120 - (i % 3) * 22, PI, 0); g.fill(); } g.fillStyle = 'rgba(42,45,58,.9)'; for (let i = 0; i < 40; i++) g.fillRect(i * 54, h - 16 - (i * 29 % 23), 36, 60); g.font = 'italic 900 208px Impact, "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 30; g.strokeStyle = INK; g.strokeText('SKATE  PARK', w / 2, h / 2 + 4); g.lineWidth = 12; g.strokeStyle = '#efe8d8'; g.strokeText('SKATE  PARK', w / 2, h / 2 + 4); const f = g.createLinearGradient(0, 40, 0, 220); f.addColorStop(0, '#ffe08a'); f.addColorStop(.55, '#f08a5d'); f.addColorStop(1, '#d8475c'); g.fillStyle = f; g.fillText('SKATE  PARK', w / 2, h / 2 + 4); }],
      board: [896, 544, (g, w, h) => { g.fillStyle = '#f3ede0'; g.fillRect(0, 0, w, h); g.fillStyle = CORAL; g.fillRect(0, 0, w, 126); g.fillStyle = '#fff8ea'; g.font = '800 82px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Skate park', w / 2, 66); g.fillStyle = INK; g.textAlign = 'left'; const key = (k, t, y) => { g.font = '700 42px system-ui, sans-serif'; const l = g.measureText(k).width + 34; g.fillStyle = INK; g.beginPath(); g.roundRect(56, y - 32, l, 64, 12); g.fill(); g.fillStyle = '#fff8ea'; g.fillText(k, 73, y + 3); g.fillStyle = INK; g.font = '600 42px system-ui, sans-serif'; g.fillText(t, 78 + l, y + 3); }; key('J', 'gets on and off your board', 192); key('W', 'push,  A and D turn', 278); key('Space', 'hold, let go: jump', 364); key('Q', 'and E in the air: tricks', 450); g.fillStyle = TEAL; g.fillRect(0, h - 26, w, 26); }],
    }[name], t = canvas(paint[0], paint[1], paint[2], false); t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .80, envMapIntensity: .6 }); m.name = 'Painting'; return (this.pictures[name] = m);
  }
  /** Out of the lists of corners come things in the scene. */
  finish() {
    const { concrete: poured, ...rest } = this.k.far; for (const [mat, L] of Object.entries({ ...(poured ? { concrete: poured } : {}), ...together(rest) })) { if (!L.p.length) continue; const own = PICTURE.has(mat), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(L.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(L.u, 2)); if (mat === 'concrete') g.setAttribute('color', new THREE.Float32BufferAttribute(L.c, 4)); else if (!own) g.setAttribute('tone', new THREE.Float32BufferAttribute(L.c, 4)); if (L.made) g.setAttribute('made', new THREE.BufferAttribute(new Uint8Array(L.made), 1)); g.computeBoundingSphere(); const o = new THREE.Mesh(g, own ? this.picture(mat) : mat === 'concrete' ? concrete() : surface(mat, ONE)); o.name = 'Skate park'; o.receiveShadow = true; o.castShadow = false; this.root.add(o); } this.k.far = {}; this.k.to = this.k.far;
  }
}
