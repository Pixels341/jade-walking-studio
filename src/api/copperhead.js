// The Copperhead: what the cheat /howdoiturnthison puts on the road. A blue open two-seater of our own with white stripes and side pipes, and two guns on its hood.
import * as THREE from 'three';
import { GUNS } from '../guns/hold.js';
import { gunSpots } from '../drive/parts.js';
import { plain } from '../drive/look.js';

const RATE = .095, FAR = 320, SPREAD = .006, KEY = 'KeyC', KINDS = ['none', 'metal', 'stone', 'soil', 'wood', 'glass', 'leaf', 'water', 'cloth', 'straw'], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const LOOK = { ...plain(), finish: 'metal', design: 'twin', ink: '#f2f2ee', wheel: 'star', rim: 'chrome', trim: 'chrome', horn: 'truck', parts: { hood: 'scoop', hood_clips: 'front', side_skirts: 'pipes', rollbars: 'hoops', front_guns: 'twin', spoiler: 'lip' } };
export class Copperhead {
  constructor(drive) { this.drive = drive; this.cool = 0; this.side = 1; this.held = false; addEventListener('keydown', (e) => { if (e.code === KEY && this.on && !e.altKey && !e.ctrlKey && !e.metaKey && !e.target?.matches?.('input:not([type=range]):not([type=checkbox]),textarea,select')) { this.held = true; } }); addEventListener('keyup', (e) => { if (e.code === KEY) this.held = false; }); addEventListener('blur', () => { this.held = false; }); }
  /** At its wheel. */
  get on() { const d = this.drive; return d.special?.name === 'Copperhead' && d.state === 'drive' && !d.guest && !d.garage.on && !d.loading && !d.car.gone; }
  async call() { const d = this.drive; await d.armed.prepare(); return d.showSpecial({ name: 'Copperhead', car: 'roadster', colour: '#123a9c', look: structuredClone(LOOK) }); }
  update(dt) {
    this.cool = Math.max(-.05, this.cool - dt); if (!this.held || !this.on) return; const { armed, own } = this.drive, skin = own.parts.skin; if (!armed.fx || !skin || !own.parts.on.has('front_guns')) return; for (let n = 0; n < 2 && this.cool <= 0; n++) { this.cool += RATE; this.fire(armed, own, gunSpots(skin)); }
  }
  fire(armed, own, spots) {
    const s = spots[this.side > 0 ? 0 : 1], M = own.body.matrixWorld, from = V(s.x, s.y, s.z).applyMatrix4(M), way = V(-s.x / 24 + (Math.random() - .5) * SPREAD * 2, .004 + (Math.random() - .5) * SPREAD * 2, 1).transformDirection(M); this.side = -this.side;
    const h = armed.hits.cast(from.clone().addScaledVector(way, .35), way, FAR, { bodies: armed.bodies() }), to = h?.point ?? from.clone().addScaledVector(way, FAR), kind = h?.kind ?? 'none'; armed.show('goshawk', from, to, way, kind, { own: true, normal: h?.normal, object: h?.object, instance: h?.instance, target: h?.target });
    if (h?.mine) armed.mines.struck(h.mine); else if (h?.who) { h.who.hit(GUNS.goshawk.harm[h.part === 'head' ? 1 : h.part === 'body' ? 0 : 2] * .8, h.part, way); armed.marked(h.part === 'head'); } else if (h?.target) armed.range?.hit(h.target, h, way);
    this.drive.net?.tellOther({ t: 'shot', g: 0, m: from.toArray().map((x) => +x.toFixed(2)), e: to.toArray().map((x) => +x.toFixed(2)), k: KINDS.indexOf(kind) });
  }
}
