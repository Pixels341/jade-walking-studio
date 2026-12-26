// Riding in the car that drives itself: you say where to, it takes you there. Also its doors, which move by themselves.
// The way itself and the driving are in chauffeur.js.
import { Chauffeur } from './chauffeur.js';
import { SHOP, clamp } from './map.js';

const LOOKS = ['North viewpoint', 'Beach viewpoint', 'South viewpoint', 'East viewpoint', 'Farm viewpoint'], num = (v, most) => (Number.isFinite(v) ? clamp(v, -most, most) : 0);
/** Places with a name, for the list over the map: { name, x, z }. */
export function places(map) {
  const W = map.wide, out = [{ name: 'Car park', x: -13, z: -8 }, { name: 'Paint shop', x: SHOP.x + 1, z: SHOP.z - 13 }]; if (!W) return out; if (map.tennis) out.push({ name: map.tennis.name, x: 0, z: map.tennis.z }); if (map.ramps) out.push({ name: map.ramps.name, x: 0, z: map.ramps.z + 1 }); if (map.house) out.push({ name: map.house.name, x: -3, z: map.house.z }); for (const s of map.sites ?? []) out.push({ name: s.name, x: -3, z: s.z }); const h = W.homes[1] ?? W.homes[0];
  for (const t of W.towns ?? []) out.push({ name: t.name, x: t.x, z: t.z }); if (h) out.push({ name: 'Village', x: h.x, z: h.z }); if (W.deck) out.push({ name: 'Pier', x: W.deck.x1, z: (W.deck.z0 + W.deck.z1) / 2 }); if (W.light) out.push({ name: 'Lighthouse', x: W.light.x, z: W.light.z }); W.pads.forEach((p, i) => { if (LOOKS[i]) out.push({ name: LOOKS[i], x: p.x, z: p.z }); }); return out;
}
/** 95 -> '2 min', 3000 m -> '1.9 mi' */
export const minutes = (s) => (s < 50 ? `${Math.max(5, Math.round(s / 5) * 5)} s` : `${Math.max(1, Math.round(s / 60))} min`), miles = (m) => (m < 200 ? `${Math.round(m * 3.28084 / 20) * 20} ft` : `${(m / 1609.34).toFixed(1)} mi`);

export class Trip {
  constructor(drive) { this.d = drive; this.free = 0; this.due = 0; this.view = null; }
  /** The one who drives. One for each country. */
  get boss() { const { map } = this.d; if (this.of !== map) { this.of = map; this.boss_ = new Chauffeur(map); } return this.boss_; }
  /** You sit in a car that drives itself, on whichever seat. */
  get riding() { const d = this.d; return (d.state === 'drive' || d.state === 'ride') && !!d.spec?.auto; }
  /** It can take you somewhere from here. */
  get usable() { const d = this.d; return this.riding && !!d.map?.wide && !d.map.course && !d.play.mode && !d.garage.on && !d.hostCar.gone && (d.guest || d.state === 'drive'); }
  /** What everybody in the car knows about the trip: { name, line, left, time, halt }. Null without one. */
  get now() { return this.d.guest ? this.theirs ?? null : this.view; }
  /** Opens the map to pick a place. */
  ask() { const d = this.d; if (!this.usable) { if (this.riding) d.toast(d.map.course ? 'Not on the race track. W A S D steers it here.' : d.play.mode ? 'Not while a game is running.' : 'It only knows the roads of today. W A S D steers it here.', 'info', 3500); return; } if (!d.atlas.on) d.atlas.toggle(true); }
  /** Off to a place. */
  go(x, z, name = '') {
    const d = this.d; if (!this.usable || !Number.isFinite(x) || !Number.isFinite(z)) return false; if (d.guest) { d.net?.tellOther({ t: 'trip', a: 'go', x, z, n: name }); return true; }
    const b = this.boss, far = b.go(x, z, d.car, this.things(), name); if (far === null) { d.toast('There is no road to that place from here.', 'info', 3500); return false; } if (far < 9) { b.drop(); d.toast('You are already there.', 'info', 2600); return false; } if (!d.running && d.engineOff) d.ignite(); this.free = 0; this.show(true); d.sound.once('podgo', undefined, .8); const { off } = b.to; d.toast(`${name ? 'To: ' + name + '.' : 'On the way.'} ${minutes(b.time)}, ${miles(far)}.${off > 25 ? ` From the road it is ${miles(off)} on foot.` : ''}`, 'ok', 4500); return true;
  }
  /** Stops at once and goes on again. */
  toggle() { const d = this.d; if (d.guest) { d.net?.tellOther({ t: 'trip', a: 'halt' }); return; } const b = this.boss; if (!b.path) { this.ask(); return; } b.halt = !b.halt; d.sound.once('click'); d.toast(b.halt ? 'Stopping. Space goes on.' : 'Going on.', 'info', 2200); this.show(true); }
  end() { if (this.boss_?.path) this.boss_.drop(); this.show(true); }
  /** Everything that may stand or walk in the way. */
  things() {
    const d = this.d, list = [], add = (c, r) => { if (c.gone || (c.lift ?? 0) > 1.6) return; const L = c.spec.half[1] - .8; for (const a of [L, 0, -L]) { const [x, z] = c.at(0, a); list.push({ x, z, r, vx: c.vx, vz: c.vz }); } }, near = (x, z) => Math.abs(x - d.car.x) + Math.abs(z - d.car.z) < 160;
    if (d.remote && !d.apart) { if (near(d.remote.car.x, d.remote.car.z)) add(d.remote.car, .95); if (!d.remote.flags.riding) { const p = d.remote.root.position; if (near(p.x, p.z)) list.push({ x: p.x, z: p.z, r: .55, vx: 0, vz: 0 }); } } for (const c of d.car.parked) if (near(c.x, c.z)) add(c, .95); for (const e of d.spawner?.list ?? []) if (e.kind === 'prop' && e.on && near(e.x, e.z)) list.push({ x: e.x, z: e.z, r: e.r ?? .7, vx: 0, vz: 0 }); return list;
  }
  /** The orders for the car: yours while you press a key, its own otherwise. */
  input(dt, i) {
    const d = this.d; if (!d.own.spec.auto) return i; const b = this.boss, v = d.own; if (v.open > .03 || v.open2 > .03 || v.goal.some((g) => g > 0)) return { drive: d.car.speed > .1 ? -.5 : 0, steer: 0, hand: 1 };
    const tap = i.hand && !this.held; this.held = !!i.hand; if (b.path && tap) this.toggle(); if (b.path) i.hand = 0; if (i.drive || i.steer) { this.free = 1.2; return i; } if (!b.path || !this.usable) return i; if ((this.free -= dt) > 0) return { ...i, drive: 0 }; if (!d.running) { if (d.engineOff) d.ignite(); return { drive: 0, steer: 0, hand: 1 }; }
    const o = b.think(dt, d.car, (this.seen = (this.seen ?? 0) - dt) > 0 ? this.list : (this.seen = .1, this.list = this.things())); this.signal(b);
    if (b.word === 'there') { const { name, off } = this.last ?? {}; d.sw.left = d.sw.right = false; d.sound.once('podon', undefined, .9); d.toast(`You are there${name ? ': ' + name : ''}. ${off > 25 ? `The rest, ${miles(off)}, is on foot. ` : ''}F gets out.`, 'ok', 5000); this.show(true); } else if (b.word === 'wait') d.cabin.horn = .16; else if (b.word === 'lost') { d.toast('It cannot find a way from here. Steer it a little with W A S D, then pick the place again.', 'info', 5000); this.show(true); } if (b.to) this.last = b.to;
    return o;
  }
  /** Signals before it turns off. */
  signal(b) { const P = b.path; if (!P) return; const { sw } = this.d, i = b.i, a = P[Math.min(P.length - 1, i + 12)].yaw - P[i].yaw, t = Math.atan2(Math.sin(a), Math.cos(a)), end = b.left < 32 && !b.to.ground; const want = end ? -1 : Math.abs(t) > .95 ? Math.sign(t) : 0; if (want === (this.blinks ?? 0)) return; this.blinks = want; sw.left = want > 0; sw.right = want < 0; }
  /** Keeps what the screen in the car shows up to date, and tells the one beside you. line: also the way itself. */
  show(line = false) {
    const d = this.d, b = this.boss_, P = b?.path; if (!P) { if (this.view || line) { this.view = null; this.blinks = 0; if (d.remote?.flags.aboard) d.net?.tellOther({ t: 'trip', a: 'none' }); } return; }
    if (line || !this.view || this.of_ !== P) { this.of_ = P; const l = []; for (let i = 0; i < P.length; i += 6) l.push([Math.round(P[i].x), Math.round(P[i].z)]); const e = P.at(-1); l.push([Math.round(e.x), Math.round(e.z)]); this.view = { name: b.to.name, line: l }; line = true; } Object.assign(this.view, { left: b.left, time: b.time, halt: b.halt }); if (d.remote?.flags.aboard) d.net?.tellOther({ t: 'trip', a: 'at', l: Math.round(b.left), s: Math.round(b.time), h: b.halt ? 1 : 0, ...(line && { n: b.to.name, p: this.view.line.flat() }) });
  }
  heard(m) {
    const d = this.d; if (m.a === 'go' || m.a === 'halt') { if (d.guest || !d.remote?.flags.aboard || !this.usable) return; if (m.a === 'halt') { if (this.boss.path) this.toggle(); } else this.go(num(m.x, 3000), num(m.z, 3000), typeof m.n === 'string' ? m.n.slice(0, 30) : ''); return; }
    if (m.a === 'none') { this.theirs = null; return; } if (m.a !== 'at') return; const t = this.theirs ??= { name: '', line: [] }; Object.assign(t, { left: num(m.l, 3e4), time: num(m.s, 9e3), halt: !!m.h }); if (Array.isArray(m.p) && m.p.length < 6000) { t.name = typeof m.n === 'string' ? m.n.slice(0, 30) : ''; t.line = []; for (let i = 0; i + 1 < m.p.length; i += 2) t.line.push([num(m.p[i], 3000), num(m.p[i + 1], 3000)]); }
  }
  // ---------------------------------------------------------------- the doors
  /** Opens the door on your side. True once there is room to get through. */
  door() { const d = this.d, { spec } = d; if (!spec.auto) return true; d.door(spec.open); this.asked = d.time; const v = d.hostView; return v[d.side < 0 ? 'open2' : 'open'] > spec.open * .72; }
  /** Somebody got out: the door stays open until they are out of its way. */
  after() { const d = this.d; this.behind = { view: d.hostView, side: d.side, guest: d.guest, t: 0 }; }
  /** The one who rides with the other player is at the door: that car must not move, and shows its door open. */
  get busy() { const d = this.d; return !!this.behind?.guest || (d.guest && !!d.spec?.auto && d.time - (this.asked ?? -9) < .25); }
  get out() { return this.behind?.guest ? this.behind.view.spec.open : null; }
  tick(dt) {
    const d = this.d, own = d.own, b = this.behind; if (b) { b.t += dt; const [x, z] = (b.guest && d.remote ? d.remote.car : d.car).at(b.side * 1.25, .1), p = d.walk.root.position, clear = Math.hypot(p.x - x, p.z - z) > 1.75; if ((clear && b.t > .5) || b.t > 7 || d.state !== 'foot' || (b.guest && !d.remote)) { this.behind = null; if (d.state === 'foot' || !d.inCar) b.side < 0 ? b.view.door2(0) : b.view.door(0); } }
    for (const [k, v] of [['own', own], ['other', d.remote?.view]]) { const on = !!v?.spec.auto && v.swinging, key = 'swing_' + k; if (on !== !!this[key]) { this[key] = on; const c = k === 'own' ? d.car : d.remote?.car, cam = d.stage.camera.position, far = c ? Math.hypot(c.x - cam.x, c.z - cam.z) : 99, much = 1 / (1 + (far / 9) ** 1.35); if (v?.spec.auto && far < 60) d.sound.once(on ? 'whirr' : v.open < .02 && v.open2 < .02 ? 'door' : 'tick', undefined, much * (on ? .8 : .6)); } }
    if (!d.guest) this.theirs = null; if ((this.due -= dt) <= 0) { this.due = .5; this.show(); const v = d.hostView; if (v?.dash) v.dash.way = this.riding ? this.now : null; }
    // seated and the door shut: where to?
    if (this.riding !== !!this.sat) { this.sat = this.riding; this.wait = this.riding && !this.now ? 1.5 : 0; if (!this.riding && !d.guest) this.end(); } if (this.wait > 0 && (this.wait -= dt) <= 0) { if (this.usable && !d.leaving && d.hands && !d.car.gone) this.ask(); }
  }
}
