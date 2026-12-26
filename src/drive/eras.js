// The same place in other times: same hills, same lake, same course of the road, but everything people built (or did not build yet) is different.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { prune } from '../prune.js';
import { carById } from './cars.js';
import { grain, loadPack, paintSigns } from './land.js';
import { poleLine } from './nature.js';
import { LOT, ROAD_HALF, WATER, clamp, mix, noise, rng, smooth } from './map.js';
import { asphalt, blacktop, canvas, speckle, worn } from './canvas.js';
import { Holograms, glazed, landed, light, neon, poster, posters, tower, traffic } from './future.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), DAY = 864e5;
/** ground, leaf, blade: tints. grow, keep: size of the trees and how many stand. show: which things of the present are there. */
export const ERAS = {
  wild: { words: 'Nobody has built a road here yet.', ground: [.86, 1.02, .84], leaf: [.82, .95, .85], blade: [.9, 1.05, .8], grow: 1.28, keep: 1, sky: [[.62, .74, .84], [.085, .235, .56]], fog: .0024, show: [] },
  west: { words: 'Dirt roads, wooden houses and not one other car.', ground: [1.55, 1.10, .74], leaf: [1.12, .98, .72], blade: [1.75, 1.15, .75], grow: .92, keep: .50, sky: [[.78, .74, .66], [.10, .25, .54]], fog: .0017, show: [] },
  fifties: { words: 'The diner is open and the road is made of concrete.', ground: [1.10, 1.02, .90], leaf: [1.02, 1, .92], blade: [1.1, 1, .9], grow: .66, keep: .72, sky: [[.66, .76, .84], [.09, .26, .58]], fog: .0014, show: [] },
  recent: { shop: true, words: 'The trees are younger and the road is worn.', ground: [1.06, 1, .92], leaf: [1, 1, .95], blade: [1.05, 1, .92], grow: .8, keep: .86, sky: [[.62, .74, .86], [.08, .23, .56]], fog: .0015, show: ['Bend signs'] },
  now: { shop: true, words: '', ground: [1, 1, 1], leaf: [1, 1, 1], blade: [1, 1, 1], grow: 1, keep: 1, sky: [[.60, .74, .88], [.075, .215, .56]], fog: .00135, show: ['Cones', 'Marker posts', 'Bend signs', 'Country signs', 'Lamp posts', 'Paving'] },
  soon: { shop: true, words: 'Flying cars, skyscrapers and holograms wherever you look.', ground: [.96, 1.06, .96], leaf: [.95, 1.06, .95], blade: [.95, 1.06, .9], grow: 1.13, keep: 1, sky: [[.58, .76, .92], [.06, .21, .60]], fog: .0012, show: [] },
  city: { shop: true, words: 'The city has reached the hills and most of the traffic is in the air.', ground: [.84, .98, 1.02], leaf: [.85, 1, 1], blade: [.85, 1, 1], grow: 1.05, keep: .62, sky: [[.66, .70, .86], [.10, .16, .50]], fog: .0016, show: [] },
  far: { shop: true, words: 'There is a ring in the sky and a city of light below it.', ground: [.50, .92, 1.75], leaf: [.62, 1.02, 2.1], blade: [.55, 1.05, 2.0], grow: 1.22, keep: .7, sky: [[.80, .72, .90], [.13, .14, .50]], fog: .0012, ring: 1, show: [] },
};
/** The models a time needs. The other times are made of simple shapes. */
const PACKS = { fifties: ['landtown', 'landcars'] }, ready = new Set(Object.keys(ERAS).filter((id) => !PACKS[id]));
export async function loadTime(id) { if (ready.has(id)) return; await Promise.all(PACKS[id].map(loadPack)); paintSigns(); ready.add(id); }
export const timeReady = (id) => ready.has(id);
const near = (ms, today) => Math.abs(ms - today) < 1.5 * DAY;
/** Which version of the world belongs to a date. today: the real date. Any other day than today is another time. */
export function eraOf(ms, today) {
  const y = new Date(ms).getUTCFullYear(); if (near(ms, today)) return 'now';
  if (ms > today) return y < 2061 ? 'soon' : y < 2200 ? 'city' : 'far';
  return y < 1700 ? 'wild' : y < 1920 ? 'west' : y < 1970 ? 'fifties' : 'recent';
}
/** How the trees stand in that year: small in the recent past, a little taller in the years to come. */
export function growth(era, ms, today) {
  const E = ERAS[era], years = (ms - today) / (365.25 * DAY); if (era === 'recent') return mix(1, .55, clamp(-years / 50, 0, 1)); if (era === 'soon') return mix(1.02, 1.22, clamp(years / 30, 0, 1)); return E.grow;
}

// ---------------------------------------------------------------- painted surfaces
const M_ = 1024 / (2 * ROAD_HALF);
function track(g, w, h, r, base, rut, spots) {
  g.fillStyle = base; g.fillRect(0, 0, w, h); speckle(g, w, h, r, 26000, spots, 3.2);
  for (const x of [3.2, 4.6, 5.6, 6.9]) for (let k = 0; k < 3; k++) { const c = x + (r() - .5) * .3, a = g.createLinearGradient((c - .32) * M_, 0, (c + .32) * M_, 0); a.addColorStop(0, 'rgba(0,0,0,0)'); a.addColorStop(.5, rut); a.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = a; g.fillRect((c - .32) * M_, 0, .64 * M_, h); }
}
const GREEN = ['rgba(70,84,34,.55)', 'rgba(128,138,72,.45)', 'rgba(92,104,46,.6)', 'rgba(150,146,88,.30)'], EARTH = ['rgba(92,68,42,.45)', 'rgba(196,164,120,.40)', 'rgba(140,108,72,.5)', 'rgba(226,200,158,.25)'];
const grassy = (g, w, h, r, n) => { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, a = r() * 6.3, l = 5 + r() * 12; g.strokeStyle = GREEN[Math.floor(r() * 4)]; g.lineWidth = .8 + r() * 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } };
/** road, side, lot: canvases for one time. light: a second picture that glows. */
const PAINT = {
  wild: {
    road: (g, w, h, r) => { g.fillStyle = '#626b36'; g.fillRect(0, 0, w, h); grassy(g, w, h, r, 16000); for (let i = 0; i < 46; i++) { const x = w * (.5 + (r() - .5) * .26), y = r() * h, s = 40 + r() * 70; for (const q of [0, h, -h]) { const a = g.createRadialGradient(x, y + q, 0, x, y + q, s); a.addColorStop(0, 'rgba(118,98,62,.30)'); a.addColorStop(1, 'rgba(118,98,62,0)'); g.fillStyle = a; g.fillRect(x - s, y + q - s, 2 * s, 2 * s); } } grassy(g, w, h, r, 2600); },
    side: (g, w, h, r) => { g.fillStyle = '#626b36'; g.fillRect(0, 0, w, h); grassy(g, w, h, r, 1500); }, lot: (g, w, h, r) => { g.fillStyle = '#626b36'; g.fillRect(0, 0, w, h); grassy(g, w, h, r, 52000); },
  },
  west: {
    road: (g, w, h, r) => { track(g, w, h, r, '#a5845b', 'rgba(74,52,30,.16)', EARTH); for (let i = 0; i < 1500; i++) { const e = r() < .5 ? r() * r() * 80 : w - r() * r() * 80; g.strokeStyle = 'rgba(140,124,64,.6)'; g.beginPath(); const y = r() * h; g.moveTo(e, y); g.lineTo(e + (r() - .5) * 14, y - 8 - r() * 8); g.stroke(); } },
    side: (g, w, h, r) => { g.fillStyle = '#8f7a48'; g.fillRect(0, 0, w, h); speckle(g, w, h, r, 5000, EARTH, 3); }, lot: (g, w, h, r) => { g.fillStyle = '#a88860'; g.fillRect(0, 0, w, h); speckle(g, w, h, r, 90000, EARTH, 3.4); for (let i = 0; i < 60; i++) { g.strokeStyle = 'rgba(80,56,34,.16)'; g.lineWidth = 6 + r() * 5; g.beginPath(); let x = r() * w, y = r() * h, a = r() * 6.3; g.moveTo(x, y); for (let k = 0; k < 14; k++) { a += (r() - .5) * .5; x += Math.cos(a) * 60; y += Math.sin(a) * 60; g.lineTo(x, y); } g.stroke(); } },
  },
  fifties: {
    road: (g, w, h, r) => { blacktop(g, w, h, r, M_, { base: '#2d2a26', cracks: 7, tracks: [1.6, 3.4, 6.6, 8.4] }); for (const y of [.08, .58]) worn(g, r, w / 2 - .06 * M_, h * y, .12 * M_, h * .30, '#dcd9cd', .2); },
    side: (g, w, h, r) => { g.fillStyle = '#a09274'; g.fillRect(0, 0, w, h); speckle(g, w, h, r, 9000, EARTH, 3); },
    lot: (g, w, h, r) => { const m = w / (LOT.x1 - LOT.x0); blacktop(g, w, h, r, m, { base: '#2d2a26', cracks: 20 }); for (let x = -40; x < -8; x += 3.6) for (const z of [0, h - 5.4 * m]) worn(g, r, (x - LOT.x0) * m - 2.5, z, 5, 5.4 * m, '#dcd9cd', .16); },
  },
  recent: {
    road: (g, w, h, r) => { asphalt(g, w, h, r, '#7a7872'); g.strokeStyle = 'rgba(24,24,26,.62)'; for (let i = 0; i < 34; i++) { g.lineWidth = 1 + r() * 2; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 10; k++) { x += (r() - .5) * 90; y += (r() - .3) * 60; g.lineTo(x, y); } g.stroke(); } for (let i = 0; i < 2; i++) { g.fillStyle = 'rgba(46,46,50,.42)'; g.fillRect(r() * w * .8, r() * h * .8, 90 + r() * 150, 80 + r() * 160); } g.fillStyle = 'rgba(222,170,60,.72)'; g.fillRect(w / 2 - .17 * M_, 0, .10 * M_, h); g.fillRect(w / 2 + .07 * M_, 0, .10 * M_, h); g.globalCompositeOperation = 'multiply'; speckle(g, w, h, r, 9000, ['rgba(120,118,112,.7)'], 3.4); },
    side: (g, w, h, r) => { g.fillStyle = '#978b74'; g.fillRect(0, 0, w, h); speckle(g, w, h, r, 9000, EARTH, 3.2); }, lot: (g, w, h, r) => { asphalt(g, w, h, r, '#75736e'); const m = w / (LOT.x1 - LOT.x0); g.strokeStyle = 'rgba(226,222,208,.55)'; g.lineWidth = 6; for (let z = 3; z < 54; z += 3) { g.beginPath(); g.moveTo(m, z * m); g.lineTo(6.2 * m, z * m); g.stroke(); } g.strokeStyle = 'rgba(24,24,26,.5)'; for (let i = 0; i < 60; i++) { g.lineWidth = 1 + r() * 2; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 12; k++) { x += (r() - .5) * 120; y += (r() - .5) * 120; g.lineTo(x, y); } g.stroke(); } },
  },
  soon: {
    road: (g, w, h, r) => { asphalt(g, w, h, r, '#4a4e55'); g.fillStyle = 'rgba(28,30,36,.5)'; g.fillRect(0, 0, w, h); }, side: (g, w, h, r) => { g.fillStyle = '#8d9096'; g.fillRect(0, 0, w, h); speckle(g, w, h, r, 4000, ['rgba(60,64,70,.4)', 'rgba(220,224,228,.4)'], 2); }, lot: (g, w, h, r) => { asphalt(g, w, h, r, '#4b4f56'); },
    light: (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#46e0ff'; g.fillRect(.30 * M_, 0, .10 * M_, h); g.fillRect(w - .40 * M_, 0, .10 * M_, h); g.fillStyle = '#e9fbff'; g.fillRect(w / 2 - .05 * M_, h * .1, .1 * M_, h * .30); g.fillRect(w / 2 - .05 * M_, h * .6, .1 * M_, h * .30); }, lotLight: (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const m = w / (LOT.x1 - LOT.x0); g.strokeStyle = '#43dcff'; g.lineWidth = 5; for (let z = 4; z < 50; z += 5.6) g.strokeRect(1.4 * m, z * m, 6 * m, 3.4 * m); },
  },
  city: {
    road: (g, w, h, r) => { asphalt(g, w, h, r, '#3a3d46'); g.strokeStyle = 'rgba(130,140,160,.16)'; g.lineWidth = 2; const s = 64; for (let y = 0; y <= h; y += s) for (let x = 0; x <= w; x += s) g.strokeRect(x + (y / s % 2) * s / 2, y, s, s); }, side: (g, w, h) => { g.fillStyle = '#6d727e'; g.fillRect(0, 0, w, h); g.fillStyle = '#7f8592'; for (let y = 0; y < h; y += 64) g.fillRect(4, y + 4, w - 8, 56); }, lot: (g, w, h) => { g.fillStyle = '#565b66'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(170,180,200,.25)'; g.lineWidth = 3; for (let y = 0; y < h; y += 96) for (let x = 0; x < w; x += 96) g.strokeRect(x, y, 96, 96); },
    light: (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff3fb4'; g.fillRect(.24 * M_, 0, .13 * M_, h); g.fillStyle = '#38d6ff'; g.fillRect(w - .37 * M_, 0, .13 * M_, h); g.fillStyle = '#f4f8ff'; for (let k = 0; k < 4; k++) { g.beginPath(); const y = h * (k + .5) / 4; g.moveTo(w / 2 - 18, y + 26); g.lineTo(w / 2, y); g.lineTo(w / 2 + 18, y + 26); g.lineTo(w / 2 + 18, y + 38); g.lineTo(w / 2, y + 12); g.lineTo(w / 2 - 18, y + 38); g.fill(); } }, lotLight: (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ff4fbb'; g.lineWidth = 7; g.beginPath(); g.arc(w * .36, h / 2, w * .24, 0, 7); g.stroke(); g.strokeStyle = '#3fd8ff'; g.beginPath(); g.arc(w * .36, h / 2, w * .19, 0, 7); g.stroke(); },
  },
  far: {
    road: (g, w, h) => { g.fillStyle = '#c9ced8'; g.fillRect(0, 0, w, h); const a = g.createLinearGradient(0, 0, w, 0); a.addColorStop(0, 'rgba(140,150,180,.5)'); a.addColorStop(.5, 'rgba(255,255,255,.2)'); a.addColorStop(1, 'rgba(140,150,180,.5)'); g.fillStyle = a; g.fillRect(0, 0, w, h); }, side: (g, w, h) => { g.fillStyle = '#aab2c4'; g.fillRect(0, 0, w, h); }, lot: (g, w, h) => { g.fillStyle = '#c4cad6'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,130,160,.4)'; g.lineWidth = 4; for (let k = 1; k < 9; k++) { g.beginPath(); g.arc(w * .4, h / 2, k * 110, 0, 7); g.stroke(); } },
    light: (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (const x of [.5, 2 * ROAD_HALF - .5]) { const a = g.createLinearGradient((x - .4) * M_, 0, (x + .4) * M_, 0); a.addColorStop(0, 'rgba(60,255,214,0)'); a.addColorStop(.5, 'rgba(120,255,226,1)'); a.addColorStop(1, 'rgba(60,255,214,0)'); g.fillStyle = a; g.fillRect((x - .4) * M_, 0, .8 * M_, h); } }, lotLight: (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7dffe0'; g.lineWidth = 8; for (const k of [2, 5]) { g.beginPath(); g.arc(w * .4, h / 2, k * 110, 0, 7); g.stroke(); } },
  },
};
const planks = () => canvas(512, 512, (g, w, h) => { const r = rng(61); for (let i = 0; i < 16; i++) { const v = 200 + r() * 50 | 0; g.fillStyle = `rgb(${v},${v - 5},${v - 14})`; g.fillRect(0, i * 32, w, 32); g.fillStyle = 'rgba(40,30,20,.55)'; g.fillRect(0, i * 32, w, 2); g.strokeStyle = 'rgba(60,44,30,.16)'; for (let k = 0; k < 9; k++) { g.beginPath(); const y = i * 32 + 4 + r() * 26; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + r() * 5 - 2, w * .6, y + r() * 5 - 2, w, y); g.stroke(); } g.fillStyle = 'rgba(40,30,20,.5)'; g.fillRect(r() * w, i * 32, 2, 32); } });
const facade = (lit) => canvas(256, 256, (g, w, h) => { const r = rng(lit ? 90 : 90); g.fillStyle = lit ? '#000' : '#aab3c0'; g.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const on = r() < .46, v = r(), warm = r() < .6; if (lit) { if (!on) continue; g.fillStyle = warm ? `rgba(255,${205 + v * 30 | 0},${140 + v * 40 | 0},${.5 + v * .5})` : `rgba(${150 + v * 40 | 0},220,255,${.5 + v * .5})`; } else g.fillStyle = `rgb(${52 + v * 14 | 0},${74 + v * 16 | 0},${98 + v * 18 | 0})`; g.fillRect(i * 32 + 1.5, j * 32 + 6, 29, 21); } });
/** All signs of one time on one picture, a row each: [text, background, letters, font]. */
function signs(list) {
  return canvas(1024, 128 * list.length, (g) => list.forEach(([text, back, ink, font = '700 84px Georgia, serif'], i) => { g.save(); g.translate(0, i * 128); g.beginPath(); g.rect(0, 0, 1024, 128); g.clip(); g.fillStyle = back; g.fillRect(0, 0, 1024, 128); g.strokeStyle = ink; g.lineWidth = 6; g.strokeRect(9, 9, 1006, 110); g.fillStyle = ink; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 512, 68, 960); g.restore(); }), false);
}

// ---------------------------------------------------------------- building blocks
class Kit {
  constructor(map) { this.map = map; this.m = new THREE.Matrix4(); this.parts = {}; this.models = {}; this.boxes = []; this.slabs = []; this.solids = []; this.clear = []; this.rows = 1; }
  /** Everything after this is placed here: x, z, turned by a, on the ground. Local +Z is the front. */
  at(x, z, a = 0, y = this.map.terrain(x, z)) { this.m.makeRotationY(a).setPosition(x, y, z); this.x = x; this.z = z; this.a = a; this.y = y; return this; }
  /** Where a point of this place is in the world. */
  spot(x, z) { return V(x, 0, z).applyMatrix4(this.m); }
  /** One of the models, here. */
  model(id, more = {}) { (this.models[id] ??= []).push({ x: this.x, y: this.y, z: this.z, a: this.a, s: 1, ...more }); return this; }
  /** The same a little further, in this place's own frame. y: null puts it on the ground there. */
  beside(id, x, z, turn = 0, y = null, more = {}) { const p = this.spot(x, z); (this.models[id] ??= []).push({ x: p.x, y: y === null ? this.map.height(p.x, p.z) : this.y + y, z: p.z, a: this.a + turn, s: 1, ...more }); return p; }
  /** A pavement on the same height as the car park, that nothing grows on. */
  pave(x0, x1, z0, z1, mat, colour) { this.m.identity(); const g = new THREE.BoxGeometry(x1 - x0, 1, z1 - z0).translate((x0 + x1) / 2, -.5, (z0 + z1) / 2); this.put(g, colour, mat); this.slabs.push([x0, x1, z0, z1]); this.boxes.push([x0 - .1, x1 + .1, z0 - .1, z1 + .1]); return this; }
  /** Something small and round to bump into, in this place's frame. */
  post(x, z, r, top) { const p = this.spot(x, z); this.solids.push([p.x, p.z, r, this.y + top]); return this; }
  /** A wall you can walk along: many small circles from one point to another, in this place's frame. */
  wall(x0, z0, x1, z1, r, top) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (r * 1.3))); for (let i = 0; i <= n; i++) this.post(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, r, top); return this; }
  put(g, colour, mat = 'matte') {
    g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, c = new THREE.Color(colour), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); g.applyMatrix4(this.m); (this.parts[mat] ??= []).push(g); return this;
  }
  /** x, z: middle. y: underside. Pictures on it repeat by the metre. */
  box(w, h, d, x, y, z, colour, mat, turn = 0, per = 4) {
    const g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv, S = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) { const s = S[i >> 2]; u.setXY(i, u.getX(i) * s[0] / per, u.getY(i) * s[1] / per); } if (turn) g.rotateX(turn); g.translate(x, y + h / 2, z); return this.put(g, colour, mat);
  }
  rod(r0, r1, h, x, y, z, colour, mat, n = 10) { return this.put(new THREE.CylinderGeometry(r1, r0, h, n).translate(x, y + h / 2, z), colour, mat); }
  beam(a, b, t, colour, mat) { const l = a.distanceTo(b), g = new THREE.BoxGeometry(t, t, l).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), b.clone().sub(a).normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return this.put(g, colour, mat); }
  /** A gabled roof, ridge along x. */
  roof(w, h, d, x, y, z, colour, mat) { const s = new THREE.Shape([[-d / 2, 0], [d / 2, 0], [d / 2, .12], [0, h], [-d / 2, .12]].map(([a, b]) => new THREE.Vector2(a, b))); return this.put(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2).translate(x, y, z), colour, mat); }
  plate(row, w, h, x, y, z, mat = 'signs', turn = 0) { const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setY(i, 1 - (row + 1 - u.getY(i)) / this.rows); if (turn) g.rotateY(turn); return this.put(g.translate(x, y, z), '#ffffff', mat); }
  /** A side view, stretched to a width. Points: [forward, up]. */
  profile(points, width, colour, mat, bevel = .06) { const s = new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b))); return this.put(new THREE.ExtrudeGeometry(s, { depth: width - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -(width - 2 * bevel) / 2).rotateY(-Math.PI / 2), colour, mat); }
  /** Something a car bumps into: a box as a row of circles. */
  solid(w, d, top, x = 0, z = 0) { const r = Math.min(w, d, 16) / 2, n = Math.max(1, Math.ceil(w / r / 1.5)), m = Math.max(1, Math.ceil(d / r / 1.5)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = V(x + (n > 1 ? (i / (n - 1) - .5) * (w - 2 * r) : 0), 0, z + (m > 1 ? (j / (m - 1) - .5) * (d - 2 * r) : 0)).applyMatrix4(this.m); this.solids.push([p.x, p.z, r, this.y + top]); } const q = Math.min(w, d) * .16; if (q > .5) for (const a of [-1, 1]) for (const b of [-1, 1]) { const p = V(x + a * (w / 2 - q), 0, z + b * (d / 2 - q)).applyMatrix4(this.m); this.solids.push([p.x, p.z, q, this.y + top]); } const c = V(x, 0, z).applyMatrix4(this.m); this.clear.push([c.x, c.z, Math.hypot(w, d) / 2 + 2.6]); return this; }
}
/** Level places beside the road, away from the water, the car park and other parts of the road. */
function sites(map, r, n, off, room, taken = [], uneven = 1.1 + room * .10) {
  const out = []; for (let t = 0; t < 6000 && out.length < n; t++) {
    const k = Math.floor(r() * map.count), p = map.road[k], d = map.direction(k), s = r() < .5 ? -1 : 1, o = off[0] + r() * (off[1] - off[0]), x = p.x + d.z * o * s, z = p.z - d.x * o * s; if (map.lotDistance(x, z) < room + 22 || [...out, ...taken].some((q) => Math.hypot(q.x - x, q.z - z) < q.room + room + 5)) continue;
    let lo = 1e9, hi = -1e9, ok = true; for (let i = 0; i < 9 && ok; i++) { const a = i * .785, e = i === 8 ? 0 : room, u = x + Math.cos(a) * e, v = z + Math.sin(a) * e, y = map.terrain(u, v); lo = Math.min(lo, y); hi = Math.max(hi, y); if (map.roadDistance(u, v) < 7.4 || y < WATER + 1) ok = false; } if (!ok || hi - lo > uneven) continue; out.push({ x, z, y: (lo + hi) / 2, low: lo, a: Math.atan2(p.x - x, p.z - z), room });
  } return out;
}
/** Points along the road at a distance from its middle. */
const along = (map, i, o) => { const p = map.road[i % map.count], d = map.direction(i % map.count), x = p.x + d.z * o, z = p.z - d.x * o; return { x, z, a: Math.atan2(d.x, d.z), d }; };
function poles(k, group, gap, o, arms, colour) {
  const map = k.map, line = []; let last = null; for (let i = 0; i < map.count; i += gap) {
    const q = along(map, i, o); if (map.lotDistance(q.x, q.z) < 2 || map.terrain(q.x, q.z) < WATER + .3) { last = null; continue; }
    k.at(q.x, q.z, q.a).rod(.15, .11, 8, 0, -.6, 0, colour, 'wood', 8); const tips = []; for (let n = 0; n < arms; n++) { k.box(2.1, .12, .10, 0, 6.9 - n * .55, .1, colour, 'wood'); for (const e of [-.92, -.35, .35, .92]) { k.rod(.045, .03, .14, e, 7.02 - n * .55, .1, '#d8e2dc', 'metal', 6); tips.push(V(e, 7.15 - n * .55, .1).applyMatrix4(k.m)); } } k.solids.push([q.x, q.z, .17, k.y + 7.6]);
    if (last && last[0].distanceTo(tips[0]) < gap * 2.2) tips.forEach((b, n) => { const a = last[n], sag = (t) => a.clone().lerp(b, t).add(V(0, -.75 * 4 * t * (1 - t), 0)); for (let s = 0; s < 7; s++) line.push(sag(s / 7), sag((s + 1) / 7)); }); last = tips;
  }
  const wires = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(line), new THREE.LineBasicMaterial({ color: '#23211f', transparent: true, opacity: .75 })); wires.name = 'Wires'; group.add(wires);
}
function fence(k, from, to, o, colour, rails = 2) { const map = k.map; let last = null; for (let i = from; i < to; i += 2) { const q = along(map, i, o), y = map.terrain(q.x, q.z); if (map.lotDistance(q.x, q.z) < 14 || y < WATER + .4 || k.clear.some(([x, z, r]) => Math.hypot(x - q.x, z - q.z) < r)) { last = null; continue; } const p = V(q.x, y, q.z); k.m.identity(); k.box(.13, 1.25, .13, p.x, p.y - .15, p.z, colour, 'wood'); if (last) for (let n = 0; n < rails; n++) k.beam(last.clone().setY(last.y + .45 + n * .42), p.clone().setY(p.y + .45 + n * .42), .085, colour, 'wood'); last = p; } }

const BODY = {
  fifties: { body: [[-2.55, .42], [-2.62, .98], [-2.3, 1.06], [-1.3, .98], [.95, .98], [2.2, .90], [2.5, .74], [2.52, .42], [1.95, .34], [-1.9, .34]], top: [[-1.45, .98], [-1.05, 1.46], [.10, 1.50], [.80, .98]], width: 1.86, wheel: .35, base: 1.5 },
  eighties: { body: [[-2.2, .36], [-2.24, .92], [-1.2, .95], [.85, .90], [2.05, .78], [2.16, .40], [1.9, .28], [-1.9, .28]], top: [[-1.75, .93], [-1.35, 1.36], [.05, 1.38], [.80, .90]], width: 1.68, wheel: .30, base: 1.3 },
};
function parked(k, kind, x, z, a, colour, top) {
  const B = BODY[kind]; k.at(x, z, a, k.map.height(x, z)); k.profile(B.body, B.width, colour, 'paint', .10); k.profile(B.top, B.width * .84, '#18202a', 'glass', .10); k.box(B.width * .72, .06, Math.abs(B.top[2][0] - B.top[1][0]) * .95, 0, B.top[2][1] + .055, (B.top[2][0] + B.top[1][0]) / 2, top ?? colour, 'paint');
  for (const s of [-1, 1]) for (const e of [-1, 1]) { k.put(new THREE.CylinderGeometry(B.wheel, B.wheel, .20, 18).rotateZ(Math.PI / 2).translate(s * (B.width / 2 - .10), B.wheel, e * B.base), '#141416'); k.put(new THREE.CylinderGeometry(B.wheel * .55, B.wheel * .55, .215, 14).rotateZ(Math.PI / 2).translate(s * (B.width / 2 - .10), B.wheel, e * B.base), '#c9ccd0', 'metal'); }
  const f = B.body.at(-3)[0], b = B.body[0][0]; if (kind !== 'pod') for (const [e, y] of [[f + .10, .42], [b - .12, .42]]) k.box(B.width * .98, .14, .12, 0, y, e, kind === 'fifties' ? '#dfe3e6' : '#2a2c30', 'metal'); for (const s of [-1, 1]) { k.put(new THREE.CylinderGeometry(.095, .095, .06, 14).rotateX(Math.PI / 2).translate(s * B.width * .37, .70, f + (kind === 'pod' ? -.10 : .05)), '#f7f4e6', 'metal'); k.box(.20, .10, .05, s * B.width * .37, .72, b - .10, '#a3121a'); }
  k.solid(1.7, 4.6, 1.5);
}
function house(k, s, wall, top, porch = true) {
  k.at(s.x, s.z, s.a, s.y); const w = 9, d = 7, h = 3.1; k.box(w + .3, 2.4, d + .3, 0, -2.1, 0, '#8c8478'); k.box(w, h, d, 0, .3, 0, wall, 'wood'); k.roof(w + 1, 2.5, d + 1.1, 0, h + .3, 0, top); k.box(.8, 1.7, .8, -2.6, h + 1.4, -1, '#8a5140'); k.box(1.05, 2.1, .08, .2, .3, d / 2 + .02, '#5a3a2a'); for (const x of [-2.8, 3]) { k.box(1.5, 1.2, .06, x, 1.3, d / 2 + .02, '#f4f1e6'); k.box(1.28, .98, .08, x, 1.41, d / 2 + .02, '#ffd98a', 'window'); } for (const e of [-1, 1]) for (const z of [-1.7, 1.7]) k.box(.08, 1.1, 1.2, e * (w / 2 + .02), 1.35, z, '#ffd98a', 'window');
  if (porch) { k.box(w - 1, .14, 2.2, 0, 2.75, d / 2 + 1.05, top); k.box(w - 1, .5, 2.2, 0, -.12, d / 2 + 1.05, '#a99c86', 'wood'); for (const x of [-3.8, -1.3, 1.6, 3.8]) k.box(.14, 2.4, .14, x, .36, d / 2 + 2, '#efe9da', 'wood'); } k.solid(w, d + (porch ? 2 : 0), h + 2.6, 0, porch ? 1 : 0);
}

// ---------------------------------------------------------------- what stands there
const BUILD = {
  wild(k, group, r, E) {
    // a ring of standing stones where the car park will be one day, a few huts by the lake, boulders
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, x = -33 + Math.cos(a) * 8, z = 1 + Math.sin(a) * 8, h = 2.6 + r() * 1.3; k.at(x, z, -a + (r() - .5) * .3, 0).put(new THREE.CylinderGeometry(.42, .72, h, 6, 3).scale(1.25, 1, .62).rotateZ((r() - .5) * .14).translate(0, h / 2 - .2, 0), i % 2 ? '#8d8a80' : '#7c7a72', 'stone'); k.solid(1.4, 1, h); }
    k.at(-33, 1, .4, 0).put(new THREE.CylinderGeometry(1.3, 1.5, .7, 9).scale(1.4, 1, .8).translate(0, .3, 0), '#86837a', 'stone').solid(3, 2, .8);
    for (const s of sites(k.map, r, 5, [16, 34], 4.5)) { k.at(s.x, s.z, s.a, s.y); k.rod(2.7, 2.6, 2.4, 0, -.7, 0, '#8a7350', 'matte', 18); k.put(new THREE.ConeGeometry(3.7, 3.3, 20, 1, true).translate(0, 3.2, 0), '#a08a55'); k.put(new THREE.ConeGeometry(3.55, 3.2, 20, 1, true).scale(-1, 1, 1).translate(0, 3.15, 0), '#4a3f28'); k.box(1, 1.6, .4, 0, -.2, 2.6, '#1c1712'); k.solid(5.4, 5.4, 4.6); }
    for (let i = 0; i < 1600 && E.rocks.length < 150; i++) { const x = k.map.x0 + 60 + r() * 780, z = k.map.z0 + 60 + r() * 780; if (k.map.roadDistance(x, z) < 8.5 || k.map.lotDistance(x, z) < 1 || k.map.terrain(x, z) < WATER + .3) continue; const s = .5 + r() * r() * 2.4; E.rocks.push(1); k.at(x, z, r() * 6).put(new THREE.DodecahedronGeometry(s, 0).scale(1.3, .72, 1).translate(0, s * .25, 0), r() < .5 ? '#7f7c72' : '#8f8b7d', 'stone'); k.solids.push([x, z, s, k.y + s]); }
    E.forest = 380;
  },
  west(k, group, r, E) {
    k.rows = 10; E.signs = [['SALOON', '#6e2a1c', '#f0dca8'], ['HOTEL', '#e8dcc0', '#3a2a1c'], ['GENERAL STORE', '#2e4a3a', '#f0e2b8'], ['BANK', '#d9c9a0', '#2a2018'], ['BLACKSMITH', '#4a3828', '#f0dca8'], ['STABLE', '#7a5a38', '#fff0cc'], ['SHERIFF', '#e6d8b4', '#7a1f16'], ['BARBER', '#f2ead6', '#1f3a66'], ['TELEGRAPH', '#33404a', '#f2e8c8'], ['ASSAY OFFICE', '#c9b48a', '#2c2016']];
    const store = (x, z, a, w, h, wall, row, two) => { k.at(x, z, a); const d = 8; k.box(w - .4, h + .8, d, 0, -.8, -d / 2, wall, 'wood'); k.roof(w - .3, 1.6, d, 0, h, -d / 2, '#5d4a38', 'wood'); k.box(w, h + 2.1, .22, 0, -.6, 0, wall, 'wood'); k.box(w + .3, .22, .5, 0, h + 1.5, .05, '#efe2c4', 'wood'); k.plate(row, w * .8, .98, 0, h + .86, .125); k.box(w, .30, 2.4, 0, -.12, 1.25, '#8a7050', 'wood'); k.box(w, .12, 2.6, 0, 2.95, 1.3, '#6f5a42', 'wood'); for (let i = 0; i <= 4; i++) k.box(.14, 2.8, .14, -w / 2 + .15 + i * (w - .3) / 4, .18, 2.4, '#7a6248', 'wood');
      k.box(1.1, 2.2, .1, 0, .18, .12, '#3b271a', 'wood'); for (const e of [-1, 1]) { k.box(1.5, 1.35, .1, e * w * .30, 1.05, .10, '#f0e4c8', 'wood'); k.box(1.26, 1.12, .12, e * w * .30, 1.165, .10, '#ffcf7a', 'window'); if (two) { k.box(1.2, 1.4, .1, e * w * .30, 3.7, .10, '#f0e4c8', 'wood'); k.box(.98, 1.18, .12, e * w * .30, 3.81, .10, '#ffcf7a', 'window'); } } k.solid(w, d + 2, h + 2, 0, -d / 2 + 1); k.beam(V(-w * .3, .95, 3.6), V(w * .3, .95, 3.6), .10, '#6b543c', 'wood'); for (const e of [-1, 1]) k.box(.12, 1.2, .12, e * w * .3, -.2, 3.6, '#6b543c', 'wood'); };
    const E_ = Math.PI / 2, W = [['#9b7650', 5.2, 1], ['#b7a07a', 3.6], ['#8c6a48', 3.9], ['#c4b08c', 5.4, 1], ['#7d6448', 3.4]]; [-21, -10.4, .2, 10.8, 21.4].forEach((z, i) => store(-46.6, z, E_, 9.6, W[i][1], W[i][0], [4, 2, 0, 1, 6][i], W[i][2])); [-37, -26.6, -16.2].forEach((x, i) => { store(x, -29.4, 0, 9.4, W[(i + 1) % 5][1], W[(i + 2) % 5][0], [3, 7, 8][i], W[(i + 1) % 5][2]); store(x, 29.4, Math.PI, 9.4, W[(i + 3) % 5][1], W[(i + 4) % 5][0], [5, 9, 2][i], W[(i + 3) % 5][2]); });
    // water tower and wind pump
    k.at(-52.5, 33); for (const [x, z] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) k.beam(V(x * 1.25, -.5, z * 1.25), V(x, 6.2, z), .22, '#6b543c', 'wood'); k.rod(2.3, 2.3, 3, 0, 6.2, 0, '#8d6f4c', 'wood', 20); k.put(new THREE.ConeGeometry(2.6, 1.2, 20).translate(0, 9.8, 0), '#54432f'); k.solid(4, 4, 10);
    const barrel = (x, z) => { k.at(x, z, 0, 0); k.rod(.27, .33, .45, 0, 0, 0, '#7a5534', 'wood', 14); k.rod(.33, .27, .45, 0, .45, 0, '#7a5534', 'wood', 14); k.put(new THREE.TorusGeometry(.325, .015, 6, 20).rotateX(E_).translate(0, .45, 0), '#3a3a3c', 'metal'); k.solids.push([x, z, .34, 1]); }; for (const [x, z] of [[-41.6, -5], [-41.4, -4.2], [-41.7, 15.6], [-31.6, -24.4], [-32.4, -24.6], [-21.5, 24.4]]) barrel(x, z);
    // covered wagons
    for (const [x, z, a] of [[-36, 14, .5], [-34, -14, 2.3]]) { k.at(x, z, a, 0); k.box(1.5, .7, 3.6, 0, .9, 0, '#7d5c3a', 'wood'); k.put(new THREE.CylinderGeometry(1.0, 1.0, 3.7, 18, 1, true, -E_, Math.PI).rotateX(-E_).translate(0, 1.55, 0), '#e9e0c8', 'cloth'); for (const s of [-1, 1]) for (const [e, q] of [[1.25, .52], [-1.2, .66]]) { k.put(new THREE.TorusGeometry(q, .05, 8, 26).rotateY(E_).translate(s * .92, q, e), '#4d3824', 'wood'); for (let i = 0; i < 6; i++) k.put(new THREE.BoxGeometry(.045, 2 * q, .045).rotateX(i * Math.PI / 6).translate(s * .92, q, e), '#5e4630', 'wood'); } k.beam(V(0, .7, 1.8), V(0, .35, 4.2), .1, '#5e4630', 'wood'); k.solid(2, 4, 2.6); }
    const farms = sites(k.map, r, 6, [18, 30], 9); farms.forEach((s, i) => { if (i % 2) house(k, s, '#b89a72', '#5b4632'); else { k.at(s.x, s.z, s.a, s.y); k.box(10, 6.4, 8, 0, -1.6, 0, '#8e3b28', 'wood'); k.roof(10.6, 3.2, 9, 0, 4.8, 0, '#54453a', 'wood'); k.box(3.2, 3.4, .12, 0, .1, 4.02, '#efe6d2', 'wood'); k.box(2.9, 3.1, .16, 0, .15, 4.02, '#7a3022', 'wood'); k.solid(10, 8, 8); } });
    for (const s of sites(k.map, r, 9, [11, 22], 2.4, farms)) { k.at(s.x, s.z, r() * 6, s.y); for (const x of [-.8, .8]) k.put(new THREE.CylinderGeometry(.72, .72, 1.3, 18).rotateZ(E_).translate(x, .62, 0), '#c9a85a'); k.solid(3, 1.5, 1.4); }
    poles(k, group, 22, 9.2, 1, '#6b543c'); for (const [a, b, o] of [[.08, .24, -8.6], [.34, .47, -8.4], [.55, .70, -8.8], [.76, .90, -8.4]]) fence(k, Math.floor(a * k.map.count), Math.floor(b * k.map.count), o, '#85694a');
    // the wind pump turns
    { const s = sites(k.map, r, 1, [14, 26], 3, farms)[0]; if (s) { k.at(s.x, s.z, s.a, s.y); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.beam(V(x * 1.2, -.5, z * 1.2), V(x * .15, 8.4, z * .15), .10, '#8b8f92', 'metal'); k.solid(2.6, 2.6, 9); const blades = []; for (let i = 0; i < 14; i++) blades.push(new THREE.BoxGeometry(.26, 1.25, .03).rotateY(.5).translate(0, .95, 0).rotateZ(i / 14 * 6.283)); const w = new THREE.Mesh(mergeGeometries(blades), new THREE.MeshStandardMaterial({ color: '#c8ccce', roughness: .5, metalness: .5 })); w.position.copy(V(0, 8.5, .35).applyMatrix4(k.m)); w.rotation.order = 'YXZ'; w.rotation.y = s.a; w.castShadow = true; group.add(w); E.moving.push((dt) => { w.rotation.z += dt * 1.9; }); } }
  },
  fifties: fifties,
  recent(k, group, r, E) { town(k, group, r, E, true); },
  soon(k, group, r, E) {
    k.rows = 6; const S = '700 80px system-ui, sans-serif'; E.signs = [['CHARGE 100% IN 4 MIN', '#0e2230', '#6ff0ff', '600 76px system-ui, sans-serif'], ['LAKE CITY', '#06222c', '#eafcff', S], ['SKY LANES ABOVE', '#06222c', '#52e4ff', S], ['ROAD LANE FREE', '#04200f', '#7dffa8', S], ['LANDING ON THE RIGHT', '#2a1a02', '#ffd27a', S], ['WELCOME', '#12021c', '#ff9ad8', S]]; const H = new Holograms(E, group);
    // charging hall with a roof of solar panels
    k.at(-38, 0, Math.PI / 2, 0); for (const x of [-18, -6, 6, 18]) { k.rod(.16, .12, 4.4, x, 0, -1.5, '#e8ecef', 'metal'); k.beam(V(x, 4.2, -1.5), V(x, 4.9, 2.4), .16, '#e8ecef', 'metal'); k.solids.push([-38 - 1.5, -x, .2, 5]); } k.box(42, .14, 7.6, 0, 4.7, .2, '#eef1f3', 'metal', -.12); k.box(41.4, .05, 7.2, 0, 4.86, .2, '#14264a', 'glass', -.12); k.box(41.6, .05, .08, 0, 4.36, 3.98, '#52e4ff', 'glow'); k.plate(0, 8, 1, 0, 3.75, 3.6, 'light'); for (let i = 0; i < 8; i++) { const x = -17 + i * 4.85; k.box(.36, 1.5, .26, x, 0, -1.9, '#dfe5ea', 'metal'); k.box(.26, .34, .03, x, 1.02, -1.755, '#58ecff', 'glow'); }
    [[-17.2, '#e9edf0'], [-6.6, '#2f6f8f'], [3.4, '#c9ced4'], [13.6, '#b8232f']].forEach(([z, c]) => landed(k, -37.4, z, Math.PI / 2, c));
    H.giant(k, -70, 0, 26, '#58dcff'); H.whale(1, 24, '#6fc8ff'); gantries(k, 74, [[1, 2], [3, 4], [5, 1]]);
    const close = towers(k, r, 15, [26, 60]), homes = sites(k.map, rng(512), 5, [18, 30], 8.5, close); homes.forEach((s, i) => { k.at(s.x, s.z, s.a, s.y); k.box(11, 5, 7, 0, -1.9, 0, '#eceff1'); k.box(9.6, 2.3, .1, 0, .4, 3.5, '#17303c', 'glass'); k.box(8, 3, 6, i % 2 ? 1.5 : -1.5, 3.1, -.4, '#c08a5a', 'wood'); k.box(6.6, 1.9, .1, i % 2 ? 1.5 : -1.5, 3.6, 2.62, '#ffe0a0', 'window'); k.box(7.6, .06, 5.6, i % 2 ? 1.5 : -1.5, 6.14, -.4, '#14264a', 'glass', -.05); k.box(10, .05, .06, 0, 2.95, 3.56, '#8df0ff', 'glow'); k.solid(11, 7, 6.2); });
    mill(k, group, r, E, 9); skyline(k, r, 105, [0, 6.2832], [50, 170], E); pads(k, [[-25, -20, 1.57], [-25, 20, 1.57]], E); E.air = [{ n: 16, high: 11.5, v: 21, o: -3.2 }, { n: 16, high: 13.5, v: -21, o: 3.2 }, { n: 18, high: 27, v: 30, o: -7 }, { n: 18, high: 31, v: -30, o: 7 }, { n: 22, high: 84, v: 40, R: 212 }, { n: 22, high: 104, v: -44, R: 238 }];
  },
  city(k, group, r, E) {
    k.rows = 6; const S = '700 80px system-ui, sans-serif'; E.signs = [['ORBIT  FROM GATE 4', '#021a24', '#5fe8ff', S], ['LANE 7 CLEAR', '#0a0f2a', '#b9c6ff', S], ['夜  NIGHT MARKET  夜', '#1c0a02', '#ffb347', S], ['LAKE PARK', '#04200f', '#7dffa8', S], ['SKYLINE', '#12021c', '#ff66cc', S], ['GROUND ROAD  OLD CARS ONLY', '#1a1a02', '#ffe27a', '700 66px system-ui, sans-serif']]; const H = new Holograms(E, group);
    rail(k, group, E, 14.5, 9.5); H.giant(k, -70, 0, 32, '#ff6ad0'); H.whale(1.15, 34, '#7f9bff'); gantries(k, 58, [[4, 5], [1, 0], [3, 2]]); towers(k, r, 27, [36, 92]); skyline(k, r, 165, [0, 6.2832], [80, 250], E);
    landed(k, -20, -21, 0, '#d9dde4'); landed(k, -26.5, -21, 0, '#8b2f6b'); landed(k, -33, 21, Math.PI, '#2f7f8f'); landed(k, -39, 21, Math.PI, '#e0a52c');
    k.at(-29.9, 0, 0, 0); k.rod(1.6, 1.2, .5, 0, 0, 0, '#8b93a4', 'metal', 24); k.rod(1.0, 1.0, .06, 0, .5, 0, '#7fe9ff', 'glow', 24); k.solid(2.6, 2.6, 8); H.globe(k, -29.9, 0, 6.4, 3.1, '#5fe8ff');
    pads(k, [[-38, -19, 1.57], [-22, 21, 1.57]], E); E.air = [{ n: 24, high: 12.5, v: 24, o: -3.2 }, { n: 24, high: 15, v: -24, o: 3.2 }, { n: 26, high: 29, v: 34, o: -7 }, { n: 26, high: 33, v: -34, o: 7 }, { n: 24, high: 50, v: 42, o: 0 }, { n: 30, high: 58, v: 46, R: 205 }, { n: 32, high: 84, v: -50, R: 228 }, { n: 32, high: 118, v: 54, R: 244 }];
  },
  far(k, group, r, E) {
    // gates of light over the road, domes beside it, spires on the hills, islands in the air
    const H = new Holograms(E, group); H.giant(k, -70, 0, 36, '#8dffe6'); H.whale(1.2, 40, '#b79bff'); H.rays(3, 34, '#8dffe6'); const close = towers(k, r, 13, [44, 110], ['#eef1f8', '#dfe6f4', '#ece6f6']); landed(k, -16, -21, 0, '#eef1f8'); landed(k, -22.5, -21, 0, '#b9a6e6'); pads(k, [[-37, -18, 1.57], [-37, 18, 1.57]], E);
    for (let i = 20; i < k.map.count - 20; i += 58) { const q = along(k.map, i, 0), h = k.map.height(q.x, q.z); if (k.map.lotDistance(q.x, q.z) < 9) continue; k.at(q.x, q.z, q.a, h - .4); k.put(new THREE.TorusGeometry(8.4, .34, 12, 56, Math.PI), '#e6e9f2', 'metal'); k.put(new THREE.TorusGeometry(8.02, .07, 8, 56, Math.PI), '#86ffe4', 'glow'); for (const s of [-1, 1]) { const p = V(8.4 * s, 0, 0).applyMatrix4(k.m); k.solids.push([p.x, p.z, .5, h + 4]); k.clear.push([p.x, p.z, 3]); } }
    sites(k.map, r, 9, [19, 34], 8.5, close).forEach((s, i) => { k.at(s.x, s.z, s.a, s.y); const R = 5.6 + r() * 1.8; k.rod(R + .7, R + .5, 2.6, 0, -2.1, 0, '#dfe3ee', 'metal', 40); k.put(new THREE.SphereGeometry(R, 36, 14, 0, 6.2832, 0, Math.PI / 2).translate(0, .5, 0), i % 3 ? '#7fd8ff' : '#c49bff', 'dome'); k.put(new THREE.TorusGeometry(R + .1, .10, 8, 60).rotateX(Math.PI / 2).translate(0, .52, 0), '#8dffe6', 'glow'); k.rod(.3, .06, 5 + r() * 6, 0, R + .3, 0, '#eef1f8', 'metal', 10); k.solid(2 * R, 2 * R, R + .5); });
    for (let i = 0; i < 1200 && E.towers < 74; i++) { const a = r() * 6.2832, d = 250 + r() * 165, x = 85 + Math.cos(a) * d, z = Math.sin(a) * d; if (k.map.terrain(x, z) < WATER + 1 || k.solids.some((s) => s[4] && Math.hypot(s[0] - x, s[1] - z) < 26)) continue; E.towers++; const h = 60 + r() * r() * 210, w = 3.4 + r() * 4.2; k.at(x, z, r() * 6); k.put(new THREE.LatheGeometry([[w * 1.5, -8], [w, h * .10], [w * .62, h * .42], [w * .86, h * .60], [w * .30, h * .82], [.05, h]].map(([p, q]) => new THREE.Vector2(p, q)), 18), ['#eef1f8', '#cfd8ee', '#e6dcf4'][i % 3], 'metal'); for (const q of [.42, .60]) k.put(new THREE.TorusGeometry(w * (q > .5 ? 1.5 : .95), .24, 8, 34).rotateX(Math.PI / 2).translate(0, h * q, 0), i % 2 ? '#86ffe4' : '#d59bff', 'glow'); k.solids.push([x, z, w * 1.3, k.y + h, 1]); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + r() * .4, d = 120 + r() * 130, R = 9 + r() * 11, y = 62 + r() * 52; k.at(85 + Math.cos(a) * d, Math.sin(a) * d, r() * 6, y); k.put(new THREE.ConeGeometry(R, R * 1.5, 11, 4).rotateX(Math.PI).translate(0, -R * .75, 0), '#6f6a80', 'stone'); k.put(new THREE.CylinderGeometry(R * 1.02, R, .9, 22).translate(0, .2, 0), '#2f7f8f'); k.put(new THREE.SphereGeometry(R * .42, 24, 10, 0, 6.2832, 0, Math.PI / 2).translate(0, .6, 0), '#9fe6ff', 'dome'); k.put(new THREE.TorusGeometry(R * 1.05, .16, 8, 50).rotateX(Math.PI / 2).translate(0, .2, 0), '#86ffe4', 'glow'); }
    E.air = [{ n: 22, high: 14, v: 30, o: -3.2 }, { n: 22, high: 16.5, v: -30, o: 3.2 }, { n: 24, high: 34, v: 44, o: -7 }, { n: 24, high: 38, v: -44, o: 7 }, { n: 30, high: 70, v: 58, R: 200 }, { n: 32, high: 104, v: -64, R: 236 }]; k.at(-27, 0, 0, 0); k.put(new THREE.OctahedronGeometry(1.7, 0).scale(1, 1.8, 1).translate(0, 5.2, 0), '#8dffe6', 'holo'); k.rod(1.5, .5, 1, 0, 0, 0, '#dfe3ee', 'metal', 24); k.solid(2.6, 2.6, 8);
  },
};
/** The 1950s, and the same buildings worn by time. */
// ---------------------------------------------------------------- the 1950s, from the detailed models
const PI = Math.PI, C = (c) => new THREE.Color(c), E_ = PI / 2;
/** Poles with wires along the road. */
function wires(k, group, o) { const line = poleLine(k.map, { ...o, clear: [...k.clear, ...(o.clear ?? [])] }); (k.models[o.id] ??= []).push(...line.items); k.solids.push(...line.solids); group.add(line.wires); }
/** A fence along the road, piece after piece of two metres. from, to: parts of the whole way round. */
function rails(k, id, from, to, o) {
  const map = k.map, at = (i) => { const q = along(map, ((Math.floor(i) % map.count) + map.count) % map.count, o), p = along(map, (Math.floor(i) + 1) % map.count, o), t = i - Math.floor(i); return V(mix(q.x, p.x, t), 0, mix(q.z, p.z, t)); }; let i = from * map.count, a = at(i); const end = to * map.count;
  while (i < end) { let b = a, n = i; while (b.distanceTo(a) < 2 && n < end + 9) { n += .1; b = at(n); } i = n; const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, ya = map.terrain(a.x, a.z), yb = map.terrain(b.x, b.z); if (map.lotDistance(x, z) > 9 && Math.min(ya, yb) > WATER + .4 && map.roadDistance(x, z) > 6.6 && !k.clear.some(([u, v, r]) => Math.hypot(u - x, v - z) < r - 1)) { (k.models[id] ??= []).push({ x, y: (ya + yb) / 2, z, a: Math.atan2(-(b.z - a.z), b.x - a.x), rz: Math.atan2(yb - ya, 2), s: 1 }); k.solids.push([a.x, a.z, .12, ya + 1.1], [x, z, .10, (ya + yb) / 2 + 1]); } a = b; }
}
/** One of the cars, standing there with its wheels. */
function standing(k, id, x, z, a, colour) { const S = carById(id); k.at(x, z, a, k.map.height(x, z)); k.model('park_' + id, { tint: C(colour) }); for (const s of [-1, 1]) for (const e of [-1, 1]) k.beside('wheel_' + id, s * S.track, e * S.wheelbase / 2, s > 0 ? 0 : PI, S.radius, { tint: C(colour) }); k.solid(1.7, 4.6, 1.3); }
function fifties(k, group, r, E) {
  // the diner itself is a real building (diner.js); here is the sign on its roof, and what a car bumps into
  E.diner = true; k.at(-50.5, 0, E_, -.1).model('dinersign').model('dinerstep'); const n = k.solids.length; k.solid(17, 7, 5); k.solid(2.4, 2.4, 2, 0, 4.5); for (const s of k.solids.slice(n)) s[5] = true;
  // filling station
  k.at(-29, 34.5, PI, -.02).model('station'); k.solid(11, 6, 4, 0, -2); k.solid(3.6, .8, 1.7, 0, 4.4); for (const x of [-4.8, 4.8]) k.post(x, 5.8, .22, 4); k.beside('soda', 5.0, 1.45, 0, 0); k.post(5, 1.45, .42, 1.8); k.beside('ashcan', 1.75, 1.45, 0, 0); k.post(1.75, 1.45, .3, .8); k.post(-5.05, 1.5, .4, 1);
  // shops to the south, with a pavement up to the car park; no plants grow there
  k.boxes.push([-42.6, -9.4, -38.6, -26.6], [-36, -22, 26.6, 40.6], [-55, -44, -9.5, 9.5]); k.pave(-42.4, -9.6, -31.4, -27, 'walk', '#b9b4a8'); k.pave(-36.4, -21.8, 27, 34.6, 'apron', '#8e8a80');
  [[-37, 1], [-26, 0], [-15, 2]].forEach(([x, i], q) => { k.at(x, -31.6, 0, -.02).model('shop' + i); k.solid(10.4, 7, 5, 0, -3); if (q !== 1) { k.beside('bench', -2.8, 1.2, 0, -.02); k.wall(-3.4, 1.2, -2.2, 1.2, .3, .9); } k.beside('ashcan', 5.0, 1.3, 0, -.02); k.post(5.0, 1.3, .28, .8); });
  for (const [x, z] of [[-42.8, -25.4], [-9.6, -28.6], [-23, 28.6], [-43, 25.4]]) { k.at(x, z, 0, k.map.height(x, z)).model('streetlight'); k.solids.push([x, z, .24, 4]); }
  const cars = [['fins', '#4fa39b'], ['fins', '#7a0f16'], ['fins', '#e7dfb8'], ['fins', '#14171c'], ['fins', '#6f93bb']]; [[-40, -9, E_], [-40, 8.6, E_], [-34, -23.6, 0], [-20, -23.6, PI], [-36, 23, PI]].forEach(([x, z, a], i) => standing(k, cars[i][0], x, z, a, cars[i][1]));
  const homes = sites(k.map, rng(512), 9, [18, 30], 8.5); homes.forEach((s, i) => { k.at(s.x, s.z, s.a, s.y).model('house' + i % 4); k.solid(9, i % 2 ? 7 : 9.2, 5.6, 0, i % 2 ? 0 : 1.1); if (i % 2) k.wall(-1.3, 4.6, 1.8, 4.6, .4, 1.2); const p = k.spot(2.4, 8.2); if (k.map.roadDistance(p.x, p.z) > 6.4) { k.beside('mailbox', 2.4, 8.2); k.solids.push([p.x, p.z, .12, k.y + 1.2]); } if (i % 3 === 1) { const c = k.spot(7.2, 1.5); if (k.map.roadDistance(c.x, c.z) > 8 && Math.abs(k.map.terrain(c.x, c.z) - s.y) < .35) standing(k, 'fins', c.x, c.z, s.a, '#c9b48a'); } });
  for (const [i, s] of sites(k.map, r, 7, [11, 14], 3.6, homes).entries()) { k.at(s.x, s.z, s.a + .5 * (i % 2 ? 1 : -1), s.y).model('board' + i % 3).solid(6.4, .8, 5); }
  wires(k, group, { id: 'pole', gap: 24, off: 9.6 }); for (const [a, b, q] of [[.10, .22, -8.8], [.58, .72, -8.8], [.80, .88, 8.4]]) rails(k, 'fence_picket', a, b, q);
}
/** How far each kind is shown in full, in the middle version, and at all. */
const FAR = { house: [48, 1e9, 1e9], park: [20, 1e9, 1e9], thing: [28, 1e9, 300], small: [18, 60, 160], fence: [30, 1e9, 340] };
const REACH = (id) => FAR[/^(park|wheel)_/.test(id) ? 'park' : /^fence/.test(id) ? 'fence' : /^(house|station|shop|board|dinersign|dinerstep|pole)/.test(id) ? 'house' : /^(mailbox|ashcan)/.test(id) ? 'small' : 'thing'];
/** What the road, its edge and the car park are made of: tile, size, how strong. */
const GRAIN = { fifties: [['asphalt', 1.6, .9, 1], ['gravel', 1.5, .8, 1], ['asphalt', 1.6, .9, 1]] };

/** The 1990s: the same town, worn by time, from simple shapes. */
function town(k, group, r, E, old) {
  k.rows = 7; const T = '700 92px Georgia, serif', S = '800 84px system-ui, sans-serif', ink = old ? '#b9a892' : '#ffe9c4'; E.signs = [['DINER', old ? '#4a3432' : '#a81c26', ink, '900 100px system-ui, sans-serif'], ['GAS', old ? '#8a8f94' : '#1f4f8f', old ? '#3c4248' : '#ffffff', S], ['DRIVE-IN  TONIGHT 8 PM', '#1e2f4f', '#ffe27a', '700 76px Georgia, serif'], ['ICE COLD SODA 5¢', '#b3202c', '#fff4dc', 'italic 700 88px Georgia, serif'], [old ? 'MOTEL  COLOR TV' : 'MOTEL  VACANCY', old ? '#2c3a4a' : '#174a46', '#ffd98a', T], ['SEE THE LAKE', '#e9dcb4', '#2c5a5f', T], [old ? 'VIDEO RENTAL' : 'HARDWARE', old ? '#2a2a54' : '#5a3a20', '#ffe08a', T]];
  const dull = (c) => (old ? '#' + new THREE.Color(c).lerp(new THREE.Color('#8b867c'), .38).getHexString() : c), glow = old ? 'dimglow' : 'glow';
  // the diner itself is a real building (diner.js); here is the sign on its roof, and what a car bumps into
  E.diner = true; k.at(-50.5, 0, Math.PI / 2, -.1); k.plate(3, 1.62, .34, 2.1, 2.24, 3.345, 'signs'); k.box(2.4, .3, 1.7, 0, -.21, 6.12, dull('#a7a295'), 'stone'); k.box(.2, 2.36, .2, -2.6, 3.64, 1, '#555b60', 'metal'); k.box(.2, 2.36, .2, 2.6, 3.64, 1, '#555b60', 'metal'); k.plate(0, 7.4, 1.5, 0, 5.5, 1.15, old ? 'signs' : 'light'); const n = k.solids.length; k.solid(17, 7, 5); k.solid(2.4, 2.4, 2, 0, 4.5); for (const s of k.solids.slice(n)) s[5] = true;
  // filling station
  k.at(-29, 34.5, Math.PI, -.1); k.box(11, 4, 6, 0, -.3, -2, dull('#f1efe6')); k.box(11.2, .5, 6.2, 0, 3.3, -2, dull('#2459a8'), 'paint'); for (const x of [-3.4, 0]) k.box(2.8, 2.6, .1, x, .1, 1.02, dull('#c4cace'), 'metal'); k.box(2.6, 1.8, .1, 3.7, .7, 1.02, '#ffe2a0', 'window'); k.box(12, .28, 5.4, 0, 3.9, 4, dull('#f1efe6')); k.box(12.1, .10, 5.5, 0, 3.98, 4, old ? '#59708c' : '#4b9dff', glow); for (const x of [-4.8, 4.8]) { k.rod(.12, .12, 4.1, x, -.2, 5.8, dull('#dfe3e6'), 'metal'); k.solids.push([-29 - x, 34.5 - 5.8, .16, 4]); } for (const x of [-1.3, 1.3]) { k.box(.62, 1.55, .5, x, 0, 4.4, dull('#c2202c'), 'paint'); k.box(.5, .5, .52, x, .95, 4.4, '#f4f1e2'); k.rod(.24, .24, .16, x, 1.62, 4.4, '#fff3d0', glow, 18); } k.plate(1, 3.4, .9, 0, 4.7, 6.72, old ? 'signs' : 'light'); k.solid(11, 6, 4, 0, -2); k.solid(3.6, .8, 1.7, 0, 4.4);
  // shops to the south
  [[-37, 6, 1], [-26, 4, 0], [-15, 5, 2]].forEach(([x, row, i]) => { k.at(x, -31.6, 0, -.1); k.box(10.4, 5, 7, 0, -.4, -3, dull(['#b4664a', '#cbb58f', '#8f6f63'][i])); k.box(10.7, .4, 7.3, 0, 4.6, -3, dull('#e4dcc8')); k.box(9.2, 2.1, .1, 0, .3, .52, '#ffe2a0', 'window'); k.box(1.2, 2.4, .14, 0, 0, .53, '#3b2a22'); k.box(9.8, .14, 1.5, 0, 2.62, 1.2, dull(['#2f6b4f', '#a83232', '#2a4f86'][i]), 'cloth', .22); k.plate(row, 7.2, .95, 0, 3.75, .56); k.solid(10.4, 7, 5, 0, -3); });
  const cars = old ? [['#8a1f24'], ['#c9c4b0'], ['#2f4668'], ['#6a6f74'], ['#a07838']] : [['#6fb7b0', '#f2efe4'], ['#c4343c', '#f4f0e6'], ['#e7dfb8'], ['#22262c', '#d9d9d2'], ['#7fa3c9', '#f2f2ee']]; [[-40, -9, Math.PI / 2], [-40, 8.6, Math.PI / 2], [-34, -23.6, 0], [-20, -23.6, Math.PI], [-36, 23, Math.PI]].forEach(([x, z, a], i) => parked(k, old ? 'eighties' : 'fifties', x, z, a, ...cars[i]));
  const homes = sites(k.map, rng(512), 8, [18, 30], 8.5); homes.forEach((s, i) => house(k, s, dull(['#e9e4d2', '#a9c4c0', '#e6cf9a', '#d9b3a4'][i % 4]), dull(['#6b4a3e', '#4f5a5f', '#7a3d34'][i % 3]), i % 2 === 0)); boards(k, r, E, homes, [2, 3, 5]); poles(k, group, 24, 9.4, old ? 1 : 2, '#6a5644'); for (const [a, b, o] of [[.10, .22, -8.8], [.58, .72, -8.8]]) fence(k, Math.floor(a * k.map.count), Math.floor(b * k.map.count), o, dull('#efece2'), 2);
  if (old) { k.at(-39.6, -16.5, Math.PI / 2, 0); k.box(1, .12, 1, 0, 0, 0, '#5a5e62', 'metal'); k.box(1, .3, 1, 0, 2.2, 0, '#c22a2a', 'paint'); for (const [x, z] of [[-.46, -.46], [.46, -.46], [-.46, .46], [.46, .46]]) k.box(.07, 2.2, .07, x, .1, z, '#c22a2a', 'paint'); k.box(.34, .5, .2, 0, 1.1, -.34, '#1c1e22', 'metal'); k.solids.push([-39.6, -16.5, .6, 2.5]); }
}
function boards(k, r, E, taken, rows) { for (const [i, s] of sites(k.map, r, 7, [11, 14], 3.6, taken).entries()) { k.at(s.x, s.z, s.a + .5 * (i % 2 ? 1 : -1), s.y); for (const x of [-2.8, 0, 2.8]) k.box(.2, 4, .2, x, -1, -.2, '#5d5348', 'wood'); k.box(8.2, 2.5, .16, 0, 2.6, -.08, E.id === 'soon' ? '#c9ced2' : '#9a8f7e', 'wood'); k.plate(rows[i % rows.length], 7.9, 2.2, 0, 3.85, .02, E.id === 'soon' ? 'light' : 'signs'); k.solid(6.4, .8, 5); } }
/** Towers on the hills all around. between: directions, size: heights. */
function skyline(k, r, n, between, size, E) {
  for (let i = 0; i < 5000 && E.towers < n; i++) { const a = between[0] + r() * (between[1] - between[0]), d = 268 + r() * 150, x = 85 + Math.cos(a) * d, z = Math.sin(a) * d, w = 12 + r() * 8; if (k.map.terrain(x, z) < WATER + 1 || k.map.roadDistance(x, z) < 24 || k.solids.some((s) => s[4] && Math.hypot(s[0] - x, s[1] - z) < 22)) continue; E.towers++; const h = mix(size[0], size[1], r() ** 1.7); k.at(x, z, r() * 1.57); tower(k, Math.floor(r() * 5), w, h, TONES[i % 4], neon(i), 12); k.solids.push([x, z, w * .62, k.y + h, 1]); }
}
/** Wind turbines on the hills. */
function mill(k, group, r, E, n) {
  const at = []; for (let i = 0; i < 900 && at.length < n; i++) { const a = r() * 6.283, d = 175 + r() * 200, x = 85 + Math.cos(a) * d, z = Math.sin(a) * d; if (k.map.terrain(x, z) < 6 || k.map.roadDistance(x, z) < 34 || at.some((q) => Math.hypot(q.x - x, q.z - z) < 58)) continue; k.at(x, z, .9); k.rod(1.5, .8, 50, 0, -2, 0, '#f2f4f5', 'metal', 18); k.box(1.9, 1.9, 5, 0, 47.4, .8, '#f2f4f5', 'metal'); k.solids.push([x, z, 1.7, k.y + 50, 1]); k.clear.push([x, z, 5]); at.push({ x, z, p: V(0, 48.3, 3.5).applyMatrix4(k.m), s: .55 + r() * .3, t: r() * 6 }); }
  const blade = [0, 1, 2].map((i) => { const g = new THREE.CylinderGeometry(.12, 1.0, 24, 8).scale(1, 1, .22).rotateY(.35).translate(0, 12.4, 0); return g.rotateZ(i * 2.0944); }), m = new THREE.InstancedMesh(mergeGeometries([...blade, new THREE.SphereGeometry(1.1, 14, 10)]), new THREE.MeshStandardMaterial({ color: '#f4f6f7', roughness: .4 }), at.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, .9, 0, 'YXZ'), one = V(1, 1, 1); m.frustumCulled = false; m.name = 'Wind turbines'; group.add(m);
  E.moving.push((dt) => { at.forEach((o, i) => { o.t += dt * o.s; e.z = o.t; m.setMatrixAt(i, M.compose(o.p, q.setFromEuler(e), one)); }); m.instanceMatrix.needsUpdate = true; });
}
/** A railway on stilts beside the road, with a train. */
function rail(k, group, E, o, high) {
  const map = k.map, pts = []; for (let i = 0; i < map.count; i += 12) { const q = along(map, i, o), p = map.road[i]; pts.push(V(q.x, map.height(p.x, p.z) + high, q.z)); } const path = new THREE.CatmullRomCurve3(pts, true, 'centripetal'); path.arcLengthDivisions = 600;
  k.m.identity(); k.put(new THREE.TubeGeometry(path, 500, .42, 8, true), '#c9d0dc', 'metal'); pts.forEach((p, i) => { if (i % 2) return; const y = map.terrain(p.x, p.z); k.m.identity(); k.rod(.42, .32, p.y - y + 1, p.x, y - 1, p.z, '#aeb6c6', 'metal', 12); k.solids.push([p.x, p.z, .45, p.y]); k.clear.push([p.x, p.z, 4]); });
  const car = mergeGeometries([new THREE.CapsuleGeometry(1.25, 7.2, 8, 18).rotateX(Math.PI / 2).translate(0, 1.5, 0)]), m = new THREE.InstancedMesh(car, new THREE.MeshStandardMaterial({ color: '#eef1f6', roughness: .18, metalness: .4 }), 5), band = new THREE.InstancedMesh(new THREE.CapsuleGeometry(1.27, 6.6, 6, 18).rotateX(Math.PI / 2).scale(1, .34, 1).translate(0, 1.75, 0), E.mats.glowBlue, 5), M = new THREE.Matrix4(), q = new THREE.Quaternion(), one = V(1, 1, 1), z = V(0, 0, 1), length = path.getLength(); let s = 0; for (const x of [m, band]) { x.frustumCulled = false; x.name = 'Train'; group.add(x); }
  E.moving.push((dt) => { s = (s + dt * 26) % length; for (let i = 0; i < 5; i++) { const u = ((s - i * 9.6) / length + 1) % 1, p = path.getPointAt(u), d = path.getTangentAt(u); M.compose(p, q.setFromUnitVectors(z, d), one); m.setMatrixAt(i, M); band.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = band.instanceMatrix.needsUpdate = true; });
}
const TONES = ['#c4ccd8', '#a9b4c6', '#d4cfc6', '#93a4ba'];
/** Skyscrapers close to the road, with tall pictures of light that stick out towards it. */
function towers(k, r, n, size, tones = TONES) {
  const list = sites(k.map, r, n, [21, 36], 8.5, [], 7); list.forEach((s, i) => { const w = 10 + r() * 4, h = mix(size[0], size[1], r()), kind = i % 5, c = neon(i), front = w * [.5, .52, .60, .58, .40][kind]; k.at(s.x, s.z, s.a, s.y); tower(k, kind, w, h, tones[i % tones.length], c); k.box(w * .5, .14, .3, 0, 3.1, front, c, 'glow'); const y = 17 + r() * 5; for (const t of [1, -1]) poster(k, i, 5.4, 10.8, t * .06, y, front + 3.3, t * Math.PI / 2); for (const e of [-5.5, 5.5]) k.box(.14, .14, 6.2, 0, y + e, front + 3, '#59606e', 'metal'); if (h > 48) poster(k, i + 3, w * .7, w * 1.4, 0, h * .7, w * .62 + .4); k.solid(w, w, h + 5); }); return list;
}
/** Signs of light over the road, readable from both sides. */
function gantries(k, every, texts) { let i = 0; for (let j = 24; j < k.map.count - 20; j += every) { const q = along(k.map, j, 0); if (k.map.lotDistance(q.x, q.z) < 12) continue; const [a, b] = texts[i++ % texts.length]; k.at(q.x, q.z, q.a, k.map.height(q.x, q.z)); for (const s of [-1, 1]) { k.rod(.16, .10, 8.4, s * 6.9, -.8, 0, '#8b93a4', 'metal', 10); k.box(.10, 3.2, .10, s * 6.72, 4.6, 0, '#7fe9ff', 'glow'); const p = V(6.9 * s, 0, 0).applyMatrix4(k.m); k.solids.push([p.x, p.z, .2, k.y + 7.6]); k.clear.push([p.x, p.z, 2.4]); } for (const t of [0, Math.PI]) { k.plate(a, 12, 1.5, 0, 7.05, t ? -.03 : .03, 'holosign', t); k.plate(b, 12, 1.5, 0, 5.45, t ? -.03 : .03, 'holosign', t); } } }
function pads(k, list, E) { E.pads = list; for (const [x, z] of list) { k.at(x, z, 0, 0); k.rod(3.3, 3.1, .26, 0, 0, 0, '#6d7482', 'metal', 36); k.put(new THREE.TorusGeometry(2.8, .07, 6, 48).rotateX(Math.PI / 2).translate(0, .28, 0), '#ffc45a', 'glow'); k.solids.push([x, z, 2.5, 1.7]); } }
const ringHeight = (map, R) => { let y = 0; for (let i = 0; i < 72; i++) y = Math.max(y, map.terrain(85 + Math.cos(i * .0873) * R, Math.sin(i * .0873) * R)); return y; };

/** One other time, built the first time it is needed. shapes: the road, its edges and the car park, shared with the present. */
export class Era {
  constructor(id, map, shapes, land) {
    this.id = id; this.root = prune(new THREE.Group()); this.root.name = 'Era ' + id; this.moving = []; this.air = null; this.shared = { time: { value: 0 }, night: { value: 0 } }; this.rocks = []; this.towers = 0; this.forest = 0; const S = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, ...o }), G = (o) => new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
    const wood = planks(), M = this.mats = { matte: S({}), stone: S({ roughness: 1, flatShading: true }), cloth: S({ side: THREE.DoubleSide }), wood: S({ map: wood }), paint: S({ roughness: .28, metalness: .15 }), metal: S({ roughness: .34, metalness: .55 }), glass: S({ roughness: .06, metalness: .35 }), window: S({ roughness: .15, emissive: '#ffd08a', emissiveIntensity: 0 }), glow: G({ vertexColors: true }), dimglow: S({ roughness: .5 }), dome: S({ roughness: .05, metalness: .1, transparent: true, opacity: .46, depthWrite: false, side: THREE.DoubleSide }), holo: G({ vertexColors: true, transparent: true, opacity: .42, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), glowBlue: G({ color: '#58e2ff' }), glowPink: G({ color: '#ff6a5a' }) };
    this.lit = [[M.glow, .8, 1.25], [M.glowBlue, .9, 1.3], [M.glowPink, .9, 1.3]]; if (GRAIN[id]) { M.walk = grain(S({ envMapIntensity: .4 }), 'paving', 1.5, .9, 1); M.apron = grain(S({ envMapIntensity: .4 }), 'concrete', 3, .9, 1); } const r = rng(id.length * 977 + id.charCodeAt(0) * 31), k = new Kit(map);
    const P = PAINT[id], face = (w, h, draw, light, repeat, more) => { const m = new THREE.MeshStandardMaterial({ map: canvas(w, h, (g) => draw(g, w, h, rng(711)), repeat), roughness: id === 'far' ? .35 : id === 'city' || id === 'soon' ? .62 : .92, envMapIntensity: GRAIN[id] ? .3 : .8, ...more }); if (light) { m.emissiveMap = canvas(w, h, (g) => light(g, w, h), repeat); m.emissive = new THREE.Color('#ffffff'); (this.glows ??= []).push(m); } return m; }, offset = (u) => ({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: u });
    const road = face(1024, 1024, P.road, P.light, true), side = face(256, 256, P.side, null, true, offset(1)), lot = face(1536, 2048, P.lot, P.lotLight, false, offset(2)); side.map.repeat.set(1, 6); for (const t of [lot.map, lot.emissiveMap]) if (t) t.flipY = false; if (id === 'wild') for (const m of [road, side, lot]) m.color.setRGB(.42, .66, .50);
    for (const [g, m, name] of [[shapes.road, road, 'Road'], [shapes.left, side, 'Shoulder'], [shapes.right, side, 'Shoulder'], [shapes.lot, lot, 'Car park']]) { const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.name = name; this.root.add(o); }
    if (GRAIN[id]) [road, side, lot].forEach((m, i) => grain(m, ...GRAIN[id][i]));
    BUILD[id](k, this.root, r, this);
    for (const [name, items] of Object.entries(k.models)) land.add(name, items, { root: this.root, reach: REACH(name), name: 'Model ' + name });
    if (k.parts.glazed) M.glazed = S({ map: glazed(false), emissiveMap: glazed(true), emissive: '#ffffff', emissiveIntensity: 0, roughness: .10, metalness: .55 }); if (k.parts.poster) M.poster = light(this.shared, { map: posters(), own: 1, base: .30, lines: 9, both: false });
    if (k.parts.tower) { M.tower = S({ map: facade(false), emissiveMap: facade(true), emissive: '#ffffff', emissiveIntensity: 0, roughness: .22, metalness: .35 }); }
    if (id === 'far') for (const m of [M.tower, M.glazed]) m?.color.setRGB(1.9, 1.9, 2.1); if (this.signs) { const t = signs(this.signs); M.signs = S({ map: t, roughness: .6 }); M.light = G({ vertexColors: true, map: t }); M.holosign = light(this.shared, { map: t, own: 1, base: .34, lines: 20, both: false }); this.lit.push([M.light, .95, 1.3]); }
    for (const [name, list] of Object.entries(k.parts)) { const g = mergeGeometries(list), o = new THREE.Mesh(g, M[name]); o.name = name; o.receiveShadow = !['glow', 'light', 'holo', 'dome', 'poster', 'holosign'].includes(name); o.castShadow = o.receiveShadow; o.frustumCulled = false; this.root.add(o); for (const x of list) x.dispose(); }
    if (this.air) traffic(map, this.root, this, this.air.map((l) => (l.R ? { ...l, high: l.high + ringHeight(map, l.R) } : l)), this.pads ?? [], r); this.solids = k.solids; this.clear = k.clear; this.boxes = k.boxes; this.slabs = k.slabs; this.update(0);
  }
  update(dt, camera) { this.shared.time.value += dt; for (const f of this.moving) f(dt, camera); }
  /** The person whose hologram stands beside the car park. */
  be(avatar) { for (const o of this.root.children) if (o.name === 'Hologram of you') o.userData.giant.be(avatar); }
  /** n: 0 by day, 1 by night. */
  night(n) { this.shared.night.value = n; if (this.mats.glazed) this.mats.glazed.emissiveIntensity = mix(.02, 1.15, n); for (const [m, a, b] of this.lit) m.color.setScalar(1).multiplyScalar(mix(a, b, n)); this.mats.glowBlue.color.set('#58e2ff').multiplyScalar(mix(.9, 1.3, n)); this.mats.glowPink.color.set('#ff6a5a').multiplyScalar(mix(.9, 1.3, n)); this.mats.window.emissiveIntensity = mix(0, 1.1, n); this.mats.window.color.setRGB(mix(.20, 1, n), mix(.28, 1, n), mix(.46, 1, n)); if (this.mats.tower) this.mats.tower.emissiveIntensity = mix(.02, 1.25, n); for (const m of this.glows ?? []) m.emissiveIntensity = mix(.9, 1.5, n); }
}
