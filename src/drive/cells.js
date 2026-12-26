// What a line meets first, for models with very many triangles: they are sorted into small boxes once, and a line then
// only looks at the few boxes it goes through. Without this a single look along a gun takes a third of a second in the diner.
import * as THREE from 'three';
import { calmly } from '../calm.js';

const MANY = 1500, made = new WeakMap(), queue = [], inv = new THREE.Matrix4(), O = new THREE.Vector3(), D = new THREE.Vector3(), spot = new THREE.Matrix4(), ball = new THREE.Sphere(), FEW = 24; let busy = null;

export class Cells {
  constructor(geometry) { this.g = geometry; this.p = geometry.attributes.position; this.version = this.p.version; this.ready = false; }
  /** True while the shape is still the one that was sorted. */
  get good() { return this.ready && this.g.attributes.position === this.p && this.p.version === this.version; }
  *build() {
    const { g } = this, P = this.P = this.p.array, ix = this.ix = g.index?.array ?? Uint32Array.from({ length: this.p.count }, (_, i) => i), n = this.n = Math.floor((g.userData.solid ?? ix.length) / 3); if (!g.boundingBox) g.computeBoundingBox(); yield;
    const { min, max } = g.boundingBox, lo = this.lo = [min.x, min.y, min.z].map((v) => v - 1e-4), size = [max.x, max.y, max.z].map((v, k) => v + 1e-4 - lo[k]), s = this.s = Math.max(Math.cbrt(size[0] * size[1] * size[2] / Math.min(90000, n)), Math.max(...size) / 220, 1e-4), N = this.N = size.map((v) => Math.max(1, Math.ceil(v / s))), of = (v, k) => Math.min(N[k] - 1, Math.max(0, Math.floor((v - lo[k]) / s)));
    const start = this.start = new Uint32Array(N[0] * N[1] * N[2] + 1), a = [0, 0, 0], b = [0, 0, 0], q = [0, 0, 0], half = s * .5001; let list = null;
    // once to count, once to fill in
    for (let turn = 0; turn < 2; turn++) {
      for (let t = 0; t < n; t++) {
        if ((t & 2047) === 2047) yield; const i = ix[t * 3] * 3, j = ix[t * 3 + 1] * 3, k = ix[t * 3 + 2] * 3; for (let c = 0; c < 3; c++) { const u = P[i + c], v = P[j + c], w = P[k + c]; a[c] = of(Math.min(u, v, w), c); b[c] = of(Math.max(u, v, w), c); }
        const many = (b[0] - a[0] + 1) * (b[1] - a[1] + 1) * (b[2] - a[2] + 1) > 8; let nx = 0, ny = 0, nz = 0, d = 0, reach = 0; if (many) { const ux = P[j] - P[i], uy = P[j + 1] - P[i + 1], uz = P[j + 2] - P[i + 2], vx = P[k] - P[i], vy = P[k + 1] - P[i + 1], vz = P[k + 2] - P[i + 2]; nx = uy * vz - uz * vy; ny = uz * vx - ux * vz; nz = ux * vy - uy * vx; d = nx * P[i] + ny * P[i + 1] + nz * P[i + 2]; reach = half * (Math.abs(nx) + Math.abs(ny) + Math.abs(nz)); }
        for (q[2] = a[2]; q[2] <= b[2]; q[2]++) for (q[1] = a[1]; q[1] <= b[1]; q[1]++) for (q[0] = a[0]; q[0] <= b[0]; q[0]++) {
          if (many && Math.abs(nx * (lo[0] + (q[0] + .5) * s) + ny * (lo[1] + (q[1] + .5) * s) + nz * (lo[2] + (q[2] + .5) * s) - d) > reach) continue;       // a large slanting triangle does not go through all the boxes around it
          const cell = q[0] + N[0] * (q[1] + N[1] * q[2]); if (turn) list[start[cell] + this.fill[cell]++] = t; else start[cell + 1]++;
        }
      }
      if (!turn) { for (let i = 1; i < start.length; i++) start[i] += start[i - 1]; list = this.list = new Uint32Array(start[start.length - 1]); this.fill = new Uint32Array(start.length - 1); }
    }
    this.fill = null; if (g.groups.length > 1) { const m = this.m = new Uint8Array(n); for (const e of g.groups) m.fill(e.materialIndex, e.start / 3, Math.min(n, (e.start + e.count) / 3)); } this.ready = true; return this;
  }
  /** The nearest triangle on the line from o along d (both in the model's own frame), up to t = far. side(material): which side of it counts, 0 front, 1 back, 2 both. */
  meet(o, d, far, side) {
    const { lo, N, s, start, list, P, ix, m } = this, at = [0, 0, 0], step = [0, 0, 0], next = [0, 0, 0], add = [0, 0, 0]; let from = 0, to = far;
    for (let k = 0; k < 3; k++) { const hi = lo[k] + N[k] * s; if (Math.abs(d[k]) < 1e-12) { if (o[k] < lo[k] || o[k] > hi) return null; continue; } const a = (lo[k] - o[k]) / d[k], b = (hi - o[k]) / d[k]; from = Math.max(from, Math.min(a, b)); to = Math.min(to, Math.max(a, b)); } if (from > to) return null;
    for (let k = 0; k < 3; k++) { at[k] = Math.min(N[k] - 1, Math.max(0, Math.floor((o[k] + d[k] * from - lo[k]) / s))); step[k] = Math.sign(d[k]); next[k] = step[k] ? (lo[k] + (at[k] + (step[k] > 0 ? 1 : 0)) * s - o[k]) / d[k] : Infinity; add[k] = step[k] ? s / Math.abs(d[k]) : Infinity; }
    let best = to + 1e-9, hit = -1; for (;;) {
      const cell = at[0] + N[0] * (at[1] + N[1] * at[2]); for (let e = start[cell], end = start[cell + 1]; e < end; e++) {
        const t = list[e], i = ix[t * 3] * 3, j = ix[t * 3 + 1] * 3, k = ix[t * 3 + 2] * 3, ax = P[i], ay = P[i + 1], az = P[i + 2], ux = P[j] - ax, uy = P[j + 1] - ay, uz = P[j + 2] - az, vx = P[k] - ax, vy = P[k + 1] - ay, vz = P[k + 2] - az, hx = d[1] * vz - d[2] * vy, hy = d[2] * vx - d[0] * vz, hz = d[0] * vy - d[1] * vx, det = ux * hx + uy * hy + uz * hz; if (det > -1e-14 && det < 1e-14) continue;
        const w = side(m ? m[t] : 0); if (w === 0 ? det < 0 : w === 1 ? det > 0 : false) continue; const f = 1 / det, sx = o[0] - ax, sy = o[1] - ay, sz = o[2] - az, u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue; const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = f * (d[0] * qx + d[1] * qy + d[2] * qz); if (v < 0 || u + v > 1) continue; const l = f * (vx * qx + vy * qy + vz * qz); if (l >= 0 && l < best) { best = l; hit = t; }
      }
      const k = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : next[1] < next[2] ? 1 : 2; if (next[k] > best || next[k] > to) break; at[k] += step[k]; if (at[k] < 0 || at[k] >= N[k]) break; next[k] += add[k];
    }
    return hit < 0 ? null : { t: best, hit };
  }
  /** Like the check three.js makes itself, but only the nearest place is reported. A model that stands in several places is looked at in each of them. */
  cast(mesh, ray, out) {
    if (!mesh.isInstancedMesh) return this.one(mesh, mesh.matrixWorld, ray, out); if (!this.g.boundingSphere) this.g.computeBoundingSphere(); for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, spot); spot.premultiply(mesh.matrixWorld); if (ray.ray.intersectsSphere(ball.copy(this.g.boundingSphere).applyMatrix4(spot))) this.one(mesh, spot, ray, out, i); }
  }
  one(mesh, matrix, ray, out, instanceId) {
    inv.copy(matrix).invert(); O.copy(ray.ray.origin).applyMatrix4(inv); D.copy(ray.ray.origin).addScaledVector(ray.ray.direction, 1).applyMatrix4(inv).sub(O); const mat = mesh.material, all = Array.isArray(mat), h = this.meet([O.x, O.y, O.z], [D.x, D.y, D.z], ray.far, (i) => (this.g.userData.solid !== undefined ? 0 : all ? mat[i]?.side ?? 0 : mat.side)); if (!h || h.t < ray.near) return;
    const [a, b, c] = [0, 1, 2].map((k) => this.ix[h.hit * 3 + k]), p = (i, v = new THREE.Vector3()) => v.fromBufferAttribute(this.p, i), A = p(a), normal = p(b).sub(A).cross(p(c).sub(A)).normalize(); out.push({ distance: h.t, point: ray.ray.at(h.t, new THREE.Vector3()), object: mesh, instanceId, faceIndex: h.hit, face: { a, b, c, normal, materialIndex: this.m ? this.m[h.hit] : 0 } });
  }
}
const fits = (o) => { if (o.isSkinnedMesh || !o.isMesh || (o.isInstancedMesh && (o.instanceMatrix.count > FEW || o.morphTexture))) return false; const g = o.geometry, p = g.attributes.position; return !!p && !p.isInterleavedBufferAttribute && p.itemSize === 3 && p.array instanceof Float32Array && !p.normalized && p.usage === THREE.StaticDrawUsage && !Object.keys(g.morphAttributes).length && g.drawRange.start === 0 && g.drawRange.count === Infinity && (g.index?.count ?? p.count) / 3 >= MANY; };
/** Sorts everything large under an object, a little at a time. Resolves when it is done. */
export function sortOut(root) {
  root.traverse((o) => { if (fits(o) && !made.has(o.geometry)) { const c = new Cells(o.geometry); made.set(o.geometry, c); queue.push(c); } });
  if (!queue.length) return busy ?? Promise.resolve();
  return busy ??= (async () => { await null; while (queue.length) { const c = queue.shift(); try { await calmly(c.build(), 5, 6); } catch (e) { console.error(e); } } busy = null; })();
}
/** Somebody looks at this one right now: it is sorted before all the others. */
function hurry(c) { const i = queue.indexOf(c); if (i > 0) { queue.splice(i, 1); queue.unshift(c); } }
const HUGE = 12000;
/** Everything in a list of objects that a line meets, nearest first. What cannot be seen is left out, and so is a huge model that is not sorted yet: going through all its triangles would stop the game for half a second each time. */
export function meet(list, ray) {
  const out = [], look = (o) => { if (!o.visible) return; if (o.isMesh && o.layers.test(ray.layers)) { const c = made.get(o.geometry); if (c?.good) c.cast(o, ray, out); else { const many = c ? !c.ready : fits(o); if (many) { if (!c) sortOut(o); hurry(made.get(o.geometry)); } if (!many || (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 < HUGE) o.raycast(ray, out); } } for (const k of o.children) look(k); }; for (const o of list) look(o); return out.sort((a, b) => a.distance - b.distance);
}
