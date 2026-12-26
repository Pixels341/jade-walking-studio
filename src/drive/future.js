// What fills the future: skyscrapers, flying cars in lanes above the road, and holograms.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Walk } from '../walk.js';
import { BodySolver } from '../solver/body.js';
import { TrackingState } from '../tracking/state.js';
import { DEFAULTS } from '../settings.js';
import { clamp, mix, smooth } from './map.js';
import { canvas } from './canvas.js';
import { twin } from './remote.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, NEON = ['#ff4fbb', '#41dcff', '#ffc45a', '#8f7bff', '#5dffb0'];
const paint = (g, colour) => { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(colour), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const side = (points, width, bevel) => new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b))), { depth: width - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }).translate(0, 0, -(width - 2 * bevel) / 2).rotateY(-Math.PI / 2);

// ---------------------------------------------------------------- skyscrapers
/** Fits the picture of windows to the real size: one picture is 24 m wide and high. */
function windows(g, around, h) { const u = g.attributes.uv, a = Math.max(1, Math.round(around / 24)); for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * a, u.getY(i) * h / 24); return g; }
/** kind 0: steps, 1: round, 2: twisted, 3: six sides that narrow, 4: two towers with bridges. deep: how far it goes into the ground. */
export function tower(k, kind, w, h, tone, neon, deep = 9) {
  const skin = kind === 1 || kind === 2 ? 'glazed' : 'tower', ring = (r, y, t = .16) => k.put(new THREE.TorusGeometry(r, t, 6, 36).rotateX(Math.PI / 2).translate(0, y, 0), neon, 'glow');
  if (kind === 0) { k.box(w, h * .52 + deep, w, 0, -deep, 0, tone, skin, 0, 24); k.box(w * .8, h * .28, w * .8, 0, h * .52, 0, tone, skin, 0, 24); k.box(w * .56, h * .2, w * .56, 0, h * .8, 0, tone, skin, 0, 24); for (const [q, y] of [[1, .52], [.8, .8], [.56, 1]]) k.box(w * q + .1, .3, w * q + .1, 0, h * y - .3, 0, neon, 'glow'); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(.16, h * .52, .16, a * w / 2, 0, b * w / 2, neon, 'glow'); }
  if (kind === 1) { const r = w * .52; k.put(windows(new THREE.CylinderGeometry(r * .92, r, h + deep, 26, 1), TAU * r, h + deep).translate(0, (h - deep) / 2, 0), tone, skin); k.put(new THREE.SphereGeometry(r * .92, 26, 8, 0, TAU, 0, Math.PI / 2).scale(1, .55, 1).translate(0, h, 0), '#dfe7f2', 'glass'); for (const y of [.33, .66, 1]) ring(r * (1 - .08 * y) + .12, h * y); }
  if (kind === 2) { const g = windows(new THREE.BoxGeometry(w * .86, h + deep, w * .86, 1, 18, 1).toNonIndexed(), w * .86, h + deep), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / (h + deep) + .5, a = t * 1.5, s = 1 - .28 * t, x = p.getX(i) * s, z = p.getZ(i) * s; p.setX(i, x * Math.cos(a) - z * Math.sin(a)); p.setZ(i, x * Math.sin(a) + z * Math.cos(a)); } g.computeVertexNormals(); k.put(g.translate(0, (h - deep) / 2, 0), tone, skin); k.box(w * .5, .5, w * .5, 0, h, 0, neon, 'glow'); }
  if (kind === 3) { k.put(windows(new THREE.CylinderGeometry(w * .30, w * .58, h + deep, 6, 1).toNonIndexed(), 3 * w, h + deep).translate(0, (h - deep) / 2, 0), tone, skin); k.put(new THREE.ConeGeometry(w * .30, h * .14, 6).translate(0, h * 1.07, 0), '#8b93a4', 'metal'); for (const y of [.5, 1]) k.put(new THREE.TorusGeometry(w * mix(.58, .30, y) + .1, .16, 4, 6).rotateX(Math.PI / 2).rotateY(Math.PI / 6).translate(0, h * y, 0), neon, 'glow'); }
  if (kind === 4) { for (const s of [-1, 1]) { const H = s < 0 ? h : h * .86; k.box(w * .36, H + deep, w * .8, s * w * .32, -deep, 0, tone, skin, 0, 24); k.box(w * .36 + .1, .3, w * .8 + .1, s * w * .32, H - .3, 0, neon, 'glow'); k.box(.16, H, .16, s * w * .5, 0, w * .4, neon, 'glow'); } for (const y of [.35, .62]) { k.box(w * .3, 2.6, w * .3, 0, h * y, 0, '#dfe7f2', 'glass'); k.box(w * .3, .16, w * .3 + .1, 0, h * y - .1, 0, neon, 'glow'); } }
  k.rod(.22, .05, 5 + h * .06, 0, h * (kind === 3 ? 1.12 : 1), 0, '#9aa3b4', 'metal', 6);
}
export const neon = (i) => NEON[i % NEON.length];
export function glazed(lit) {
  return canvas(256, 256, (g, w, h) => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = lit ? '#000' : '#7f97ad'; g.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) { for (let i = 0; i < 16; i++) { const on = r() < .4, v = r(), warm = r() < .35; if (lit) { if (!on) continue; g.fillStyle = warm ? `rgba(255,${200 + v * 40 | 0},150,${.35 + v * .6})` : `rgba(${130 + v * 60 | 0},215,255,${.35 + v * .6})`; } else g.fillStyle = `rgb(${88 + v * 18 | 0},${122 + v * 18 | 0},${152 + v * 18 | 0})`; g.fillRect(i * 16 + 1, j * 32 + 3, 14, 28); } if (!lit) { g.fillStyle = '#d6dee6'; g.fillRect(0, j * 32, w, 2.5); } } });
}

// ---------------------------------------------------------------- flying cars
const HULL = [[-2.3, .30], [-2.5, .78], [-1.7, .98], [.7, .88], [2.25, .62], [2.62, .42], [2.2, .22], [-1.9, .20]], TOP = [[-1.45, .93], [-.80, 1.40], [.40, 1.42], [1.40, .82]], PODS = [[1.08, 1.45], [-1.08, 1.45], [1.08, -1.5], [-1.08, -1.5]];
/** The parts of a flying car: painted hull, dark glass and its lights. */
function flyer() {
  const hull = [side(HULL, 1.9, .12), ...PODS.map(([x, z]) => new THREE.CylinderGeometry(.36, .42, .42, 14).translate(x, .36, z)), new THREE.BoxGeometry(.06, .5, .8).translate(.86, 1.12, -2.05), new THREE.BoxGeometry(.06, .5, .8).translate(-.86, 1.12, -2.05), new THREE.BoxGeometry(1.9, .06, .5).translate(0, 1.38, -2.2)].map((g) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g; });
  const light = [...PODS.map(([x, z]) => [new THREE.CylinderGeometry(.33, .33, .05, 14).translate(x, .13, z), '#4fd9ff']), [new THREE.BoxGeometry(1.62, .08, .08).translate(0, .50, 2.60), '#fbfdff'], [new THREE.BoxGeometry(1.7, .10, .08).translate(0, .74, -2.60), '#ff2436'], [new THREE.BoxGeometry(.05, .06, 2.6).translate(1.0, .52, 0), '#7fe9ff'], [new THREE.BoxGeometry(.05, .06, 2.6).translate(-1.0, .52, 0), '#7fe9ff']].map(([g, c]) => { g = paint(g, c); g.deleteAttribute('uv'); return g; });
  return { hull: mergeGeometries(hull), glass: side(TOP, 1.52, .10), light: mergeGeometries(light) };
}
/** One that has landed. */
export function landed(k, x, z, a, colour) {
  k.at(x, z, a, k.map.height(x, z) + .34); k.profile(HULL, 1.9, colour, 'paint', .12); k.profile(TOP, 1.52, '#141c26', 'glass', .10); for (const [u, w] of PODS) { k.rod(.42, .36, .42, u, .15, w, colour, 'paint', 14); k.rod(.33, .33, .05, u, .10, w, '#4fd9ff', 'glow', 14); k.rod(.05, .05, .4, u * .8, -.34, w, '#2a2d33', 'metal', 8); k.rod(.16, .16, .05, u * .8, -.34, w, '#2a2d33', 'metal', 10); }
  for (const s of [-1, 1]) k.box(.06, .5, .8, s * .86, .87, -2.05, colour, 'paint'); k.box(1.9, .06, .5, 0, 1.35, -2.2, colour, 'paint'); k.box(1.62, .08, .08, 0, .46, 2.60, '#fbfdff', 'glow'); k.box(1.7, .10, .08, 0, .69, -2.60, '#ff2436', 'glow'); k.solid(1.9, 4.9, 1.5);
}
const COATS = ['#e8ebef', '#20242b', '#b8232f', '#2458a8', '#e0a52c', '#7a8794', '#3f8f7a', '#7b3fa0', '#d9682a', '#c9d2dc'];
/** Flying traffic. lanes: { n, high, v, o } follow the road at a height, o metres beside its middle; { n, high, v, R } circle the whole valley. pads: places on the car park where one lands and leaves again. */
export function traffic(map, group, E, lanes, pads, r) {
  const list = [], N = map.count, step = map.length / N; for (const l of lanes) { const round = l.R ? TAU * l.R : map.length; for (let i = 0; i < l.n; i++) { const bus = r() < .10; list.push({ l, s: (i + .2 + r() * .6) / l.n * round, size: bus ? V(1.3, 1.75, 2.3) : V(1, 1, 1).multiplyScalar(1 + r() * .12), up: r() * 1.6, t: r() * 9, coat: Math.floor(r() * COATS.length), round }); } } pads.forEach((p, i) => list.push({ p, t: i * 11, size: V(1, 1, 1), coat: i * 3 + 2 }));
  const near = Float32Array.from(map.road, (a) => map.height(a.x, a.z)), H = near.map((_, i) => { let q = 0; for (let j = -14; j <= 14; j++) q += near[(i + j + N) % N]; return q / 29; }), { hull, glass, light } = flyer(), n = list.length, set = [new THREE.InstancedMesh(hull, new THREE.MeshStandardMaterial({ roughness: .24, metalness: .45 }), n), new THREE.InstancedMesh(glass, new THREE.MeshStandardMaterial({ color: '#141c26', roughness: .06, metalness: .4 }), n), new THREE.InstancedMesh(light, E.mats.glow, n)], [A, B, C] = set; B.instanceMatrix = C.instanceMatrix = A.instanceMatrix;
  list.forEach((o, i) => A.setColorAt(i, new THREE.Color(COATS[o.coat % COATS.length]))); for (const x of set) { x.frustumCulled = false; x.name = 'Flying cars'; group.add(x); } A.castShadow = true;
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = V(), none = V(0, 0, 0), dir = (i) => map.direction(((i % N) + N) % N), turn = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)); let time = 0;
  E.moving.push((dt) => { time += dt; list.forEach((o, i) => {
    let size = o.size; const l = o.l; if (l) { o.s = (o.s + dt * l.v + o.round) % o.round; const back = l.v < 0 ? Math.PI : 0, bob = Math.sin(time * .9 + o.t) * .22; if (l.R) { const a = o.s / l.R; p.set(85 + Math.cos(a) * l.R, l.high + o.up + bob, Math.sin(a) * l.R); e.set(0, -a + back, -Math.sign(l.v) * -.16); } else { const f = o.s / step, a = Math.floor(f) % N, b = (a + 1) % N, u = map.road[a], w = map.road[b], g = f - Math.floor(f), d = dir(a), d2 = dir(a + 1), y = Math.atan2(d.x, d.z), h = y + turn(Math.atan2(d2.x, d2.z), y) * g, far = dir(a + 9), bend = turn(Math.atan2(far.x, far.z), y); p.set(mix(u.x, w.x, g) + Math.cos(h) * l.o, mix(H[a], H[b], g) + l.high + o.up + bob, mix(u.z, w.z, g) - Math.sin(h) * l.o); e.set(0, h + back, clamp(-bend * .7, -.4, .4) * Math.sign(l.v)); } }
    else { const T = 34, t = (time + o.t) % T, [x, z, yaw] = o.p, away = t < 8 ? 1 - smooth(0, 8, t) : t > 20 ? smooth(20, 28, t) : 0, back = t < 14 ? -1 : 1, rise = away ** .55; if (t > 28) size = none; p.set(x + Math.sin(yaw) * back * away * away * 95, map.height(x, z) + .62 + rise * 46, z + Math.cos(yaw) * back * away * away * 95); e.set(back * -.16 * smooth(0, .3, away) * (1 - smooth(.7, 1, away)), yaw, 0); }
    A.setMatrixAt(i, M.compose(p, q.setFromEuler(e), size)); }); A.instanceMatrix.needsUpdate = true; });
}

// ---------------------------------------------------------------- holograms
const VERTEX = `#include <common>
#include <skinning_pars_vertex>
uniform float time;varying vec3 n,e,w;varying vec2 u;
void main(){u=uv;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <defaultnormal_vertex>
#include <begin_vertex>
MOVE
#include <skinning_vertex>
#include <project_vertex>
n=transformedNormal;e=-mvPosition.xyz;w=(modelMatrix*vec4(transformed,1.)).xyz;}`;
const FRAGMENT = `uniform sampler2D map;uniform float time,night,lines,cut,own,base;uniform vec3 tint;varying vec3 n,e,w;varying vec2 u;
float h(float x){return fract(sin(x*91.7)*4375.5);}
void main(){float slip=step(.965,h(floor(time*7.)+floor(w.y*1.3)))*.02;vec4 t=texture2D(map,u+vec2(slip,0.));if(t.a<cut)discard;
float f=pow(1.-abs(dot(normalize(n),normalize(e))),1.8),l=dot(t.rgb,vec3(.30,.59,.11)),s=.80+.20*sin(w.y*lines-time*4.),b=1.-smoothstep(0.,.05,abs(fract(w.y*.03-time*.11)-.5)),k=.94+.06*step(.07,h(floor(time*12.)));
vec3 c=mix(tint*(.40+1.0*l),t.rgb*1.25,own)+(tint*.8+.2)*f*.9*(1.-own)+tint*b*.35;float a=clamp(base+.75*l+.45*f*(1.-own),0.,1.)*mix(.92,.80,night);
gl_FragColor=vec4(c*s*k*a*mix(1.05,1.25,night),a*mix(.80,.42,night));
#include <colorspace_fragment>
}`;
let white; const plain = () => { if (!white) { white = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255]), 1, 1); white.needsUpdate = true; } return white; };
/** Light in the air. own: 1 keeps the colours of the picture. move: code that bends the shape. shared: { time, night }. */
export function light(shared, { tint = '#58dcff', map, lines = 12, own = 0, base = .18, cut = 0, move = '', both = true, solid = false } = {}) {
  return new THREE.ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: solid, side: both ? THREE.DoubleSide : THREE.FrontSide, toneMapped: false, uniforms: { ...shared, map: { value: map ?? plain() }, tint: { value: new THREE.Color(tint) }, lines: { value: lines }, own: { value: own }, base: { value: base }, cut: { value: cut } }, vertexShader: VERTEX.replace('MOVE', move), fragmentShader: FRAGMENT });
}
/** Six tall pictures side by side. */
export const posters = () => canvas(1536, 512, (g) => {
  const F = 'system-ui, sans-serif', at = (i, draw) => { g.save(); g.translate(i * 256, 0); g.beginPath(); g.rect(0, 0, 256, 512); g.clip(); draw(); g.restore(); }, line = (c, w = 5, blur = 16) => { g.strokeStyle = g.shadowColor = c; g.lineWidth = w; g.shadowBlur = blur; g.lineJoin = g.lineCap = 'round'; }, frame = (c) => { line(c, 4, 12); g.strokeRect(10, 10, 236, 492); }, text = (s, y, size, c) => { g.fillStyle = g.shadowColor = c; g.shadowBlur = 14; g.font = `800 ${size}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 128, y, 224); }, back = (a, b) => { const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, 256, 512); }; g.fillStyle = '#000'; g.fillRect(0, 0, 1536, 512);
  at(0, () => { back('#1a0b2e', '#05060f'); frame('#c08bff'); const q = g.createRadialGradient(100, 170, 8, 128, 200, 80); q.addColorStop(0, '#ffb27a'); q.addColorStop(1, '#a52a1c'); g.fillStyle = q; g.beginPath(); g.arc(128, 200, 74, 0, 7); g.fill(); line('#ffd9a8', 7); g.beginPath(); g.ellipse(128, 200, 116, 26, -.3, -.35, Math.PI + .35); g.stroke(); text('MARS', 370, 76, '#ffcf9e'); text('39 MINUTES', 432, 34, '#c9a8ff'); });
  at(1, () => { back('#04202e', '#02060c'); frame('#46dcff'); for (let i = 0; i < 9; i++) { line(`rgba(80,220,255,${.15 + i * .08})`, 3, 8); g.beginPath(); g.moveTo(20, 120 + i * 20); g.lineTo(60 + i * 6, 120 + i * 20); g.stroke(); } line('#ffffff', 6); g.beginPath(); g.moveTo(44, 230); g.quadraticCurveTo(70, 190, 112, 186); g.quadraticCurveTo(140, 146, 186, 188); g.quadraticCurveTo(226, 196, 230, 224); g.quadraticCurveTo(136, 252, 44, 230); g.stroke(); line('#46dcff', 8); for (const x of [84, 190]) { g.beginPath(); g.moveTo(x - 18, 256); g.lineTo(x + 18, 256); g.stroke(); } text('FLY HOME', 360, 48, '#ffffff'); text('NEW SKY CAR', 420, 32, '#46dcff'); });
  at(2, () => { back('#2a0a06', '#0a0302'); frame('#ff7a3c'); line('#ffc56b', 7); g.beginPath(); g.arc(128, 220, 82, 0, Math.PI); g.closePath(); g.stroke(); for (let i = 0; i < 5; i++) { line('#fff0c8', 5); g.beginPath(); g.moveTo(70 + i * 28, 214); g.bezierCurveTo(50 + i * 28, 180, 100 + i * 28, 160, 76 + i * 28, 120); g.stroke(); } line('#ff4a3c', 8); g.beginPath(); g.moveTo(120, 206); g.lineTo(220, 96); g.moveTo(140, 208); g.lineTo(236, 112); g.stroke(); text('NOODLES', 370, 50, '#ffd98a'); text('OPEN ALL NIGHT', 428, 28, '#ff8a5c'); });
  at(3, () => { back('#26061a', '#08020a'); frame('#ff5fae'); for (let i = 26; i > 0; i--) { const a = i * 2.4, d = i * 3.3; g.fillStyle = `hsl(${335 + (i % 3) * 8} 92% ${38 + (26 - i) * 1.5}%)`; g.shadowBlur = 8; g.shadowColor = '#ff4f9f'; g.beginPath(); g.ellipse(128 + Math.cos(a) * d * .8, 190 + Math.sin(a) * d * .8, 26 - i * .1, 18, a, 0, 7); g.fill(); } line('#5dffb0', 7); g.beginPath(); g.moveTo(128, 280); g.quadraticCurveTo(116, 320, 130, 350); g.stroke(); text('BLOOM', 404, 58, '#ffb3d9'); text('SKY GARDENS', 454, 28, '#5dffb0'); });
  at(4, () => { back('#062417', '#020a07'); frame('#5dffb0'); line('#d6fff0', 6); g.beginPath(); g.roundRect(56, 110, 144, 130, 34); g.stroke(); g.fillStyle = '#5dffb0'; for (const x of [98, 158]) { g.beginPath(); g.arc(x, 168, 15, 0, 7); g.fill(); } line('#5dffb0', 6); g.beginPath(); g.arc(128, 186, 30, .5, Math.PI - .5); g.stroke(); g.beginPath(); g.moveTo(128, 110); g.lineTo(128, 76); g.stroke(); g.beginPath(); g.arc(128, 66, 9, 0, 7); g.fill(); text('HELLO', 330, 66, '#d6fff0'); text('I CAN HELP', 396, 36, '#5dffb0'); });
  at(5, () => { back('#0a0c30', '#02030c'); frame('#7f8bff'); for (let i = 0; i < 11; i++) { const h = 40 + 110 * Math.abs(Math.sin(i * 1.7 + .6)); g.fillStyle = g.shadowColor = `hsl(${200 + i * 13} 100% 66%)`; g.shadowBlur = 12; g.fillRect(34 + i * 17.4, 280 - h, 12, h); } text('LIVE', 350, 80, '#ffffff'); text('TONIGHT', 416, 44, '#9aa4ff'); });
}, false);
/** A plane that shows one of the six pictures. */
export function poster(k, i, w, h, x, y, z, turn = 0) { const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv; for (let j = 0; j < 4; j++) u.setX(j, (i % 6 + u.getX(j)) / 6); if (turn) g.rotateY(turn); return k.put(g.translate(x, y, z), '#ffffff', 'poster'); }
const globe = () => canvas(1024, 512, (g, w, h) => { g.fillStyle = '#0a2c3c'; g.fillRect(0, 0, w, h); let s = 41; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = '#c8fff0'; for (const [x, y, a, b] of [[190, 170, 90, 70], [280, 330, 50, 90], [520, 150, 70, 60], [540, 290, 66, 90], [740, 160, 140, 80], [860, 350, 56, 40]]) for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(x + (r() + r() - 1) * a, y + (r() + r() - 1) * b, 8 + r() * 20, 0, 7); g.fill(); } g.strokeStyle = 'rgba(150,240,255,.55)'; g.lineWidth = 2; for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
function whale() {
  const path = new THREE.CatmullRomCurve3([[.05, -13], [.45, -11.5], [.9, -8.5], [1.9, -4], [2.9, 1], [3.2, 5.5], [2.7, 9.5], [1.7, 12], [.02, 13]].map(([x, y]) => V(x, y, 0))), body = new THREE.LatheGeometry(path.getPoints(46).map((p) => new THREE.Vector2(Math.max(p.x, .01), p.y)), 30).rotateX(Math.PI / 2).scale(1, .86, 1), fin = (pts) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), { depth: .18, bevelEnabled: true, bevelSize: .1, bevelThickness: .08, bevelSegments: 1, steps: 1 }).rotateX(Math.PI / 2);
  const tail = [[0, -11.2], [1.8, -12.4], [4.6, -14.4], [4.2, -14.9], [1.6, -14.2], [0, -13.3]], arm = [[2.4, 6.4], [5.4, 3.6], [7.6, .2], [7.0, -.2], [4.4, 1.8], [2.2, 4.2]], flip = (l) => l.map(([a, b]) => [-a, b]).reverse(), back = fin([[0, -3.4], [.1, -5], [1.5, -5.6], [1.0, -4.4]]).rotateZ(Math.PI / 2).translate(0, 1.4, 0);
  return mergeGeometries([body, fin(tail), fin(flip(tail)), fin(arm).translate(0, -.9, 0), fin(flip(arm)).translate(0, -.9, 0), back].map((g) => (g.index ? g.toNonIndexed() : g)));
}
function ray() { const g = new THREE.PlaneGeometry(2, 1, 40, 10).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), s = Math.abs(x), t = p.getZ(i) + .5; p.setXYZ(i, x * 9, .9 * Math.sin(Math.PI * t) * Math.max(0, 1 - s * 2.2), mix(5.2 * (1 - s) ** .55 - 1.6 * s, -4.2 * (1 - s) ** 1.6 - 1.6 * s, t)); } const tail = new THREE.ConeGeometry(.16, 9, 6).rotateX(-Math.PI / 2).translate(0, .1, -8); g.computeVertexNormals(); return mergeGeometries([g.toNonIndexed(), tail.toNonIndexed()]); }

const near = new THREE.Quaternion(), step = new THREE.Quaternion(), local = new THREE.Quaternion(), I = new THREE.Quaternion();
/** A giant made of light that walks and runs on the spot: the person you are. */
class Giant {
  constructor(shared, x, y, z, size, tint) { this.shared = shared; this.tint = tint; this.root = new THREE.Group(); this.root.name = 'Hologram of you'; this.root.userData.giant = this; this.root.position.set(x, y, z); this.size = size; this.time = 0; this.ball = new THREE.Sphere(V(x, y + size * .9, z), size * 1.2); this.frustum = new THREE.Frustum(); this.view = new THREE.Matrix4(); }
  be(avatar) {
    if (!avatar || avatar === this.avatar) return; if (this.body) { this.body.scene.removeFromParent(); this.body.scene.traverse((o) => o.skeleton?.dispose()); for (const m of this.mats) m.dispose(); }
    this.avatar = avatar; this.body = twin(avatar); this.mats = []; const made = new Map(), change = (m) => { if (!made.has(m)) { const n = light(this.shared, { tint: this.tint, map: m.map ?? undefined, lines: 14, base: .32, cut: m.alphaTest || m.transparent ? .4 : 0, both: false, solid: true }); if (m.isOutline) n.visible = false; made.set(m, n); this.mats.push(n); } return made.get(m); };
    this.body.scene.traverse((o) => { if (o.isMesh) { o.material = Array.isArray(o.material) ? o.material.map(change) : change(o.material); o.castShadow = o.receiveShadow = false; } }); this.body.scene.scale.setScalar(this.size); this.body.scene.position.set(0, 0, 0); this.root.add(this.body.scene);
    this.walk = new Walk(new THREE.Group()); this.walk.prepare(avatar); this.walk.space = { minX: -1e7, maxX: 1e7, minZ: -1e7, maxZ: 1e7 }; this.walk.auto = V(0, 0, 1); this.track = new TrackingState(); this.solver = new BodySolver(); this.solver.prepare(avatar); this.world = new Map(avatar.order.map((b) => [b.name, new THREE.Quaternion()])); this.nodes = new Map(this.body.limbs.filter(Boolean).map((l) => [l.name, l])); this.home = this.nodes.get('hips').raw.position.clone(); this.wait = 0;
  }
  update(dt, camera) {
    if (!this.body) return; this.time += dt; if (camera) { this.frustum.setFromProjectionMatrix(this.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); this.root.visible = camera.position.distanceTo(this.ball.center) < 420 && this.frustum.intersectsSphere(this.ball); } if (!this.root.visible) return;
    this.wait += dt; if (this.wait < 1 / 45) return; const go = this.wait * .62; this.wait = 0; this.walk.hurry = this.time % 26 > 15 ? 1 : 0; this.root.rotation.y = Math.PI / 2 + Math.sin(this.time * .16) * .75;
    const pose = this.solver.solve(this.track, DEFAULTS, this.time * 1000, go); this.walk.tick(go, 0, false, pose, this.solver.status); const D = pose.deltas;
    for (const b of this.avatar.order) { const up = b.parent ? this.world.get(b.parent) : I, own = this.world.get(b.name).copy(D[b.name] ?? up), l = this.nodes.get(b.name); if (!l) continue; step.copy(up).invert().multiply(own); local.copy(this.avatar.restRotInv).multiply(step).multiply(this.avatar.restRot); l.node.quaternion.copy(local); l.raw.quaternion.copy(local).multiply(l.pw).premultiply(l.back).multiply(l.turn); }
    for (const h of this.body.half) { step.copy(h.back).multiply(h.from.quaternion); h.node.quaternion.copy(h.rest).multiply(near.identity().slerp(step, h.weight)); } this.nodes.get('hips').raw.position.copy(this.home); this.nodes.get('hips').raw.position.y += pose.offset.y;
  }
}
/** All holograms of one time that move. */
export class Holograms {
  constructor(E, group) { this.E = E; this.group = group; this.shared = E.shared; }
  add(g, m, name) { const o = new THREE.Mesh(g, m); o.name = 'Hologram ' + name; o.frustumCulled = false; o.renderOrder = 4; this.group.add(o); return o; }
  /** A person of light, metres high, on a projector. */
  giant(k, x, z, high, tint) {
    k.at(x, z, 0); const y = k.y; k.rod(5.6, 5.2, 1.5, 0, -.9, 0, '#7f8798', 'metal', 40); k.rod(4.7, 4.7, .06, 0, .6, 0, tint, 'glow', 40); k.put(new THREE.TorusGeometry(5.3, .12, 8, 60).rotateX(Math.PI / 2).translate(0, .62, 0), '#ffffff', 'glow'); /* round, and too high to step onto from the uphill side */ k.solids.push([x, z, 5.6, y + 2.2]); k.clear.push([x, z, 7]); this.person = new Giant(this.shared, x, y + .75, z, high / 1.8, tint); this.group.add(this.person.root); this.E.moving.push((dt, camera) => this.person.update(dt, camera));
    const cone = this.add(new THREE.CylinderGeometry(6.4, 4.6, high * .55, 40, 1, true).translate(x, y + .7 + high * .275, z), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { ...this.shared, tint: { value: new THREE.Color(tint) } }, vertexShader: 'varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 tint;uniform float night;varying float v;void main(){gl_FragColor=vec4(tint*pow(1.-v,2.2)*mix(.06,.13,night),1.);\n#include <colorspace_fragment>\n}' }), 'light'); cone.renderOrder = 3;
  }
  globe(k, x, z, y, R, tint) { const o = this.add(new THREE.SphereGeometry(R, 48, 24), light(this.shared, { tint, map: globe(), lines: 9, base: .10 }), 'globe'); o.position.set(x, y, z); o.rotation.z = .4; const ring = this.add(new THREE.TorusGeometry(R * 1.5, .09, 8, 90).rotateX(1.35), light(this.shared, { tint: '#ffffff', base: .5 }), 'ring'); ring.position.copy(o.position); this.E.moving.push((dt) => { o.rotation.y += dt * .35; ring.rotation.y -= dt * .5; }); }
  /** A whale that swims through the air above the lake. */
  whale(size, high, tint) { const o = this.add(whale(), light(this.shared, { tint, lines: 7, base: .16, move: 'float q=clamp((4.-position.z)/17.,0.,1.);transformed.y+=sin(time*1.3+position.z*.24)*q*q*2.4+sin(time*1.05)*max(abs(position.x)-2.6,0.)*.30*step(-6.,position.z);' }), 'whale'); o.scale.setScalar(size); let t = 0; const at = (a, p) => p.set(64 + Math.cos(a) * 34, high + Math.sin(a * 2) * 5.5, 6 + Math.sin(a) * 48), a = V(), b = V(); this.E.moving.push((dt) => { t += dt * .085; at(t, a); at(t + .02, b); o.position.copy(a); o.lookAt(b); }); }
  rays(n, high, tint) { const m = light(this.shared, { tint, lines: 7, base: .2, move: 'transformed.y+=sin(time*1.7-abs(position.x)*.34)*abs(position.x)*.26;' }), g = ray(); for (let i = 0; i < n; i++) { const o = this.add(g, m, 'ray'); let t = i * 1.35; const R = 40 + i * 17, a = V(), b = V(), at = (u, p) => p.set(20 + Math.cos(u) * R * 1.5, high + i * 5 + Math.sin(u * 3 + i) * 3, Math.sin(u) * R); this.E.moving.push((dt) => { t += dt * 9 / R; at(t, a); at(t + .02, b); o.position.copy(a); o.lookAt(b); }); } }
}
