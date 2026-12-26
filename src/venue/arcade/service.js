// Everything in the arcade that is not a game: the snack counter, vending and change machines, the jukebox, the front desk, balls and cues, lockers, washrooms, bins.
// Messages: { t: 'venue', at: 'arcade', do: 'x', k: what, … }.
import { Vector3 as V } from 'three';
import { Jukebox, SONGS } from '../../drive/jukebox.js';
import { COLD, FOOD, HOT, known, PRICE, Purse, SHELF, SHELF2, ticketsFor, TOYS } from './goods.js';
import { FLOOR } from './hall.js';
import { VEND } from './props.js';

const IB = -29.8, num = (x, a, b) => Math.min(b, Math.max(a, Math.round(Number(x) || 0))), cap = (s) => s[0].toUpperCase() + s.slice(1);
export const BINS = [[-4.20, -.55], [7.05, -20.35], [-.60, IB + .36], [2.97, -33.03], [5.83, -33.03]];
export const BALLS = ['Red', 'Blue', 'Purple', 'Green', 'Gold', 'Galaxy'], WEIGHTS = [8, 10, 12, 14, 16], CUES = [['Wine red', '#7a1f22'], ['Navy blue', '#1f3a66'], ['Forest green', '#1d5a34'], ['Violet', '#5a2a86'], ['Black', '#16161a'], ['Hot pink', '#d42a7e']];

export class Service {
  constructor(A) { this.A = A; this.d = A.drive; this.purse = new Purse(); this.orders = []; this.out = []; this.flaps = [null, null]; this.song = -1; this.turned = 0; this.acts = []; this.runs = new Map(); this.key = 0; this.ball = { look: -1, weight: 14 }; this.bumpers = false; this.show_ = false; try { const o = JSON.parse(localStorage.getItem('jade-arcade') ?? '{}') ?? {}; if (o.ball) this.ball = { look: num(o.ball.look, -1, 5), weight: WEIGHTS.includes(o.ball.weight) ? o.ball.weight : 14 }; this.cue = num(o.cue ?? 0, 0, 5); this.bumpers = !!o.bumpers; } catch { this.cue = 0; } }
  get props() { return this.A.show?.props ?? null; }
  get waiting() { return this.orders.length > 0; }
  get menu() { return this.d.use.menu; }
  /** Something I ordered stands on the counter in front of me. */
  get atHand() { const [a, b] = this.me; return this.out.some((o) => o.mine && o.ready && Math.abs(b - o.z) < 1.5 && a > 6.2); }
  tell(m) { this.A.tell({ do: 'x', ...m }); }
  keep() { try { const o = JSON.parse(localStorage.getItem('jade-arcade') ?? '{}') ?? {}; Object.assign(o, { ball: this.ball, cue: this.cue, bumpers: this.bumpers }); localStorage.setItem('jade-arcade', JSON.stringify(o)); } catch { /* storage is off */ } }
  sound(name, power, a, b) { const L = this.A.lot; if (L) this.A.v.sound(name, L, power, a, b); }
  /** Where I am, along the front and towards the road. */
  get me() { const L = this.A.lot, p = this.d.walk.root.position; return [L.a(p.z), L.b(p.x)]; }
  toast(t, kind = 'info') { this.d.toast(t, kind, 3600); }
  /** A menu; on a seat the mouse goes back to the picture afterwards. */
  ask(title, text, choices, more = {}) { const seat = !!this.A.mine; this.menu.open({ title, text, choices, shut: () => { if (seat && this.A.mine) this.d.over.grab(); }, ...more }); }

  // ---------------------------------------------------------------- the places, once the building stands
  prepare(P) {
    const d = this.d, S = P.spots, L = () => this.A.lot, spot = (x, z, h = 1) => { const p = new V(); return () => { const l = L(); return l ? p.copy(l.spot(x, z, h)) : null; }; }, free = () => !(d.play.mode || d.play.setting) && !!this.props;
    const add = (x, z, r, words, go, o = {}) => d.use.add({ at: spot(x, z), r, words: () => (free() ? (typeof words === 'function' ? words() : words) : null), go, ...o });
    add(S.snack[0].x, S.snack[0].z, 1.5, () => (this.atHand ? null : 'Order something to eat'), () => this.order(null)); add(7.62, -26.92, .60, 'Trade tickets for prizes', () => this.prizes());
    { const p = new V(); d.use.add({ at: () => { const l = L(), o = this.out.find((x) => x.mine && x.ready); return l && o ? p.copy(l.spot(8.0, o.z, 1)) : null; }, r: 1.7, high: true, words: () => { const o = this.out.find((x) => x.mine && x.ready); return o ? `Take your ${FOOD[o.id].name.toLowerCase()}` : null; }, go: () => { const o = this.out.find((x) => x.mine && x.ready); if (o) this.take(o); } }); }
    S.vending.forEach((q, n) => { add(q.x, q.z, .85, () => (this.flaps[n]?.ready ? `Take your ${FOOD[this.flaps[n].id].name}` : this.flaps[n] ? null : n ? 'Buy a snack' : 'Buy a drink'), () => (this.flaps[n]?.ready ? this.grab(n) : this.shop(n))); });
    add(S.change[0].x, S.change[0].z, 1.0, 'Get tokens', () => this.change()); add(S.jukebox[0].x, S.jukebox[0].z, 1.1, 'Choose a song', () => this.songs()); add(S.desk[0].x, S.desk[0].z, 1.25, 'Ask at the front desk', () => this.desk());
    S.cues.forEach((q) => add(q.x, q.z, .62, 'Choose your cue', () => this.cues())); S.console.forEach((q) => add(q.x, q.z, .95, 'Set up the lanes', () => this.console())); S.rack.forEach((q) => add(q.x, q.z, .95, 'Choose a bowling ball', () => this.rack())); add(-10.9, -4.36, .95, 'Open your locker', () => this.locker());
    S.dryer.forEach((q) => add(q.x, q.z, .60, 'Dry your hands', () => this.dry([q.x, FLOOR + .56, -7.35 + .66], 1.6)));
    S.wash.forEach((q, i) => add(q.x, q.z, .62, 'Wash your hands', () => this.wash(i))); S.dryer2.forEach((q) => add(q.x, q.z, .60, 'Dry your hands', () => this.dry([q.x, FLOOR + 1.04, -33.2 + .16], 2.2))); [...S.toilet.map((q) => [q.x + (q.n ? -.62 : .62), q.z]), ...S.urinal.map((q) => [q.x, q.z])].forEach(([x, z], i) => add(x, z, i < 4 ? .80 : .50, 'Flush', () => this.flush(x, z)));
    BINS.forEach(([x, z]) => add(x, z, 1.05, () => { const o = this.A.eat[0].items.find((i) => i.f.how !== 'toy'); return o ? `Throw away your ${o.f.name.toLowerCase()}` : null; }, () => this.toss(x, z))); add(-2.86, IB + .7, .85, 'Staff only: try the door', () => { this.reach([[-2.50, FLOOR + 1.06, IB + .13]], .8); this.sound('rattle', .6, -2.86, IB); this.toast('It is locked. Only the people who work here have a key.'); });
    d.use.add({ at: () => (this.A.eat[0].how === 'stand' && !this.A.eat[0].bite ? d.walk.root.position : null), r: 9, low: true, words: () => (this.A.eat[0].items.length > 1 ? null : this.A.eat[0].verb || null), go: () => this.A.nibble() });
  }

  // ---------------------------------------------------------------- hands
  /** The right hand, or both, go to points of the building (x, height, z) for a moment. */
  reach(points, seconds = 1.0) { this.act = { t: 0, T: seconds, p: points }; const q = points[0], L = this.A.lot, r = this.d.walk.root; if (L) { const s = L.spot(q[0], q[2]); this.face = Math.atan2(s.x - r.position.x, s.z - r.position.z); } }
  hands(dt, body, hold) {
    const a = this.act; if (!a) return; a.t += dt; if (a.t > a.T || this.d.state !== 'foot') { this.act = null; return; } const r = this.d.walk.root, ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, k = ease(a.t / .32) * (1 - ease((a.t - a.T + .36) / .36)), L = this.A.lot; if (a.t < .4 && this.face !== undefined) { const e = Math.atan2(Math.sin(this.face - r.rotation.y), Math.cos(this.face - r.rotation.y)); r.rotation.y += e * (1 - Math.exp(-dt * 11)); r.updateMatrixWorld(true); }
    a.p.forEach(([x, h, z], i) => { const w = a.p.length > 1 ? Math.sin(a.t * 9 + i * 2) * .018 : 0, s = L.spot(x, z, h), p = r.worldToLocal(new V(s.x, s.y, s.z)); p.y += w; hold.touch(body.deltas, body.offset, a.p.length > 1 && i === 0 ? 'left' : 'right', p, k); });
  }

  // ---------------------------------------------------------------- eating and drinking
  order(seat) {
    const one = (id) => ({ text: FOOD[id].name, go: () => this.cook(id, seat) }), back = { text: 'Back', go: () => { this.order(seat); return true; } }, more = seat ? {} : { at: this.spotOf('snack') }, list = (title, L) => ({ text: title, note: `${L.length} kinds`, go: () => { this.ask(title, '', [...L.map(one), back], more); return true; } });
    this.ask('Snack Bar', seat ? 'They bring it to your seat.' : 'Everything is on the house. Take a seat, or eat it as you walk around.', [list('Hot food', HOT), list('Cold drinks', COLD), ...(seat ? [] : [{ text: 'Prizes for tickets', note: `You have ${this.purse.tickets}`, go: () => { this.prizes(); return true; } }])], more);
  }
  spotOf(k) { const L = this.A.lot, q = this.A.show.plan.spots[k][0]; return L.spot(q.x, q.z); }
  cook(id, seat) {
    const E = this.A.eat[0]; if (E.items.length + this.orders.length + this.out.filter((o) => o.mine).length >= 3) { this.toast('Your tray is full. Finish something first.'); return; }
    const f = FOOD[id], S = this.A.show.plan.spots, z = seat ? 0 : this.me[1], k = S[f.from]?.[0], at = k ? [k.x, k.z] : [11.3, -22.6]; this.sound(f.sound, .55, ...at); this.orders.push({ id, seat: !!seat, t: seat ? 3.4 : 1.9 + Math.random() * .5, z: Math.min(-21.3, Math.max(-28.2, z + (this.out.length % 3 - 1) * .26)) }); if (!seat) this.toast(`${f.name}, coming right up!`);
  }
  arrive(o) {
    if (o.seat) { this.sound('ding', .6, ...this.me); if (this.A.eat[0].add(o.id)) this.food(); this.sound(FOOD[o.id].how === 'sip' ? 'clink' : 'tick', .4, ...this.me); return; }
    const key = `m${++this.key}`; this.out.push({ key, id: o.id, z: o.z, mine: true, t: 0 }); this.props.serve(key, o.id, o.z); this.sound('ding', .6, 8.1, o.z); this.tell({ k: 'serve', id: o.id, n: this.key, z: +o.z.toFixed(2) });
  }
  take(o) { o.ready = false; this.reach([[8.12, FLOOR + 1.12, o.z]], .95); this.later(.42, () => { this.props?.taken(o.key); this.out = this.out.filter((x) => x !== o); if (this.A.eat[0].add(o.id)) this.food(); this.tell({ k: 'taken', n: Number(o.key.slice(1)) }); this.sound('clink', .3, 8.1, o.z); }); }
  /** What I hold now, for the other one. */
  food() { this.tell({ k: 'food', L: this.A.eat[0].items.map((o) => [o.id, o.left]) }); }
  toss(x, z) { const E = this.A.eat[0], o = E.items.find((i) => i.f.how !== 'toy'); if (!o) return; this.reach([[x, FLOOR + .8, z]], .9); this.later(.35, () => { E.take(o); this.food(); this.sound('rustle', .5, x, z); this.sound('thud', .2, x, z); }); }

  // ---------------------------------------------------------------- machines
  shop(n, page = 0) {
    const L = n ? SHELF2 : SHELF, T = this.purse.tokens, q = this.A.show.plan.spots.vending[n], per = L.length > 8 ? 7 : 8, part = L.slice(page * per, page * per + per), choices = part.map(([id, row, col]) => ({ text: FOOD[id].name, note: '1 token', off: T < 1, go: () => this.vend(n, id, row, col) })); if (L.length > 8) choices.push({ text: page ? 'Back' : 'More', go: () => { this.shop(n, 1 - page); return true; } });
    this.ask(n ? 'Snacks' : 'Cold drinks', T ? `You have ${T} token${T === 1 ? '' : 's'}.` : 'You have no tokens. The yellow change machine by the front door gives you some.', choices, { at: this.A.lot.spot(q.x, q.z) });
  }
  vend(n, id, row, col, mine = true) { if (mine && !this.purse.pay()) return; if (mine) { this.reach([[VEND[n] + .3275, FLOOR + 1.2, IB + .86]], .9); this.tell({ k: 'vend', n, id, row, col }); } this.sound('cabcoin', .35, VEND[n], IB + .8); this.sound('whirr', .6, VEND[n], IB + .8); const F = this.flaps[n] = { id, mine, ready: false }; this.props.vend(n, id, row, col, () => { F.ready = mine; }); }
  grab(n) { const F = this.flaps[n]; if (this.A.eat[0].items.length >= 3) { this.toast('Your hands are full.'); return; } F.ready = false; this.reach([[VEND[n] - .1, FLOOR + .42, IB + .86]], 1.1); this.later(.5, () => { this.props?.empty(n, F.id); this.flaps[n] = null; if (this.A.eat[0].add(F.id)) this.food(); this.tell({ k: 'empty', n }); this.sound('rustle', .35, VEND[n], IB + .8); }); }
  change() { const P = this.purse; if (P.tokens >= 40) { this.toast(`You have ${P.tokens} tokens. That is plenty!`); return; } P.tokens += 5; P.save(); this.reach([[6.38, FLOOR + .55, -1.36]], 1.1); this.sound('coins', .7, 6.4, -1.3); this.toast(`Five tokens. You have ${P.tokens} now.`); }
  songs() { this.ask('Jukebox', this.song >= 0 ? `Playing: ${SONGS[this.song].name}` : 'Free play. What shall it be?', [...SONGS.map((s, i) => ({ text: s.name, note: i === this.song ? 'playing' : '', go: () => { this.reach([[-1.70, FLOOR + .72, IB + .66]], .9); this.play(i); } })), { text: 'Stop the music', off: this.song < 0, go: () => this.play(-1) }], { at: this.spotOf('jukebox') }); }
  play(i, mine = true) { this.song = i; if (mine) { this.sound('dial', .5, -1.7, IB + .5); this.tell({ k: 'song', n: i }); } }

  // ---------------------------------------------------------------- the front desk, the lanes, the racks
  desk() { this.ask('Front Desk', 'Welcome to Neon Alley! What can we do for you?', [{ text: this.show_ ? 'Light show off' : 'Light show on', note: 'for the whole hall', go: () => this.lights(!this.show_) }, { text: 'Set up the lanes', go: () => { this.console(); return true; } }, { text: 'Choose a bowling ball', go: () => { this.rack(); return true; } }, { text: 'Music', go: () => { this.songs(); return true; } }, { text: 'Trade tickets for prizes', note: `You have ${this.purse.tickets}`, go: () => { this.prizes(); return true; } }, { text: 'Ring the bell', go: () => { this.reach([[-2.35, FLOOR + 1.10, -1.42]], .8); this.later(.28, () => this.sound('bell', .7, -2.35, -1.42)); return true; } }]); }
  lights(on, mine = true) { this.show_ = on; if (this.props) this.props.want = on ? 1 : 0; if (mine) { this.sound(on ? 'cabpower' : 'click', .5, ...this.me); this.tell({ k: 'show', on }); } }
  console() { this.ask('Lane Setup', 'For all four lanes.', [{ text: this.bumpers ? 'Take the bumpers down' : 'Put the bumpers up', note: this.bumpers ? 'gutters are closed' : 'no more gutter balls', go: () => { this.bump(!this.bumpers); this.console(); return true; } }, { text: 'Your ball', note: `${this.ball.look < 0 ? 'Lane color' : BALLS[this.ball.look]}, ${this.ball.weight} lb`, go: () => { this.rack(); return true; } }, { text: this.show_ ? 'Light show off' : 'Light show on', go: () => { this.lights(!this.show_); this.console(); return true; } }, { text: 'Clear the wall of records', go: () => { this.clear(); return true; } }]); }
  bump(on, mine = true) { this.bumpers = on; this.keep(); this.A.show?.rails(on); if (mine) { this.sound('cabmove', .6, ...this.me); this.tell({ k: 'bump', on }); } }
  clear() { try { const o = JSON.parse(localStorage.getItem('jade-arcade') ?? '{}') ?? {}; for (const k of ['bowl', 'hoops', 'trails', 'blocks', 'stars', 'claw']) delete o[k]; localStorage.setItem('jade-arcade', JSON.stringify(o)); } catch { /* storage is off */ } this.boardAt = 0; this.toast('The wall of records is empty again.'); }
  rack() { const b = this.ball; this.ask('Bowling Balls', `Yours: ${b.look < 0 ? 'lane color' : BALLS[b.look].toLowerCase()}, ${b.weight} pounds. A light ball is faster, a heavy one hits harder.`, [...BALLS.map((t, i) => ({ text: t, note: b.look === i ? 'yours' : '', go: () => { b.look = i; this.keep(); this.sound('balls', .5, ...this.me); this.rack(); return true; } })), { text: 'Lighter', note: `${b.weight} lb`, off: b.weight <= 8, go: () => { b.weight -= 2; this.keep(); this.rack(); return true; } }, { text: 'Heavier', note: `${b.weight} lb`, off: b.weight >= 16, go: () => { b.weight += 2; this.keep(); this.rack(); return true; } }]); }
  cues() { this.ask('Cue Rack', 'Which one lies best in your hand?', CUES.map(([t], i) => ({ text: t, note: this.cue === i ? 'yours' : '', go: () => { this.cue = i; this.keep(); this.A.show.dye(0, CUES[i][1]); this.tell({ k: 'cue', n: i }); this.sound('chalk', .5, ...this.me); } }))); }

  // ---------------------------------------------------------------- tickets and prizes
  /** What I throw with: weight, look, and whether the gutters are closed. */
  throwing() { return { w: this.ball.weight, c: this.ball.look }; }
  /** A finished game pays tickets. */
  pay(kind, points, won) { const n = ticketsFor(kind, points, won); this.purse.earn(n); this.sound('ticket', .5, ...this.me); this.toast(`${n} tickets! You have ${this.purse.tickets} now.`, 'good'); }
  won(k) { this.purse.toys.push(k); this.purse.save(); const o = this.records(); this.record('claw', (o.claw ?? 0) + 1); this.toast(`The ${TOYS[k]} is in your locker, beside the lanes.`, 'good'); }
  prizes() {
    const P = this.purse, T = P.tickets, buy = (price, f) => () => { if (P.tickets < price) return; P.tickets -= price; f(); P.save(); this.sound('win', .5, ...this.me); }, pick = (big) => ({ text: big ? 'Big friend' : 'Small friend', note: `${PRICE[big ? 'big' : 'small']} tickets`, off: T < PRICE[big ? 'big' : 'small'], go: () => { this.ask('Who comes with you?', '', TOYS.map((t, i) => ({ text: cap(t), go: buy(PRICE[big ? 'big' : 'small'], () => { P[big ? 'big' : 'toys'].push(i); this.hold((big ? 'big' : 'toy') + i); }) }))); return true; } });
    const one = (id, text, had) => ({ text, note: had ? 'in your locker' : `${PRICE[id]} tickets`, off: had || T < PRICE[id], go: buy(PRICE[id], () => { P[id] = id === 'trophy' ? true : 1; this.hold(id); }) });
    this.ask('Prizes', `You have ${T} ticket${T === 1 ? '' : 's'}. Every game you finish pays some.`, [one('ball', 'Bouncy ball', P.ball), one('balloon', 'Balloon', P.balloon), pick(false), pick(true), one('trophy', 'Golden pin', P.trophy)]);
  }
  /** Takes a prize into the hand, instead of the one that was there. */
  hold(id) { const E = this.A.eat[0]; for (const o of E.items.filter((i) => i.f.how === 'toy')) E.take(o); if (E.items.length) { this.toast('It is in your locker. Your hands are full.'); return; } if (id && E.add(id)) this.sound(FOOD[id].how === 'toy' && FOOD[id].act === 'hug' ? 'squeak' : 'tick', .4, ...this.me); this.food(); }
  locker(page = 0) {
    const P = this.purse, have = this.A.eat[0].items.some((i) => i.f.how === 'toy'), L = [...(P.trophy ? ['trophy'] : []), ...(P.balloon ? ['balloon'] : []), ...(P.ball ? ['ball'] : []), ...[...new Set(P.big)].map((i) => 'big' + i), ...[...new Set(P.toys)].map((i) => 'toy' + i)], count = (id) => (id.startsWith('toy') ? P.toys : id.startsWith('big') ? P.big : [0]).filter((k) => !/\d/.test(id) || k === Number(id.slice(3))).length, per = 6, part = L.slice(page * per, page * per + per); if (!page) this.sound('locker', .5, -11.4, -4.36);
    this.ask('Your Locker', L.length ? 'What you have won. Take something with you?' : 'Still empty. Win something at the claw machines, or trade in your tickets.', [...part.map((id) => ({ text: FOOD[id].name, note: count(id) > 1 ? `${count(id)} of them` : '', go: () => this.hold(id) })), ...(have ? [{ text: 'Put back what you hold', go: () => this.hold(null) }] : []), ...(L.length > per ? [{ text: page ? 'Back' : 'More', go: () => { this.locker(page ? 0 : 1); return true; } }] : [])]);
  }
  records() { try { return JSON.parse(localStorage.getItem('jade-arcade') ?? '{}') ?? {}; } catch { return {}; } }
  record(k, v) { const o = this.records(); if (v > (Number(o[k]) || 0)) { o[k] = v; try { localStorage.setItem('jade-arcade', JSON.stringify(o)); } catch { /* storage is off */ } this.boardAt = 0; return true; } return false; }
  wall() { const o = this.records(), who = this.d.who ?? 'You'; this.props.records([['Bowling', 'bowl', ''], ['Hoops', 'hoops', ''], ['Neon Trails', 'trails', ' won'], ['Block Rush', 'blocks', ' won'], ['Star Guard', 'stars', ''], ['Claw machine', 'claw', ' won']].map(([t, k, u]) => [t, o[k] ? who : '\u2013', o[k] ? `${o[k]}${u}` : '\u2013']).concat([['Tickets', who, String(this.purse.tickets)]])); }

  // ---------------------------------------------------------------- the washrooms
  wash(i) { const q = this.A.show.plan.spots.wash[i], g = q.n ? 1 : -1, x = 4.40 + g * .27; this.reach([[x, FLOOR + .84, q.z - .04 * g], [x, FLOOR + .84, q.z + .04 * g]], 3.0); this.run(i, 2.7); this.tell({ k: 'wash', n: i }); this.later(1.9, () => { this.d.dirt?.wash(); this.d.walk.load = 0; this.d.net?.tellOther({ t: 'wash', only: 'me' }); }); }
  run(i, s) { this.runs.set(i, s); }
  dry([x, h, z], s) { this.reach([[x - .06, h, z], [x + .06, h, z]], s + .3); this.blow = { t: s, x, z }; this.tell({ k: 'dry', x, z, s }); }
  flush(x, z) { this.reach([[x + (x > 4.4 ? .40 : -.40), FLOOR + .98, z]], .9); this.sound('flushing', .6, x, z); this.tell({ k: 'flush', x, z }); }

  // ---------------------------------------------------------------- the line
  greet() { this.food(); if (this.song >= 0) this.tell({ k: 'song', n: this.song }); this.tell({ k: 'show', on: this.show_ }); this.tell({ k: 'bump', on: this.bumpers }); this.tell({ k: 'cue', n: this.cue }); this.tell({ k: 'claws', L: (this.props?.claws ?? []).map((c) => c.toys.reduce((m, t) => m | (t.gone ? 1 << t.k : 0), 0)) }); }
  heard(m) {
    const E = this.A.eat[1], P = this.props; if (m.k === 'food') { if (!Array.isArray(m.L)) return; const L = m.L.slice(0, 3).filter((x) => Array.isArray(x) && known(x[0])); if (L.length === E.items.length && L.every(([id], i) => E.items[i].id === id)) return; E.clear(); for (const [id, left] of L) E.add(id, num(left, 1, 20)); return; }
    if (m.k === 'bite') { const o = E.items[num(m.i, 0, 2)]; if (o) { E.bite = null; E.start(o); } return; } if (!P) return;
    if (m.k === 'serve' && known(m.id)) { const key = 't' + num(m.n, 0, 1e6), z = Math.min(-21, Math.max(-28.5, Number(m.z) || -24)); if (this.out.length < 9) { this.out.push({ key, id: m.id, z, mine: false, t: 0 }); P.serve(key, m.id, z); this.sound('ding', .5, 8.1, z); } } else if (m.k === 'taken') { const key = 't' + num(m.n, 0, 1e6); P.taken(key); this.out = this.out.filter((o) => o.key !== key); }
    else if (m.k === 'vend' && known(m.id)) { const n = num(m.n, 0, 1); if (!this.flaps[n]) this.vend(n, m.id, num(m.row, 0, 5), num(m.col, 0, 5), false); } else if (m.k === 'empty') { const n = num(m.n, 0, 1), F = this.flaps[n]; if (F && !F.mine) { P.empty(n, F.id); this.flaps[n] = null; } }
    else if (m.k === 'song') this.play(num(m.n, -1, SONGS.length - 1), false); else if (m.k === 'show') this.lights(!!m.on, false); else if (m.k === 'bump') this.bump(!!m.on, false); else if (m.k === 'cue') this.A.show.dye(1, CUES[num(m.n, 0, 5)][1]); else if (m.k === 'wash') this.run(num(m.n, 0, 3), 2.7); else if (m.k === 'dry') this.blow = { t: Math.min(3, Math.max(0, Number(m.s) || 0)), x: Number(m.x) || 0, z: Number(m.z) || 0 }; else if (m.k === 'flush') this.sound('flushing', .6, Number(m.x) || 0, Number(m.z) || 0);
    else if (m.k === 'claws' && Array.isArray(m.L)) P.claws.forEach((c, n) => { const g = num(m.L[n], 0, 255); for (const t of c.toys) t.gone = !!(g >> t.k & 1); P.setClaw(n); });
  }

  // ---------------------------------------------------------------- every frame
  later(s, f) { this.acts.push({ t: s, f }); }
  update(dt) {
    const P = this.props, L = this.A.lot, d = this.d; if (!P || !L) return; P.say ??= (...a) => this.sound(...a); if (!this.set) { this.set = true; this.A.show.dye(0, CUES[this.cue][1]); this.A.show.rails(this.bumpers); P.want = this.show_ ? 1 : 0; }
    for (const a of [...this.acts]) if ((a.t -= dt) <= 0) { this.acts = this.acts.filter((x) => x !== a); a.f(); } for (const o of [...this.orders]) if ((o.t -= dt) <= 0) { this.orders = this.orders.filter((x) => x !== o); if (o.seat && !this.A.mine?.sits) { o.seat = false; o.z = -22.3; this.toast(`Your ${FOOD[o.id].name.toLowerCase()} waits for you at the counter.`); } this.arrive(o); }
    for (const o of this.out) { o.t += dt; if (o.t > .75 && o.t - dt <= .75) o.ready = o.mine; if (o.t > 150) { P.taken(o.key); this.out = this.out.filter((x) => x !== o); } }
    // doors that open for whoever comes near: the washrooms, and the stalls
    const who = d.venues?.people ?? []; for (const D of P.doors) { const on = who.some((p) => Math.abs(L.a(p.z) - D.x - .46) < .75 && Math.abs(L.b(p.x) - D.z) < 1.15 && Math.abs(p.y - L.y) < 1.5) ? 1 : 0; if (on !== D.to) { D.to = on; this.sound(on ? 'latch' : 'slideshut', on ? .3 : .22, D.x + .4, D.z); } } for (const D of P.stalls) D.to = who.some((p) => Math.abs(L.b(p.x) - D.z) < .42 && Math.abs(L.a(p.z) - D.x) < .85) ? 1 : 0;
    P.running = new Set(); const S = P.show.plan.spots; for (const [i, t] of this.runs) { if (t <= 0) { this.runs.delete(i); continue; } this.runs.set(i, t - dt); P.running.add(i); this.hum('water', .5, S.wash[i].x, S.wash[i].z); } if (this.blow) { this.blow.t -= dt; if (this.blow.t <= 0) this.blow = null; else this.hum('blow', .5, this.blow.x, this.blow.z); }
    this.music(dt); if ((this.boardAt = (this.boardAt ?? 0) - dt) <= 0) { this.boardAt = 3; this.wall(); }
    if (this.A.eat[0].items.length && !L.within(d.walk.root.position, .5)) { if ((this.gone = (this.gone ?? 0) + dt) > 2) { this.A.eat[0].clear(); this.food(); this.gone = 0; } } else this.gone = 0;
  }
  hum(kind, level, a, b) { const L = this.A.lot, q = L.spot(a, b, 1.2), c = this.d.stage.camera.position; this.A.hum.set(kind, level / (1 + ((q.x - c.x) ** 2 + (q.y - c.y) ** 2 + (q.z - c.z) ** 2) / 24)); }
  music(dt) {
    const s = this.d.sound, P = this.props, L = this.A.lot, c = this.d.stage.camera; if (this.song >= 0) { this.turned += dt * 4.6; if (P.show.shop.far < 40) P.spin(-this.turned); } if (!s.ctx || (this.song < 0 && !this.juke)) return; this.juke ??= new Jukebox(s); const q = L.spot(-1.7, IB + .4, 1), dx = q.x - c.position.x, dz = q.z - c.position.z, far = Math.hypot(dx, dz), e = c.matrixWorld.elements, pan = far > .1 ? (dx * e[0] + dz * e[2]) / far : 0; if (far > 70 && this.song < 0) return;
    if (this.juke.play(far > 70 ? -1 : this.song, { distance: far, pan, inside: L.within(c.position) }) === false) this.play(-1, false);
  }
}
