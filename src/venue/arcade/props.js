// What moves in the arcade beside the games: sausages on their rollers, slush, pretzels and popcorn behind the counter, the claw machines, a can that falls,
// the record that turns, the curtain of the photo booth, the doors and the water of the washrooms, the light show. Placed in the frame of the building, like everything in show.js.
import * as THREE from 'three';
import { heap, rest as lying } from './claw.js';
import { AMBER, CYAN, FLOOR, FONT, PINK } from './hall.js';
import { drawn } from '../venueview.js';
import { Things } from './things.js';

const { PI, sin, cos, min, max, abs, random: R } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4(), one = V(1, 1, 1), ease = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
const turned = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), at = (x, y, z, q = null, s = 1) => M4().compose(V(x, y, z), q ?? new THREE.Quaternion(), V(s, s, s)), frame = (x, y, z, ry = 0) => M4().makeRotationY(ry).setPosition(x, y, z);
const IB = -29.8, HOT = -PI / 2; export const CLAWS = [8.05, 9.15, 10.25], VEND = [.35, 1.35];
const COLOURS = ['#ff2f8e', '#1fd0ff', '#ffb340', '#8f5bff', '#7dff4a', '#ff5a3a'];

export class Props {
  constructor(show) {
    this.show = show; this.time = 0; const T = this.T = show.things = new Things(show.live), std = (o) => new THREE.MeshStandardMaterial(o); this.far = 1e9; this.own(std);
    this.F = { roller: frame(11.44, 1.09, -23.72, HOT), slush: frame(11.44, 1.09, -24.52, HOT), pretzels: frame(11.44, 1.09, -25.22, HOT), popcorn: frame(11.44, 1.09, -21.72, HOT), juke: frame(-1.70, FLOOR, IB + .36), booth: frame(6.90, FLOOR, IB + .62), claw: CLAWS.map((x) => frame(x, FLOOR, -.95, PI)), vend: VEND.map((x) => frame(x, FLOOR, IB + .42)) };
    // behind the counter
    this.dogs = T.add('ac_sausage', 12, { far: 4 }); this.paddles = T.add('ac_paddle', 2, { far: 4 }); this.carousel = T.add('ac_carousel', 1, { far: 5 }); this.corn = T.add('af_kernel', 26, { far: 3.4 }); this.hops = Array.from({ length: 26 }, (_, i) => ({ t: i / 26, x: 0, z: 0, v: 1 }));
    // the claw machines
    this.gantry = T.add('ac_gantry', 3); this.trolley = T.add('ac_trolley', 3); this.head = T.add('ac_head', 3); this.prongs = T.add('ac_prong', 9); this.stick = T.add('ac_stick', 3); this.button = T.add('ac_button', 3); this.rope = show.many(new THREE.CylinderGeometry(.0035, .0035, 1, 7).translate(0, .5, 0), std({ color: '#3a3a44', roughness: .4 }), 3); this.toys = Array.from({ length: 8 }, (_, i) => T.add('at_' + i, 3, { far: 3.2 })); this.claws = CLAWS.map((_, n) => ({ n, u: .02, v: -.02, y: 1.58, open: 1, lean: [0, 0], press: 0, toys: heap(n + 3), held: null })); for (const c of this.claws) this.setClaw(c.n);
    this.record = T.add('ac_record', 1, { far: 3 }); this.curtain = T.add('ac_curtain', 1); this.drape(0); this.spin(0);
    // the washrooms: doors, stalls, water
    const P = show.plan.spots; this.doors = P.door.map((q, i) => ({ i, x: q.x, z: q.z, c: T.add('aw_door' + i, 1, { far: 7 }), k: 0, to: 0 })); this.stalls = P.stall.map((q, i) => ({ i, x: q.x, z: q.z, n: q.n, w: .585, k: 0, to: 0 })); this.stallc = T.add('aw_stall', this.stalls.length, { far: 4 }); for (const d of this.doors) this.door(d); for (const d of this.stalls) this.stall(d);
    show.shop.lot.moving = () => [...this.doors.filter((d) => d.k < .5).map((d) => [d.x, d.x + .92, d.z - .03, d.z + .03]), ...this.stalls.filter((d) => d.k < .5).map((d) => [d.x - .03, d.x + .03, d.z - .30, d.z + .30])]; this.wash = T.add('arcwash', 1, { far: 13, hide: 17, plain: true }); this.wash.put(0, M4()); this.wash.at[0].set(4.4, 1.4, -31.2);
    const wet = std({ color: '#dff2ff', roughness: .05, transparent: true, opacity: .42, depthWrite: false }); this.water = show.many(new THREE.CylinderGeometry(.0052, .0040, 1, 9).translate(0, .5, 0), wet, 4); this.water.renderOrder = 2; this.taps = P.wash.map(() => 0); this.pour(); this.puffs = T.add('af_kernel', 1); this.puffs.hide();
    this.balls(); this.disco(); this.board(); this.falls = []; this.served = new Map();
  }
  /** Things that do not come from Blender: a balloon on a string, a bouncy ball, the golden pin. */
  own(std) {
    const T = this.T, S = (L, n = 26) => new THREE.LatheGeometry(L.map(([x, y]) => new THREE.Vector2(x, y)), n), pink = std({ color: '#ff3d8f', roughness: .16, envMapIntensity: 1.5 }), cord = std({ color: '#f4f0ff', roughness: .8 }), gold = std({ color: '#e9b04a', roughness: .20, metalness: 1, envMapIntensity: 1.5 }), dark = std({ color: '#17131f', roughness: .3 });
    const egg = Array.from({ length: 19 }, (_, i) => { const a = i / 18 * PI; return [.138 * sin(a) * (1 - .10 * cos(a) * -1 * .6), .60 - .165 * cos(a) * (cos(a) > 0 ? 1.12 : 1)]; }); T.make('own_balloon', [[pink, S(egg, 30), 'gloss'], [pink, S([[.004, .405], [.016, .398], [.010, .410], [.006, .42]], 12), 'gloss'], [cord, new THREE.CylinderGeometry(.0012, .0012, .44, 5).translate(0, .185, 0), 'cloth']]);
    T.make('own_ball', [[this.show.swirls[2], new THREE.SphereGeometry(.030, 24, 16), 'print']]); const pin = this.show.outline.map(([x, y]) => [x * .62, y * .62 + .075]); T.make('own_trophy', [[gold, S(pin, 30), 'gloss'], [dark, S([[0, 0], [.050, 0], [.052, .004], [.052, .030], [.044, .036], [.044, .066], [.036, .072], [0, .076]], 30), 'gloss'], [gold, S([[.0525, .010], [.0535, .012], [.0535, .022], [.0525, .024]], 30), 'gloss']]);
  }

  // ---------------------------------------------------------------- claw machines
  /** Puts the claw and the animals of a machine where its state says. */
  setClaw(n) {
    const c = this.claws[n], F = this.F.claw[n], put = (C, i, m) => C.put(i, m.premultiply(F)); put(this.gantry, n, at(0, 1.735, c.v)); put(this.trolley, n, at(c.u, 1.735, c.v)); put(this.head, n, at(c.u, c.y, c.v, turned(0, .5, 0)));
    for (let k = 0; k < 3; k++) { const a = .5 + k * 2 * PI / 3; put(this.prongs, n * 3 + k, at(c.u + .032 * sin(a), c.y - .012, c.v + .032 * cos(a), turned(-.72 * c.open - (c.held !== null ? .30 * (1 - c.open) : .02), a, 0))); }
    this.rope.setMatrixAt(n, M4().compose(V(c.u, c.y + .07, c.v), new THREE.Quaternion(), V(1, max(.01, 1.665 - c.y - .07), 1)).premultiply(F)); this.rope.instanceMatrix.needsUpdate = true;
    put(this.stick, n, at(-.17, .7475, .515, turned(.115 + c.lean[1] * .32, 0, -c.lean[0] * .32))); put(this.button, n, at(.08, .7475 - .006 * c.press, .515, turned(.115, 0, 0)));
    for (const t of c.toys) { const C = this.toys[t.k]; if (t.gone) { C.hide(n); continue; } if (t.fly) { put(C, n, at(...t.fly.p, turned(...t.fly.r), .92)); continue; } if (c.held === t.k) { put(C, n, at(c.u, c.y - .275, c.v, turned(.10 * sin(this.time * 3), t.turn, .08 * cos(this.time * 2.6)), .92)); continue; } const q = lying(t); put(C, n, at(...q.p, turned(...q.r), .92)); }
  }

  // ---------------------------------------------------------------- things that fall, slide and stand on the counter
  /** Something comes out of a vending machine: it is pushed forward and falls to the flap. done(). */
  vend(n, id, row, col, done) { const c = this.T.own('af_' + id, null, 'v' + n), F = this.F.vend[n], bar = id.startsWith('bar'); this.falls.push({ t: 0, step: (t) => { const u = -.112 - .31 + .62 * (col + .5) / 6, y0 = .585 + row * .205 + (bar ? .07 : 0), z = .268 + .085 * ease(t / 1.1), f = max(0, t - 1.1), y = max(.262, y0 - 4.9 * f * f), low = y <= .262, r = bar ? PI / 2 : 0; c.put(0, at(low ? -.10 + .3 * (u + .10) * max(0, 1 - f * 2) : u, y, low ? .33 : z, turned(low ? 1.45 : 0, low ? .5 : bar ? PI / 2 : 0, bar && !low ? r : 0)).premultiply(F)); return t > 1.9; }, done, at: [[1.1 + Math.sqrt(max(0, .585 + row * .205 - .262) / 4.9), 'thud', .5, VEND[n], IB + .9]] }); }
  empty(n, id) { this.T.own('af_' + id, null, 'v' + n).hide(); }
  /** A dish is pushed over the counter to whoever ordered it. key: its name. */
  serve(key, id, z) { const f = this.T.own('af_' + id, null, 's' + key), y = FLOOR + 1.0625, up = id === 'cone' ? 1.42 : 0; this.served.set(key, f); this.falls.push({ t: 0, step: (t) => { const k = ease(t / .7); f.put(0, at(8.42 - .30 * k, y + (up ? .034 : 0), z, turned(up, -PI / 2 + (id === 'hotdog' ? PI / 2 : 0), 0))); return t > .7; } }); }
  taken(key) { this.served.get(key)?.hide(); this.served.delete(key); }

  // ---------------------------------------------------------------- music, pictures, doors, water
  spin(a) { this.record.put(0, at(0, .954, .02, turned(0, a, 0)).premultiply(this.F.juke)); }
  /** The curtain of the photo booth: 0 pushed aside, 1 closed. */
  drape(k) { this.shut = k; this.curtain.put(0, M4().compose(V(.695 - .66 * (.22 + .78 * k), 1.842, .47), new THREE.Quaternion(), V(.22 + .78 * k, 1, 1 + 1.3 * (1 - k))).premultiply(this.F.booth)); }
  door(d) { d.c.put(0, at(d.x + .006, FLOOR, d.z, turned(0, 1.48 * ease(d.k), 0))); }
  stall(d) { const g = d.n ? 1 : -1, a = 1.35 * ease(d.k); this.stallc.put(d.i, at(d.x, FLOOR, d.z - g * .292 * -1, turned(0, (d.n ? PI / 2 : -PI / 2) - a, 0))); }
  /** A stream of water from the tap into the basin. */
  pour() { const P = this.show.plan.spots.wash; this.taps.forEach((k, i) => { const q = P[i], g = q.n ? 1 : -1, x = 4.40 + g * (.05 + .27 - .072); this.water.setMatrixAt(i, k > .01 ? M4().compose(V(x, FLOOR + .957 - .215, q.z), new THREE.Quaternion(), V(k * (1 + .08 * sin(this.time * 40)), .215, k)) : at(0, -50, 0, null, 0)); }); this.water.instanceMatrix.needsUpdate = true; }

  // ---------------------------------------------------------------- balls on the rack, the light show, the wall of records
  balls() { const P = this.show.plan.spots.house, L = this.show.looks, n = L.length; this.house = L.map((m) => this.show.many(this.show.ballShape, m, Math.ceil(P.length / n))); P.forEach((q, i) => { const o = this.house[i % n]; o.setMatrixAt(Math.floor(i / n), at(q.x, q.y - FLOOR, q.z, turned(i * 1.7, i * 2.3, i * .9))); o.instanceMatrix.needsUpdate = true; }); }
  /** Dots of light from a mirror ball that wander over floor, walls and ceiling. */
  disco() {
    const map = drawn(64, 64, (g) => { const l = g.createRadialGradient(32, 32, 2, 32, 32, 30); l.addColorStop(0, '#ffffff'); l.addColorStop(.62, 'rgba(255,255,255,.85)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 64, 64); }), mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), n = 210; this.dots = this.show.many(new THREE.PlaneGeometry(1, 1), mat, n); this.dots.renderOrder = 3; this.dots.visible = false; const c = new THREE.Color();
    this.rays = Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, r = Math.sqrt(1 - y * y); this.dots.setColorAt(i, c.set(COLOURS[i % 6]).multiplyScalar(.62)); return V(r * cos(a), y * .9 - .12, r * sin(a)).normalize(); }); this.lit = 0; this.want = 0;
  }
  dance(dt) {
    this.lit += (this.want - this.lit) * (1 - Math.exp(-dt * 2.4)); const o = this.dots; o.visible = this.lit > .01; if (!o.visible) return; this.angle = (this.angle ?? 0) + dt * .34; const s = sin(this.angle), c = cos(this.angle), X = .2, Y = 3.7, Z = -13.5, N = V(), q = new THREE.Quaternion(), p = V(), m = M4(), S = V();
    this.rays.forEach((r, i) => { const x = r.x * c + r.z * s, y = r.y, z = r.z * c - r.x * s, tx = x > 0 ? (11.78 - X) / x : (-11.78 - X) / (x || -1e-6), ty = y > 0 ? (4.18 - Y) / y : (FLOOR + .012 - Y) / (y || -1e-6), tz = z > 0 ? (-.22 - Z) / z : (-29.78 - Z) / (z || -1e-6), t = min(tx, ty, tz); N.set(0, 0, 0); if (t === tx) N.x = -Math.sign(x); else if (t === ty) N.y = -Math.sign(y); else N.z = -Math.sign(z); p.set(X + x * t, Y + y * t, Z + z * t); q.setFromUnitVectors(V(0, 0, 1), N); const w = (.11 + .020 * t) * this.lit * (.8 + .2 * sin(this.time * 3 + i)); m.compose(p, q, S.set(w, w, w)); o.setMatrixAt(i, m); }); o.instanceMatrix.needsUpdate = true;
  }
  board() {
    const q = this.show.plan.spots.board[0]; this.slate = this.show.slate(1024, 690); this.show.shop.board(this.slate.map, [q.x, q.y, q.z], [q.w, q.h], { turn: q.a, day: .8, dark: .95 }); this.records([]);
  }
  /** rows: [game, name, points]. */
  records(rows) { const key = JSON.stringify(rows); if (key === this.rowed) return; this.rowed = key; this.slate.draw((g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#1a1040'); l.addColorStop(1, '#0d0a20'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.textBaseline = 'middle'; const say = (t, x, y, s, c, a) => { g.font = `700 ${s}px ${FONT}`; g.fillStyle = c; g.textAlign = a; g.fillText(t, x, y); }; rows.forEach(([a, b, c], i) => { const y = 58 + i * 94; if (i % 2 === 0) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(24, y - 46, w - 48, 92); } say(a, 48, y, 42, [PINK, CYAN, AMBER][i % 3], 'left'); say(b, w * .60, y, 38, '#fff', 'center'); say(c, w - 48, y, 46, '#ffe27a', 'right'); }); }); }

  // ---------------------------------------------------------------- every frame
  tick(dt, far) {
    this.time += dt; const t = this.time; this.dance(dt); for (const f of [...this.falls]) { const was = f.t; f.t += dt; for (const [when, ...what] of f.at ?? []) if (was < when && f.t >= when) this.say?.(...what); if (f.step(f.t)) { this.falls = this.falls.filter((x) => x !== f); f.done?.(); } }
    if (far > 34) return;
    if ((this.n = (this.n ?? 0) + 1) % 2 === 0 || !this.begun) {
      this.begun = true; const F = this.F; for (let i = 0; i < 12; i++) { const r = i >> 1, x = i % 2 ? .115 : -.115; if (r > 5) continue; this.dogs.put(i, at(x, .2025, -.165 + (r + .5) * .041, turned(t * .9 + i, 0, 0)).premultiply(F.roller)); }
      for (const g of [0, 1]) this.paddles.put(g, at(g ? .128 : -.128, .418, -.010, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), t * (g ? 1.5 : -1.4))).premultiply(F.slush)); this.carousel.put(0, at(0, .19, 0, turned(0, t * .45, 0)).premultiply(F.pretzels));
      this.hops.forEach((h, i) => { h.t += dt * 2 * h.v; if (h.t > 1) { h.t = 0; h.a = R() * 6.28; h.v = 1.1 + R() * .8; h.go = R() < .72; } const q = h.t, a = h.a ?? i; if (!h.go) { this.corn.hide(i); return; } const x = (.075 + .16 * q) * cos(a), z = (.075 + .11 * q) * sin(a); this.corn.put(i, at(x, .70 + .28 * q - .74 * q * q, z, turned(q * 9 + i, i, q * 7), 1.25).premultiply(F.popcorn)); });
    }
    for (const d of this.doors) if (abs(d.to - d.k) > .001) { d.k += max(-dt * 1.5, min(dt * 2.4, d.to - d.k)); this.door(d); } for (const d of this.stalls) if (abs(d.to - d.k) > .001) { d.k += max(-dt * 1.7, min(dt * 2.4, d.to - d.k)); this.stall(d); }
    let any = this.wet; this.wet = false; this.show.plan.spots.wash.forEach((_, i) => { const to = this.running?.has(i) ? 1 : 0; if (abs(to - this.taps[i]) > .001 || to) { this.taps[i] += (to - this.taps[i]) * (1 - Math.exp(-dt * 12)); if (this.taps[i] < .01 && !to) this.taps[i] = 0; any = this.wet = true; } }); if (any) this.pour();
  }
}
