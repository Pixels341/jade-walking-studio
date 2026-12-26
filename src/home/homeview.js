// What you see of the brick house: the models of land/home.py and land/homein.py, its turning fans, its front door and its string lights. plot.js says where it stands.
import * as THREE from 'three';
import { heads } from '../drive/land.js';
import { lampions } from '../drive/lampions.js';
import { sortOut } from '../drive/cells.js';
import { TREES, DOOR, BODY } from './plot.js';

const TURN = Math.PI / 2;
export class HomeView {
  constructor(country) { this.country = country; this.plot = country.map.house; }
  *steps() {
    const { country: C, plot: P } = this, head = heads.landhome; if (!head) return; const at = (a = 0, b = 0, h = 0, turn = 0) => ({ ...P.spot(a, b, h), a: TURN + turn, s: 1 }), o = { reach: 'house', name: 'Brick house' };
    C.put('home', [at()], { ...o, reach: [50, 78, 1e9], afar: true }); yield; C.put('homegreen', [at()], o); C.put('homewalk', [at()], o); C.put('homelawn', [at()], { ...o, shadow: false, solid: false }); yield;
    this.fans = C.put('homefan', head.fans.map(([x, y, z], i) => at(x, z, y, i * .7)), { ...o, reach: [30, 60, 90] }); this.blades = C.sets.at(-1);
    C.put('homemaple', [at(-9.4, 7.2, -.05, .4)], { reach: 'tree', sway: .0004, name: 'Trees' }); for (const id of ['spruce', 'pine']) C.put(id, TREES.filter((t) => t[0] === id).map(([, a, b, s], i) => { const q = P.spot(a, b); return { x: q.x, z: q.z, y: C.map.terrain(q.x, q.z) - .05, a: i * 2.1 + a, s, tint: new THREE.Color(.86, .95, .84) }; }), { reach: 'tree', sway: .0004, name: 'Trees' }); yield;
    this.lights = lampions(head.bulbs, 'Brick house'); this.lights.position.set(P.x, P.y, P.z); this.lights.rotation.y = TURN; C.root.add(this.lights);
    const rooms = heads.landhomein; if (rooms) { yield; C.put('homein', [at()], { ...o, reach: [21, 45, 170], afar: true, shadow: false, solid: false }); this.glow = lampions(rooms.bulbs, 'Brick house'); this.glow.position.copy(this.lights.position); this.glow.rotation.y = TURN; C.root.add(this.glow); P.furnish(rooms.inside); }
    const [hx, hy, hz] = head.hinge; this.door = C.put('homedoor', [at(hx, hz, hy)], { ...o, reach: [30, 1e9, 1e9] }); this.leaf = C.sets.at(-1); this.sparks = lampions(head.doorlights, 'Brick house'); this.sparks.position.copy(P.spot(hx, hz, hy)); this.sparks.rotation.y = TURN; C.root.add(this.sparks);
    for (const [a, b, r, h, crown] of P.solids()) { const q = P.spot(a, b); C.solid(q.x, q.z, r, P.y + h, crown).house = h === BODY.high ? P : null; }
    // so that looking along a gun near the house takes no time
    C.root.traverse((o) => { if (o.name.startsWith('Brick house')) sortOut(o); });
  }
  /** The front door stands open this far, 0 to 1. */
  swing(k) { if (!this.door || this.at === k) return; this.at = k; const a = TURN + k * DOOR.turn; this.door[0].a = a; this.sparks.rotation.y = a; this.country.world.nature.land.redo(this.leaf); }
  /** The fans under the ceiling of the porch turn while somebody is near enough to see it. */
  update(dt, eye) { if (!this.lights) return; const d = Math.hypot(eye.x - this.plot.x, eye.z - this.plot.z); this.lights.visible = this.sparks.visible = d < 700; if (this.glow) this.glow.visible = d < 60; if (d > 80 || !this.blades) return; for (const f of this.fans) f.a = (f.a - dt * 2.1) % 6.2832; this.country.world.nature.land.redo(this.blades); }
}
