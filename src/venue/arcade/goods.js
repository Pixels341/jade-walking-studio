// What there is to eat, drink, win and collect in the arcade, and the purse with tokens, tickets and prizes that stays on this computer.
// how: 'bite' is held in the right hand, of a 'pick' one piece after the other is taken, a 'sip' goes through a straw or over the rim.
// grip: where the hand holds it, tip: what has to reach the mouth, both seen from its foot; yaw, tilt: how it turns on the way up; r: how thick it is there. Metres.
const cup = (tip, o = {}) => ({ how: 'sip', bites: 5, grip: [0, .062, 0], r: .037, tip, yaw: Math.PI, tilt: -.10, ...o });
export const FOOD = {
  hotdog: { name: 'Hot dog', how: 'bite', bites: 6, grip: [-.040, .016, 0], r: .024, tip: [.092, .030, 0], yaw: Math.PI / 2, tilt: 0, cuts: [[.097, .030, 0, .036], [.062, .030, 0, .036], [.028, .030, 0, .037], [-.006, .030, 0, .038], [-.040, .030, 0, .040]], from: 'roller', sound: 'sizzle' },
  pretzel: { name: 'Pretzel', how: 'bite', bites: 6, grip: [0, .012, -.052], r: .014, tip: [0, .014, .050], yaw: Math.PI, tilt: -.30, cuts: [[-.024, .012, .056, .034], [.030, .012, .052, .034], [0, .012, .022, .036], [-.052, .012, .016, .040], [.054, .012, .012, .040]], from: 'pretzels', sound: 'latch' },
  pizza: { name: 'Pizza slice', how: 'bite', bites: 6, grip: [0, .006, -.052], r: .012, tip: [0, .012, .080], yaw: Math.PI, tilt: -.12, cuts: [[0, .010, .090, .036], [-.012, .010, .056, .034], [.018, .010, .042, .034], [-.022, .010, .010, .038], [.026, .010, -.004, .038]], from: 'counter', sound: 'ding' },
  nachos: { name: 'Nachos', how: 'pick', bites: 8, piece: 'af_chip', top: .040, low: .030, grip: [0, .016, 0], r: .045, cuts: [[-.05, .038, .02, .020], [-.01, .040, -.03, .020], [-.055, .036, -.022, .022], [.012, .038, .024, .020], [-.028, .040, 0, .024]], from: 'counter', sound: 'crunch' },
  fries: { name: 'Fries', how: 'pick', bites: 8, piece: 'af_fry', top: .108, grip: [0, .040, 0], r: .026, cuts: [[.022, .134, 0, .034], [-.022, .134, .004, .036], [0, .128, -.004, .040], [.024, .116, 0, .036], [-.022, .114, 0, .036]], from: 'counter', sound: 'sizzle' },
  popcorn: { name: 'Popcorn', how: 'pick', bites: 9, piece: 'af_kernel', top: .140, grip: [0, .060, 0], r: .048, cuts: [[.018, .166, .012, .032], [-.022, .160, -.008, .034], [.004, .156, -.024, .034], [0, .150, .018, .040], [0, .142, 0, .050]], from: 'popcorn', sound: 'popping' },
  cone: { name: 'Ice cream', how: 'bite', bites: 6, grip: [0, .070, 0], r: .022, tip: [0, .186, 0], yaw: Math.PI, tilt: -.62, stand: .5, cuts: [[0, .205, 0, .022], [0, .186, .012, .026], [0, .166, -.004, .028], [0, .146, .004, .032], [0, .122, 0, .036]], from: 'cream', sound: 'pour' },
  soda: cup([0, .190, .018], { name: 'Soda', from: 'fountain', sound: 'fizz' }), slush: cup([-.012, .205, .018], { name: 'Slush', from: 'slush', sound: 'pour' }), shake: cup([-.018, .260, -.012], { name: 'Milkshake', from: 'mixer', sound: 'mixer', grip: [0, .090, 0], r: .030 }),
  coffee: cup([-.012, .205, .018], { name: 'Iced coffee', from: 'fountain', sound: 'pour' }), water: cup([0, .180, 0], { name: 'Water', bites: 4, tilt: -1.15, grip: [0, .076, 0], r: .030, from: 'counter', sound: 'clink' }),
};
export const CANS = ['Neon Cola', 'Lime Zap', 'Orange Fizz', 'Grape Pop', 'Blue Comet', 'Plain Fizz'], BAGS = ['Cruncho chips', 'Fire Stix', 'Clouds', 'Sour Worms', 'Moon Bits', 'Pretzels'], BARS = ['Big Strike', 'Pink Lane', 'Eight Ball', 'Mint Spin'];
CANS.forEach((name, i) => { FOOD['can' + i] = cup([0, .118, .024], { name, bites: 4, tilt: -.75, grip: [0, .058, 0], r: .032, sound: 'fizz' }); });
BAGS.forEach((name, i) => { FOOD['bag' + i] = { name, how: 'pick', bites: 6, piece: ['af_chip', 'af_fry', 'af_kernel', '', '', 'af_chip'][i], top: .168, grip: [0, .070, 0], r: .024, sound: 'rustle' }; });
BARS.forEach((name, i) => { FOOD['bar' + i] = { name, how: 'bite', bites: 4, grip: [-.040, .008, 0], r: .012, tip: [.072, .009, 0], yaw: Math.PI / 2, tilt: 0, cuts: [[.075, .009, 0, .034], [.040, .009, 0, .036], [.004, .009, 0, .038], [-.032, .009, 0, .040]], sound: 'rustle' }; });
export const TOYS = ['bear', 'bunny', 'cat', 'penguin', 'frog', 'star', 'duck', 'octopus'], PRICE = { ball: 10, balloon: 40, small: 150, big: 400, trophy: 900 };
// what was won can be carried around, too; act: what somebody does with it
TOYS.forEach((name, i) => { FOOD['toy' + i] = { name: name[0].toUpperCase() + name.slice(1), how: 'toy', act: 'hug', model: 'at_' + i, bites: 1, grip: [0, .075, 0], r: .046, yaw: 0, tilt: 0, size: 1, sound: 'squeak' }; FOOD['big' + i] = { ...FOOD['toy' + i], name: 'Big ' + name, size: 2, grip: [.075, .17, 0], r: .040 }; });
Object.assign(FOOD, { ball: { name: 'Bouncy ball', how: 'toy', act: 'bounce', model: 'own_ball', bites: 1, grip: [0, 0, 0], r: .030, yaw: 0, tilt: 0, sound: 'hoopbounce' }, balloon: { name: 'Balloon', how: 'toy', act: 'wave', model: 'own_balloon', bites: 1, grip: [0, .02, 0], r: .006, yaw: 0, tilt: 0, sound: 'squeak' }, trophy: { name: 'Golden pin', how: 'toy', act: 'lift', model: 'own_trophy', bites: 1, grip: [0, .165, 0], r: .024, yaw: 0, tilt: 0, sound: 'cheer' } });
export const VERB = { hug: 'Hug', bounce: 'Bounce', wave: 'Wave', lift: 'Hold up' };
export const HOT = ['hotdog', 'pretzel', 'nachos', 'pizza', 'fries', 'popcorn'], COLD = ['soda', 'slush', 'shake', 'cone', 'water', 'coffee'];
/** Which shelf of a vending machine holds what: row and place on it. */
export const SHELF = [['can0', 0, 0], ['can1', 0, 1], ['can2', 0, 2], ['can3', 0, 3], ['can4', 0, 4], ['can5', 0, 5], ['water', 5, 2]], SHELF2 = [['bag0', 0, 0], ['bag1', 0, 1], ['bag2', 0, 2], ['bag3', 0, 3], ['bag4', 0, 4], ['bag5', 0, 5], ['bar0', 2, 2], ['bar1', 2, 3], ['bar2', 2, 4], ['bar3', 2, 5]];
export const known = (id) => typeof id === 'string' && Object.hasOwn(FOOD, id);

/** Tokens, tickets and what was won. */
export class Purse {
  constructor() { this.tokens = 5; this.tickets = 0; this.toys = []; this.big = []; this.trophy = false; this.ball = 0; this.balloon = 0; this.load(); }
  read() { try { return JSON.parse(localStorage.getItem('jade-arcade') ?? '{}') ?? {}; } catch { return {}; } }
  load() { const o = this.read().purse, n = (x, a, b) => Math.min(b, Math.max(a, Math.floor(Number(x)) || 0)), list = (x) => (Array.isArray(x) ? x.slice(-60).map((v) => n(v, 0, 7)) : []); if (!o || typeof o !== 'object') return; this.tokens = n(o.tokens, 0, 999); this.tickets = n(o.tickets, 0, 99999); this.toys = list(o.toys); this.big = list(o.big); this.trophy = !!o.trophy; this.ball = n(o.ball, 0, 1); this.balloon = n(o.balloon, 0, 1); }
  save() { const o = this.read(), { tokens, tickets, toys, big, trophy, ball, balloon } = this; o.purse = { tokens, tickets, toys, big, trophy, ball, balloon }; try { localStorage.setItem('jade-arcade', JSON.stringify(o)); } catch { /* storage is off */ } }
  /** Pays with tokens; false when there are not enough. */
  pay(n = 1) { if (this.tokens < n) return false; this.tokens -= n; this.save(); return true; }
  earn(n) { this.tickets += n; this.save(); }
}
/** Tickets for a finished game: what it was, how well it went. */
export function ticketsFor(kind, points, won) { const n = { lane: points / 4, hoops: points / 2, cabinet: 10, pool: 20, hockey: 15 }[kind] ?? 0; return Math.max(5, Math.min(90, Math.round(n + (won ? 20 : 0)))); }
