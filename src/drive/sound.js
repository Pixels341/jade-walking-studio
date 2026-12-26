// All sounds are made here in code: a V8, tyres, wind, horn, doors and the starter. No recordings.
import { calmly } from '../calm.js';
import { clamp } from './map.js';
import { kindOf, loud, readLevels } from './mix.js';
import { dice } from './radio.js';

/** One seamless loop of a cross-plane V8 at a given speed. Firing order 1-8-7-2-6-5-4-3, two exhaust banks. */
const ENGINES = {
  v8: { side: [0, 1, 0, 1, 1, 0, 1, 0], strength: [1, .86, .94, 1.05, .82, 1, .9, 1.08], knock: 88, tune: 1 },
  v6: { side: [0, 1, 0, 1, 0, 1], strength: [1, .88, .95, 1.06, .86, 1.02], knock: 104, tune: 1.16 },
  i4: { side: [0, 0, 0, 0], strength: [1, .93, .97, 1.05], knock: 128, tune: 1.42 },
  flat4: { side: [0, 0, 1, 1], strength: [1.12, .70, .98, .62], knock: 98, tune: 1.10 },          // pipes of different length: the uneven burble
  twincam: { side: [0, 0, 0, 0], strength: [1, .96, .98, 1.03], knock: 142, tune: 1.60 },
  turbo4: { side: [0, 0, 0, 0], strength: [1.06, .88, .98, 1.10], knock: 106, tune: 1.20 },     // a small engine of today with a fat pipe in the middle
  rasp: { side: [0, 1, 0, 1], strength: [1, .82, .94, 1.08], knock: 118, tune: 1.26 },
  thumper: { side: [0], strength: [1], knock: 92, tune: 1.30 },          // one big cylinder
  paralleltwin: { side: [0, 0], strength: [1, .84], knock: 84, tune: 1.06 },
  v8old: { side: [0, 1, 0, 1, 1, 0, 1, 0], strength: [1, .90, .95, 1.02, .88, 1, .93, 1.04], knock: 80, tune: .92 },
  v8big: { side: [0, 1, 0, 1, 1, 0, 1, 0], strength: [1.10, .78, .92, 1.12, .74, 1.04, .84, 1.16], knock: 74, tune: .84 },
  v8soft: { side: [0, 1, 0, 1, 1, 0, 1, 0], strength: [1, .94, .97, 1.02, .93, 1, .96, 1.03], knock: 68, tune: .78 },
};
/** An electric motor: a thin, clear whine that climbs with the speed, and nothing at all when it stands. Loudness of its overtones. */
const WHINE = [[4, 1], [8, .42], [12, .10], [20, .20], [24, .13], [41, .05]];
export function engineLoop(...a) { const steps = engineSteps(...a); for (;;) { const s = steps.next(); if (s.done) return s.value; } }
function* engineSteps(rate, rpm, seconds, rand = Math.random, kind = 'v8') {
  if (kind === 'electric') { const base = rpm / 60 * 1.5, turns = Math.max(8, Math.round(seconds * base)), n = Math.round(rate * turns / base), out = new Float32Array(n); let sum = 0; for (let i = 0; i < n; i++) { if (!(i & 8191)) yield; const w = 2 * Math.PI * turns * i / n; let v = 0; for (const [k, l] of WHINE) v += l * Math.sin(w * k + k * k); out[i] = v; sum += v * v / n; } const e = .15 / Math.sqrt(sum); return out.map((v) => v * e); }
  if (kind === 'copter') {                                              // blades that slap the air, the rush between them, the whine of the turbine and the buzz of the fan
    const beat = rpm / 60, N = Math.max(8, Math.round(seconds * beat)), n = Math.round(rate * N / beat), out = new Float32Array(n), raw = new Float32Array(n), W = 2 * Math.PI / n, turns = (f) => Math.round(f * n / rate); for (let i = 0; i < n; i++) raw[i] = rand() * 2 - 1; yield; let a = 0, b = 0; for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) { if (!(i & 16383)) yield; a += (raw[i] - a) * .11; b += (a - b) * .11; if (pass) out[i] = b * 1.9 * (.30 + .70 * (.5 + .5 * Math.cos(W * N * i)) ** 3); }
    for (let c = 0; c < N; c++) { yield; const at = Math.round(c / N * n), s = 1 + .12 * (rand() - .5) + (c % 2 ? -.06 : .06), len = Math.round(rate * .09); let h = 0; for (let i = 0; i < len; i++) { const t = i / rate, e = t < .004 ? t / .004 : Math.exp(-(t - .004) / .017), d = t < .010 ? t / .010 : Math.exp(-(t - .010) / .030); h += ((rand() * 2 - 1) - h) * .30; out[(at + i) % n] += s * (.50 * d * Math.sin(2 * Math.PI * (74 * t - 170 * t * t)) + .34 * e * h + .16 * e * Math.sin(2 * Math.PI * 168 * t)); } }
    const V = [[turns(700), .020], [turns(1396), .016], [turns(2110), .010], [turns(376), .026], [turns(752), .012]]; let sum = 0; for (let i = 0; i < n; i++) { if (!(i & 16383)) yield; let v = out[i]; for (const [k, l] of V) v += l * Math.sin(W * k * i + k); out[i] = v; sum += v * v / n; } const e = .24 / Math.sqrt(sum); return out.map((v) => Math.tanh(v * e * 1.1));
  }
  const { side, strength, knock, tune: pipe } = ENGINES[kind], shots = side.length;
  const cycle = Math.round(rate * 120 / rpm), cycles = Math.max(4, Math.round(seconds * rate / cycle)), n = cycle * cycles, bank = [new Float32Array(n), new Float32Array(n)];
  const len = Math.round(rate * .055);
  for (let c = 0; c < cycles; c++) for (let k = 0; k < shots; k++) { yield;
    const at = Math.round((c + k / shots) * cycle + (rand() - .5) * cycle * .004), a = strength[k] * (1 + .16 * (rand() - .5)), out = bank[side[k]]; let hiss = 0;
    for (let i = 0; i < len; i++) { const t = i / rate; hiss += ((rand() * 2 - 1) - hiss) * .45; out[(at + i + n) % n] += a * ((t < .0012 ? Math.sin(Math.PI * t / .0024) : Math.exp(-(t - .0012) / .0050) * Math.cos(2 * Math.PI * knock * (t - .0012))) + .30 * hiss * Math.exp(-t / .010)); }
  }
  const ring = function* (x, f, q, g) { const w = 2 * Math.PI * f / rate, al = Math.sin(w) / (2 * q), b0 = al / (1 + al), a1 = -2 * Math.cos(w) / (1 + al), a2 = (1 - al) / (1 + al); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const y = new Float32Array(n); for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) { if (!(i & 16383)) yield; const v = b0 * (x[i] - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y.map((v) => v * g); };
  const voice = function* (x, tune) { const parts = []; for (const p of [[82 * tune, 1.6, 1.5], [178 * tune, 2.2, 1.1], [395 * tune, 2.4, .75], [930 * tune, 1.6, .35]]) parts.push(yield* ring(x, ...p)); yield; return x.map((v, i) => .35 * v + parts[0][i] + parts[1][i] + parts[2][i] + parts[3][i]); };
  const L = yield* voice(bank[0], pipe), R = yield* voice(bank[1], 1.07 * pipe), out = new Float32Array(n), late = Math.round(rate * .0016); let mean = 0, sum = 0;
  for (let i = 0; i < n; i++) { out[i] = L[i] + .88 * R[(i - late + n) % n]; mean += out[i] / n; } for (let i = 0; i < n; i++) { out[i] -= mean; sum += out[i] * out[i] / n; }
  yield; const g = .55 / Math.sqrt(sum); sum = 0; for (let i = 0; i < n; i++) { out[i] = Math.tanh(out[i] * g); sum += out[i] * out[i] / n; } const e = .24 / Math.sqrt(sum); return out.map((v) => v * e);
}
const BANDS = [950, 2100, 4300];

export class Sound {
  constructor() { let s = {}; try { s = JSON.parse(localStorage.getItem('jade-drive-sound') || '{}'); } catch { /* storage is off */ } this.volume = Number.isFinite(s.volume) ? clamp(s.volume, 0, 1) : .7; this.muted = !!s.muted; this.levels = readLevels(s.levels); this.ways = new Map(); }
  save() { try { localStorage.setItem('jade-drive-sound', JSON.stringify({ volume: this.volume, muted: this.muted, levels: this.levels })); } catch { /* storage is off */ } this.level(); }
  level() { if (!this.ctx) return; this.ease(this.master, this.muted || this.asleep ? 0 : this.volume); this.ease(this.room, this.muted ? 0 : this.volume); for (const m of this.ways.values()) for (const [k, g] of m) this.ease(g, loud(this.levels[k])); }
  /** Turns a gain to a level without a click. A ramp with an end, because nothing moves on while a gain has nothing to pass on: the next sound would otherwise still begin at the old level. */
  ease(g, v) { if (g.aim === v) return; g.aim = v; const p = g.gain, t = this.ctx.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(v, t + .09); }
  /** The way of one kind of sound to a place further on: its own slider sits in between. */
  way(kind, to = this.master) { let m = this.ways.get(to); if (!m) this.ways.set(to, m = new Map()); let g = m.get(kind); if (!g) { g = this.ctx.createGain(); g.gain.value = g.aim = loud(this.levels[kind] ?? 1); g.connect(to); m.set(kind, g); } return g; }
  /** Takes the ways to something apart that will not be used again. */
  forget(to) { const m = this.ways.get(to); if (!m) return; this.ways.delete(to); for (const g of m.values()) g.disconnect(); }
  /** Browsers only allow sound after a click or key press, so this is called from one. */
  start() {
    this.asleep = false;
    if (this.ctx) { this.ctx.resume?.(); this.level(); return; }
    const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return; const c = this.ctx = new Ctx(); this.master = c.createGain(); this.master.gain.value = 0;
    const squash = c.createDynamicsCompressor(); squash.threshold.value = -14; squash.ratio.value = 5; this.meter = c.createAnalyser(); this.meter.fftSize = 16384; const top = c.createDynamicsCompressor(); top.threshold.value = -3; top.knee.value = 0; top.ratio.value = 20; top.attack.value = .001; top.release.value = .09; this.squash = squash; this.master.connect(squash).connect(top).connect(this.meter).connect(c.destination); this.room = c.createGain(); this.room.gain.value = this.muted ? 0 : this.volume; this.room.connect(squash);
    const buffer = (data) => { const b = c.createBuffer(1, data.length, c.sampleRate); b.copyToChannel(data, 0); return b; };
    this.loops = {}; this.loop = (kind) => (this.loops[kind] ??= this.making = (this.making ?? Promise.resolve()).then(async () => { const l = []; for (const rpm of BANDS) l.push(buffer(await calmly(engineSteps(c.sampleRate, rpm, 2, Math.random, kind), 4, 6))); return l; }));
    const noise = new Float32Array(c.sampleRate * 2); for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1; this.noise = buffer(noise); this.level(); c.resume?.();
  }
  sleep() { this.asleep = true; this.level(); }
  /** The pause: everything that sounds stands still, and goes on from there. */
  halt(on) { if (on === !!this.halted) return; this.halted = on; if (this.ctx) on ? this.ctx.suspend?.() : this.ctx.resume?.(); }
  /** Lets short sounds be heard in the room as well, where the outdoors is silent. */
  wake() { if (this.halted) return; if (this.ctx) { this.ctx.resume?.(); return; } this.start(); this.asleep = true; this.level(); }
  /** Where short sounds go that belong to nobody's car: always audible, from the left or right. */
  spot(pan = 0) { const p = this.ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); p.connect(this.room); p.brief = true; return p; }
  /** Takes the pieces of a short sound apart as soon as it has been heard. Left connected they all go on costing time, and after some hundred shots nothing can be heard any more. group: { n, nodes } what several sounds share. */
  keep(src, nodes, group = null) { this.busy = (this.busy ?? 0) + 1; if (group) group.n++; src.onended = () => { this.busy--; src.disconnect(); for (const n of nodes) n.disconnect(); if (group && --group.n === 0) this.drop(group); }; }
  drop(group) { for (const n of group.nodes) n.disconnect(); }
  /** The same for the notes of the radio, which are written down ahead of time. */
  tidy(src, nodes) { src.onended = () => { src.disconnect(); for (const n of nodes) n.disconnect(); }; }
  voice(own, kind = 'v8') { return new Voice(this, own, kind); }
  hiss(type, f, q, to) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(to); s.start(0, Math.random()); return { s, b, g }; }
  /** A short sound: door, latch, starter, indicator tick, bump. */
  once(name, to = this.master, power = 1) {
    if (!this.ctx) return; const c = this.ctx, brief = to.brief ? [to] : []; if (c.state === 'suspended') c.resume?.();
    // nobody hears it, or so much is to be heard already that a faint sound more makes no difference
    if (this.muted || !(power > 0) || this.busy > 150 || (this.busy > 70 && power < .2) || (c.state !== 'running' && this.busy > 20)) { this.drop({ nodes: brief }); return; } const way = kindOf(name); if (to.brief) { to.disconnect(); to.connect(this.way(way, this.room)); } if (this.style?.play(name, to === this.master ? null : to, power)) return; if (to === this.master) to = this.way(way);
    const t = c.currentTime, out = c.createGain(), group = { n: 0, nodes: [out, ...brief] }; out.gain.value = power; out.connect(to);
    const tone = (type, f0, f1, len, level, at = 0) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + len); g.gain.setValueAtTime(level, t + at); g.gain.exponentialRampToValueAtTime(.0004, t + at + len); o.connect(g).connect(out); o.start(t + at); o.stop(t + at + len); this.keep(o, [g], group); };
    const puff = (type, f, q, len, level, at = 0) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(level, t + at); g.gain.exponentialRampToValueAtTime(.0004, t + at + len); s.connect(b).connect(g).connect(out); s.start(t + at, Math.random(), len + .02); this.keep(s, [b, g], group); };
    if (name === 'door') { tone('triangle', 250, 165, .07, .34); puff('bandpass', 620, .9, .075, .75); puff('bandpass', 2300, 1.5, .03, .30, .010); puff('bandpass', 3100, 2, .02, .16, .045); }                 // a short, dry clunk without any bass
    if (name === 'snip') { for (const at of [0, .075]) { puff('highpass', 5200, .8, .035, .34, at); tone('triangle', 4300, 3300, .030, .05, at + .012); puff('bandpass', 3600, 6, .016, .30, at + .030); } }
    if (name === 'cuehit') { puff('bandpass', 1500, 1.2, .030, .9); tone('triangle', 620, 300, .035, .45); tone('sine', 190, 110, .05, .30); }
    if (name === 'poolclick') { const k = .94 + Math.random() * .12; tone('sine', 2950 * k, 2800 * k, .022, .55); tone('triangle', 1720 * k, 1600 * k, .016, .42); puff('bandpass', 4200, 2, .010, .7); }
    if (name === 'poolrail') { tone('sine', 150, 82, .09, .65); puff('lowpass', 480, .8, .08, .75); }
    if (name === 'poolsink') { tone('sine', 170, 90, .09, .5); puff('lowpass', 700, .8, .09, .8); for (let i = 0; i < 5; i++) { tone('triangle', 240 - i * 14, 150, .045, .22 - i * .03, .12 + i * .075); puff('bandpass', 620, 1.6, .05, .34 - i * .05, .12 + i * .075); } }
    if (name === 'puck') { const k = .95 + Math.random() * .1; tone('triangle', 980 * k, 620, .030, .60); puff('bandpass', 2300, 1.6, .020, .9); tone('sine', 330, 190, .05, .30); }
    if (name === 'tenhit') { const k = .95 + Math.random() * .1; tone('sine', 420 * k, 205, .075, .95); tone('triangle', 910 * k, 520, .030, .50); puff('bandpass', 1900 * k, 1.1, .022, .95); puff('lowpass', 420, .8, .060, .60); tone('sine', 1480 * k, 1390, .10, .06); }
    if (name === 'tenslice') { const k = .95 + Math.random() * .1; tone('sine', 350 * k, 190, .055, .60); puff('bandpass', 2700, .8, .075, .50); puff('bandpass', 1300, 1.2, .020, .60); }
    if (name === 'tenbounce') { const k = .94 + Math.random() * .12; tone('sine', 205 * k, 118, .060, .80); puff('lowpass', 900, .8, .032, .75); tone('triangle', 520 * k, 300, .018, .28); }
    if (name === 'tennet') { puff('bandpass', 640, .8, .13, .75); puff('lowpass', 260, .8, .16, .7); puff('bandpass', 2300, 1.4, .05, .22, .015); }
    if (name === 'tenfence') { for (const [f, at, l] of [[2150, 0, .22], [3120, .012, .16], [1640, .04, .13], [2680, .085, .08]]) tone('triangle', f * (.96 + Math.random() * .08), f * .93, .20, l, at); puff('bandpass', 1700, .9, .14, .6); tone('sine', 120, 70, .08, .4); }
    if (name === 'tenswish') { puff('bandpass', 900, .7, .16, .55); puff('bandpass', 2100, .9, .10, .25, .03); }
    if (name === 'puckwall') { tone('triangle', 640, 380, .035, .40); puff('bandpass', 1300, 1.4, .030, .8); }
    if (name === 'goalhorn') { puff('bandpass', 700, 1, .10, .8); for (const [f, at] of [[523, .06], [659, .18], [784, .30], [1046, .42]]) { tone('square', f, f, .16, .075, at); tone('triangle', f * 2, f * 2, .14, .05, at); } }
    if (name === 'bowlstrike') { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => { tone('square', f, f, .15, .06, i * .075); tone('triangle', f, f, .22, .09, i * .075); }); puff('highpass', 3200, .6, .7, .16, .4); }
    if (name === 'hooprim') { tone('triangle', 520, 470, .20, .30); tone('sine', 1130, 1090, .16, .14); puff('bandpass', 1500, 1.4, .035, .6); }
    if (name === 'hoopboard') { tone('sine', 240, 130, .11, .6); puff('bandpass', 760, 1, .06, .8); }
    if (name === 'hoopswish') { puff('bandpass', 2600, .9, .16, .45); puff('highpass', 4200, .7, .12, .25, .05); }
    if (name === 'hoopthrow') { puff('bandpass', 700, .8, .12, .35); }
    if (name === 'hoopscore') { tone('square', 880, 880, .07, .10); tone('square', 1318, 1318, .12, .10, .07); }
    // the arcade: a crowd, wood, rubber, air, and the machines
    const R = Math.random, many = (n, f) => { for (let i = 0; i < n; i++) f(i, R()); };
    if (name === 'rackset') { many(9, (i, r) => { tone('sine', 2500 + 500 * r, 2350, .020, .22, i * .028 + r * .02); puff('bandpass', 3600, 2, .010, .22, i * .028); }); puff('lowpass', 520, .8, .10, .4, .30); tone('triangle', 260, 190, .06, .2, .31); }
    if (name === 'chalk') { many(4, (i, r) => puff('bandpass', 3000 + 900 * r, 1.4, .060, .20, i * .095)); }
    if (name === 'poolbreak') { tone('sine', 150, 62, .16, .7); puff('lowpass', 900, .8, .08, .8); many(13, (i, r) => { const at = .004 + r * .16; tone('sine', 2500 + 700 * r, 2400, .022, .42 - at, at); puff('bandpass', 4000, 2, .010, .5 - at * 2, at); }); }
    if (name === 'puckdrop') { tone('triangle', 560, 420, .030, .4); tone('triangle', 540, 420, .022, .22, .075); puff('bandpass', 1900, 1.6, .020, .5); }
    if (name === 'cheer') { many(16, (i, r) => puff('bandpass', 620 + 1100 * r, 1.0, .42, .34 * Math.sin(Math.PI * (i + 1.5) / 18), i * .075)); many(24, (i, r) => puff('bandpass', 1250 + 900 * r, 1.1, .014, .42 * (1 - i / 34), .12 + i * .055 + r * .03)); tone('sine', 1750, 2500, .16, .030, .30); tone('sine', 2500, 1900, .20, .026, .46); }
    if (name === 'aww') { [[392, 372, .20, 0], [370, 350, .20, .24], [349, 330, .20, .48], [330, 247, .62, .72]].forEach(([f, to2, len, at]) => { tone('triangle', f, to2, len, .17, at); tone('sawtooth', f / 2, to2 / 2, len, .035, at); }); }
    if (name === 'bowlstep') { tone('sine', 150 + 30 * R(), 82, .055, .45); puff('bandpass', 760 + 250 * R(), .9, .035, .34); }
    if (name === 'bowlspare') { [587, 740, 880, 1175].forEach((f, i) => { tone('square', f, f, .11, .055, i * .085); tone('triangle', f, f, .20, .10, i * .085); }); puff('highpass', 3600, .6, .45, .10, .26); }
    if (name === 'hoopbounce') { tone('sine', 176, 88, .10, .60); puff('lowpass', 560, .8, .055, .55); tone('sine', 168, 92, .08, .30, .23); puff('lowpass', 520, .8, .04, .25, .23); tone('sine', 160, 96, .06, .15, .38); }
    if (name === 'hoopbuzz') { tone('square', 233, 232, .85, .10); tone('sawtooth', 196, 195, .85, .11); tone('square', 294, 293, .85, .05); }
    if (name === 'hoophot') { [659, 659, 988].forEach((f, i) => { tone('square', f, f, i === 2 ? .26 : .09, .085, i * .12); tone('triangle', f * 2, f * 2, .12, .05, i * .12); }); }
    if (name === 'hoopcold') { tone('triangle', 330, 196, .26, .14); }
    const row = /^streak([1-6])$/.exec(name); if (row) { const f = [523, 587, 659, 784, 880, 1046][row[1] - 1]; tone('square', f, f, .08, .07); tone('triangle', f * 1.5, f * 1.5, .10, .10, .06); tone('triangle', f * 2, f * 2, .22, .11, .12); if (row[1] > 2) puff('bandpass', 900, .7, .38, .20, .05); }
    if (name === 'cabcoin') { puff('bandpass', 4200, 5, .03, .30); tone('square', 988, 988, .07, .10, .05); tone('square', 1318, 1316, .34, .10, .12); }
    if (name === 'cabstart') { [262, 330, 392, 523, 659, 784, 1046].forEach((f, i) => tone('square', f, f, .07, .085, i * .055)); tone('sawtooth', 131, 130, .42, .06); }
    if (name === 'cabcount') { tone('square', 523, 523, .10, .10); }
    if (name === 'cabgo') { tone('square', 1046, 1046, .26, .10); tone('square', 784, 784, .26, .06); }
    if (name === 'cabturn') { tone('square', 620, 840, .035, .055); }
    if (name === 'cabmove') { tone('square', 330, 320, .018, .040); }
    if (name === 'cabdrop') { tone('square', 420, 70, .09, .13); puff('lowpass', 900, .8, .07, .6, .03); tone('sine', 88, 46, .12, .5, .04); }
    if (name === 'cabboost') { tone('sawtooth', 180, 620, .30, .060); puff('bandpass', 1500, .8, .30, .20); }
    if (name === 'cabrise') { tone('sawtooth', 92, 128, .26, .12); puff('lowpass', 420, .8, .22, .5); }
    if (name === 'cabquad') { [523, 659, 784, 1046, 1318, 1568, 2093].forEach((f, i) => { tone('square', f, f, .10, .09, i * .05); tone('triangle', f / 2, f / 2, .12, .10, i * .05); }); puff('highpass', 3000, .6, .5, .14, .30); }
    if (name === 'cabwave') { [392, 494, 587, 784].forEach((f, i) => tone('square', f, f, i === 3 ? .24 : .08, .085, i * .09)); }
    if (name === 'cabpower') { tone('square', 440, 1760, .28, .085); tone('triangle', 880, 3520, .28, .07, .06); }
    if (name === 'cabhit') { tone('square', 1900, 1200, .025, .07); puff('bandpass', 3200, 3, .02, .25); }
    if (name === 'cabover') { [523, 494, 440, 392, 330, 262].forEach((f, i) => tone('square', f, f * .985, i === 5 ? .5 : .12, .085, i * .13)); }
    // the snack bar and the machines around it
    if (name === 'clawgo') { tone('square', 660, 660, .07, .08); tone('square', 990, 990, .14, .08, .08); puff('bandpass', 1500, 2, .04, .3); }
    if (name === 'clawshut') { puff('bandpass', 2300, 3, .03, .6); tone('triangle', 1250, 900, .09, .2); puff('bandpass', 1400, 2, .05, .4, .06); }
    if (name === 'curtain') { many(9, (i, r) => { tone('sine', 3000 + 900 * r, 2800, .03, .06, i * .045 + r * .02); }); puff('bandpass', 1100, .7, .42, .16); }
    if (name === 'flash') { puff('highpass', 2600, .6, .05, .9); puff('bandpass', 900, 1, .07, .5, .01); tone('sine', 1800, 7600, .9, .012, .08); }
    if (name === 'ticket') { many(14, (i, r) => { puff('bandpass', 2100 + 500 * r, 3, .022, .34, i * .052); tone('square', 170, 160, .02, .05, i * .052); }); puff('highpass', 2400, .7, .10, .35, .78); }
    if (name === 'coins') { many(12, (i, r) => { const at = .10 + i * .055 + r * .03; tone('sine', 3400 + 1800 * r, 3300 + 1700 * r, .10, .12, at); tone('triangle', 5200 + 1500 * r, 5100, .05, .06, at); puff('bandpass', 4200, 3, .014, .22, at); }); }
    if (name === 'rattle') { many(5, (i, r) => { tone('triangle', 250 + 60 * r, 160, .05, .35, i * .10); puff('bandpass', 1300 + 500 * r, 2, .035, .5, i * .10); }); }
    if (name === 'locker') { puff('bandpass', 1500, 2, .03, .5); tone('triangle', 410, 360, .22, .16, .03); tone('sine', 940, 900, .16, .06, .03); puff('lowpass', 520, .8, .10, .4, .05); }
    if (name === 'squeak') { tone('sine', 900, 1500, .07, .22); tone('sine', 1500, 1050, .09, .18, .07); }
    if (name === 'flushing') { puff('bandpass', 2300, 3, .03, .4); puff('bandpass', 620, .6, 1.5, .55, .05); puff('lowpass', 340, .7, 1.7, .6, .10); puff('highpass', 2600, .5, 1.1, .16, .08); many(8, (i, r) => tone('sine', 300 + 160 * r, 170, .08, .10, 1.25 + i * .07)); }
    if (name === 'rustle') { many(7, (i, r) => { puff('highpass', 2600 + 2400 * r, .8, .045, .34 * (1 - i / 10), i * .036 + r * .02); puff('bandpass', 1700 + 900 * r, 1.4, .030, .2, i * .036); }); }
    if (name === 'crunch') { many(6, (i, r) => { puff('bandpass', 1500 + 1700 * r, 1.6, .026, .8 * (1 - i * .10), i * .045 + r * .02); puff('lowpass', 700, .9, .03, .4, i * .045); }); }
    if (name === 'popping') { many(16, (i, r) => { const at = i * .06 + r * .05; tone('sine', 520 + 420 * r, 230, .022, .34, at); puff('bandpass', 1300 + 700 * r, 2, .018, .4, at); }); }
    if (name === 'balls') { tone('sine', 175, 120, .07, .7); puff('lowpass', 620, .9, .06, .8); tone('triangle', 880, 700, .03, .18); puff('lowpass', 300, .8, .42, .30, .06); }
    if (name === 'stepup') { puff('bandpass', 900, .7, .16, .12); tone('sine', 440, 445, .10, .09); tone('sine', 659, 662, .22, .09, .07); }
    if (name === 'cabshoot') { tone('square', 1250, 240, .10, .14); }
    if (name === 'cabboom') { puff('lowpass', 1100, .7, .22, .8); tone('square', 210, 52, .20, .16); }
    if (name === 'cabcrash') { puff('lowpass', 1700, .6, .42, 1); tone('sawtooth', 330, 42, .42, .20); }
    if (name === 'cablines') { [659, 880, 1108, 1318].forEach((f, i) => tone('square', f, f, .08, .10, i * .055)); }
    if (name === 'cabland') { tone('square', 150, 88, .06, .14); puff('lowpass', 500, .8, .04, .4); }
    if (name === 'slide') { puff('bandpass', 760, .8, .42, .16); puff('lowpass', 300, .8, .34, .22); tone('sine', 1318, 1316, .34, .07, .04); tone('sine', 1760, 1758, .5, .06, .17); }
    if (name === 'slideshut') { puff('bandpass', 640, .8, .20, .12); puff('lowpass', 260, .9, .10, .5, .16); }
    if (name === 'podon') { tone('sine', 523, 523, .30, .10); tone('sine', 784, 784, .42, .10, .13); tone('sine', 1046, 1046, .60, .07, .26); }
    if (name === 'podgo') { tone('sine', 659, 659, .22, .10); tone('sine', 988, 988, .46, .09, .12); }
    if (name === 'whirr') { tone('triangle', 210, 330, .22, .035); tone('triangle', 330, 318, .55, .035, .2); tone('sine', 662, 640, .7, .014, .1); puff('bandpass', 900, 1.2, .8, .045); }
    if (name === 'latch') { puff('bandpass', 2600, 2, .035, .5); puff('bandpass', 1500, 2, .05, .4, .055); tone('triangle', 340, 190, .05, .12, .05); }
    if (name === 'tick') { puff('bandpass', 3100, 5, .018, .55); tone('triangle', 1500, 900, .012, .10); }
    if (name === 'thump') { tone('sine', 95, 34, .30, .9); puff('lowpass', 700, .8, .20, .8); }
    if (name === 'beep') { tone('sine', 440, 438, .20, .5); tone('triangle', 880, 876, .16, .12); }
    if (name === 'go') { tone('sine', 880, 876, .55, .55); tone('triangle', 1760, 1752, .40, .14); }
    const wet = (f0, f1, q, len, level, at = 0) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t + at); b.frequency.exponentialRampToValueAtTime(f1, t + at + len); g.gain.setValueAtTime(.0004, t + at); g.gain.exponentialRampToValueAtTime(level, t + at + len * .22); g.gain.exponentialRampToValueAtTime(.0004, t + at + len); s.connect(b).connect(g).connect(out); s.start(t + at, Math.random(), len + .02); this.keep(s, [b, g], group); }, some = .85 + Math.random() * .3;
    if (name === 'squelch') { wet(520 * some, 1500 * some, 3.2, .13, .55); wet(1300 * some, 420, 4, .10, .35, .09); tone('sine', 130 * some, 62, .10, .30); puff('lowpass', 380, .9, .12, .30); }
    if (name === 'churn') { puff('bandpass', 420 * some, .8, .20, .55); wet(900 * some, 300, 1.6, .22, .6); wet(300, 1100 * some, 2.4, .16, .4, .06); tone('sawtooth', 74 * some, 52, .18, .10); }
    if (name === 'suck') { wet(380 * some, 2100 * some, 5, .11, .34); tone('sine', 210 * some, 480 * some, .05, .07, .07); }
    if (name === 'splosh') { wet(1700 * some, 520, 1.3, .24, .60); puff('highpass', 2600, .5, .12, .14, .03); wet(700 * some, 1900, 4, .09, .25, .14); tone('sine', 150, 70, .10, .22); }
    if (name === 'wallow') { puff('lowpass', 520, .8, .20, 1); tone('sine', 88, 38, .20, .7); wet(420 * some, 1500, 2.4, .26, .8, .02); wet(1500, 380, 3, .28, .5, .18); wet(700, 1900, 5, .12, .25, .40); }
    if (name === 'splash') { puff('lowpass', 700, .7, .22, .9); tone('sine', 84, 36, .20, .55); wet(2400, 480, .9, .50, 1); puff('highpass', 3000, .5, .34, .28, .05); for (let i = 0; i < 6; i++) wet(900 + Math.random() * 1500, 700, 6, .06, .18, .3 + Math.random() * .5); }
    if (name === 'crawl') { puff('bandpass', 620 + Math.random() * 260, .9, .24, .16); puff('lowpass', 300, .8, .16, .20, .05); }
    if (name === 'cloth') { puff('bandpass', 900, .8, .22, .16); puff('lowpass', 420, .8, .20, .22, .14); }
    if (name === 'hookshot') { puff('highpass', 1800, .7, .07, .50); puff('bandpass', 620, 1.4, .10, .55); tone('sine', 190, 70, .10, .40); puff('bandpass', 3400, 2.5, .34, .10, .03); }
    if (name === 'hookhit') { tone('triangle', 1240, 980, .16, .22); tone('triangle', 2110, 1800, .09, .16); puff('bandpass', 2400, 1.5, .05, .55); tone('sine', 160, 80, .09, .4); }
    if (name === 'hookoff') { tone('triangle', 900, 1400, .05, .16); puff('bandpass', 2900, 3, .20, .16); }
    if (name === 'reel') { tone('sawtooth', 236, 252, .17, .020); puff('bandpass', 1900, 5, .15, .10); }
    if (name === 'wingopen') { puff('lowpass', 900, .7, .26, .85); puff('bandpass', 480, .9, .12, .7); puff('highpass', 2400, .7, .22, .14, .02); }
    if (name === 'wingshut') { puff('lowpass', 700, .7, .14, .45); }
    if (name === 'hop') { puff('bandpass', 760, 1.2, .07, .16); puff('lowpass', 340, .8, .12, .22, .20); }
    if (name === 'land') { tone('sine', 92, 44, .10, .34); puff('lowpass', 620, .8, .09, .42); puff('bandpass', 1500, 1.4, .05, .12, .015); }
    if (name === 'skpop') { puff('bandpass', 1500 * some, 1.3, .035, 1.0); tone('triangle', 420 * some, 170, .055, .55); puff('lowpass', 520, .8, .07, .55); }
    if (name === 'skland') { puff('bandpass', 900 * some, 1.1, .045, .95); puff('bandpass', 2300, 1.6, .028, .5, .018); tone('triangle', 240 * some, 95, .08, .6); puff('lowpass', 420, .8, .12, .6, .008); }
    if (name === 'skpush') { puff('bandpass', 1300 * some, .7, .17, .22); puff('lowpass', 380, .8, .09, .35); }
    if (name === 'skcatch') { puff('bandpass', 1900 * some, 1.6, .03, .6); tone('triangle', 520, 300, .04, .25); }
    if (name === 'skjoint') { puff('bandpass', 760 * some, 1.6, .028, .8); tone('sine', 150, 90, .035, .35); }
    if (name === 'nightjar') { puff('highpass', 1700, .5, .030, .9); puff('lowpass', 2300, .6, .12, 1.1); tone('sine', 185, 46, .13, .9); tone('triangle', 420, 120, .03, .35); puff('lowpass', 850, .5, .55, .20, .03); puff('bandpass', 520, .6, .40, .06, .19); }
    if (name === 'goshawk') { puff('highpass', 2400, .4, .026, 1); puff('lowpass', 3300, .5, .085, 1.15); tone('triangle', 250, 58, .075, .8); puff('lowpass', 760, .5, .42, .18, .02); puff('bandpass', 480, .6, .34, .05, .17); }
    if (name === 'lanner') { puff('highpass', 1900, .4, .034, 1.3); puff('lowpass', 2600, .5, .16, 1.6); tone('sine', 150, 34, .24, 1.2); tone('triangle', 330, 70, .06, .7); puff('lowpass', 620, .5, 1.05, .42, .03); puff('bandpass', 430, .6, .80, .14, .26); puff('bandpass', 360, .6, .70, .07, .62); }
    if (name === 'boltopen') { puff('bandpass', 2300, 3, .022, .5); tone('triangle', 520, 300, .025, .12); puff('bandpass', 1500, 1.6, .075, .34, .11); puff('bandpass', 2600, 3, .020, .5, .19); }
    if (name === 'boltshut') { puff('bandpass', 1700, 1.6, .070, .34); puff('bandpass', 2400, 3, .024, .6, .10); tone('triangle', 460, 210, .035, .20, .10); puff('bandpass', 2900, 4, .016, .45, .21); }
    if (name === 'swish') { puff('bandpass', 1500, 1.1, .13, .34, .06); puff('highpass', 3600, .7, .09, .16, .08); }
    if (name === 'punch') { puff('lowpass', 620, .9, .085, 1); puff('bandpass', 1700, 1.3, .035, .5); tone('sine', 170, 72, .075, .55); }
    if (name === 'stab') { puff('lowpass', 900, .9, .07, .8); puff('bandpass', 2600, 2, .03, .35); tone('sine', 150, 70, .06, .4); }
    if (name === 'plant') { puff('bandpass', 900, 1.2, .07, .5); puff('bandpass', 2500, 3, .025, .5, .12); tone('triangle', 300, 170, .05, .25, .12); }
    if (name === 'boom') { puff('highpass', 1500, .4, .06, 1.2); puff('lowpass', 1500, .5, .45, 1.6); tone('sine', 95, 26, .7, 1.5); puff('lowpass', 420, .6, 1.5, .8, .05); puff('bandpass', 700, .6, 1.1, .16, .35); }
    if (name === 'dry') { puff('bandpass', 2700, 4, .016, .5); tone('triangle', 1250, 700, .012, .14); }
    if (name === 'draw') { puff('bandpass', 1100, 1, .11, .16); puff('bandpass', 2900, 3, .018, .22, .13); }
    if (name === 'holster') { puff('bandpass', 850, 1, .13, .15); puff('lowpass', 500, .8, .06, .22, .16); }
    if (name === 'out') { puff('bandpass', 2500, 3, .022, .5); puff('bandpass', 900, 1.2, .11, .22, .025); }
    if (name === 'in') { puff('bandpass', 1500, 2, .035, .7); tone('triangle', 420, 170, .045, .28); puff('bandpass', 3100, 4, .016, .4, .035); }
    if (name === 'rack') { puff('bandpass', 2000, 2, .040, .45); puff('bandpass', 2700, 3, .026, .7, .055); tone('triangle', 700, 260, .030, .20, .055); }
    if (name === 'case') { for (const [at, l] of [[0, 1], [.09, .5], [.15, .28]]) { tone('sine', 5200 + Math.random() * 1400, 5100, .06, .07 * l, at); tone('sine', 8300, 8200, .035, .035 * l, at); } }
    if (name === 'mag') { puff('bandpass', 1000, 1.5, .05, .5); tone('triangle', 310, 150, .06, .26); puff('bandpass', 1900, 3, .025, .2, .08); }
    if (name === 'ping') { const f = 1150 + Math.random() * 160; for (const [k, l, len] of [[1, .30, 1.1], [2.32, .20, .7], [4.1, .11, .42], [6.3, .05, .2]]) tone('sine', f * k, f * k * .997, len, l); puff('bandpass', 3200, 1.2, .025, .7); }
    if (name === 'clank') { tone('triangle', 330, 150, .16, .5); tone('sine', 870, 850, .32, .14); puff('lowpass', 900, .8, .10, .5); }
    if (name === 'tin') { tone('square', 980, 760, .05, .09); tone('sine', 2350, 2200, .13, .16); puff('bandpass', 2700, 2, .045, .6); }
    if (name === 'tink') { tone('sine', 1900 + Math.random() * 500, 1700, .07, .16); puff('bandpass', 2400, 3, .02, .3); }
    if (name === 'shatter') { puff('highpass', 3200, .6, .16, .9); for (let k = 0; k < 9; k++) tone('sine', 2600 + Math.random() * 5200, 2500 + Math.random() * 3000, .05 + Math.random() * .22, .07, Math.random() * .22); }
    if (name === 'thud') { puff('lowpass', 520, .8, .07, .7); puff('bandpass', 1500, 1.5, .025, .3); }
    if (name === 'crack') { puff('bandpass', 1500, .9, .045, .7); puff('highpass', 3000, .7, .03, .35); }
    if (name === 'splash') { puff('bandpass', 1300, .8, .22, .4); puff('lowpass', 500, .7, .16, .4); }
    if (name === 'whiz') { puff('bandpass', 2600, 5, .10, .32); puff('highpass', 4200, .7, .018, .5); }
    if (name === 'body') { puff('lowpass', 420, .9, .09, .9); tone('sine', 120, 55, .09, .5); }
    if (name === 'hurt') { puff('lowpass', 360, .9, .13, 1); tone('sine', 105, 42, .17, .8); }
    if (name === 'fall') { for (const [at, l] of [[0, .7], [.24, 1]]) { tone('sine', 86, 38, .16, .6 * l, at); puff('lowpass', 480, .8, .14, .8 * l, at); } }
    if (name === 'pickup') { tone('triangle', 660, 660, .07, .14); tone('triangle', 990, 990, .12, .14, .07); puff('bandpass', 2300, 3, .02, .3); }
    if (name === 'heal') { tone('sine', 520, 780, .28, .15); tone('sine', 780, 1170, .34, .10, .12); }
    if (name === 'beep') { tone('square', 660, 660, .16, .09); tone('sine', 660, 660, .20, .2); }
    if (name === 'go') { tone('square', 1320, 1320, .55, .09); tone('sine', 1320, 1320, .6, .2); }
    if (name === 'lap') { tone('triangle', 880, 880, .10, .2); tone('triangle', 1174, 1174, .10, .2, .11); tone('triangle', 1568, 1568, .24, .2, .22); }
    if (name === 'win') { [[523, 0], [659, .14], [784, .28], [1046, .42], [784, .60], [1046, .72]].forEach(([f, at], k) => { tone('triangle', f, f, k > 4 ? .8 : .2, .24, at); tone('sine', f * 2, f * 2, .2, .07, at); }); }
    if (name === 'lose') { [[440, 0], [392, .2], [330, .4]].forEach(([f, at]) => tone('triangle', f, f * .985, .34, .2, at)); }
    if (name === 'horn2') { for (const f of [233, 294, 349]) tone('sawtooth', f, f * .996, 1.6, .06); }
    if (name === 'click') { puff('bandpass', 2100, 3, .022, .42); tone('triangle', 900, 520, .016, .12); }
    if (name === 'key') tone('square', 1180, 1180, .055, .035);
    if (name === 'wrong') { tone('square', 240, 236, .16, .05); tone('square', 240, 236, .18, .05, .22); }
    if (name === 'right') { tone('square', 990, 990, .08, .035); tone('square', 1320, 1320, .16, .035, .09); }
    if (name === 'motor') { tone('sawtooth', 128, 142, .9, .05); puff('bandpass', 620, 2, .9, .10); }
    if (name === 'wipe') { puff('bandpass', 1300, 1.6, .20, .10); puff('lowpass', 300, .7, .10, .22, .18); }
    if (name === 'steam') puff('highpass', 2400, .5, 1.1, .34);
    if (name === 'ring') for (let k = 0; k < 4; k++) { tone('sine', 1046, 1046, .11, .16, k * .26); tone('sine', 1318, 1318, .11, .16, k * .26 + .12); }
    if (name === 'needle') { puff('highpass', 1800, .6, .9, .10); puff('bandpass', 900, 3, .05, .35, .08); tone('sine', 90, 50, .12, .3, .05); }
    if (name === 'bell') for (const [f, a, at] of [[2093, .16, 0], [2637, .11, .05], [2349, .13, .22]]) { tone('sine', f, f * .999, 1.1, a, at); tone('sine', f * 2.76, f * 2.75, .35, a * .4, at); }
    if (name === 'ding') { tone('sine', 1760, 1758, 1.6, .22); tone('sine', 4750, 4740, .5, .08); puff('bandpass', 4200, 4, .02, .3); }
    if (name === 'till') { puff('bandpass', 2400, 3, .03, .5); puff('bandpass', 1300, 2, .06, .6, .09); tone('sine', 2217, 2215, 1.2, .18, .16); tone('sine', 5900, 5890, .4, .06, .16); puff('lowpass', 700, .8, .22, .5, .20); }
    if (name === 'pour') { puff('bandpass', 720, 2.2, 2.6, .16); puff('bandpass', 1500, 3, 2.4, .10, .2); tone('sine', 320, 620, 2.6, .025); }
    if (name === 'fizz') { puff('highpass', 5200, .6, 2.6, .20); puff('bandpass', 900, 2, 1.7, .14); }
    if (name === 'mixer') { tone('sawtooth', 96, 232, .5, .05); for (let k = 0; k < 6; k++) { tone('sawtooth', 232, 236, .55, .05, .4 + k * .42); tone('square', 464, 470, .5, .012, .4 + k * .42); } puff('bandpass', 1900, 1.4, 3, .10); }
    if (name === 'sizzle') { puff('highpass', 3600, .5, 3.4, .30); puff('bandpass', 6200, 2, 2.4, .20, .1); for (let k = 0; k < 14; k++) puff('bandpass', 2600 + Math.random() * 3000, 5, .02, .25, Math.random() * 3); }
    if (name === 'dial') { for (let k = 0; k < 5; k++) { for (let j = 0; j < 4 + k % 3 * 2; j++) puff('bandpass', 1700, 6, .012, .22, k * .62 + j * .055); } for (let k = 0; k < 2; k++) { tone('sine', 440, 440, .9, .035, 3.3 + k * 1.6); tone('sine', 480, 480, .9, .035, 3.3 + k * 1.6); } }
    if (name === 'gum') { puff('bandpass', 1500, 3, .05, .4); puff('bandpass', 1900, 3, .05, .4, .16); for (let k = 0; k < 7; k++) tone('triangle', 900 + 300 * dice(k), 500, .03, .10, .34 + k * .075); tone('sine', 1500, 900, .05, .16, .92); }
    if (name === 'bite') { puff('lowpass', 1500, .7, .07, .26); puff('bandpass', 700, 1, .06, .22, .19); puff('bandpass', 640, 1, .06, .16, .42); puff('bandpass', 690, 1, .06, .12, .66); }
    if (name === 'sip') { puff('bandpass', 1700, 3.5, .34, .12); tone('sine', 210, 330, .10, .05, .42); }
    if (name === 'slurp') { puff('bandpass', 1300, 2, .5, .22); for (let k = 0; k < 9; k++) puff('bandpass', 700 + 900 * dice(k), 5, .03, .25, .06 + k * .05); }
    if (name === 'clink') { tone('sine', 3100, 3080, .16, .06); tone('sine', 5200, 5170, .09, .04); puff('bandpass', 1500, 2, .02, .25); }
    if (name === 'sit') { puff('lowpass', 420, .7, .26, .30); puff('bandpass', 1100, 1, .30, .05, .03); }
    if (name === 'fold') { tone('sawtooth', 90, 190, 1.25, .07); tone('triangle', 180, 420, 1.25, .10); puff('bandpass', 900, 1.4, 1.2, .16); puff('lowpass', 500, .8, .16, .7, 1.25); tone('sine', 120, 52, .20, .5, 1.25); }
    if (name === 'lift') { tone('sine', 62, 150, 1.5, .34); tone('triangle', 124, 300, 1.5, .12); puff('lowpass', 480, .6, 1.6, .5); }
    if (name === 'jump') { for (const at of [0, .11, .22]) { tone('sawtooth', 2400, 70, .30, .18, at); puff('highpass', 1800, .5, .22, .7, at); } tone('sine', 82, 28, 1.7, 1, .24); puff('lowpass', 1100, .6, 1.5, 1, .24); }
    if (name === 'zap') { const f = 1800 + Math.random() * 3600; puff('bandpass', f, 1.6, .03 + Math.random() * .07, .55); tone('sawtooth', 1500 + Math.random() * 1400, 90 + Math.random() * 90, .05 + Math.random() * .05, .07); }
    if (name === 'charge') { tone('sawtooth', 70, 520, 2.6, .07); tone('triangle', 140, 1240, 2.6, .10); puff('highpass', 2600, .5, 2.4, .10); }
    if (name === 'crackle') { puff('bandpass', 900 + Math.random() * 2600, 3, .02 + Math.random() * .04, .30); }
    if (name === 'back') { for (const at of [0, .15, .30]) { tone('sine', 128, 30, .55, .85, at); puff('lowpass', 1500, .6, .42, .9, at); puff('highpass', 2200, .5, .10, .5, at); } tone('sine', 60, 26, 1.6, .7, .32); puff('highpass', 2600, .5, 1.8, .20, .5); }
    if (name === 'start') { for (let k = 0; k < 4; k++) { tone('triangle', 330, 270, .07, .06, k * .092); puff('bandpass', 940, 1.6, .07, .22, k * .092); } }
    if (!group.n) this.drop(group);
  }
}
/** Horns that sound as long as they are held: their notes, and how dull they are. */
const REEDS = { original: [[415, 522], 2600], truck: [[147, 185, 220], 1500], beep: [[830, 1046], 4200], train: [[277, 349, 415, 494], 2300] };
/** Horns that play by themselves. Each gives its length. */
const ONCE = {
  old: (note) => { for (const f of [900, 1900]) note('sawtooth', 190, 0, 1.15, f === 900 ? .8 : .35, [[.26, 520], [.5, 540], [1.1, 175]], f, 1.4); return 1.15; },
  tune: (note) => { [[587, 0, .13], [587, .16, .13], [740, .32, .13], [880, .48, .30], [740, .82, .13], [988, .98, .16], [880, 1.18, .50]].forEach(([f, at, long]) => { note('sawtooth', f, at, long, .16); note('sawtooth', f * 1.26, at, long, .11); note('square', f / 2, at, long, .06); }); return 1.7; },
  duck: (note) => { for (const at of [0, .24]) for (const [b, l] of [[1150, 1.1], [2300, .5]]) note('sawtooth', 330, at, .17, l, 215, b, 4.5); return .45; },
  bell: (note) => { for (const at of [0, .11, .22, .46, .57, .68]) for (const [k, l] of [[1, .16], [2.42, .08], [4.1, .035]]) note('sine', 2150 * k, at, .34, l, 2146 * k); return 1.05; },
};
class Voice {
  constructor(sound, own, kind) {
    const c = sound.ctx; this.sound = sound; this.own = own; this.kind = kind; this.out = c.createGain(); this.pan = c.createStereoPanner(); this.out.connect(this.pan).connect(sound.master);
    this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 500; this.tone.Q.value = .5; this.engine = c.createGain(); this.engine.gain.value = 0; this.body = c.createBiquadFilter(); this.body.type = 'peaking'; this.body.frequency.value = 270; this.body.Q.value = .6; this.body.gain.value = 9; // the growl small speakers can play
    const motor = sound.way('engine', this.out), wheels = sound.way('tires', this.out); this.tone.connect(this.body).connect(this.engine).connect(motor);
    this.bands = BANDS.map(() => { const g = c.createGain(); g.gain.value = 0; g.connect(this.tone); return { s: null, g }; });
    sound.loop(kind).then((l) => { if (!this.over) l.forEach((b, i) => { const s = this.bands[i].s = c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(this.bands[i].g); s.start(0, Math.random()); }); });
    this.hum = c.createGain(); this.hum.gain.value = 0; const soft = c.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 640; soft.connect(this.hum).connect(motor); this.drone = [[55, 'sawtooth', .42], [82.7, 'sawtooth', .26], [165.6, 'triangle', .34], [331, 'sine', .12]].map(([f, type, level]) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.value = level; o.connect(g).connect(soft); o.start(); return [o, f]; }); this.air = sound.hiss('bandpass', 380, .8, motor);
    this.skid = sound.hiss('bandpass', 1050, 3.2, wheels); this.road = sound.hiss('lowpass', 210, .5, wheels); this.wind = sound.hiss('lowpass', 620, .4, wheels);
    this.horn = c.createGain(); this.horn.gain.value = 0; const box = c.createBiquadFilter(); box.type = 'lowpass'; box.frequency.value = 2600; box.connect(this.horn).connect(sound.way('doors', this.out)); this.box = box; this.levels = []; this.reeds = [415, 522, 622, 740].map((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; g.gain.value = i < 2 ? .5 : 0; o.connect(g).connect(box); o.start(); this.levels.push(g); return o; });
  }
  update({ rpm, gas, on, speed, slip, brake, horn, fold = 0, lift = 0, gone = false, distance = 0, pan = 0, paved = 1 }) {
    const c = this.sound.ctx, t = c.currentTime, sent = (this.sent ??= new Map()), set = (p, v, k = .035) => { const w = sent.get(p); if (w !== undefined && Math.abs(v - w) < 1e-4 + .002 * Math.abs(w)) return; sent.set(p, v); p.setTargetAtTime(v, t, k); }, copter = this.kind === 'copter', near = gone ? 0 : 1 / (1 + (distance / (copter ? 34 : 9)) ** (copter ? 1.7 : 1.35)), r = clamp(rpm, copter ? 160 : 400, 9000), x = Math.log(r);
    BANDS.forEach((b, i) => { const lo = Math.log(BANDS[i - 1] ?? 1), hi = Math.log(BANDS[i + 1] ?? 1e6), m = Math.log(b), w = x < m ? (i ? clamp((x - lo) / (m - lo), 0, 1) : 1) : (i < 2 ? clamp((hi - x) / (hi - m), 0, 1) : 1); if (this.bands[i].s) set(this.bands[i].s.playbackRate, r / b, .02); set(this.bands[i].g.gain, Math.sin(w * Math.PI / 2)); });
    set(this.tone.frequency, (copter ? 2300 : 1000) + 900 * r / 7000 + 4300 * gas * (.35 + .65 * r / 7000), .05); if (on && !this.was) this.fresh = t; this.was = on; set(this.engine.gain, copter ? clamp((rpm - 60) / 620, 0, 1) ** 1.5 * (.62 + .16 * gas + .10 * Math.abs(slip)) : this.kind === 'electric' ? (on ? clamp(speed / 16, 0, 1) * (.10 + .30 * gas) : 0) : on ? (.52 + .46 * gas + .28 * r / 7000) * (1 - .84 * fold) * clamp(.25 + (t - (this.fresh ?? 0)) / .9 + gas, 0, 1) : 0, on ? .05 : .045);     // swells up softly, and is gone at once
    const up = 1 + .55 * clamp(speed / 45, 0, 1.2) + .16 * gas; for (const [o, f] of this.drone) set(o.frequency, f * up, .12); set(this.hum.gain, fold * (.20 + .13 * gas), .10); set(this.air.g.gain, fold * (.10 + .20 * gas + .16 * clamp(speed / 40, 0, 1)), .10); set(this.air.b.frequency, 340 + 300 * clamp(speed / 40, 0, 1.2), .1);
    const slide = clamp((Math.abs(slip) - 1.7) / 5, 0, 1) + (brake > .85 && speed > 9 ? .22 : 0); set(this.skid.g.gain, .55 * Math.min(1, slide) * paved, .05); set(this.skid.b.frequency, 900 + 220 * clamp(speed / 20, 0, 1.6), .08);
    set(this.road.g.gain, lift > .1 || copter ? 0 : clamp(speed / 34, 0, 1.2) * (.34 + .55 * (1 - paved)), .08); set(this.wind.g.gain, this.own ? .20 * clamp(speed / 36, 0, 1.3) ** 2 : 0, .1); const call = this.short > t ? this.shortly : horn || null; if (call !== this.blown) { this.blown = call; if (call) this.choose(call); } set(this.horn.gain, call && !ONCE[call] ? .42 : 0, call === 'train' ? .06 : .012); set(this.out.gain, near, .05); set(this.pan.pan, clamp(pan, -1, 1) * .8, .06);
  }
  /** A short sample of a horn, for the shop. */
  toot(kind) { this.shortly = kind; this.short = this.sound.ctx.currentTime + (ONCE[kind] ? .2 : .55); this.blown = null; }
  /** Gets a horn ready. Those that play by themselves start right away and go on to their end. */
  choose(kind) {
    const c = this.sound.ctx, t = c.currentTime; if (!ONCE[kind]) { const [notes, dull] = REEDS[kind] ?? REEDS.original; this.reeds.forEach((o, i) => { if (notes[i]) o.frequency.setTargetAtTime(notes[i], t, .004); this.levels[i].gain.setTargetAtTime(notes[i] ? 1 / notes.length : 0, t, .004); }); this.box.frequency.setTargetAtTime(dull, t, .004); return; }
    if (this.calling > t) return; this.exit ??= this.sound.way('doors', this.out); const note = (type, f, at, long, level, to = f, filter = 0, q = 1) => { const o = c.createOscillator(), g = c.createGain(), s = t + at; o.type = type; o.frequency.setValueAtTime(f, s); if (Array.isArray(to)) for (const [k, v] of to) o.frequency.linearRampToValueAtTime(v, s + k); else if (to !== f) o.frequency.exponentialRampToValueAtTime(to, s + long); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(level, s + Math.min(.02, long / 4)); g.gain.setValueAtTime(level, s + long * .7); g.gain.linearRampToValueAtTime(0, s + long); if (filter) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = filter; b.Q.value = q; o.connect(b).connect(g); } else o.connect(g); g.connect(this.exit); o.start(s); o.stop(s + long + .02); }; this.calling = t + ONCE[kind](note);
  }
  stop() { this.over = true; for (const s of [...this.bands.map((b) => b.s), this.skid.s, this.road.s, this.wind.s, this.air.s, ...this.drone.map(([o]) => o), ...this.reeds]) try { s?.stop(); } catch { /* already stopped */ } this.pan.disconnect(); this.sound.forget(this.out); }
}
