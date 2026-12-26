// The announcer of the battle royale: short shouted lines for the big moments. What matters more comes first; what is no
// longer true by the time there is room for it is not said at all.
const RATE = 16000;
/** What is called out, with the lines for it and how much it matters. wait: at most this often, seconds. */
const LINES = {
  fly: [['fly1', 'fly2', 'fly3'], 2], ramp: [['ramp1', 'ramp2'], 4], dive: [['dive1', 'dive2', 'dive3'], 1], land: [['land1', 'land2', 'land3'], 3], first: [['first1', 'first2'], 3], ko: [['ko1', 'ko2', 'ko3', 'ko4', 'ko5'], 2], two: [['two1', 'two2'], 3], three: [['three1', 'three2'], 4], many: [['many1', 'many2'], 4],
  rifle: [['rifle1'], 1, 40], crate: [['crate1', 'crate2'], 1, 25], heal: [['heal1'], 1, 30], zone: [['zone1', 'zone2', 'zone3'], 3], outside: [['out1', 'out2'], 2, 14], low: [['low1', 'low2'], 1, 25], five: [['five1', 'five2'], 3], three_left: [['three_left1'], 3], last: [['last1', 'last2'], 4], win: [['win1', 'win2', 'win3'], 6], best: [['best1'], 5], lost: [['lost1', 'lost2'], 5], second: [['second1'], 5], over: [['over1', 'over2'], 5],
};
let pack = null;
/** Reads all lines once: where each begins, and the sound itself. */
const read = () => pack ??= window.jadeAsset('announcer').then((b) => { const n = new DataView(b.buffer, b.byteOffset).getUint32(0, true), map = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), pcm = new Int16Array(b.slice(4 + n).buffer); return { map, pcm }; }).catch((e) => { pack = null; throw e; });

export class Announcer {
  /** quieter: what steps back a little while somebody speaks, a gain that is asked for when it is needed. */
  constructor(sound, quieter = () => null) { this.sound = sound; this.quieter = quieter; this.on = true; this.last = {}; this.at = {}; this.said = []; this.t = 0; this.loaded = read().then((p) => { this.pack = p; }).catch(() => { /* then the battle goes without */ }); }
  /** The way of the voice: straight, and a light echo as in a big place. */
  way() { const c = this.sound.ctx; if (this.in && this.c === c) return this.in; this.c = c; const g = this.in = c.createGain(), d = c.createDelay(1), f = c.createBiquadFilter(), w = c.createGain(), r = c.createGain(); g.gain.value = 1.5; d.delayTime.value = .19; f.type = 'lowpass'; f.frequency.value = 1900; w.gain.value = .15; r.gain.value = .26; const to = this.sound.way('announcer', this.sound.room); g.connect(to); g.connect(d); d.connect(f).connect(w).connect(to); f.connect(r).connect(d); this.nodes = [g, d, f, w, r]; return g; }
  /** Calls something out. later: only after this many seconds. */
  say(kind, later = 0) {
    const L = LINES[kind]; if (!this.on || !L) return false; if (L[2] && this.t - (this.at[kind] ?? -99) < L[2]) return false; const job = { kind, rank: L[1], from: this.t + later, until: this.t + later + (L[1] > 2 ? 3.2 : 1.1) }; if (later > 0 || (this.now && job.rank <= this.now.rank)) { if (job.rank >= 5 || !this.next || job.rank >= this.next.rank) { if (this.next && this.next.rank >= 5 && job.rank >= 5) this.then = job; else this.next = job; } return true; } this.speak(job); return true;
  }
  speak(job) {
    const { sound } = this, c = sound.ctx, ids = LINES[job.kind][0]; this.at[job.kind] = this.t; let n = Math.floor(Math.random() * ids.length); if (ids[n] === this.last[job.kind]) n = (n + 1) % ids.length; const id = this.last[job.kind] = ids[n]; this.said.push([+this.t.toFixed(1), id]); if (!c || !this.pack || sound.muted || c.state !== 'running') return; const [at, len] = this.pack.map[id], b = c.createBuffer(1, len, RATE), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = this.pack.pcm[at + i] / 32768;
    this.hush(.05); const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.connect(g).connect(this.way()); s.start(); sound.keep(s, [g]); this.now = { ...job, s, g, end: this.t + len / RATE + .12 }; const q = this.quieter(); if (q) { this.low = q; q.gain.setTargetAtTime(.42, c.currentTime, .05); }
  }
  hush(time = .08) { const o = this.now; if (!o) return; this.now = null; const t = this.c.currentTime; o.g.gain.setTargetAtTime(0, t, time / 3); try { o.s.stop(t + time * 2); } catch { /* it had ended */ } }
  update(dt) {
    this.t += dt; if (this.now && this.t > this.now.end) { this.now = null; if (!this.next || this.next.from > this.t) this.low?.gain.setTargetAtTime(.85, this.c.currentTime, .15); } if (!this.next) { this.next = this.then ?? null; this.then = null; if (this.next) this.next.until = this.t + 4; } const j = this.next; if (!j || j.from > this.t) return; if (this.now && j.rank <= this.now.rank) { if (this.t > j.until && j.rank < 5) this.next = null; return; } this.next = null; if (this.t <= j.until || j.rank >= 5) this.speak(j);
  }
  quiet() { this.next = this.then = null; if (this.c) this.hush(); this.low?.gain.setTargetAtTime(.85, this.c.currentTime, .1); }
  end() { this.quiet(); const n = this.nodes; this.nodes = this.in = null; if (n) setTimeout(() => n.forEach((x) => x.disconnect()), 1200); }
}
