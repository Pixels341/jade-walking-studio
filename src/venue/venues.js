// The barber shop and the arcade while you are out and about: doors that open by themselves for either player, their sounds, the light indoors, the mirrors.
import { Color, Vector3 as V } from 'three';
import { Arcade } from './arcade/arcade.js';
import { Barber } from './barber.js';
import { Peep } from './peep.js';

/** Light on people in there: from above, from below, how strong by day and by night, brightness of the picture, shine. */
const TONES = { salon: { up: new Color(1, .90, .76), low: new Color(.50, .42, .34), power: [.80, .86], bright: [1.08, .92], shine: [.60, .20] }, arcade: { up: new Color(.72, .66, 1), low: new Color(.42, .24, .46), power: [.70, .74], bright: [1.02, .92], shine: [.42, .20] } };
const KEEP = /^(Country|Hills|Sky|Clouds|Person |Fresh Cuts|Neon Alley|Ground)/;

export class Venues {
  constructor(drive) { this.drive = drive; this.doors = {}; this.barber = new Barber(this); this.arcade = new Arcade(this); this.peep = new Peep(); this.n = 0; }
  get view() { return this.drive.world?.country?.venues ?? null; }
  /** The building you are in, or null. */
  get here() { const d = this.drive, p = d.walk.root.position; return d.map?.homes?.find((h) => h !== d.map.house && h.within(p)) ?? null; }
  get tone() { const h = this.here; return h ? TONES[h.id] : null; }
  lot(id) { const m = this.drive.map; return m?.sites?.find((s) => s.id === id && m.homes.includes(s) && s.rooms) ?? null; }
  get people() { const d = this.drive, l = []; if (!d.inCar) l.push(d.walk.root.position); if (d.remote && !d.apart && !d.remote.flags.aboard) l.push(d.remote.root.position); for (const f of d.play?.folk?.list ?? []) l.push(f.body.position); return l; }
  sound(name, lot, power = 1, a = lot.door.a, b = 0) { const s = this.drive.sound; if (!s.ctx) return; const q = lot.spot(a, b, 1.6), c = this.drive.stage.camera.position, far = Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z); if (far < 45) s.once(name, undefined, power / (1 + far * far / 50)); }
  update(dt) {
    const d = this.drive, v = this.view; if (!v || !d.map.homes.length) return;
    for (const s of v.list) { const L = s.lot, q = this.doors[L.id] ??= { k: 0 }, to = s.far < 80 && this.people.some((p) => L.doorway(p)) ? 1 : 0; if (q.k !== to) { if (to && !q.to) this.sound(L.bell, L, .8); q.to = to; const was = q.k; q.k = to > was ? Math.min(1, was + dt * 2.6) : Math.max(0, was - dt * 1.5); if (!q.k && was) this.sound(L.shut, L, .6); } L.open = q.k; s.swing(q.k * q.k * (3 - 2 * q.k)); }
    this.barber.update(dt); this.arcade.update(dt);
  }
  /** Just before the picture: which way the mirrors look, so that what they show is chosen too. */
  aim() { this.arcade.late(); return this.mirrors(); }
  /** In the arcade the world outside is only drawn where the glass front shows it. The last step before the picture. */
  veil() {
    this.peep.show(); const L = this.lot('arcade'), d = this.drive, c = d.stage.camera; if (!L || !L.within(c.position) || L.b(c.position.x) > -.4) return; c.updateMatrixWorld(); const w = d.world, own = (o) => o === w.country.root || /^(Neon Alley|Looking glass|Name)/.test(o.name) || o.name.startsWith('Person') && L.within(o.position, .6);
    this.peep.hide(c, L, [w.root.children, w.country.root.children, d.stage.scene.children.filter((o) => o.name === 'Car' || o.name === 'Plane')], lamps, own);
  }
  mirrors() {
    const d = this.drive; this.sight = this.pane = null; const own = this.washroom(); if (own) return own; const s = this.view?.of('salon'), g = s?.glass; if (!g) return null; const c = d.stage.camera, L = s.lot, near = L.within(c.position), close = near || (s.far < 17 && c.position.x > L.x); if (!close || !d.world.country.root.visible || !(c.updateMatrixWorld(), g.seen(c))) { if (s.far > 25) g.uniforms.on.value = 0; return null; }
    this.every = near ? 2 : 8; g.aim(c); this.pane = g; this.home = 'salon'; return this.sight = g.sight;
  }
  /** The mirrors over the sinks of the arcade: one for each room. */
  washroom() {
    const s = this.view?.of('arcade'); if (!s?.glasses || s.far > 40) return null; const c = this.drive.stage.camera, L = s.lot, b = L.b(c.position.x); if (!L.within(c.position, .3) || b > -26) return null; c.updateMatrixWorld(); const P = s.show.props;
    for (const [i, g] of s.glasses.entries()) { if ((b > -29.7 && P.doors[i].k < .05) || !g.seen(c)) continue; this.every = 2; g.aim(c); this.pane = g; this.home = 'arcade'; return this.sight = g.sight; } return null;
  }
  /** Right after the picture: what the mirrors show, at half the pace. */
  reflect() { this.mirrored(); this.peep.show(); }
  mirrored() {
    this.arcade.mine?.drawn?.(this.drive.stage.renderer.domElement); if (!this.sight || this.n++ % this.every) return; const d = this.drive, { stage: s, world: w } = d, g = this.pane, a = s.avatar; g.aim(s.camera); const hide = [...w.root.children, ...w.country.root.children].filter((o) => (!KEEP.test(o.name) || o.name === 'Country signs' || o.name.startsWith('Person') && !this.lot(this.home)?.within(o.position, 2)) && !o.isLight && !lamps(o));
    // whoever looks through their own eyes still has a head in the mirror
    const eyes = a?.near?.value ?? 0, bare = (a?.hairs ?? []).filter((o) => !o.visible && !o.userData.off); if (a?.near) a.near.value = 0; for (const o of bare) o.visible = true; g.draw(s.renderer, s.scene, hide); if (a?.near) a.near.value = eyes; for (const o of bare) o.visible = false;
  }
  /** For somebody who joins: who sits where. */
  greet() { this.barber.greet(); this.arcade.greet(); }
  heard(m) { if (this.drive.apart) return; if (m.at === 'salon') this.barber.heard(m); else if (m.at === 'arcade') this.arcade.heard(m); }
}
/** Whether a lamp hangs somewhere in it: those must stay, or every picture would have to be made anew. */
function lamps(o) { if (o.userData.hasLamp === undefined) { let any = false; o.traverse((c) => { if (c.isLight) any = true; }); o.userData.hasLamp = any; } return o.userData.hasLamp; }
