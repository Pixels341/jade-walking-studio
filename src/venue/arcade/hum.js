// Sounds that go on for as long as something moves: the air of the hockey tables, balls that roll, the puck on the air, the machines of the lanes.
const SORT = {
  air: [['bandpass', 270, .7, .55], ['lowpass', 130, .8, .9], ['bandpass', 1900, .6, .10]],
  slide: [['bandpass', 1650, .7, .8], ['bandpass', 620, .8, .5]],
  balls: [['lowpass', 380, .9, 1.1], ['bandpass', 900, .9, .28]],
  claw: [['bandpass', 340, 3, .5], ['bandpass', 1500, 4, .16]],
  water: [['bandpass', 1500, .7, .5], ['highpass', 3200, .6, .28], ['bandpass', 520, 1, .3]],
  blow: [['bandpass', 720, .8, .9], ['lowpass', 260, .8, .7], ['bandpass', 2600, .7, .25]],
  room: [['bandpass', 420, .5, .30], ['bandpass', 1100, .6, .10]],
};
export class Hum {
  constructor(sound) { this.sound = sound; this.on = new Map(); }
  /** level 0 to 1; bright: how much higher it gets. Has to be said again every frame: what nobody asks for fades away. */
  set(kind, level, bright = 1) {
    const S = this.sound, c = S.ctx; if (!c || S.muted) return; let q = this.on.get(kind); if (!q) { if (level < .004) return; const to = S.way('arcade', S.master); q = { level: 0, bright: 1, quiet: 0, parts: SORT[kind].map(([type, f, Q, k]) => ({ ...S.hiss(type, f, Q, to), f, k })) }; this.on.set(kind, q); }
    q.want = Math.max(q.want ?? 0, level); q.bright = bright;
  }
  tick(dt) {
    const c = this.sound.ctx; if (!c) return; for (const [kind, q] of this.on) { const to = this.sound.muted ? 0 : q.want ?? 0; q.want = 0; q.level += (to - q.level) * (1 - Math.exp(-dt * (to > q.level ? 16 : 9))); q.quiet = q.level < .003 ? q.quiet + dt : 0; for (const p of q.parts) { p.g.gain.setTargetAtTime(q.level * p.k, c.currentTime, .03); p.b.frequency.setTargetAtTime(p.f * q.bright, c.currentTime, .05); } if (q.quiet > 2) this.drop(kind); }
  }
  drop(kind) { const q = this.on.get(kind); this.on.delete(kind); for (const p of q.parts) { try { p.s.stop(); } catch { /* it has stopped already */ } p.s.disconnect(); p.b.disconnect(); p.g.disconnect(); } }
  stop() { for (const k of [...this.on.keys()]) this.drop(k); }
}
