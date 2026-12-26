// A tennis match: you against the other player or against the computer. You run by yourself and only swing: when you swing says where the ball goes (shots.js, timed). The ball flies by itself on both computers (ball.js); whoever hits it tells the other one
// where and how, and the side it flies to says whether it was in and who gets the point.
// Messages: { t: 'tennis', do: 'ask' | 'yes' | 'no' | 'cancel' | 'toss' | 'shot' | 'point' | 'again' | 'quit' | 'racket', … }. Player 0 is whoever asked; they stand at the north end.
import * as THREE from 'three';
import { clamp } from '../math.js';
import { personById } from '../people.js';
import { Body, loadLite, nameTag } from '../play/body.js';
import { Ball, G, STEP, path } from './ball.js';
import { LONG, SINGLE, keep } from './court.js';
import { ball as ballMesh, racket } from './racket.js';
import { LENGTHS, Rally, Score } from './score.js';
import { BEST, EARLY, LATE, luck, meet, seen, serve, served, servePlace, shot, strain, strokeFor, timed, waitPlace, within } from './shots.js';
import { DOWN, Swing } from './swing.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { abs, hypot, max, min, atan2, sin, cos, PI, random } = Math, near = (a) => atan2(sin(a), cos(a)), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), num = (x, a, b) => (Number.isFinite(x) ? min(b, max(a, x)) : null);
const typing = (e) => e.altKey || e.metaKey || e.ctrlKey || e.target?.isContentEditable || e.target?.matches?.('input:not([type=range]):not([type=checkbox]):not([type=color]),textarea,select');
/** The computer: how fast it runs (m/s) and reacts (s), how far its swings are off in time (s, more on fast and wide balls), how near the lines it aims (0..1), how hard it hits, how cleverly it picks the open side, how well it sees a ball going out. */
export const LEVELS = {
  easy: { name: 'Easy', about: 'slow and friendly', run: 2.6, wait: .42, err: .055, aim: .40, power: .22, wit: .15, eye: .3, serve: .35 },
  normal: { name: 'Normal', about: 'keeps you running', run: 3.0, wait: .34, err: .040, aim: .66, power: .50, wit: .50, eye: .7, serve: .5 },
  strong: { name: 'Strong', about: 'hits hard and into the corners', run: 3.7, wait: .26, err: .026, aim: .92, power: .80, wit: .85, eye: .95, serve: .75 },
};
const SELF = { run: 3.7, wait: .22 };   // how you run to the ball by yourself
const TOSS = .36, SWING = .18, FLICK = 2.6, HITS = { drive: 'tenhit', serve: 'tenhit', smash: 'tenhit', volley: 'tenhit', slice: 'tenslice', lob: 'tenslice' };
const WHY = { out: 'Out', net: 'Net', winner: 'Winner!', ace: 'Ace!', double: 'Double fault', fault: 'Fault', let: 'Let' };

/** One of the two on the court. kind: 'me', 'them' or 'cpu'. */
export class Player {
  constructor(i, kind, name) { this.i = i; this.side = i ? 1 : -1; this.kind = kind; this.name = name; this.p = { x: 0, z: this.side * 12.3 }; this.clear(); }
  clear() { this.arm = this.hit = this.plan = this.toss = null; this.due = this.again = 0; }
}

export class Tennis {
  constructor(drive) {
    this.d = drive; this.name = 'Playing tennis'; this.on = false; this.ball = new Ball(); this.rally = new Rally(); this.players = []; this.moves = []; this.calm = true; this.their = false; this.phase = 'off'; this.look = 0; this.listen();
    this.panel = document.createElement('div'); this.panel.id = 'tennis'; this.panel.className = 'hidden'; this.panel.innerHTML = '<table><tbody></tbody></table><p class="note"></p><div class="meter"><i></i><b></b></div><p class="keys"></p>'; document.body.append(this.panel); this.q = { rows: this.panel.querySelector('tbody'), note: this.panel.querySelector('.note'), meter: this.panel.querySelector('.meter'), keys: this.panel.querySelector('.keys') };
  }
  get place() { const m = this.d.map; return m && !m.course ? m.court ?? null : null; }
  get view() { return this.d.world?.country?.tennis ?? null; }
  get two() { const d = this.d; return !!d.remote && !d.apart; }
  get me() { return this.players.find((p) => p.kind === 'me') ?? null; }
  /** Who of the people is playing for the computer: they stand nowhere else meanwhile. */
  get guest() { return this.cpu?.set.person ?? this.coming ?? null; }
  // ---------------------------------------------------------------- keys and mouse
  listen() {
    const d = this.d, on = () => this.on && d.act === this && d.hands && !d.loading; addEventListener('keydown', (e) => { if (!on() || typing(e)) return; if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); if (e.repeat) return; if (e.code === 'Space') this.press('drive'); else if (e.code === 'KeyQ') this.press('slice'); else if (e.code === 'KeyR') this.press('lob'); else if (e.code === 'KeyV') this.look = (this.look + 1) % 2; }, true);
    addEventListener('mousemove', (e) => { if (on() && d.over.locked) this.flick(e.movementX, e.movementY, performance.now()); }); const canvas = d.stage.renderer.domElement; canvas.addEventListener('pointerdown', (e) => { if (!on()) return; if (!d.over.locked && !d.over.open && !d.over.mouse) { d.over.grab(); return; } if (e.button === 0) this.press('drive'); else if (e.button === 2) this.press('lob'); });
  }
  /** A quick move of the mouse is a swing too: sideways a drive, up a lob, down a slice. The faster, the harder. */
  flick(x, y, t) { const l = this.moves; l.push([t, x, y]); while (l.length && t - l[0][0] > 60) l.shift(); let dx = 0, dy = 0; for (const m of l) { dx += m[1]; dy += m[2]; } const v = hypot(dx, dy) / 60; if (v < .8) this.calm = true; if (v < FLICK || !this.calm || t - (this.flicked ?? -1e9) < 350) return; this.calm = false; this.flicked = t; l.length = 0; this.press(abs(dy) > abs(dx) * 1.5 ? (dy < 0 ? 'lob' : 'slice') : 'drive', clamp((v - FLICK) / 4.5 + .35, 0, 1), true); }
  key(k) { if (k === 'e') { const t = performance.now(); if (this.phase === 'over' || t - (this.asked ?? -9e9) < 3000) this.leave(); else { this.asked = t; this.d.toast('Press E again to leave the match.', 'info', 2800); } } return true; }
  words() { return ''; }
  // ---------------------------------------------------------------- before a match
  prepare() {
    if (this.hint || !this.place) return; const p = V(), d = this.d; this.hint = d.use.add({ at: () => { const C = this.place; if (!C) return null; const w = d.walk.root.position; return p.set(clamp(w.x, C.x - C.half[0], C.x + C.half[0]), C.top + 1, clamp(w.z, C.z - C.half[1], C.z + C.half[1])); }, r: 1.3, low: true, words: () => (d.play.mode || d.play.setting || this.on || this.busy ? null : this.their && this.theirs2 ? `${d.other} is playing here` : 'Play tennis'), go: () => { if (!(this.their && this.theirs2)) this.menu(); } });
  }
  menu(kind = null) {
    const d = this.d, M = d.use.menu, p = d.walk.root.position, at = V(p.x, 0, p.z), lengths = (go) => Object.entries(LENGTHS).map(([id, l]) => ({ text: l.name, note: l.about, go: () => go(id) }));
    if (!kind) { const cpu = () => { this.menu('cpu'); return true; }; if (!this.two) return cpu(); M.open({ title: 'Tennis', text: 'Who do you want to play?', at, choices: [{ text: `Against ${d.other}`, note: 'you two, one on each side', go: () => { this.menu('them'); return true; } }, { text: 'Against the computer', note: 'three strengths', go: cpu }] }); return true; }
    if (kind === 'them') { M.open({ title: `Tennis against ${d.other}`, text: 'How long do you want to play?', at, choices: lengths((id) => { this.invite(id); return true; }) }); return true; }
    M.open({ title: 'Tennis against the computer', text: 'How strong should the other side be?', at, choices: Object.entries(LEVELS).map(([id, l]) => ({ text: l.name, note: l.about, go: () => { M.open({ title: 'Tennis against the computer', text: 'How long do you want to play?', at, choices: lengths((n) => { this.begin({ kind: 'cpu', length: n, level: id }); }) }); return true; } })) }); return true;
  }
  invite(length) { const d = this.d, ask = this.inviting = { length }, stop = () => { if (this.inviting !== ask) return; this.inviting = null; this.tell({ do: 'cancel' }); }; this.tell({ do: 'ask', length }); d.use.menu.open({ title: `Waiting for ${d.other}`, text: `Tennis: ${LENGTHS[length].name.toLowerCase()}.`, choices: [{ text: 'Cancel', go: stop }], shut: () => setTimeout(stop) }); }
  /** Everybody goes to their end and the first serve is due. kind: 'cpu' or 'them'; mine: 0 or 1. */
  async begin({ kind, length, level = 'normal', mine = 0, first = random() < .5 ? 0 : 1 }) {
    const d = this.d, C = this.place; if (!C || this.busy || this.on || d.state !== 'foot' || d.loading) { if (kind === 'them') this.tell({ do: 'quit' }); return; } this.busy = true; d.use.menu.close(); d.fade.classList.add('on'); this.level = LEVELS[level]; this.settings = { kind, length, level, mine };
    try {
      let set = null; if (kind === 'cpu') { const who = this.coming = d.play.folk.free.at(-1) ?? 'd'; [set] = await Promise.all([loadLite(who), sleep(280)]); } else await sleep(280); if (!d.active || d.state !== 'foot' || !this.place || (kind === 'them' && !this.two)) throw Error('left');
      d.skate.off?.(); if (d.walk.prone.on) d.walk.prone.reset(); d.armed.stow?.(); this.models(); const names = [0, 1].map((i) => (i === mine ? d.who : kind === 'cpu' ? personById(set.person).name : d.other)); this.players = [0, 1].map((i) => new Player(i, i === mine ? 'me' : kind, names[i])); this.score = new Score(length, first); this.faults = 0; this.on = true; this.moves.length = 0;
      if (set) { const b = this.cpu = new Body(set, d.world.root, { name: names[1 - mine] }), P = this.players[1 - mine]; b.swing = new Swing(b.frame); b.racket = racket(1 - mine); d.stage.scene.add(b.racket); b.extra = (D, o, dt) => this.stroke(P, b.swing, D, o, dt, b.root); b.tag = nameTag(names[1 - mine]); b.tag.position.y = b.set.height + .30; b.root.add(b.tag); b.tag.draw?.(); }
      const me = this.me; Object.assign(me.p, this.home(me)); for (const P of this.players) if (P.kind === 'cpu') { Object.assign(P.p, this.home(P)); this.cpu.put(C.x + P.p.x, C.top, C.z + P.p.z, P.side < 0 ? 0 : PI); }
      d.walk.auto = null; d.walk.held.clear(); d.walk.reset(); d.state = 'seat'; d.act = this; const r = d.walk.root; r.position.set(C.x + me.p.x, C.top, C.z + me.p.z); r.rotation.set(0, me.side < 0 ? 0 : PI, 0); r.updateMatrixWorld(true); d.over.keep = true; d.over.grab(); this.cam = null; this.view?.open(me.i); this.next(); this.panel.classList.remove('hidden'); if (this.two) this.tell({ do: 'racket', on: true, cpu: kind === 'cpu' }); d.sound.wake(); d.refresh();
      await d.stage.compiled({ traverse: (f) => { for (const o of [this.cpu?.root, this.cpu?.racket, ...this.things]) o?.traverse(f); } }).catch(() => {}); await sleep(120); this.call(kind === 'cpu' ? `${names[first]} serves` : `${first === mine ? 'You serve' : d.other + ' serves'}`, '#d6ee3c', true);
    } catch (e) { if (e.message !== 'left') { console.error(e); d.toast('The match could not start. Keep the assets folder beside this page.', 'error', 6000); } this.tidy(); if (kind === 'them') this.tell({ do: 'quit' }); } finally { this.coming = null; this.busy = false; d.fade.classList.remove('on'); }
  }
  /** Ball, its trail and shadow, the ring that shows where to stand, and the rackets. */
  models() {
    if (this.things) return; const { stage } = this.d, add = (o) => { o.visible = false; o.frustumCulled = false; o.raycast = () => {}; stage.scene.add(o); return o; }, flat = (g, m) => add(new THREE.Mesh(g.rotateX(-PI / 2), m)), soft = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.sphere = add(ballMesh()); this.shade = flat(new THREE.CircleGeometry(1, 24), soft('#0a1420', .42)); this.ring = flat(new THREE.RingGeometry(.40, .47, 40), soft('#e6ff4a', .75)); this.spot = flat(new THREE.RingGeometry(.07, .15, 24), soft('#ffffff', .8)); this.goal = flat(new THREE.RingGeometry(.40, .43, 40), soft('#ffffff', .45)); this.trail = add(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), soft('#e9ff6a', .20), 14)); this.trail.renderOrder = 4; this.track = []; this.mine = add(racket(0)); this.other = add(racket(1)); for (const o of [this.mine, this.other]) for (const m of o.children) m.visible = true; this.things = [this.sphere, this.shade, this.ring, this.goal, this.spot, this.trail, this.mine, this.other];
  }
  /** Where somebody waits for the next point. */
  home(P) { const s = this.score, serving = s.server === P.i; return serving ? servePlace(P.side, s.even) : waitPlace(P.side, s.even); }
  // ---------------------------------------------------------------- from point to point
  next() { this.phase = 'set'; this.wait = 0; for (const P of this.players) P.clear(); this.rally.over = true; this.shown = null; this.debt = 0; this.toldServe = false; this.write(); }
  get server() { return this.players[this.score.server]; }
  /** You swing. how: 'drive', 'lob' or 'slice'; force 0..1; flick: with the mouse and not with a key. */
  press(how, force = .6, flick = false) {
    const me = this.me; if (!me) return; if (this.phase === 'over') { if (how === 'drive' && !flick && this.time - this.ended > 1.2) this.rematch(); return; }
    if (this.server === me && this.phase === 'ready' && !me.toss) { if (!flick || how === 'lob') { me.toss = { t: 0, free: false }; this.phase = 'toss'; } return; }
    if (this.server === me && this.phase === 'toss') { const T = me.toss; if (T?.free && !me.hit) { const s = served(T.f + SWING - T.best, force); this.meetServe(me, s.side, s.power); } return; }
    if (this.phase === 'rally' && this.rally.by !== me.i && !this.rally.over && !me.hit && this.time >= me.again) this.swingAt(me, how, force);
  }
  /** Your swing at the coming ball starts now. Too early, too late or out of reach: it goes through the air, and you may try again in a moment. */
  swingAt(P, how, force) {
    const plan = P.plan?.at ? P.plan : null, left = plan ? P.due - this.time : 9, off = BEST - left, t = max(.07, left - clamp((left - BEST) * .25, 0, .05)), swing = this.swingOf(P); let q = null, s = null;
    if (plan && off > -EARLY && off < LATE) { const way = path(this.ball, t + .03, 2, this.rally.hops); q = way.reduce((a, b) => (abs(b.t - t) < abs(a.t - t) ? b : a), way[0]); const dx = plan.x - P.p.x, dz = plan.z - P.p.z, k = min(1, SELF.run * t / max(1e-4, hypot(dx, dz))); s = seen(q, { x: P.p.x + dx * k, z: P.p.z + dz * k }, P.side); if (q.n > 1 || !within(s, q.y)) q = null; }
    if (!q) { swing?.go(plan?.kind === 'over' ? 'over' : plan?.kind ?? 'fore', DOWN); P.at = null; P.again = this.time + .50; this.shown = !plan || off <= 0 ? 'Too early' : 'Too late'; this.speed = 0; this.sound('tenswish', .5, { x: P.p.x, y: 1, z: P.p.z }); return; }
    const kind = strokeFor(s, q.y), m = timed(off, kind, force), stretch = clamp(strain(s, q.y) - .7, 0, 1); P.word = m.word; P.hit = { in: t, stroke: kind, how, side: m.side, deep: m.deep, power: m.power * (1 - .3 * stretch), good: m.good - .3 * stretch }; P.at = { x: q.x, y: q.y, z: q.z }; swing?.go(how === 'slice' && kind !== 'over' ? kind[0] + 'slice' : kind, t);
  }
  /** The swing at a thrown ball: SWING seconds from now. */
  meetServe(P, side, power, good = 1) { P.hit = { in: SWING, stroke: 'serve', serve: true, side, power, good }; const b = new Ball().copy(this.ball); for (let i = 0; i < SWING / STEP; i++) b.step(); P.at = { ...b.p }; P.swing.go('serve', SWING); }
  /** The ball leaves the left hand, so high that it comes back to where this person meets it best. */
  release(P) { const h = P.swing.high, y = 1.55 * P.swing.size + .28, up = max(.3, h + .30 - y), vy = Math.sqrt(2 * G * up), all = vy / G + Math.sqrt(2 * .30 / G), from = this.hand(P) ?? { x: P.p.x, y, z: P.p.z - P.side * .4 }, to = { x: P.p.x + .22 * P.side, z: P.p.z - .46 * P.side }; from.y = max(from.y, 1.2); const v2 = Math.sqrt(2 * G * max(.3, h + .30 - from.y)); this.ball.set(from, { x: (to.x - from.x) / all, y: v2 * 1.01, z: (to.z - from.z) / all }); P.toss.free = true; P.toss.best = v2 / G + Math.sqrt(2 * .30 / G); P.toss.f = 0; if (P.kind === 'me' && this.settings.kind === 'them') this.tell({ do: 'toss', p: [from.x, from.y, from.z], v: [this.ball.v.x, this.ball.v.y, this.ball.v.z] }); }
  /** One step of time for the ball: strokes that are due, flight, and what comes of it. */
  tickBall() {
    for (const P of this.players) if (P.hit && (P.hit.in -= STEP) <= 0) this.strike(P); if (this.phase === 'set' || this.phase === 'ready' || (this.phase === 'toss' && !this.server.toss?.free)) return; const e = this.ball.step(); if (!e) return; this.noise(e); if (this.phase !== 'rally') return; const r = this.rally.event(e, this.ball.p); if (e === 'bounce' && !r) this.dust = this.time; if (r && this.players[1 - this.rally.by].kind !== 'them') this.decide(r);
  }
  strike(P) {
    const H = P.hit, b = this.ball, even = this.score.even; P.hit = P.arm = P.plan = null; let s; if (!H) return; if (H.serve) { if (this.phase !== 'toss') return; const high = P.swing.high, good = clamp(H.good - max(0, abs(b.p.y - high) - .07) * 2.1, 0, 1); P.toss = null; s = serve(b.p, P.side, even, { to: H.side, power: H.power, good, second: this.faults > 0 }); this.phase = 'rally'; this.rally.hit(P.i, P.side, even); s.power = .6 + .4 * H.power * good; if (P.kind === 'me') { this.shown = good > .88 && H.power > .8 ? 'Power serve' : null; if (this.shown) this.call('Power serve!', '#8dff9a', true); } }
    else { if (this.phase !== 'rally' || this.rally.by === P.i || this.rally.over) return; s = shot(b.p, P.side, { how: H.how, to: { side: H.side, deep: H.deep }, power: H.power, good: H.good, low: H.low, stroke: H.stroke, volley: this.rally.hops === 0 && abs(b.p.z) < 6.5 }); this.rally.hit(P.i, P.side); s.power = .35 + .65 * H.power; }
    b.set(b.p, s.v, s.n); this.gone(P, s); if (P.kind === 'me' && !H.serve) { this.shown = P.word; if (P.word === 'Perfect') this.call('Perfect!', '#8dff9a', true); } if (P.kind === 'me' && this.settings.kind === 'them') { const { p, v } = b; this.tell({ do: 'shot', p: [p.x, p.y, p.z], v: [v.x, v.y, v.z], n: s.n, how: s.how, power: s.power, serve: !!H.serve }); }
  }
  /** Somebody has hit it: it is on its way to the other one. */
  gone(P, s) { this.track.length = 0; this.sound(HITS[s.how] ?? 'tenhit', .35 + .65 * (s.power ?? .5), this.ball.p); this.speed = Math.round(this.ball.speed * 2.237); const o = this.players[1 - P.i]; o.arm = o.hit = null; o.plan = null; o.planAt = this.time; this.incoming = null; if (s.how === 'serve') this.served = this.speed; }
  /** Out, in, or whose point: says it, counts it and tells the other computer. */
  decide(r) {
    const s = this.score, server = s.server; let { to, why } = r, what = null; if (why === 'fault') { if (++this.faults > 1) { why = 'double'; to = 1 - server; } else to = null; } if (to !== null) { this.faults = 0; what = s.win(to); } const m = { to, why, what, faults: this.faults, score: s.pack() }; if (this.settings.kind === 'them') this.tell({ do: 'point', ...m }); this.settle(m);
  }
  settle({ to, why, what }) {
    const s = this.score, names = this.players.map((p) => (p.kind === 'me' ? 'You' : p.name)); this.rally.over = true; this.phase = 'dead'; this.wait = why === 'fault' || why === 'let' ? 1.0 : 2.3; for (const P of this.players) { P.arm = P.plan = P.toss = null; if (P.hit && !P.hit.serve) P.hit = null; } const mine = to !== null && this.players[to].kind === 'me';
    this.call(why === 'ace' ? `Ace!` : WHY[why] ?? '', to === null ? '#ffe27a' : mine ? '#8dff9a' : '#ff9d8a'); if (what === 'game' || what === 'match') setTimeout(() => this.on && this.call(what === 'match' ? (mine ? 'You win the match!' : `${names[to]} wins the match`) : `Game, ${names[to]}`, mine ? '#8dff9a' : '#ffe27a', what === 'game'), 900); else if (to !== null) setTimeout(() => this.on && this.phase !== 'over' && this.call(s.call(names), '#ffffff', true), 700);
    if (what === 'match') { this.phase = 'over'; this.ended = this.time; setTimeout(() => { if (this.on) this.sound(mine ? 'win' : 'lose', .8); }, 900); } this.shown = null; this.write();
  }
  rematch() { const k = this.settings.kind; if (k === 'them') { if (this.me.i === 0) { const first = 1 - this.score.first; this.tell({ do: 'again', first }); this.fresh(first); } else { this.tell({ do: 'again', please: true }); this.d.toast(`Asked ${this.d.other} for another match.`, 'info', 2500); } } else this.fresh(1 - this.score.first); }
  fresh(first) { this.score = new Score(this.settings.length, first); this.faults = 0; this.next(); }
  call(text, colour, small = false) { if (text) this.d.venues?.arcade?.pop(text, colour, small); }
  // ---------------------------------------------------------------- every frame
  /** In place of walking (drive.js): the match goes on, and your own body with it. */
  sitting(dt, body, status) {
    const d = this.d, { walk } = d, me = this.me, C = this.place; if (!me || !C) return ''; this.time = (this.time ?? 0) + dt; const swing = this.swingOf(me), r = walk.root;
    this.flow(dt); const steps = min(40, Math.floor((this.debt = (this.debt ?? 0) + dt) / STEP)); this.debt -= steps * STEP; for (let i = 0; i < steps; i++) this.tickBall();
    const go = this.steer(me); walk.auto = V(go.x, 0, go.z); walk.hurry = go.run; walk.face = go.face; const was = r.position.clone(); walk.tick(dt, 0, false, body, status); { const x = r.position.x - was.x, z = r.position.z - was.z, k = go.pace && dt > 0 ? clamp(go.pace * dt / max(1e-5, hypot(x, z)), .6, 1.7) : 1; if (go.x || go.z) { r.position.x = was.x + x * k; r.position.z = was.z + z * k; } } me.p.x = r.position.x - C.x; me.p.z = r.position.z - C.z; keep(me.p, me.side); r.position.set(C.x + me.p.x, C.top, C.z + me.p.z); r.updateMatrixWorld(true);
    if (swing) this.stroke(me, swing, body.deltas, body.offset, dt, r); d.ease(dt, body); if (this.cpu) this.think(dt); this.write(); return this.name;
  }
  /** From one phase to the next. */
  flow(dt) {
    const S = this.server; this.wait += this.phase === 'dead' ? -dt : dt; if (this.phase === 'dead' && this.wait <= 0) this.next(); if (this.phase === 'set' && S.kind !== 'them') { const h = this.home(S); if (this.wait > .5 && hypot(S.p.x - h.x, S.p.z - h.z) < .30) { this.phase = 'ready'; this.wait = 0; } }
    if (this.phase === 'set' && S.kind === 'them' && this.wait > .8) this.phase = 'ready'; const T = S.toss; if (T && S.kind !== 'them') { T.t += dt; if (!T.free) { if (T.t >= TOSS) this.release(S); } else { T.f += dt; if (S.kind === 'cpu' && !S.hit && T.f >= T.best - SWING + S.off) this.meetServe(S, (random() - .5) * 2, this.faults ? .5 : this.level.serve, 1 - this.level.err * 3); if (!S.hit && this.ball.p.y < 1.35 && this.ball.v.y < 0) { S.toss = null; this.phase = 'ready'; this.wait = 0; } } }
    if (this.phase === 'ready' && S.kind === 'cpu' && this.wait > 1.25) { S.toss = { t: 0, free: false }; S.off = luck(random) * this.level.err * .45; this.phase = 'toss'; }
    if (this.phase === 'rally') for (const P of this.players) if (P.kind !== 'them' && this.rally.by !== P.i) this.arrange(P);
  }
  swingOf(P) { const d = this.d; if (P.kind === 'me') { const a = d.stage.avatar; if (P.of !== a) { P.of = a; P.swing = new Swing(a); } } else if (P.kind === 'cpu') P.swing = this.cpu.swing; return P.swing; }
  /** The ball comes: finds the place to meet it. The computer also picks its shot and swings in time; you swing yourself. */
  arrange(P) {
    const hops = this.rally.hops, cpu = P.kind === 'cpu', L = cpu ? this.level : SELF; if (P.hit || this.rally.over || (P.plan && (!cpu || P.leave || !P.plan.at || P.due - this.time > .6))) return; const way = path(this.ball, 2.6, 4, hops).filter((q) => q.z * P.side > .1 && !(this.rally.box && !q.n)); this.way = way;
    if (!P.plan && way.length) { P.plan = meet(way, P.p, P.side, { speed: L.run, wait: L.wait }) ?? {}; P.planAt = this.time; P.due = this.time + (P.plan.t ?? 9); if (cpu) { const l = way.find((q, i) => i && q.n > hops && q.n === 1); P.leave = l && (abs(l.x) > SINGLE + .10 || abs(l.z) > LONG + .12) && hops === 0 && random() < L.eye; P.miss = (random() - .5) * 2.4 * L.err; P.ran = hypot((P.plan.x ?? P.p.x) - P.p.x, (P.plan.z ?? P.p.z) - P.p.z); } }
    if (!cpu || P.leave || !P.plan?.at) return; let best = null, least = 1e9; for (const q of way) { if (q.t > .75) break; const s = seen(q, P.p, P.side); if (!within(s, q.y)) continue; const c = strain(s, q.y) + (q.t < .05 ? (.05 - q.t) * 6 : 0); if (c < least) { least = c; best = { q, s }; } } if (!best || best.q.t > .30) return;
    const { q, s } = best, t = max(.03, q.t), kind = strokeFor(s, q.y), o = this.players[1 - P.i], away = o.p.x * P.side > 0 ? -1 : 1, off = luck(random) * L.err * (1 + .8 * clamp((this.ball.speed - 11) / 10, 0, 1) + .7 * clamp(P.ran / 4, 0, 1) + .5 * least), power = clamp(L.power * (.65 + .5 * random()), .1, 1), x = random(); let deep = random() < .12 * L.wit && abs(o.p.z) > 10 ? -1 : random(), how = kind === 'over' ? 'drive' : abs(o.p.z) < 5 && x < .5 ? 'lob' : least > .9 || x < .14 ? 'slice' : 'drive'; if (deep < 0 && how === 'drive') how = 'slice';
    if (abs(off) > EARLY) { this.swingOf(P)?.go(kind, t); P.at = null; P.leave = true; return; } let side = (random() < L.wit ? away * L.aim * (.7 + .3 * random()) : (random() - .5) * 2 * L.aim) + off / .15, low = false; if (abs(side) > 1.2 && random() < .4) { side *= .4; low = true; } const good = .82 + .18 * (1 - abs(off) / EARLY);
    P.hit = { in: t, stroke: kind, how, side, deep, power, good, low }; P.at = { x: q.x, y: q.y, z: q.z }; this.swingOf(P)?.go(how === 'slice' && kind !== 'over' ? kind[0] + 'slice' : kind, t);
  }
  /** Where to run, and which way to look: { x, z: direction and pace, run, face, pace: metres a second }. */
  steer(P) {
    const net = P.side < 0 ? 0 : PI, to = (x, z, most, least = .10) => { const dx = x - P.p.x, dz = z - P.p.z, l = hypot(dx, dz); if (l < least) return { x: 0, z: 0, run: 0, face: net, pace: 0 }; const pace = min(most, max(.8, l * 4.5)), turn = l > 1.6 && abs(dx) > abs(dz) ? clamp(near(atan2(dx, dz) - net), -1, 1) * .8 : 0; return { x: dx / l, z: dz / l, run: clamp((pace - 1.6) / 3.2, 0, 1), face: net + turn, pace }; };
    if (this.phase === 'over') return to(this.home(P).x, this.home(P).z, 1.6, .3); if (this.phase === 'dead') return { x: 0, z: 0, run: 0, face: net, pace: 0 }; const serving = this.server === P;
    if (this.phase === 'set' || (serving && this.phase !== 'rally')) { const h = this.home(P), g = to(h.x, h.z, hypot(h.x - P.p.x, h.z - P.p.z) > 5 ? 4.6 : 2.4, .12); if (serving && this.phase !== 'set') g.face = net - (P.hit ? .15 : .62); return g; }
    // to the ball in time, the last steps as fast as they have to be; after your own shot back to the middle
    const plan = P.plan?.at ? P.plan : null, coming = this.phase === 'rally' && this.rally.by !== P.i && !this.rally.over, L = P.kind === 'cpu' ? this.level : SELF, stay = { x: 0, z: 0, run: 0, face: net, pace: 0 };
    if (P.hit && P.at) { const x = P.at.x - (seen(P.at, P.p, P.side).out > .06 ? .72 : -.61) * P.side, z = P.at.z + .46 * P.side; return to(x, z, clamp(hypot(x - P.p.x, z - P.p.z) / max(.05, P.hit.in), 2.2, L.run), .05); }
    if (coming) return !plan || P.leave || this.time - P.planAt < L.wait ? stay : to(plan.x + (P.miss ?? 0), plan.z, L.run, .07); const o = this.players[1 - P.i]; return this.phase === 'rally' ? to(-o.p.x * .18, P.side * (LONG + .45), L.run * .75, .25) : to(P.p.x, P.p.z, 1);
  }
  /** Arms, chest and head of somebody who plays. root: where they stand. */
  stroke(P, swing, D, offset, dt, root) {
    const S = root.scale.x || 1, C = this.place; if (!C) return; const here = (p) => root.worldToLocal(V(C.x + p.x, C.top + p.y, C.z + p.z)).divideScalar(S), b = here(this.ball.p), serving = this.server === P && ['ready', 'toss', 'set'].includes(this.phase), plan = P.plan?.at ? here(P.plan.at) : null, eye = V(0, swing.mid ? swing.mid.y + .22 : 1.5, 0), w = V().subVectors(b, eye), s = { run: clamp((P.kind === 'me' ? this.d.walk.run : this.cpu.walk.run) * 1.4, 0, 1), look: { yaw: clamp(atan2(w.x, w.z), -1.1, 1.1), pitch: clamp(atan2(w.y, hypot(w.x, w.z)), -.6, .75) } };
    if (P.hit || swing.busy) s.ball = P.at ? here(P.at) : null; else if (plan && this.phase === 'rally' && this.rally.by !== P.i && P.due - this.time < .85 && this.time >= P.again) { s.load = 1; s.side = this.rallyStroke(P, plan); }
    if (serving) { const T = P.toss; if (T) { const u = clamp(T.t / TOSS, 0, 1); s.load = clamp((T.t - .08) / .45, 0, 1); s.side = 'over'; const up = swing.mid.clone().add(V(.17, -.30 + .86 * u * u * (3 - 2 * u), .36 + .05 * u)); s.left = T.free ? up.lerp(swing.mid.clone().add(V(.24, -.30, .26)), clamp((T.f - .30) / .4, 0, 1)) : up; } else if (this.phase === 'ready' || this.phase === 'set') s.left = swing.mid.clone().add(V(.14, -.40, .33)); if (!T) { s.look = { yaw: 0, pitch: -.08 }; } }
    swing.pose(D, offset, dt, s);
  }
  rallyStroke(P, p) { const k = strokeFor({ out: -p.x, on: p.z }, p.y); return k === 'over' ? 'over' : P.arm?.how === 'slice' ? k[0] + 'slice' : k; }
  /** The computer player runs and swings. */
  think(dt) { const b = this.cpu, P = this.players.find((p) => p.kind === 'cpu'), C = this.place, go = this.steer(P), at = b.root.position, x = at.x, z = at.z; b.step(dt, { go: go.x || go.z ? V(go.x, 0, go.z) : null, run: go.run, face: go.face }); const k = go.pace && dt > 0 ? clamp(go.pace * dt / max(1e-5, hypot(at.x - x, at.z - z)), .5, 1.9) : 1; if (go.x || go.z) { at.x = x + (at.x - x) * k; at.z = z + (at.z - z) * k; } P.p.x = at.x - C.x; P.p.z = at.z - C.z; keep(P.p, P.side); at.set(C.x + P.p.x, C.top, C.z + P.p.z); }
  /** The middle of somebody's left hand, on the court. */
  hand(P) { const C = this.place, a = this.d.stage.avatar, r = this.d.remote; const at = (n) => (P.kind === 'me' ? a?.bones.get(n)?.node.getWorldPosition(V()) : P.kind === 'cpu' ? this.cpu.spot(n) : r?.spot(n)) ?? null, p = at('leftHand'); if (!p) return null; const m = at('leftMiddleProximal') ?? p, t = at('leftThumbDistal') ?? m; p.lerp(m, .95).lerp(t, .30); return { x: p.x - C.x, y: p.y - C.top + .02, z: p.z - C.z }; }
  /** After all skeletons stand (drive.js): rackets into hands, the ball, its shadow and the marks on the ground. */
  after(dt) {
    this.prepare(); const d = this.d, r = d.remote, C = this.place; if (this.on && (!C || (this.settings.kind === 'them' && !this.two))) { d.toast(`${d.other} is gone. The match is over.`, 'info', 4000); this.leave(); } if (!r && this.their) this.their = this.theirs2 = false; if (!this.things) { if (!this.their) return; this.models(); }
    const show = this.their && r?.avatar && r.body.scene.visible && r.group.visible && !d.apart; this.other.visible = !!show; if (show) { if (this.theirOf !== r.avatar) { this.theirOf = r.avatar; this.theirSwing = new Swing(r.avatar); } const p = r.spot('rightHand'), q = r.turn('rightHand'); if (p && q && this.theirSwing.ready) this.theirSwing.place(this.other, p, q); } if (!this.on) return;
    const me = this.me, a = d.stage.avatar, b = a?.bones.get('rightHand')?.node; this.mine.visible = !!b && !!me.swing?.ready; if (this.mine.visible) me.swing.place(this.mine, b.getWorldPosition(V()), b.getWorldQuaternion(new THREE.Quaternion()).multiply(a.restRotInv)); const c = this.cpu; if (c?.swing.ready) { c.swing.place(c.racket, c.spot('rightHand'), c.root.getWorldQuaternion(new THREE.Quaternion()).multiply(c.world.get('rightHand'))); c.racket.visible = c.root.visible; c.trim?.(d.stage.camera.position.distanceTo(c.root.position)); }
    const S = this.server, held = ['set', 'ready'].includes(this.phase) || (this.phase === 'toss' && !S.toss?.free); if (held) { const h = this.hand(S); if (h) this.ball.set(h, { x: 0, y: 0, z: 0 }); this.track.length = 0; this.slip = null; }
    const p = this.ball.p, O = V(C.x + p.x, C.top + p.y, C.z + p.z); if (this.slip) { this.slip.multiplyScalar(Math.exp(-dt * 11)); O.add(this.slip); if (this.slip.lengthSq() < 1e-5) this.slip = null; } this.sphere.visible = true; const v = this.ball.v; this.sphere.rotateOnWorldAxis(V(v.z, 0, -v.x).normalize().lengthSq() ? V(v.z, 0, -v.x).normalize() : V(1, 0, 0), dt * (held ? 0 : 4 + this.ball.speed * (this.ball.n >= 0 ? 1 : -1))); this.sphere.position.copy(O);
    this.shade.visible = !held && p.y < 9 && abs(p.x) < C.half[0] && abs(p.z) < C.half[1]; this.shade.position.set(O.x, C.top + .012, O.z); this.shade.scale.setScalar(.055 + p.y * .014); this.shade.material.opacity = .46 / (1 + p.y * .45);
    this.track.unshift(O.clone()); this.track.length = min(this.track.length, 14); const M = new THREE.Matrix4(), I = new THREE.Quaternion(), quick = !held && this.ball.speed > 7; this.trail.visible = quick; if (quick) { for (let i = 0; i < 14; i++) { const q = this.track[i] ?? O, k = i ? .036 * (1 - i / 14) : 0; M.compose(q, I, V(k, k, k)); this.trail.setMatrixAt(i, M); } this.trail.instanceMatrix.needsUpdate = true; }
    const coming = this.phase === 'rally' && this.rally.by !== me.i && !this.rally.over, plan = coming && me.plan?.at ? me.plan : null, left = plan ? me.due - this.time - BEST : 9, help = !!plan && !me.hit && left > -LATE && left < 1.1 && this.time >= me.again && !(this.settings.kind === 'cpu' && this.settings.level === 'strong'); this.ring.visible = this.goal.visible = help;
    if (help) { /* the outer ring closes around your feet: swing when it meets the inner one */ for (const o of [this.ring, this.goal]) o.position.set(C.x + me.p.x, C.top + (o === this.ring ? .015 : .013), C.z + me.p.z); this.ring.scale.setScalar(1 + clamp(left, -.12, 1.1) * 2.4); this.ring.material.color.set(abs(left) < .05 ? '#8dff9a' : abs(left) < .15 ? '#e6ff4a' : '#ffffff'); }
    const land = coming && this.rally.hops === 0 ? this.way?.find((q) => q.n > 0) : null; this.spot.visible = !!land; if (land) this.spot.position.set(C.x + land.x, C.top + .013, C.z + land.z); this.view?.score({ names: this.players.map((q) => q.name), games: this.score.games, shown: this.phase === 'over' ? ['', ''] : this.score.shown(), server: this.score.server });
  }
  /** Behind your own end, or closer behind you (V). */
  camera(dt, cam, c) {
    const me = this.me, C = this.place; if (!me || !C) return 0; const s = me.side, close = this.look === 1, b = this.ball.p, px = me.p.x, pz = abs(me.p.z), want = close ? { p: V(px * .92, 2.25, s * (pz + 3.7)), t: V(px * .55 + b.x * .16, 1.05, -s * 4), f: 58 } : { p: V(px * .42, 4.7, s * (max(11.6, pz) + 6.6)), t: V(px * .30 + b.x * .10, .55, s * 1.2), f: 47 }; c.enabled = false; const k = this.cam ? 1 - Math.exp(-dt * (close ? 7 : 4.5)) : 1, q = (this.cam ??= { p: want.p.clone(), t: want.t.clone(), f: want.f }); q.p.lerp(want.p, k); q.t.lerp(want.t, k); q.f += (want.f - q.f) * k;
    cam.position.set(C.x + q.p.x, C.top + q.p.y, C.z + q.p.z); c.target.set(C.x + q.t.x, C.top + q.t.y, C.z + q.t.z); cam.up.set(0, 1, 0); cam.lookAt(c.target); return q.f;
  }
  sound(name, power = 1, p = null) { const d = this.d, C = this.place; if (!d.sound.ctx) return; if (!p || !C) { d.sound.once(name, undefined, power); return; } const cam = d.stage.camera, w = V(C.x + p.x, C.top + (p.y ?? 0), C.z + p.z).sub(cam.position), far = w.length(); d.sound.once(name, d.sound.spot(w.dot(V(1, 0, 0).applyQuaternion(cam.quaternion)) / max(1, far) * .7), power * min(1, 1.35 / (1 + far / 22))); }
  noise(e) { const v = this.ball.speed; if (e === 'bounce') this.sound('tenbounce', clamp(v / 16, .12, 1), this.ball.p); else if (e === 'net' || e === 'tape') this.sound('tennet', clamp(v / 9 + .4, .3, 1), this.ball.p); else if (e === 'fence') this.sound('tenfence', clamp(v / 6, .15, 1), this.ball.p); }
  // ---------------------------------------------------------------- the small panel
  write() {
    if (!this.on) return; const s = this.score, me = this.me, S = this.server, over = this.phase === 'over', serving = S === me, sh = over ? ['', ''] : s.shown(), note = over ? (s.winner === me.i ? 'You won. Click to play again.' : `${this.players[s.winner].name} won. Click to play again.`) : serving && this.phase === 'ready' ? (this.faults ? 'Second serve. Click to throw the ball up.' : 'Your serve. Click to throw the ball up.') : serving && this.phase === 'toss' ? 'Now swing when the bar reaches the bright field.' : this.phase === 'rally' ? [this.shown, this.speed ? `${this.speed} mph` : ''].filter(Boolean).join(' · ') : s.chance ? s.chance.what : this.faults ? 'Second serve' : s.tie ? 'Tiebreak' : '';
    const key = JSON.stringify([sh, s.games, s.server, note, serving && ['ready', 'toss'].includes(this.phase), over]); if (key !== this.told) { this.told = key; this.q.rows.innerHTML = ''; for (const P of this.players[0] === me ? [0, 1] : [1, 0]) { const r = this.q.rows.insertRow(); r.className = s.server === P && !over ? 'serves' : ''; for (const v of [P === me.i ? 'You' : this.players[P].name, s.games[P], sh[P]]) r.insertCell().textContent = v; } this.q.note.textContent = note; this.q.keys.innerHTML = (over ? '' : serving && ['ready', 'toss'].includes(this.phase) ? '<span><kbd>Click</kbd> throw, then swing</span>' : '<span><kbd>Click</kbd> or flick the mouse: swing</span><span>early or late aims the ball</span><span><kbd>Right click</kbd> lob</span><span><kbd>Q</kbd> slice</span>') + '<span><kbd>V</kbd> view</span><span><kbd>E</kbd> leave</span>'; }
    const T = serving ? me.toss : null, m = this.q.meter; m.style.display = T ? '' : 'none'; if (T) { const all = (T.best ?? 1) + .25, best = ((T.best ?? 1) - SWING) / all, at = T.free ? clamp(T.f / all, 0, 1) : 0; m.children[0].style.width = `${(at * 100).toFixed(1)}%`; m.children[1].style.left = `${((best - .07) * 100).toFixed(1)}%`; m.children[1].style.width = '14%'; }
  }
  // ---------------------------------------------------------------- the end, and the line
  tidy() { this.on = false; this.phase = 'off'; const c = this.cpu; this.cpu = null; if (c) { c.racket.removeFromParent(); c.dispose(); } for (const o of this.things ?? []) if (o !== this.other) o.visible = false; this.view?.open(null); this.view?.score(null); this.panel.classList.add('hidden'); this.players = []; this.told = null; this.cam = null; this.moves.length = 0; }
  leave(quick = false) {
    if (!this.on) return; const d = this.d, C = this.d.map?.tennis, r = d.walk.root, side = this.me?.side ?? -1, two = this.settings.kind === 'them'; if (this.two) this.tell(two ? { do: 'quit' } : { do: 'racket', on: false }); this.tidy(); if (!quick) d.hold(.5); d.act = null; d.walk.face = null; d.walk.auto = null; d.walk.reset(); if (C) r.position.set(clamp(r.position.x, C.x - 7, C.x + 7), C.top, r.position.z); r.rotation.set(0, side < 0 ? 0 : PI, 0); r.updateMatrixWorld(true); if (d.state === 'seat') d.state = 'foot'; d.over.keep = false; if (d.over.on && d.over.view) { d.over.yaw = r.rotation.y; d.over.grab(); } else d.over.drop(); this.their = this.theirs2 = false; d.refresh();
  }
  tell(m) { this.d.net?.tellOther({ t: 'tennis', ...m }); }
  heard(m) {
    const d = this.d, M = d.use.menu, them = this.on && this.settings.kind === 'them', P = them ? this.players.find((p) => p.kind === 'them') : null, three = (a, lo, hi) => (Array.isArray(a) && a.length === 3 && a.every(Number.isFinite) ? { x: num(a[0], lo, hi), y: num(a[1], lo, hi), z: num(a[2], lo, hi) } : null);
    if (m.do === 'racket') { this.their = !!m.on; this.theirs2 = !!m.on && !!m.cpu; return; }
    if (m.do === 'ask' && LENGTHS[m.length]) { if (this.on || this.busy || d.loading || d.state !== 'foot' || d.play.mode || d.play.setting || !this.place || d.apart || M.on) { this.tell({ do: 'no', busy: true }); d.toast(`${d.other} would like to play tennis. Get out and close all menus, then ask back.`, 'info', 5000); return; } const got = this.got = {}, say = (yes) => { if (this.got !== got) return; this.got = null; this.tell({ do: yes ? 'yes' : 'no' }); if (yes) { this.their = true; this.begin({ kind: 'them', length: m.length, mine: 1, first: 0 }); } }; M.open({ title: `Tennis: ${d.other} asks you`, text: `${LENGTHS[m.length].name}, ${LENGTHS[m.length].about}.`, choices: [{ text: 'Play', go: () => say(true) }, { text: 'Not now', go: () => say(false) }], shut: () => setTimeout(() => say(false)) }); d.sound.once('beep', undefined, .4); return; }
    if (m.do === 'cancel') { if (this.got) { this.got = null; M.close(); d.toast(`${d.other} does not play after all.`, 'info', 3000); } return; }
    if (m.do === 'yes' && this.inviting) { const { length } = this.inviting; this.inviting = null; M.close(); this.their = true; this.begin({ kind: 'them', length, mine: 0, first: 0 }); return; } if (m.do === 'no' && this.inviting) { this.inviting = null; M.close(); d.toast(m.busy ? `${d.other} is busy right now.` : `${d.other} does not want to play now.`, 'info', 4000); return; }
    if (m.do === 'quit') { this.their = this.theirs2 = false; if (them) { d.toast(`${d.other} left the court.`, 'info', 4000); this.settings.kind = 'gone'; this.leave(); } return; } if (!them || !P) return;
    if (m.do === 'toss') { const p = three(m.p, -20, 20), v = three(m.v, -12, 12); if (!p || !v || this.server !== P) return; P.toss = { t: 1, free: true, f: 0 }; this.phase = 'toss'; this.ball.set(p, v); this.track.length = 0; }
    else if (m.do === 'shot') { const p = three(m.p, -20, 20), v = three(m.v, -70, 70), n = num(m.n, -1, 1); if (!p || !v || n === null) return; const C = this.place, was = V(this.ball.p.x, this.ball.p.y, this.ball.p.z); if (m.serve) { if (this.server !== P) return; P.toss = null; this.phase = 'rally'; this.rally.hit(P.i, P.side, this.score.even); } else { if (this.phase !== 'rally') return; this.rally.hit(P.i, P.side); } void C; this.ball.set(p, v, n); this.slip = was.sub(V(p.x, p.y, p.z)).clampLength(0, 4); this.gone(P, { how: String(m.how), power: num(m.power, 0, 1) ?? .5 }); const lag = clamp(min(...(d.net?.took?.length ? d.net.took : [0])) / 2000, 0, .10); this.debt += Number.isFinite(lag) ? lag : 0; }
    else if (m.do === 'point') { const s = Score.read(m.score); if (!s || !(m.to === null || m.to === 0 || m.to === 1) || !WHY[m.why]) return; this.score = s; this.faults = m.faults ? 1 : 0; this.settle({ to: m.to, why: m.why, what: ['point', 'game', 'match'].includes(m.what) ? m.what : null }); }
    else if (m.do === 'again' && this.phase === 'over') { if (m.please) { if (this.me.i === 0) this.rematch(); } else this.fresh(m.first ? 1 : 0); }
  }
  /** The world outside is left. */
  clear() { this.leave(true); this.their = this.theirs2 = false; if (this.other) this.other.visible = false; }
}
