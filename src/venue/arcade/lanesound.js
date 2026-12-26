// Plays the sounds of the bowling lanes (clatter.js): from where they happen, softer with the distance, and with the echo of the hall.
import { calmly } from '../../calm.js';
import * as Bowl from './bowl.js';
import { hand, HARD, kit } from './clatter.js';

const { min, max, hypot, random, floor } = Math, CROWDED = 60;
/** Real throws, worked out in the background: what one hears of a lane far away. */
function* throws() { const L = []; for (const o of [{ x: -.25, angle: -.0135, speed: 7.8, spin: .7 }, { x: 0, angle: 0, speed: 7.4 }]) { const hits = [], l = new Bowl.Lane(1023, (w, v) => { if (l.hit) hits.push([w, v, l.time - l.hit]); }); l.roll(o); for (let i = 0; l.step(); i++) if (!(i % 24)) yield; L.push(hits); } return L; }

export class LaneSound {
  constructor(drive) { this.d = drive; this.kit = null; this.job = null; this.on = new Map(); this.was = new Map(); this.alive = 0; }
  get sound() { return this.d.sound; }
  /** Makes everything in the background, once. Resolves when it can be heard. */
  prepare() {
    const c = this.sound.ctx; if (this.job || !c) return this.job; const wrap = (...L) => { const b = c.createBuffer(L.length, L[0].length, c.sampleRate); L.forEach((x, i) => b.copyToChannel(x, i)); return b; };
    return this.job = calmly((function* () { return yield* kit(c.sampleRate, yield* throws()); })(), 4, 7).then((K) => {
      const S = this.sound, out = S.way('arcade', S.master), dry = c.createGain(), wet = c.createGain(), thin = c.createBiquadFilter(), hall = c.createConvolver(), dull = c.createBiquadFilter(); thin.type = 'highpass'; thin.frequency.value = 150; thin.Q.value = .5; hall.buffer = wrap(...K.ears); wet.gain.value = 1; dry.connect(out); wet.connect(thin).connect(hall).connect(out);
      // for slow motion: everything deep, dull and far
      dull.type = 'lowpass'; dull.frequency.value = 1500; dull.Q.value = .4; const slowDry = c.createGain(), slowWet = c.createGain(); slowDry.connect(dull); dull.connect(dry); dull.connect(slowWet); slowWet.gain.value = .8; slowDry.gain.value = .52; slowWet.connect(wet);
      this.bus = { dry, wet, slow: slowDry }; this.kit = { once: Object.fromEntries(Object.entries(K.once).map(([k, L]) => [k, L.map((x) => (Array.isArray(x) ? wrap(...x) : wrap(x)))])), long: Object.fromEntries(Object.entries(K.long).map(([k, x]) => [k, wrap(x)])) }; return this;
    }).catch((e) => { console.error('lanes', e); });
  }
  /** Where a place is for the ears: how loud, and from which side. */
  ears(q) { const cam = this.d.stage.camera, m = cam.matrixWorld.elements, x = q.x - cam.position.x, y = q.y - cam.position.y, z = q.z - cam.position.z, far = hypot(x, y, z); return { far, near: 1 / (1 + far * far / 60), pan: max(-.8, min(.8, (x * m[0] + y * m[1] + z * m[2]) / max(1.2, far) * .85)) }; }
  /** One of the takes of a sound, never the same twice in a row. late: seconds from now; rate: pitch and pace; slow: heard in slow motion; echo: how much of the hall. */
  play(name, power, q, { late = 0, rate = 1, slow = false, echo = 1 } = {}) {
    const S = this.sound, c = S.ctx, L = this.kit?.once[name]; if (!L || !c || S.muted || !(power > .004) || this.alive > CROWDED || c.state !== 'running') return false; const { near, pan, far } = this.ears(q); if (far > 45) return false;
    let k = floor(random() * L.length); if (k === this.was.get(name)) k = (k + 1) % L.length; this.was.set(name, k); const s = c.createBufferSource(), a = c.createGain(), b = c.createGain(), p = c.createStereoPanner(), t = c.currentTime + late; s.buffer = L[k]; s.playbackRate.value = rate * (.965 + .07 * random()); a.gain.value = power * near; b.gain.value = power * echo * .34 / (1 + far / 30); p.pan.value = pan; s.connect(a).connect(p).connect(slow ? this.bus.slow : this.bus.dry); s.connect(b).connect(this.bus.wet); s.start(t);
    this.alive++; S.keep(s, [a, b, p]); const done = s.onended; s.onended = (e) => { this.alive--; done(e); }; return true;
  }
  /** Something hit something: what bowl.js reports. */
  hit(what, v, q, o = {}) {
    if (HARD[what]) { const { h, g } = hand(what, v); return this.play(what + h, g * ({ ball: 1.7, pin: 1.2, deck: .74, side: .9 }[what]), q, o); }
    return this.play(what, min(1, v / 3) * ({ drop: .85, back: 1 }[what] ?? 1), q, { echo: .5, ...o });
  }
  /** Goes on for as long as it is said again every frame. rate: the pace, 1 for a ball at 8 metres a second; id: which lane. */
  set(kind, level, q, { rate = 1, echo = .5, id = 0 } = {}) {
    const S = this.sound, c = S.ctx, B = this.kit?.long[kind]; if (!B || S.muted || c.state !== 'running') return; const key = kind + id; let o = this.on.get(key); if (!o) { if (level < .004) return; const s = c.createBufferSource(), a = c.createGain(), b = c.createGain(), p = c.createStereoPanner(); s.buffer = B; s.loop = true; a.gain.value = b.gain.value = 0; s.connect(a).connect(p).connect(this.bus.dry); s.connect(b).connect(this.bus.wet); s.start(0, random() * B.duration); s.playbackRate.value = rate; this.on.set(key, o = { s, a, b, p, level: 0, quiet: 0 }); }
    const { near, pan, far } = this.ears(q); o.want = level * near; o.wet = level * echo * .30 / (1 + far / 30); o.p.pan.setTargetAtTime(pan, c.currentTime, .05); o.s.playbackRate.setTargetAtTime(rate, c.currentTime, .035);
  }
  tick(dt) { const c = this.sound.ctx; if (!c) return; for (const [kind, o] of this.on) { const to = this.sound.muted ? 0 : o.want ?? 0; o.a.gain.setTargetAtTime(to, c.currentTime, to ? .025 : .05); o.b.gain.setTargetAtTime(to ? o.wet : 0, c.currentTime, .05); o.want = 0; o.quiet = to < .003 ? o.quiet + dt : 0; if (o.quiet > 1.2) this.drop(kind); } }
  drop(kind) { const o = this.on.get(kind); this.on.delete(kind); try { o.s.stop(); } catch { /* it has stopped already */ } for (const n of [o.s, o.a, o.b, o.p]) n.disconnect(); }
  stop() { for (const k of [...this.on.keys()]) this.drop(k); }
}
