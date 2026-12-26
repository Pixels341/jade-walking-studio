// The paint shop at the car park: a building modelled and lit in Blender (see the folder shop), with a door that rolls up,
// a turntable and a polished floor that mirrors the car.
import * as THREE from 'three';
import { glows } from './glow.js';
import { Baked } from './diner.js';
import { SHOP, mix, smooth } from './map.js';

/** The room in its own frame: half width, height, half depth. The door is in front, towards the car park (-z in the world). */
export const ROOM = { x: 5.6, y: 4.3, z: 6.2 }, DOOR = { half: 2.55, high: 3.2, panels: 5, bend: .42 }, BAYS = { x: SHOP.x, z: SHOP.z };
export const insideShop = (p, pad = 0) => Math.abs(p.x - SHOP.x) < ROOM.x + pad && Math.abs(p.z - SHOP.z) < ROOM.z + pad && p.y < ROOM.y;
const STEP = (DOOR.high + .02) / DOOR.panels, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** A point of the door's track: s metres along it from the floor. Returns [inwards, height]. */
function track(s) { const r = DOOR.bend, a = r * Math.PI / 2; if (s <= DOOR.high) return [0, s]; s -= DOOR.high; if (s < a) return [r - r * Math.cos(s / r), DOOR.high + r * Math.sin(s / r)]; return [r + s - a, DOOR.high + r]; }

let blur; const soft = () => blur ??= (() => { const n = 64, d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = Math.abs(i / (n - 1) * 2 - 1), y = Math.abs(j / (n - 1) * 2 - 1), e = Math.hypot(Math.max(0, x - .52) / .48, Math.max(0, y - .74) / .26), k = 1 - smooth(0, 1, e); d[(j * n + i) * 4 + 3] = 255 * k; } const t = new THREE.DataTexture(d, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();

export class Shop extends Baked {
  constructor(renderer) {
    super(renderer, { asset: 'shop', name: 'Paint shop', at: [SHOP.x, 0, SHOP.z], turn: Math.PI, box: [[-ROOM.x, 0, -ROOM.z], [ROOM.x, ROOM.y, ROOM.z]] }); this.open = 0; this.night = 0; this.panels = [];
    Object.assign(this.shared, { uFloor: { value: null }, uFloorAt: { value: new THREE.Matrix4() }, uFloorOn: { value: 0 } });
  }
  kind(d) { return d.map ? 'map' : d.lamps ? 'corners' : ['out', 'oglass'].includes(d.name) ? 'outside' : ['lit', 'sign'].includes(d.name) ? 'glow' : 'free'; }
  power_(name) { return { led: 3.2, ledside: 2.6, neonpink: 2.6, neonaqua: 2.2 }[name] ?? 1.8; }
  material(name, kind, node = '') {
    if (kind === 'outside' && this.head.mats[name].alpha < 1) return (this.made ??= {})['pane' + name] ??= Object.assign(new THREE.MeshStandardMaterial({ color: 0x10151a, roughness: .04, metalness: .2, transparent: true, opacity: .34, depthWrite: false }), { name: 'shop pane' });
    const known = this.made?.[[name, kind, kind === 'glow' ? node : ''].join()], m = super.material(name, kind, node); if (known) return m; m.name = 'shop ' + name; if (kind === 'map' && name === 'epoxy') this.polish(m, .42); if (name === 'table') this.polish(m, .50); return m;
  }
  /** Makes a floor mirror what stands on it. */
  polish(m, k) {
    m.userData.key = 'polished' + k; const { shared } = this; m.userData.more = (s) => { glows(s); Object.assign(s.uniforms, { uFloor: shared.uFloor, uFloorAt: shared.uFloorAt, uFloorOn: shared.uFloorOn }); s.fragmentShader = s.fragmentShader.replace('varying vec3 vDiner;', 'varying vec3 vDiner; uniform sampler2D uFloor; uniform mat4 uFloorAt; uniform float uFloorOn;').replace(') * dinerO;', `) * dinerO;
      if ( uFloorOn > 0. && dinerN.y > .8 ) { vec4 q = uFloorAt * vec4( vDiner, 1. ); vec2 u = q.xy / q.w + dinerN.xz * .05; vec3 r = texture2D( uFloor, u, 1.4 ).rgb * .5 + ( texture2D( uFloor, u + vec2( .004, 0. ), 1.4 ).rgb + texture2D( uFloor, u - vec2( .004, 0. ), 1.4 ).rgb ) * .25; radiance = mix( radiance, r, uFloorOn ); }`); s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>\nif ( uFloorOn > 0. ) reflectedLight.indirectSpecular *= ${(1 + k).toFixed(2)};`); };
  }
  async read() {
    await super.read(); const N = this.nodes; for (const n of ['door', 'doorglass']) { const o = N[n]; o.removeFromParent(); for (let i = 0; i < DOOR.panels; i++) { const p = this.panels[i] ??= (() => { const g = new THREE.Group(); this.stand.add(g); return g; })(), c = o.clone(); c.castShadow = c.receiveShadow = n === 'door'; p.add(c); } }
    // shadows that belong to the car on the turntable: the baked light knows nothing about it
    this.shades = [0, 1].map(() => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: soft(), color: 0x000000, transparent: true, opacity: .86, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.visible = false; m.renderOrder = 1; m.position.y = .012; return m; });
    N.room.castShadow = N.out.castShadow = N.static.castShadow = true; N.table.receiveShadow = true; this.roll(this.open);
  }
  /** Brings the door to a height: 0 shut, 1 rolled up under the ceiling. */
  roll(k) { this.open = k; this.panels.forEach((p, i) => { const s = i * STEP + k * (DOOR.high + .06), [a, b] = track(s), [c, d] = track(s + STEP), t = Math.atan2(c - a, d - b); p.position.set(0, -ROOM.z + .05 + a, b); p.rotation.x = -t; }); }
  /** Strength of the lamps, which are always on, and of the daylight in the windows. */
  shine(night = this.night) {
    this.night = night; if (!this.ready) return; const low = 1 - Math.round((this.dim ?? 0) * 16) / 16 * .90, key = night.toFixed(2) + low.toFixed(2); if (key === this.lit) return; this.lit = key; const lamps = this.shared.uLamps.value.setScalar(mix(1.55, 1.25, night) * low), day = this.shared.uDay.value.set(mix(1.5, .03, night), mix(1.5, .04, night), mix(1.5, .07, night)).multiplyScalar(low); this.shared.uMean.value = .30 * low; this.mirror(lamps, day);
    for (const m of this.parts) if (m.name === 'shop glass') m.envMapIntensity = mix(.30, .55, night); for (const m of this.glows) m.color.copy(m.userData.glow).multiplyScalar(m.userData.node === 'sign' ? mix(.62, 1.05, night) : mix(.12, 1, low));
  }
  /** From inside the panes mirror the room, from outside the sky. The door is painted by the light of the side you are on. */
  see(inside) {
    if (!this.ready || this.within === inside) return; this.within = inside; const plain = (m) => { const c = m.clone(); c.onBeforeCompile = () => {}; c.customProgramCacheKey = () => 'plain'; c.defines = { STANDARD: '' }; c.envMap = null; return c; };
    this.skin ??= Object.fromEntries(['door', 'doorglass'].map((n) => [n, [this.nodes[n].material, this.nodes[n].material.map(plain)]])); for (const p of this.panels) for (const c of p.children) c.material = this.skin[c.name.slice(6)][inside ? 0 : 1]; if (this.nodes.oglass) this.nodes.oglass.visible = !inside; this.nodes.panes.visible = inside;
  }
  /** cars: those that may stand in here, [car, spec]. people: see the diner. */
  update(dt, { night, camera, cars, people, open }) {
    if (!this.ready || !this.root.visible) return; this.shine(night); this.see(insideShop(camera.position, .1)); const far = Math.hypot(camera.position.x - SHOP.x, camera.position.z - SHOP.z); this.nodes.static.visible = far < 36; this.nodes.static.castShadow = far < 30 && (this.within || this.open > .01);
    if (open !== this.open) this.roll(open > this.open ? Math.min(open, this.open + dt / 1.5) : Math.max(open, this.open - dt / 2.1));
    this.shades.forEach((s, i) => { const c = cars[i]; s.visible = !!c && !c.gone && Math.abs(c.x - SHOP.x) < ROOM.x && Math.abs(c.z - SHOP.z) < ROOM.z + 2 && !(c.lift > 1); if (!s.visible) return; s.position.set(c.x, .012, c.z); s.rotation.y = c.yaw; s.scale.set(c.spec.half[0] * 2 + 1.1, 1, c.spec.half[1] * 2 + 1.0); });
    const B = this.shared.uBlobs.value; let i = 0; for (const who of people) for (const [name, r] of [['hips', .17], ['leftFoot', .085], ['rightFoot', .085], ['leftLowerLeg', .08], ['rightLowerLeg', .08]]) { if (i >= B.length) break; const b = who(name); if (!b) continue; b.getWorldPosition(spot); B[i++].set(spot.x, spot.y, spot.z, r); } while (i < B.length) B[i++].w = 0;
  }
  /** Turns the plate under the car. */
  turnTable(yaw) { if (this.nodes.table) this.nodes.table.rotation.z = yaw; }
  get pool() { return this.mirrored ??= { cam: new THREE.PerspectiveCamera(), rt: new THREE.WebGLRenderTarget(1024, 576, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }) }; }
  /** Draws the room upside down for the floor. hide: what is not needed in it. */
  reflect(scene, camera, hide = []) {
    const on = this.ready && this.within && this.root.visible; this.shared.uFloorOn.value = on ? 1 : 0; if (!on) return; const r = this.renderer, { cam, rt } = this.pool; this.shared.uFloor.value = rt.texture;
    camera.updateMatrixWorld(); const h = .004, p = V().setFromMatrixPosition(camera.matrixWorld), look = V(0, 0, -1).applyQuaternion(camera.quaternion), up = V(0, 1, 0).applyQuaternion(camera.quaternion); cam.position.set(p.x, 2 * h - p.y, p.z); cam.up.set(up.x, -up.y, up.z); cam.lookAt(p.x + look.x, 2 * h - p.y - look.y, p.z + look.z); cam.near = camera.near; cam.far = camera.far; cam.updateMatrixWorld(); cam.projectionMatrix.copy(camera.projectionMatrix);
    this.shared.uFloorAt.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    // cut off everything below the floor: the near plane is laid into it
    plane.setFromNormalAndCoplanarPoint(V(0, 1, 0), V(0, h, 0)).applyMatrix4(cam.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = cam.projectionMatrix.elements; q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const own = [this.nodes.room, this.nodes.table, ...this.shades].map((o) => [o, o.visible]), all = [...own, ...hide.map((o) => [o, o.visible])], was = r.getRenderTarget(), shadows = r.shadowMap.autoUpdate; for (const [o] of all) o.visible = false; this.nodes.room.visible = true; this.shared.uFloorOn.value = 0; r.shadowMap.autoUpdate = false; r.setRenderTarget(rt); r.clear(); r.render(scene, cam); r.setRenderTarget(was); r.shadowMap.autoUpdate = shadows; for (const [o, v] of all) o.visible = v; this.shared.uFloorOn.value = 1;
  }
  /** Everything of a car mirrors this room while it is in here. */
  coat(root, on) { root?.traverse((o) => { if (!o.isMesh && !o.isSprite) return; for (const m of [o.material].flat()) if (m?.isMeshStandardMaterial) { if (on) m.envMap = this.env; else if (m.envMap && m.envMap === this.env) m.envMap = null; } }); }
}
const spot = V(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4();
