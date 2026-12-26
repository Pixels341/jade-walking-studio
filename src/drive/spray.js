// Mud that flies: clods and drops thrown up by wheels, feet and bodies. They fall, land and leave a splat for a while.
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a = 1) => (Math.random() * 2 - 1) * a, MANY = 2200, SPLATS = 260, UP = V(0, 1, 0);
export const WET = new THREE.Color().setRGB(.050, .031, .0185);

/** A lump: a ball with dents. */
function lump() { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + .22 * Math.sin(v.x * 5.1 + 1) * Math.sin(v.y * 4.3 + 2) + .16 * Math.sin(v.z * 7.7 + v.x * 3); p.setXYZ(i, v.x * n, v.y * n * .9, v.z * n); } g.deleteAttribute('uv'); g.computeVertexNormals(); return g; }
/** A sheet with four different splats. */
function splats() {
  const s = 512, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, s, s); g.fillStyle = '#fff'; let seed = 5; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let q = 0; q < 4; q++) { const x = (q % 2 + .5) * s / 2, y = (Math.floor(q / 2) + .5) * s / 2, R = s * .085; g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.2832, k = R * (1 + .22 * Math.sin(a * 3 + q) + .16 * Math.sin(a * 7 + q * 2) + .08 * Math.sin(a * 13)); g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.fill(); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = R * (1.15 + 1.35 * r()), k = R * (.03 + .16 * r() * r()) * (1.4 - d / R * .4); g.beginPath(); g.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, k * 1.7, k, a, 0, 7); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

export class Spray {
  constructor(scene, map) {
    this.map = map; const m = new THREE.MeshStandardMaterial({ color: WET, roughness: .34, envMapIntensity: 1 }); m.name = 'clods'; this.mesh = new THREE.InstancedMesh(lump(), m, MANY); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.count = 0; this.mesh.name = 'Mud in the air'; this.mesh.raycast = () => {}; scene.add(this.mesh);
    this.d = new Float32Array(MANY * 9); this.n = 0; this.touch = []; // x y z, vx vy vz, size, age, turn
    const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), at = new Float32Array(SPLATS * 4); this.look = new THREE.InstancedBufferAttribute(at, 4); flat.setAttribute('look', this.look);
    const s = new THREE.MeshStandardMaterial({ color: WET, roughness: .38, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, alphaMap: splats() }); s.name = 'splats'; s.onBeforeCompile = (o) => { o.vertexShader = o.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 look; varying float vFade;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvAlphaMapUv = uv * .5 + look.xy; vFade = look.z;'); o.fragmentShader = o.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;').replace('#include <alphamap_fragment>', 'float sp = texture2D( alphaMap, vAlphaMapUv ).g; diffuseColor.a = smoothstep( .35, .6, sp ) * min( 1., vFade * 2. ) * .96; diffuseColor.rgb = mix( vec3( .17, .122, .08 ), diffuseColor.rgb, smoothstep( .3, .9, vFade ) );').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( .95, roughness, smoothstep( .3, .9, vFade ) );'); }; s.customProgramCacheKey = () => 'splats';
    this.flat = new THREE.InstancedMesh(flat, s, SPLATS); this.flat.frustumCulled = false; this.flat.receiveShadow = true; this.flat.renderOrder = -4; this.flat.name = 'Mud splats'; this.flat.raycast = () => {}; const none = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < SPLATS; i++) this.flat.setMatrixAt(i, none); scene.add(this.flat); this.spot = 0; this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.r = new THREE.Quaternion();
  }
  throw(x, y, z, vx, vy, vz, size) { if (this.n >= MANY) return; this.d.set([x, y, z, vx, vy, vz, size, 0, Math.random() * 6.28], this.n++ * 9); }
  /** Many at once, out of one place. dir: where to, spread: how wide. */
  burst(p, dir, many, { spread = .6, size = .012, big = .3 } = {}) { const l = dir.length(); for (let i = 0; i < many; i++) { const k = .35 + .9 * Math.random(), s = size * (.35 + 1.1 * Math.random() ** 2 + (Math.random() < big ? .9 * Math.random() : 0)); this.throw(p.x + rnd(.05), p.y + .02, p.z + rnd(.05), (dir.x + rnd(spread * l)) * k, (dir.y + rnd(spread * l * .5)) * k, (dir.z + rnd(spread * l)) * k, s); } }
  /** Somebody or something it can stick to: hit(x, y, z, size) says true if it did. */
  catch(fn) { this.touch.push(fn); }
  splat(x, y, z, size) {
    const i = this.spot; this.spot = (i + 1) % SPLATS; const { map } = this, e = .12, a = map.height(x + e, z) - map.height(x - e, z), b = map.height(x, z + e) - map.height(x, z - e); if (Math.abs(a) + Math.abs(b) > .14) return; this.q.setFromUnitVectors(UP, V(-a, 2 * e, -b).normalize()).multiply(this.r.setFromAxisAngle(UP, Math.random() * 6.28)); this.m.compose(V(x, y + .006, z), this.q, V(size, 1, size)); this.flat.setMatrixAt(i, this.m); this.look.setXYZW(i, Math.random() < .5 ? 0 : .5, Math.random() < .5 ? 0 : .5, 1, 0); this.flat.instanceMatrix.needsUpdate = this.look.needsUpdate = true; this.shown = true;
  }
  update(dt) {
    const { d, map, m, q } = this, v = V(), p = V(), s = V(), air = Math.exp(-dt * .55);
    for (let i = 0; i < this.n; i++) {
      const o = i * 9; d[o + 4] -= 9.81 * dt; d[o + 3] *= air; d[o + 4] *= air; d[o + 5] *= air; d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt; d[o + 7] += dt; let gone = d[o + 7] > 4;
      if (!gone && d[o + 7] > .05) for (const t of this.touch) if (t(d[o], d[o + 1], d[o + 2], d[o + 6])) { gone = true; break; }
      if (!gone && d[o + 4] < 0) { const x = d[o], z = d[o + 2], wet = map.muddy(x, z), h = wet > .5 && map.mud.water(x, z) > 0 ? map.mud.pit(x, z).level - .105 : map.height(x, z); if (d[o + 1] < h) { gone = true; if (wet > .3) { if (d[o + 6] > .012 && map.mud.water(x, z) > .004) map.mud.ring(x, z, Math.min(1, d[o + 6] * 22)); else if (d[o + 6] > .016) map.mud.press(x, z, 1, 0, d[o + 6] * 2.4, d[o + 6] * 2.4, .018, { round: true }); } else if (d[o + 6] > .005) this.splat(x, h, z, d[o + 6] * (5 + 5 * Math.random()) + .02); } }
      if (gone) { this.n--; if (i < this.n) { d.copyWithin(o, this.n * 9, this.n * 9 + 9); i--; } continue; }
      v.set(d[o + 3], d[o + 4], d[o + 5]); const l = v.length(), k = d[o + 6], long = 1 + Math.min(1.1, l * .10); q.setFromUnitVectors(UP, l > .01 ? v.divideScalar(l) : UP); this.r.setFromAxisAngle(UP, d[o + 8]); q.multiply(this.r); m.compose(p.set(d[o], d[o + 1], d[o + 2]), q, s.set(k / Math.sqrt(long), k * long, k / Math.sqrt(long))); this.mesh.setMatrixAt(i, m);
    }
    this.mesh.count = this.n; this.mesh.visible = this.n > 0; if (this.n) this.mesh.instanceMatrix.needsUpdate = true;
    if (this.shown) { const a = this.look.array; let any = false; for (let i = 0; i < SPLATS; i++) if (a[i * 4 + 2] > 0) { a[i * 4 + 2] = Math.max(0, a[i * 4 + 2] - dt / 75); any = true; } this.look.needsUpdate = true; this.shown = any; }
  }
  clear() { this.n = 0; this.look.array.fill(0); this.look.needsUpdate = true; }
}
