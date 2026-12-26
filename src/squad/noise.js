// The sounds of the game Last Stop, all made here: throats of the dead, flares, the wheel, drops of water. No music.

/** Vowels of a throat: where it is loud, and how sharply. */
const THROAT = { moan: [[430, 6, 1], [820, 8, .55], [2300, 7, .16]], growl: [[310, 4, 1], [640, 6, .7], [1700, 6, .25]], howl: [[620, 7, 1], [1150, 9, .8], [2700, 8, .3]] };

/** Signs for you alone: they have to be heard beside the weapons. */
const SOFT = new Set(['bank', 'lost', 'step', 'charged', 'surge', 'tick', 'card', 'horn', 'calm', 'box', 'drip']);

export class Noise {
  constructor(armed) { this.armed = armed; this.at = {}; this.hum = null; }
  get sound() { return this.armed.drive.sound; }
  /** A way to the ear from a place in the world, or null when it is too far to hear. wide: metres in which it is loud. */
  way(at, power, wide = 7) {
    const s = this.sound, c = s.ctx; if (!c || s.muted || c.state !== 'running' || s.busy > 130) return null; let pan = 0, dull = 1; if (at) { const cam = this.armed.stage.camera, d = at.clone().sub(cam.position), far = d.length(); power *= 1 / (1 + (far / wide) ** 1.5); if (power < .015) return null; pan = far > .4 ? d.dot(d.clone().set(1, 0, 0).applyQuaternion(cam.quaternion)) / far * .85 : 0; dull = Math.max(.12, 1 - far / 34); }
    const p = c.createStereoPanner(), g = c.createGain(), f = c.createBiquadFilter(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.gain.value = power; f.type = 'lowpass'; f.frequency.value = 900 + 11000 * dull; g.connect(f).connect(p).connect(s.way('game', s.room)); return { c, s, to: g, t: c.currentTime, group: { n: 0, nodes: [g, f, p] } };
  }
  tone(w, type, f0, f1, len, level, at = 0, rise = .004) { const { c, s, t } = w, o = c.createOscillator(), g = c.createGain(), T = t + at; o.type = type; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), T + len); g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(level, T + rise); g.gain.exponentialRampToValueAtTime(.0004, T + len); o.connect(g).connect(w.to); o.start(T); o.stop(T + len + .02); s.keep(o, [g], w.group); }
  puff(w, type, f, q, len, level, at = 0, rise = .003) { const { c, s, t } = w, o = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), T = t + at; o.buffer = s.noise; o.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(level, T + rise); g.gain.exponentialRampToValueAtTime(.0004, T + len); o.connect(b).connect(g).connect(w.to); o.start(T, Math.random()); o.stop(T + len + .02); s.keep(o, [b, g], w.group); }
  /** A dead throat. deep: how low, long: seconds. */
  throat(kind, at, power, deep = 1, long = 1) {
    const w = this.way(at, power, 6.5); if (!w) return; const { c, s, t } = w, o = c.createOscillator(), n = c.createBufferSource(), mix = c.createGain(), ng = c.createGain(), env = c.createGain(), f0 = (kind === 'howl' ? 165 : kind === 'growl' ? 62 : 88) * deep * (.92 + Math.random() * .16), wob = c.createOscillator(), wg = c.createGain(), nodes = [mix, ng, env, wg]; o.type = 'sawtooth'; n.buffer = s.noise; n.loop = true; ng.gain.value = kind === 'growl' ? .55 : .35; const curve = kind === 'howl' ? [.7, 1.25, 1.5, 1.1, .6] : kind === 'growl' ? [1, 1.25, .9, .8] : [.8, 1.12, 1, .74]; o.frequency.setValueCurveAtTime(new Float32Array(curve.map((k) => k * f0)), t, long); wob.frequency.value = kind === 'growl' ? 27 + Math.random() * 9 : 9 + Math.random() * 6; wg.gain.value = f0 * (kind === 'growl' ? .22 : .07); wob.connect(wg).connect(o.frequency); o.connect(mix); n.connect(ng).connect(mix);
    for (const [f, q, l] of THROAT[kind]) { const b = c.createBiquadFilter(), g = c.createGain(); b.type = 'bandpass'; b.frequency.value = f * (.9 + Math.random() * .2) * (.75 + .25 * deep); b.Q.value = q; g.gain.value = l * 2.2; mix.connect(b).connect(g).connect(env); nodes.push(b, g); } env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(1, t + long * .22); env.gain.setValueAtTime(1, t + long * .6); env.gain.linearRampToValueAtTime(0, t + long); env.connect(w.to); s.keep(o, nodes, w.group); for (const x of [n, wob]) s.keep(x, [], w.group); for (const x of [o, n, wob]) { x.start(t); x.stop(t + long + .02); }
  }
  /** once per so many seconds at most. */
  often(name, gap) { const now = performance.now() / 1000; if (now - (this.at[name] ?? -9) < gap) return false; this.at[name] = now; return true; }
  play(name, at = null, power = 1) {
    if (SOFT.has(name)) power *= 2.3;
    const say = (n) => { const w = this.way(at, power, n); return w; }; let w; const T = (...a) => this.tone(w, ...a), P = (...a) => this.puff(w, ...a);
    if (name === 'moan') this.throat('moan', at, power, .8 + Math.random() * .45, .9 + Math.random() * .8); else if (name === 'growl') this.throat('growl', at, power, .8 + Math.random() * .4, .45 + Math.random() * .3); else if (name === 'howl') this.throat('howl', at, power, .9 + Math.random() * .25, 1.35);
    else if (name === 'blow') { if ((w = say(8))) { P('lowpass', 420, .8, .13, 1); T('sine', 130, 55, .12, .8); P('bandpass', 1500, 1.2, .04, .4); } }
    else if (name === 'thud') { if ((w = say(8))) { T('sine', 92, 44, .16, .7); P('lowpass', 260, .7, .20, .8, .02); } }
    else if (name === 'flare') { if ((w = say(12))) { P('highpass', 2600, .7, .5, .5); P('bandpass', 5200, .9, 9.5, .085, .05, .3); } }
    else if (name === 'bank') { if ((w = say(9))) [660, 880, 1320].forEach((f, i) => { T('triangle', f, f, .22, .16, i * .06); T('sine', f * 2, f * 2, .12, .05, i * .06); }); }
    else if (name === 'lost') { if ((w = say(9))) [330, 247].forEach((f, i) => T('triangle', f, f * .94, .26, .16, i * .13)); }
    else if (name === 'step') { if ((w = say(9))) { T('triangle', 740, 1110, .10, .12); } }
    else if (name === 'charged') { if ((w = say(9))) { T('sawtooth', 220, 880, .45, .05, 0, .2); T('sine', 880, 1760, .5, .10, .1, .1); } }
    else if (name === 'surge') { if ((w = say(9))) { T('sawtooth', 70, 420, .55, .13, 0, .3); P('bandpass', 1200, .6, .7, .35, 0, .3); } }
    else if (name === 'tick') { if ((w = say(9))) { P('bandpass', 3100, 5, .018, .55); T('triangle', 1500, 1100, .02, .10); } }
    else if (name === 'card') { if ((w = say(9))) { P('bandpass', 900, .8, .10, .35); T('triangle', 520, 780, .12, .10, .03); } }
    else if (name === 'horn') { if ((w = say(9))) for (const f of [185, 233, 277, 370]) { T('sawtooth', f, f * .99, 1.7, .045, 0, .09); T('sawtooth', f, f * .99, .5, .030, 0, .05); } }
    else if (name === 'calm') { if ((w = say(9))) [392, 494, 587].forEach((f, i) => T('sine', f, f, 1.1, .09, i * .11, .02)); }
    else if (name === 'drip') { if ((w = say(5))) { const f = 900 + Math.random() * 700; T('sine', f, f * 1.8, .05, .22); T('sine', f * .8, f * 1.3, .09, .10, .09); } }
    else if (name === 'spark') { if ((w = say(7))) for (let i = 0; i < 6; i++) P('highpass', 3800, .8, .02 + Math.random() * .03, .5, Math.random() * .35); }
    else if (name === 'heart') { if ((w = say(9))) { T('sine', 62, 40, .13, .75); T('sine', 56, 38, .16, .60, .19); } }
    else if (name === 'box') { if ((w = say(7))) { P('bandpass', 1900, 1.4, .05, .6); P('bandpass', 700, 1.2, .10, .5, .08); T('triangle', 310, 220, .06, .25, .09); } }
  }
  /** The station itself: air, a far away hum. */
  ambient(on) {
    const s = this.sound, c = s.ctx; if (!on || !c) { if (this.hum) { for (const x of this.hum.src) try { x.stop(); } catch { /* it had ended */ } for (const x of this.hum.all) x.disconnect(); this.hum = null; } return; } if (this.hum) return;
    const g = c.createGain(), f = c.createBiquadFilter(), n = c.createBufferSource(), o = c.createOscillator(), og = c.createGain(), q = c.createOscillator(), qg = c.createGain(); n.buffer = s.noise; n.loop = true; f.type = 'lowpass'; f.frequency.value = 210; g.gain.value = 0; g.gain.setTargetAtTime(.10, c.currentTime, 1.5); o.type = 'triangle'; o.frequency.value = 60; og.gain.value = .10; q.frequency.value = .07; qg.gain.value = 60; q.connect(qg).connect(f.frequency); n.connect(f).connect(g); o.connect(og).connect(g); g.connect(s.way('game', s.room)); n.start(); o.start(); q.start(); this.hum = { src: [n, o, q], all: [n, f, g, o, og, q, qg] };
  }
}
