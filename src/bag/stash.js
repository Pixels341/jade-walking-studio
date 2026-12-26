// Metal chests in the country that keep things for you. The lid opens while you look inside.
import * as THREE from 'three';
import { asOne } from '../drive/land.js';
import { overlays } from '../api/overlay.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** One chest: 1.1 m wide, its front toward +Z. */
function chest() {
  const g = new THREE.Group(), paint = new THREE.MeshStandardMaterial({ color: '#3f5a46', roughness: .55, metalness: .35 }), dark = new THREE.MeshStandardMaterial({ color: '#22282c', roughness: .6, metalness: .5 }), steel = new THREE.MeshStandardMaterial({ color: '#a9b0b8', roughness: .34, metalness: .9 }), inside = new THREE.MeshStandardMaterial({ color: '#1a1f1c', roughness: .9 }), pink = new THREE.MeshStandardMaterial({ color: '#ff9ccb', roughness: .5 }); g.name = 'Stash';
  const box = (to, m, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; to.add(b); return b; }, W = 1.1, H = .42, D = .56, t = .025;
  box(g, paint, W, H, t, 0, H / 2 + .05, D / 2 - t / 2); box(g, paint, W, H, t, 0, H / 2 + .05, -D / 2 + t / 2); for (const s of [1, -1]) { box(g, paint, t, H, D, s * (W / 2 - t / 2), H / 2 + .05, 0); box(g, dark, .10, .05, D, s * (W / 2 - .12), .025, 0); box(g, steel, .012, .04, .20, s * (W / 2 + .035), H * .66, 0); for (const z of [.09, -.09]) box(g, steel, .035, .04, .022, s * (W / 2 + .017), H * .66, z); } box(g, inside, W - .04, .02, D - .04, 0, .07, 0);
  for (const x of [-.36, 0, .36]) { box(g, dark, .045, H, .014, x, H / 2 + .05, D / 2 + .006); box(g, dark, .045, H, .014, x, H / 2 + .05, -D / 2 - .006); } for (const s of [1, -1]) for (const z of [1, -1]) box(g, steel, .055, H + .012, .055, s * (W / 2 - .022), H / 2 + .05, z * (D / 2 - .022));
  const lid = new THREE.Group(); lid.position.set(0, H + .05, -D / 2); lid.userData.moves = true; box(lid, paint, W + .02, .075, D + .02, 0, .0375, D / 2); box(lid, inside, W - .05, .006, D - .05, 0, -.002, D / 2); for (const x of [-.36, 0, .36]) box(lid, dark, .045, .016, D + .024, x, .081, D / 2); for (const x of [-.24, .24]) { box(lid, steel, .07, .11, .018, x, .015, D + .022); box(g, steel, .055, .05, .016, x, H - .05, D / 2 + .012); } box(lid, pink, .30, .006, .12, 0, .078, D * .56); asOne(g); asOne(lid); g.add(lid); g.userData.lid = lid; return g;
}
export class Stashes {
  constructor(glue) { this.glue = glue; this.list = []; this.names = { 'stash-park': 'the car park stash', 'stash-village': 'the village stash', 'stash-light': 'the lighthouse stash', 'stash-pier': 'the pier stash', 'stash-east': 'the east viewpoint stash', 'stash-farm': 'the farm road stash' }; }
  /** Once the country is there. */
  build() {
    const { glue } = this, d = glue.drive, map = d.map, W = map?.land; if (!W || !d.world?.root || this.built) return; this.built = true; const side = (x, z, off) => { const n = map.onRoad(x, z), s = Math.sign((x - n.x) * n.dz - (z - n.z) * n.dx) || 1; return [n.x + n.dz * off * s, n.z - n.dx * off * s, Math.atan2(-n.dz * s, n.dx * s)]; }, spots = [['stash-park', -23.4, -23.2, 0]], home = W.homes[0], pads = W.pads;
    if (home) spots.push(['stash-village', ...side(home.x, home.z, 8.6)]); if (W.light) spots.push(['stash-light', W.light.x + 9, W.light.z + 6, -2.2]); if (W.deck) spots.push(['stash-pier', W.deck.x0 - 5, W.deck.z0 - 2.4, .3]); for (const [id, p] of [['stash-east', pads[3]], ['stash-farm', pads[4]]]) if (p) spots.push([id, p.x + p.fx * (p.r - 2.2), p.z + p.fz * (p.r - 2.2), Math.atan2(-p.fx, -p.fz)]);
    for (const [id, x0, z0, a] of spots) { const p = map.standing(V(x0, 0, z0), .7), x = p.x, z = p.z, y = map.height(x, z), o = chest(); o.position.set(x, y, z); o.rotation.y = a; o.visible = false; d.world.root.add(o); const s = { id, x, z, y, o, open: 0, solid: map.addSolid(x, z, .55, y + .55) }; this.list.push(s); glue.api.registerBlip({ id, pos: [x, z], color: '#5fae7a', label: 'Stash', visibility: 'MAP_ONLY' }); d.use.add({ at: () => (glue.here && !d.play.mode ? V(x, y, z) : null), r: 2, words: () => 'Open the stash', go: () => glue.bag.open(id) }); }
    // all of them are the same, so getting one ready is enough
    d.stage.compiled({ traverse: (f) => this.list[0].o.traverse(f) }).catch(() => {}).then(() => { this.ready = true; });
  }
  update(dt) { if (!this.built) { if (this.glue.here) this.build(); return; } const { glue } = this, show = this.ready && glue.here && !glue.drive.play.mode, eye = glue.drive.stage.camera.position, at = overlays.open.includes(glue.bag) ? glue.bag.beside : null; for (const s of this.list) { s.o.visible = show && Math.hypot(s.x - eye.x, s.z - eye.z) < 130; s.solid.off = !show; const to = at === s.id ? 1 : 0; if (s.open !== to) { s.open += Math.sign(to - s.open) * Math.min(Math.abs(to - s.open), dt / .32); const k = s.open * s.open * (3 - 2 * s.open); s.o.userData.lid.rotation.x = -1.75 * k; if (to && !s.said) { s.said = true; glue.drive.sound.once?.('latch', undefined, .6); } if (s.open === 0) s.said = false; } } }
}
