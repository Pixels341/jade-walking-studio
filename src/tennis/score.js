// The rules: how points are counted, and who gets the point when the ball comes down.
import { LONG, SINGLE } from './court.js';
import { R } from './ball.js';
import { box } from './shots.js';

const CALL = ['Love', '15', '30', '40'];
/** How long a match is. games: that many wins, with lead: that many more than the other; at tie each a tiebreak decides. */
export const LENGTHS = { game: { name: 'One game', about: 'about 2 minutes', games: 1, lead: 1, tie: null }, short: { name: 'Short set', about: 'first to 3 games', games: 3, lead: 1, tie: 2 }, set: { name: 'Full set', about: 'first to 6 games, tiebreak at 6 all', games: 6, lead: 2, tie: 6 } };
export class Score {
  constructor(length = 'short', first = 0) { this.length = LENGTHS[length] ? length : 'short'; this.points = [0, 0]; this.games = [0, 0]; this.first = this.server = first ? 1 : 0; this.tie = false; this.winner = null; this.n = 0; }
  get rule() { return LENGTHS[this.length]; }
  /** Whether the next serve comes from the right-hand side. */
  get even() { return (this.points[0] + this.points[1]) % 2 === 0; }
  /** Somebody wins a point. -> 'point', 'game' or 'match' */
  win(who) {
    if (this.winner !== null) return 'match'; const p = this.points, o = 1 - who; this.n++; p[who]++; const need = this.tie ? 7 : 4;
    if (p[who] >= need && p[who] - p[o] >= 2) { this.games[who]++; const g = this.games, { games, lead } = this.rule; this.points = [0, 0]; if (this.tie || (g[who] >= games && g[who] - g[o] >= lead)) { this.winner = who; this.tie = false; return 'match'; } if (this.tie === false && this.rule.tie !== null && g[0] === this.rule.tie && g[1] === this.rule.tie) this.tie = true; this.server = (this.first + g[0] + g[1]) % 2; return 'game'; }
    if (this.tie) { const n = p[0] + p[1], start = (this.first + this.games[0] + this.games[1]) % 2; this.server = (start + Math.floor((n + 1) / 2)) % 2; } return 'point';
  }
  /** What stands on the board for each: 0, 15, 30, 40 or Ad. */
  shown() { const [a, b] = this.points; if (this.tie) return [String(a), String(b)]; const f = (x, y) => (x >= 3 && y >= 3 ? (x > y ? 'Ad' : '40') : ['0', '15', '30', '40'][Math.min(x, 3)]); return [f(a, b), f(b, a)]; }
  /** What the umpire says, the server's points first. */
  call(names) {
    const s = this.server, a = this.points[s], b = this.points[1 - s]; if (this.tie) { const hi = Math.max(a, b); return a === b ? `${a} all` : `${hi} – ${Math.min(a, b)}, ${names[a > b ? s : 1 - s]}`; }
    if (a >= 3 && b >= 3) return a === b ? 'Deuce' : `Advantage ${names[a > b ? s : 1 - s]}`; if (a === b) return a ? `${CALL[a]} all` : 'Love all'; return `${CALL[a]} – ${CALL[b].toLowerCase()}`;
  }
  /** One point more and the game (or the match) is won. -> null or { who, what } */
  get chance() { for (const w of [0, 1]) { const c = Object.assign(new Score(this.length), { points: [...this.points], games: [...this.games], first: this.first, server: this.server, tie: this.tie }), r = c.win(w); if (r === 'match') return { who: w, what: 'Match point' }; if (r === 'game' && w !== this.server) return { who: w, what: 'Break point' }; } return null; }
  pack() { return [this.length, this.points[0], this.points[1], this.games[0], this.games[1], this.first, this.server, this.tie ? 1 : 0, this.winner ?? -1, this.n]; }
  static read(a) { if (!Array.isArray(a) || a.length !== 10 || !LENGTHS[a[0]] || !a.slice(1).every((x) => Number.isInteger(x) && x >= -1 && x < 1e4)) return null; const s = new Score(a[0], a[5]); s.points = [Math.max(0, a[1]), Math.max(0, a[2])]; s.games = [Math.max(0, a[3]), Math.max(0, a[4])]; s.server = a[6] ? 1 : 0; s.tie = !!a[7]; s.winner = a[8] < 0 ? null : a[8] ? 1 : 0; s.n = Math.max(0, a[9]); return s; }
}

/** One rally: is told about every hit and everything that happens to the ball, and says when it is over. sides: -1 or 1 along z for player 0 and 1. */
export class Rally {
  constructor() { this.by = null; this.over = true; }
  /** who hit it, on which half they stand. serving: null or whether it is from the right-hand side. */
  hit(who, side, serving = null) { this.by = who; this.side = side; this.box = serving === null ? null : box(side, serving); this.hops = 0; this.tape = false; this.over = false; this.shots = serving === null ? (this.shots ?? 0) + 1 : 1; }
  /** e: what Ball.step said, p: where. -> null or { to: who gets the point (null: once more), why } */
  event(e, p) {
    if (this.over) return null; const other = 1 - this.by, end = (to, why) => { this.over = true; return { to, why }; };
    if (e === 'tape') { this.tape = true; return null; } if (e === 'fence' && !this.hops) return end(other, this.box ? 'fault' : 'out'); if (e !== 'bounce') return null;
    if (++this.hops > 1) return end(this.by, this.shots === 1 ? 'ace' : 'winner'); const w = R + .02, mine = p.z * this.side > 0;
    if (this.box) { const b = this.box, good = p.x > b.x0 - w && p.x < b.x1 + w && p.z > b.z0 - w && p.z < b.z1 + w && !mine; if (!good) return end(other, 'fault'); if (this.tape) return end(null, 'let'); return null; }
    if (mine) return end(other, 'net'); if (Math.abs(p.x) > SINGLE + w || Math.abs(p.z) > LONG + w) return end(other, 'out'); return null;
  }
}
