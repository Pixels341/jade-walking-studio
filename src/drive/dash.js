// Working instruments: needles, the little display between them and the map on the big screen.
import * as THREE from 'three';
import { clamp } from './map.js';
import { chart, roadName } from './atlas.js';
import { miles, minutes } from './trip.js';
import { CARS } from './cars.js';
import { AIR, MODES, STATIONS } from './controls.js';

/** The dark map of the whole country, one for all cars. */
let whole = null; export const plan = (map) => (whole ??= chart(map, .5, true));
const SWEEP = 128 * Math.PI / 180;
// Glowing figures made of bars, like old electronic displays. Bars: a b c d e f (round the edge), g h (middle left, right), i j k (upper left, middle, right), l m n (lower)
const BARS = { a: [0, 0, 1, 0], b: [1, 0, 1, 1], c: [1, 1, 1, 2], d: [0, 2, 1, 2], e: [0, 1, 0, 2], f: [0, 0, 0, 1], g: [0, 1, .5, 1], h: [.5, 1, 1, 1], i: [0, 0, .5, 1], j: [.5, 0, .5, 1], k: [1, 0, .5, 1], l: [.5, 1, 0, 2], m: [.5, 1, .5, 2], n: [.5, 1, 1, 2] };
const SHAPE = { 0: 'abcdef', 1: 'bc', 2: 'abghed', 3: 'abhgcd', 4: 'fghbc', 5: 'afghcd', 6: 'afghecd', 7: 'abc', 8: 'abcdefgh', 9: 'abcdfgh', A: 'abcefgh', B: 'abcdjmh', C: 'adef', D: 'abcdjm', E: 'adefgh', F: 'aefg', G: 'acdefh', J: 'bcde', L: 'def', M: 'bcefik', N: 'bcefin', O: 'abcdef', P: 'abefgh', R: 'abefghn', S: 'afghcd', T: 'ajm', U: 'bcdef', V: 'eflk', Y: 'ikm' };
/** Draws text in bars: x, y top left, w and h of one figure. Unlit bars stay faintly visible. */
export function bars(g, text, x, y, w, h, step, colour, dim) {
  g.lineCap = 'round'; for (const c of text) { const on = SHAPE[c] ?? ''; for (const pass of [0, 1]) { g.strokeStyle = pass ? colour : dim; g.lineWidth = w * (pass ? .17 : .13); g.beginPath(); for (const k in BARS) { if (on.includes(k) !== !!pass) continue; if (!pass && !/[a-h]/.test(k)) continue; const [a, b, p, q] = BARS[k], cx = (a + p) / 2, cy = (b + q) / 2, s = .80; g.moveTo(x + w * (cx + (a - cx) * s) + (1 - (cy)) * w * .07, y + h / 2 * (cy + (b - cy) * s)); g.lineTo(x + w * (cx + (p - cx) * s) + (1 - cy) * w * .07, y + h / 2 * (cy + (q - cy) * s)); } g.stroke(); } x += step; }
}
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], two = (n) => String(n).padStart(2, '0');
/** The three rows of the time circuits: where to, now, where from. While a date is typed it appears in the first row. */
export function timeRows(s) {
  const row = (ms) => { const d = new Date(ms), h = d.getUTCHours(); return [MONTHS[d.getUTCMonth()], two(d.getUTCDate()), String(d.getUTCFullYear()).padStart(4, '0'), h < 12, two(h % 12 || 12), two(d.getUTCMinutes())]; }, rows = [row(s.dest), row(s.now), row(s.last)], t = s.typed;
  if (t) { const part = (a, b) => t.slice(a, b).padEnd(b - a), m = +t.slice(0, 2), h = +t.slice(8, 10); rows[0] = [t.length > 1 ? MONTHS[m - 1] ?? '   ' : t.padEnd(3), part(2, 4), part(4, 8), t.length < 10 ? null : h < 12, t.length < 10 ? part(8, 10) : two(h % 12 || 12), part(10, 12)]; }
  return rows;
}
/** The little display between handlebars: speed, gear, engine speed and distance. */
export class Pod {
  constructor(parts, spec) { this.spec = spec; this.trip = this.next = 0; const c = document.createElement('canvas'); c.width = 320; c.height = 176; this.g = c.getContext('2d'); const t = this.t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; this.m = new THREE.MeshBasicMaterial({ map: t, toneMapped: false, color: 0xd8d8d8 }); parts.steering?.traverse((o) => { if (o.isMesh && o.material.name === 'gauge2') o.material = this.m; }); }
  say() { /* no room for words */ }
  update(dt, car, { time, on, rpm, gear, left, right, head }) {
    this.trip += car.speed * dt; if (time < this.next) return; this.next = time + .07; const { g, t } = this, dim = on ? '#16202c' : '#0a0e13', lit = on ? '#eaf3ff' : '#223040', N = 26, top = this.spec.dial.rpm; g.fillStyle = '#04070b'; g.fillRect(0, 0, 320, 176);
    for (let i = 0; i < N; i++) { const full = on && rpm / top > i / N; g.fillStyle = full ? (i > N * .82 ? '#ff4a38' : '#7fd0ff') : dim; g.fillRect(12 + i * 11.5, 30 - i * .5, 8.5, 16 + i * .5); }
    g.textBaseline = 'alphabetic'; g.fillStyle = lit; g.textAlign = 'right'; g.font = '700 92px system-ui'; g.fillText(Math.round(Math.abs(car.forward) * 2.23694), 196, 136); g.textAlign = 'left'; g.font = '600 20px system-ui'; g.fillStyle = on ? '#8fa6bf' : dim; g.fillText('mph', 204, 134); g.font = '700 58px system-ui'; g.fillStyle = on ? '#ffc65a' : dim; g.fillText(!on ? '' : car.reversing ? 'R' : Math.abs(car.forward) < .4 && !car.gas ? 'N' : gear, 256, 112);
    g.font = '600 18px system-ui'; g.fillStyle = on ? '#8fa6bf' : dim; g.fillText((this.trip / 1609.34).toFixed(1) + ' mi', 14, 166); const lamp = (x, text, c, v) => { g.fillStyle = v ? c : dim; g.fillText(text, x, 166); }; lamp(150, '◀', '#48e07f', left); lamp(182, '▶', '#48e07f', right); lamp(216, 'BEAM', '#5fa8ff', head); t.needsUpdate = true;
  }
  dispose() { this.t.dispose(); this.m.dispose(); }
}
/** Engine speed for a road speed (m/s): [gear, rpm]. */
export function engine(speed, gas, gear = 1, { gears: GEARS, idle, top, full } = CARS[0].engine) {
  gear = Math.min(gear, GEARS.length); while (gear < GEARS.length && speed > GEARS[gear - 1] * .93) gear++;
  while (gear > 1 && speed < GEARS[gear - 2] * .62) gear--;
  return [gear, clamp(Math.max(idle + gas * 900 * (speed < 4 ? 1 : 0), speed / GEARS[gear - 1] * full), idle, top)];
}

export class Dash {
  constructor(parts, map, spec = CARS[0]) {
    this.parts = parts; this.map = map; this.spec = spec; this.wide = spec.cluster === 'wide'; this.time = spec.cluster === 'time'; this.old = spec.cluster === 'strip'; this.next = 0; this.needles = Object.entries(parts).filter(([n]) => n.startsWith('needle_')).map(([n, o]) => ({ job: n.slice(7), o, from: o.userData.sweep?.[0] ?? -SWEEP, to: o.userData.sweep?.[1] ?? SWEEP, a: 0 })); this.trip = 0;
    if (spec.copter) return;                                          // its three screens are in cockpit.js
    if (this.old) { this.info = this.display(['info'], 480, 78); this.small = this.display(['tuner'], 516, 90); return; }      // the older cars have no screen: dials, warning lamps and a radio
    if (spec.auto) { this.screen = this.display(['screen'], 768, 418); return; }
    if (this.round = spec.cluster === 'round') { this.screen = this.display(['screen'], 896, 320); this.info = this.display(['info'], 640, 343); this.small = this.display(['climate'], 704, 205); this.base = this.drawMap(640, 348); return; }
    this.screen = this.time ? this.display(['screen'], 832, 643) : this.display(['screen'], 640, 348); this.info = this.time ? this.display(['info'], 160, 104) : this.wide ? this.display(['info'], 768, 324) : this.display(['info'], 196, 320);
    this.small = this.time ? this.display(['tuner'], 344, 60) : spec.screens?.includes('air') || spec.id === 'convertible' ? this.display(['climate'], 456, 116) : null; if (!this.time) this.base = this.drawMap(640, 348);
  }
  display([name], w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8;
    const m = new THREE.MeshBasicMaterial({ map: t, toneMapped: false, color: 0xd8d8d8 });
    for (const p of Object.values(this.parts)) p.traverse((o) => { if (o.isMesh && o.material.name === name) o.material = m; });
    return { g: c.getContext('2d'), t, w, h, m };
  }
  /** One wide digital display: a bar of engine speed over the top, big figures for the road speed. */
  cluster(car, on, rpm, gear, mph) {
    const { g, t, w, h } = this.info, N = 45, top = this.spec.dial.rpm; g.fillStyle = '#05070b'; g.fillRect(0, 0, w, h); g.textAlign = 'center';
    const at = (k, r) => { const a = Math.PI * (1.0 - k) ; return [w / 2 + Math.cos(a) * r * 1.42, 292 - Math.sin(a) * r * .98]; };
    for (let i = 0; i < N; i++) { const k0 = .035 + .93 * i / N, k1 = k0 + .93 / N * .74, lit = on && rpm / top > i / N, red = i / N > .885; g.fillStyle = red ? (lit ? '#ff3b2a' : '#4a1512') : lit ? '#ffb02e' : '#2b2413'; g.beginPath(); g.moveTo(...at(k0, 226)); g.lineTo(...at(k1, 226)); g.lineTo(...at(k1, 262)); g.lineTo(...at(k0, 262)); g.closePath(); g.fill(); }
    g.font = '600 22px system-ui'; for (let i = 0; i <= 9; i++) { const [x, y] = at(.035 + .93 * i / 9, 200); g.fillStyle = i > 7 ? '#ff6a5a' : '#d8dee9'; g.fillText(i, x, y + 8); }
    g.fillStyle = '#ffd9a0'; g.font = '700 118px system-ui'; g.textAlign = 'right'; g.fillText(Math.round(mph), w / 2 + 84, 246); g.textAlign = 'left'; g.font = '600 24px system-ui'; g.fillStyle = '#b9a27a'; g.fillText('mph', w / 2 + 94, 244);
    g.fillStyle = car.brake > .3 ? '#ff5046' : '#4aa3ff'; g.beginPath(); g.roundRect(w / 2 - 214, 176, 62, 62, 10); g.fill(); g.fillStyle = '#fff'; g.font = '700 46px system-ui'; g.textAlign = 'center'; g.fillText(!on ? 'P' : car.reversing ? 'R' : mph < 1 && !car.gas ? 'P' : gear, w / 2 - 183, 223);
    g.fillStyle = '#9fb0c8'; g.font = '500 20px system-ui'; g.fillText('TRIP ' + (this.trip / 1609.34).toFixed(1) + ' mi', w / 2, 298); this.lamps(g, w / 2, 160, 34, on); for (const [x, l, n] of [[64, 'TEMP', 5], [w - 148, 'FUEL', 8]]) { g.textAlign = 'left'; g.fillStyle = '#8794a8'; g.font = '500 16px system-ui'; g.fillText(l, x, 278); for (let i = 0; i < 10; i++) { g.fillStyle = on && i < n ? '#ffb02e' : '#2b2413'; g.fillRect(x + i * 8.6, 286, 6.4, 16); } } t.needsUpdate = true;
  }
  /** The steel car: three rows of date and time, and red speed figures in the box beside them. */
  circuits(time, mph, on, s) {
    const live = on && s.circuits; const { g, t, w, h } = this.screen, row = h / 3, colours = [['#ff4a1c', '#2c0b05'], ['#37ff3a', '#062a0a'], ['#ffc21a', '#2c1f04']]; g.fillStyle = '#050505'; g.fillRect(0, 0, w, h);
    timeRows(s).forEach(([month, day, year, morning, hour, minute], i) => {
      const [bright, off] = colours[i], on = live ? bright : off, y = i * row + 46, H = 76, W = 42, S = 57, put = (s, x) => bars(g, s, x, y, W, H, S, on, off); g.shadowColor = on; g.shadowBlur = live ? 9 : 0; if (!live) month = day = year = hour = minute = ' '.repeat(4), month = '   ', day = hour = minute = '  '; else if (i === 0 && s.set && !s.typed && time % .8 > .55) month = '   '; put(month, 22); put(day, 212); put(year, 344); put(hour, 604); put(minute, 730);
      g.shadowBlur = live ? 5 : 0; g.fillStyle = morning === true ? on : off; g.beginPath(); g.arc(582, y + 14, 6, 0, 7); g.fill(); g.fillStyle = morning === false ? on : off; g.beginPath(); g.arc(582, y + 58, 6, 0, 7); g.fill(); if (live && time % 1 < .5) { g.fillStyle = on; for (const k of [24, 54]) { g.beginPath(); g.arc(717, y + k, 5.5, 0, 7); g.fill(); } } g.shadowBlur = 0;
    }); t.needsUpdate = true;
    const q = this.info, c = q.g, figures = on ? String(Math.min(199, Math.round(mph))) : ''; c.fillStyle = '#070202'; c.fillRect(0, 0, q.w, q.h); c.shadowColor = '#ff2a18'; c.shadowBlur = 8; bars(c, figures, q.w - 10 - figures.length * 48, 16, 32, 72, 48, '#ff3420', '#2a0705'); c.shadowBlur = 0; q.t.needsUpdate = true;
  }
  /** Short words that come up on the screen when something is switched. */
  say(text) { this.words = [text, this.now + 2.6]; this.next = 0; }
  /** Warning lamps and the odometer of the older cars: small coloured windows that light up from behind. */
  windows(car, on, s, mph) {
    const { g, t, w, h } = this.info, warm = this.spec.radio === 'lcd', lamp = (x, wide, text, colour, lit) => { g.fillStyle = lit ? colour : '#0c0d0f'; g.beginPath(); g.roundRect(x, 10, wide, 26, 4); g.fill(); g.fillStyle = lit ? '#0a0a0a' : '#3a3d42'; g.font = '700 17px system-ui'; g.fillText(text, x + wide / 2, 29); };
    const [left, right] = this.flags ?? [], live = on || this.ignition; g.fillStyle = '#050607'; g.fillRect(0, 0, w, h); g.textAlign = 'center';
    lamp(8, 42, '◀', '#3fe07c', left); lamp(430, 42, '▶', '#3fe07c', right); lamp(58, 66, 'BRAKE', '#ff4433', live && s.park); lamp(132, 58, 'BEAM', '#5aa8ff', this.head); lamp(198, 58, 'GRIP', '#ffb02e', live && !s.esc); lamp(264, 62, 'SPORT', '#8fd0ff', live && s.drive === 1); lamp(334, 36, 'WET', '#8fd0ff', live && s.drive === 2); lamp(378, 44, 'BELT', '#ff4433', live && car.speed < .3 && !on);
    // odometer: the car's miles on little drums, tenths in white
    const miles = (this.trip / 1609.34 + { midship: 41873, gt: 58214, fins: 36107, shark: 47291, burgundy: 62540 }[this.spec.id]) % 1e5, text = String(Math.floor(miles)).padStart(5, '0') + Math.floor(miles % 1 * 10), step = 25; g.font = '600 25px ui-monospace, Consolas, monospace';
    for (let i = 0; i < 6; i++) { const x = 164 + i * step, tenth = i > 4; g.fillStyle = tenth ? '#dcd8cc' : '#17181a'; g.fillRect(x, 44, step - 2, 28); g.fillStyle = tenth ? '#17181a' : warm ? '#ffd9a0' : '#efece2'; g.fillText(text[i], x + step / 2 - 1, 67); }
    g.font = '600 15px system-ui'; g.fillStyle = '#8c8f94'; g.textAlign = 'left'; g.fillText('MILES', 322, 64); if (!on) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, w, h); } t.needsUpdate = true;
  }
  /** The radio of the older cars: a long scale with a needle, or green figures in the eighties car. Switched functions show here for a moment. */
  scale(s, on, time) {
    const { g, t, w, h } = this.small, words = this.words && time < this.words[1] ? this.words[0] : ''; g.textBaseline = 'middle'; g.textAlign = 'left';
    if (this.spec.radio === 'lcd') {
      g.fillStyle = '#071009'; g.fillRect(0, 0, w, h); if (on || s.radio) { const c = '#7dffb0'; g.shadowColor = c; g.shadowBlur = 8; if (words) { g.fillStyle = c; g.font = '600 30px ui-monospace, Consolas, monospace'; g.fillText(words.toUpperCase().slice(0, 27), 16, h / 2 + 2, w - 32); } else { bars(g, s.radio ? STATIONS[s.station][0].padStart(5, ' ').replace('.', '') : new Date().toTimeString().slice(0, 5).replace(':', ''), 24, 18, 34, 54, 46, c, '#0d2616'); g.fillStyle = c; if (s.radio) { g.fillRect(198, 66, 7, 7); g.font = '600 24px system-ui'; g.fillText('FM', 258, 30); g.fillText('TAPE', 258, 62); g.font = '600 25px system-ui'; g.fillText(STATIONS[s.station][1].toUpperCase(), 336, h / 2, w - 350); } else { g.font = '600 26px system-ui'; g.fillText('RADIO OFF', 258, h / 2); } } g.shadowBlur = 0; }
    } else {
      const lit = on || s.radio, glow = lit ? '#ffe2a6' : '#7d745f', x = (f) => 24 + (f - 87.5) / 21 * (w - 48); g.fillStyle = lit ? '#2a1c08' : '#0e0c08'; g.fillRect(0, 0, w, h); if (lit) { const a = g.createRadialGradient(w / 2, h * 1.1, 10, w / 2, h * .9, w * .62); a.addColorStop(0, 'rgba(255,176,70,.55)'); a.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = a; g.fillRect(0, 0, w, h); }
      g.fillStyle = g.strokeStyle = glow; if (words) { g.font = '600 32px system-ui'; g.textAlign = 'center'; g.fillText(words, w / 2, h / 2 + 2, w - 24); } else { g.textAlign = 'center'; g.font = '700 25px system-ui'; for (const f of [88, 92, 96, 100, 104, 108]) g.fillText(f, x(f), 24); g.lineWidth = 2; for (let f = 88; f <= 108; f++) { const big = f % 4 === 0; g.beginPath(); g.moveTo(x(f), 44); g.lineTo(x(f), big ? 60 : 53); g.stroke(); } g.font = '600 17px system-ui'; g.fillText(s.radio ? STATIONS[s.station][1] : 'off', w / 2, 76); const to = +STATIONS[s.station][0]; this.pointer = (this.pointer ?? to) + (to - (this.pointer ?? to)) * .35; g.fillStyle = '#ff4a2e'; g.fillRect(x(this.pointer) - 2.5, 6, 5, h - 12); }
    }
    g.textBaseline = 'alphabetic'; t.needsUpdate = true;
  }
  /** The radio's own display, and the air display between the knobs. */
  strip(s, on) {
    const { g, t, w, h } = this.small; g.fillStyle = '#04070a'; g.fillRect(0, 0, w, h); g.textBaseline = 'middle';
    if (this.time) { if (on || s.radio) { g.shadowColor = '#4dffd0'; g.shadowBlur = 6; g.fillStyle = '#5affd2'; g.font = '700 38px ui-monospace, Consolas, monospace'; g.textAlign = 'left'; g.fillText(s.radio ? STATIONS[s.station][0] : '--.-', 14, h / 2 + 2); g.font = '600 22px system-ui'; g.textAlign = 'right'; g.fillText(s.radio ? STATIONS[s.station][1] : 'RADIO OFF', w - 14, h / 2 + 2); g.shadowBlur = 0; } }
    else if (on) { g.fillStyle = '#8fd0ff'; g.font = '700 58px system-ui'; g.textAlign = 'left'; g.fillText(s.tempL + '°', 16, h * .42); g.textAlign = 'right'; g.fillText(s.tempR + '°', w - 12, h * .42); g.textAlign = 'center'; g.font = '600 22px system-ui'; g.fillText(s.def ? 'windscreen' : AIR[s.air], w / 2, h * .30); for (let i = 0; i < 5; i++) { g.fillStyle = i < (s.def ? 5 : s.fan) ? '#8fd0ff' : '#1c3347'; g.fillRect(w / 2 - 52 + i * 22, h * .74 - 6 - i * 5, 14, 14 + i * 5); } g.font = '600 18px system-ui'; for (const [x, a, v] of [[70, 'A/C', s.ac], [w - 70, 'AUTO', s.auto]]) { g.fillStyle = v ? '#ffb65a' : '#33485c'; g.fillText(a, x, h * .86); } }
    g.textBaseline = 'alphabetic'; t.needsUpdate = true;
  }
  dispose() { for (const d of [this.screen, this.info, this.small]) d?.t.dispose(); }
  /** The car that drives itself has one screen: the map with the way on it, and how long it still takes. */
  guide(car, on, mph, s, others, time) {
    const { g, t, w, h } = this.screen, way = this.way, big = !!this.map.wide && !this.map.course, side = 236; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0a0d12'; g.fillRect(0, 0, w, h); const text = (x, y, words, font, colour, align = 'left') => { g.font = font; g.fillStyle = colour; g.textAlign = align; g.fillText(words, x, y); };
    if (!on && !way) { text(w / 2, h / 2 + 6, 'Good day', '500 46px system-ui', '#d9b77a', 'center'); t.needsUpdate = true; return; }
    if (big) {
      const C = plan(this.map), z = s.zoom ? 2.4 : 1.35, [cx, cy] = C.at(car.x, car.z), mx = side + (w - side) / 2, my = h * .60; g.save(); g.beginPath(); g.rect(side, 0, w - side, h); g.clip(); g.translate(mx, my); g.rotate(car.yaw); g.scale(z, z); g.translate(-cx, -cy); g.fillStyle = '#0c2233'; g.fillRect(cx - w * 2, cy - h * 2, 4 * w, 4 * h); g.drawImage(C.c, 0, 0);
      if (way?.line.length > 1) { g.lineJoin = g.lineCap = 'round'; for (const [colour, wide] of [['#0b1a33', 8], ['#4d9bff', 5]]) { g.beginPath(); way.line.forEach(([x, q], i) => { const p = C.at(x, q); i ? g.lineTo(...p) : g.moveTo(...p); }); g.strokeStyle = colour; g.lineWidth = wide; g.stroke(); } const [a, b] = C.at(...way.line.at(-1)); g.fillStyle = '#fff'; g.beginPath(); g.arc(a, b, 6, 0, 7); g.fill(); g.fillStyle = '#4d9bff'; g.beginPath(); g.arc(a, b, 3.6, 0, 7); g.fill(); }
      for (const o of others) this.dot(g, o.x, o.z, o.yaw, '#ff7ab8', C.at); g.restore(); g.fillStyle = '#d9b77a'; g.strokeStyle = '#0a0d12'; g.lineWidth = 4; g.beginPath(); g.moveTo(mx, my - 24); g.lineTo(mx + 17, my + 18); g.lineTo(mx, my + 8); g.lineTo(mx - 17, my + 18); g.closePath(); g.stroke(); g.fill();
    } else text(side + (w - side) / 2, h / 2, 'No map of this place', '500 26px system-ui', '#6d7d93', 'center');
    const fade = g.createLinearGradient(side, 0, side + 46, 0); fade.addColorStop(0, '#0a0d12'); fade.addColorStop(1, 'rgba(10,13,18,0)'); g.fillStyle = fade; g.fillRect(side, 0, 46, h); text(26, 46, new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }), '500 25px system-ui', '#aab4c2');
    if (way) { text(26, 116, minutes(way.time), '600 58px system-ui', '#fff'); text(26, 152, miles(way.left), '500 26px system-ui', '#aab4c2'); text(26, 226, way.halt ? 'Stopped' : 'Taking you to', '500 21px system-ui', way.halt ? '#ffb65a' : '#d9b77a'); g.font = '600 29px system-ui'; const name = way.name || 'Your place'; g.fillStyle = '#fff'; g.textAlign = 'left'; const cut = name.split(' '), rows = []; for (const q of cut) { const r = rows.at(-1); if (r && g.measureText(r + ' ' + q).width < side - 34) rows[rows.length - 1] = r + ' ' + q; else rows.push(q); } rows.slice(0, 2).forEach((r, i) => g.fillText(r, 26, 262 + i * 34)); }
    else { text(26, 116, 'Where to?', '600 41px system-ui', '#fff'); text(26, 156, 'Press MAP below,', '500 21px system-ui', '#aab4c2'); text(26, 184, 'or the M key.', '500 21px system-ui', '#aab4c2'); }
    text(26, h - 34, Math.round(mph), '600 50px system-ui', '#fff'); g.font = '600 50px system-ui'; const wide = g.measureText(String(Math.round(mph))).width; text(34 + wide, h - 34, 'mph', '500 21px system-ui', '#aab4c2');
    if (this.words && time < this.words[1]) { g.font = '600 27px system-ui'; const wide = Math.max(220, g.measureText(this.words[0]).width + 56); g.fillStyle = 'rgba(38,52,78,.96)'; g.beginPath(); g.roundRect(w / 2 - wide / 2, h / 2 - 36, wide, 72, 12); g.fill(); text(w / 2, h / 2 + 9, this.words[0], '600 27px system-ui', '#fff', 'center'); } t.needsUpdate = true;
  }
  /** The wide screen across the round display: the map on the left, the car in the middle, the radio on the right. */
  glass(car, on, s, others, time) {
    const { g, t, w, h } = this.screen, c = w / 2, m = h / 2, big = !!this.map.wide && !this.map.course, text = (x, y, words, font, colour, align = 'center', wide) => { g.font = font; g.fillStyle = colour; g.textAlign = align; g.fillText(words, x, y, wide); }, clock = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }), [hz, station] = STATIONS[s.station];
    g.setTransform(1, 0, 0, 1, 0, 0); g.textBaseline = 'alphabetic';
    if (!on) { const f = g.createLinearGradient(0, 0, w, 0); f.addColorStop(0, '#04080c'); f.addColorStop(.5, '#0b2a3a'); f.addColorStop(1, '#04080c'); g.fillStyle = f; g.fillRect(0, 0, w, h); text(c, 150, clock, '600 92px system-ui', '#e4f3fb'); text(c, 206, 'PEPPERMINT', '600 30px system-ui', '#6fc3e0'); text(c, 262, s.radio ? `♪ ${hz}  ${station}` : 'Red switch to start', '500 27px system-ui', '#8fa9b8'); }
    else {
      let f = g.createLinearGradient(300, 0, w, h); f.addColorStop(0, '#9ed6ec'); f.addColorStop(.45, '#3f9fce'); f.addColorStop(1, '#0f4f86'); g.fillStyle = f; g.fillRect(0, 0, w, h);
      g.save(); g.beginPath(); g.rect(0, 0, 400, h); g.clip(); const z = big ? (s.zoom ? 2.6 : 1.1) : s.zoom ? 3.2 : 1.5, C = big ? plan(this.map) : { at: this.at, c: this.base }, [cx, cy] = C.at(car.x, car.z), mx = 196, my = m; g.setTransform(z, 0, 0, z, mx - z * cx, my - z * cy); g.fillStyle = big ? '#0c2233' : '#101722'; g.fillRect(cx - w * 2, cy - w * 2, 4 * w, 4 * w); g.drawImage(C.c, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
      const spot = (o, colour, k) => { const [a, b] = C.at(o.x, o.z); g.save(); g.translate(mx + (a - cx) * z, my + (b - cy) * z); g.scale(k, k); this.dot(g, 0, 0, o.yaw, colour, () => [0, 0]); g.restore(); }; for (const o of others) spot(o, '#ff7ab8', 1.3); spot(car, '#ff4a3a', 1.6);
      f = g.createLinearGradient(290, 0, 400, 0); f.addColorStop(0, 'rgba(110,188,220,0)'); f.addColorStop(1, 'rgba(110,188,220,1)'); g.fillStyle = f; g.fillRect(290, 0, 110, h); g.fillStyle = 'rgba(6,14,22,.84)'; g.fillRect(0, h - 44, 312, 44); text(188, h - 14, big ? roadName(this.map, car.x, car.z) : 'Lakeside Loop', '600 23px system-ui', '#eaf5fb', 'center', 216); g.restore();
      // the car in its two rings
      for (const [r, a] of [[158, 'rgba(205,238,250,.30)'], [136, 'rgba(8,50,78,.50)'], [112, 'rgba(12,72,108,.62)']]) { g.fillStyle = a; g.beginPath(); g.arc(c, m, r, 0, 7); g.fill(); } text(c, 78, MODES[s.drive].toUpperCase(), '700 23px system-ui', s.drive === 1 ? '#ffb05a' : '#ffe27a'); text(c, 112, (this.trip / 1609.34).toFixed(1) + ' mi', '700 30px system-ui', '#fff'); this.picture(g, c, 236, 176);
      // radio, time and temperature
      text(w - 44, 44, clock, '600 24px system-ui', '#fff', 'right'); text(622, 44, s.tempL + '°', '600 24px system-ui', '#e9f7ff', 'left'); const x = 735; g.lineWidth = 5; g.lineCap = 'round'; g.strokeStyle = s.radio ? '#fff' : 'rgba(255,255,255,.45)'; g.beginPath(); g.moveTo(x, 108); g.lineTo(x, 142); g.stroke(); for (const r of [17, 31]) for (const q of [0, Math.PI]) { g.beginPath(); g.arc(x, 104, r, q - .75, q + .75); g.stroke(); } g.beginPath(); g.arc(x, 104, 5, 0, 7); g.fillStyle = g.strokeStyle; g.fill();
      if (s.radio) { text(x, 200, hz, '700 48px system-ui', '#fff'); text(x, 236, station, '600 26px system-ui', '#e9f7ff', 'center', 230); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x - 80, 258, 160, 7); g.fillStyle = '#fff'; g.fillRect(x - 80, 258, 160 * s.volume, 7); } else text(x, 200, 'Radio off', '600 32px system-ui', '#e9f7ff');
    }
    if (this.words && time < this.words[1]) { g.font = '600 38px system-ui'; const wide = Math.min(780, Math.max(300, g.measureText(this.words[0]).width + 72)); g.fillStyle = 'rgba(7,34,52,.96)'; g.beginPath(); g.roundRect(c - wide / 2, m - 48, wide, 96, 22); g.fill(); text(c, m + 14, this.words[0], '600 38px system-ui', '#fff', 'center', wide - 44); } t.needsUpdate = true;
  }
  /** The car from the side in its own color, standing on the line y. */
  picture(g, x, y, wide) {
    const k = wide / 200; g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = 'rgba(4,20,34,.5)'; g.beginPath(); g.ellipse(0, 1, 98, 6, 0, 0, 7); g.fill();
    g.fillStyle = this.tone ?? '#7d2038'; g.beginPath(); g.moveTo(-96, -14); g.quadraticCurveTo(-98, -40, -88, -45); g.lineTo(-46, -51); g.lineTo(84, -52); g.quadraticCurveTo(97, -44, 96, -14); g.closePath(); g.fill(); g.fillStyle = '#12161b'; g.beginPath(); g.moveTo(-50, -50); g.lineTo(-26, -75); g.lineTo(78, -76); g.lineTo(88, -51); g.closePath(); g.fill(); g.fillStyle = '#9fc4d6'; for (const q of [[-40, -52, -21, -71, 14, -72, 14, -52], [20, -52, 20, -72, 52, -72, 56, -52], [62, -52, 58, -72, 73, -72, 79, -52]]) { g.beginPath(); g.moveTo(q[0], q[1]); for (let i = 2; i < 8; i += 2) g.lineTo(q[i], q[i + 1]); g.closePath(); g.fill(); }
    g.fillStyle = '#f2f1ec'; g.beginPath(); g.moveTo(-28, -74); g.quadraticCurveTo(24, -86, 86, -77); g.lineTo(80, -73); g.closePath(); g.fill(); g.fillStyle = '#12161b'; g.fillRect(-95, -16, 190, 6); for (const a of [-60, 60]) { g.beginPath(); g.arc(a, -15, 21, 0, 7); g.fillStyle = '#12161b'; g.fill(); g.beginPath(); g.arc(a, -15, 11.5, 0, 7); g.fillStyle = '#c9d2d8'; g.fill(); g.beginPath(); g.arc(a, -15, 4, 0, 7); g.fillStyle = '#12161b'; g.fill(); }
    g.fillStyle = this.head ? '#fffbe0' : '#e6edf0'; g.beginPath(); g.ellipse(-87, -36, 5, 7, 0, 0, 7); g.fill(); g.fillStyle = '#e03a2e'; g.fillRect(89, -42, 6, 13); g.restore();
  }
  /** The long display behind the wheel: engine speed on the left, road speed in the blue disc, fuel on the right. */
  pill(car, on, rpm, gear, mph) {
    const { g, t, w, h } = this.info, c = w / 2, m = h / 2 + 2, text = (x, y, words, font, colour, align = 'center') => { g.font = font; g.fillStyle = colour; g.textAlign = align; g.fillText(words, x, y); }; let f = g.createRadialGradient(c, m, 40, c, m, 330); f.addColorStop(0, on ? '#0f4360' : '#0a1822'); f.addColorStop(1, '#050b11'); g.fillStyle = f; g.fillRect(0, 0, w, h); t.needsUpdate = true;
    if (!on) { text(c, m + 10, 'P', '700 74px system-ui', '#4f7186'); return; } const at = (a, k) => [c + Math.cos(a) * 278 * k, m + Math.sin(a) * 142 * k], bar = (a, b, k, width, colour) => { g.strokeStyle = colour; g.lineWidth = width; g.lineCap = 'butt'; g.beginPath(); for (let i = 0; i <= 4; i++) { const p = at(a + (b - a) * i / 4, k); i ? g.lineTo(...p) : g.moveTo(...p); } g.stroke(); };
    const from = Math.PI - .98, all = 1.96, top = this.spec.dial.rpm, red = this.spec.engine.full / top, N = 40; for (let i = 0; i < N; i++) { const k = i / N, a = from + all * k, lit = rpm / top > k; bar(a, a + all / N * .72, 1, lit ? 20 : 9, k >= red ? (lit ? '#ff4a38' : '#7a241c') : lit ? '#d9f3ff' : '#2b5468'); }
    for (let i = 0; i <= 8; i += 1) { const [x, y] = at(from + all * i / 8, .85); text(x, y + 8, i, '600 23px system-ui', i > 6 ? '#ff7a6a' : '#cfe6f2'); } for (let i = 0; i < 12; i++) { const a = .62 - 1.24 * i / 12; bar(a, a - .078, 1, i < 9 ? 14 : 7, i < 9 ? (i < 2 ? '#ff8a5a' : '#d9f3ff') : '#2b5468'); } text(at(.70, .90)[0], at(.70, .90)[1] + 6, 'E', '600 20px system-ui', '#cfe6f2'); text(at(-.70, .90)[0], at(-.70, .90)[1] + 8, 'F', '600 20px system-ui', '#cfe6f2');
    f = g.createRadialGradient(c, m - 20, 10, c, m, 98); f.addColorStop(0, '#46c6ea'); f.addColorStop(1, '#0f6d9c'); g.fillStyle = f; g.beginPath(); g.arc(c, m, 96, 0, 7); g.fill(); g.strokeStyle = 'rgba(200,238,252,.65)'; g.lineWidth = 3; g.stroke(); text(c, m + 22, Math.round(mph), '700 88px system-ui', '#fff'); text(c, m + 58, 'mph', '600 24px system-ui', '#d8f2fc');
    const still = mph < 1 && !car.gas; text(c - 138, m + 14, car.reversing ? 'R' : still ? 'P' : 'D' + gear, '700 42px system-ui', car.brake > .3 ? '#ff8d80' : '#fff'); text(c + 140, m - 6, (this.trip / 1609.34).toFixed(1), '700 32px system-ui', '#fff'); text(c + 140, m + 22, 'miles', '500 20px system-ui', '#a9cbdc');
    text(c, 44, new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }), '600 26px system-ui', '#e4f3fb'); this.lamps(g, c, h - 22, 48, on, 23);
  }
  /** The little displays in the three climate dials. */
  dials(s, on) {
    const { g, t, w, h } = this.small, red = on ? '#ff5533' : '#5c2015', dim = on ? '#4a1a10' : '#1c0a07', text = (x, y, words, size, colour = red) => { g.font = `700 ${size}px system-ui`; g.fillStyle = colour; g.textAlign = 'center'; g.fillText(words, x, y); }; g.fillStyle = '#050304'; g.fillRect(0, 0, w, h); t.needsUpdate = true;
    for (const [x, v, r] of [[w / 2 - 253, s.tempL, 58], [w / 2 + 253, s.tempR, 58]]) { text(x, h / 2 + 17, v + '°', 50); const n = 9; for (let i = 0; i < n; i++) { const a = Math.PI * (.75 + 1.5 * i / (n - 1)); g.fillStyle = (v - 60) / 25 >= i / (n - 1) - .01 ? red : dim; g.beginPath(); g.arc(x + Math.cos(a) * r, h / 2 + Math.sin(a) * r, 4.6, 0, 7); g.fill(); } }
    const c = w / 2; text(c, h / 2 - 14, s.auto ? 'AUTO' : 'FAN', 34); for (let i = 0; i < 5; i++) { g.fillStyle = i < s.fan ? red : dim; g.fillRect(c - 42 + i * 18, h / 2 + 24 - i * 5, 12, 12 + i * 5); } text(c, h / 2 + 66, ['FACE', 'FEET', 'BOTH', 'GLASS'][s.air], 24, on ? '#ff8a5a' : red);
  }
  drawMap(w, h) {
    const r = this.map.road, xs = r.map((p) => p.x), zs = r.map((p) => p.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), k = Math.min((w - 210) / (x1 - x0), (h - 86) / (z1 - z0));
    // north-up map seen from above: +X to the left would be mirrored, so draw X right to left
    this.at = (x, z) => [w - 34 - (x - x0) * k, h - 30 - (z - z0) * k];
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    g.fillStyle = '#101722'; g.fillRect(0, 0, w, h); g.fillStyle = '#17212f'; g.fillRect(0, 0, w, 44); g.strokeStyle = '#1b2738'; g.lineWidth = 1; for (let i = 0; i < w; i += 40) { g.beginPath(); g.moveTo(i, 44); g.lineTo(i, h); g.stroke(); } for (let i = 60; i < h; i += 40) { g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
    const [lx, lz] = this.at(66, 6); g.fillStyle = '#1f4a6b'; g.beginPath(); g.ellipse(lx, lz, 52 * k, 46 * k, 0, 0, 7); g.fill();
    const line = (width, colour) => { g.strokeStyle = colour; g.lineWidth = width; g.lineJoin = 'round'; g.beginPath(); r.forEach((p, i) => { const [a, b] = this.at(p.x, p.z); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); g.stroke(); };
    line(13, '#3a4c66'); line(8, '#c9d6e8'); const [px, pz] = this.at(-24, 0); g.fillStyle = '#4aa3ff'; g.beginPath(); g.roundRect(px - 13, pz - 13, 26, 26, 6); g.fill(); g.fillStyle = '#fff'; g.font = '600 19px system-ui'; g.textAlign = 'center'; g.fillText('P', px, pz + 7);
    return c;
  }
  /** Small warning lights: signals, parking brake, stability control off, cruise control, sport or wet mode. */
  lamps(g, x, y, step, on, size = 15) {
    const [left, right, s] = this.flags ?? []; if (!s) return; const lit = on ? [[left, '◀', '#4be08a'], [s.park, 'P', '#ff5046'], [!s.esc, 'ESC', '#ffb02e'], [s.cruise, 'CC', '#4be08a'], [s.drive, MODES[s.drive][0], '#8fd0ff'], [right, '▶', '#4be08a']] : [];
    g.font = `700 ${size}px system-ui`; g.textAlign = 'center'; lit.forEach(([v, name, colour], i) => { g.fillStyle = v ? colour : '#1a222e'; g.fillText(name, x + (i - 2.5) * step, y); });
  }
  dot(g, x, z, yaw, colour, at = this.at) { const [a, b] = at(x, z); g.save(); g.translate(a, b); g.rotate(-yaw); g.fillStyle = colour; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  update(dt, car, { time, on, others = [], rpm = 0, gear = 1, s, left, right, head = false, tone = null }) {
    this.now = time; this.trip += car.speed * dt;
    const mph = Math.abs(car.forward) * 2.23694, clock = new Date(s.now), hours = this.time ? 0 : clock.getUTCHours() % 12 + clock.getUTCMinutes() / 60, calm = 1 - Math.exp(-dt * 1.6), rev = rpm / this.spec.engine.top; this.heat = (this.heat ?? .28) + ((on ? .52 : .16) - (this.heat ?? .28)) * (1 - Math.exp(-dt * .06));
    for (const n of this.needles) { const f = { rpm: rpm / this.spec.dial.rpm, speed: on ? mph / this.spec.dial.mph : 0, fuel: on ? .72 : 0, temp: on ? this.heat : 0, oil: on ? .30 + .45 * Math.min(1, rev * 1.5) : 0, volt: on ? .62 + .03 * Math.sin(time * .7) : .30, hour: hours / 12, minute: hours % 1 }[n.job] ?? 0; n.a = /rpm|speed|hour|minute/.test(n.job) ? f : n.a + (f - n.a) * calm; n.o.rotation.z = n.from + (n.to - n.from) * clamp(n.a, 0, 1); }
    if (time < this.next) return; this.next = time + .1; const glow = s.dim * (on ? 1 : .55); for (const d of [this.screen, this.info, this.small]) d?.m.color.setScalar(.85 * glow); this.flags = [left, right, s]; this.head = head; this.tone = tone; if (this.old) { this.windows(car, on, s, mph); this.scale(s, on, time); return; } if (this.small) this.round ? this.dials(s, on) : this.strip(s, on);
    if (this.time) { this.circuits(time, mph, on, s); return; } if (this.spec.auto) { this.guide(car, on, mph, s, others, time); return; } if (this.round) { this.glass(car, on, s, others, time); this.pill(car, on, rpm, gear, mph); return; }
    const { g, t, w, h } = this.screen; g.setTransform(1, 0, 0, 1, 0, 0); const big = !!this.map.wide && !this.map.course; if (big) { const C = plan(this.map), z = s.zoom ? 2.1 : .8, [cx, cy] = C.at(car.x, car.z); g.setTransform(z, 0, 0, z, w * .56 - z * cx, h * .54 - z * cy); g.fillStyle = '#0c2233'; g.fillRect(cx - w * 2, cy - h * 2, 4 * w, 4 * h); g.drawImage(C.c, 0, 0); this.dot(g, car.x, car.z, car.yaw, '#ff3b30', C.at); for (const o of others) this.dot(g, o.x, o.z, o.yaw, '#ff7ab8', C.at); g.setTransform(1, 0, 0, 1, 0, 0); } else if (s.zoom) { const [cx, cy] = this.at(car.x, car.z); g.setTransform(2.6, 0, 0, 2.6, w * .56 - 2.6 * cx, h * .54 - 2.6 * cy); g.fillStyle = '#101722'; g.fillRect(-w, -h, 3 * w, 3 * h); }
    if (!big) { g.drawImage(this.base, 0, 0); this.dot(g, car.x, car.z, car.yaw, '#ff3b30'); for (const o of others) this.dot(g, o.x, o.z, o.yaw, '#ff7ab8'); } g.setTransform(1, 0, 0, 1, 0, 0);
    const d = new Date(), box = (x, y, a, b, c = 'rgba(16,23,34,.86)') => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, a, b, 10); g.fill(); }; if (s.zoom || big) box(0, 0, w, 44); box(8, h - 98, 112, 90); box(w - 306, h - 44, 298, 36);
    g.textAlign = 'left'; g.fillStyle = '#e8eef7'; g.font = '600 21px system-ui'; g.fillText(big ? roadName(this.map, car.x, car.z) : 'Lakeside Loop', 18, 30); g.textAlign = 'right'; g.fillText(d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }), w - 18, 30); g.textAlign = 'left'; g.font = '700 58px system-ui'; g.fillText(Math.round(mph), 18, h - 44); g.font = '500 18px system-ui'; g.fillStyle = '#9fb0c8'; g.fillText('mph', 20, h - 20);
    g.font = '600 18px system-ui'; g.fillStyle = s.radio ? '#8fd0ff' : '#6d7d93'; g.fillText(s.radio ? '♪ ' + STATIONS[s.station].join('  ') : 'Radio off', w - 294, h - 20); g.textAlign = 'right'; g.fillStyle = '#c4cfde'; g.fillText(s.tempL + '°', w - 18, h - 20);
    if (this.words && time < this.words[1]) { g.font = '600 27px system-ui'; const wide = Math.max(220, g.measureText(this.words[0]).width + 56); box(w / 2 - wide / 2, h / 2 - 36, wide, 72, 'rgba(38,52,78,.96)'); g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(this.words[0], w / 2, h / 2 + 9); }
    t.needsUpdate = true; this.flags = [left, right, s];
    if (this.wide) { this.cluster(car, on, rpm, gear, mph); return; }
    const i = this.info, q = i.g; q.fillStyle = '#05080d'; q.fillRect(0, 0, i.w, i.h); q.textAlign = 'center'; q.fillStyle = '#9fb0c8'; q.font = '500 22px system-ui'; q.fillText('MPH', i.w / 2, 40); q.fillStyle = '#fff'; q.font = '700 84px system-ui'; q.fillText(Math.round(mph), i.w / 2, 122);
    q.fillStyle = car.brake > .3 ? '#ff5046' : '#4aa3ff'; q.beginPath(); q.roundRect(i.w / 2 - 42, 146, 84, 74, 12); q.fill(); q.fillStyle = '#fff'; q.font = '700 58px system-ui'; q.fillText(!on ? 'P' : car.reversing ? 'R' : mph < 1 && !car.gas ? 'P' : gear, i.w / 2, 203); q.fillStyle = '#9fb0c8'; q.font = '500 24px system-ui'; q.fillText('TRIP ' + (this.trip / 1609.34).toFixed(1) + ' mi', i.w / 2, 278); this.lamps(q, i.w / 2, 310, 26, on); i.t.needsUpdate = true;
  }
}
