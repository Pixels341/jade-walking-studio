// Something to hide behind: stacks of straw bales on the car park and in the fields, only while a game on foot is played.
import * as THREE from 'three';
import { shape } from '../guns/kit.js';

/** x, z, turn, how many long, how many high. */
export const STACKS = [[-34, -9, .3, 3, 3], [-27, 6, 1.4, 3, 2], [-16, -12, 1.2, 4, 3], [-21, 17, .1, 4, 3], [-10, 3, 0, 3, 3], [-38, 13, 1.0, 3, 3], [-12, -23, .2, 3, 2], [-31, 22, 1.5, 3, 2], [-24, -20, .7, 3, 3], [-16, -40, .2, 4, 3], [-30, -46, 1.1, 3, 2], [-6, -50, .9, 3, 3], [-34, 42, .5, 4, 3], [-26, 56, 1.3, 3, 2], [-5, 47, .2, 3, 3], [-58, -22, .9, 3, 3], [-62, 20, 2.0, 3, 3], [-70, -2, .1, 4, 2]];
export class Cover {
  constructor(map, root, list = STACKS) {
    this.map = map; this.solids = []; const M = [], e = new THREE.Euler(), q = new THREE.Quaternion(), one = new THREE.Vector3(1.32, 1.3, 1.35); let n = 0; for (const [x, z, a, long, high] of list) {
      const dx = Math.cos(a), dz = -Math.sin(a), y = Math.min(...[-1, 0, 1].map((k) => map.height(x + dx * k * long * .6, z + dz * k * long * .6))) - .03; if (map.roadDistance(x, z) < 6.5 || map.near(x, z).some((o) => !o.car && Math.hypot(o.x - x, o.z - z) < o.r + long * .7)) continue;
      for (let h = 0; h < high; h++) for (let i = 0; i < long - (h % 2); i++) { const o = (i - (long - 1 - (h % 2)) / 2) * 1.34, j = Math.sin(++n * 12.9) * .05; M.push(new THREE.Matrix4().compose(new THREE.Vector3(x + dx * o + dz * j, y + h * .575, z + dz * o - dx * j), q.setFromEuler(e.set(0, a + Math.sin(n * 7.7) * .045 + (n % 2 ? Math.PI : 0), 0)).clone(), one)); }
      for (let o = -(long - 1) * .67 - .32; o <= (long - 1) * .67 + .33; o += .42) this.solids.push(map.addSolid(x + dx * o, z + dz * o, .40, y + high * .575 + .02)); }
    this.root = new THREE.Group(); this.root.name = 'Cover'; for (const [g, m] of shape('bale')) { const s = new THREE.InstancedMesh(g, m, M.length); M.forEach((x, i) => s.setMatrixAt(i, x)); s.castShadow = s.receiveShadow = true; s.computeBoundingSphere(); this.root.add(s); } root.add(this.root);
  }
  dispose() { this.root.removeFromParent(); for (const s of this.root.children) s.dispose(); const { map } = this; for (const s of this.solids) { s.off = true; const l = map.cells.get(Math.floor(s.x / 12) + ':' + Math.floor(s.z / 12)); if (l?.includes(s)) l.splice(l.indexOf(s), 1); } const gone = new Set(this.solids); map.solids = map.solids.filter((s) => !gone.has(s)); }
}
