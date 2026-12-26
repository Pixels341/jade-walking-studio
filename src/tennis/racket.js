// The racket: frame, throat, strings and a wrapped grip; and the ball with its felt and seam. Colours sit at the corners, so a racket is two pieces only.
// Along y from the middle of the grip (0) to the middle of the strings (HEAD); the strings face z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvas } from '../drive/canvas.js';

const { sin, cos, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const HEAD = .45, BUTT = -.075; const HIGH = .172, WIDE = .130;
const tint = (g, c) => { g = g.index ? g.toNonIndexed() : g; const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const LOOKS = [['#1c2230', '#e8564a', '#f2f0ea'], ['#f0efe9', '#2f8f8a', '#23262e']], made = [];
let lace = null;
function strings() {
  if (lace) return lace; const map = canvas(512, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#f4f2e4'; g.lineWidth = 4.2; for (let i = 1; i < 17; i++) { const x = i * w / 17; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let i = 1; i < 20; i++) { const y = i * h / 20; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, false);
  lace = new THREE.MeshStandardMaterial({ map, transparent: true, side: THREE.DoubleSide, roughness: .5, depthWrite: false, envMapIntensity: .6 }); lace.name = 'Strings'; return lace;
}
/** look: 0 or 1, two colourings. */
export function racket(look = 0) {
  if (!made[look]) {
    const [frame, stripe, grip] = LOOKS[look], parts = [], add = (g, c) => parts.push(tint(g, c)), oval = (a) => V(sin(a) * WIDE, HEAD - cos(a) * HIGH, 0), N = 72;
    // the hoop: an egg-shaped tube, a little deeper than wide, with a stripe of colour at both shoulders
    const pos = [], col = [], ring = 10, base = new THREE.Color(frame), hot = new THREE.Color(stripe), at = (i, j) => { const a = i / N * 2 * PI, b = j / ring * 2 * PI, c = oval(a), out = V(sin(a) / WIDE, -cos(a) / HIGH, 0).normalize(); return c.addScaledVector(out, .0085 * cos(b)).add(V(0, 0, .0125 * sin(b))); };
    for (let i = 0; i < N; i++) for (let j = 0; j < ring; j++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], u = Math.abs(((i + .5) / N * 360 + 180) % 360 - 180), k = u > 62 && u < 118 ? hot : base; for (const e of [0, 1, 2, 0, 2, 3]) { pos.push(q[e].x, q[e].y, q[e].z); col.push(k.r, k.g, k.b); } }
    const hoop = new THREE.BufferGeometry(); hoop.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hoop.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); hoop.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); hoop.computeVertexNormals(); parts.push(hoop);
    // two arms of the throat, coming together at the shaft
    for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([V(s * .008, .125, 0), V(s * .016, .185, 0), V(s * .050, .262, 0), V(s * .083, .325, 0)]); add(new THREE.TubeGeometry(c, 14, .0092, 8).scale(1, 1, 1.25), s > 0 ? frame : frame); }
    add(new THREE.CylinderGeometry(.0125, .0135, .075, 10).scale(1, 1, 1.1).translate(0, .120, 0), stripe);
    // the grip: eight sides with a tape wound round it, and the butt cap
    add(new THREE.CylinderGeometry(.0148, .0158, .165, 8).rotateY(PI / 8).translate(0, .005, 0), grip); for (let i = 0; i < 9; i++) add(new THREE.TorusGeometry(.0153, .0011, 5, 16).rotateX(PI / 2 + .22).translate(0, -.066 + i * .0175, 0), look ? '#15171c' : '#d8d5cb'); add(new THREE.CylinderGeometry(.0158, .0185, .014, 12).translate(0, BUTT + .006, 0), frame);
    const body = mergeGeometries(parts.map((g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); return g; })), face = new THREE.CircleGeometry(1, 48).scale(WIDE - .004, HIGH - .004, 1).translate(0, HEAD, 0); made[look] = { body, face };
  }
  const o = new THREE.Group(), a = new THREE.Mesh(made[look].body, (made.mat ??= Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .08, envMapIntensity: .9 }), { name: 'Racket' }))), b = new THREE.Mesh(made[look].face, strings()); a.castShadow = b.castShadow = true; for (const m of [a, b]) { m.raycast = () => {}; m.frustumCulled = false; } b.renderOrder = 3; o.add(a, b); o.name = 'Racket'; return o;
}
let felt = null;
/** Drawn a little larger than it is, so that it can be seen from the other end. */
export function ball(size = .040) {
  if (!felt) { const map = canvas(256, 128, (g, w, h) => { g.fillStyle = '#d6ee3c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,170,.16)' : 'rgba(120,150,10,.14)'; g.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6); } g.strokeStyle = '#f6f8ee'; g.lineWidth = 5; for (const o of [0, w]) { g.beginPath(); for (let x = 0; x <= w; x += 2) { const y = h / 2 + Math.cos(x / w * 4 * PI) * h * .24; x ? g.lineTo(x + o, y) : g.moveTo(x + o, y); } g.stroke(); } }); felt = new THREE.MeshStandardMaterial({ map, roughness: .92, emissive: '#c8e02a', emissiveIntensity: .30, envMapIntensity: .5 }); felt.name = 'Tennis ball'; }
  const m = new THREE.Mesh(new THREE.SphereGeometry(size, 20, 14), felt); m.castShadow = true; m.raycast = () => {}; m.frustumCulled = false; m.name = 'Tennis ball'; return m;
}
