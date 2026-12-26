// Sounds in the manner of an arcade machine, worked out on the spot: square waves, crunchy noise, quick runs of notes.
import { kindOf } from '../drive/mix.js';
const A4 = 440, hz = (n) => A4 * 2 ** (n / 12), rnd = (a = 1) => (Math.random() * 2 - 1) * a, _ = null;
export class Chip {
  constructor(sound) { this.sound = sound; this.streak = 0; this.last = -9; }
  get on() { return !!this.sound.ctx; }
  /** Things every sound needs, once there is a place to play it. */
  ready() {
    const c = this.sound.ctx; if (!c || this.sound.muted) return false; if (this.c === c) return true; this.c = c; const wave = (duty) => { const n = 32, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) im[i] = 2 / (i * Math.PI) * Math.sin(Math.PI * i * duty) * 2; return c.createPeriodicWave(re, im); }; this.w = { p12: wave(.125), p25: wave(.25) };
    this.crunch = [2, 7, 18].map((hold) => { const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { if (i % hold === 0) v = Math.random() < .5 ? -1 : 1; d[i] = v * .8; } return b; }); this.fx = c.createGain(); this.fx.gain.value = .85; this.fx.connect(this.sound.room); this.tune = this.sound.way('game', this.fx); return true;
  }
  /** notes: half tones from A4, one after the other. */
  note(type, f0, f1, len, level, at = 0, to = this.tune, group = null) { const { c } = this, t = c.currentTime + Math.max(0, at), o = c.createOscillator(), g = c.createGain(); if (this.w[type]) o.setPeriodicWave(this.w[type]); else o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); g.gain.setValueAtTime(level, t); g.gain.setValueAtTime(level, t + len * .45); g.gain.exponentialRampToValueAtTime(.0005, t + len); o.connect(g).connect(to); o.start(t); o.stop(t + len + .01); this.sound.keep(o, [g], group ?? this.group); }
  noise(grain, len, level, at = 0, f = 9000, to = this.tune, f1 = f, group = null) { const { c } = this, t = c.currentTime + Math.max(0, at), s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.crunch[grain]; s.loop = true; b.type = 'lowpass'; b.frequency.setValueAtTime(f, t); if (f1 !== f) b.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(.0005, t + len); s.connect(b).connect(g).connect(to); s.start(t, Math.random() * .8); s.stop(t + len + .01); this.sound.keep(s, [b, g], group ?? this.group); }
  run(type, notes, step, len, level, at = 0, to = this.tune) { notes.forEach((n, i) => n !== null && this.note(type, hz(n), hz(n), len, level, at + i * step, to)); }
  /** Plays one of the app's own short sounds the arcade way. False: it has none for this. */
  play(name, to, power = 1) {
    if (!this.ready()) return false; const out = this.c.createGain(), group = this.group = { n: 0, nodes: to ? [out, to] : [out] }, done = this.sing(name, to, power, out); this.group = null; if (!group.n) { out.disconnect(); if (done) to?.disconnect(); } return done;
  }
  sing(name, to, power, out) {
    const k = 1 + rnd(.05); out.gain.value = power; out.connect(to ?? this.sound.way(kindOf(name), this.fx)); const N = (type, a, b, len, level, at = 0) => this.note(type, a * k, b * k, len, level, at, out), X = (g, len, level, at = 0, f = 9000, f1 = f) => this.noise(g, len, level, at, f, out, f1);
    switch (name) {
      case 'goshawk': N('p25', 1150, 170, .085, .42); X(1, .06, .42, 0, 7000, 1400); N('sine', 210, 46, .10, .85); return true;
      case 'nightjar': N('square', 760, 88, .14, .38); X(2, .10, .5, 0, 6000, 900); N('sine', 260, 40, .16, 1); N('p12', 1800, 500, .05, .2); return true;
      case 'lanner': N('square', 520, 60, .24, .46); X(2, .22, .6, 0, 6000, 500); N('sine', 190, 30, .34, 1); N('p12', 2100, 300, .10, .22); X(1, .4, .16, .12, 1800, 300); return true;
      case 'swish': N('triangle', 420, 1700, .11, .35, .04); X(0, .10, .22, .05, 3000, 9000); return true;
      case 'stab': N('square', 330, 74, .10, .42); X(1, .07, .5, 0, 5000, 900); N('p12', 1500, 2400, .05, .16, .04); return true;
      case 'hurt': if (power > .74) { N('sawtooth', 240, 58, .20, .5); X(2, .14, .5, 0, 2600, 500); } else N('p25', 520, 260, .06, .34); return true;
      case 'fall': N('triangle', 1300, 130, .55, .5); N('p12', 1300, 130, .55, .10); X(2, .20, .5, .52, 1600, 300); return true;
      case 'pickup': case 'ping': case 'mag': case 'case': return true;
      case 'latch': this.run('p25', [3, 7, 12], .045, .07, .26, 0, out); X(1, .05, .3); return true;
      case 'dry': N('square', 150, 150, .035, .3); N('square', 150, 150, .035, .3, .07); return true;
      case 'hop': N('p25', 230, 690, .16, .24); return true;
      case 'land': N('triangle', 230, 70, .10, .6); X(2, .06, .28, 0, 1800, 500); return true;
      case 'plant': N('square', 660, 660, .05, .28); N('square', 990, 990, .07, .28, .09); return true;
      case 'boom': X(2, .95, .66, 0, 5200, 160); X(1, .30, .40, 0, 8000, 600); N('sine', 150, 24, .75, .85); N('square', 190, 30, .40, .20); return true;
      case 'beep': N('square', 660, 660, .09, .30); return true;
      default: return false;
    }
  }
  // ---- what only happens in the arcade
  /** Every hit in a row sounds a step higher. */
  hit(strong) { if (!this.ready()) return; const t = this.c.currentTime; this.streak = t - this.last < 1.3 ? Math.min(14, this.streak + 1) : 0; this.last = t; const f = hz([0, 2, 4, 7, 9][this.streak % 5] + 12 * Math.floor(this.streak / 5)); this.note('square', f, f, .05, .20); this.note('p25', f * 2, f * 2, .06, .16, .035); if (strong) { this.note('p12', hz(24), hz(24), .30, .26, .03); this.note('triangle', hz(31), hz(31), .36, .30, .06); } }
  coin(n = 0) { if (!this.ready()) return; this.run('p25', [14 + n, 19 + n], .07, .16, .24); }
  found(rank = 0) { if (!this.ready()) return; this.run('p25', [[0, 4, 7, 12], [0, 4, 7, 12, 16], [0, 4, 7, 12, 16, 19, 24]][rank], .05, .10, .26); this.run('triangle', [-12, _, -5, _, 0], .05, .12, .4); }
  crate() { if (!this.ready()) return; this.noise(2, .22, .6, 0, 900, this.tune, 5000); this.run('square', [-5, 0, 4, 7, 12, 16, 19, 24], .045, .09, .22, .08); this.run('p12', [28, 24, 31, 28, 36], .06, .10, .14, .46); }
  shield() { if (!this.ready()) return; this.run('p12', [31, 27, 24, 19, 15, 12], .035, .08, .30); this.noise(0, .22, .3, 0, 9000, this.tune, 2500); }
  knockout(n = 1) { if (!this.ready()) return; this.note('sine', 220, 32, .34, .72); this.noise(2, .30, .42, 0, 6000, this.tune, 300); const up = Math.min(7, (n - 1) * 2), base = n > 1 ? [0, 4, 7, 12, 16, 19, 24] : [0, 7, 12, 16]; this.run('square', base.map((x) => x + up), .06, .13, .26, .05); this.run('p25', base.map((x) => x + up - 5), .06, .13, .16, .05); this.run('triangle', [-24 + up, _, -12 + up, _, -24 + up], .07, .18, .7, .05); }
  gone() { if (!this.ready()) return; this.noise(1, .28, .5, 0, 7000, this.tune, 700); this.note('p25', 300, 1300, .14, .18); }
  count(last) { if (!this.ready()) return; if (last) { this.run('square', [12, 16, 19], 0, .55, .20); this.note('triangle', hz(-12), hz(-12), .5, .7); this.noise(1, .25, .4, 0, 8000, this.tune, 900); } else { this.note('square', hz(0), hz(0), .16, .32); this.note('triangle', hz(-12), hz(-12), .16, .5); } }
  siren() { if (!this.ready()) return; for (let i = 0; i < 3; i++) { this.note('p25', 520, 1040, .17, .22, i * .36); this.note('p25', 1040, 520, .17, .22, i * .36 + .18); } }
  heart() { if (!this.ready()) return; this.note('square', 196, 196, .06, .20); this.note('square', 147, 147, .09, .20, .11); }
  tick() { if (!this.ready()) return; this.note('p12', hz(24), hz(24), .03, .12); }
  win() { if (!this.ready()) return; const m = [0, 0, 0, 4, _, 2, 4, 7, _, _, 12, _], h = [-5, -5, -5, 0, _, -1, 0, 4, _, _, 7, _]; this.run('square', m.map((x) => (x === null ? x : x + 3)), .11, .15, .28); this.run('p25', h.map((x) => (x === null ? x : x + 3)), .11, .15, .2); this.run('triangle', [-21, _, -21, -14, _, -21, _, -9, _, _, -21], .11, .2, .8); for (const n of [3, 7, 10, 15]) this.note('p25', hz(n), hz(n), 1.3, .13, 1.32); for (let i = 0; i < 12; i++) this.note('p12', hz(27 + [0, 4, 7, 12][i % 4]), hz(27 + [0, 4, 7, 12][i % 4]), .07, .10, 1.4 + i * .07); }
  lose() { if (!this.ready()) return; this.run('p25', [7, 6, 5, 4], .20, .24, .28); this.note('p25', hz(3), hz(-9), .8, .26, .82); this.note('triangle', hz(-9), hz(-21), .9, .7, .82); }
  stop() { if (this.c) { const { fx } = this; fx.gain.setTargetAtTime(0, this.c.currentTime + .6, .2); setTimeout(() => { fx.disconnect(); this.sound.forget(fx); }, 3000); } }
}
