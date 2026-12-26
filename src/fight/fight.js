// What all games on foot have in common: opponents, who hits whom, going down, the other player's computer, the readout and the results.
import * as THREE from 'three';
import { clamp, rng } from '../drive/map.js';
import { SPOT } from '../drive/diner.js';
import { SHOP } from '../drive/map.js';
import { GUNS } from '../guns/hold.js';
import { PARTS, capsule } from '../guns/hits.js';
import { Gun } from '../guns/kit.js';
import { loadLite, nameTag } from '../play/body.js';
import { PEOPLE, personById } from '../people.js';
import { Bot, SKILL } from './bot.js';
import { Cover } from './cover.js';
import { Ground, zoneAt } from './ground.js';
import { Loot } from './loot.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), WEAPONS = ['goshawk', 'nightjar', 'talon', 'lanner'], KIND = ['none', 'stone', 'wood', 'soil', 'cloth', 'metal'];
export const nth = (n) => n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th');
/** Everybody besides the people you can be: the same bodies with other hair and clothes. */
export const MORE = [['pixels', 'Nova', '#d9b66a', '#2f6fb0'], ['d', 'Rio', '#5a2a16', '#b3262e'], ['jade', 'Kit', '#7a2f3a', '#3a4a5e'], ['d', 'Max', '#c9a45c', '#d08a1e'], ['pixels', 'Ivy', '#26262e', '#3f8f5a'], ['jade', 'Skye', '#d8c49a', '#7a3a8a'], ['d', 'Theo', '#1c1a1e', '#4a5a6a'], ['jade', 'Wren', '#2a2320', '#8a5a34'], ['pixels', 'Juno', '#8a3a2a', '#c8c4b8'], ['d', 'Ash', '#8d8d92', '#2c4a3a'], ['jade', 'Lux', '#e8e2d6', '#b04a6a'], ['pixels', 'Remy', '#3a2a5a', '#5a4632']];
/** What was chosen last time. */
export const stored = (key, make) => { let s = {}; try { s = JSON.parse(localStorage.getItem(key) || '{}'); } catch { /* storage is off */ } return make(s && typeof s === 'object' ? s : {}); };
export const store = (key, s) => { try { localStorage.setItem(key, JSON.stringify(s)); } catch { /* storage is off */ } };
export const next = (list, v) => list[(list.indexOf(v) + 1) % list.length];

/** You, or the other player: what the opponents need to know. */
class Human {
  constructor(fight, id, name, kind) { Object.assign(this, { fight, id, name, kind, team: 0, kills: 0, deaths: 0, alive: true, loud: 0, speed: 0, was: V(), out: 0 }); }
  get avatar() { const { drive: d } = this.fight; return this.kind === 'me' ? d.stage.avatar : d.remote?.avatar; }
  get pos() { const { drive: d } = this.fight; return this.kind === 'me' ? d.walk.root.position : d.remote?.root.position ?? this.was; }
  /** Lying on the ground. */
  get flat() { const h = this.spots('upperChest') ?? this.spots('chest'); return !!h && h.y - this.pos.y < .62; }
  head(v = V()) { if (this.flat) return v.copy(this.spots('head')).setY(this.pos.y + .34); const h = this.spots('head'), y = this.pos.y + (this.avatar?.headHeight ?? 1.45) + .06; return v.copy(this.pos).setY(h ? Math.min(y, h.y + .15) : y); }
  chest(v = V()) { if (this.flat) return v.copy(this.spots('chest') ?? this.pos).setY(this.pos.y + .2); const h = this.spots('chest'), y = this.pos.y + (this.avatar?.headHeight ?? 1.45) * .8; return v.copy(this.pos).setY(h ? Math.min(y, h.y + .10) : y); }
  spots(n) { const { drive: d } = this.fight; return this.kind === 'me' ? d.stage.avatar?.bones.get(n)?.node.getWorldPosition(V()) ?? null : d.remote?.spot(n) ?? null; }
  /** Somewhere where they can be seen and hit. */
  get there() { const { drive: d, armed } = this.fight; return this.alive && (this.kind === 'me' ? d.state === 'foot' && !armed.down && !(armed.safe > 0) : !!d.remote && !armed.theirDown && !d.apart); }
  tick(dt) { this.loud = Math.max(0, this.loud - dt); const p = this.pos; if (dt > 0) this.speed += (Math.hypot(p.x - this.was.x, p.z - this.was.z) / dt - this.speed) * (1 - Math.exp(-dt * 6)); this.was.copy(p); }
}

export class Fight {
  static today = true;
  constructor(play, o, role) { Object.assign(this, { play, drive: play.drive, armed: play.drive.armed, rules: this.constructor.clean(o), role, phase: 'load', moves: true, today: true, bots: [], cars: [], clock: 0, bag: { talon: true }, zone: null, zones: null, feed: [], why: 'Not during the game. G opens the menu of the game.' }); }
  /** True where the computer opponents think. */
  get thinks() { return this.role !== 'guest'; }
  blocks(what) { return ['car', 'fly', 'travel', 'ride', 'swap', 'person', 'shop'].includes(what); }
  has(id) { return !!this.bag[id]; }
  tell(m) { if (this.role !== 'alone') this.drive.net?.tellOther({ t: 'fight', ...m }); }
  model(id) { return new Gun(id).root; }
  friends(a, b) { return !!a && !!b && a !== b && a.team > 0 && a.team === b.team; }
  // ---------------------------------------------------------------- getting ready
  /** How many opponents, and who they are. */
  get many() { return this.rules.crew; }
  async load() {
    const d = this.drive, { armed } = this; await armed.prepare(); const mine = d.stage.avatar?.person ?? 'jade', two = this.role !== 'alone', theirs = two ? d.theirWho ?? 'jade' : null, r = rng(this.rules.seed * 131 + 7); r(); const free = PEOPLE.map((p) => p.id).filter((p) => p !== mine && p !== theirs).map((p) => ({ person: p, name: personById(p).name })), rest = MORE.map(([person, name, hair, cloth]) => ({ person, name, hair, cloth })), list = [...free, ...rest].slice(0, this.many), sets = new Map(await Promise.all([...new Set(list.map((c) => c.person))].map(async (p) => [p, await loadLite(p)]))); if (!d.active) throw Error('left');
    const me = d.who, other = d.other; this.me = new Human(this, this.role === 'guest' ? 1 : 0, me, 'me'); this.other = two ? new Human(this, this.role === 'guest' ? 0 : 1, other, 'other') : null; this.area = this.place(); this.cover = new Cover(d.map, d.world.root); this.build();
    this.crew = new THREE.Group(); this.crew.name = 'Bots'; this.sides?.(list.length); list.forEach((c, k) => { const team = this.side?.(k + 2) ?? 0; this.bots.push(new Bot(this, { id: k + 2, name: c.name, set: sets.get(c.person), hair: c.hair, cloth: this.cloth?.(team) ?? c.cloth, team, skill: this.rules.level })); }); this.all = [this.me, ...(this.other ? [this.other] : []), ...this.bots].sort((a, b) => a.id - b.id); if (this.thinks) this.made = this.draft(rng(this.rules.seed + 11)); this.wasNight = d.dark;
  }
  /** Where opponents can walk: round everything that stands there, and round the parked cars. */
  build() {
    const { drive: d } = this, A = this.area, y = 4.4, boxes = [[SPOT.x - 3.5, SPOT.x + 3.5, SPOT.z - 8.7, SPOT.z + 8.7, y]]; if (d.map.shop) boxes.push([SHOP.x - SHOP.half[0] - .2, SHOP.x + SHOP.half[0] + .2, SHOP.z - SHOP.half[1] - .2, SHOP.z + SHOP.half[1] + .2, SHOP.roof]); this.ground = new Ground(d.map, { x: A.x, z: A.z, r: A.r + 6, boxes }); this.cars = [d.car, d.remote?.car].filter((c) => c && !c.gone); for (const c of this.cars) for (const [z, r] of c.spec.circles) { const [x, w] = c.at(0, z); this.ground.add({ x, z: w, r, top: c.y + 1.2 }); } this.ground.flood(d.walk.root.position.x, d.walk.root.position.z); this.boxes = boxes;
  }
  /** Keeps opponents out of buildings. */
  wall(p) { for (const [x0, x1, z0, z1] of this.boxes) { if (p.x < x0 - .3 || p.x > x1 + .3 || p.z < z0 - .3 || p.z > z1 + .3) continue; const s = [[p.x - x0 + .3, () => { p.x = x0 - .3; }], [x1 + .3 - p.x, () => { p.x = x1 + .3; }], [p.z - z0 + .3, () => { p.z = z0 - .3; }], [z1 + .3 - p.z, () => { p.z = z1 + .3; }]].sort((a, b) => a[0] - b[0])[0]; s[1](); } }
  begin() {
    const d = this.drive; document.body.classList.add('fighting'); this.hud = el('<div id="fight-hud" class="ui"></div>'); this.word = el('<div id="race-word" class="ui"></div>'); this.chart = el('<canvas id="race-map" class="ui" width="360" height="360"></canvas>'); this.news = el('<ul id="fight-feed" class="ui"></ul>'); document.body.append(this.hud, this.word, this.chart, this.news); d.world.root.add(this.crew); this.extra = { bodies: () => this.bodies() }; this.armed.extras.push(this.extra); this.key = (e) => { if (e.code !== 'KeyG' || e.repeat || e.altKey || e.metaKey || e.ctrlKey || e.target?.matches?.('input:not([type=range]):not([type=checkbox]),textarea,select') || d.state !== 'foot' || d.loading) return; if (d.use.menu.on) d.use.menu.close(); else this.menu(); }; addEventListener('keydown', this.key); d.world.resetThings(); d.world.moon = 2.6; d.world.daylight(d.stage, d.night); d.setNight(this.rules.night, false); this.drawMap(); this.dressed(); this.round(this.made ?? this.plan);
  }
  /** Name tags for the own side. */
  dressed() { for (const b of this.bots) { b.tag?.removeFromParent(); b.tag = null; if (this.friends(b, this.me)) { b.tag = nameTag(b.name, this.colour?.(b.team) ?? '#8fd0ff'); this.crew.add(b.tag); } } }
  /** A round starts: everybody to their places. */
  round(plan) {
    const d = this.drive, a = this.armed; this.phase = 'run'; this.clock = 0; this.waiting = true; this.shown = false; this.ended = null; this.feed = []; this.news.textContent = ''; this.over(null); for (const h of this.all) Object.assign(h, { alive: true, kills: 0, deaths: 0, loud: 0, out: 0, gone: h.gone }); a.calmDown(); a.safe = 3; a.theirDown = false; this.begun(plan); d.refresh();
  }
  /** Puts you somewhere on foot, whatever you did before. */
  stand({ x, z, yaw = 0 }) { const d = this.drive, r = d.walk.root; if (d.state !== 'foot') d.toPark(); d.walk.reset(); r.position.set(x, d.map.height(x, z), z); r.rotation.set(0, yaw, 0); r.updateMatrixWorld(true); d.shotName = 'foot'; d.flight = null; const o = d.over; o.set(1, true); o.orbit = null; o.setMouse(false); o.yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); o.pitch = -.03; o.now = o.from = null; d.resetHair(); }
  /** What a weapon starts with. */
  equip(bag, take) { const a = this.armed.arms; this.bag = { talon: true }; for (const k of WEAPONS) { a.rounds[k] = GUNS[k].of; a.spare[k] = 0; } for (const k in bag) { this.bag[k] = true; a.spare[k] = bag[k]; } this.armed.mines.clear(this.claymores ?? 0); if (take) { a.take(take); this.armed.refresh(); } }
  // ---------------------------------------------------------------- who sees and hits whom
  foes(bot) { return this.all.filter((o) => o !== bot && !o.gone && (o.kind === 'bot' ? o.alive : o.there) && !this.friends(o, bot)); }
  inside(x, z) { const c = this.zone; return !c || Math.hypot(x - c.x, z - c.z) < c.r - 1; }
  /** What a shot of an opponent meets first. */
  trace(from, dir, far, self) {
    const g = this.ground.cast(from, dir, far); let t = g?.t ?? far, who = null, part = null, kind = g?.kind ?? 'none'; for (const o of this.all) {
      if (o === self || o.gone || o.air || !(o.kind === 'bot' ? o.alive : o.there) || (o.kind === 'other' && this.sky?.up(o))) continue; const e = o.chest().sub(from), h = e.dot(dir); if (h < -.5 || h > t + 1 || e.addScaledVector(dir, -h).lengthSq() > 1.7) continue;
      for (const [a, c, r, name, more] of PARTS) { const p = o.spots(a), q = o.spots(c) ?? p; if (!p) continue; const end = more ? p.clone().add(p.clone().sub(q).setLength(.12)) : p, k = capsule(from, dir, end, q, r); if (k !== null && k > .2 && k < t) { t = k; who = o; part = name; kind = 'cloth'; } } }
    return { point: from.clone().addScaledVector(dir, t), who, part, kind, t };
  }
  /** Somebody was hit. On the guest's computer the host is told. */
  hit(whom, by, n, part, dir, how) {
    this.arcade?.hit(whom, by, n, part, dir);
    if (whom.kind === 'me') { this.armed.hurt(n * (by?.skill?.harm ?? 1), dir, by?.name ?? 'Somebody', part === 'head'); return; } const d2 = [+dir.x.toFixed(2), +dir.z.toFixed(2)];
    if (whom.kind === 'other') { this.tell({ a: 'hurt', n: Math.round(n * (by?.skill?.harm ?? 1)), b: by?.id ?? -1, h: part === 'head' ? 1 : 0, d: d2 }); return; }
    if (this.thinks) whom.hurt(n * (by?.kind === 'bot' ? .4 : 1), part, dir, by, how); else { whom.body.fall.flinch(dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -whom.body.yaw), .12); this.tell({ a: 'hit', k: whom.id, n: Math.round(n), p: part, w: how ?? '', d: d2 }); }
  }
  /** For your own weapons: everybody of flesh and blood here. */
  bodies() { return this.bots.filter((b) => b.alive).map((b) => { b.target.friend = this.friends(b, this.me); return b.target; }); }
  flash(bot, from, to, kind) { const way = to.clone().sub(from), L = way.length() || 1; way.divideScalar(L); if (this.drive.stage.camera.position.distanceTo(from) < 170) this.armed.show(bot.arms.id, from, to, way, kind); if (this.role === 'host') (this.shots ??= []).push([bot.id, WEAPONS.indexOf(bot.arms.id), ...[to.x, to.y, to.z].map((v) => +v.toFixed(1)), KIND.indexOf(kind)]); }
  /** A shot is heard all around. */
  sound(at, who) { if (this.thinks) for (const b of this.bots) if (b !== who) b.hear(at, who); }
  heard(at, who) { const h = who === 'them' ? this.other : this.me; if (!h) return; h.loud = 1.5; this.sound(at, h); }
  /** Somebody goes down. by: a person or null. Only where the opponents think. */
  down(whom, by, how) { if (!whom.alive || this.phase !== 'run') return; if (whom.kind === 'bot') whom.fall(this.lie ?? 1e9); else { whom.alive = false; whom.deaths++; } whom.out = this.clock; if (by && by !== whom && !this.friends(by, whom)) by.kills++; this.tell({ a: 'down', v: whom.id, b: by?.id ?? -1, h: how ?? '', c: +this.clock.toFixed(1) }); this.fell2(whom, by, how); }
  /** You went down. */
  fell(by) { const who = this.all.find((o) => o.name === by && o !== this.me) ?? null; if (this.thinks) this.down(this.me, who, by === 'Your own claymore' ? 'claymore' : who ? '' : 'zone'); else { this.me.alive = false; this.me.out = this.clock; this.tell({ a: 'fell', b: who?.id ?? -1, h: by === 'Your own claymore' ? 'claymore' : who ? '' : 'zone' }); } this.lost?.(who); }
  theyFell() {}
  /** Everybody hears who got whom. */
  fell2(whom, by, how) { const a = by && by !== whom ? by : null, text = a ? [a, whom] : [whom]; this.tellNews(text, how); if (this.arcade) this.arcade.down(whom, a, how); else if (a === this.me) { this.armed.word(`You got ${whom.name}`, 2); this.armed.sounds('ping', null, .3); } this.check?.(whom, a); }
  tellNews(who, how) { const li = document.createElement('li'), name = (h, i) => { const s = document.createElement('b'); s.textContent = h === this.me ? (i ? 'you' : 'You') : h.name; s.className = h === this.me ? 'me' : h === this.other ? 'other' : ''; if (this.colour && h.team) s.style.color = this.colour(h.team); return s; }; if (who.length > 1) li.append(name(who[0]), ` got `, name(who[1], 1)); else li.append(name(who[0]), how === 'zone' ? (who[0] === this.me ? ' stayed outside the zone' : ' stayed outside the zone') : how === 'claymore' ? ' stood too close to a claymore' : how === 'left' ? ' left the game' : ' went down'); this.newsLine(li); }
  newsLine(li) { if (typeof li === 'string') { const t = li; li = document.createElement('li'); li.textContent = t; } this.news.append(li); while (this.news.children.length > 5) this.news.firstChild.remove(); setTimeout(() => li.classList.add('old'), 5200); setTimeout(() => li.remove(), 6200); }
  // ---------------------------------------------------------------- every frame
  /** The weapons ask everybody here to move at this point of a frame. */
  update(dt) {
    if (!this.all || !this.crew.parent) return; dt = Math.min(dt, .1); const d = this.drive, cam = d.stage.camera; this.clock += dt; if (this.waiting && this.clock > (this.lead ?? 1.5)) this.waiting = false; if (this.until > 0 && (this.until -= dt) <= 0) this.word.classList.remove('on'); cam.updateMatrixWorld(); const F = this.frustum ??= new THREE.Frustum(); F.setFromProjectionMatrix((this.matrix ??= new THREE.Matrix4()).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    if (this.zones) this.zone = zoneAt(this.zones, this.clock); this.me.tick(dt); this.other?.tick(dt); for (const b of this.bots) { if (b.gone) continue; b.see(cam, F); if (b.air) this.sky?.carry(b, dt); else if (this.thinks) b.think(dt); else b.follow(dt); if (b.tag) this.tagged(b, cam); } this.loot?.update(dt, cam); this.rule?.(dt); this.burn(dt); this.arcade?.update(dt);
    if (this.role === 'host' && (this.due = (this.due ?? 0) - dt) <= 0) { this.due = .1; this.tell({ a: 's', c: +this.clock.toFixed(2), b: this.bots.map((b) => b.said), ...(this.shots?.length ? { f: this.shots.splice(0, 24) } : {}), ...(this.more?.() ?? {}) }); }
    if ((this.wait = (this.wait ?? 0) - dt) <= 0) { this.wait = .1; this.board(); this.dots(); }
  }
  tagged(b, cam) { const p = b.pos, far = cam.position.distanceTo(p); b.tag.visible = b.alive && far < 90; if (!b.tag.visible) return; const s = clamp(far * .05, .2, 2.4); b.tag.scale.set(s, s * .328, 1); b.tag.position.set(p.x, p.y + b.tall + .36, p.z); }
  /** Outside the zone it hurts, a little more every time it gets smaller. */
  burn(dt) { const z = this.zone; if (!z || this.phase !== 'run' || (this.sore = (this.sore ?? 0) - dt) > 0) return; this.sore = 1; const out = (p) => Math.hypot(p.x - z.x, p.z - z.z) > z.r; if (this.thinks) for (const b of this.bots) if (b.alive && !b.gone && out(b.pos)) { b.health -= z.harm; if (b.health <= 0) this.down(b, null, 'zone'); } this.outside = this.me.alive && out(this.me.pos); if (this.outside) { const a = this.armed, s = a.shield; a.shield = 0; a.hurt(z.harm, V(z.x - this.me.pos.x, 0, z.z - this.me.pos.z).normalize(), 'The zone'); a.shield = s; } }
  // ---------------------------------------------------------------- on the screen
  say(text, seconds = 1.8, kind = '') { if (!this.word) return; this.word.textContent = text; this.word.className = 'ui on ' + kind; this.until = seconds; }
  put(q, v) { const e = this.hud.querySelector(q); if (e && e.textContent !== v) e.textContent = v; }
  board() {}
  time(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  /** The map in the corner: water, roads, buildings, trees. */
  drawMap() {
    const A = this.area, n = 360, c = this.back = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), img = g.createImageData(n, n), { map } = this.drive, R = A.r + 4; this.to = (x, z) => [n / 2 - (x - A.x) / R * n / 2, n / 2 - (z - A.z) / R * n / 2]; for (let j = 0; j < n; j += 2) for (let i = 0; i < n; i += 2) { const x = A.x + (n / 2 - i) / (n / 2) * R, z = A.z + (n / 2 - j) / (n / 2) * R, t = map.terrain(x, z), s = clamp(.5 + (map.terrain(x - 3, z) - t) * .22, .2, .9), p = map.paved(x, z), q = t < -1.45 ? [44, 92, 128] : p > .5 ? [122, 126, 138] : [58 + 40 * s, 82 + 44 * s, 52 + 30 * s]; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const k = ((j + b) * n + i + a) * 4; img.data[k] = q[0]; img.data[k + 1] = q[1]; img.data[k + 2] = q[2]; img.data[k + 3] = 235; } } g.putImageData(img, 0, 0);
    g.fillStyle = 'rgba(24,44,26,.8)'; const k = n / 2 / R; for (const s of map.solids) { if (s.off || s.car || s.who || Math.hypot(s.x - A.x, s.z - A.z) > R) continue; const [x, y] = this.to(s.x, s.z); g.beginPath(); g.arc(x, y, Math.max(1.6, (s.crown > 0 ? s.crown + s.r : s.r) * k), 0, 7); g.fill(); } g.fillStyle = '#d7dbea'; for (const [x0, x1, z0, z1] of this.boxes) { const [a, b] = this.to(x1, z1), [e, f] = this.to(x0, z0); g.fillRect(a, b, e - a, f - b); }
  }
  dots() {
    const g = this.chart.getContext('2d'), z = this.zone, k = 180 / (this.area.r + 4); g.clearRect(0, 0, 360, 360); g.save(); g.beginPath(); g.roundRect(0, 0, 360, 360, 28); g.clip(); g.drawImage(this.back, 0, 0); if (z) { const [x, y] = this.to(z.x, z.z); g.fillStyle = 'rgba(60,40,140,.42)'; g.beginPath(); g.rect(0, 0, 360, 360); g.arc(x, y, z.r * k, 0, 7, true); g.fill(); g.lineWidth = 3; g.strokeStyle = '#8f7bff'; g.beginPath(); g.arc(x, y, z.r * k, 0, 7); g.stroke(); if (!z.last) { const [a, b] = this.to(z.next.x, z.next.z); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.setLineDash([7, 6]); g.beginPath(); g.arc(a, b, Math.max(3, z.next.r * k), 0, 7); g.stroke(); g.setLineDash([]); } }
    this.marks?.(g); const dot = (p, colour, r = 8) => { const [x, y] = this.to(p.x, p.z); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = colour; g.fill(); g.lineWidth = 3; g.strokeStyle = '#10131f'; g.stroke(); }; for (const b of this.bots) if (b.alive && this.friends(b, this.me)) dot(b.pos, this.colour?.(b.team) ?? '#8fd0ff'); if (this.other && this.other.alive && (this.friends(this.other, this.me) || !this.colour)) dot(this.other.pos, '#5ad1ff', 9);
    const p = this.me.pos, [x, y] = this.to(p.x, p.z), a = this.drive.over.on ? this.drive.over.yaw : this.drive.walk.root.rotation.y; g.save(); g.translate(x, y); g.rotate(-a); g.fillStyle = '#ff5fa2'; g.strokeStyle = '#10131f'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -15); g.lineTo(10, 10); g.lineTo(0, 5); g.lineTo(-10, 10); g.closePath(); g.stroke(); g.fill(); g.restore(); g.restore();
  }
  // ---------------------------------------------------------------- watching, results, again
  /** While you are down for good the camera goes along with somebody else. */
  over(who) { this.watched = who; const o = this.drive.over; o.follow = who ? () => who.pos : null; if (who) o.now = null; this.drive.stage.controls.enabled = !who && !o.on; }
  others() { return this.all.filter((o) => o.alive && !o.gone && o !== this.me); }
  watchNext() { const l = this.others(), i = l.indexOf(this.watched); this.over(l.length ? l[(i + 1) % l.length] : null); if (this.watched) this.armed.word(`You are watching ${this.watched.name}`, 2.4); }
  menu() { if (this.phase === 'done' || !this.me.alive) this.results(); else this.drive.use.menu.open({ title: this.name, text: 'The others go on while this is open.', choices: this.choices(false) }); }
  choices(end) { const two = this.role !== 'alone' && this.drive.remote; return [...(end ? [] : [{ text: 'Go on playing' }]), ...(this.phase === 'run' && !this.me.alive && this.others().length ? [{ text: this.watched ? 'Watch somebody else' : 'Watch the others', go: () => { this.watchNext(); } }] : []), { text: 'Play again', go: () => { this.again(); } }, ...(!two ? [{ text: 'Another game', note: 'opponents and more', go: () => { this.another(); return true; } }] : []), { text: 'Back to the car park', go: () => { this.play.quit(); } }]; }
  /** Another round for everybody: the host makes a new plan. */
  async again(plan = null) {
    const d = this.drive; if (d.loading || this.gone) return; if (!this.thinks && !plan) { this.tell({ a: 'more' }); d.toast(`${d.other} is asked for another round.`, 'info', 2500); return; } d.use.menu.close(); d.loading = true; d.fade.classList.add('on'); await sleep(260); if (this.gone) { d.loading = false; return; } if (!plan) { this.rules.seed = (this.rules.seed * 31 + 7) % 1e9; this.cleared?.(); this.build(); plan = this.draft(rng(this.rules.seed + 11)); this.tell({ a: 'again', plan }); } d.loading = false; this.round(plan); await sleep(180); d.fade.classList.remove('on'); d.refresh();
  }
  another() { const p = this.play, M = this.constructor; M.setup({ drive: this.drive, mode: null, games: () => this.menu() }, async (o) => { await p.quit(true); p.start(M.id, o); }); }
  // ---------------------------------------------------------------- the other player
  heard2(m) {
    if (m.t !== 'fight') return false; if (!this.all) return true; const num = (v, most = 1e4) => (Number.isFinite(v) ? clamp(v, -most, most) : 0), at = (i) => this.all.find((o) => o.id === i) ?? null, dir = V(num(m.d?.[0], 1), 0, num(m.d?.[1], 1)); if (dir.lengthSq() > .001) dir.normalize(); else dir.set(0, 0, 1);
    if (m.a === 's' && this.role === 'guest') { const c = num(m.c, 1e5); if (Math.abs(c - this.clock) > .6) this.clock = c; else this.clock += (c - this.clock) * .1; if (Array.isArray(m.b)) this.bots.forEach((b, i) => b.told(m.b[i])); if (Array.isArray(m.f)) for (const s of m.f.slice(0, 24)) { const b = at(s?.[0]), id = WEAPONS[s?.[1]]; if (b?.kind !== 'bot' || !id || !s.every(Number.isFinite)) continue; b.loud = 1.5; const g = b.arms.gun, from = g?.root.visible && b.arms.id === id ? b.arms.spot(GUNS[id].muzzle) : b.chest(), to = V(num(s[2], 1e3), num(s[3], 1e3), num(s[4], 1e3)), way = to.clone().sub(from).normalize(); b.arms.slid = 0; b.arms.hot = 1.6; this.armed.show(id, from, to, way, KIND[s[5]] ?? 'none'); } this.said?.(m); }
    else if (m.a === 'hurt' && this.role === 'guest') { const b = at(m.b); this.armed.hurt(clamp(num(m.n), 0, 140), dir, b?.name ?? 'Somebody', !!m.h); }
    else if (m.a === 'hit' && this.thinks) { const b = at(m.k); if (b?.kind === 'bot') b.hurt(clamp(num(m.n), 0, 140), ['head', 'body', 'arm', 'leg'].includes(m.p) ? m.p : 'body', dir, this.other, String(m.w ?? '').slice(0, 12)); }
    else if (m.a === 'fell' && this.thinks && this.other) this.down(this.other, at(m.b), ['claymore', 'zone'].includes(m.h) ? m.h : '');
    else if (m.a === 'down' && this.role === 'guest') { const v = at(m.v), b = at(m.b); if (v) { if (v.kind === 'bot') v.fall(this.lie ?? 1e9); else { v.alive = false; v.deaths++; } v.out = num(m.c, 1e5); if (b && b !== v && !this.friends(b, v)) b.kills++; this.fell2(v, b, String(m.h ?? '').slice(0, 12)); } }
    else if (m.a === 'took') this.loot?.took(m.i); else if (m.a === 'again' && this.role === 'guest' && m.plan) { this.cleared?.(); this.build(); this.again(m.plan); } else if (m.a === 'more' && this.thinks) this.again(); else this.told?.(m, at); return true;
  }
  /** The other player left; whoever stays goes on, and their computer thinks for the opponents. */
  alone() { if (this.role === 'alone') return; this.role = 'alone'; const o = this.other; if (!o) return; if (o.alive && this.phase === 'run') { o.alive = false; o.out = this.clock; this.tellNews([o], 'left'); } o.gone = true; if (this.watched === o) this.over(null); for (const b of this.bots) if (b.net) { b.bag = { talon: true, [b.net.gun ?? 'nightjar']: true }; for (const g of WEAPONS) if (b.bag[g]) b.arms.spare[g] = 60; b.net = null; } this.check?.(null, null); }
  /** Everything that was put into the world goes again. */
  drop() { this.cover?.dispose(); this.cover = null; for (const b of this.bots) { b.tag?.material.map.dispose(); b.tag?.material.dispose(); b.dispose(); } this.bots = []; this.crew?.removeFromParent(); }
  end() {
    const d = this.drive; this.gone = true; document.body.classList.remove('fighting'); this.over(null); this.armed.extras = this.armed.extras.filter((x) => x !== this.extra); removeEventListener('keydown', this.key); this.drop(); this.finish?.(); this.loot?.dispose(); this.loot = null; for (const e of [this.hud, this.word, this.chart, this.news]) e?.remove(); d.use.menu.close(); this.armed.calmDown(); this.armed.mines.clear(); if (d.world) { d.world.moon = 1; if (d.active) d.world.daylight(d.stage, d.night); } if (d.world && this.wasNight !== undefined && d.dark !== this.wasNight) d.setNight(this.wasNight, false);
  }
}
export { Loot, SKILL, V, el, sleep };
