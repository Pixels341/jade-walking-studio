// The two table games: eight-ball pool and air hockey, for the second player or against the computer.
import { Vector3 as V } from 'three';
import * as P from './pool.js';
import * as H from './hockey.js';
import { CLOTH, colourOf, FLOOR, ICE } from './hall.js';
import { clamp, ease, Game, heading, mix, near, STAND } from './game.js';

const { sin, cos, atan2, hypot, min, max, PI, abs } = Math, num = (x, a, b) => clamp(Number.isFinite(+x) ? +x : 0, a, b);
const CUE = .125, OX = 1.31 + .24, OY = .75 + .24;       // how close anybody gets to the middle of a pool table
/** The way round a table: the next corner to walk to, when the table is in between. */
function round(x, y, tx, ty) { const cut = (p, q) => { let t0 = 0, t1 = 1; for (const [o, d, h] of [[p[0], q[0] - p[0], OX - .05], [p[1], q[1] - p[1], OY - .05]]) { if (abs(d) < 1e-9) { if (abs(o) >= h) return false; continue; } const a = (-h - o) / d, b = (h - o) / d; t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b)); } return t0 < t1; }; if (!cut([x, y], [tx, ty])) return [tx, ty]; const C = [[OX, OY], [OX, -OY], [-OX, -OY], [-OX, OY]].map(([a, b]) => [a * 1.02, b * 1.02]); let best = [tx, ty], least = 1e9; for (const c of C) { if (cut([x, y], c)) continue; let f = hypot(c[0] - x, c[1] - y); if (!cut(c, [tx, ty])) f += hypot(tx - c[0], ty - c[1]); else { const m = C.filter((e) => e !== c && !cut(c, e) && !cut(e, [tx, ty])).map((e) => hypot(e[0] - c[0], e[1] - c[1]) + hypot(tx - e[0], ty - e[1])); f += m.length ? min(...m) : 9; } if (f < least) { least = f; best = c; } } return best; }

export class PoolGame extends Game {
  constructor(A, st, me, seed, together) { super(A, st, me, seed, together); this.title = 'Eight-ball pool'; [this.a, this.b] = this.plan.pool[st.i]; this.open(); }
  open() { this.t = new P.Table(P.rack(this.seed), (w, p, n, at) => this.noise(w, p, at)); this.t.still = true; this.s = P.start(this.first); this.over = false; this.angle = 0; this.side = this.high = 0; this.charge = -1; this.rise = 1; this.pull = 0; this.phase = 'aim'; this.wait = 0; this.stroke = null; this.end_ = null; this.see = null; this.top = false; this.note = 'Break!'; this.focus = { x: 0, y: 0 }; this.fresh = true; this.show.setPool(this.st.i, this.t.b); this.hello(['rackset', .8, this.a + .56, this.b]); }
  get cueBall() { return this.t.b[0]; }
  get turn() { return this.s.turn; }
  /** It is my turn, and I am not the computer. */
  get my() { return this.me >= 0 && this.turn === this.me && this.phase !== 'roll' && this.s.phase !== 'over'; }
  noise(w, p, at) { const n = { click: 'poolclick', cushion: 'poolrail', pocket: 'poolsink' }[w]; if (w !== 'pocket' && this.time - (this.heardAt ?? 0) < .012) return; this.heardAt = this.time; const x = this.a + (at?.[0] ?? 0), y = this.b + (at?.[1] ?? 0); this.sound(n, p, x, y); if (w === 'click' && this.fresh) { this.fresh = false; if (p > .30) { this.sound('poolbreak', .4 + .7 * p, x, y); this.shake(.25 + .5 * p); this.kick(2.5); } } else if (w === 'pocket') { this.shake(.22); if (this.me >= 0) this.kick(1.2); } }

  // ---- the mouse
  move(dx, dy) {
    if (!this.my) return; const f = this.on('ShiftLeft', 'ShiftRight') ? .25 : 1; if (this.s.phase === 'place') { const [x, y] = this.across(dx * .0016 * f, -dy * .0016 * f); this.lay(x, y); return; } if (this.charge < 0) { this.angle = near(this.angle + dx * .0021 * f); this.changed = true; }
  }
  /** A movement seen from the camera, on the table. */
  across(r, f) { const y = this.lookAt ?? this.angle; return [cos(y) * f - sin(y) * r, sin(y) * f + cos(y) * r]; }
  lay(x, y) { const c = this.cueBall; c.x = clamp(c.x + x, -P.LONG / 2 + P.R + .002, P.LONG / 2 - P.R - .002); c.y = clamp(c.y + y, -P.WIDE / 2 + P.R + .002, P.WIDE / 2 - P.R - .002); this.changed = true; }
  down() { if (this.over) { this.A.again(); return; } if (!this.my) return; if (this.s.phase === 'place') { const c = this.cueBall; if (!P.free(this.t.b, c.x, c.y)) { const [x, y] = P.nearestFree(this.t.b, c.x, c.y); c.x = x; c.y = y; } this.s.phase = 'aim'; this.sound('poolclick', .3, this.a + c.x, this.b + c.y); this.toward(); this.changed = true; return; } this.charge = 0; this.rise = 1; }
  up(cancel) { if (this.charge < 0) return; const p = this.charge; this.charge = -1; if (cancel || p < .02) return; this.shoot({ angle: this.angle, power: p, side: this.side, high: this.high }); }
  look() { this.top = !this.top; }
  /** Points the cue at the nearest ball that may be hit. */
  toward() { const c = this.cueBall, L = P.targets(this.s, this.t.b).map((n) => this.t.b[n]).sort((a, b) => hypot(a.x - c.x, a.y - c.y) - hypot(b.x - c.x, b.y - c.y)); if (L[0]) this.angle = atan2(L[0].y - c.y, L[0].x - c.x); this.side = this.high = 0; }

  // ---- a shot
  /** First the cue moves, then the balls. */
  shoot(o, tell = true) { this.stroke = { ...o, t: 0 }; this.angle = o.angle; this.phase = 'roll'; this.shotAngle = o.angle; this.own = this.me >= 0 && this.turn === this.me; this.focus = { x: this.t.b[0].x, y: this.t.b[0].y }; this.before = P.copy(this.t.b); this.end_ = null; this.see = null; if (tell) this.send({ k: 'shot', o, b: P.pack(this.t.b) }); }
  settled() {
    const by = this.s.turn; if (this.rules(by) || this.end_) { if (this.rules(by)) { const s = P.judge(this.s, this.before, this.t); this.s = s; this.send({ k: 'end', s, b: P.pack(this.t.b) }); } else { this.s = this.end_.s; this.t.b = this.end_.b; } } else { if ((this.late = (this.late ?? 0) + 1) < 600) return; }
    this.late = 0; this.end_ = null; this.t.clear(); this.t.still = true; this.phase = 'aim'; this.wait = .9; const s = this.s; if (s.phase === 'over') { this.over = true; this.note = `${this.names[s.winner]} won. ${s.note}.`; this.sound(s.winner === this.me ? 'win' : 'lap', .6, this.a, this.b); if (s.winner === this.me || this.together) this.sound('cheer', .6, this.a, this.b); this.life?.spark.confetti(this.a, CLOTH + 1.1, this.b, 90, 1.0, 1.2, [this.a - P.LONG / 2, this.a + P.LONG / 2, this.b - P.WIDE / 2, this.b + P.WIDE / 2, CLOTH]); this.pop(s.winner === this.me ? 'YOU WIN!' : `${this.names[s.winner]} wins`, s.winner === this.me ? '#ffd23d' : '#8f8cff'); } else { const got = this.t.b.filter((q, n) => n && q.in && !this.before[n].in).length; if (s.phase === 'place' && this.me >= 0) this.pop('Foul', '#ff6a5a', true); else if (got > 1) this.pop(`${got} balls!`, '#7dff9a', true); if (s.turn === this.me && s.phase !== 'place') this.sound('chalk', .5, this.a, this.b); this.note = s.note; if (s.phase !== 'place') this.toward(); } this.lookAt = undefined; this.changed = true;
  }
  heard(m) {
    if (m.k === 'aim' && !this.stroke) { this.angle = num(m.a, -7, 7); this.side = num(m.s, -1, 1); this.high = num(m.h, -1, 1); this.pull = num(m.p, 0, 1); this.see = this.time; if (Array.isArray(m.c)) { const c = this.cueBall; c.x = num(m.c[0], -P.LONG / 2, P.LONG / 2); c.y = num(m.c[1], -P.WIDE / 2, P.WIDE / 2); this.s.phase = m.w ? 'place' : 'aim'; this.show.setPool(this.st.i, this.t.b); } }
    else if (m.k === 'shot' && m.o) { const b = P.unpack(m.b); if (b) { b.forEach((q, i) => { q.in = q.in || this.t.b[i].in; }); this.t.b = b; } this.t.clear(); this.shoot({ angle: num(m.o.angle, -7, 7), power: num(m.o.power, 0, 1), side: num(m.o.side, -1, 1), high: num(m.o.high, -1, 1) }, false); }
    else if (m.k === 'end') { const b = P.unpack(m.b), s = this.sane(m.s); if (b && s) { this.end_ = { b, s }; if (this.phase !== 'roll') { this.phase = 'roll'; this.t.still = true; this.stroke = null; } } }
  }
  sane(s) { if (!s || typeof s !== 'object') return null; const g = (x) => (x === 'solid' || x === 'stripe' ? x : null); return { turn: s.turn ? 1 : 0, group: [g(s.group?.[0]), g(s.group?.[1])], phase: ['break', 'aim', 'place', 'over'].includes(s.phase) ? s.phase : 'aim', winner: s.winner === 1 ? 1 : s.winner === 0 ? 0 : -1, note: String(s.note ?? '').slice(0, 60) }; }
  snapshot() { return { s: this.s, b: P.pack(this.t.b) }; }
  restore(o) { const b = P.unpack(o?.b), s = this.sane(o?.s); if (b && s) { this.t.b = b; this.s = s; this.over = s.phase === 'over'; this.show.setPool(this.st.i, b); } }

  update(dt) {
    this.time += dt; this.wait = max(0, this.wait - dt); const i = this.st.i, who = this.me >= 0 && this.turn === this.me ? 0 : 1, B = this.t.b;
    if (this.phase === 'roll') {
      const k = this.stroke; if (k) { k.t += dt; const back = .05 + .24 * k.power; this.pull = k.t < .22 ? mix(this.pull * .24 + .04, back, ease(k.t / .22)) : mix(back, -.012, clamp((k.t - .22) / .07, 0, 1)); this.show.aim(i, B, null); this.show.cue(who, i, { x: B[0].x, y: B[0].y, angle: k.angle, back: this.pull, side: k.side, high: k.high }); this.gripped = this.pull; if (k.t >= .29) { P.strike(B[0], k); this.sound('cuehit', .25 + .75 * k.power, this.a + B[0].x, this.b + B[0].y); this.life?.chalk(i, B[0].x, B[0].y, k.angle, k.power); this.shake(.10 + .16 * k.power); this.stroke = null; this.pull = 0; this.t.clear(); this.rolled = 0; this.after = { x: B[0].x, y: B[0].y, angle: k.angle, side: k.side, high: k.high }; } return; }
      this.rolled = (this.rolled ?? 0) + dt; if (this.after) { if (this.rolled < .5) this.show.cue(who, i, { ...this.after, back: .02 + this.rolled * .2 }); else { this.show.cue(who, i, null); this.after = null; } }
      let left = min(dt, .05) + (this.bit ?? 0); while (left >= P.STEP && this.t.step()) left -= P.STEP; this.bit = left % P.STEP; this.show.setPool(i, B); this.follow(B, dt); if (this.t.still) this.settled(); return;
    }
    if (this.over) { this.show.aim(i, B, null); this.show.cue(0, i, null); this.show.cue(1, i, null); return; }
    if (this.robot(this.turn)) this.think(dt); else if (this.my) this.steer(dt);
    const show = this.s.phase !== 'place' && !this.wait && (this.my || this.robot(this.turn) || this.see !== null), back = .04 + .24 * (this.charge >= 0 ? this.charge : this.my ? 0 : this.pull); this.show.cue(1 - who, i, null); this.gripped = back; this.show.cue(who, i, show ? { x: B[0].x, y: B[0].y, angle: this.angle, back, side: this.side, high: this.high } : null); const e = this.my && this.s.phase !== 'place' && !this.wait ? P.sight(B, this.angle) : null; this.show.aim(i, B, e, !e?.ball || P.targets(this.s, B).includes(e.ball)); if (this.my && this.s.phase === 'place') this.show.setPool(i, B);
  }
  /** What the camera looks at while balls roll, and how loud they are on the cloth. */
  follow(B, dt) { let x = 0, y = 0, w = 0, n = 0, all = 0; for (const b of B) { if (b.in) continue; const v = hypot(b.vx, b.vy); if (v < .012) continue; const q = min(1, v + .15); n++; x += b.x * q; y += b.y * q; w += q; all += v; } this.many = (this.many ?? 0) + (n - (this.many ?? 0)) * (1 - Math.exp(-dt * 5)); if (w) { const k = 1 - Math.exp(-dt * 5); this.focus.x += (x / w - this.focus.x) * k; this.focus.y += (y / w - this.focus.y) * k; this.hum('balls', min(.5, .05 + .07 * all), this.a + x / w, this.b + y / w, .8 + .10 * min(6, all)); } }
  /** Keys: fine aim, where the tip hits, and the cue ball in hand. */
  steer(dt) {
    const f = this.on('ShiftLeft', 'ShiftRight') ? .3 : 1; if (this.s.phase === 'place') { const x = this.on('KeyD') - this.on('KeyA'), y = this.on('KeyW') - this.on('KeyS'); if (x || y) { const [a, b] = this.across(x * dt * .55 * f, y * dt * .55 * f); this.lay(a, b); } }
    else { const x = this.on('KeyD') - this.on('KeyA'); if (x && this.charge < 0) { this.angle = near(this.angle + x * dt * .30 * f); this.changed = true; } const s = this.on('ArrowRight') - this.on('ArrowLeft'), h = this.on('ArrowUp') - this.on('ArrowDown'); if (s || h) { this.side = clamp(this.side - s * dt * 1.2, -1, 1); this.high = clamp(this.high + h * dt * 1.2, -1, 1); const l = hypot(this.side, this.high); if (l > 1) { this.side /= l; this.high /= l; } this.changed = true; } }
    if (this.charge >= 0) { this.charge += this.rise * dt * .85; if (this.charge >= 1) { this.charge = 1; this.rise = -1; } else if (this.charge <= 0) { this.charge = .001; this.rise = 1; } this.changed = true; }
    this.due = (this.due ?? 0) - dt; if (this.changed && this.due <= 0) { this.due = .06; this.changed = false; const c = this.cueBall, r = (v) => Math.round(v * 1e4) / 1e4; this.send({ k: 'aim', a: r(this.angle), s: r(this.side), h: r(this.high), p: r(max(0, this.charge)), c: [r(c.x), r(c.y)], w: this.s.phase === 'place' ? 1 : 0 }); }
  }
  /** The computer takes its time, and works it out bit by bit. */
  think(dt) {
    if (this.wait) return; if (this.s.phase === 'place') { const [x, y] = P.putDown(this.s, this.t.b), c = this.cueBall; c.x = x; c.y = y; this.s.phase = 'aim'; this.show.setPool(this.st.i, this.t.b); this.wait = .7; this.send({ k: 'aim', a: this.angle, c: [x, y] }); return; }
    if (!this.plan_) { this.plan_ = { job: P.ponder(this.s, this.t.b), t: 0, from: this.angle }; } const q = this.plan_; q.t += dt; if (!q.shot) { const until = performance.now() + 3; do { const r = q.job.next(); if (r.done) { q.shot = r.value; q.t = 0; q.from = this.angle; } } while (!q.shot && performance.now() < until); return; }
    this.angle = q.from + near(q.shot.angle - q.from) * ease(q.t / .9); this.pull = 0; if (q.t > 1.5) { this.plan_ = null; this.shoot(q.shot); }
  }
  end() { this.show?.cue(0, this.st.i, null); this.show?.cue(1, this.st.i, null); this.show?.aim(this.st.i, this.t.b, null); this.plan_ = null; }
  idle() { this.show?.setPool(this.st.i, P.rack(this.st.i + 3)); }

  // ---- the body and the camera
  /** Where to stand for a shot, along the cue; x, y on the table. */
  stance() { const c = this.cueBall, dx = cos(this.angle), dy = sin(this.angle); let s = .80; for (; s < 3.2; s += .03) { const x = c.x - dx * s, y = c.y - dy * s; if (abs(x) > OX || abs(y) > OY) break; } return { x: c.x - dx * s + dy * CUE, y: c.y - dy * s - dx * CUE, s }; }
  get shooting() { return this.me >= 0 && !this.over && ((this.turn === this.me && this.s.phase !== 'place') || (this.phase === 'roll' && this.turn === this.me && (this.rolled ?? 0) < .6)); }
  stand(quick) { this.where(1, quick); }
  where(dt, quick) {
    if (this.shooting && !(this.phase === 'roll' && !this.stroke)) this.at = this.stance(); else if (!this.shooting) this.at = { x: this.me ? OX + .25 : -OX - .25, y: (this.me ? -1 : 1) * .55, s: 0 }; const q = this.at, r = this.root; let x = q.x, y = q.y; if (r && !quick) [x, y] = round(r.a - this.a, r.b - this.b, q.x, q.y); const yaw = this.shooting && hypot((r?.a ?? 0) - this.a - q.x, (r?.b ?? 0) - this.b - q.y) < .5 ? heading(cos(this.angle), sin(this.angle)) : this.shooting || (r && r.go > .4) ? heading(x - ((r?.a ?? 0) - this.a) || 1, y - ((r?.b ?? 0) - this.b)) : heading(-q.x, -q.y); return this.walk(dt, this.a + x, this.b + y, yaw, { quick, speed: 2.6 });
  }
  pose(dt, body, status, live) {
    this.where(dt, false); const r = this.root, c = this.cueBall, far = this.at ? hypot(r.a - this.a - this.at.x, r.b - this.b - this.at.y) : 9, k = this.lean = (this.lean ?? 0) + ((this.shooting && far < .12 && !this.wait ? 1 : 0) - (this.lean ?? 0)) * (1 - Math.exp(-dt * 7)), up = this.rest(this.a + c.x, CLOTH, this.b + c.y);
    if (k < .02) { this.body(dt, up, body, status, live); return; } const s = this.at.s, tip = s - P.R - this.gripped, front = min(.62, s - .24), back = clamp(tip - 1.22, -.46, .26), Y = CLOTH - FLOOR + P.R, slope = .075, high = (z) => Y + (s - z) * slope, m = (a, b) => mix(a, b, k), M = (A, B) => A.map((v, i) => m(v, B[i] ?? 0));
    this.body(dt, { hips: M(up.hips, [.02, .84, -.17]), pelvis: M(up.pelvis, [.86, -.22, 0]), torso: M(up.torso, [1.26, -.34, .06]), neck: M(up.neck, [.62, -.10, 0]), head: M(up.head, [.06, -.02, 0]), left: M(up.left, [.17, 0, .18, 0, .15]), right: M(up.right, [-.12, 0, -.34, .15, -.55]), l: { p: new V(-CUE + .012, high(front) - .034, front).lerp(new V(.24, .80, .10), 1 - k), along: new V(-.18, -.10, .97).normalize(), thumb: new V(-.75, .62, 0).normalize(), curl: .22 }, r: { p: new V(-CUE - .012, high(back), back).lerp(new V(-.24, .80, .05), 1 - k), along: new V(.52, -.82, .10).normalize(), thumb: new V(.05, .12, .99).normalize(), curl: .85 } }, body, status, live);
  }
  view() {
    const c = this.cueBall, S = (x, h, y) => this.spot(this.a + x, h, this.b + y), T = this.time, mine = this.me >= 0 && this.turn === this.me;
    if (this.over) { const y = T * .17; return { kind: 'over', p: S(cos(y) * 2.05, 2.02, sin(y) * 1.9), t: S(0, CLOTH, 0), fov: 50, quick: 3, soft: 1.8 }; }
    // once round the table before the first shot
    if (this.fresh && this.opening(2.4) && !this.top && this.phase !== 'roll') { const k = ease(T / 2.4), y = this.angle + PI + (1 - k) * 1.5, r = mix(2.35, 1.75, k); return { kind: 'intro', p: S(cos(y) * r, mix(2.1, 1.75, k), sin(y) * r * .92), t: S(.25 * k, CLOTH, 0), fov: 50, body: false, quick: 4, soft: 2.6 }; }
    if (mine && !this.top && this.s.phase === 'place' && this.phase !== 'roll') { const f = this.lookAt ??= c.x > .3 ? PI : 0; return { kind: 'place', p: S(-cos(f) * 1.75 + c.x * .12, 2.0, c.y * .12), t: S(cos(f) * .1 + c.x * .25, CLOTH, c.y * .25), fov: 50, body: false, quick: 6 }; }
    if (mine && !this.top && (this.my ? !this.wait : this.stroke || (this.rolled ?? 9) < .20)) { this.lookAt = undefined; const y = this.phase === 'roll' ? this.shotAngle : this.angle, q = max(0, this.charge), back = 1.15 + .13 * q, F = this.phase === 'roll' && this.after ? this.after : c; return { kind: 'aim', p: S(F.x - cos(y) * back, CLOTH + .56 - .06 * q, F.y - sin(y) * back), t: S(F.x + cos(y) * .55, CLOTH - .02, F.y + sin(y) * .55), fov: 48 - 4 * q, body: false, quick: 18, soft: 3.4, blend: 1.0 }; }
    // after my own shot the camera goes with the balls, low enough to look under the lamp
    if (mine && !this.top && this.own) { const y = this.shotAngle ?? this.angle, F = this.focus, w = ease(((this.many ?? 0) - 1) / 6); return { kind: 'roll', p: S(F.x * .42 - cos(y) * 1.72, CLOTH + mix(.56, .63, w), F.y * .42 - sin(y) * 1.62), t: S(F.x * .85, CLOTH - .06, F.y * .85), fov: mix(42, 54, w), body: false, quick: 2.6, soft: 2.4, blend: .8 }; }
    const s = this.watchSide ??= (this.root?.b ?? 0) > this.b ? 1 : -1, F = this.phase === 'roll' ? this.focus : { x: c.x * .5, y: c.y * .3 }; return { kind: 'watch', p: S(F.x * .30 + .10 * sin(T * .31), 2.30 + .03 * sin(T * .47), s * 1.95), t: S(F.x * .55, CLOTH - .08, F.y * .45 - s * .06), fov: this.phase === 'roll' ? 47 : 50, quick: 2.4, soft: 2.4 };
  }
  /** The balls of both sides for the panel: number, colour, gone. */
  row() { const g = this.s.group, B = this.t.b, L = (k) => (g[k] === 'solid' ? [1, 2, 3, 4, 5, 6, 7] : [9, 10, 11, 12, 13, 14, 15]); if (!g[0]) return null; const all = (k) => [...L(k), 8].map((n) => [n, colourOf(n), B[n].in]); return this.me === 1 ? [all(1), all(0)] : [all(0), all(1)]; }
  words() {
    const s = this.s, g = s.group, w = (k) => (g[k] ? ` (${g[k] === 'solid' ? 'solids' : 'stripes'}, ${P.left(this.t.b, g[k])} left)` : ''), mine = this.turn === this.me; if (this.over) return { turn: '', balls: this.row(), note: this.note, keys: '<span><kbd>Space</kbd> play again</span>' };
    return { turn: this.phase === 'roll' ? '' : (mine ? 'Your turn' : `${this.names[this.turn]}’s turn`) + w(this.turn), balls: this.row(), note: this.note, meter: mine && s.phase !== 'place' && this.phase !== 'roll' ? { at: max(0, this.charge) } : null, spin: mine && s.phase !== 'place' && this.phase !== 'roll' ? [this.side, this.high] : null, keys: !mine ? '<span><kbd>V</kbd> camera</span>' : s.phase === 'place' ? '<span>Mouse moves the white ball</span> <span>Click puts it down</span>' : '<span>Mouse aims</span> <span>Hold the button for power, let go to shoot</span> <span><kbd>A</kbd> <kbd>D</kbd> fine aim</span> <span>Arrows: spin</span> <span><kbd>V</kbd> camera</span>' };
  }
}

export class HockeyGame extends Game {
  constructor(A, st, me, seed, together) { super(A, st, me, seed, together); this.title = 'Air hockey'; [this.a, this.b] = this.plan.hockey[st.i]; this.open(); }
  open() { this.r = new H.Rink((w, p, x, y) => { this.sound(w === 'puck' ? 'puck' : 'puckwall', p, this.a + x, this.b + y); this.life?.puckHit(this.st.i, w, p, x, y); if (w === 'puck' && p > .35 && this.me >= 0 && x * this.sign < 0) this.shake(.10 + .25 * p); }); this.hello(['puckdrop', .8, this.a, this.b, 700]); this.life?.table(this.st.i, true); this.r.serve(this.first); this.mind = {}; this.over = false; this.wait = 1.6; this.off = { x: 0, y: 0 }; this.due = 0; this.board(); }
  board(note = '') { this.show.scoreIce(this.st.i, this.r.score, this.names, note); }
  get sign() { return this.me === 1 ? -1 : 1; }
  /** The puck is mine to work out while it is on my half; alone it always is. */
  get mineNow() { return this.me >= 0 && (!this.together || this.r.owner === this.me); }
  move(dx, dy) { if (this.me < 0 || this.over) return; const w = this.r.want[this.me], s = this.sign; this.r.aim(this.me, w.x - dy * .00165 * s, w.y + dx * .00165 * s); }
  down() { if (this.over) this.A.again(); }
  update(dt) {
    const r = this.r, me = this.me; this.time += dt; if (this.over) { this.show.setIce(this.st.i, r); return; } if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0 && r.out) { r.serve(this.next ?? 0); this.off.x = this.off.y = 0; this.sound('puckdrop', .7, this.a, this.b); } }
    if (me >= 0) { const s = this.sign, f = this.on('KeyW', 'ArrowUp') - this.on('KeyS', 'ArrowDown'), l = this.on('KeyD', 'ArrowRight') - this.on('KeyA', 'ArrowLeft'); if (f || l) { const w = r.want[me]; r.aim(me, w.x + f * s * dt * 1.9, w.y + l * s * dt * 1.9); } } if (this.robot(1)) H.play(r, 1, dt, this.mind, Math.random, .5);
    const goals = !this.together ? (me === 0 ? [0, 1] : []) : r.owner === me ? [me] : [], hit = r.step(dt, goals); if (hit >= 0) { this.goal(hit); this.send({ k: 'goal', s: hit }); }
    if (this.together && r.owner === me && !r.out && r.p.x * this.sign > .03) { r.owner = 1 - me; this.push(true); } if (this.mineNow && !r.out && r.idle > 4) { r.serve(r.half); this.push(true); } this.due -= dt; if (this.due <= 0 && me >= 0) { this.due = 1 / 30; this.push(); }
    const k = Math.exp(-dt * 14); this.off.x *= k; this.off.y *= k; const shown = { ...r, m: r.m, out: r.out, p: { ...r.p, x: r.p.x + this.off.x, y: r.p.y + this.off.y } }; this.show.setIce(this.st.i, shown); const v = r.out ? 0 : hypot(r.p.vx, r.p.vy); if (!r.out) this.life?.puck(this.st.i, shown.p.x, shown.p.y, v); this.hum('air', .20, this.a, this.b); if (v > .15) this.hum('slide', min(.30, v * .055), this.a + r.p.x, this.b + r.p.y, .7 + v * .10);
  }
  /** Where my mallet is, and the puck while it is mine. */
  push(over = false) { const r = this.r, q = (v) => Math.round(v * 1e4) / 1e4, m = { k: 'm', m: this.together ? [q(r.want[this.me].x), q(r.want[this.me].y)] : r.want.flatMap((w) => [q(w.x), q(w.y)]) }; if (this.mineNow || over) m.p = [r.p.x, r.p.y, r.p.vx, r.p.vy].map(q); if (over) m.o = r.owner; if (r.out) delete m.p; this.send(m); }
  goal(side) { const r = this.r, done = r.goal(side); r.out = 1; this.next = side; this.wait = 1.7; this.sound('goalhorn', .8, this.a, this.b); const by = this.names[1 - side], own = 1 - side === this.me, c = '#' + (this.life?.halves[this.st.i * 2 + 1 - side].c.getHexString() ?? 'ffe27a'); this.life?.goal(this.st.i, side, done); this.goalAt = { t: this.time, side }; this.shake(own ? .55 : .75); this.kick(4); this.pop(done ? (own ? 'YOU WIN!' : `${by} wins`) : 'GOAL!', c); if (!done && this.me >= 0) this.pop(`${r.score[0]} : ${r.score[1]}`, c, true); if (own || done) this.sound('cheer', done ? .9 : .45, this.a, this.b); if (done) { this.over = true; this.board(`${by} wins!`.toUpperCase()); this.sound(1 - side === this.me ? 'win' : 'lap', .6, this.a, this.b); } else { this.board(); } this.note = done ? `${by} wins ${r.score[1 - side]} to ${r.score[side]}.` : `Goal for ${by}!`; this.noted = this.time; }
  heard(m) {
    const r = this.r; if (m.k === 'm' && Array.isArray(m.m)) { if (m.m.length === 4) for (const s of [0, 1]) r.aim(s, num(m.m[s * 2], -2, 2), num(m.m[s * 2 + 1], -1, 1)); else r.aim(this.me < 0 ? 0 : 1 - this.me, num(m.m[0], -2, 2), num(m.m[1], -1, 1));
      if (Array.isArray(m.p) && (this.me < 0 || r.owner !== this.me || m.o === this.me)) { const [x, y, vx, vy] = m.p.map((v, i) => num(v, -[1.2, .6, 9, 9][i], [1.2, .6, 9, 9][i])), late = min(.12, (this.d.net?.ping ?? 40) / 2000), ox = r.p.x + this.off.x, oy = r.p.y + this.off.y; if (r.out) { this.off.x = this.off.y = 0; r.out = 0; } r.p.x = clamp(x + vx * late, -H.HX + H.PUCK, H.HX - H.PUCK); r.p.y = clamp(y + vy * late, -H.HY + H.PUCK, H.HY - H.PUCK); r.p.vx = vx; r.p.vy = vy; this.off.x = clamp(ox - r.p.x, -.3, .3); this.off.y = clamp(oy - r.p.y, -.3, .3); } if (m.o === 0 || m.o === 1) r.owner = m.o; }
    else if (m.k === 'goal' && (m.s === 0 || m.s === 1) && !this.over) { this.goal(m.s); r.owner = m.s; }
  }
  snapshot() { return { s: this.r.score }; }
  restore(o) { if (Array.isArray(o?.s)) { this.r.score = [num(o.s[0], 0, 7), num(o.s[1], 0, 7)]; this.board(); } }
  end() { this.life?.table(this.st.i, false); }
  idle() { this.show?.setIce(this.st.i, new H.Rink()); this.show?.scoreIce(this.st.i, [0, 0], ['', '']); }
  stand(quick) { this.walk(1, this.a - this.sign * (H.HX + .46), this.b, heading(this.sign, 0), { quick }); }
  out() { return [this.a - this.sign * (H.HX + .75), this.b, heading(this.sign, 0)]; }
  pose(dt, body, status, live) {
    const s = this.sign, m = this.r.m[this.me], reach = H.HX + m.x * s, side = m.y * s; this.walk(dt, this.a - s * (H.HX + .27), this.b + m.y * .30 + s * .10, heading(s, 0)); const k = clamp((reach - .10) / .72, 0, 1), p = this.mine(this.a + m.x, ICE + .062, this.b + m.y), puck = this.mine(this.a + this.r.p.x, ICE, this.b + this.r.p.y), yaw = clamp(atan2(puck.x, max(.3, puck.z)), -.7, .7);
    this.body(dt, { hips: [-side * .05, STAND - .03 - .03 * k, -.06 + .16 * k], pelvis: [.10 + .92 * k, .10 * k, 0], torso: [.30 + 1.05 * k, .16 + .30 * k, -.05 * k], neck: [.25 + .45 * k, yaw * .4, 0], head: [.40 - .10 * k, yaw * .7, 0], left: [.15, 0, .05, 0, .15], right: [-.17, .02 * k, -.12 - .10 * k, .45 * k, -.2], l: { p: new V(.34, .835, .22 + .10 * k), along: new V(-.25, -.15, .95).normalize(), thumb: new V(-.95, .1, -.2).normalize(), curl: .25 }, r: { p, along: new V(.10, -.36, .93).normalize(), thumb: new V(.95, .05, -.1).normalize(), curl: .55 } }, body, status, live);
  }
  view(dt = .016) {
    const s = this.sign, T = this.time, S = (x, h, y) => this.spot(this.a + x, h, this.b + y), G = this.goalAt, p = this.r.p, m = this.r.m[max(0, this.me)]; if (this.over && G && T - G.t > 1.4) { const y = (s > 0 ? PI : 0) + (T - G.t - 1.4) * .22; return { kind: 'over', p: S(cos(y) * 2.0, 2.10, sin(y) * 1.75), t: S(0, ICE - .05, 0), fov: 52, quick: 3, soft: 1.8 }; }
    // a goal: closer to where the puck went in, and back for the next one
    if (G && T - G.t < 1.05) { const e = G.side ? 1 : -1, away = e === s; return away ? { kind: 'goal', p: S(-s * .30, 1.62, p.y * .3), t: S(e * (H.HX - .06), ICE, 0), fov: 46, body: false, quick: 4.5, soft: 4.6, blend: .5 } : { kind: 'goal', p: S(-s * (H.HX + .30), 1.98, 0), t: S(e * (H.HX - .22), ICE, 0), fov: 50, body: false, quick: 4.5, soft: 4.6, blend: .5 }; }
    const x = this.r.out ? 0 : clamp(p.x, -H.HX, H.HX), y = this.r.out ? 0 : clamp(p.y, -H.HY, H.HY); const q = 1 - Math.exp(-dt * 3), C = this.calm ??= { x: 0, y: 0 }; C.x += (x - C.x) * q; C.y += (y - C.y) * q;
    return { kind: 'play', p: S(-s * (H.HX + .52), 2.12, m.y * .16 + C.y * .10), t: S(-s * .10 + C.x * .10, ICE, C.y * .16), fov: 60, body: false, quick: 5, soft: 3.4, blend: 1.0 };
  }
  words() { const s = this.r.score; if (this.over) return { turn: `${s[0]} : ${s[1]}`, note: this.note, keys: '<span><kbd>Space</kbd> play again</span>' }; return { turn: `${this.names[0]}\u2003${s[0]} : ${s[1]}\u2003${this.names[1]}`, note: this.time - (this.noted ?? -9) < 2 ? this.note : `First to ${H.WIN}`, keys: '<span>Move the mouse to move your mallet</span> <span>or <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span>' }; }
}
