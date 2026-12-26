// Riding the skateboard (J), for walking about outside. W pushes, A and D turn, Space held and let go jumps, Q and E in the air turn the board, C grabs it.
// board.js knows how it rolls, stance.js how you stand on it, park.js what the park is like.
import * as THREE from 'three';
import { overlays } from '../api/overlay.js';
import { Combo, FLIPS, Ride } from './board.js';
import { skateboard } from './deck.js';
import { stance } from './stance.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), { abs, atan2, exp, hypot, max, min, sin, cos, PI } = Math, clamp = (x, a, b) => min(b, max(a, x)), near = (a) => atan2(sin(a), cos(a)), FAR = { d: 4.3, s: 0, h: .30, fov: 58 }, KEY = 'jade-skate-best', NONE = { push: 0, fast: 0, brake: 0, turn: 0, crouch: false, pop: null, flip: null, grab: 0 };
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html; document.body.append(t.content.firstChild); return document.body.lastChild; };
/** How a board stands in the world. */
const frame = (r) => { const y = r.n.clone(), z = r.f.clone().multiplyScalar(r.stance), x = y.clone().cross(z).normalize(); z.crossVectors(x, y); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };

/** Wheels on concrete, a deck on steel. */
class Rolling {
  constructor(sound) { this.sound = sound; }
  start() { const { sound } = this, c = sound.ctx; if (!c || this.all) return !!this.all; const src = c.createBufferSource(), low = c.createBiquadFilter(), g = c.createGain(), hiss = c.createBiquadFilter(), h = c.createGain(), ring = c.createBiquadFilter(), m = c.createGain(), to = sound.way('steps', sound.room); src.buffer = sound.noise; src.loop = true; low.type = 'bandpass'; low.Q.value = .6; hiss.type = 'highpass'; hiss.frequency.value = 2400; ring.type = 'bandpass'; ring.frequency.value = 1320; ring.Q.value = 7; for (const [f, v] of [[low, g], [hiss, h], [ring, m]]) { v.gain.value = 0; src.connect(f).connect(v).connect(to); } src.start(); this.all = [src, low, g, hiss, h, ring, m]; Object.assign(this, { c, low, g, h, m, ring }); return true; }
  update(speed, soft, grind) { if (!this.start()) return; const t = this.c.currentTime, s = clamp(speed / 9, 0, 1.2); this.low.frequency.setTargetAtTime((soft ? 210 : 330) + 620 * s, t, .06); this.g.gain.setTargetAtTime(grind ? .05 : s * (soft ? .26 : .36), t, .04); this.h.gain.setTargetAtTime(grind ? .10 + .10 * s : s * s * (soft ? .02 : .055), t, .03); this.m.gain.setTargetAtTime(grind ? .52 + .35 * s : 0, t, .02); if (grind) this.ring.frequency.setTargetAtTime(1100 + 700 * s, t, .1); }
  stop() { const { all } = this; if (!all) return; this.all = null; const t = this.c.currentTime; for (const g of [this.g, this.h, this.m]) g.gain.setTargetAtTime(0, t, .05); setTimeout(() => { for (const n of all) { n.stop?.(); n.disconnect(); } }, 400); }
}

export class Skate {
  constructor(drive) {
    this.d = drive; this.on = false; this.combo = new Combo(); this.noise = new Rolling(drive.sound); this.ride = new Ride((x, z) => this.surface(x, z)); this.loose = null; this.their = { on: false }; this.f = {}; this.keys(); try { this.best = Number(localStorage.getItem(KEY)) || 0; } catch { this.best = 0; }
    this.hint = el('<div id="skate-hint" class="ui"><b></b><span><kbd>W</kbd> push</span><span><kbd>S</kbd> brake</span><span><kbd>A</kbd><kbd>D</kbd> turn</span><span><kbd>Space</kbd> hold, let go: jump</span><span><kbd>Q</kbd><kbd>E</kbd> tricks in the air</span><span><kbd>C</kbd> grab</span><span><kbd>J</kbd> get off</span></div>'); this.score = el('<div id="skate-score" class="ui"><b></b><span></span></div>');
  }
  get p() { return this.d.walk.root.position; }
  get may() { const { air } = this.d; return air.usable && !air.on; }
  // ---------------------------------------------------------------- keys
  keys() {
    const typing = (e) => e.altKey || e.metaKey || e.target?.isContentEditable || e.target?.matches?.('input:not([type=range]):not([type=checkbox]):not([type=color]),textarea,select'), mine = (e) => { e.preventDefault(); e.stopImmediatePropagation(); }; this.in = { crouch: false, grab: false, pop: null, q: 0, e: 0, charge: 0 };
    addEventListener('keydown', (e) => {
      const { d } = this; if (typing(e) || overlays.open.length || !d.active || d.state !== 'foot') return; if (e.code === 'KeyJ' && !e.ctrlKey) { mine(e); if (!e.repeat) this.toggle(); return; } if (!this.on) return; const I = this.in;
      if (e.code === 'Space') { mine(e); if (!e.repeat) { I.crouch = true; I.charge = 0; } } else if (e.code === 'KeyQ' || e.code === 'KeyE') { mine(e); if (!e.repeat) I[e.code === 'KeyQ' ? 'q' : 'e'] = .22; } else if (e.code === 'KeyC') { mine(e); I.grab = true; } else if (e.code === 'KeyF') { mine(e); if (!e.repeat) this.off(); }
      else if (e.code === 'KeyZ') { mine(e); if (e.repeat) return; if (d.air.aim()) { this.off(); d.air.key(); } else d.toast('Nothing within reach there.', 'info', 2000); } else if (e.code.startsWith('Control')) mine(e);
    }, true);
    addEventListener('keyup', (e) => { const I = this.in; if (e.code === 'Space' && I.crouch) { I.crouch = false; if (this.on) I.pop = clamp((I.charge - .05) / .42, 0, 1); } if (e.code === 'KeyC') I.grab = false; }, true); addEventListener('blur', () => { Object.assign(this.in, { crouch: false, grab: false, pop: null }); });
    document.addEventListener('mousemove', (e) => { if (this.on && this.d.over?.locked && abs(e.movementX) + abs(e.movementY) > 1) this.looked = this.d.time; });
  }
  /** The models are made while nobody waits for them. */
  prepare() { if (this.mine) return; const { stage } = this.d, all = [this.mine, this.other] = [skateboard(), skateboard()]; for (const m of all) { m.name = 'Skateboard'; m.visible = false; m.castShadow = true; m.raycast = () => {}; m.frustumCulled = false; stage.scene.add(m); } stage.compiled({ traverse: (f) => all[0].traverse(f) }).catch(() => {}).then(() => { this.ready = true; }); }
  toggle() {
    const { d } = this; if (this.on) { this.off(); return; } if (!this.may) { if (d.play.mode) d.toast('No skateboard while a game is running.', 'info', 2600); else if (d.visit.inside) d.toast('Not in here. Take it outside.', 'info', 2600); return; }
    const { walk, over, map } = d, p = this.p; if (d.air.deck) { d.toast('Not up here. The board needs the ground.', 'info', 2600); return; } if (walk.prone.on) { walk.prone.up(); return; } if (map.depth(p.x, p.z) > .2) { d.toast('Not in the water.', 'info', 2200); return; }
    this.prepare(); const yaw = walk.root.rotation.y, speed = walk.weight > .3 ? min(6, walk.pace ?? 0) : 0; this.ride.rails = this.ride.rails.length || !map.ramps ? this.ride.rails : new Ride(this.ride.ground, map.ramps.rails).rails; walk.jump.reset(); walk.held.delete('KeyC'); walk.squat = false; walk.stand(); d.air.keep(); d.armed.stow?.(); if (!over.view) over.set(1, true); this.ride.start(p.clone(), yaw, speed); this.loose = null; this.f = { crouch: .3, push: 0, lean: 0, air: 0, tuck: 0, slide: 0, q: walk.root.quaternion.clone(), y: p.y, bump: .25 }; this.lip = false; this.joint = null; Object.assign(this.in, { crouch: false, grab: false, pop: null, q: 0, e: 0 });
    this.on = true; this.combo.clear(); walk.sky.go('skate', true); over.far = FAR; over.follow = () => this.watch; this.watch = p.clone(); this.hint.classList.add('on'); d.sound.wake(); d.sound.once('skland', undefined, .6); this.tell(); if (!this.told) { this.told = true; if (map.ramps && map.park && map.ramps.far(p.x, p.z) > 60) d.toast('There is a skate park down the road from the car park. M shows it on the map.', 'info', 4500); }
  }
  /** Off the board and on foot again. */
  off() {
    if (!this.on) return; const { d, ride: r } = this, { walk } = d, p = this.p, fast = hypot(r.v.x, r.v.z), yaw = fast > .6 ? atan2(r.v.x, r.v.z) : r.yaw; this.leave(); walk.root.rotation.set(0, near(yaw), 0); p.y = max(p.y, d.map.height(p.x, p.z)); walk.touch(clamp(fast / 12, .12, .6)); if (fast > 2) { walk.weight = 1; walk.run = clamp(fast / 9, .2, 1); } d.sound.once('land', undefined, .5); d.air.draw();
  }
  leave() { const { over } = this.d; this.on = false; over.far = null; over.follow = null; over.y = undefined; this.noise.stop(); this.hint.classList.remove('on'); this.combo.clear(); this.show(''); this.tell(); }
  /** Something else begins: a car, a game, another place. */
  clear() { this.loose = null; if (!this.on) return; const { walk } = this.d; if (walk.sky.mode === 'skate') walk.sky.go(null); walk.root.rotation.set(0, near(this.ride.yaw), 0); this.leave(); }
  /** Down you go; the board rolls on alone. */
  tumble(why) {
    const { d, ride: r } = this, { walk } = d, fast = hypot(r.v.x, r.v.z), board = new Ride(r.ground); const aside = Math.random() < .5 ? -1 : 1; board.start(r.p.clone(), r.yaw + aside * (.5 + .4 * Math.random()), clamp(abs(r.s) * .8, 2.2, 4.5)); board.stance = r.stance; this.loose = { r: board, t: 0 }; const lost = this.combo.points > 0; this.leave(); walk.sky.go(null); const yaw = fast > .5 ? atan2(r.v.x, r.v.z) : r.yaw; walk.root.rotation.set(0, near(yaw), 0); walk.jump.reset(); walk.weight = 1; walk.pace = clamp(fast, 1.5, 5); walk.direction.set(sin(yaw), 0, cos(yaw)); this.p.y = max(this.p.y, d.map.height(this.p.x, this.p.z)); walk.prone.down(); this.lying = 1.7; d.sound.once('fall', undefined, .9); d.sound.once('skpop', undefined, .5); this.show(lost ? 'Bail! The points are gone.' : { wall: 'Bail!', flip: 'Bail! The board was still turning.', side: 'Bail! You came down sideways.', hard: 'Bail! That was too high.' }[why] ?? 'Bail!', '', 1.8, true);
  }
  // ---------------------------------------------------------------- the ground
  surface(x, z) {
    const { map } = this.d; if (!map) return { y: 0, n: [0, 1, 0], soft: 0 }; const q = map.park?.at(x, z); if (q) { q.soft = 0; return q; } const e = .24, h = (a, b) => map.height(a, b), sx = (h(x + e, z) - h(x - e, z)) / (2 * e), sz = (h(x, z + e) - h(x, z - e)) / (2 * e), l = 1 / hypot(sx, sz, 1); return { y: h(x, z), n: [-sx * l, l, -sz * l], soft: clamp(1 - (map.paved(x, z) - .1) * 1.4, 0, 1) + 1.2 * map.muddy(x, z) };
  }
  /** Walls, trunks, fences and vehicles. */
  walls() {
    const { d, ride: r } = this, q = r.p.clone(); if (r.mode === 'grind') return; d.map.keepOut(q, .17, 2); d.car.pushOut(q); for (const o of d.car.parked) o.pushOut(q); d.remote?.car.pushOut(q); const x = q.x - r.p.x, z = q.z - r.p.z, l = hypot(x, z); if (l < 1e-3) return; r.p.x = q.x; r.p.z = q.z; const n = V(x / l, 0, z / l), v = r.mode === 'ground' ? r.f.clone().multiplyScalar(r.s) : r.v; if (v.dot(n) < -.25) { const fast = v.length(); r.bump(n, fast); if (r.mode === 'ground') r.v.copy(r.f).multiplyScalar(r.s); }
  }
  // ---------------------------------------------------------------- every frame
  tick(dt) {
    const { d } = this, { walk, over, map } = d; if (this.lying > 0 && (this.lying -= dt) <= 0 && walk.prone.lying) walk.prone.up(); if (this.loose) { const l = this.loose; l.t += dt; if (l.t > 4.5) this.loose = null; else if (dt > 0 && l.r.mode !== 'down') l.r.step(min(dt, .04), NONE); }
    if (!this.on) { if (!this.mine && this.may && (this.wait = (this.wait ?? 4) - dt) <= 0) this.prepare(); if (!this.asked && map.park && this.may && map.park.inside(this.p.x, this.p.z)) { this.asked = true; if (!this.told) d.toast('J gets out your skateboard.', 'info', 4500); } return; }
    if (!this.may || walk.sky.mode !== 'skate') { this.clear(); return; } if (!(dt > 0)) return; const r = this.ride, I = this.in, held = (...k) => (k.some((x) => walk.held.has(x)) ? 1 : 0), side = held('KeyA', 'ArrowLeft') - held('KeyD', 'ArrowRight'), air = r.mode === 'air'; if (I.crouch) I.charge += dt; let flip = null;
    if (I.q > 0 || I.e > 0) { const both = I.q > 0 && I.e > 0; I.q -= dt; I.e -= dt; if (air && !r.flip && (both || max(I.q, I.e) < .15)) { flip = both ? 'tre' : I.q > I.e ? 'kick' : 'shove'; I.q = I.e = 0; } }
    const input = { push: held('KeyW', 'ArrowUp'), fast: held('ShiftLeft', 'ShiftRight'), brake: held('KeyS', 'ArrowDown'), turn: side, crouch: I.crouch, pop: air ? null : I.pop, flip, grab: I.grab ? 1 : 0 }; if (r.mode !== 'air' || (I.pop !== null && (this.late = (this.late ?? 0) + dt) > .12)) { I.pop = null; this.late = 0; }
    const n = max(1, Math.ceil(dt / .0125)); for (let i = 0; i < n && r.mode !== 'down'; i++) { r.step(dt / n, i ? { ...input, pop: null, flip: null } : input); if (r.mode !== 'down') this.walls(); } const W = map.wide ?? { x0: -300, x1: 480, z0: -400, z1: 400 }; r.p.x = clamp(r.p.x, W.x0 + 60, W.x1 - 60); r.p.z = clamp(r.p.z, W.z0 + 60, W.z1 - 60); this.p.copy(r.p); this.happened(); if (!this.on) return; if (map.depth(r.p.x, r.p.z) > .25) { this.off(); return; }
    this.body(dt, input); this.follow(dt); this.points(dt); this.noise.update(r.mode === 'ground' ? abs(r.s) : r.mode === 'grind' ? abs(r.s) : 0, r.soft > .4, r.mode === 'grind'); this.joints(); const mph = Math.round((r.mode === 'ground' ? abs(r.s) : r.v.length()) * 2.237); if (mph !== this.mph) { this.mph = mph; this.hint.firstChild.textContent = `${mph} mph`; }
  }
  /** What the board did: sounds and tricks. */
  happened() {
    const { d, ride: r, combo: c } = this, S = (n, p) => d.sound.once(n, undefined, p); for (const e of r.events.splice(0)) switch (e.what) {
      case 'push': S('skpush', .55); break; case 'pop': S('skpop', .9); this.lip = false; this.say('skpop'); break; case 'lip': this.lip = true; S('skpop', .35); break; case 'launch': this.lip = false; break; case 'flip': this.say('', e.kind); break;
      case 'caught': S('skcatch', .6); c.add(FLIPS[e.kind].name, FLIPS[e.kind].points); break; case 'grind': S('skland', .8); c.flight({ air: 0, spun: e.spun, held: e.held }); c.add(e.name, 100); break; case 'ungrind': c.points += Math.round(200 * e.t); c.idle = 0; break;
      case 'land': if (e.air > .12) { S('skland', clamp(.35 + e.into * .09, .35, 1)); this.say('skland'); } this.f.bump = clamp(e.into * .09, 0, .55); c.flight(e, this.lip); this.lip = false; break; case 'bump': if (d.time - (this.hit ?? 0) > .4 && e.fast > .8) { this.hit = d.time; S('skland', .5); } break; case 'fall': this.tumble(e.why); return;
    }
  }
  body(dt, input) {
    const { walk } = this.d, r = this.ride, f = this.f, k = (q) => 1 - exp(-dt * q), to = (n, v, q) => { f[n] += (v - f[n]) * k(q); }, air = r.mode === 'air', pipe = !air && r.n.y < .93; f.bump *= exp(-dt * 6); f.t = (f.t ?? 0) + dt; f.up = air ? (f.up ?? 0) + dt : 0; to('crouch', input.crouch ? .95 : air ? (f.up < .10 && !r.vert ? .10 : r.grab > .3 ? .95 : .62) : r.mode === 'grind' ? .50 : (pipe ? .46 : .20) + min(.16, abs(r.s) * .018) * (1 - f.push) + f.bump, air ? 11 : 9); to('push', r.kicking && r.kick > 0 ? 1 : 0, 11); to('lean', clamp((r.turnV ?? 0) * abs(r.s) * .075, -1, 1) * (air ? 0 : 1), 7); to('air', air ? 1 : 0, 8); to('tuck', r.flip ? 1 : 0, 16); to('slide', r.mode === 'grind' ? 1 : 0, 9); if (r.kick > 0) f.kick = r.kick;
    f.q.slerp(frame(r), k(r.mode === 'ground' && abs(r.s) < .5 ? 14 : 34)); walk.root.quaternion.copy(f.q); const { row, toes } = stance({ dir: r.stance * r.lead, crouch: clamp(f.crouch, 0, 1), push: f.push, kick: f.kick ?? 0, lean: f.lean * r.stance, air: f.air, tuck: f.tuck, grab: r.grab, slide: f.slide, size: walk.prone.S ?? 1, t: f.t }); walk.sky.want = { row, toes, swift: 10 };
  }
  follow(dt) {
    const { over, time } = this.d, r = this.ride, k = (q) => 1 - exp(-dt * q), p = r.p, w = this.watch, go = p.clone().add(r.n).sub(Y); w.x += (go.x - w.x) * k(22); w.z += (go.z - w.z) * k(22); w.y += (go.y - w.y) * k(9); if (w.distanceTo(go) > 3) w.copy(go); const fast = hypot(r.v.x, r.v.z); if (time - (this.looked ?? -9) < 1.3 || fast < .9 || r.vert || (r.mode === 'ground' && r.n.y < .55) || over.orbit) return; const off = near(atan2(r.v.x, r.v.z) - over.yaw); over.yaw = near(over.yaw + off * k(abs(off) > 1.8 ? 1.7 : 2.6)); over.pitch += (-.17 - over.pitch) * k(1.2);
  }
  /** The wheels click over the joints between the slabs. */
  joints() { const { map, time } = this.d, r = this.ride, P = map.park; if (r.mode !== 'ground' || !P?.inside(r.p.x, r.p.z) || r.p.y > P.top + .02) { this.joint = null; return; } const at = Math.floor((r.p.z - P.z + 5.5) / 2.75) + 100 * Math.floor((r.p.x - P.x + 12.5) / 3.125); if (this.joint !== null && at !== this.joint && time - (this.clicked ?? 0) > .09 && abs(r.s) > 1) { this.clicked = time; const v = clamp(abs(r.s) / 9, .15, .8) * .5; this.d.sound.once('skjoint', undefined, v); setTimeout(() => { if (this.on) this.d.sound.once('skjoint', undefined, v * .8); }, 1000 * .42 / abs(r.s)); } this.joint = at; }
  // ---------------------------------------------------------------- points
  points(dt) {
    const c = this.combo; if (this.ride.mode === 'ground') { const w = c.rest(dt); if (w) { const best = w > this.best && w >= 300; if (best) { this.best = w; try { localStorage.setItem(KEY, String(w)); } catch { /* storage is off */ } } this.show(`+${w.toLocaleString('en-US')}`, best ? 'Your best run so far' : `Best: ${this.best.toLocaleString('en-US')}`, 2.2); this.d.sound.once(best ? 'lap' : 'pickup', undefined, .5); return; } }
    if (c.list.length) { const many = new Set(c.list).size; this.show(c.list.slice(-6).join(' + '), `${c.points.toLocaleString('en-US')}${many > 1 ? ` × ${many}` : ''}`, 1); } else if (this.left > 0 && (this.left -= dt) <= 0) this.show('');
  }
  show(text, more = '', left = 0, bad = false) { this.left = left; if (bad) setTimeout(() => { if (!this.on || !this.combo.list.length) this.show(''); }, left * 1000); const k = text + '|' + more; if (k === this.shown) return; this.shown = k; this.score.classList.toggle('on', !!text); this.score.classList.toggle('bad', bad); if (text) { this.score.children[0].textContent = text; this.score.children[1].textContent = more; } }
  // ---------------------------------------------------------------- the boards you see
  after(dt) {
    if (!this.mine) return; const { d } = this, seen = this.ready && d.active && !d.garage.on && d.world?.root.visible !== false, place = (m, p, q, flip) => { m.position.copy(p); m.quaternion.copy(q); if (flip) { const t = clamp(flip.t, 0, 1), u = t * t * (3 - 2 * t), turn = new THREE.Quaternion(); if (flip.kind !== 'kick') turn.setFromAxisAngle(Y, u * PI * (flip.kind === 'tre' ? 2 : 1)); if (flip.kind !== 'shove') turn.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), u * 2 * PI)); const mid = V(0, .07, 0); m.quaternion.multiply(turn); m.position.add(mid.clone().applyQuaternion(q)).sub(mid.applyQuaternion(m.quaternion)).addScaledVector(Y, -.05 * sin(PI * t)); } };
    this.mine.visible = !!seen && (this.on || !!this.loose); if (this.on) place(this.mine, this.p, d.walk.root.quaternion, this.ride.flip); else if (this.loose) place(this.mine, this.loose.r.p, frame(this.loose.r));
    const t = this.their, r = d.remote, show = seen && t.on && r?.group.visible && !d.apart && r.body.scene.visible && !r.flags.riding; this.other.visible = !!show; if (t.flip && (t.flip.t += dt / FLIPS[t.flip.kind].t) >= 1) t.flip = null; if (show) place(this.other, r.root.position, r.root.quaternion, t.flip);
  }
  // ---------------------------------------------------------------- the other player
  tell(more) { const { net } = this.d; if (net?.state === 'open') net.tellOther({ t: 'skate', on: this.on ? 1 : 0, ...more }); }
  say(sound, flip) { this.tell({ s: sound || undefined, f: flip }); }
  heard(m) { const t = this.their, { d } = this; t.on = !!m.on; if (t.on) this.prepare(); if (FLIPS[m.f]) t.flip = { kind: m.f, t: 0 }; if (['skpop', 'skland'].includes(m.s) && d.remote && !d.apart) { const far = d.remote.root.position.distanceTo(d.stage.camera.position); if (far < 40) d.sound.once(m.s, undefined, .8 / (1 + (far / 7) ** 1.4)); } }
}
