// The upright machines: one screen for one or two. With two, both computers play the same game in step; only the keys go over the line.
import { Vector3 as V } from 'three';
import { DOWN, FIRE, gameById, LEFT, RATE, RIGHT, Step2, UP } from './cabinets.js';
import { Fx } from './cabart.js';
import { FLOOR } from './hall.js';
import { Game, heading, STAND } from './game.js';

const { sin, cos, min, atan } = Math, TILT = atan(.15 / .56), SOUND = { shoot: ['cabshoot', .30], boom: ['cabboom', .45], crash: ['cabcrash', .8], lines: ['cablines', .6], quad: ['cabquad', .8], land: ['cabland', .35], click: ['cabhit', .4], turn: ['cabturn', .5], move: ['cabmove', .5], drop: ['cabdrop', .5], rise: ['cabrise', .5], boost: ['cabboost', .5], wave: ['cabwave', .6], power: ['cabpower', .6], count: ['cabcount', .5], go: ['cabgo', .5] };
export class CabinetGame extends Game {
  constructor(A, st, me, seed, together) { super(A, st, me, seed, together); this.G = gameById(st.game); this.title = this.G.title; [this.a, this.b, this.ry] = this.plan.cabinets[st.i]; this.who = me < 0 ? 1 : 0; this.solo = !together && st.game === 'stars'; if (this.solo) this.names[1] = ''; this.open(); }
  open() { const { together: two } = this; this.game = new this.G(this.seed, !two && !this.solo, this.solo); this.two = two ? new Step2(this.me) : null; this.in = []; this.out_ = []; this.rest = 0; this.late = 0; this.over = false; this.blind = false; this.fx = new Fx(); this.paint(); this.hello(['cabcoin', .6, this.a, this.b], ['cabstart', .5, this.a, this.b, 480]); }
  /** A place on the machine: x across, y up, z to the front. */
  at(x, y, z) { const s = sin(this.ry), c = cos(this.ry); return [this.a + x * c + z * s, FLOOR + y, this.b - x * s + z * c]; }
  bits() { let k = 0; if (this.on('KeyA', 'ArrowLeft')) k |= LEFT; if (this.on('KeyD', 'ArrowRight')) k |= RIGHT; if (this.on('KeyW', 'ArrowUp')) k |= UP; if (this.on('KeyS', 'ArrowDown')) k |= DOWN; if (this.on('Space') || this.click) k |= FIRE; return k; }
  down() { if (this.over && this.time - this.ended > .8) { this.A.again(); return; } this.click = true; } up() { this.click = false; }
  heard(m) { if (m.k !== 'k' || !Array.isArray(m.b)) return; if (this.two) this.two.theirs(m.b); else if (!this.blind) this.in.push(...m.b.slice(0, 32).map((x) => Number(x) & 31)); }
  snapshot() { return { n: this.game.n }; }
  /** Somebody who comes later cannot see how the game got here. */
  restore(o) { if (o?.n > 30) { this.blind = true; this.show.play(this.who, this.st.i, null); } }
  update(dt) {
    this.time += dt; const g = this.game; this.keep = this.bits(); this.rest = min(this.rest + dt, .15); let any = false; const ran = (k) => { g.step(k); this.fx.step(g.fx); any = true; for (const e of g.fx) if (e.k === 'shake' && e.p > .3) this.shake(e.p * .42); for (const s of g.log) { const q = SOUND[s]; if (q) this.sound(q[0], q[1], this.a, this.b); } };
    while (this.rest >= 1 / RATE) {
      this.rest -= 1 / RATE; if (this.over) break; if (this.me < 0) { if (this.in.length) { ran([this.in.shift(), 0]); if (this.in.length > 12) ran([this.in.shift(), 0]); } }
      else if (this.two) { if (this.two.ahead < 24) { const m = this.two.mine(this.keep); if (m) this.send({ k: 'k', b: m }); } const k = this.two.take(); if (k) { ran(k); this.late = 0; if (this.two.ahead > 14 && this.two.q[1 - this.me].length > 4) { const q = this.two.take(); if (q) ran(q); } } else this.late += 1 / RATE; }
      else { ran([this.keep, 0]); this.out_.push(this.keep); if (this.out_.length >= 4) { this.send({ k: 'k', b: this.out_ }); this.out_ = []; } } if (g.over && !this.over) this.finish(); }
    if (this.over && !this.blind) { this.fx.step([]); any = true; } if (any && !this.blind) this.paint();
  }
  finish() { const g = this.game; this.over = true; this.ended = this.time; if (this.me < 0) return; const w = g.winner; this.sound(w === this.me || (this.st.game === 'stars' && g.score[0] + g.score[1] > 0) ? 'win' : 'cabover', .5, this.a, this.b); this.note = this.solo || (this.st.game === 'stars') ? `${this.together ? `${this.names[0]} ${g.score[0]}, ${this.names[1]} ${g.score[1]}` : `${g.score[0]} points`}` : w < 0 ? 'A tie!' : w === this.me ? 'You win!' : `${this.names[w]} wins.`; if (this.out_.length) { this.send({ k: 'k', b: this.out_ }); this.out_ = []; } }
  paint() { this.show.play(this.who, this.st.i, this.game, this.names, this.fx); }
  end() { this.show?.play(this.who, this.st.i, null); }
  get x() { return this.me === 1 ? .24 : this.together ? -.24 : -.20; }
  stand(quick) { this.place(1, quick); }
  place(dt, quick) { const [a, , b] = this.at(this.x, 0, .80); this.walk(dt, a, b, heading(-sin(this.ry), -cos(this.ry)), { quick }); }
  out() { const [a, , b] = this.at(this.x, 0, .95); return [a, b, heading(-sin(this.ry), -cos(this.ry))]; }
  pose(dt, body, status, live) {
    this.place(dt, false); const X = (this.me === 1 ? 1 : -1) * .225, k = this.keep ?? 0, dx = (k & RIGHT ? 1 : 0) - (k & LEFT ? 1 : 0), dy = (k & UP ? 1 : 0) - (k & DOWN ? 1 : 0), S = this.stick ??= [0, 0], e = 1 - Math.exp(-dt * 22); S[0] += (dx - S[0]) * e; S[1] += (dy - S[1]) * e; this.press = (this.press ?? 0) + ((k & FIRE ? 1 : 0) - (this.press ?? 0)) * (1 - Math.exp(-dt * 30));
    const l = this.mine(...this.at(X - .105 + S[0] * .014, 1.098, .385 - S[1] * .012)), r = this.mine(...this.at(X + .075, 1.050 - .012 * this.press, .385));
    this.body(dt, { hips: [0, STAND - .012, -.03], pelvis: [.06, 0, 0], torso: [.16, .015 * S[0], .01 * S[0]], neck: [.06, 0, 0], head: [.12, this.me === 1 ? .16 : this.together ? -.16 : -.14, 0], left: [.11, 0, .04], right: [-.11, 0, -.05], l: { p: l, along: new V(-.30, -.42, .85).normalize(), thumb: new V(-.85, .40, -.1).normalize(), curl: .72 }, r: { p: r, along: new V(.16, -.30, .94).normalize(), thumb: new V(.95, .20, -.1).normalize(), curl: .28 } }, body, status, live);
  }
  view() { const y = 1.06 + .2875 * cos(TILT), z = .20 - .2875 * sin(TILT) - .046, s = this.top ? 1.25 : this.over ? .84 : .70, k = this.top ? 1 : .45, x = .010 * k * sin(this.time * .55) - .012 * (this.stick?.[0] ?? 0), h = .006 * k * sin(this.time * .83); return { p: this.spot(...this.at(x, y + s * sin(TILT) + .015 + h, z + s * cos(TILT))), t: this.spot(...this.at(0, y - .01, z)), fov: this.top ? 47 : 46, head: false, body: !!this.top, kind: this.top ? 'top' : this.over ? 'over' : 'near', quick: 7, soft: 3.2, blend: 1.3 }; }
  look() { this.top = !this.top; }
  words() { const g = this.game; if (this.over) return { turn: '', note: this.note, keys: '<span><kbd>Space</kbd> play again</span>' }; return { turn: this.late > 1 ? `Waiting for ${this.d.other} …` : '', note: this.G.about, keys: this.G.keys + ' <span><kbd>V</kbd> step back</span>' }; }
}
