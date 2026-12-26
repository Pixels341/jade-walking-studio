// A seat in the barber's chair: you look at yourself in the mirror, pick a hairstyle and a colour, and get up with it. A and D turn the chair.
import { Vector3 as V } from 'three';
import { Picker } from '../hair/picker.js';
import { heads } from '../drive/land.js';

const X = -2.75, SEAT = .545, HIP = .115, RISE = SEAT + HIP - .5, ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
export class Barber {
  constructor(venues) {
    this.v = venues; const d = this.drive = venues.drive; this.name = 'In the barber chair'; this.seat = this.theirs = -1; this.turn = this.want = 0; this.cutting = 0; this.shown = [0, 0, 0];
    this.at = [0, 1, 2].map((i) => { const p = new V(); d.use.add({ at: () => { const L = this.lot; return L ? p.copy(L.spot(X, this.stations[i], 1)) : null; }, r: 1.45, words: () => (d.play.mode ? null : this.theirs === i ? null : 'Take a seat and get your hair done'), go: () => this.sit(i) }); return p; });
    this.panel = document.createElement('div'); this.panel.id = 'salon'; this.panel.className = 'hidden'; this.panel.innerHTML = '<strong>Fresh Cuts</strong><p>Pick a style. <kbd>A</kbd> <kbd>D</kbd> turn the chair, drag to look around.</p><div class="pick"></div><button type="button" class="up"><kbd>E</kbd> Done, stand up</button>'; document.body.append(this.panel); this.panel.querySelector('.up').onclick = (e) => { e.currentTarget.blur(); this.leave(); };
  }
  get lot() { return this.v.lot('salon'); }
  get stations() { return heads.landsalon.stations; }
  /** hair: { person, now, pick } like for the page with the characters. */
  picker() { const h = this.hair; if (this.pick || !h) return; this.pick = new Picker(this.panel.querySelector('.pick'), { ...h, pick: (w) => this.cut(w) }); }
  /** First the scissors, then the new hair. */
  async cut(hair) { this.cutting = Math.max(this.cutting, 1.5); this.v.drive.net?.tellOther({ t: 'venue', at: 'salon', do: 'cut' }); await wait(650); return this.hair.pick(hair); }
  /** The nearest free chair, for somebody who asked the barber. */
  free() { const p = this.drive.walk.root.position, L = this.lot; return [0, 1, 2].filter((i) => i !== this.theirs).sort((a, b) => Math.abs(L.b(p.x) - this.stations[a]) - Math.abs(L.b(p.x) - this.stations[b]))[0]; }

  // ---------------------------------------------------------------- down and up
  sit(i) {
    const d = this.drive, L = this.lot, r = d.walk.root; if (!L || d.state !== 'foot' || i === this.theirs) return; const was = d.visit.middle(); this.seat = i; this.turn = this.want = 0; d.walk.auto = null; d.walk.held.clear(); d.hold(.95); d.state = 'seat'; d.act = this; this.place(); d.visit.glide(was); this.sound('sit', .8); this.sound('steam', .10); this.tell({ do: 'sit', seat: i }); const c = d.stage.camera, t = d.stage.controls.target; this.fly = { t: 0, from: c.position.clone(), to: t.clone(), fov: c.fov }; d.over.drop(); this.picker(); this.pick?.show(true); this.panel.classList.remove('hidden'); d.refresh();
  }
  place() { const r = this.drive.walk.root; r.position.copy(this.lot.spot(X, this.stations[this.seat], .15 + RISE)); r.rotation.set(0, this.turn, 0); r.updateMatrixWorld(true); }
  leave(quick = false) {
    const d = this.drive, r = d.walk.root, L = this.drive.map.sites.find((s) => s.id === 'salon'), i = this.seat; if (i < 0) return; const was = d.visit.middle(); if (!quick) d.hold(.85); this.seat = -1; d.act = null; d.walk.reset(); r.position.copy(L.spot(X + .30, this.stations[i] + .80, .15)); r.rotation.set(0, Math.PI, 0); r.updateMatrixWorld(true); if (d.state === 'seat') d.state = 'foot'; if (!quick) { d.visit.glide(was); this.sound('sit', .5); } this.fly = null; this.panel.classList.add('hidden'); this.want = 0; this.tell({ do: 'stand', seat: i }); if (d.over.on && d.over.view) d.over.grab(); d.refresh();
  }
  tell(m) { this.drive.net?.tellOther({ t: 'venue', at: 'salon', ...m }); }
  sound(name, power) { const L = this.lot; if (L) this.v.sound(name, L, power, X, this.stations[Math.max(0, this.seat < 0 ? this.theirs : this.seat)]); }
  greet() { if (this.seat >= 0) this.tell({ do: 'sit', seat: this.seat }); }
  heard(m) {
    const i = Number.isInteger(m.seat) && m.seat >= 0 && m.seat < 3 ? m.seat : -1; if (m.do === 'sit' && i >= 0) { this.theirs = i; if (i === this.seat && this.drive.net?.role === 'guest') { this.drive.toast(`${this.drive.other} was sitting there first.`, 'info', 3000); this.leave(); } } else if (m.do === 'stand') this.theirs = -1; else if (m.do === 'cut' && this.theirs >= 0) this.theirCut = 1.5;
  }
  /** Where the barber works: { chair, p: the head } or null. */
  get job() { const L = this.lot, i = this.seat >= 0 ? this.seat : this.theirs; if (!L || i < 0) return null; const body = i === this.seat ? this.drive.stage.avatar?.bones.get('head')?.node : null, p = body ? body.getWorldPosition(new V()) : new V().copy(L.spot(X, this.stations[i], 1.45)); return { i, p, busy: i === this.seat ? this.cutting : this.theirCut ?? 0 }; }

  // ---------------------------------------------------------------- every frame
  update(dt) {
    const d = this.drive, s = this.v.view.of('salon'); if (!d.remote || d.apart) this.theirs = -1; this.cutting = Math.max(0, this.cutting - dt); this.theirCut = Math.max(0, (this.theirCut ?? 0) - dt); if (this.pick?.busy) this.cutting = Math.max(this.cutting, .4);
    if ((this.cutting || this.theirCut) && (this.snip = (this.snip ?? 0) - dt) <= 0) { this.snip = .17 + Math.random() * .16; this.sound('snip', .8); }
    if (s?.chairs) { let any = false; for (const i of [0, 1, 2]) { const to = i === this.seat ? this.turn : i === this.theirs ? d.remote.root.rotation.y : 0, k = i === this.seat ? 1 : 1 - Math.exp(-dt * 6), at = this.shown[i], gap = Math.atan2(Math.sin(to - at), Math.cos(to - at)); if (Math.abs(gap) < 1e-4) continue; this.shown[i] = at + gap * k; s.chairs.items[i].a = this.shown[i]; any = true; } if (any) s.redo(s.chairs.set); }
  }
  sitting(dt, body, status, live) {
    const d = this.drive, { walk } = d, held = walk.held, on = (...k) => k.some((x) => held.has(x)); if (on('KeyW', 'KeyS', 'ArrowUp', 'ArrowDown')) { held.clear(); this.leave(); return 'Standing up'; }
    this.want += (on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft')) * dt * 1.9; this.turn += (this.want - this.turn) * (1 - Math.exp(-dt * 7)); this.place(); walk.stance.advance(dt, status, { weight: 0, run: 0 }); const breath = Math.sin(walk.stance.breathPhase), t = walk.stance.t ?? 0, gx = (walk.stance.yaw ?? 0) * .35, gy = (walk.stance.pitch ?? 0) * .3, seat = d.seat;
    seat.car = { hip: new V(0, .5, 0), spots: [1, -1].map((g) => ({ p: new V(g * .335, .785 - RISE, .085), along: new V(-g * .06, -.16, .98).normalize(), thumb: new V(-g * .96, .12, .20).normalize(), curl: .42 })) }; const foot = (g) => [g * .105, .285 - RISE, .50 + .012 * g, .10, g * .08];
    seat.solve({ hips: [0, .5 + .0012 * breath, -.030], pelvis: [-.13, 0, 0], torso: [-.005 - .012 * breath, .02 * Math.sin(t * .4), 0], neck: [.05 + gy * .4, gx * .5, 0], head: [.06 + gy, gx, 0], left: foot(1), right: foot(-1), hands: [['spot', 'spot', 1], ['spot', 'spot', 1]], turn: 0, door: 0, breath }, body.deltas, body.offset, live && (status.face || status.body)); d.ease(dt, body); return 'In the barber chair';
  }
  /** Glides to a place behind the shoulder, where the face is in the mirror; then you may look around freely. */
  camera(dt, cam, c) {
    const L = this.lot; if (!L) return; const z = this.stations[this.seat], p = new V().copy(L.spot(X + 1.42, z - .60, 1.74)), t = new V().copy(L.spot(X - .62, z - .76, 1.40)); c.minDistance = .7; c.maxDistance = 3.2;
    if (this.fly) { const f = this.fly; f.t = Math.min(1, f.t + dt / 1.15); const k = ease(f.t); cam.position.copy(f.from).lerp(p, k); c.target.copy(f.to).lerp(t, k); c.enabled = false; cam.lookAt(c.target); if (f.t >= 1) this.fly = null; }
    else { c.enabled = true; const q = cam.position, a = L.a(q.z), b = L.b(q.x), h = q.y - L.y, A = Math.min(4.15, Math.max(-4.22, a)), B = Math.min(-.35, Math.max(-7.2, b)), H = Math.min(2.9, Math.max(.35, h)); if (A !== a || B !== b || H !== h) q.copy(L.spot(A, B, H)); }
    return 40;
  }
  key(k) { if (k === 'e') { this.leave(); return true; } return false; }
  words() { return ''; }
}
