// Being in the brick house: the front door that E opens and closes, the light on you indoors, the crackling fire. The walls, floors and stairs are in plot.js.
import { Color, Vector3 as V } from 'three';
import { DOOR } from './plot.js';

const WARM = new Color(1, .84, .62), LOW = new Color(.46, .34, .22), mix = (a, b, k) => a + (b - a) * k, HOUSE = { up: WARM, low: LOW, power: [.72, .80], bright: [1.12, .86], shine: [.55, .16] };
export class Stay {
  constructor(drive) {
    this.drive = drive; drive.visit.stay = this; this.want = 0; this.k = 0; this.blend = 0; this.at = new V();
    drive.use.add({ at: () => { const h = this.house; return h ? this.at.copy(h.spot((DOOR.frame[0] + DOOR.frame[1]) / 2, -.1, 1)) : null; }, r: 1.9, words: () => (drive.play.mode ? null : this.want ? 'Close the door' : 'Open the door'), go: () => this.swing(!this.want) });
  }
  /** The house, while there is one: only today. */
  get house() { const h = this.drive.map.home; return h?.rooms ? h : null; }
  get inside() { return !!this.house?.within(this.drive.walk.root.position); }
  /** E: the hand goes to the knob, the door swings; the other player sees it too. */
  swing(on, tell = true) {
    const h = this.house; if (!h || on === !!this.want) return; this.want = on ? 1 : 0; const d = this.drive; if (on) this.sound('latch', .8); if (!tell) return; d.net?.tellOther({ t: 'home', on });
    const p = d.walk.root.position, knob = on ? h.spot(DOOR.hinge + DOOR.wide - .06, DOOR.b, 2.0) : h.spot(DOOR.hinge - .2, DOOR.b - .8, 2.0); if (Math.hypot(knob.x - p.x, knob.z - p.z) < 1.3) d.visit.hand = { p: new V(knob.x, knob.y, knob.z), t: 0 };
  }
  sound(name, power) { const s = this.drive.sound, h = this.house; if (!s.ctx || !h) return; const q = h.spot(.2, 0, 2), c = this.drive.stage.camera.position, far = Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z); if (far < 60) s.once(name, undefined, power / (1 + far * far / 40)); }
  get people() { const d = this.drive; return [d.walk.root.position, ...(d.remote && !d.apart ? [d.remote.root.position] : [])]; }
  update(dt) {
    const h = this.house, d = this.drive; if (!h) { if (this.blend) this.light(0); this.blend = 0; return; }
    // it never closes onto somebody
    const to = this.want || (this.k > .05 && this.people.some((p) => h.doorway(p))) ? 1 : 0, was = this.k; if (this.k !== to) { const s = dt * (to ? 2.1 : 1.8); this.k = to > this.k ? Math.min(to, this.k + s) : Math.max(to, this.k - s); if (!this.k && was) { this.sound('latch', .9); this.sound('land', .35); } }
    h.open = this.k; const e = this.k * this.k * (3 - 2 * this.k); d.world.country?.home?.swing(e);
    const tone = d.venues?.tone; if (tone) this.tone = tone; else if (this.inside) this.tone = null; const on = (this.inside || !!tone) && !d.inCar, b = this.blend + ((on ? 1 : 0) - this.blend) * (1 - Math.exp(-dt * 3.4)); this.blend = b < .002 && !on ? 0 : b; if (this.blend || this.lit) this.light(this.blend); this.lit = this.blend > 0; if (on !== this.was) { this.was = on; if (!d.visit.dining) d.walk.indoors = on; }
  }
  /** Lamplight on people while they are inside: the light from the sky turns warm, by night also stronger. No lamp comes or goes. */
  light(b) {
    const { stage: s, night: n } = this.drive, f = s.fillLight, a = [mix(.86, .55, n), mix(.92, .68, n), 1], g = [mix(.40, .10, n), mix(.39, .11, n), mix(.34, .13, n)], T = this.tone ?? HOUSE;
    f.color.setRGB(mix(a[0], T.up.r, b), mix(a[1], T.up.g, b), mix(a[2], T.up.b, b)); f.groundColor.setRGB(mix(g[0], T.low.r, b), mix(g[1], T.low.g, b), mix(g[2], T.low.b, b)); f.intensity = mix(mix(.62, .26, n), mix(...T.power, n), b); s.renderer.toneMappingExposure = mix(mix(1, 1.2, n), mix(...T.bright, n), b); s.scene.environmentIntensity = mix(mix(.86, .08, n), mix(...T.shine, n), b);
  }
  /** For somebody who joins: an open door is open. */
  greet() { if (this.house && this.want) this.drive.net?.tellOther({ t: 'home', on: true }); }
  heard(m) { if (typeof m.on === 'boolean' && !this.drive.apart) this.swing(m.on, false); }
}
