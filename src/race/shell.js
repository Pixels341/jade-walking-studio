// A computer driver as you see them: a light version of one of the cars with somebody at the wheel.
import * as THREE from 'three';
import { clamp, mix } from '../drive/map.js';
import { engine } from '../drive/dash.js';
import { Seat, WHEEL_TURN } from '../drive/seat.js';
import { ONE as SOLO, pieces, surface } from '../drive/land.js';
import { Body, nameTag } from '../play/body.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PIVOT = .32, WHEELS = [[1, 1], [-1, 1], [1, -1], [-1, -1]]; let glow;
const glowMap = () => { if (glow) return glow; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), a = g.createRadialGradient(32, 32, 0, 32, 32, 32); a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(.12, 'rgba(255,255,255,.6)'); a.addColorStop(.4, 'rgba(255,255,255,.14)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 64, 64); return glow = new THREE.CanvasTexture(c); };

const TURN = new THREE.Euler(), SPIN = new THREE.Quaternion(), HALFTURN = new THREE.Quaternion(0, 1, 0, 0), PLACE = new THREE.Matrix4(), SPOT = V(), ONE = V(1, 1, 1);
const blob = {}, shade = () => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), d = g.createImageData(64, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const a = Math.max(0, Math.abs(x - 31.5) / 32 - .62) / .38, b = Math.max(0, Math.abs(y - 63.5) / 64 - .78) / .22, v = Math.max(0, 1 - Math.hypot(a, b)); d.data[(y * 64 + x) * 4 + 3] = 255 * v * v * (3 - 2 * v); } g.putImageData(d, 0, 0); return new THREE.CanvasTexture(c); };

export class Shell {
  /** n: a number of its own, for its own paint. set: the light body of the driver (body.js). */
  constructor(scene, spec, { n = 0, colour = '#0f3fa6', set, name, cloth, hair, tag = '#ffcf5a' }) {
    this.spec = spec; this.scene = scene; this.name = name; this.root = new THREE.Group(); this.root.name = 'Racer ' + name; const body = this.body = new THREE.Group(); this.root.add(body); const coat = this.coat = surface('coat', { racer: n, one: true }); coat.color.set(spec.bare ? '#aab0b6' : colour);
    const build = (list) => { const g = new THREE.Group(); for (const [mat, geo, kind] of list) { const m = new THREE.Mesh(geo, kind === 'coat' ? coat : surface(kind, SOLO)); m.receiveShadow = true; m.castShadow = kind !== 'glass'; if (kind === 'glass') m.renderOrder = 2; m.raycast = () => {}; g.add(m); } return g; };
    this.near = build(pieces('park_' + spec.id, 0, ['coat'])); this.far = build(pieces('park_' + spec.id, 1, ['coat'])); body.add(this.near, this.far);
    // four wheels in one go
    const four = (list) => { const g = new THREE.Group(); for (const [mat, geo] of list) { const m = new THREE.InstancedMesh(geo, mat, 4); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.raycast = () => {}; g.add(m); } this.root.add(g); return g; }; this.wheelsNear = four(pieces('wheel_' + spec.id, 0, [])); this.wheelsFar = four(pieces('wheel_' + spec.id, 1, []));
    // a soft shadow where the car meets the road, and darkness behind the wheels
    const under = new THREE.Mesh(blob.g ??= new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), blob.m ??= new THREE.MeshBasicMaterial({ map: shade(), color: 0x000000, transparent: true, opacity: .82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); under.scale.set(spec.half[0] * 2 + .9, 1, spec.half[1] * 2 + .9); under.position.y = .015; under.renderOrder = 1; under.name = 'Contact'; this.root.add(under);
    for (const f of [1, -1]) { const box = new THREE.Mesh(blob.box ??= new THREE.BoxGeometry(1, 1, 1), surface('dark', SOLO)); box.scale.set((spec.track - .15) * 2, spec.radius + .02, spec.radius * 2 + .20); box.position.set(0, .16 + box.scale.y / 2, f * spec.wheelbase / 2); body.add(box); }
    this.lamps = []; for (const [kind, x, y, dir, size] of spec.glows) if (kind === 'brake' || kind === 'head') for (const s of x ? [1, -1] : [1]) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), color: kind === 'head' ? 0xf4f7ff : 0xff1a0c, blending: THREE.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false })); o.position.set(s * x, y, dir * (spec.half[1] - .12)); o.scale.setScalar(size); o.visible = false; body.add(o); this.lamps.push({ o, kind, size }); }
    this.driver = new Body(set, scene, { cloth, hair, name }); body.add(this.driver.root); this.driver.root.position.set(spec.hip.x, 0, 0); this.driver.root.rotation.set(0, 0, 0); this.seat = new Seat(this.driver.frame, spec); this.wait = 0; this.tag = nameTag(name, tag); scene.add(this.root, this.tag); this.rpm = spec.engine.idle; this.gear = 1; this.turn = 0; this.level = 0;
  }
  /** How badly the driver needs to be moved again. */
  get need() { return this.driver.root.visible ? this.wait / (this.apart < 14 ? 1 / 60 : this.apart < 40 ? 1 / 20 : 1 / 8) : 0; }
  /** c: its Car. */
  update(dt, c, { camera, night, time, frustum }) {
    const s = Math.sin(c.yaw), k = Math.cos(c.yaw), ahead = V(s, c.slopeAhead, k).normalize(), left = V(k, c.slopeSide, -s), up = ahead.clone().cross(left).normalize(); left.crossVectors(up, ahead); const { root, body, spec } = this; root.position.set(c.x, c.y, c.z); root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(left, up, ahead));
    body.rotation.set(c.pitch, 0, c.roll); body.position.set(0, PIVOT + c.bump, 0).sub(V(0, PIVOT, 0).applyQuaternion(body.quaternion));     const far = this.apart = camera.position.distanceTo(root.position), ball = this.ball ??= new THREE.Sphere(V(), 3.2); ball.center.copy(root.position); const seen = root.visible = far < 5 || frustum.intersectsSphere(ball), close = far < 24; this.near.visible = close; this.far.visible = !close; this.wheelsNear.visible = far < 17; this.wheelsFar.visible = far >= 17;
    if (seen) for (const g of [this.wheelsNear, this.wheelsFar]) if (g.visible) WHEELS.forEach(([s, f], i) => { TURN.set(c.spin[i], i < 2 ? c.steer : 0, 0, 'YXZ'); SPIN.setFromEuler(TURN); if (s < 0) SPIN.multiply(HALFTURN); PLACE.compose(SPOT.set(s * spec.track, spec.radius + c.wheelLift[i], f * spec.wheelbase / 2), SPIN, ONE); for (const m of g.children) { m.setMatrixAt(i, PLACE); m.instanceMatrix.needsUpdate = true; } });
    [this.gear, this.goal] = engine(Math.abs(c.forward), c.gas, this.gear, spec.engine); this.rpm += (this.goal - this.rpm) * (1 - Math.exp(-dt * 8)); this.level += (clamp(c.brake * 1.6, 0, 1) - this.level) * (1 - Math.exp(-dt * 16)); for (const l of this.lamps) { const v = l.kind === 'brake' ? this.level * mix(1.5, .9, night) + .28 * night : night; l.o.visible = v > .02 && seen; l.o.material.opacity = Math.min(1, v); }
    // the driver moves less often when far away, and not at all out of sight
    const D = this.driver; D.root.visible = seen && far < 130; D.trim(far); this.wait += dt; if (D.root.visible && this.turnNow) { const t = Math.min(this.wait, .2); this.wait = 0; const want = c.turn * WHEEL_TURN * mix(1, .45, clamp(c.speed / 30, 0, 1)); this.turn += (want - this.turn) * (1 - Math.exp(-t * 14)); D.walk.stance.advance(t, D.solver.status, { weight: 0, run: 0 }); const P = this.seat.driving({ dt: t, turn: this.turn, gas: c.gas, brake: c.brake, side: c.side, accel: c.accel, reversing: c.reversing, stance: D.walk.stance }), pose = {}, offset = V(); this.seat.solve(P, pose, offset, false); D.show(pose, offset); if (this.shade !== close) { this.shade = close; for (const m of D.meshes) m.castShadow = close && !D.small.has(m); } }
    const size = clamp(far * .050, .5, 5), show = this.named !== false && seen && far > 5 && far < 170; this.tag.visible = show; if (show) { this.tag.position.copy(root.position).y += 1.75 + size * .18; this.tag.scale.set(size, size * .328, 1); this.tag.material.opacity = clamp((far - 5) / 5, 0, 1) * clamp((170 - far) / 60, 0, 1) * .92; } void time;
  }
  dispose() { this.voice?.stop(); this.driver.dispose(); this.root.removeFromParent(); this.tag.removeFromParent(); this.tag.material.map.dispose(); this.tag.material.dispose(); for (const l of this.lamps) l.o.material.dispose(); }
}
