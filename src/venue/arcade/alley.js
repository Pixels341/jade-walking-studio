// Bowling and hoops. Both are worked out on both computers; what counts (which pins stand, how many points) is said by whoever threw.
import { Vector3 as V } from 'three';
import * as B from './bowl.js';
import * as H from './hoops.js';
import { FLOOR } from './hall.js';
import { clamp, ease, Game, heading, mix, STAND } from './game.js';
import { again, PACE, pace, shot, take, TURN_TO } from './reel.js';

const { sin, cos, min, max, PI, abs, hypot } = Math, num = (x, a, b) => clamp(Number.isFinite(+x) ? +x : 0, a, b), r4 = (v) => Math.round(v * 1e4) / 1e4;
/** The best result so far on this computer. */
const record = (k, v) => { try { const o = JSON.parse(localStorage.getItem('jade-arcade') ?? '{}') ?? {}, was = Number(o[k]) || 0; if (v > was) { o[k] = v; localStorage.setItem('jade-arcade', JSON.stringify(o)); } return was; } catch { return 0; } };
const along = (L, t) => { let i = 0; while (i < L.length - 2 && t > L[i + 1][0]) i++; const a = L[i], b = L[i + 1], k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1), z = L[Math.max(0, i - 1)], y = L[Math.min(L.length - 1, i + 2)], h = b[0] - a[0]; return a.slice(1).map((p, j) => { const q = b[j + 1], m0 = (q - z[j + 1]) / max(1e-6, b[0] - z[0]) * h, m1 = (y[j + 1] - p) / max(1e-6, y[0] - a[0]) * h, k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * p + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * q + (k3 - k2) * m1; }); };

const BACK = -2.05, NEAR = -.42, LET = 1.0;     // where the bowler starts, stops, and when the ball leaves the hand
/** The bowler's body while running up: time, height of the hips, how far they are forward, lean of the hips and of the chest, and the angle of the arm from straight down. */
const BODY = [[0, .935, 0, .04, .15, 1.2], [.26, .935, 0, .10, .30, 1.0], [.46, .92, 0, .15, .42, .05], [.68, .90, 0, .35, .75, -1.0], [.80, .79, .02, .55, 1.05, -.68], [.92, .62, .04, .75, 1.25, -.10], [LET, .54, .04, .85, 1.33, .16], [1.22, .54, .04, .80, 1.20, 1.45], [1.5, .64, .03, .50, .85, 2.2], [1.9, .935, 0, .04, .12, 2.0]], END = 1.9;
/** Where the right shoulder is then, seen from the feet: up and forward. */
const shoulder = ([h, z, p, t]) => [h + .46 - .12 * p * p - .05 * t, z - .07 + .17 * p + .19 * sin(t)];
/** The ball in the bowler's hand: left, up, forward from the feet. It lies on the palm, and the palm hangs from the shoulder. */
function swing(t) { const [h, z, p, l, q] = along(BODY, t), [y, f] = shoulder([h, z, p, l]), k = ease(t / .24), s = sin(q), c = cos(q); return [mix(-.13, -.20, k), mix(1.02, y - .57 * c + .095 * s, k), mix(.30, f + .57 * s + .095 * c, k)]; }

const ROW = { 2: 'DOUBLE!', 3: 'TURKEY!' };
export class BowlGame extends Game {
  constructor(A, st, me, seed, together) { super(A, st, me, seed, together); this.title = `Bowling, lane ${st.i + 1}`; this.a = this.plan.lanes[st.i]; this.f = this.plan.foul; this.cpu = false; this.side = st.i % 2 ? 1 : -1; this.throws = seed % 4; this.open(); }
  open() { this.rolls = [[], []]; this.turn = this.together ? this.first : 0; this.lane = new B.Lane(1023, (...m) => this.noise(...m)); this.phase = 'aim'; this.x = -.10; this.angle = 0; this.spin = .5; this.charge = -1; this.rise = 1; this.t = 0; this.over = false; this.note = ''; this.wait = .5; this.end_ = null; this.top = false; this.changed = true; this.film = null; this.slow = 0; this.struck = true; this.dry = 1; this.calmly(); this.board(); this.life?.lane(this.st.i); this.hi(); }
  /** No replay, no celebration, no bars over the picture. */
  calmly() { this.rerun = null; this.soon = false; this.mood = this.did = ''; if (this.me >= 0) this.A.film(); }
  get two() { return this.together || this.cpu; }
  get my() { return this.me >= 0 && this.turn === this.me && this.phase === 'aim' && !this.over; }
  robot(side) { return this.me === 0 && !this.together && this.cpu && side === 1; }
  // ---- the ears: x and z like in bowl.js
  near(x, z, h = .15) { return this.A.lot.spot(this.a - x, this.f - z, FLOOR + h); }
  ring(name, power, x, z, o) { if (this.A.lot) this.A.lanes.play(name, power, this.near(x, z), o); }
  footfall(power) { this.ring('step', power * 2.3, this.a - this.root.a, this.f - this.root.b); }
  /** The machine puts the pins down when somebody steps up. */
  hi() { const t = performance.now(); if (this.me < 0 || t - (this.A.helloAt ?? -9e3) < 400) return; this.A.helloAt = t; this.A.lanes.prepare()?.then(() => { if (this.A.mine?.st === this.st) this.ring('set', .7, 0, 18.6); }); }
  /** Whatever the lane reports is heard: every single pin. */
  noise(w, v, x, z, slow = false) {
    if (!this.A.lot) return; const o = { late: this.lag ?? 0, ...(slow && { slow, rate: .46, echo: 1.7 }) };
    if (w === 'ball' && !this.struck && !slow) { this.struck = true; const b = this.lane.ball, k = clamp((b?.v[2] ?? 6) / 9, .4, 1); this.life?.crash(this.st.i, b?.p[0] ?? x, 18.3, k); this.shake(.30 + .45 * k); this.kick(3); this.ring('side1', .5 * k, x, z, o); }
    if (w === 'bumper') { this.sound('thud', .3 + .25 * v, this.a - x, this.f - z); return; }
    if (w === 'gutter') this.ring('gutter', .45 + .05 * v, x, z, o); else if (w === 'pit') this.ring('pit', .35 + .09 * v, x, z, o); else this.A.lanes.hit(w, v, this.near(x, z), o);
  }
  /** The ball on the wood, or in the hollow of the gutter. */
  roar(b, go, slow = false) { if (!b || b.gone || b.p[2] > 18.9 || !this.A.lot) return; const v = hypot(b.v[0], b.v[2]) / 8; this.A.lanes.set(b.gutter ? 'gutter' : 'roll', (b.gutter ? .46 : .32) * clamp(v, .3, 1.2) * (slow ? .7 : 1), this.near(b.p[0], b.p[2]), { rate: clamp(v, .4, 1.25) * (slow ? .40 : mix(.5, 1, go)), id: this.st.i }); }
  board() { this.show.scoreLane(this.st.i, { names: [this.names[0], this.two ? this.names[1] : null], rolls: this.rolls, turn: this.turn, note: this.over || this.phase !== 'aim' ? this.note : '', ...(this.film && this.time - this.film.at < 3.9 && { film: { what: this.film.what, text: this.film.text, t: Math.floor((this.time - this.film.at) * 15) / 15 } }) }); }

  // ---- the hands
  move(dx, dy) { if (!this.my || this.charge >= 0) return; this.angle = clamp(this.angle - dx * .00006 * (this.on('ShiftLeft', 'ShiftRight') ? .3 : 1), -.05, .05); this.changed = true; }
  down() { if (this.phase === 'clear' && (this.rerun || this.soon || this.mood)) { if (this.rerun) this.rerun.t = 99; else { if (this.mood && !this.soon) this.past = true; this.soon = false; this.mood = ''; } return; } if (this.over) { if (this.phase === 'aim') this.A.again(); return; } if (this.my && !this.wait) { this.charge = 0; this.rise = 1; } }
  up(cancel) { if (this.charge < 0) return; const p = this.charge; this.charge = -1; if (cancel || p < .04) return; this.roll({ x: this.x, angle: this.sway, speed: (5.4 + 4.0 * p) * this.light, spin: this.spin }); }
  /** A light ball is faster. */
  get light() { return 1 + (14 - this.A.service.ball.weight) * .012; }
  look() { this.top = !this.top; }
  tap(k) { if (k === 'KeyC' && this.me === 0 && !this.together && !this.rolls[0].length && this.phase === 'aim') { this.cpu = !this.cpu; this.send({ k: 'cpu', on: this.cpu ? 1 : 0 }); this.board(); } }
  /** While you hold the button the aim drifts a little: do not wait too long. */
  get sway() { return this.angle + (this.charge > 0 ? .0055 * sin((this.held ?? 0) * 3.4) : 0); }
  roll(o, tell = true) {
    if (tell) o = { x: r4(o.x), angle: o.angle, speed: r4(o.speed), spin: r4(o.spin), ...(!this.robot(this.turn) && this.A.service.throwing()), b: this.A.service.bumpers ? 1 : 0 }; this.calmly(); this.o = o; this.x = o.x; this.angle = o.angle; this.phase = 'run'; this.t = this.robot(this.turn) ? LET : 0; this.end_ = null; this.before = this.lane.standing; this.struck = this.slid = this.past = false; this.slow = 0; this.film = null; this.thrower = this.turn; this.take = take(++this.throws, this.A.lens.still);
    if (!this.robot(this.turn)) this.life?.take(this.st.i); this.show.dress(this.st.i, o.c ?? -1); this.show.laneAim(this.st.i, null); if (tell) this.send({ k: 'throw', o, m: this.before });
  }
  heard(m) {
    if (m.k === 'aim' && this.phase === 'aim') { this.x = num(m.x, -.45, .45); this.angle = num(m.a, -.06, .06); this.spin = num(m.s, -1, 1); }
    else if (m.k === 'throw' && m.o) { const s = num(m.m, 0, 1023) | 0; if (this.phase === 'roll' || this.phase === 'run') this.finish(this.end_ ?? this.lane.standing); if (this.phase === 'clear' || this.lane.standing !== s) this.lane.set(s); this.phase = 'aim'; this.roll({ x: num(m.o.x, -.5, .5), angle: num(m.o.angle, -.08, .08), speed: num(m.o.speed, 4, 9.5), spin: num(m.o.spin, -1, 1), w: num(m.o.w ?? 14, 8, 16), c: num(m.o.c ?? -1, -1, 5) | 0, b: m.o.b ? 1 : 0 }, false); }
    else if (m.k === 'end') this.end_ = num(m.m, 0, 1023) | 0; else if (m.k === 'cpu') { this.cpu = !!m.on; this.board(); }
  }
  snapshot() { return { r: this.rolls, t: this.turn, c: this.cpu ? 1 : 0, m: this.lane.standing }; }
  restore(o) { const L = (x) => (Array.isArray(x) ? x.slice(0, 21).map((v) => num(v, 0, 10) | 0) : []); this.rolls = [L(o?.r?.[0]), L(o?.r?.[1])]; this.turn = o?.t ? 1 : 0; this.cpu = !!o?.c; this.lane.set(num(o?.m ?? 1023, 0, 1023) | 0); this.board(); }

  // ---- what happens
  update(dt) {
    this.time += dt; this.wait = max(0, this.wait - dt); const i = this.st.i, L = this.lane, s = this.show; let ball = null, o = {}; if (this.film) { if (this.time - this.film.at > 4) this.film = null; this.board(); } this.life?.lane(i, this.phase === 'roll' && L.ball && !L.ball.gone && L.ball.p[2] < 17.6 ? L.ball.p[2] : -9);
    if (this.phase === 'aim' && !this.over) {
      if (this.my) this.steer(dt); else if (this.robot(this.turn) && !this.wait) { this.roll(B.throwBall(L.standing)); return; } if (!this.robot(this.turn) && !(this.wait > .3)) { ball = this.inHand(0); this.life?.take(i); }
      if (this.my) { s.dress(i, this.A.service.ball.look); s.laneAim(i, this.wait ? null : { x: this.x, angle: this.sway, speed: (5.4 + 4 * (this.charge > 0 ? this.charge : .62)) * this.light, spin: this.spin, b: this.A.service.bumpers ? 1 : 0 }); } }
    else if (this.phase === 'run') {
      this.t += dt; if (!this.slid && this.t > .60 && !this.robot(this.turn)) { this.slid = true; this.ring('slide', 1, this.x + .1, NEAR); }
      if (this.t < LET) { if (!this.robot(this.turn)) ball = this.inHand(this.t); } else { L.roll(this.o); this.phase = 'roll'; this.bit = 0; this.late = 0; this.ring('land', .50 + .05 * this.o.speed, this.o.x, .3); this.shake(.10); } }
    else if (this.phase === 'roll') {
      this.t += dt; const b = L.ball, live = b && !b.gone; if (this.slow) this.slow += dt; else if (live && b.p[2] > TURN_TO) { this.slow = dt; this.dry = Math.sign(b.p[0]) || 1; } const go = this.me >= 0 && !this.A.lens.still && live && !b.gutter && this.before && abs(b.p[0]) < .5 ? pace(b.p[2], L.hit) : 1; this.roar(b, go); this.run(L, dt, go);
      if (L.done || (L.hit && !L.standing && (b.gone || b.p[2] > B.DECK) && L.time > L.hit + 1.35)) { if (this.rules(this.turn)) { const m = L.standing; this.send({ k: 'end', m }); this.finish(m); } else if (this.end_ !== null || (this.late += dt) > 4) this.finish(this.end_ ?? L.standing); } }
    else if (this.phase === 'clear') {
      if (!L.done) this.run(L, dt, 1); if (this.soon && this.t > .95) this.replay(); if (this.rerun) { this.rewatch(dt); return; }
      this.t += dt; const t = this.t - (this.soon ? 9 : .7), all = this.next === 1023; if (this.t < .9) this.A.lanes.set('under', .24, this.near(this.side * .95, mix(15, -2, this.t / .9), .1), { id: i }); if (t > 0) { const y = t < .30 ? mix(1.4, .16, ease(t / .30)) : t > 1.25 ? mix(.16, 1.4, ease((t - 1.25) / .3)) : .16, z = mix(17.95, 19.62, t < .85 ? ease((t - .30) / .55) : 1 - ease((t - .85) / .4)); o = { bar: { y, z }, all, lift: all ? 0 : .5 * ease(t / .28) }; if (t < 1.75) this.A.lanes.set('machine', .42, this.near(0, 18.8, .8), { rate: t > 1 ? 1.1 : 1, id: i });
        if (!this.swept && t > .24) { this.swept = 1; this.ring('bar', .9, 0, 17.95); if (L.pins.some((p) => !p.gone && !p.standing)) this.ring('tumble', .8, 0, 19, { late: .12 }); if (this.life?.bring(i)) { this.ring('lift', .9, this.side * .95, -2.4); this.ring('clack', .55, this.side * .95, -2.5, { late: .62 }); } }
        if (t > .85) { if (this.swept < 2) { this.swept = 2; L.set(this.next); this.ring('set', 1, 0, 18.7, { late: .30 }); } o.all = false; o.lift = (all ? 1.0 : .5) * (1 - ease((t - 1.0) / .7)); } }
      if (t > (this.mood ? 2.05 : 1.75)) { this.phase = 'aim'; this.t = 0; this.wait = this.robot(this.turn) ? .9 : this.did && this.thrower !== this.turn ? .85 : .35; this.changed = true; const filmed = this.mood; this.mood = this.did = ''; o = {}; this.board(); if (filmed && this.thrower === this.me) this.stand(true); } }   // at the cut everybody is in place already
    if (this.phase === 'roll' && this.t < LET + .16 && L.ball) { const k = clamp((this.t - LET) / .16, 0, 1), [x, y, z] = L.ball.p; ball = [x, y + (this.robot(this.turn) ? 0 : (swing(LET - .001)[1] - B.BALL) * (1 - k * k)), z]; }
    s.setLane(i, L, { ...o, ball: ball && { p: ball, q: L.ball?.q ?? null } });
  }
  /** The lane goes on by dt; go: how fast time passes. Every sound gets its own moment within the picture. */
  run(L, dt, go) { let left = min(dt, .05) * go + this.bit, n = 0; while (left >= B.STEP) { this.lag = n++ * B.STEP / go; if (!L.step()) break; left -= B.STEP; } this.lag = 0; this.bit = left % B.STEP; }
  /** The same throw once more, from another side and slowly: the lane is worked out again, so it falls exactly the same way. */
  replay() {
    this.soon = false; let on = false; const l = new B.Lane(this.before, (w, v, x, z) => { if (on) this.noise(w, v, x, z, true); }), hit = this.lane.hit; l.roll(this.o); while (l.time < hit - .25 && l.step()); on = true;
    this.bit = 0; this.rerun = { l, hit, t: 0, shot: again(this.throws, this.take.hit) }; this.cut = true; this.A.film('REPLAY'); this.A.big.replaceChildren(); this.ring('whoosh', .9, 0, 17, { echo: .4 });
  }
  rewatch(dt) {
    const r = this.rerun, l = r.l, after = l.time - r.hit, go = mix(PACE, .55, ease((after - .25) / .5)); r.t += dt; this.roar(l.ball, go, true); this.run(l, dt, go); this.show.setLane(this.st.i, l, {});
    if (after > .70 || r.t > 3.6 || l.done) { this.rerun = null; this.bit = 0; this.t = .7; this.cut = true; if (r.t > 90) { this.mood = ''; this.past = true; this.cut = false; } this.A.film(); }
  }
  /** Where the person who threw is, for the camera: to the right and forward from the line; null for the computer. */
  star() { const d = this.d, L = this.A.lot; if (this.thrower === this.me && this.root) return { x: this.root.a - this.a, z: this.f - this.root.b }; if (!this.together || !d.remote || !L) return null; const h = d.remote.spot('head') ?? d.remote.root.position, x = L.a(h.z) - this.a, z = this.f - L.b(h.x); return abs(x) < 1.2 && z > -4.5 && z < .8 ? { x, z } : null; }
  steer(dt) {
    const f = this.on('ShiftLeft', 'ShiftRight') ? .3 : 1, a = this.on('KeyA') - this.on('KeyD'), c = this.on('ArrowLeft') - this.on('ArrowRight'); if (a && this.charge < 0) { this.x = clamp(this.x + a * dt * .42 * f, -.42, .42); this.changed = true; } if (c && this.charge < 0) { this.spin = clamp(this.spin + c * dt * 1.1, -1, 1); this.changed = true; }
    if (this.charge >= 0) { this.held = (this.charge ? this.held : 0) + dt; this.charge += this.rise * dt * .80; if (this.charge >= 1) { this.charge = 1; this.rise = -1; } else if (this.charge <= 0) { this.charge = .001; this.rise = 1; } } else this.held = 0; this.due = (this.due ?? 0) - dt; if (this.changed && this.due <= 0) { this.due = .08; this.changed = false; this.send({ k: 'aim', x: r4(this.x), a: r4(this.angle), s: r4(this.spin) }); }
  }
  finish(after) {
    const who = this.turn, R = this.rolls[who], was = B.sheet(R), n = max(0, B.count(this.before) - B.count(after)), full = this.before === 1023; R.push(n); const S = B.sheet(R), f = was.frame; this.next = B.next(R, after); this.lane.ball && (this.lane.ball.gone = true); if (B.count(this.lane.standing ^ after)) this.lane.pins.forEach((p, i) => { if (!(after >> i & 1) && p.standing) p.gone = true; });
    const strike = full && n === 10, spare = !strike && after === 0, name = this.two || this.me < 0 ? `${this.names[who]}: ` : ''; this.note = name + (strike ? 'STRIKE!' : spare ? 'SPARE!' : n === 0 ? (this.lane.ball?.gutter ? 'Gutter ball' : 'No pins') : `${n} pin${n > 1 ? 's' : ''}`); const gutter = !n && !!this.lane.ball?.gutter, row = strike ? this.row(R) : 0, what = strike ? 'strike' : spare ? 'spare' : gutter ? 'gutter' : ''; if (what) { const text = strike ? (row > 3 ? `${row} IN A ROW!` : ROW[row] ?? 'STRIKE!') : spare ? 'SPARE!' : 'GUTTER'; this.film = { what, text, at: this.time }; this.life?.party(this.st.i, what); this.pop(gutter ? 'Gutter ball' : text, strike ? '#ff4fa3' : spare ? '#39d7ff' : '#8f8cff', gutter); if (gutter) this.sound('aww', .22, this.a, this.f - 6); else { this.ring(strike ? 'cheers' : 'clap', strike ? 2.1 : 1.7, 0, -4, { late: .2, echo: 1.2 }); setTimeout(() => { if (this.show) this.sound(strike ? 'bowlstrike' : 'bowlspare', .30, this.a, this.f - 8); }, 380); } if (strike) this.kick(3); } else if (n) this.pop(n === 9 ? 'So close! 9 pins' : `${n} pin${n > 1 ? 's' : ''}`, '#ffe27a', true);
    if (this.two && S.frames[f]?.full && !B.sheet(this.rolls[1 - who]).over) { this.turn = 1 - who; this.next = 1023; } else if (S.over && this.two && !B.sheet(this.rolls[1 - who]).over) this.turn = 1 - who;
    if (B.sheet(this.rolls[0]).over && (!this.two || B.sheet(this.rolls[1]).over)) { this.over = true; this.next = 1023; const a = B.sheet(this.rolls[0]).total, b = B.sheet(this.rolls[1]).total; if (this.two) this.note = a === b ? `A tie, ${a} each!` : `${this.names[a > b ? 0 : 1]} wins ${max(a, b)} to ${min(a, b)}!`; else { const best = this.me >= 0 ? record('bowl', a) : 0; this.note = a > best && best ? `${a} points, a new record!` : `${a} points${best ? `. Record ${max(a, best)}` : ''}`; } if (this.two && this.me >= 0) record('bowl', this.me ? b : a); this.sound('win', .45, this.a, this.f); this.ring('cheers', 2.1, 0, -4, { late: .4, echo: 1.2 }); this.life?.spark.confetti(this.a, FLOOR + 2.6, this.f + .6, 110, 1.1, 1.2); }
    this.phase = 'clear'; this.t = 0; this.swept = 0; this.did = what; if (this.me >= 0 && !this.A.lens.still) { this.soon = (strike || spare) && !!this.lane.hit; this.mood = this.star() ? what : ''; } this.board();
  }
  /** Strikes one after the other, the last one counted. */
  row(R) { let n = 0; for (let k = R.length - 1; k >= 0 && R[k] === 10; k--) n++; return n; }
  end() { this.calmly(); this.show?.laneAim(this.st.i, null); this.life?.lane(this.st.i, -9, false); while (this.life?.bring(this.st.i)); }
  idle() { this.show?.setLane(this.st.i, new B.Lane()); this.show?.scoreLane(this.st.i, null); }

  // ---- the body
  /** How far the feet are from the line at a moment of the run-up. */
  feet(t) { return mix(BACK, NEAR, t < .2 ? t * t / .4 / .86 : min(1, (t - .1) / .86)); }
  /** The ball in the hand, on the lane's own axes. */
  inHand(t) { const [x, y, z] = swing(t), k = ease((t - .90) / .10); return [this.x + (x + .19) * (1 - k), y, mix(this.feet(t) + z, .05, k)]; }
  get acting() { return this.me >= 0 && this.turn === this.me && !this.over ? true : this.me >= 0 && this.phase !== 'aim' && this.thrower === this.me; }
  stand(quick) { this.place(1, quick); }
  place(dt, quick) {
    const front = heading(0, -1), run = this.phase === 'run' || (this.phase === 'roll' && this.t < END); if (this.acting && this.thrower === this.me && run && this.root) { const r = this.root, b = this.f - this.feet(this.t); r.a = this.a - this.x - .19; r.b = b; r.yaw = front; r.da = 0; r.db = -1; const go = this.t < .74 ? 1 : max(0, 1 - (this.t - .74) / .14); r.go += (go - r.go) * min(1, dt * 14); r.step += dt * 10.5 * (this.t < .8 ? 1 : 0); if (this.t < .8) this.tread(.42); this.put(); return; }
    if (this.phase === 'clear' && this.thrower === this.me && this.mood && this.root) { this.walk(dt, this.root.a, this.root.b, front, { quick }); return; }
    // whoever is next waits until the other one has been filmed, and does not walk through the picture
    const patient = this.phase === 'clear' && this.did && this.thrower !== this.me;
    if (this.acting && !patient && (this.phase === 'aim' || this.phase === 'clear')) { this.walk(dt, this.a - this.x - .19, this.f - BACK, front, { quick, speed: 1.9 }); return; } if (this.acting && !patient) { this.walk(dt, this.a - this.x - .19, this.f + .75, front, { quick }); return; } this.walk(dt, this.a + (this.me ? .42 : -.42), this.f + 3.95, front, { quick });
  }
  pose(dt, body, status, live) {
    this.place(dt, false); const r = this.root, t = this.t, mineRun = this.thrower === this.me && (this.phase === 'run' || (this.phase === 'roll' && t < END)), ball = this.lane.ball, look = ball && !ball.gone ? [this.a - ball.p[0], FLOOR + .1, this.f - ball.p[2]] : [this.a, FLOOR + .25, this.f - 18.5];
    if (!this.acting || (!mineRun && this.phase !== 'aim' && !(this.phase === 'clear' && t > (this.mood ? 2.7 : 1.9)))) { const o = this.rest(...look); if (this.phase === 'clear' && this.did && this.thrower === this.me) this.feel(o); this.body(dt, o, body, status, live); return; }
    const T = mineRun ? t : 0, [h, hz, pel, tor] = along(BODY, T), w = ease((T - .70) / .24) * (1 - ease((T - 1.45) / .42)), n = ease(T / .24), P0 = T < LET ? new V(...swing(T)) : null, bone = this.d.stage.avatar?.bones.get('rightUpperArm')?.node, sh = bone ? this.d.walk.root.worldToLocal(bone.getWorldPosition(new V())) : new V(-.18, ...shoulder([h, hz, pel, tor])), q = along(BODY, T)[4], out = 1 - ease((T - 1.45) / .42); if (P0 && T > .88) { const g = this.inHand(T); P0.x = g[0] - this.x - .19; }
    const far = P0 ? P0.clone().sub(sh).normalize() : new V(-.05, -cos(q), sin(q)).normalize(), dir = new V(0, 0, 1).lerp(far, n).normalize(), up = new V(0, dir.z, -dir.y).normalize(), p = P0 ? P0.clone().addScaledVector(up, -.095).addScaledVector(dir, -.03) : sh.clone().addScaledVector(dir, .53);
    const left = T < .3 ? { p: P0.clone().add(new V(.115 + .3 * ease(T / .3), -.035, 0)), along: new V(-.25, -.05, 1).normalize(), thumb: new V(-.3, .95, 0).normalize(), curl: .20 } : { p: sh.clone().add(new V(.36 + .46, mix(-.28, .02, w), mix(-.05, -.22, w))), along: new V(.92, -.05, -.1).normalize(), thumb: new V(-.1, .5, .8).normalize(), curl: .1 };
    this.body(dt, { hips: [.02 * w, h, hz], pelvis: [pel, -.10 * w, 0], torso: [tor, .10 * w - .22 * sin(clamp((T - .45) / .4, 0, 1) * PI), .16 * w], neck: [mix(.12, .62, w), 0, 0], head: [mix(.14, .10, w), 0, 0], left: [mix(.09, .06, w), 0, mix(.03, .36, w), 0, .05], right: [mix(-.10, .12, w), .03 * w, mix(-.04, -.68, w), .80 * w, mix(-.10, .10, w)], l: out > .02 ? left : null, r: out > .02 ? { p, along: dir, thumb: new V(-1, .02, 0).normalize(), curl: P0 ? .30 : .15 } : null }, body, status, live);
  }
  /** Joy or not: both arms up and a little hop after a strike, a fist for a spare, a shake of the head for the gutter. */
  feel(o) {
    const t = this.rerun || this.soon ? min(this.t, .9) : this.mood ? this.t - .25 : this.t, k = ease(t / .45) * (1 - ease((t - 1.75) / .4)), T = this.time, hand = (x, y, z, s, curl) => ({ p: new V(x, y, z), along: new V(-.1 * s, 1, .1).normalize(), thumb: new V(.45 * s, 0, -.9).normalize(), curl });   // fists: the palms look inwards
    if (this.did === 'strike') { const hop = abs(sin(T * 7.2)) * k, w = sin(T * 14.4) * .025 * k; o.hips = [0, STAND - .055 * (1 - hop) * k, 0]; o.torso = [-.06 * k, .10 * sin(T * 3.6) * k, 0]; o.head = [-.10 * k, 0, 0]; o.l = hand(mix(.24, .33, k), mix(.95, 1.70 + w, k), mix(.10, .16, k), 1, 2.1); o.r = hand(-mix(.24, .33, k), mix(.95, 1.70 - w, k), mix(.10, .16, k), -1, 2.1); }
    else if (this.did === 'spare') { const pump = sin(clamp((t - .35) / .30, 0, 1) * PI) + .6 * sin(clamp((t - .85) / .30, 0, 1) * PI); o.torso = [.06 * k + .05 * pump, -.12 * k, 0]; o.head = [.02, 0, 0]; o.r = hand(-.25, mix(.95, 1.30, k) - .17 * pump, mix(.10, .27, k) - .05 * pump, -1, 2.1); }
    else { o.torso = [.12 * k, 0, 0]; o.neck = [.16 * k, 0, 0]; o.head = [.24 * k, .34 * sin(t * 6.4) * k, 0]; }
  }
  /** What is sharp in a film scene: the bowler, the ball, and at the end the pins. Null: whatever the camera looks at. */
  sharp() {
    if (this.facing) return null; const S = (x, h, z) => this.spot(this.a + x, FLOOR + h, this.f - z), b = (this.rerun?.l ?? this.lane).ball; if (!this.rerun && this.phase === 'run') return S(-this.x - .1, 1, this.feet(min(this.t, END))); return b && !b.gone ? S(-b.p[0], .11, min(b.p[2], 18.4)) : S(0, .2, 18.6);
  }
  /** To the face and away from it there is a cut: the camera would have to turn half round the hall. */
  view() { const o = this.frame(), near = o.kind === 'face'; if (near !== !!this.facing) { this.facing = near; o.cut = true; } return o; }
  frame() {
    const L = this.lane, b = L.ball, S = (x, h, z) => this.spot(this.a + x, FLOOR + h, this.f - z), T = this.t;
    const R = this.rerun, B0 = (R?.l ?? L).ball, foot = (this.mood && this.star()) || { x: -this.x - .19, z: this.feet(min(T, END)) }, z = this.lastZ = B0 && !B0.gone ? B0.p[2] : this.lastZ ?? 14.6;
    const film = (n) => { if (this.shotName !== n) { this.shotName = n; this.shotAt = this.time; } const o = shot(n, { side: this.side, room: this.st.i === 1 || this.st.i === 2, s: this.dry, x: B0 ? -B0.p[0] : 0, z, px: foot.x, pz: foot.z, aim: -this.x, q: max(0, this.charge), t: this.time - this.shotAt }), cut = this.cut; this.cut = false; return { ...o, p: S(...o.p), t: S(...o.t), ...(cut && { cut }) }; };
    if (R) return film(R.shot);
    if (this.phase === 'roll' && b) { if (!this.slow) return film(this.take.ball); if (this.take.ball === 'lead' && this.shotName === 'lead') this.cut = true; return film(this.take.hit); }
    if (this.phase === 'clear' && this.mood && !this.soon && T > (this.did === 'gutter' ? .45 : .69)) return film('face');
    if (this.phase === 'clear' && T < 1.9 && !this.past) return film(this.take?.hit ?? 'beside');
    if (this.over) { const y = this.time * .13; return { kind: 'over', p: S(1.1 * sin(y), 1.95, -4.6), t: S(0, 2.55, 1.2), fov: 45, quick: 2.5, soft: 1.8 }; }
    if (this.top || (!this.my && this.phase === 'aim')) return { kind: this.top ? 'top' : 'watch', p: S(this.top ? 0 : .9 + .10 * sin(this.time * .4), this.top ? 2.25 : 1.75, this.top ? -2.6 : -5.4), t: S(0, this.top ? .2 : .55, this.top ? 12 : 6), fov: this.top ? 46 : 48, body: !this.top, quick: 3, soft: 2.4, blend: 1.3 };
    // a look at the pins before the first throw, then back over the lane to the bowler
    if (!this.rolls[0].length && !this.rolls[1].length && this.phase === 'aim' && this.opening(2.6)) return film('intro');
    return film(this.phase === 'run' ? this.take.run : 'aim');
  }
  words() {
    const S = (k) => B.sheet(this.rolls[k]), mine = this.turn === this.me; if (this.over && this.phase === 'aim') return { turn: '', note: this.note, keys: '<span><kbd>Space</kbd> play again</span>' }; const f = S(this.turn).frame + 1;
    return { turn: this.two ? `${this.names[0]}\u2003${S(0).total} : ${S(1).total}\u2003${this.names[1]}` : `Frame ${min(10, f)} · ${S(0).total}`, note: this.phase !== 'aim' ? (this.phase === 'clear' ? this.note : this.phase === 'roll' && this.o ? `${(this.o.speed * 2.23694).toFixed(1)} mph` : '') : this.two ? (mine ? `Your turn, frame ${min(10, f)}` : `${this.names[this.turn]}’s turn`) : '', meter: this.my ? { at: max(0, this.charge), best: [.50, .72] } : null, spin: this.my ? [this.spin, 0] : null,
      keys: this.my ? `<span><kbd>A</kbd> <kbd>D</kbd> step aside</span> <span>Mouse aims</span> <span><kbd>←</kbd> <kbd>→</kbd> curve</span> <span>Hold the button for power, let go to throw</span> <span><kbd>V</kbd> camera</span>${this.me === 0 && !this.together && !this.rolls[0].length ? ` <span><kbd>C</kbd> ${this.cpu ? 'play alone' : 'play the computer'}</span>` : ''}` : this.rerun ? '<span><kbd>Space</kbd> skip</span>' : '' };
  }
}

const OFF = -.30;       // the player's feet in front of the machine
export class HoopsGame extends Game {
  constructor(A, st, me, seed, together) { super(A, st, me, seed, together); this.title = 'Hoops'; if (together) this.mach = me; else if (me === 0) { const L = A.lot, b = L.b(this.d.walk.root.position.x); this.mach = abs(b - this.plan.hoops[1][1]) < abs(b - this.plan.hoops[0][1]) ? 1 : 0; } else this.mach = 0; this.open(); }
  open() { this.r = [0, 1].map((k) => new H.Round((w, p) => { this.sound({ rim: 'hooprim', backboard: 'hoopboard', swish: 'hoopswish', bounce: 'hoopbounce', cold: 'hoopcold' }[w], p * .9, this.plan.hoops[k][0] + 2.2, this.plan.hoops[k][1]); if (w === 'rim' || w === 'backboard') { this.life?.rimHit(k, p); if (k === this.mach) this.shake(.08 + .16 * p); } })); this.lead = 0; this.hello(['cabcoin', .5, ...this.plan.hoops[this.mach]]); this.wait = 3.4; this.charge = -1; this.rise = 1; this.side = 0; this.throwT = 9; this.over = false; this.note = ''; this.sent = 0; }
  get R() { return this.r[this.mach]; }
  /** Which machines are in use. */
  uses(k) { return this.together || k === this.mach; }
  move(dx) { if (this.over) return; this.side = clamp(this.side - dx * .0006, -.24, .24); }
  down() { if (this.over) { if (this.time - this.ended > 1) this.A.again(); return; } if (this.wait <= 0 && this.R.left > 0) { this.charge = 0; this.rise = 1; } }
  up(cancel) { if (this.charge < 0) return; const p = this.charge; this.charge = -1; if (cancel || p < .08 || this.R.ready < 1) return; const o = { side: this.side, power: p, x: 0 }; if (this.R.throw(o)) { this.throwT = 0; this.sound('hoopthrow', .5, ...this.plan.hoops[this.mach]); this.send({ k: 'throw', i: this.mach, o: { side: r4(o.side), power: r4(p) } }); } }
  heard(m) { const k = this.together ? 1 - this.me : m.i ? 1 : 0; if (!this.together) this.mach = k; const r = this.r[k]; if (m.k === 'throw' && m.o) { r.ready = max(1, r.ready); r.throw({ side: num(m.o.side, -.3, .3), power: num(m.o.power, 0, 1) }); } else if (m.k === 's') { const was = r.score; r.score = num(m.s, 0, 9999) | 0; r.streak = num(m.n, 0, 999) | 0; if (r.score > was) this.scored(k, r.streak, r.score - was > 2, false); if (!this.together) { r.left = num(m.l, 0, H.TIME); this.wait = 0; } if (m.o) r.final = true; } }
  update(dt) {
    this.time += dt; this.throwT += dt; if (this.wait > 0) { const was = Math.ceil(this.wait); this.wait -= dt; const n = Math.ceil(this.wait); if (n !== was && n < 3) this.sound(n > 0 ? 'beep' : 'go', .5, ...this.plan.hoops[this.mach]); }
    if (this.charge >= 0) { this.charge += this.rise * dt * 1.05; if (this.charge >= 1) { this.charge = 1; this.rise = -1; } else if (this.charge <= 0) { this.charge = .001; this.rise = 1; } } if (this.on('KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight')) this.side = clamp(this.side + (this.on('KeyA', 'ArrowLeft') - this.on('KeyD', 'ArrowRight')) * dt * .22, -.24, .24);
    for (const k of [0, 1]) {
      if (!this.uses(k)) { this.show.setHoop(k, null, dt); this.show.scoreHoop(k, null); continue; } const r = this.r[k], own = this.me >= 0 && k === this.mach; if (this.wait <= 0) r.step(dt, own); if (own && r.left <= 0 && !r.rang) { r.rang = true; this.sound('hoopbuzz', .7, ...this.plan.hoops[k]); } if (own && !r.warm && r.hot && r.left > 0 && this.wait <= 0) { r.warm = true; this.sound('hoophot', .7, ...this.plan.hoops[k]); this.pop('TRIPLE TIME!', '#ffd23d'); } if (own && r.left > 0 && r.left < 5.02) { const n = Math.ceil(r.left); if (n !== r.beat) { r.beat = n; this.sound('beep', .30, ...this.plan.hoops[k]); } } if (r.made) { r.made = false; this.scored(k, r.streak, r.hot, r.clean); this.send({ k: 's', i: k, s: r.score, l: r4(r.left), n: r.streak }); } if (r.streak > 2) for (const b of r.balls) if (!b.in && b.t > .04) this.life?.flame(k, b.p); if (own && r.over && !r.told) { r.told = r.final = true; this.send({ k: 's', i: k, s: r.score, l: 0, o: 1 }); }
      this.show.setHoop(k, r, dt, own && r.ready >= 1 && this.throwT > .30 ? this.ball() : null); this.show.scoreHoop(k, { name: this.names[this.together ? k : 0], score: r.score, left: Math.ceil(r.left), blink: r.hot && r.left > 0 && r.left * 2 % 2 < 1 ? 1 : 0, row: r.streak > 2 ? r.streak : 0, note: this.wait > 0 && this.me >= 0 ? (this.wait > 3 ? 'READY' : String(Math.ceil(this.wait))) : r.over ? `${r.score} POINTS` : '' }); }
    const done = this.me >= 0 && this.R.over && (!this.together || this.r[1 - this.mach].final || this.r[1 - this.mach].over && (this.late = (this.late ?? 0) + dt) > 3); if (done && !this.over) { this.over = true; this.ended = this.time; this.late = 0; const a = this.R.score, b = this.r[1 - this.mach].score, was = record('hoops', a); this.note = this.together ? (a === b ? `A tie, ${a} each!` : a > b ? `You win ${a} to ${b}!` : `${this.names[1 - this.me]} wins ${b} to ${a}.`) : a > was && was ? `${a} points, a new record!` : `${a} points${was ? `. Record ${max(a, was)}` : ''}`; this.sound(!this.together || a >= b ? 'win' : 'lap', .6, ...this.plan.hoops[this.mach]); if (!this.together || a >= b) { this.life?.cheer(this.mach); this.sound('cheer', .7, ...this.plan.hoops[this.mach]); } this.pop(this.together ? (a === b ? 'A TIE!' : a > b ? 'YOU WIN!' : `${this.names[1 - this.me]} wins`) : a > was && was ? 'NEW RECORD!' : `${a} POINTS`, '#ffd23d'); }
  }
  /** A basket on machine k: the net, the light, and what the player hears for several in a row. */
  scored(k, row, hot, clean) {
    this.life?.basket(k, row, hot); this.sound(row > 1 ? `streak${min(6, row)}` : 'hoopscore', row > 1 ? .45 : .35, ...this.plan.hoops[k]); if (k !== this.mach || this.me < 0) return; this.kick(2.2); const c = row > 2 ? '#ff7a2a' : hot ? '#ffd23d' : '#7dff9a'; this.pop(`+${hot ? 3 : 2}`, c, true);
    if (row === 3) { this.pop('ON FIRE!', '#ff6a1a'); this.sound('cheer', .5, ...this.plan.hoops[k]); } else if (row > 3 && row % 3 === 0) this.pop(`${row} IN A ROW!`, '#ff6a1a'); else if (clean && row < 3) this.pop('SWISH!', c);
  }
  /** The ball in the hands, on the machine's axes. */
  ball() { const k = this.charge >= 0 ? ease(.35 + this.charge * 2) : ease((this.throwT - .30) * 4) * .35; return [0, mix(1.28, 1.60, k), OFF + mix(.34, .27, k)]; }
  end() {} idle() { for (const k of [0, 1]) { this.show?.setHoop(k, null, 0); this.show?.scoreHoop(k, null); } }
  stand(quick) { this.place(1, quick); }
  place(dt, quick) { const [a, b] = this.plan.hoops[this.mach]; this.walk(dt, a + OFF, b, heading(1, 0), { quick }); }
  out() { const [a, b] = this.plan.hoops[this.mach]; return [a + OFF - .35, b, heading(1, 0)]; }
  pose(dt, body, status, live) {
    this.place(dt, false); const c = this.charge >= 0 ? ease(this.charge * 2.5) : 0, t = this.throwT, go = t < .42, q = go ? ease(t / .16) * (1 - ease((t - .24) / .18)) : 0, b = this.R.ready >= 1 || go || this.charge >= 0 ? new V(0, this.ball()[1], this.ball()[2] - OFF) : null, bend = .07 * c - .02 * q; if (b && go) b.set(0, mix(1.60, 1.90, q), mix(.27, .46, q)); const gap = .095 + .05 * q;
    const o = { hips: [0, STAND - bend, -.02 * c], pelvis: [.05 * c, 0, 0], torso: [.04 + .10 * c - .06 * q, 0, 0], neck: [-.08, 0, 0], head: [-.22, 0, 0], left: [.12, 0, .07], right: [-.12, 0, -.06], l: b && { p: b.clone().add(new V(gap, -.015, -.03)), along: new V(-.12, .92, .30 + .5 * q).normalize(), thumb: new V(-.75, .05, -.6).normalize(), curl: .18 }, r: b && { p: b.clone().add(new V(-gap * .8, -.045, -.05)), along: new V(.12, .88, .30 + .7 * q).normalize(), thumb: new V(.8, .05, -.5).normalize(), curl: .18 } }; this.body(dt, o, body, status, live);
  }
  view() {
    const [a, b] = this.plan.hoops[this.mach], T = this.time, q = max(0, this.charge); if (this.over && T - this.ended > .9) return { kind: 'over', p: this.spot(a - 1.75, FLOOR + 1.95, b + .55 + .25 * sin(T * .3)), t: this.spot(a + 2.0, FLOOR + 2.35, b), fov: 52, quick: 3, soft: 2 };
    if (this.wait > 1.5) return { kind: 'intro', p: this.spot(a + .55, FLOOR + 1.72, b + .10), t: this.spot(a + 2.25, FLOOR + 2.35, b), fov: 52, head: false, quick: 4, soft: 2.8 };
    // the eyes go up with the ball and come down again
    let up = 0; for (const o of this.R.balls) if (!o.in && o.t > .06 && o.p[2] < H.RIM.z) up = max(up, clamp((o.p[1] - 1.75) * .22, 0, .24)); return { kind: 'play', p: this.spot(a + OFF - .16 - .05 * q, FLOOR + 1.93 - .03 * q, b), t: this.spot(a + 2.2, FLOOR + 1.90 + up, b - this.side * .8), fov: 57 - 4 * q, head: false, quick: 9, soft: 3.4, blend: .9 };
  }
  words() { const o = this.r[1 - this.mach]; if (this.over) return { turn: '', note: this.note, keys: '<span><kbd>Space</kbd> play again</span>' }; return { turn: this.together ? `You\u2003${this.R.score} : ${o.score}\u2003${this.names[1 - this.me]}` : `${this.R.score} points`, note: this.wait > 0 ? 'Get ready!' : this.R.left <= 0 ? 'Time is up!' : this.R.hot ? 'Every basket counts three!' : '', meter: { at: max(0, this.charge), best: [H.PERFECT - .035, H.PERFECT + .035] }, keys: '<span>Mouse aims</span> <span>Hold the button for power, let go to throw</span>' }; }
}
