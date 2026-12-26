// Inside a hall you see the world only through its glass front. While the camera is in there, everything that no line of sight can reach is left out of the picture, and put back right after it.
import { Box3, Matrix4, Sphere, Vector3 as V } from 'three';

const M = new Matrix4(), S = new Sphere(), N = new V(), E1 = new V(), E2 = new V(), BIG = /^(Sky|Grass|Trees|Tree shade|Bushes|Rocks|Logs|Reeds|Small plants|Street things|Kerb|Poles|Wires|Mud|Mist|Wet|Water|Rings|Hose|Cones|Marker posts|Bend signs|Lamp posts|Country signs|Hills|Name)/;

/** The part of a flat opening that is in the picture, as corners in the world; empty when there is none. corners: four, in turn. view: the matrix from the world to the picture. */
export function seenPart(corners, view) {
  let L = corners.map((p) => ({ p, c: cut(p, view) })); for (const [i, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1]]) { const out = [], d = (q) => q.c[3] + s * q.c[i]; for (let k = 0; k < L.length; k++) { const a = L[k], b = L[(k + 1) % L.length], x = d(a), y = d(b); if (x >= 0) out.push(a); if ((x < 0) !== (y < 0)) { const t = x / (x - y), p = a.p.clone().lerp(b.p, t); out.push({ p, c: cut(p, view) }); } } L = out; if (L.length < 3) return []; }
  return L.map((q) => q.p);
}
function cut(p, m) { const e = m.elements; return [0, 1, 2, 3].map((r) => e[r] * p.x + e[r + 4] * p.y + e[r + 8] * p.z + e[r + 12]); }
/** The planes from the eye through the edges of what is seen: a ball that lies outside one of them is hidden. */
export function planes(eye, part) { const mid = part.reduce((s, p) => s.add(p), new V()).divideScalar(part.length), L = []; part.forEach((p, i) => { const q = part[(i + 1) % part.length]; N.crossVectors(E1.copy(p).sub(eye), E2.copy(q).sub(eye)); if (N.lengthSq() < 1e-10) return; const n = N.clone().normalize(); if (n.dot(E1.copy(mid).sub(eye)) < 0) n.negate(); L.push(n); }); return L; }

export class Peep {
  constructor() { this.off = []; this.known = new WeakMap(); }
  /** What can be left out one by one: { list: the parts without a lamp, ball: where it is, or null when it lies all around }. */
  part(o, lamps) {
    let k = this.known.get(o); if (k) return k; const list = [], walk = (x) => { if (!lamps(x)) list.push(x); else for (const c of x.children) walk(c); }; walk(o);
    const moves = /^(Car|Plane|Person)/.exec(o.name)?.[0]; let ball = null; if (moves) ball = () => S.set(o.position, { Car: 7, Plane: 34, Person: 1.6 }[moves]); else if (!BIG.test(o.name) && !(o.isInstancedMesh && !o.frustumCulled)) { const b = new Box3().setFromObject(o), s = b.isEmpty() ? null : b.getBoundingSphere(new Sphere()); if (s) ball = () => s; } k = { list, ball }; this.known.set(o, k); return k;
  }
  /** groups: lists of things outside; keep(o): stays whatever happens. */
  hide(camera, lot, groups, lamps, keep) {
    const L = lot, eye = camera.position, H = L.half, p = (a, h) => { const q = L.spot(a, -.05, h); return new V(q.x, q.y, q.z); }, part = seenPart([p(-H, 0), p(H, 0), p(H, L.top), p(-H, L.top)], M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), P = part.length ? planes(eye, part) : null; this.blind = !P;
    for (const g of groups) for (const o of g) { if (!o.visible || o.isLight || keep(o)) continue; const k = this.part(o, lamps); let see = !!P; if (see && k.ball) { const b = k.ball(); if (L.b(b.center.x) + b.radius < 0) see = false; else for (const n of P) if (n.dot(N.copy(b.center).sub(eye)) < -b.radius) { see = false; break; } } if (!see) for (const x of k.list) if (x.visible) { x.visible = false; this.off.push(x); } }
  }
  show() { for (const x of this.off) x.visible = true; this.off.length = 0; }
}
