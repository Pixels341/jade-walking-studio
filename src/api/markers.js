// Markers: see-through shapes in the world that notice when you walk or drive into them. They can be given another color at any time.
import * as THREE from 'three';

let fade; const TAU = Math.PI * 2;
const wall = () => (fade ??= (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(.55, 'rgba(255,255,255,.35)'); l.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = l; g.fillRect(0, 0, 4, 128); return new THREE.CanvasTexture(c); })());
let halo; const soft = () => (halo ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), l = g.createRadialGradient(64, 64, 0, 64, 64, 64); l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(.25, 'rgba(255,255,255,.55)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })());
const flat = (points) => { const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))); return s; };
/** The shapes by name; every one of them is one metre in radius, or as high as it says. */
export const SHAPES = {
  cylinder: () => [[new THREE.CylinderGeometry(1, 1, 1, 48, 1, true).translate(0, .5, 0), 'wall'], [new THREE.RingGeometry(.93, 1, 64).rotateX(-Math.PI / 2).translate(0, .03, 0), 'plain']],
  circle: () => [[new THREE.RingGeometry(.86, 1, 64).rotateX(-Math.PI / 2).translate(0, .03, 0), 'plain'], [new THREE.CircleGeometry(.86, 64).rotateX(-Math.PI / 2).translate(0, .025, 0), 'faint']],
  triangle: () => { const p = [0, 1, 2].map((i) => [Math.sin(i * TAU / 3), Math.cos(i * TAU / 3)]), s = flat(p); s.holes.push(new THREE.Path(p.map(([x, y]) => new THREE.Vector2(x * .78, y * .78)).reverse())); return [[new THREE.ExtrudeGeometry(s, { depth: .10, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, .02, 0), 'plain']]; },
  arrow: () => [[new THREE.ConeGeometry(.42, .62, 4).rotateX(Math.PI).translate(0, .31, 0), 'plain'], [new THREE.BoxGeometry(.24, .42, .24).rotateY(Math.PI / 4).translate(0, .82, 0), 'plain']],
  checkpoint: () => [[new THREE.TorusGeometry(1, .045, 14, 64).translate(0, 1, 0), 'plain'], [new THREE.CircleGeometry(.96, 48).translate(0, 1, 0), 'faint']],
  corona: () => [[null, 'sprite']],
  box: () => [[new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), 'plain']],
};
export class Marker {
  /** o: see GAME_API.md. ready(object): resolves when it can be drawn. */
  constructor(o, { height, ready }) {
    this.o = { type: 'cylinder', scale: 1, color: '#ffd21e', opacity: .55, ...o }; this.root = new THREE.Group(); this.root.name = 'Marker'; this.height = height; this.mats = []; this.inside = false; const shape = this.o.shapeOrModel ?? this.o.type, s = this.o.scale;
    if (shape?.isObject3D) this.root.add(shape); else { const make = SHAPES[shape]; if (!make) throw new Error(`There is no marker called "${shape}". Use ${Object.keys(SHAPES).join(', ')} or a model.`); for (const [g, kind] of make()) { const M = { transparent: true, depthWrite: false, toneMapped: false, fog: true }; if (kind === 'sprite') { const m = new THREE.SpriteMaterial({ ...M, map: soft(), blending: THREE.AdditiveBlending }); this.mats.push([m, 1]); const p = new THREE.Sprite(m); p.position.y = 1; this.root.add(p); continue; } const m = new THREE.MeshBasicMaterial({ ...M, side: THREE.DoubleSide, ...(kind === 'wall' ? { map: wall() } : {}) }); this.mats.push([m, kind === 'faint' ? .22 : 1]); const q = new THREE.Mesh(g, m); q.renderOrder = 12; this.root.add(q); } }
    this.root.scale.set(...(Array.isArray(s) ? s : [s, s, s])); this.set({}); this.root.visible = false; ready(this.root).then(() => { this.ready = true; });
  }
  /** Another color, place, opacity or size. */
  set(p) { Object.assign(this.o, p); for (const [m, k] of this.mats) { m.color.set(this.o.color); m.opacity = this.o.opacity * k; } if (p.scale) this.root.scale.set(...(Array.isArray(p.scale) ? p.scale : [p.scale, p.scale, p.scale])); this.at = null; }
  get radius() { return Number(this.o.radius) || (Array.isArray(this.o.scale) ? this.o.scale[0] : this.o.scale); }
  /** you: where you are; shown: false where markers do not belong. */
  update(dt, time, you, shown) {
    const { o, root } = this, p = typeof o.pos === 'function' ? o.pos() : this.at ??= this.height(o.pos); if (!p || !shown || !this.ready) { root.visible = false; if (this.inside && !shown) { this.inside = false; o.exit?.(); } return; }
    root.visible = true; const q = typeof o.pos === 'function' ? this.height(p) : p; root.position.set(q.x, q.y + (o.bob ? .12 * Math.sin(time * 2.4) + .12 : 0), q.z); if (o.spin) root.rotation.y = time * (o.spin === true ? 1.2 : o.spin); if (o.pulse) { const k = .72 + .28 * Math.sin(time * 4); for (const [m, w] of this.mats) m.opacity = o.opacity * w * k; }
    const near = !!you && Math.hypot(you.x - q.x, you.z - q.z) < this.radius && Math.abs(you.y - q.y) < 4; if (near !== this.inside) { this.inside = near; (near ? o.enter : o.exit)?.(); }
  }
  remove() { if (this.inside) { this.inside = false; this.o.exit?.(); } this.gone = true; this.root.removeFromParent(); for (const [m] of this.mats) m.dispose(); }
}
