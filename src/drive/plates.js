// License plates: what stands on them is drawn here. Without a choice of your own every vehicle keeps the plate it was built with.
import * as THREE from 'three';
import { isHex, isPicture } from './look.js';

const W = 1024, H = 505, TAU = Math.PI * 2, FACE = '"Bahnschrift Condensed","Arial Narrow",Bahnschrift,"Roboto Condensed",Impact,sans-serif';
const fade = (g, list, y0 = 0, y1 = H) => { const a = g.createLinearGradient(0, y0, 0, y1); list.forEach(([k, c]) => a.addColorStop(k, c)); return a; }, all = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, W, H); }, shape = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill(); }, rnd = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5; return v - Math.floor(v); };
const mixed = (c, to, k) => { const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), a = n(c), b = n(to); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const palm = (g, x, y, s) => { g.lineCap = 'round'; g.lineWidth = s * .07; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s * .10, y - s * .5, x + s * .02, y - s); g.stroke(); g.lineWidth = s * .06; for (const a of [-2.9, -2.35, -1.75, -1.1, -.5, -.05]) { const X = x + s * .02, Y = y - s; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + Math.cos(a) * s * .32, Y + Math.sin(a) * s * .30 - s * .06, X + Math.cos(a) * s * .52, Y + Math.sin(a) * s * .20 + s * .16); g.stroke(); } };
/** id, name, color of the plate, color of the letters, and the picture behind them (g, ground color). */
export const PLATES = [
  ['classic', 'Classic', '#f3f4f1', '#16255c', (g, c) => { all(g, fade(g, [[0, mixed(c, '#ffffff', .5)], [1, mixed(c, '#000000', .06)]])); }],
  ['band', 'Two bands', '#f4f1e6', '#1c2230', (g, c, ink) => { all(g, c); g.fillStyle = ink; g.fillRect(0, 0, W, 104); g.fillRect(0, H - 82, W, 82); }],
  ['gold', 'Black and gold', '#0d0e11', '#f3bb2a', (g, c) => { all(g, fade(g, [[0, mixed(c, '#ffffff', .10)], [1, c]])); }],
  ['sunset', 'Sunset', '#ff7a3d', '#ffffff', (g, c) => { all(g, fade(g, [[0, '#3b1a63'], [.42, mixed(c, '#c3326f', .55)], [.74, c], [1, '#ffd27a']])); g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(W * .5, H * .80, 118, 0, TAU); g.fill(); shape(g, '#2a1140', [[0, H], [0, H * .86], [W * .25, H * .83], [W * .6, H * .87], [W, H * .82], [W, H]]); g.strokeStyle = g.fillStyle = '#2a1140'; palm(g, 96, H * .88, 300); palm(g, W - 118, H * .87, 250); }],
  ['peaks', 'Mountains', '#8fc7ee', '#12305c', (g, c) => { all(g, fade(g, [[0, c], [.8, '#fdf6ea']])); for (const [k, y, h] of [['#a9b8cf', .70, .42], ['#6f86a8', .80, .36], ['#3d5879', .92, .24]]) { const p = [[0, H]]; for (let i = 0; i <= 12; i++) p.push([i * W / 12, H * (y - h * (i % 2 ? .35 + .65 * rnd(i + y * 40) : .12 * rnd(i + 3)))]); p.push([W, H]); shape(g, k, p); } }],
  ['beach', 'Ocean', '#17a6c9', '#ffffff', (g, c) => { all(g, fade(g, [[0, mixed(c, '#ffffff', .55)], [.5, c], [1, mixed(c, '#06284a', .55)]])); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 9; for (let j = 0; j < 4; j++) { g.beginPath(); for (let x = -40; x <= W + 40; x += 8) g.lineTo(x, H * (.66 + .095 * j) + 13 * Math.sin(x / 58 + j * 1.7)); g.stroke(); } }],
  ['desert', 'Desert', '#f2b56b', '#6b1f12', (g, c) => { all(g, fade(g, [[0, '#7fc4d8'], [.52, '#fbe3b4'], [.53, c], [1, mixed(c, '#8a3b1a', .5)]])); shape(g, '#c46a3c', [[0, H * .56], [60, H * .36], [240, H * .36], [290, H * .56]]); shape(g, '#b65b33', [[W - 330, H * .56], [W - 280, H * .30], [W - 90, H * .30], [W - 40, H * .56]]); g.strokeStyle = '#2f6b45'; g.lineCap = 'round'; g.lineWidth = 34; for (const [x, y, s] of [[86, H * .93, 1], [W - 96, H * .90, .85]]) { g.lineWidth = 34 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 190 * s); g.moveTo(x, y - 70 * s); g.lineTo(x - 48 * s, y - 78 * s); g.lineTo(x - 48 * s, y - 130 * s); g.moveTo(x, y - 50 * s); g.lineTo(x + 46 * s, y - 58 * s); g.lineTo(x + 46 * s, y - 104 * s); g.stroke(); } }],
  ['stars', 'Starry night', '#101a4a', '#ffffff', (g, c) => { all(g, fade(g, [[0, mixed(c, '#000000', .55)], [1, mixed(c, '#7a4bd0', .35)]])); for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(255,255,255,${.35 + .65 * rnd(i * 3)})`; g.beginPath(); g.arc(rnd(i) * W, rnd(i + 500) * H, 1 + 3.2 * rnd(i + 900) ** 3, 0, TAU); g.fill(); } g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(W - 128, 118, 60, 0, TAU); g.fill(); g.fillStyle = mixed(c, '#000000', .45); g.beginPath(); g.arc(W - 152, 104, 54, 0, TAU); g.fill(); }],
  ['checkers', 'Checkers', '#f4f4f0', '#c4101a', (g, c) => { all(g, c); g.fillStyle = '#0c0d10'; const s = 42; for (let i = 0; i * s < W; i++) for (const y of [0, 1, H / s - 2, H / s - 1]) if ((i + Math.round(y)) % 2) g.fillRect(i * s, y * s, s, s); }],
  ['flames', 'Flames', '#111216', '#ffffff', (g, c) => { all(g, c); for (const [k, h, o] of [['#c81e0a', .70, 0], ['#ff7a12', .52, 9], ['#ffd23a', .32, 21]]) { g.fillStyle = k; g.beginPath(); g.moveTo(0, H); for (let i = 0; i < 11; i++) { const x0 = i * W / 11, x1 = (i + 1) * W / 11, top = H * (1 - h * (.55 + .45 * rnd(i + o))); g.quadraticCurveTo(x0 + 6, H * (1 - h * .35), x0 + (x1 - x0) * .62, top); g.quadraticCurveTo(x0 + (x1 - x0) * .56, H * (1 - h * .30), x1, H * (1 - h * .26)); } g.lineTo(W, H); g.fill(); } }],
  ['neon', 'Neon', '#0a0714', '#ff3fa4', (g, c) => { all(g, c); g.strokeStyle = 'rgba(80,220,255,.55)'; g.lineWidth = 3; const y0 = H * .60; for (let i = -14; i <= 14; i++) { g.beginPath(); g.moveTo(W / 2 + i * 34, y0); g.lineTo(W / 2 + i * 150, H); g.stroke(); } for (let j = 0; j < 7; j++) { const y = y0 + (H - y0) * (j / 6) ** 1.9; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } }, 'glow'],
  ['camo', 'Camouflage', '#6d7350', '#f1ecd2', (g, c) => { all(g, c); ['#3f4630', '#97906a', '#2a2d22'].forEach((k, n) => { g.fillStyle = k; for (let i = 0; i < 16; i++) { const x = rnd(i + n * 50) * W, y = rnd(i + n * 50 + 7) * H; g.beginPath(); for (let a = 0; a < 9; a++) { const r = 46 + 66 * rnd(i * 9 + a + n); g[a ? 'lineTo' : 'moveTo'](x + 1.7 * r * Math.cos(a / 9 * TAU), y + r * .72 * Math.sin(a / 9 * TAU)); } g.closePath(); g.fill(); } }); }],
  ['carbon', 'Carbon', '#1b1d21', '#e8ebef', (g, c) => { for (let i = 0; i * 16 < W; i++) for (let j = 0; j * 16 < H; j++) { g.fillStyle = mixed(c, (i + j) % 4 < 2 ? '#4a4f57' : '#000000', .42 - .10 * ((i + 2 * j) % 3)); g.fillRect(i * 16, j * 16, 16, 16); } }],
  ['picture', 'Your picture', '#20232c', '#ffffff', (g, c) => { all(g, c); }],
];
const has = (id) => PLATES.some((p) => p[0] === id), words = (s, n) => (typeof s === 'string' ? s.normalize('NFC').replace(/[^\p{L}\p{N} .,'’!?&+\-–•♥★#$/:]/gu, '').replace(/\s+/g, ' ').trimStart().slice(0, n) : '');
export const LONG = { text: 8, top: 22, foot: 30 };
/** A plate made from anything that arrives. Null: the one the vehicle was built with. */
export function readPlate(o) { if (!o || typeof o !== 'object' || !has(o.style)) return null; const hex = (c) => (isHex(c) ? c.toLowerCase() : null); return { style: o.style, text: words(o.text, LONG.text).toUpperCase(), top: words(o.top, LONG.top), foot: words(o.foot, LONG.foot), ground: hex(o.ground), ink: hex(o.ink), pic: isPicture(o.pic) ? o.pic : null }; }
export const plateInk = (p) => p?.ink ?? PLATES.find((q) => q[0] === p?.style)?.[3] ?? '#16255c', plateGround = (p) => p?.ground ?? PLATES.find((q) => q[0] === p?.style)?.[2] ?? '#f3f4f1';

/** Draws a plate. im: your own picture, if there is one. */
export function drawPlate(g, plate, im) {
  const { style, text, top, foot } = plate, [, , , , back, mode] = PLATES.find((p) => p[0] === style), ink = plateInk(plate), ground = plateGround(plate), pale = parseInt(ink.slice(1, 3), 16) * .3 + parseInt(ink.slice(3, 5), 16) * .59 + parseInt(ink.slice(5, 7), 16) * .11 > 130; g.save(); g.clearRect(0, 0, W, H); back(g, ground, ink);
  if (style === 'picture' && im) { const k = Math.max(W / im.width, H / im.height); g.imageSmoothingQuality = 'high'; g.drawImage(im, W / 2 - im.width * k / 2, H / 2 - im.height * k / 2, im.width * k, im.height * k); }
  const line = (s, y, size, most, { colour = ink, deep = 0, weight = 700, gap = 0 } = {}) => {
    if (!s.trim()) return; g.font = `${weight} ${size}px ${FACE}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; try { g.letterSpacing = gap + 'px'; } catch { /* older browsers */ } const w = g.measureText(s).width, k = Math.min(1, most / w); g.save(); g.translate(W / 2 + gap * k / 2, y); g.scale(k, 1);
    if (mode === 'glow') { g.shadowColor = colour; g.shadowBlur = size * .16; g.fillStyle = colour; g.fillText(s, 0, 0); g.shadowBlur = size * .05; g.fillStyle = mixed(colour, '#ffffff', .65); g.fillText(s, 0, 0); g.restore(); return; }
    if (deep) { g.fillStyle = 'rgba(0,0,0,.42)'; g.fillText(s, deep, deep * 1.2); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText(s, -deep * .6, -deep * .7); if (style === 'picture' || !['classic', 'band', 'gold', 'checkers'].includes(style)) { g.lineJoin = 'round'; g.lineWidth = size * .055; g.strokeStyle = pale ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.75)'; g.strokeText(s, 0, 0); } } g.fillStyle = colour; g.fillText(s, 0, 0); g.restore();
  };
  const band = style === 'band'; line(top, band ? 78 : 88, 66, W * .52, { gap: 3, colour: band ? ground : ink }); line(text, 372, 316, W * .90, { deep: 5, gap: 10 }); line(foot, H - (band ? 26 : 34), 46, W * .52, { gap: 2, weight: 600, colour: band ? ground : ink });
  // the pressed edge
  g.lineWidth = 7; g.strokeStyle = band ? 'rgba(0,0,0,.35)' : mode === 'glow' ? ink : ink + (pale ? 'cc' : 'dd'); const r = 46, m = 15; g.beginPath(); g.roundRect(m, m, W - 2 * m, H - 2 * m, r); g.stroke(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.roundRect(m + 6, m + 6, W - 2 * m - 12, H - 2 * m - 12, r - 6); g.stroke(); g.restore();
}
export const plateCanvas = (w = W) => { const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * H / W); return c; };
/** A small picture of a plate for a button. */
export function plateCard(c, plate, im) { const big = plateCard.big ??= plateCanvas(); drawPlate(big.getContext('2d'), plate, im); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.clearRect(0, 0, c.width, c.height); g.save(); g.beginPath(); g.roundRect(0, 0, c.width, c.height, c.width * .05); g.clip(); g.drawImage(big, 0, 0, c.width, c.height); g.restore(); }

/** The plates on one vehicle, front and rear. */
export class Plates {
  constructor(view) { this.view = view; this.list = []; view.body.traverse((o) => { if (o.isMesh && /^tag_/.test(o.material.name)) this.list.push({ o, m: o.material }); }); this.key = ''; }
  /** The middle of each plate and the way it faces, in the car's own frame. */
  spots() {
    const inv = this.view.body.matrixWorld.clone().invert(); return this.spotted ??= this.list.map(({ o }) => { o.updateWorldMatrix(true, false); const m = inv.clone().multiply(o.matrixWorld), p = o.geometry.attributes.position, box = new THREE.Box3(), v = new THREE.Vector3(), n = new THREE.Vector3(), a = o.geometry.attributes.normal; for (let i = 0; i < p.count; i++) box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m)); for (let i = 0; i < a.count; i++) n.add(v.fromBufferAttribute(a, i)); return { at: box.getCenter(v).toArray(), to: n.transformDirection(m).toArray() }; });
  }
  /** plate: as readPlate gives it. pics: where your own pictures are. */
  set(plate, pics) {
    const im = plate?.pic ? pics?.get(plate.pic) : null, key = plate ? JSON.stringify(plate) + !!im : ''; if (key === this.key) return; this.key = key; if (!this.list.length) return; if (!plate) { for (const { o, m } of this.list) o.material = m; return; }
    if (!this.mat) { const base = this.list[0].m, c = this.canvas = plateCanvas(), t = this.map = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; this.mat = base.clone(); this.mat.name = 'tag of its own'; this.mat.map = t; if (this.mat.emissiveMap) this.mat.emissiveMap = t; }
    drawPlate(this.canvas.getContext('2d'), plate, im); this.map.needsUpdate = true; for (const { o } of this.list) o.material = this.mat;
  }
  dispose() { this.map?.dispose(); this.mat?.dispose(); }
}
