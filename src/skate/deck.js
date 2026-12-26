// The skateboard you see: deck with nose and tail, grip on top, two trucks and four wheels. One piece, coloured at its corners.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { abs, max, min, sqrt, PI } = Math, LONG = .405, HALF = .1025, FLAT = .098, THICK = .012;
const wide = (z) => { const e = max(0, abs(z) - (LONG - HALF)); return e > 0 ? sqrt(max(0, HALF * HALF - e * e)) : HALF; }, high = (z) => FLAT + .052 * (max(0, abs(z) - .255) / .15) ** 1.7;
let made = null;
export function skateboard() {
  if (made) return new THREE.Mesh(made.g, made.m); const parts = [], tint = (g, c) => { const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }, add = (g, c) => { parts.push(tint(g.index ? g.toNonIndexed() : g, c)); };
  // deck: top, underside, edge
  const N = 44, C = 6, P = [], K = [], tone = (c) => new THREE.Color(c).toArray(), put = (list, c) => { for (const p of list) { P.push(...p); K.push(...c); } }, grip = tone('#1c1d21'), pink = tone('#e86f9b'), ply = tone('#c79a62'), under = [tone('#2f9c95'), tone('#f0b73a'), tone('#e86f9b')];
  const at = (i, j, y) => { const u = -1 + 2 * i / N, z = LONG * (abs(u) < .75 ? u * .985 : u < 0 ? -1 + (1 - abs(u)) * 1.045 : 1 - (1 - abs(u)) * 1.045), w = wide(z), x = w * (-1 + 2 * j / C); return [x, high(z) + .0035 * (x / HALF) ** 2 + y, z]; };
  for (let i = 0; i < N; i++) { for (let j = 0; j < C; j++) { const q = (y) => [at(i, j, y), at(i, j + 1, y), at(i + 1, j + 1, y), at(i + 1, j, y)], [a, b, c, d] = q(0), z = a[2], band = abs(z - .02) < .012 || abs(z + .02) < .012; put([a, c, b, a, d, c], band ? pink : grip); const [e, f, g, h] = q(-THICK), s = under[min(2, Math.floor((z + a[0] * .7 + LONG + .08) / (2 * LONG + .16) * 6) % 3)] ?? under[0]; put([e, f, g, e, g, h], s); } for (const j of [0, C]) { const a = at(i, j, 0), b = at(i + 1, j, 0), c = at(i + 1, j, -THICK), d = at(i, j, -THICK); put(j ? [a, b, c, a, c, d] : [a, c, b, a, d, c], ply); } }
  const deck = new THREE.BufferGeometry(); deck.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); deck.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); deck.computeVertexNormals(); deck.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); parts.push(deck);
  for (const s of [-1, 1]) {
    const z = s * .212; add(new THREE.BoxGeometry(.056, .010, .088).translate(0, .081, z), '#8b9098'); add(new THREE.CylinderGeometry(.012, .018, .034, 12).rotateX(s * .45).translate(0, .063, z - s * .006), '#a9afb7'); add(new THREE.CylinderGeometry(.011, .011, .132, 12).rotateZ(PI / 2).translate(0, .040, z), '#b6bcc4'); add(new THREE.CylinderGeometry(.0045, .0045, .214, 8).rotateZ(PI / 2).translate(0, .029, z), '#8b9098');
    for (const e of [-1, 1]) { const x = e * .088; add(new THREE.CylinderGeometry(.0285, .0285, .026, 24).rotateZ(PI / 2).translate(x, .0285, z), '#efe7d2'); add(new THREE.CylinderGeometry(.0245, .0245, .033, 24).rotateZ(PI / 2).translate(x, .0285, z), '#efe7d2'); add(new THREE.CylinderGeometry(.011, .011, .035, 14).rotateZ(PI / 2).translate(x, .0285, z), '#e86f9b'); add(new THREE.CylinderGeometry(.0055, .0055, .038, 8).rotateZ(PI / 2).translate(x, .0285, z), '#5d6269'); for (const b of [-1, 1]) add(new THREE.CylinderGeometry(.0042, .0042, .002, 8).translate(e * .020, .1005, z + b * .026), '#c9ced6'); }
  }
  const g = mergeGeometries(parts); g.computeBoundingSphere(); const m = new THREE.MeshStandardMaterial({ name: 'Skateboard', vertexColors: true, roughness: .62, metalness: .12, envMapIntensity: .9 }); made = { g, m }; return new THREE.Mesh(g, m);
}
