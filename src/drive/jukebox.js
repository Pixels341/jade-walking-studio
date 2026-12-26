// Six songs for the jukebox in the diner, composed here in code as they play: no recordings.
import { Radio, at, dice } from './radio.js';

const TWELVE = [0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7], DOOWOP = [[0, 0], [9, 1], [5, 0], [7, 0]], BLUES = [0, 3, 5, 6, 7, 10, 12, 15], SWEET = [0, 2, 4, 7, 9, 12, 14, 16], BOOGIE = [0, 0, 4, 4, 7, 7, 9, 9], third = (r, minor) => [r, r + (minor ? 3 : 4), r + 7];
const sax = (o, n, t, len, level = .085) => { o.note('sawtooth', n, t, len, level, 1500, .03); o.note('square', n, t + .01, len, level * .35, 2100, .04); }, guitar = (o, list, t, len, level = .04) => list.forEach((n, i) => o.note('sawtooth', n, t + i * .006, len, level, 2300, .004)), bass = (o, n, t, len) => o.note('triangle', n, t, len, .32, 640), hum = (o, list, t, len, level = .035) => list.forEach((n) => o.note('sine', n, t, len, level, 1500, .12));
/** Rock and roll in twelve bars: walking bass, piano on the off beat, drums and a lead that answers itself. */
const rock = (key, lead, seed) => (b, i, t, o) => {
  const r = key + at(TWELVE, b), solo = b >= 12 && b % 24 > 11; if (b === 0) { if (i % 4 === 0) guitar(o, third(r + 12), t, .14, .05); if (i > 11 && i % 2 === 0) o.snare(t, .5); return; }
  if (i % 2 === 0) { bass(o, r - 12 + BOOGIE[i / 2] + (i === 14 && b % 2 ? 1 : 0), t, .20); o.hat(t, i % 4 ? .05 : .09); guitar(o, [r, r + (i % 8 > 3 ? 9 : 7)], t, .12, .030); } if (i === 0 || i === 8 || i === 10) o.kick(t, .8); if (i === 4 || i === 12) o.snare(t, .55); if (i % 4 === 2) for (const n of third(r + 24)) o.keys(n, t, .22, .05);
  if (i % 2 === 0 && dice(seed + (solo ? b : b % 4) * 16 + i) > (solo ? .30 : .52)) { const n = key + 24 + at(BLUES, Math.floor(dice(seed + (solo ? b : b % 4) * 7 + i) * 8)); if (lead === 'sax') sax(o, n - 12, t, .22); else if (lead === 'piano') o.keys(n, t, .5, .19), o.keys(n + 12, t, .4, .10); else guitar(o, [n, n + 5], t, .16, .045); }
};
/** A slow dance: three soft notes on every beat, voices behind and a melody on top. */
const slow = (key, lead, seed) => (b, i, t, o) => {
  const [d, minor] = at(DOOWOP, b), r = key + d, c = third(r + 12, minor), third_ = 60 / o.bpm / 3; if (i % 4 === 0) for (let k = 0; k < 3; k++) { for (const n of c) o.keys(n, t + k * third_, .55, k ? .045 : .07); o.hat(t + k * third_, k ? .03 : .055); }
  if (i === 0 || i === 8 || i === 14) bass(o, i === 14 ? r - 5 : r - 12, t, .55); if (i === 0 || i === 8) o.kick(t, .6); if (i === 4 || i === 12) o.snare(t, .26); if (!i && b > 1) hum(o, c.map((n) => n + 12), t, 2.6);
  if (b > 3 && i % 4 === 0 && dice(seed + b % 8 * 4 + i / 4) > .22) { const n = key + 24 + at(SWEET, Math.floor(dice(seed + b % 8 * 9 + i) * 7)), long = dice(seed + b + i) > .6 ? 1.1 : .6; if (lead === 'sax') sax(o, n - 12, t, long, .075); else { o.note('sine', n, t, long, .13, 2600, .03); o.note('sine', n + .06, t, long, .05, 2600, .05); } }
};
export const SONGS = [
  { name: 'Lake Road Rock', bpm: 168, swing: .16, bars: 49, step: rock(45, 'guitar', 3) }, { name: 'Moonlight Drive', bpm: 72, bars: 24, step: slow(48, 'voice', 11) }, { name: 'Two Straws', bpm: 132, swing: .30, bars: 37, step: rock(41, 'sax', 29) },
  { name: 'Counter Stool Boogie', bpm: 152, swing: .28, bars: 49, step: rock(43, 'piano', 41) }, { name: 'Chrome and Roses', bpm: 84, bars: 28, step: slow(46, 'sax', 57) }, { name: 'Last Dance at Eight', bpm: 62, bars: 20, step: slow(43, 'voice', 73) },
];

export class Jukebox extends Radio {
  constructor(sound) { super(sound); this.air.s.stop(); this.wall = sound.ctx.createBiquadFilter(); this.wall.type = 'lowpass'; this.out.disconnect(); this.pan = sound.ctx.createStereoPanner(); this.out.connect(this.wall).connect(this.pan).connect(sound.way('radio')); }
  /** song: number or -1. distance: metres from the listener. inside: 0 to 1. Returns false when the song is over. */
  play(song, { distance, pan, inside }) {
    const c = this.sound.ctx, t = c.currentTime, on = song >= 0, near = 1 / (1 + (distance / 5.5) ** 1.3); this.out.gain.setTargetAtTime(on ? .95 * near * (inside ? 1 : .42) : 0, t, .06); this.wall.frequency.setTargetAtTime(inside ? 9000 : 520, t, .08); this.pan.pan.setTargetAtTime(pan * .7, t, .1);
    if (song !== this.station) { if (this.live) { const old = this.live; old.gain.setTargetAtTime(0, t, .05); setTimeout(() => old.disconnect(), 600); this.live = null; } this.station = song; if (on) { this.live = c.createGain(); this.live.connect(this.bus); this.step = 0; this.next = t + 1.1; this.sound.once('needle', undefined, near * (inside ? 1 : .2)); } } if (!on) return true;
    const p = SONGS[song], beat = 15 / p.bpm; this.bpm = p.bpm; if (this.next < t - .5) this.next = t + .05; while (this.next < t + .16) { const b = Math.floor(this.step / 16), i = this.step % 16; if (b >= p.bars) return this.next > t - .1 ? true : false; if (b === p.bars - 1) { if (!i) { for (const n of third(48)) this.keys(n, this.next, 2.6, .16); this.kick(this.next, .8); } } else p.step(b, i, this.next + (i % 4 === 2 ? beat * 2 * (p.swing ?? 0) : 0), this); this.step++; this.next += beat; } return true;
  }
}
