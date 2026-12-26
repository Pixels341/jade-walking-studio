// A race: grid, lights, laps, places and times, against computer drivers, the other player, or only the clock.
import * as THREE from 'three';
import { clamp, rng } from '../drive/map.js';
import { Car } from '../drive/car.js';
import { CARS, carById } from '../drive/cars.js';
import { matched } from '../drive/tune.js';
import { COLORS } from '../drive/paint.js';
import { loadPack, paintSigns } from '../drive/land.js';
import { loadLite } from '../play/body.js';
import { PEOPLE, personById } from '../people.js';
import { LEVELS, Lap, Pilot, clockText, order } from './pilot.js';
import { Shell } from './shell.js';
import { Track } from './track.js';

const near = (a) => Math.atan2(Math.sin(a), Math.cos(a)), el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }, KEY = 'jade-race', nth = (n) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LAPS = [1, 2, 3, 5, 10], CREW = [0, 1, 3, 5, 7];
/** Drivers besides the people you can be: the same bodies with other hair and clothes. */
const MORE = [['pixels', 'Nova', '#d9b66a', '#2f6fb0'], ['d', 'Rio', '#5a2a16', '#b3262e'], ['jade', 'Kit', '#7a2f3a', '#3a4a5e'], ['d', 'Max', '#c9a45c', '#d08a1e'], ['pixels', 'Ivy', '#26262e', '#3f8f5a'], ['jade', 'Skye', '#d8c49a', '#7a3a8a'], ['d', 'Theo', '#1c1a1e', '#4a5a6a']];
function saved() { let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* storage is off */ } return { laps: LAPS.includes(s.laps) ? s.laps : 3, crew: CREW.includes(s.crew) ? s.crew : 5, level: LEVELS[s.level] ? s.level : 'medium', night: !!s.night, best: s.best && typeof s.best === 'object' ? s.best : {} }; }
const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage is off */ } };

/** Only what a race may be: it can come from the other computer. */
export function rules(o = {}) { return { laps: LAPS.includes(o.laps) ? o.laps : 3, crew: CREW.includes(o.crew) ? o.crew : 5, level: LEVELS[o.level] ? o.level : 'medium', night: !!o.night, seed: Number.isFinite(o.seed) ? Math.floor(clamp(o.seed, 0, 1e9)) : 1 }; }

export class Race {
  static title = 'Race track'; static loading = 'Getting the race track ready…'; static clean = rules;
  static about(o) { const r = rules(o); return `${r.laps} ${r.laps === 1 ? 'lap' : 'laps'}, ${r.crew ? `${r.crew} computer drivers, ${LEVELS[r.level].name.toLowerCase()}` : 'nobody else'}${r.night ? ', at night' : ''}.`; }
  /** The menu before a race. go(o) starts it. */
  /** What the menu at the side offers. */
  static choices(d) { const s = saved(), best = s.best[d.model]; return { now: s, save: () => save(s), text: best ? `Your best lap with this vehicle: ${clockText(best)}.` : 'One lap is a mile long.', start: 'Start the race', groups: [['laps', 'Laps', LAPS.map((n) => [n, n])], ['crew', 'Computer drivers', CREW.map((n) => [n, n || 'None'])], ['level', 'How good they are', Object.entries(LEVELS).map(([k, v]) => [k, v.name])], ['night', 'Light', [[false, 'Day'], [true, 'Night']]]], rules: () => ({ laps: s.laps, crew: s.crew, level: s.level, night: s.night }) }; }
  static setup(play, go, at) {
    const d = play.drive, s = saved(), menu = d.use.menu, next = (list, v) => list[(list.indexOf(v) + 1) % list.length], again = () => { save(s); show(); return true; }, best = s.best[d.model];
    const cars = () => { menu.open({ title: 'Your car', at, choices: CARS.map((c) => ({ text: c.name, note: c.id === d.model ? 'your car now' : '', off: c.id === d.model, go: () => { d.pickCar(c.id).then(async () => { await sleep(150); if (!play.mode && d.active) Race.setup(play, go, at); }); } })) }); return true; };
    const show = () => menu.open({ title: 'Race track', text: best ? `Your best lap in the ${carById(d.model).name}: ${clockText(best)}.` : 'One lap is a mile long.', at, choices: [
      { text: 'Start the race', note: d.remote ? `with ${d.other}` : '', go: () => { go({ laps: s.laps, crew: s.crew, level: s.level, night: s.night }); } }, { text: `Laps: ${s.laps}`, go: () => { s.laps = next(LAPS, s.laps); return again(); } }, { text: `Computer drivers: ${s.crew || 'none'}`, go: () => { s.crew = next(CREW, s.crew); return again(); } },
      { text: `How good they are: ${LEVELS[s.level].name.toLowerCase()}`, off: !s.crew, go: () => { s.level = next(Object.keys(LEVELS), s.level); return again(); } }, { text: `Light: ${s.night ? 'night' : 'day'}`, go: () => { s.night = !s.night; return again(); } }, { text: `Car: ${carById(d.model).name}`, go: cars }, { text: 'Back', go: () => { play.games(at); return true; } }] }); show();
  }
  constructor(play, o, role) { this.play = play; this.drive = play.drive; this.rules = rules(o); this.role = role; this.name = 'The race'; this.why = 'Not during the race. Press E for the race menu.'; this.phase = 'load'; this.racers = []; this.today = this.moves = true; this.keys = '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> drive <kbd>Space</kbd> handbrake <kbd>R</kbd> back on track <kbd>V</kbd> view <kbd>E</kbd> race menu'; }
  get track() { return this.drive.track; }
  get course() { return this.drive.track.course; }
  /** True where the computer drivers think: on the guest's computer they only follow what the host says. */
  get thinks() { return this.role !== 'guest'; }
  blocks(what) { return what === 'go' ? this.phase !== 'run' && this.phase !== 'done' : what === 'swap' ? this.phase !== 'done' : ['out', 'swap', 'travel', 'fly', 'shop', 'ride', 'person', 'jump'].includes(what); }
  // ---------------------------------------------------------------- getting there
  async load() {
    const d = this.drive, r = rng(this.rules.seed * 7919 + 17), list = this.lineup(r); await Promise.all(['landrace', 'landracers', 'landcars'].map(loadPack)); paintSigns(); const sets = await Promise.all(list.map((c) => loadLite(c.person))); if (!d.active) throw Error('left');
    if (!d.track) { d.track = new Track(d.world); await sleep(30); } this.wasNight = d.dark; this.list = list; this.sets = sets;
  }
  /** Who drives, in which car: the two people who are not playing first. */
  lineup(r) {
    const d = this.drive, mine = d.stage.avatar?.person ?? 'jade', two = this.role !== 'alone', theirs = two ? d.theirWho ?? 'jade' : null, free = PEOPLE.map((p) => p.id).filter((p) => p !== mine && p !== theirs).map((p) => ({ person: p, name: personById(p).name })), rest = MORE.map(([person, name, hair, cloth]) => ({ person, name, hair, cloth }));
    // both computers have to come to the same list, so it does not depend on who asks
    const people = [...(two ? PEOPLE.map((p) => p.id).filter((p) => ![mine, theirs].includes(p)).map((p) => ({ person: p, name: personById(p).name })) : free), ...rest].slice(0, this.rules.crew), cars = CARS.filter((c) => !c.saddle && !c.auto && !c.copter).map((c, i) => [r(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i), paint = COLORS.map((c, i) => [r(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => COLORS[i][1]);
    return people.map((p, k) => ({ ...p, car: cars[k % cars.length], colour: paint[k % paint.length], talent: clamp(1 - k * .15 + (r() - .5) * .2, 0, 1) }));
  }
  begin() {
    const d = this.drive; this.hud = el('<div id="race-hud" class="ui"><div class="spot"><b>1</b><span></span></div><div class="lap"><small>Lap</small><b></b></div><div class="clock"><small>Time</small><b>0:00.00</b></div><div class="best"><small>Best lap</small><b>–</b></div><kbd>E</kbd><span>menu</span></div>'); this.who = el('<ol id="race-list" class="ui"></ol>'); this.word = el('<div id="race-word" class="ui"></div>'); this.chart = el('<canvas id="race-map" class="ui" width="360" height="360"></canvas>'); document.body.append(this.hud, this.who, this.word, this.chart);
    document.body.classList.add('racing'); this.track.show(true); d.tellTrack(true); d.armed.stow?.(); d.armed.place(); this.play.place(); d.world.resetThings(); d.setNight(this.rules.night, false); this.drawMap(); this.build(); this.grid();
  }
  build() { const d = this.drive, scene = d.stage.scene; this.list.forEach((c, k) => { const spec = CARS[c.car], car = Object.assign(new Car(d.map, { x: 0, z: 0, yaw: 0 }, spec), { rate: 60, tuned: matched(spec.feel, d.car.feel) }), shell = new Shell(scene, spec, { n: k, colour: c.colour, set: this.sets[k], name: c.name, cloth: c.cloth, hair: c.hair }); this.racers.push({ kind: 'crew', k, name: c.name, spec, car, shell, talent: c.talent }); }); }
  /** Everybody to their box. */
  grid() {
    const d = this.drive, C = this.course, n = this.racers.length, two = this.role !== 'alone', mySlot = n + (this.role === 'guest' ? 1 : 0), slot = C.slot(mySlot); this.racers.forEach((q) => { q.car.reset(C.slot(q.k)); q.pilot = new Pilot(C, q.car, { level: this.rules.level, talent: q.talent, seed: q.k + 1 + this.rules.seed % 5 }); q.lap = q.pilot.lap; q.done = null; q.times = []; q.net = null; });
    d.car.reset(slot); d.car.was = false; d.atWheel(); this.me = { kind: 'me', name: d.who, spec: d.own.spec, car: d.car, lap: new Lap(C, d.car), done: null, times: [] }; this.other = null; if (two && d.remote) { const s = C.slot(this.role === 'guest' ? n : n + 1); Object.assign(d.remote.car, { x: s.x, z: s.z, yaw: s.yaw, vx: 0, vz: 0 }); this.other = { kind: 'other', name: d.other, spec: d.remote.car.spec, car: d.remote.car, lap: new Lap(C, d.remote.car), done: null, times: [], fresh: false }; }
    this.all = [this.me, ...(this.other ? [this.other] : []), ...this.racers]; for (const q of this.all) if (q.kind !== 'other') q.car.others = this.all.filter((p) => p !== q).map((p) => p.car); if (!this.thinks) for (const q of this.racers) q.car.others = [];
    this.phase = 'wait'; this.time = 0; this.clock = 0; this.lit = 0; this.hold = .5 + 1.1 * rng(this.rules.seed + 5)(); this.final = false; this.shown = this.over = false; this.track.signal(0); this.track.cheer = .4; this.say('Get ready', 1.6); this.starts = this.role === 'guest' && !this.early ? null : 0; this.early = false; this.listed = null; if (this.role === 'host') this.tell({ a: 'lights' }); d.refresh();
  }
  tell(m) { this.drive.net?.tellOther({ t: 'race', ...m }); }
  say(text, seconds = 1.6, kind = '') { if (!this.word) return; this.word.textContent = text; this.word.className = 'ui on ' + kind; this.until = seconds; }
  // ---------------------------------------------------------------- every frame
  update(dt) {
    if (!this.all) return; dt = Math.min(dt, .1); const d = this.drive, C = this.course; this.time += dt; if (this.until > 0 && (this.until -= dt) <= 0) this.word.classList.remove('on');
    if (this.phase === 'wait' && this.starts !== null) this.lights(dt); if (this.phase === 'run' || this.phase === 'done') this.clock += dt;
    const lead = Math.max(this.me.done == null ? this.me.lap.run : -1e9, this.other && this.other.done == null ? this.other.lap.run : -1e9), moving = this.phase === 'run' || this.phase === 'done'; const laps = this.all.map((q) => q.lap);
    for (const q of this.racers) {
      if (this.thinks) { let i = { drive: 0, steer: 0, hand: 1 }; if (moving) { i = q.pilot.think(dt, laps.filter((l) => l !== q.lap), lead > -1e8 ? lead - q.lap.run : 0); if (q.done != null) { i.drive = q.car.speed > 13 ? -.35 : Math.min(i.drive, .4); } } q.car.step(dt, i); if (q.pilot.lost && moving) q.pilot.rescue(); } else this.follow(q, dt);
    }
    if (this.other?.car.gone === false && d.remote) this.other.car = d.remote.car; for (const q of this.all) { if (q.kind === 'other' && !this.phaseLive) { /* their car comes with a little delay */ } q.lap.car = q.car; q.lap.tick(dt); if (moving) this.count(q); }
    if (this.role === 'host' && moving) { this.due = (this.due ?? 0) - dt; if (this.due <= 0) { this.due = 1 / 12; const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000; this.tell({ a: 'cars', s: this.racers.map(({ car: c }) => [r2(c.x), r2(c.z), r3(near(c.yaw)), r2(c.vx), r2(c.vz), r3(c.steer), r2(c.turn), r2(c.gas), r2(c.brake)]) }); } }
    this.see(dt); this.board(dt); void C;
  }
  /** One red light after the other; when they go out the race is on. */
  lights(dt) {
    this.starts += dt; const t = this.starts - 1.9, n = clamp(Math.floor(t / .85) + 1, 0, 5), sound = this.drive.sound; if (n > this.lit) { this.lit = n; this.track.signal(n); sound.once('beep', undefined, .5); } if (t > 4 * .85 + .5 + this.hold) { this.phase = 'run'; this.clock = 0; this.track.signal(0); this.say('GO!', 1.1, 'go'); sound.once('go', undefined, .6); this.track.cheer = 1; for (const q of this.all) q.from = 0; this.drive.refresh(); }
  }
  /** Laps and finishes. */
  count(q) {
    if (q.done != null) return; const n = q.lap.laps; if (n > q.times.length) { const t = this.clock - q.times.reduce((a, b) => a + b, 0); q.times.push(t); const last = n >= this.rules.laps; if (q === this.me) { this.lapped(t, last); if (!last && n === this.rules.laps - 1) this.say('Last lap', 2); } if (last && (q !== this.other) && (q.kind !== 'crew' || this.thinks)) { q.done = this.clock; if (q === this.me) this.finished(); else if (this.role === 'host') this.tell({ a: 'end', k: q.k, at: q.done }); } }
  }
  lapped(t, last) { const s = saved(), id = this.drive.model, old = s.best[id], new_ = !(old <= t); if (new_) { s.best[id] = Math.round(t * 1000) / 1000; save(s); } if (!last) this.say(`${clockText(t)}${new_ && old ? '  Best lap yet' : ''}`, 2); this.fresh = new_ && !!old; }
  finished() { const d = this.drive; this.phase = 'done'; this.after = 0; const place = order(this.all).indexOf(this.me) + 1; if (this.role !== 'alone') this.tell({ a: 'done', at: this.me.done, best: Math.min(...this.me.times) }); this.say(this.all.length === 1 ? clockText(this.me.done) : place === 1 ? 'You won!' : `You finished ${nth(place)}`, 4, place === 1 ? 'go' : ''); d.sound.once('go', undefined, .5); this.track.cheer = 1; }
  /** The cars, their drivers and their sound. */
  see(dt) {
    const d = this.drive, camera = d.stage.camera; camera.updateMatrixWorld(); const F = this.frustum ??= new THREE.Frustum(); F.setFromProjectionMatrix((this.matrix ??= new THREE.Matrix4()).multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const ctx = { camera, night: d.night, time: this.time, frustum: F }; for (const q of this.racers) q.shell.turnNow = false; for (const q of [...this.racers].sort((a, b) => b.shell.need - a.shell.need).slice(0, 2)) q.shell.turnNow = true; for (const q of this.racers) q.shell.update(dt, q.car, ctx); this.track.update(dt, d.night);
    const { sound } = d; if (!sound.ctx) return; const flat = (this.flat ??= new THREE.Vector3()).set(1, 0, 0).applyQuaternion(camera.quaternion), hear = (x, y, z) => { const dx = x - camera.position.x, dy = y - camera.position.y, dz = z - camera.position.z, far = Math.hypot(dx, dy, dz); return { distance: far, pan: far > .5 ? (dx * flat.x + dy * flat.y + dz * flat.z) / far * clamp(far / 4, 0, 1) : 0 }; };
    for (const q of this.racers) { const c = q.car; (q.shell.voice ??= sound.voice(false, q.spec.engine.sound)).update({ rpm: q.shell.rpm, gas: c.gas, on: true, speed: c.speed, slip: c.slip, brake: c.brake, horn: false, paved: d.map.paved(c.x, c.z), ...hear(c.x, c.y + .6, c.z) }); }
    const far = hear(-160, 3, clamp(camera.position.z, -60, 50)).distance; this.noise ??= sound.hiss('bandpass', 760, .55, sound.way('game')); this.noise.g.gain.setTargetAtTime((.05 + .13 * this.track.cheer * (this.phase === 'run' && this.clock > 5 ? .6 : 1)) / (1 + (far / 22) ** 1.6), sound.ctx.currentTime, .3); this.noise.b.frequency.setTargetAtTime(700 + 160 * Math.sin(this.time * 1.9) + 90 * Math.sin(this.time * 4.7), sound.ctx.currentTime, .1);
  }
  /** Guest: glides to where the host says a car is. */
  follow(q, dt) {
    const c = q.car, n = q.net; if (!n) { c.settle(); return; } n.age += dt; const t = Math.min(n.age, .4), x = n.x + n.vx * t, z = n.z + n.vz * t, k = 1 - Math.exp(-dt * 9), jump = Math.hypot(x - c.x, z - c.z) > 12; c.vx = n.vx; c.vz = n.vz; c.x = jump ? x : c.x + n.vx * dt + (x - c.x - n.vx * dt) * k; c.z = jump ? z : c.z + n.vz * dt + (z - c.z - n.vz * dt) * k; const turn = near(n.yaw - c.yaw), was = c.yaw; c.yaw += jump ? turn : turn * (1 - Math.exp(-dt * 12)); const f = c.forward, rate = dt > 0 ? (c.yaw - was) / dt : 0;
    c.steer += (n.steer - c.steer) * k; c.turn += (n.turn - c.turn) * k; c.gas += (n.gas - c.gas) * k; c.brake += (n.brake - c.brake) * k; c.accel += (clamp(((f - (q.f ?? f)) / Math.max(dt, .001)), -13, 13) - c.accel) * (1 - Math.exp(-dt * 6)); q.f = f; c.side += (clamp(f * rate, -12, 12) - c.side) * (1 - Math.exp(-dt * 8)); c.roll = c.spec.feel.roll * c.side; c.pitch = -c.spec.feel.pitch * c.accel; c.reversing = f < -.3; c.spin = c.spin.map((w) => (w + f / c.spec.radius * dt) % (2 * Math.PI)); c.settle();
  }
  // ---------------------------------------------------------------- what is on the screen
  board(dt) {
    this.wait = (this.wait ?? 0) - dt; const put = (q, v) => { const e = this.hud.querySelector(q); if (e.textContent !== v) e.textContent = v; }, me = this.me; put('.clock b', clockText(me.done ?? this.clock)); if (this.wait > 0) return; this.wait = .12; const now = order(this.all), place = now.indexOf(me) + 1, best = Math.min(...me.times);
    put('.spot b', String(place)); put('.spot span', '/ ' + now.length); put('.lap b', `${Math.min(me.lap.laps + 1, this.rules.laps)}/${this.rules.laps}`); put('.best b', me.times.length ? clockText(best) : '–'); const step = this.course.step, text = now.map((q, i) => { const gap = q === me && me.done == null ? '' : q.done != null ? clockText(q.done) : this.phase === 'run' ? `${q.lap.run > me.lap.run ? '+' : '−'}${Math.abs((q.lap.run - me.lap.run) * step).toFixed(0)} m` : ''; return `<li class="${q.kind}"><b>${i + 1}</b><span>${q.name}</span><i>${gap}</i></li>`; }).join(''); if (text !== this.listed) { this.listed = text; this.who.innerHTML = text; }
    if (this.phase === 'run' && me.lap.wrong > 1.2 && !(this.until > .3)) this.say('Wrong way', .5, 'bad'); this.dots(); if (this.phase === 'done') { this.after += .12; const all = this.all.every((q) => q.done != null); if (!this.shown && this.after > 2.6) this.results(); else if (this.shown && !this.final && this.drive.use.menu.now?.race) { this.final = all; this.results(); } }
  }
  /** The order at the finish; it fills up while others are still driving. */
  results() {
    const d = this.drive, now = order(this.all), place = now.indexOf(this.me) + 1; this.shown = true; const best = Math.min(...this.me.times); d.use.menu.open({ race: true, title: this.all.length === 1 ? `${this.rules.laps} ${this.rules.laps === 1 ? 'lap' : 'laps'} in ${clockText(this.me.done)}` : place === 1 ? 'You won the race!' : `You finished ${nth(place)}`, text: `Your best lap: ${clockText(best)}${this.fresh ? ', your best in this car yet' : ''}.`, rows: now.map((q, i) => [String(i + 1), q.name, q.spec.name, q.done != null ? clockText(q.done) : 'still driving', q === this.me]), choices: this.choices(true) });
  }
  choices(end = false) { const two = this.role !== 'alone' && this.drive.remote; return [...(end ? [] : [{ text: 'Go on racing' }]), { text: 'Race again', go: () => { this.again(); if (two) this.tell({ a: 'again' }); } }, ...(end && !two ? [{ text: 'Another race', note: 'laps, drivers, car', go: () => { this.another(); return true; } }] : []), { text: 'Back to the car park', go: () => { this.play.quit(); } }, ...(end ? [{ text: 'Drive on', note: 'the track is yours' }] : [])]; }
  /** E in the car. */
  menu() { if (this.phase === 'done') this.results(); else this.drive.use.menu.open({ title: 'The race', text: 'The others go on while this is open.', choices: this.choices() }); }
  async again(o = null) { const d = this.drive; if (d.loading) return; d.use.menu.close(); d.fade.classList.add('on'); await sleep(260); if (this.gone) return; if (o) Object.assign(this.rules, o); this.rules.seed = (this.rules.seed * 31 + 7) % 1e9; this.grid(); await sleep(160); d.fade.classList.remove('on'); }
  another() { const p = this.play; Race.setup({ drive: this.drive, mode: null, games: () => this.results() }, async (o) => { await p.quit(true); p.start('race', o); }); }
  drawMap() { const P = this.course.road, x0 = Math.min(...P.map((p) => p.x)), x1 = Math.max(...P.map((p) => p.x)), z0 = Math.min(...P.map((p) => p.z)), z1 = Math.max(...P.map((p) => p.z)), k = 316 / Math.max(x1 - x0, z1 - z0); this.to = (x, z) => [180 - (x - (x0 + x1) / 2) * k, 180 - (z - (z0 + z1) / 2) * k]; const c = this.back = document.createElement('canvas'); c.width = c.height = 360; const g = c.getContext('2d'); g.lineJoin = 'round'; for (const [w, s] of [[17, 'rgba(12,14,22,.72)'], [9, '#e8ebf6']]) { g.lineWidth = w; g.strokeStyle = s; g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...this.to(p.x, p.z))); g.closePath(); g.stroke(); } const [a, b] = this.to(P[0].x, P[0].z); g.fillStyle = '#ff5fa2'; g.fillRect(a - 11, b - 2.5, 22, 5); }
  dots() { const g = this.chart.getContext('2d'); g.clearRect(0, 0, 360, 360); g.drawImage(this.back, 0, 0); for (const q of [...this.racers, ...(this.other ? [this.other] : []), this.me]) { const [x, y] = this.to(q.car.x, q.car.z); g.beginPath(); g.arc(x, y, q === this.me ? 11 : 8, 0, 7); g.fillStyle = q === this.me ? '#ff5fa2' : q === this.other ? '#5ad1ff' : '#ffcf5a'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#10131f'; g.stroke(); } }
  // ---------------------------------------------------------------- the other player
  heard2(m) {
    if (m.t !== 'race') return false; const num = (v, most = 1e4) => (Number.isFinite(v) ? clamp(v, -most, most) : 0);
    if (m.a === 'lights') { if (this.role === 'guest' && this.starts === null) this.starts = 0; else this.early = true; }
    else if (m.a === 'cars' && this.role === 'guest' && Array.isArray(m.s)) this.racers.forEach((q, i) => { const s = m.s[i]; if (!Array.isArray(s)) return; q.net = { x: num(s[0], 900), z: num(s[1], 900), yaw: num(s[2], 7), vx: num(s[3], 150), vz: num(s[4], 150), steer: num(s[5], 1), turn: num(s[6], 1), gas: num(s[7], 1), brake: num(s[8], 1), age: .04 }; });
    else if (m.a === 'end' && this.role === 'guest') { const q = this.racers[m.k]; if (q && q.done == null) q.done = Math.abs(num(m.at, 1e5)); }
    else if (m.a === 'done' && this.other && this.other.done == null) { this.other.done = Math.abs(num(m.at, 1e5)); if (this.phase === 'run') this.drive.toast(`${this.other.name} has finished.`, 'info', 3500); }
    else if (m.a === 'again') this.again(); return true;
  }
  /** The other player left: the race goes on without them, and the computer drivers think here from now on. */
  alone() { if (this.role === 'alone') return; const was = this.role; this.role = 'alone'; if (this.starts === null) this.starts = 0; if (!this.all) return; this.all = this.all.filter((q) => q !== this.other); this.other = null; for (const q of this.all) q.car.others = this.all.filter((p) => p !== q).map((p) => p.car); if (was === 'guest') for (const q of this.racers) { q.pilot = new Pilot(this.course, q.car, { level: this.rules.level, talent: q.talent, seed: q.k + 1 }); q.pilot.lap = q.lap; q.pilot.time = 9; } }
  /** R: back onto the track, facing the right way. */
  reset() { if (this.phase !== 'run' && this.phase !== 'done') return; const d = this.drive, l = this.me.lap, o = clamp(l.o, -4, 4), p = this.course.at(l.i, o); d.car.reset(p); d.own.wheelAngle = 0; d.placeCar(0); d.ridePlace(); d.cut(d.view); d.resetHair(); }
  end() {
    const d = this.drive; this.gone = true; document.body.classList.remove('racing'); for (const q of this.racers) q.shell.dispose(); this.racers = []; this.all = null; if (this.noise) { try { this.noise.s.stop(); } catch { /* it was silent */ } this.noise = null; } for (const e of [this.hud, this.who, this.word, this.chart]) e?.remove(); d.use.menu.close(); if (d.track) { d.track.signal(0); d.track.show(false); } if (d.car) d.car.others = d.remote ? [d.remote.car] : []; d.tellTrack(false); d.armed.place(); if (d.world && this.wasNight !== undefined && d.dark !== this.wasNight) d.setNight(this.wasNight, false);
  }
}
