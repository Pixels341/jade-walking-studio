// Parachutes: three shapes, sewn from cells, that can be painted any way you like. What somebody designed is a few words
// and colours (and the name of a picture), so it can be sent to the other player's computer.
import * as THREE from 'three';
import { isHex, isPicture } from '../drive/look.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { sin, cos, PI, min, max, abs, floor, sqrt, atan2, hypot } = Math, TAU = PI * 2, hold = (x, a, b) => min(b, max(a, x)), KEY = 'jade-chute';
export const SHAPES = [['wing', 'Sport wing'], ['glider', 'Glider'], ['round', 'Round']];
export const PATTERNS = [['plain', 'Plain'], ['cells', 'Cells'], ['stripes', 'Stripes'], ['chevron', 'Arrows'], ['sun', 'Sunburst'], ['fade', 'Fade'], ['rainbow', 'Rainbow'], ['checks', 'Checks'], ['camo', 'Camouflage'], ['stars', 'Stars'], ['flames', 'Flames'], ['blossom', 'Blossom'], ['waves', 'Waves'], ['rings', 'Target']];
export const SMOKES = [[null, 'None'], ['#ffffff', 'White'], ['#ff4f9a', 'Pink'], ['#ff3b30', 'Red'], ['#ff9a1f', 'Orange'], ['#ffe04a', 'Yellow'], ['#3ddc6a', 'Green'], ['#2f9bff', 'Blue'], ['#9a5bff', 'Violet']];
export const FIRST = { shape: 'wing', pattern: 'chevron', a: '#ff4f9a', b: '#17181c', c: '#ffffff', picture: null, size: .6, words: '', smoke: '#ff4f9a' };
/** Only what a design may be: it can come from the other computer. */
export function readDesign(o) {
  const d = { ...FIRST }; if (!o || typeof o !== 'object') return d; if (SHAPES.some((s) => s[0] === o.shape)) d.shape = o.shape; if (PATTERNS.some((s) => s[0] === o.pattern)) d.pattern = o.pattern; for (const k of ['a', 'b', 'c']) if (isHex(o[k])) d[k] = o[k].toLowerCase(); d.picture = isPicture(o.picture) ? o.picture : null; if (Number.isFinite(o.size)) d.size = hold(o.size, .2, 1); if (typeof o.words === 'string') d.words = o.words.replace(/[^\p{L}\p{N} .,!?&+*#'-]/gu, '').slice(0, 14); d.smoke = SMOKES.some((s) => s[0] === o.smoke) ? o.smoke : null; return d;
}
export const loadDesign = () => { let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* storage is off */ } return readDesign(o); };
export const saveDesign = (d) => { try { localStorage.setItem(KEY, JSON.stringify(readDesign(d))); } catch { /* storage is off */ } };
/** A design for a computer opponent, always the same for the same number. */
export function madeUp(r) { const C = ['#e8323c', '#2f6fe0', '#f2b61c', '#17181c', '#f4f3ee', '#2fa860', '#f0702a', '#7a4be0', '#19b5c4', '#d84a94', '#5a6472', '#8a5a34'], a = C[floor(r() * C.length)], rest = C.filter((c) => c !== a), b = rest[floor(r() * rest.length)], c = rest.filter((x) => x !== b)[floor(r() * (rest.length - 1))]; return readDesign({ shape: r() < .6 ? 'wing' : r() < .55 ? 'glider' : 'round', pattern: PATTERNS[floor(r() * PATTERNS.length)][0], a, b, c, smoke: r() < .35 ? SMOKES[1 + floor(r() * 8)][0] : null }); }

// ---------------------------------------------------------------- the print
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), blend = (a, b, k) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join()})`; };
/** Paints a design. The left of the picture is the left of whoever hangs under it, seen from behind. */
export function print(d, w = 1024, h = 512, picture = null) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), { a, b, c } = d, round = d.shape === 'round', cells = d.shape === 'glider' ? 15 : 9, cx = w / 2, cy = h / 2, R = min(w, h) / 2; g.lineJoin = 'round'; g.fillStyle = a; g.fillRect(0, 0, w, h);
  const poly = (pts, colour) => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); g.fillStyle = colour; g.fill(); }, star = (x, y, r, colour, turn = 0) => poly(Array.from({ length: 10 }, (_, i) => { const t = -PI / 2 + turn + i / 10 * TAU, q = i % 2 ? r * .42 : r; return [x + cos(t) * q, y + sin(t) * q]; }), colour), wedge = (i, n, colour) => { g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R * 1.6, i / n * TAU - PI / 2, (i + 1) / n * TAU - PI / 2); g.closePath(); g.fillStyle = colour; g.fill(); }; let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  switch (d.pattern) {
    case 'cells': if (round) for (let i = 0; i < 12; i++) wedge(i, 12, [a, b, c][i % 3]); else for (let i = 0; i < cells; i++) { g.fillStyle = [b, a, a, c, a, c, a, a, b][floor(i * 9 / cells)] ?? a; g.fillRect(i / cells * w, 0, w / cells + 1, h); } break;
    case 'stripes': if (round) { for (let i = 5; i >= 0; i--) { g.fillStyle = i % 2 ? b : i % 4 ? c : a; g.beginPath(); g.arc(cx, cy, R * (i + 1) / 6, 0, TAU); g.fill(); } } else for (const [y, k, q] of [[.10, .12, b], [.26, .05, c], [.60, .05, c], [.70, .18, b]]) { g.fillStyle = q; g.fillRect(0, y * h, w, k * h); } break;
    case 'chevron': for (const [o, k, q] of [[-.28, .20, b], [-.02, .10, c], [.14, .20, b], [.44, .34, c], [.86, .3, b]]) { const y = (o + .0) * h, t = k * h, e = .42 * h; poly([[0, y + e], [cx, y], [w, y + e], [w, y + e + t], [cx, y + t], [0, y + e + t]], q); } break;
    case 'sun': { const y = round ? cy : h * .98, n = round ? 16 : 26; for (let i = 0; i < n; i++) { const t0 = (round ? 0 : PI) + i / n * (round ? TAU : PI), t1 = t0 + (round ? TAU : PI) / n; poly([[cx, y], [cx + cos(t0) * w, y + sin(t0) * w], [cx + cos(t1) * w, y + sin(t1) * w]], i % 2 ? b : a); } g.fillStyle = c; g.beginPath(); g.arc(cx, y, h * (round ? .16 : .34), 0, TAU); g.fill(); break; }
    case 'fade': { const q = round ? g.createRadialGradient(cx, cy, 0, cx, cy, R) : g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, a); q.addColorStop(.5, c); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, w, h); break; }
    case 'rainbow': { const q = ['#e8323c', '#f58220', '#ffd42a', '#35b558', '#2f7fe0', '#5a4be0', '#a83fc4']; if (round) for (let i = 6; i >= 0; i--) { g.fillStyle = q[6 - i]; g.beginPath(); g.arc(cx, cy, R * (i + 1) / 7 * (i === 6 ? 1.5 : 1), 0, TAU); g.fill(); } else for (let i = 0; i < 7; i++) { g.fillStyle = q[i]; g.fillRect(i / 7 * w, 0, w / 7 + 1, h); } break; }
    case 'checks': { const n = round ? 10 : 18, t = w / n; for (let j = 0; j * t < h; j++) for (let i = 0; i < n; i++) if ((i + j) % 2) { g.fillStyle = b; g.fillRect(i * t, j * t, t + .5, t + .5); } g.fillStyle = c; if (!round) { g.fillRect(0, h * .86, w, h * .14); } break; }
    case 'camo': for (const [q, n] of [[b, 34], [c, 24], [blend(a, b, .5), 22]]) for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, z = h * (.06 + .11 * r()); g.fillStyle = q; g.beginPath(); for (let k = 0; k <= 12; k++) { const t = k / 12 * TAU, m = z * (.6 + .55 * r()); g[k ? 'lineTo' : 'moveTo'](x + cos(t) * m * 1.7, y + sin(t) * m); } g.fill(); } break;
    case 'stars': for (let i = 0; i < 46; i++) star(r() * w, r() * h, h * (.03 + .05 * r()), i % 3 ? c : b, r()); star(cx, cy, h * .36, b); star(cx, cy, h * .27, c); break;
    case 'flames': for (const [q, k, n] of [[b, .92, 11], [c, .58, 15]]) { g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); for (let i = 0; i < n; i++) { const x0 = i / n * w, x1 = (i + 1) / n * w, m = (x0 + x1) / 2, y = h * k * (.55 + .45 * r()); g.bezierCurveTo(x0 + (x1 - x0) * .15, h * k * .5, m - (x1 - x0) * .25, y * .8, m, y); g.bezierCurveTo(m + (x1 - x0) * .1, y * .7, x1 - (x1 - x0) * .2, h * k * .35, x1, h * k * .22); } g.lineTo(w, 0); g.closePath(); g.fill(); } break;
    case 'blossom': { const flower = (x, y, z, turn) => { for (let i = 0; i < 5; i++) { g.save(); g.translate(x, y); g.rotate(turn + i / 5 * TAU); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-z * .62, z * .3, -z * .55, z, -z * .13, z); g.lineTo(0, z * .86); g.lineTo(z * .13, z); g.bezierCurveTo(z * .55, z, z * .62, z * .3, 0, 0); g.fill(); g.restore(); } g.fillStyle = b; g.beginPath(); g.arc(x, y, z * .2, 0, TAU); g.fill(); }; for (let i = 0; i < 26; i++) flower(r() * w, r() * h, h * (.05 + .09 * r()), r() * 6); flower(cx, cy, h * .30, .3); break; }
    case 'waves': for (let j = 0; j < 5; j++) { g.fillStyle = [b, c, a, b, c][j]; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += w / 90) g.lineTo(x, h * (.16 + j * .18) + sin(x / w * TAU * 3 + j * 1.1) * h * .055); g.lineTo(w, h); g.closePath(); g.fill(); } break;
    case 'rings': for (let i = 6; i >= 0; i--) { g.fillStyle = i % 2 ? b : i === 0 ? c : a; g.beginPath(); g.arc(cx, cy, h * .5 * (i + 1) / 5.4, 0, TAU); g.fill(); } break;
    default: g.fillStyle = b; if (round) { g.beginPath(); g.arc(cx, cy, R * .22, 0, TAU); g.fill(); } else { g.fillRect(0, 0, w / cells, h); g.fillRect(w - w / cells, 0, w / cells + 1, h); }
  }
  if (picture) { const k = d.size * min(w * .7 / picture.width, h * .92 / picture.height); g.drawImage(picture, cx - picture.width * k / 2, cy - picture.height * k / 2, picture.width * k, picture.height * k); }
  if (d.words) { const z = h * (picture ? .17 : .30); g.font = `900 ${z}px "Arial Black", Impact, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const y = picture ? h * .87 : cy; g.lineWidth = z * .16; g.strokeStyle = lum(c) > .5 ? '#101114' : '#ffffff'; g.strokeText(d.words, cx, y, w * .9); g.fillStyle = c; g.fillText(d.words, cx, y, w * .9); }
  // seams and the fine squares of the cloth
  g.globalCompositeOperation = 'multiply'; if (!round) { const n = cells * 2; for (let i = 0; i <= n; i++) { const x = i / n * w; g.fillStyle = i % 2 ? 'rgba(120,125,140,.16)' : 'rgba(80,84,100,.42)'; g.fillRect(x - (i % 2 ? 1 : 1.6) * w / 1024, 0, (i % 2 ? 2 : 3.2) * w / 1024, h); } g.fillStyle = 'rgba(80,84,100,.45)'; g.fillRect(0, h - 5 * h / 512, w, 5 * h / 512); } else { g.strokeStyle = 'rgba(80,84,100,.40)'; g.lineWidth = 2.4 * w / 1024; for (let i = 0; i < 24; i++) { const t = i / 24 * TAU; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + cos(t) * R, cy + sin(t) * R); g.stroke(); } for (const k of [.12, .5, .8, .985]) { g.beginPath(); g.arc(cx, cy, R * k, 0, TAU); g.stroke(); } } g.globalCompositeOperation = 'source-over';
  return cv;
}
const lum = (h) => { const [r, g, b] = rgb(h); return (r * .3 + g * .59 + b * .11) / 255; };

// ---------------------------------------------------------------- the cloth
const SPEC = { wing: { span: 8.8, chord: 3.15, cells: 9, arc: 1.28, thick: .15, tip: .92, sweep: .0, up: 6.1 }, glider: { span: 11.6, chord: 2.45, cells: 15, arc: 1.75, thick: .15, tip: .34, sweep: .55, up: 6.6 }, round: { r: 3.7, up: 6.5 } };
const cut = (pos, uv, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
const made = {};
/** The cloth, what is dark inside it, and the lines, of one shape. The middle is where the lines come together at the shoulders. */
function shape(name) {
  if (made[name]) return made[name]; const pos = [], uv = [], idx = [], dark = [[], [], []], lines = [], S = SPEC[name], sheet = (n, m, at, P = pos, U = uv, I = idx) => { const from = P.length / 3; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const [p, u, v] = at(i / n, j / m); P.push(p.x, p.y, p.z); U.push(u, v); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = from + j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } };
  const riser = (x, z) => V((x > 0 ? 1 : -1) * .21, .42, z * .10);
  if (name === 'round') {
    const { r } = S, N = 24, n = N * 6, at = (t, k, lift = 0) => { const a = t * TAU, e = abs(sin(t * N * PI)), puff = 1 + .035 * e * k * k, q = k * 1.42, low = k > .97 ? .10 * (1 - e) : 0; return V(cos(a) * sin(q) * r * puff, S.up - r * .92 + cos(q) * r * .92 * 1.0 + lift - low, sin(a) * sin(q) * r * puff); };
    sheet(n, 22, (t, k) => { const q = .03 + .97 * k, p = at(t, q); return [p, .5 - .5 * cos(t * TAU) * q, .5 + .5 * sin(t * TAU) * q]; }); for (let i = 0; i < N; i++) { const p = at(i / N, 1), d = riser(p.x, p.z / r * 1.4); lines.push(p, d); } sheet(n, 1, (t, k) => [at(t, 1 - .02 * k).add(V(0, -.05 * k, 0)), .5, .5], dark[0], dark[1], dark[2]);
  } else {
    const { cells, span, chord, arc, thick, tip, sweep, up } = S, rad = span / arc, n = cells * 8, fore = [1, .985, .94, .86, .74, .60, .45, .30, .15, 0], shapeOf = (x) => thick * 2.6 * (.2969 * sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1015 * x ** 4) * 1.9;
    /** u across (0 is the right of the person), x along the chord from the front, side 1 above, -1 below */
    const at = (u, x, side) => { const s = u * 2 - 1, a = s * arc / 2, e = abs(s), wide = chord * (1 - (1 - tip) * e ** 2.6), f = u * cells, q = abs(sin(f * PI)), t = shapeOf(x), puff = .055 * (.35 + .65 * q) * sqrt(max(0, sin(PI * min(1, x * 1.02 + .02)))) * (side > 0 ? 1.15 : .75) - .03, h = side > 0 ? (t * .78 + puff) * wide / chord * chord : -(t * .22 + puff * .8), y = h * (side > 0 ? 1 : 1), R = rad + y; return V(sin(a) * R, up - rad + cos(a) * R, (.42 - x) * wide - sweep * e * e * .8); };
    sheet(n, 16, (u, k) => { const x = k * k * .55 + k * .45; return [at(u, x, 1), 1 - u, 1 - x]; }); sheet(n, 14, (u, k) => { const x = .075 + (1 - .075) * k; return [at(1 - u, x, -1), u, x]; });
    // the front is open: air goes in between the two layers. The ends are closed.
    sheet(n, 2, (u, k) => { const a = at(u, 0, 1), b = at(u, .075, -1), p = a.lerp(b, k); p.z -= .16 * sin(PI * k); return [p, 1 - u, k]; }, dark[0], dark[1], dark[2]); for (const u of [0, 1]) sheet(8, 1, (x, k) => { const q = .02 + .98 * x; return [at(u, q, 1).lerp(at(u, max(.075, q), -1), k), u ? .004 : .996, .5]; });
    for (let i = 0; i <= cells; i += name === 'glider' ? 1 : 1) for (const x of name === 'glider' ? [.10, .40, .70] : [.09, .34, .60, .86]) { const p = at(i / cells, x, -1), d = riser(p.x, .5 - x), knot = p.clone().lerp(d, .42); lines.push(p, knot, knot, d); } void fore;
  }
  const cloth = cut(pos, uv, idx), inside = cut(dark[0], dark[1], dark[2]), rope = new THREE.BufferGeometry().setFromPoints(lines); for (const g of [cloth, inside, rope]) { g.computeBoundingSphere(); g.boundingSphere.radius += 1; } return made[name] = { cloth, inside, rope };
}
const wind = { uTime: { value: 0 } }; let inner = null, rope = null, strap = null;
const cloth = (map) => { const m = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: .16, roughness: .62, side: THREE.DoubleSide, envMapIntensity: .8 }); m.name = 'parachute'; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, wind); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fl = uTime * 9. + instanceless.x * 2.1; transformed += normal * ( sin( fl + position.z * 3.3 ) * .5 + sin( uTime * 14.3 + position.x * 5.1 - position.z * 2.2 ) * .3 ) * .028;'.replace('instanceless', 'position')); }; return m; };
const plainMat = (colour, more = {}) => new THREE.MeshStandardMaterial({ color: colour, roughness: .85, side: THREE.DoubleSide, ...more });

/** The closed pack with its straps, for the back. */
function pack() {
  if (made.pack) return made.pack; const box = new THREE.BoxGeometry(.30, .42, .15, 6, 8, 4), p = box.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / .15, y = p.getY(i) / .21, z = p.getZ(i) / .075, k = 1 - .10 * (x * x * y * y) - .06 * (y * y * z * z) - .08 * x * x * z * z; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k * (1 + .10 * cos(y * 1.4))); } box.computeVertexNormals(); return made.pack = box;
}

export class Chute {
  /** root: the world. fine: for people near the camera. */
  constructor(root, design, { fine = false, picture = null } = {}) {
    this.root = root; this.fine = fine; this.all = new THREE.Group(); this.all.name = 'Parachute'; this.all.visible = false; root.add(this.all); inner ??= plainMat('#1b1d22', { roughness: 1 }); rope ??= new THREE.LineBasicMaterial({ color: '#dfe2ea', transparent: true, opacity: .62 }); strap ??= plainMat('#23252b'); this.sail = new THREE.Group(); this.all.add(this.sail); this.bag = new THREE.Mesh(pack(), plainMat('#2a2c33')); this.bag.name = 'Parachute pack'; this.bag.castShadow = fine; this.bag.visible = false; this.bag.matrixAutoUpdate = false; root.add(this.bag); for (const o of [this.bag]) o.raycast = () => {}; this.k = 0; this.gone = 0; this.be(design, picture);
  }
  be(design, picture = null) {
    this.design = readDesign(design); const d = this.design, S = shape(d.shape), c = print(d, this.fine ? 1024 : 512, d.shape === 'round' ? (this.fine ? 1024 : 512) : this.fine ? 512 : 256, picture), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.sail.clear(); this.map?.dispose(); this.mat?.dispose(); this.map = t; this.mat = cloth(t); const a = new THREE.Mesh(S.cloth, this.mat), b = new THREE.Mesh(S.inside, inner), l = new THREE.LineSegments(S.rope, rope); a.castShadow = true; for (const o of [a, b, l]) { o.raycast = () => {}; this.sail.add(o); } this.bag.material.color.set(d.a).multiplyScalar(.75);
  }
  /** p: where the lines meet, over the shoulders. yaw, roll, pitch: how it flies. open: 0 to 1. */
  place(p, yaw, roll = 0, pitch = 0, open = 1) { const s = this.all; s.visible = open > .01; if (!s.visible) return; s.position.copy(p); s.rotation.set(pitch, yaw, roll, 'YXZ'); const w = .07 + .93 * open ** 1.7 * (1 + .10 * sin(PI * min(1, open * 1.0)) * (1 - open)); s.scale.set(w, .55 + .45 * min(1, open * 1.7), .22 + .78 * open); this.gone = 0; }
  /** The pack on the back. m: the bone of the chest in the world. */
  wear(m, turn, on = true) { const b = this.bag; b.visible = on && !!m; if (!b.visible) return; b.matrix.compose(m, turn, V(1, 1, 1)); b.matrixWorldNeedsUpdate = true; }
  /** Falls together on the ground and is gone. */
  drop() { if (this.gone || !this.all.visible) { this.bag.visible = false; return; } this.gone = .001; this.bag.visible = false; this.fell = { p: this.all.position.clone(), s: this.all.scale.clone(), y: this.all.rotation.y, x: this.all.rotation.x }; }
  update(dt) { if (!this.gone) return; this.gone += dt; const f = this.fell, t = this.gone, a = min(1, t / 1.15), s = this.all; s.position.set(f.p.x - sin(f.y) * 2.6 * a, f.p.y - 1.1 * a, f.p.z - cos(f.y) * 2.6 * a); s.rotation.x = f.x - 1.35 * a * a; s.scale.set(f.s.x * (1 - .35 * a), f.s.y * (1 - .55 * a * a), f.s.z * (1 - .2 * a)); if (t > 1.15) { const q = (t - 1.15) / .8; s.scale.multiplyScalar(max(.01, 1 - q)); s.position.y -= q * .6; if (q >= 1) { s.visible = false; this.gone = 0; } } }
  dispose() { this.all.removeFromParent(); this.bag.removeFromParent(); this.bag.material.dispose(); this.map?.dispose(); this.mat?.dispose(); }
}
/** Lets the cloth of all parachutes move, and darkens them at night. */
export const breeze = (time, night, chutes) => { wind.uTime.value = time; for (const c of chutes) c.mat.emissiveIntensity = .16 * (1 - night) + .02; };
