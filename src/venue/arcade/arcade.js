// Playing in the arcade: who stands at which table, joining the other player's game, the mouse and the keys, and what goes over the line.
// One person alone plays against the computer (or for points). When the second player steps up to the same place, a new game for two begins.
// Messages: { t: 'venue', at: 'arcade', do: 'play' | 'join' | 'again' | 'ask' | 'leave' | 'gone' | 'g', st, … }. Side 0 is whoever was there first.
import { Vector3 as V } from 'three';
import { heads } from '../../drive/land.js';
import { headless } from '../../eyes.js';
import { FLOOR } from './hall.js';
import { HockeyGame, PoolGame } from './table.js';
import { BowlGame, HoopsGame } from './alley.js';
import { CabinetGame } from './cabinet.js';
import { sheet } from './bowl.js';
import { gameById } from './cabinets.js';
import { Hum } from './hum.js';
import { LaneSound } from './lanesound.js';
import { Lens } from './lens.js';
import { Hold } from '../../guns/hold.js';
import { Eater } from './eater.js';
import { BoothGame, ClawGame, SeatGame } from './places.js';
import { Service } from './service.js';

const KIND = { pool: PoolGame, hockey: HockeyGame, lane: BowlGame, hoops: HoopsGame, cabinet: CabinetGame, seat: SeatGame, claw: ClawGame, booth: BoothGame }, seedOf = () => 1 + Math.floor(Math.random() * 99990), SPACE = 'Space';
const typing = (e) => e.altKey || e.metaKey || e.ctrlKey || e.target?.isContentEditable || e.target?.matches?.('input:not([type=range]):not([type=checkbox]):not([type=color]),textarea,select');
/** Every place to play: id, what it is, where E works (along the front, towards the road), how near. solo: for one person only. */
export function stationsOf(plan) {
  return [...plan.pool.map(([a, b], i) => ({ id: 'pool' + i, kind: 'pool', i, at: [[a, b]], r: 2.25, go: 'Play pool' })), ...plan.hockey.map(([a, b], i) => ({ id: 'hockey' + i, kind: 'hockey', i, at: [[a - 1.55, b], [a + 1.55, b], [a, b]], r: 1.25, go: 'Play air hockey' })), ...plan.lanes.map((a, i) => ({ id: 'lane' + i, kind: 'lane', i, at: [[a, plan.foul + 3.1], [a, plan.foul + 1.2]], r: 1.15, go: `Bowl on lane ${i + 1}` })), { id: 'hoops', kind: 'hoops', i: 0, at: plan.hoops.map(([a, b]) => [a - .35, b]), r: 1.05, go: 'Shoot hoops' },
    ...plan.cabinets.map(([a, b, ry, game], i) => ({ id: 'cab' + i, kind: 'cabinet', i, game, at: [[a + Math.sin(ry) * .85, b + Math.cos(ry) * .85]], r: .72, go: `Play ${gameById(game).title}` })),
    ...(plan.spots?.seats ?? []).map((q, i) => ({ id: 'seat' + i, kind: 'seat', i, solo: true, at: [[q.x + Math.sin(q.a) * .15, q.z + Math.cos(q.a) * .15]], r: q.kind === 'stool' ? .80 : .95, top: q.top ?? (q.z < -20 ? .7448 : 0), go: 'Sit down' })), ...(plan.spots?.claw ?? []).map((q, i) => ({ id: 'claw' + i, kind: 'claw', i, solo: true, at: [[q.x, q.z]], r: .75, go: 'Play the claw machine, 1 token' })), ...(plan.spots?.photoin ?? []).map((q, i) => ({ id: 'booth', kind: 'booth', i, solo: true, at: [[q.x, q.z]], r: .95, go: 'Take pictures in the photo booth' }))];
}

export class Arcade {
  constructor(venues) {
    this.v = venues; const d = this.drive = venues.drive; this.mine = this.theirs = null; this.there = null; this.name = 'In the arcade'; this.mouse = true; this.keys = new Set(); this.stations = null; this.lens = new Lens(); this.hum = new Hum(d.sound); this.lanes = new LaneSound(d); this.far = 3; this.service = new Service(this); /** what both have in their hands: mine first */ this.eat = [new Eater(this, true), new Eater(this, false)];
    this.big = document.createElement('div'); this.big.id = 'arcade-pop'; this.big.setAttribute('aria-hidden', 'true'); document.body.append(this.big);
    this.bars = document.createElement('div'); this.bars.id = 'arcade-film'; this.bars.setAttribute('aria-hidden', 'true'); this.bars.innerHTML = '<i></i><i></i><b></b>'; document.body.append(this.bars);
    this.panel = document.createElement('div'); this.panel.id = 'arcade'; this.panel.className = 'hidden'; this.panel.innerHTML = '<div class="top"><strong></strong><span class="turn"></span></div><div class="balls"></div><p class="note"></p><div class="meter"><i></i><b></b></div><div class="spin"><i></i></div><p class="keys"></p>'; document.body.append(this.panel); this.q = Object.fromEntries(['top strong', 'turn', 'balls', 'note', 'meter', 'keys', 'spin'].map((k) => [k.split(' ').pop(), this.panel.querySelector('.' + k)]));
    const on = () => this.mine && d.act === this && d.hands && !d.loading;
    addEventListener('keydown', (e) => { if (!on() || typing(e)) return; if (e.code === SPACE || e.code.startsWith('Arrow')) e.preventDefault(); if (e.repeat) return; this.keys.add(e.code); this.mine.touch(); if (e.code === SPACE) this.mine.down(); else if (e.code === 'KeyV') this.mine.look?.(); else this.mine.tap?.(e.code); }, true);
    addEventListener('keyup', (e) => { this.keys.delete(e.code); if (e.code === SPACE && on()) this.mine.up(); }, true); addEventListener('blur', () => { this.keys.clear(); this.mine?.up(true); });
    const canvas = d.stage.renderer.domElement; canvas.addEventListener('pointerdown', (e) => { if (!on() || e.button) return; if (!d.over.locked && !d.over.open && !d.over.mouse) { d.over.grab(); return; } this.mine.touch(); this.mine.down(); }); addEventListener('pointerup', (e) => { if (on() && !e.button) this.mine.up(); });
    document.addEventListener('mousemove', (e) => { if (!on() || !(d.over.locked || e.target === canvas) || Math.abs(e.movementX) > 260 || Math.abs(e.movementY) > 260) return; this.mine.touch(Math.abs(e.movementX) + Math.abs(e.movementY)); this.mine.move(e.movementX, e.movementY); });
  }
  get lot() { return this.v.lot('arcade'); }
  get show() { return this.v.view?.of('arcade')?.show ?? null; }
  /** Whether the second player is here at all. */
  get two() { const d = this.drive; return !!d.remote && !d.apart; }
  station(id) { return this.stations?.find((s) => s.id === id) ?? null; }
  /** The places get their hints once the building stands. */
  prepare() {
    if (this.stations || !heads.landarcade) return; const d = this.drive; this.stations = stationsOf(heads.landarcade.plan); const p = new V();
    for (const s of this.stations) d.use.add({ at: () => { const L = this.lot; if (!L) return null; const w = d.walk.root.position, a = L.a(w.z), b = L.b(w.x); let best = s.at[0], least = 1e9; for (const q of s.at) { const f = Math.hypot(q[0] - a, q[1] - b); if (f < least) { least = f; best = q; } } return p.copy(L.spot(best[0], best[1], 1)); }, r: s.r, words: () => this.words2(s), go: () => this.step(s) }); this.service.prepare(heads.landarcade.plan);
  }
  words2(s) { if (this.drive.play.mode || this.drive.play.setting) return null; if (s.solo) return this.there?.st === s.id ? null : s.go; return this.there?.st === s.id ? `Join ${this.drive.other}: ${s.go[0].toLowerCase()}${s.go.slice(1)}` : s.go; }

  // ---------------------------------------------------------------- stepping up and away
  step(s) {
    const d = this.drive; if (!this.lot || !this.show || d.state !== 'foot') return; const seed = seedOf(); if (s.solo && this.there?.st === s.id) return; if (s.kind === 'claw' && !this.service.purse.pay()) { d.toast('You need a token. The yellow change machine beside the claw machines gives you some.', 'info', 4200); return; } if (this.two && this.there?.st === s.id) { this.tell({ do: 'join', st: s.id, seed }); this.there.together = true; this.begin(s, 1, seed, true); } else { this.tell({ do: 'play', st: s.id, seed }); this.begin(s, 0, seed, false); }
    const was = d.visit.middle(); d.walk.auto = null; d.walk.held.clear(); d.hold(.85); d.state = 'seat'; d.act = this; this.mine.stand(true); d.visit.glide(was); this.lens.stop(); d.over.keep = true; d.over.grab(); this.keys.clear(); this.panel.classList.remove('hidden'); this.panel.classList.toggle('high', this.mine.st.kind === 'hockey'); this.panel.classList.toggle('side', this.mine.st.kind === 'cabinet'); this.v.sound(s.kind === 'seat' ? 'sit' : 'stepup', this.lot, .5, d.walk.root ? this.lot.a(d.walk.root.position.z) : 0, this.lot.b(d.walk.root.position.x)); d.refresh();
  }
  begin(s, side, seed, together, snap = null) { if (this.mine) this.mine.end(); if (this.theirs?.st.id === s.id) { this.theirs.end(); this.theirs = null; } const was = this.mine; this.mine = new KIND[s.kind](this, s, side, seed, together); if (snap) this.mine.restore?.(snap); if (was?.root) { this.mine.root = was.root; } this.say(); }
  /** Watching the other player at another place, or beside you. */
  watch(s, seed, snap) { this.theirs?.end(); this.theirs = new KIND[s.kind](this, s, -1, seed, false); if (snap) this.theirs.restore?.(snap); }
  again() { const g = this.mine; if (!g) return; if (g.me === 1) { this.tell({ do: 'ask', st: g.st.id }); return; } const seed = seedOf(), first = g.together ? 1 - (g.first ?? 0) : 0; this.tell({ do: 'again', st: g.st.id, seed, first }); this.fresh(seed, first); }
  fresh(seed, first) { const g = this.mine; this.begin(g.st, g.me, seed, g.together); this.mine.first = first; this.mine.open?.(); }
  leave(quick = false) {
    const d = this.drive, g = this.mine; if (!g) return; const was = d.visit.middle(), L = d.map.sites?.find((s) => s.id === 'arcade'), r = d.walk.root; this.see(true); if (!quick) d.hold(.6); this.mine = null; g.end(); g.idle(); d.act = null; d.walk.reset(); if (L) { const [a, b, yaw] = g.out(); r.position.copy(L.spot(a, b, FLOOR)); r.rotation.set(0, yaw, 0); L.push(r.position); } r.updateMatrixWorld(true); if (d.state === 'seat') d.state = 'foot'; if (!quick) d.visit.glide(was);
    this.lens.stop(); this.seen = null; this.film(); this.big.replaceChildren(); this.keys.clear(); this.panel.classList.add('hidden'); this.tell({ do: 'leave', st: g.st.id }); if (g.together && this.there) { this.there = { st: g.st.id }; this.watch(g.st, 1); } d.over.keep = false; if (d.over.on && d.over.view) { d.over.yaw = r.rotation.y; d.over.grab(); } else d.over.drop(); d.refresh();
  }
  /** Shows or hides your own body: whole, without the head (through your eyes), or not at all. */
  see(body = true, head = body) { const a = this.drive.stage.avatar; if (!a) return; const k = `${body}${head}`; if (this.seen === k && this.seenBy === a) return; this.seen = k; this.seenBy = a; a.vrm.scene.visible = !!body; headless(a, !head); }

  // ---------------------------------------------------------------- the line
  tell(m) { this.drive.net?.tellOther({ t: 'venue', at: 'arcade', ...m }); }
  greet() { const g = this.mine; this.service.greet(); if (g) this.tell({ do: 'play', st: g.st.id, seed: g.seed, snap: g.snapshot?.() }); }
  heard(m) {
    if (m.do === 'x') { this.service.heard(m); return; } const s = this.station(m.st), d = this.drive, seed = Number.isInteger(m.seed) && m.seed > 0 && m.seed < 1e5 ? m.seed : 1; if (!s) return; const g = this.mine, here = g?.st.id === s.id;
    if (m.do === 'play') {
      if (here && s.solo) { this.there = { st: s.id }; if (d.net?.role === 'guest') { this.leave(); d.toast(`${d.other} was quicker.`, 'info', 3000); if (this.show) this.watch(s, seed, m.snap); } return; }
      if (here && !g.together) { if (d.net?.role === 'guest') { const n = seedOf(); this.there = { st: s.id, together: true }; this.tell({ do: 'join', st: s.id, seed: n }); this.begin(s, 1, n, true); d.toast(`You play against ${d.other}.`, 'info', 3000); } else this.there = { st: s.id }; return; }
      if (here) return; this.there = { st: s.id }; if (this.show) this.watch(s, seed, m.snap);
    } else if (m.do === 'join') { if (!here || s.solo || g.together || g.me !== 0) { this.tell({ do: 'gone', st: s.id }); return; } this.there = { st: s.id, together: true }; this.begin(s, 0, seed, true); d.toast(`${d.other} joined you. A new game begins!`, 'info', 4000); }
    else if (m.do === 'gone') { if (here && g.together) this.alone(s); }
    else if (m.do === 'again') { const first = m.first ? 1 : 0; if (here && g.together) this.fresh(seed, first); else if (this.theirs?.st.id === s.id) this.watch(s, seed); }
    else if (m.do === 'ask') { if (here && g.together && g.me === 0 && g.over) this.again(); }
    else if (m.do === 'leave') { if (this.there?.st === s.id) this.there = null; if (here && g.together) { d.toast(`${d.other} left the game.`, 'info', 4000); this.alone(s); } else if (this.theirs?.st.id === s.id) { const w = this.theirs; this.theirs = null; w.end(); w.idle(); } }
    else if (m.do === 'g') { const to = here && g.together ? g : this.theirs?.st.id === s.id ? this.theirs : null; if (!to || m.of !== to.seed) return; /* still from the round before */ try { to.heard(m); } catch (e) { console.error('arcade', e); } }
  }
  /** The other one is gone: go on by yourself, from the start. */
  alone(s) { const seed = seedOf(); this.there = null; this.begin(s, 0, seed, false); this.tell({ do: 'play', st: s.id, seed }); }

  // ---------------------------------------------------------------- every frame
  update(dt) {
    this.prepare(); const d = this.drive; if (!this.show) return; if (!this.two) { if (this.there || this.theirs) { const w = this.theirs; this.there = this.theirs = null; w?.end(); w?.idle(); } if (this.mine?.together) { d.toast('You play on alone.', 'info', 3000); this.alone(this.mine.st); } }
    this.dt = dt; this.service.update(dt); this.mine?.update(dt); this.theirs?.update(dt); this.reward(); if (this.mine) this.words3(); this.around(dt); this.hum.tick(dt); this.lanes.tick(dt);
  }
  /** Every game that comes to its end pays tickets, once. */
  reward() {
    const g = this.mine; if (!g || g.over === undefined) return; if (!g.over) { g.paid = false; return; } if (g.paid) return; g.paid = true; const k = g.st.kind, me = g.me, S = this.service; let points = 0, won = false;
    if (k === 'lane') { const T = g.rolls.map((r) => sheet(r).total); points = T[me]; won = g.two && T[me] > T[1 - me]; } else if (k === 'hoops') { points = g.R.score; won = g.together && points > g.r[1 - g.mach].score; } else if (k === 'pool') won = g.s.winner === me; else if (k === 'hockey') won = g.r.score[me] > g.r.score[1 - me]; else if (k === 'cabinet') { const c = g.game, id = g.st.game; won = c.winner === me; if (id === 'stars') S.record(id, c.score[me]); else if (won) S.record(id, (Number(S.records()[id]) || 0) + 1); }
    S.boardAt = 0; S.pay(k, points, won);
  }
  /** One more bite, or sip; whatever there is. */
  nibble() { const E = this.eat[0], o = E.next, i = E.items.indexOf(o); if (o && E.start(o)) this.tell({ do: 'x', k: 'bite', i }); }
  /** The hands of whoever I am, for reaching and holding while standing and walking. */
  get holder() { const a = this.drive.stage.avatar; if (!a) return null; if (this.touching?.avatar !== a) this.touching = new Hold(a); return this.touching; }
  carry(dt, body) { if (!this.show) return; this.eat[0].carry(dt, body); if (this.service.act && this.holder) this.service.hands(dt, body, this.holder); }
  /** Just before the picture, when everybody stands as they will be seen. */
  late() { if (!this.show || !this.dt) return; const dt = this.dt; this.dt = 0; for (const e of this.eat) e.tick(dt); }
  sitting(dt, body, status, live) { const g = this.mine; if (!g) return ''; g.pose(dt, body, status, live); this.drive.ease(dt, body); return g.title; }
  /** Glides from the picture before to where the game wants the camera, and on with every turn of the game (lens.js). */
  camera(dt, cam, c) {
    const g = this.mine; if (!g) return 0; const o = g.view(dt), L = this.lens; c.enabled = false; if (!L.on) L.start(cam.position, cam.getWorldDirection(new V()), cam.fov, Math.min(3.5, Math.max(1, o.p.distanceTo(o.t))));
    const e = L.follow(o, dt); cam.position.set(e.p.x, e.p.y, e.p.z); c.target.set(e.t.x, e.t.y, e.t.z); cam.up.set(0, 1, 0); cam.lookAt(c.target); if (e.roll) cam.rotateZ(e.roll);
    if (L.age > .45) this.see(o.body !== false, o.head !== false && o.body !== false); return e.fov;   // your own body only comes and goes once the camera has left it
  }
  /** Like in the cinema: bars above and below, with a word in the corner. '' takes them away. */
  film(word = '') { if (this.filmed === word) return; this.filmed = word; this.bars.classList.toggle('on', !!word); if (word) this.bars.lastChild.textContent = word; }
  /** A big word over the picture. */
  pop(text, colour = '#ffe27a', small = false) { const e = document.createElement('b'); e.textContent = text; e.style.setProperty('--c', colour); if (small) e.className = 'small'; for (const x of [...this.big.children]) if (!small === !x.className) x.remove(); this.big.append(e); e.addEventListener('animationend', () => e.remove()); }
  /** The hall is never quite silent: air, and now and then something from another corner. */
  around(dt) {
    const d = this.drive, L = this.lot, r = d.walk.root.position; if (!L || !d.sound.ctx || !L.within(r)) return; this.lanes.prepare(); this.hum.set('room', .16); if ((this.far -= dt) > 0) return; this.far = 2.2 + Math.random() * 5; const a = L.a(r.z), b = L.b(r.x), P = this.show?.plan; if (!P) return;
    const [name, power, x, z] = [['poolclick', .35, ...P.pool[0]], ['far', 1, P.lanes[this.mine?.st.id === 'lane3' || this.theirs?.st.id === 'lane3' ? 0 : 3], P.foul - 18], ['puckwall', .3, ...P.hockey[1]], ['cabshoot', .5, ...P.cabinets[0]], ['cablines', .35, ...P.cabinets.at(-1)], ['hoopbounce', .25, ...P.hoops[1]], ['cabcoin', .35, ...P.cabinets[1]]][Math.floor(Math.random() * 7)]; if (name === 'far') this.lanes.play(name, power, L.spot(x, z, .6), { echo: 1.6 }); else if (Math.hypot(x - a, z - b) > 2.5) this.v.sound(name, L, power, x, z);
  }
  key(k) { if (k === 'e') { this.leave(); return true; } return true; }
  words() { return ''; }
  say() { this.said = null; }
  /** The small panel: whose turn, what to do, how hard. */
  words3() {
    const g = this.mine, w = g.words(), key = JSON.stringify([g.title, w.turn, w.note, w.keys, w.balls]); if (key !== this.said) { this.said = key; this.q.strong.textContent = g.title; this.q.turn.textContent = w.turn ?? ''; this.q.note.textContent = w.note ?? ''; this.q.note.style.display = w.note ? '' : 'none'; this.q.keys.innerHTML = (w.keys ?? '') + ' <span><kbd>E</kbd> leave</span>'; this.q.balls.style.display = w.balls ? '' : 'none'; if (w.balls) this.q.balls.innerHTML = w.balls.map((L, k) => `<span class="${k ? 'right' : 'left'}">${L.map(([n, c, inn]) => `<i class="${n > 8 ? 'half' : ''}${inn ? ' in' : ''}" style="--c:${c}">${n}</i>`).join('')}</span>`).join(''); }
    const m = w.meter; this.q.meter.style.display = m ? '' : 'none'; if (m) { const [i, b] = this.q.meter.children; i.style.width = (m.at * 100).toFixed(1) + '%'; b.style.display = m.best ? '' : 'none'; if (m.best) { b.style.left = m.best[0] * 100 + '%'; b.style.width = (m.best[1] - m.best[0]) * 100 + '%'; } } const s = w.spin; this.q.spin.style.display = s ? '' : 'none'; if (s) { const i = this.q.spin.firstChild; i.style.left = 50 - s[0] * 34 + '%'; i.style.top = 50 - s[1] * 34 + '%'; }
  }
}
