// The numbers of the game Last Stop: waves, points, chains, upgrades. Pure, so that the tests can go through them.
const { min, max, round, floor } = Math;
export const LEVELS = { easy: { name: 'Easy', harm: .6, many: .8, tough: .85 }, medium: { name: 'Medium', harm: 1, many: 1, tough: 1 }, hard: { name: 'Hard', harm: 1.4, many: 1.25, tough: 1.2 } };
/** hp: what it takes, pace: metres in a second from to, harm: one blow, size, worth: points for getting one. */
export const KINDS = { walker: { id: 0, hp: 100, pace: [.95, 1.7], harm: 10, size: 1, worth: 200 }, runner: { id: 1, hp: 72, pace: [3.5, 4.3], harm: 8, size: .97, worth: 280, word: 'RUNNER' }, heavy: { id: 2, hp: 420, pace: [1.25, 1.6], harm: 24, size: 1.15, worth: 650, word: 'HEAVY' } };
export const KIND = Object.keys(KINDS);
/** What a wave is made of. n: from 1. players: how many play. */
export function wave(n, players = 1, level = 'medium') {
  const l = LEVELS[level] ?? LEVELS.medium, p = max(1, min(4, players)), total = round((6 + 4 * n + (n > 6 ? (n - 6) * 2 : 0)) * (.55 + .45 * p) * l.many); return { n, total, most: min(34, round((7 + 1.6 * n) * (.65 + .35 * p))), gap: max(.35, 2.1 - .16 * n) / (.7 + .3 * p), runner: n < 2 ? 0 : min(.5, .10 + .05 * (n - 2)), heavy: n < 4 ? 0 : min(.16, .04 + .015 * (n - 4)), tough: l.tough * (1 + .07 * max(0, n - 3)), harm: l.harm * (1 + .03 * max(0, n - 4)), name: NAMES[(n - 1) % NAMES.length] };
}
export const NAMES = ['FIRST TRAIN', 'PLATFORM CHANGE', 'RUSH HOUR', 'HEAVY LUGGAGE', 'NIGHT SHIFT', 'SIGNAL FAILURE', 'STANDING ROOM ONLY', 'NO SERVICE', 'LAST CALL', 'END OF THE LINE'];

export const CHAIN = 6.5, MOST = 8, OVER = 8;
const PART = { head: ['HEADSHOT', 160], body: ['BODY SHOT', 0], arm: ['ARM SHOT', 0], leg: ['LEG SHOT', 0] }, NICK = { head: 70, body: 30, arm: 20, leg: 40 };
/** Your points. Everything you earn goes into a pot first. B puts it away safely, but shortens the chain; if the chain runs out by itself half of the pot is gone, and all of it if you go down. */
export class Score {
  constructor() { Object.assign(this, { safe: 0, pot: 0, chain: 0, longest: 0, left: 0, kills: 0, heads: 0, shots: 0, hits: 0, last: -9, run: 0, charge: 0, time: 0, zone: false, double: 0, card: {} }); }
  rank(id) { return this.card[id] ?? 0; }
  get long() { return CHAIN + 1.4 * this.rank('fuse'); }
  get times() { return min(MOST, 1 + floor(this.chain / 3)); }
  /** Kills until the next step, and how far this one has come. */
  get next() { return this.times >= MOST ? 0 : 3 - this.chain % 3; }
  get all() { return this.safe + this.pot; }
  get two() { return this.zone || this.double > 0; }
  /** A hit that did not finish it. */
  hit(part) { const n = NICK[part] ?? 20; this.hits++; if (this.left > 0) this.left = min(this.long, this.left + .35); return this.take(n, [PART[part]?.[0] ?? 'HIT'], false); }
  /** how: { part, kind, far, melee, back, counter, saved, last, fire } */
  kill({ part = 'body', kind = 'walker', far = 8, melee = false, back = false, counter = false, saved = false, last = false, fire = false } = {}) {
    const K = KINDS[kind] ?? KINDS.walker, words = []; let n = K.worth; if (fire) words.push('BURNED'); else if (melee) { words.push(back ? 'FROM BEHIND' : 'MELEE'); n += back ? 320 : 220; } else { const [w, more] = PART[part] ?? PART.body; words.push(w); n += round(more * (1 + .25 * this.rank('clean'))); if (part === 'head') this.heads++; }
    if (counter) { words.push('COUNTER'); n += 150; } if (saved) { words.push('SAVED A FRIEND'); n += 180; } if (!melee && !fire && far < 2.4) { words.push('POINT BLANK'); n += 70; } if (!fire && far > 17) { words.push('LONG SHOT'); n += 110; } if (this.time - this.last < 1.1) { words.push('RAPID'); n += 60; } if (last) { words.push('LAST ROUND'); n += 80; } if (K.word) words.push(K.word);
    this.run = this.time - this.last < 3.2 ? this.run + 1 : 1; this.last = this.time; this.kills++; this.chain++; this.longest = max(this.longest, this.chain); this.left = this.long; this.charge = min(1, this.charge + (part === 'head' || melee ? .13 : .09)); const got = this.take(n, words, true); if (this.rank('roller') && this.chain > 1) this.pot += got.rolled = round(got.points * .10 * this.rank('roller')); got.streak = STREAK[this.run] ?? ''; return got;
  }
  take(n, words, big) { const times = this.times * (this.two ? 2 : 1), points = n * times; this.pot += points; return { points, times, words, big }; }
  /** Puts the pot away. all: at the end of a wave, for nothing. */
  bank(all = false) { const n = this.pot; if (!n && !all) return 0; this.safe += n; this.pot = 0; if (!all) { this.chain = floor(this.chain / 2); } return n; }
  /** Somebody got you: one step down. */
  hurt() { this.chain = max(0, this.chain - 3); }
  down() { const n = this.pot; this.pot = 0; this.chain = 0; this.left = 0; return n; }
  /** Gives what was lost when the chain ran out, otherwise 0. hold: between two waves time stands still. */
  tick(dt, hold = false) { this.time += dt; this.double = max(0, this.double - dt); if (hold || !this.chain) return 0; this.left -= dt; if (this.left > 0) return 0; this.left = 0; this.chain = 0; const half = floor(this.pot / 2); this.safe += this.pot - half; this.pot = 0; return half; }
}
const STREAK = { 2: 'DOUBLE', 3: 'TRIPLE', 5: 'EXPRESS', 8: 'RUNAWAY TRAIN', 12: 'UNSTOPPABLE' };

/** What can be chosen after a wave. most: how often. now: works at once and is gone. */
export const CARDS = {
  steady: { group: 'WEAPONS', name: 'Firm Hands', text: 'Shots spread and kick 20 % less.', most: 3 }, loads: { group: 'WEAPONS', name: 'Hot Loads', text: 'Every shot does 12 % more.', most: 3 }, quick: { group: 'WEAPONS', name: 'Quick Fingers', text: 'Reloading takes 18 % less time.', most: 3 }, pockets: { group: 'WEAPONS', name: 'Deep Pockets', text: 'Ammo boxes give half as much again.', most: 2 }, edge: { group: 'WEAPONS', name: 'Sharp Edge', text: 'The knife does twice as much and gives back 4 health for each one it gets.', most: 2 },
  fuse: { group: 'SCORE', name: 'Long Fuse', text: 'A chain lasts 1.4 seconds longer.', most: 3 }, clean: { group: 'SCORE', name: 'Clean Shot', text: 'Headshots are worth 25 % more.', most: 3 }, roller: { group: 'SCORE', name: 'High Roller', text: 'Everyone you get in a chain adds another 10 % to the pot.', most: 3 },
  coat: { group: 'SURVIVAL', name: 'Thick Coat', text: 'Blows hurt 15 % less.', most: 3 }, wind: { group: 'SURVIVAL', name: 'Second Wind', text: 'Every one you get gives back 2 health.', most: 3 }, over: { group: 'SURVIVAL', name: 'Overcharge', text: 'Overdrive lasts 2 seconds longer.', most: 3 }, signal: { group: 'SURVIVAL', name: 'Signal Box', text: 'One more flare in every wave.', most: 2 },
  patch: { group: 'RIGHT NOW', name: 'Patch Up', text: 'Back to full health.', now: true }, crates: { group: 'RIGHT NOW', name: 'Full Crates', text: 'All your ammo is filled up.', now: true }, cash: { group: 'RIGHT NOW', name: 'Found Money', text: '2,500 points, safely put away.', now: true }, lanner: { group: 'RIGHT NOW', name: 'Long Case', text: 'A Lanner sniper rifle with 15 rounds. Key 4.', now: true },
};
/** Three different ones out of three different groups. own: { id: rank }, state: { health, ammo } from 0 to 1, gun: whether the sniper rifle is there already. */
export function draw(own, random = Math.random, { health = 1, ammo = 1, gun = false } = {}) {
  const can = Object.entries(CARDS).filter(([id, c]) => (c.now ? !(id === 'patch' && health > .85) && !(id === 'crates' && ammo > .8) && !(id === 'lanner' && gun) : (own[id] ?? 0) < c.most)), out = [], pick = (list) => { if (!list.length) return; const [id] = list[floor(random() * list.length) % list.length]; out.push(id); }; const groups = ['WEAPONS', 'SCORE', 'SURVIVAL', 'RIGHT NOW']; for (let i = groups.length - 1; i > 0; i--) { const j = floor(random() * (i + 1)); [groups[i], groups[j]] = [groups[j], groups[i]]; }
  if (health < .4 && groups.indexOf('RIGHT NOW') > 2) groups.unshift(...groups.splice(groups.indexOf('RIGHT NOW'), 1)); for (const g of groups) if (out.length < 3) pick(g === 'RIGHT NOW' && health < .4 ? can.filter(([id]) => id === 'patch') : can.filter(([, c]) => c.group === g)); while (out.length < 3) { const rest = can.filter(([id]) => !out.includes(id)); if (!rest.length) break; pick(rest); } return out;
}
/** The wheel (Y): what it can stop at, and how often. */
export const WHEEL = [['ammo', 'FULL AMMO', 3], ['health', 'FIRST AID', 3], ['double', 'DOUBLE POINTS, 20 SECONDS', 3], ['charge', 'OVERDRIVE READY', 2], ['flares', 'TWO FLARES', 2], ['jackpot', 'JACKPOT, 5,000 POINTS', 1], ['nothing', 'NOTHING', 2], ['runners', 'THREE RUNNERS', 2]], STAKE = 1500;
export function spin(random = Math.random) { let k = random() * WHEEL.reduce((n, w) => n + w[2], 0); for (const w of WHEEL) if ((k -= w[2]) < 0) return w; return WHEEL[0]; }
