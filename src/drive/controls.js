// The switches, knobs, lamps, windows, wipers and soft top of one car: what each is called, its state, and how it moves and lights up.
import * as THREE from 'three';
import { clamp, mix } from './map.js';

const D = Math.PI / 180;
/** Milliseconds for a date, for any year from 0 to 9999. */
export function stamp(y, mo, d, h = 0, mi = 0) { const t = new Date(Date.UTC(2000, mo - 1, d, h, mi)); t.setUTCFullYear(y, mo - 1, d); return t.getTime(); }
const FIRST = stamp(0, 1, 1), LAST = stamp(9999, 12, 31, 23, 59);
// name: [at the start, lowest, highest]
const FIELDS = {
  radio: [0, 0, 1], station: [0, 0, 5], volume: [.6, 0, 1], fan: [1, 0, 5], tempL: [72, 60, 85], tempR: [72, 60, 85], ac: [1, 0, 1], auto: [1, 0, 1], air: [0, 0, 3], def: [0, 0, 1], seatL: [0, 0, 3], seatR: [0, 0, 3],
  winL: [0, 0, 1], winR: [0, 0, 1], top: [0, 0, 1], lock: [0, 0, 1], dome: [0, 0, 1], wipers: [0, 0, 3], drive: [0, 0, 2], esc: [1, 0, 1], park: [0, 0, 1], cruise: [0, 0, 1], zoom: [0, 0, 1], dim: [1, .25, 1],
  circuits: [1, 0, 1], flux: [0, 0, 1], set: [0, 0, 1], dest: [stamp(1985, 10, 26, 1, 21), FIRST, LAST], now: [stamp(1985, 10, 26, 1, 22), FIRST, LAST], last: [stamp(1985, 10, 26, 1, 20), FIRST, LAST],
};
export function fresh(spec) { const s = { typed: '' }; for (const k in FIELDS) s[k] = FIELDS[k][0]; if (spec.roof) s.winL = s.winR = 1; return s; }
/** Takes over a state that another computer sent: only known names, only sensible values. */
export function clean(o, spec) { const s = fresh(spec); if (!o || typeof o !== 'object') return s; for (const k in FIELDS) if (Number.isFinite(o[k])) s[k] = clamp(o[k], FIELDS[k][1], FIELDS[k][2]); if (typeof o.typed === 'string') s.typed = o.typed.replace(/\D/g, '').slice(0, 12); return s; }

/** 'win_l_2_p' is the second left-window switch on the passenger's door: it does what 'win_l' does. */
export const job = (id) => id.replace(/_p$/, '').replace(/_\d$/, '');
export const MODES = ['Normal', 'Sport', 'Wet'], AIR = ['face', 'feet', 'face and feet', 'windscreen'], WIPE = ['off', 'slow', 'medium', 'fast'];
export const STATIONS = [['88.1', 'Night Drive'], ['91.5', 'Slow Rain'], ['95.3', 'Garage'], ['99.7', 'Quiet Keys'], ['103.1', 'Pulse'], ['107.9', 'Blue Room']];
const on = (v) => (v ? 'on' : 'off'), up = (v) => (v > .5 ? 'closed' : 'open'), heat = (v) => (v ? 'heat ' + v : 'off'), radio = (s) => (s.radio ? STATIONS[s.station].join(' ') : 'off');
// job: [name, value(state, live)]
const NAMES = {
  start: ['Engine', (s, l) => on(l.on)], lights: ['Headlights', (s, l) => on(l.head)], signal: ['Turn signals', (s, l) => (l.left && l.right ? 'hazard' : l.left ? 'left' : l.right ? 'right' : 'off')], hazard: ['Hazard lights', (s, l) => on(l.left && l.right)], wipers: ['Wipers', (s) => WIPE[s.wipers]], horn: ['Horn'],
  radio: ['Radio', radio], station: ['Station', radio], next: ['Next station', radio], prev: ['Station before', radio], volume: ['Volume', (s) => Math.round(s.volume * 100) + '%'], volup: ['Louder', (s) => Math.round(s.volume * 100) + '%'], voldown: ['Quieter', (s) => Math.round(s.volume * 100) + '%'], mute: ['Mute all sound', (s, l) => on(l.muted)],
  temp_l: ['Temperature', (s) => s.tempL + '°'], temp_r: ["Passenger's temperature", (s) => s.tempR + '°'], fan: ['Fan', (s) => s.fan || 'off'], ac: ['Air conditioning', (s) => on(s.ac)], auto: ['Automatic air', (s) => on(s.auto)], mode: ['Air to', (s) => AIR[s.air]], def: ['Clear the windscreen', (s) => on(s.def)], seat_l: ['Your seat', (s) => heat(s.seatL)], seat_r: ["Passenger's seat", (s) => heat(s.seatR)],
  win_l: ['Left window', (s) => up(s.winL)], win_r: ['Right window', (s) => up(s.winR)], top: ['Roof', (s) => up(s.top)], lock: ['Doors', (s) => (s.lock ? 'locked' : 'unlocked')], release: ['Open the door'], mirrors: ['Mirror angle', (s, l) => ['level', 'down', 'up'][l.tilt]], mirrorbtn: ['Mirror dimming', (s, l) => on(l.dimmed)], dome: ['Roof lamp', (s) => on(s.dome)], seatmove: ['Seat height', (s, l) => ['middle', 'high', 'low'][l.height]],
  map: ['Map', (s) => (s.zoom ? 'close' : 'whole road')], home: ['Home screen'], phone: ['Call the other player'], sport: ['Sport mode', (s) => on(s.drive === 1)], drivemode: ['Drive mode', (s) => MODES[s.drive]], esc: ['Stability control', (s) => on(s.esc)], park: ['Parking brake', (s) => on(s.park)],
  cruise: ['Cruise control', (s) => on(s.cruise)], con: ['Cruise control on'], coff: ['Cruise control off'], cset: ['Hold this speed', (s) => on(s.cruise)], cres: ['Back to the held speed', (s) => on(s.cruise)], shiftup: ['Shift up'], shiftdown: ['Shift down'],
  podgo: ['Where to? Opens the map'], podstop: ['Stop, or go on'], ambient: ['Ambient light', (s) => Math.round(s.dim * 100) + '%'],
  flight: ['Flight', (s, l) => on(l.flying)],
  timelever: ['Time circuits', (s) => on(s.circuits)], flux_on: ['Drive circuits on', (s) => on(s.flux)], flux_off: ['Drive circuits off', (s) => on(s.flux)], steam: ['Vent the reactor'], dimmer: ['Display brightness', (s) => Math.round(s.dim * 100) + '%'], rowd: ['Destination time: pick a famous date'], rowp: ['Destination time: today, to go home'], rowl: ['Last time departed: go back there'], keystar: ['Clear the date'], keyhash: ['Enter the date'],
};
for (let i = 0; i < 10; i++) NAMES['key' + i] = ['Key ' + i, (s) => (s.typed ? s.typed.padEnd(12, '·') : 'month, day, year, hour, minute')]; for (let i = 1; i < 7; i++) NAMES['preset' + i] = [`Station ${i}: ${STATIONS[i - 1][1]}`]; NAMES.preset7 = ['Radio off'];
export const known = (id) => !!NAMES[job(id)];
export const nameOf = (id) => NAMES[job(id)]?.[0] ?? id, valueOf = (id, state, live) => { const v = NAMES[job(id)]?.[1]?.(state, live); return v === undefined ? '' : String(v); };
/** Things only the person at the wheel may use. */
export const DRIVER = /^(flight|start|lights|signal|hazard|horn|cruise|con|coff|cset|cres|shiftup|shiftdown|park|sport|drivemode|esc)$/;
/** Things that change only what you see yourself. */
export const OWN = /^(podgo|seatmove|release|mirrors|mirrorbtn|mute)$/;
const KNOBS = /^(volume|station|temp|fan|mode|dimmer|mirrors)/;
export const twists = (id) => KNOBS.test(job(id));

const LAMP = /^(lamp[rygbv]|switch[rg]|lit|domelens|tubeg|ventglow)$/, SELF = /^(ambient|gauge|needle|ink|lit)$/;
export class Controls {
  /** nodes: every part of the model whose name starts with c_ */
  constructor(nodes, part, body, spec) {
    this.spec = spec; this.all = []; this.byId = new Map(); this.night = 0; const box = new THREE.Box3(), ball = new THREE.Sphere();
    for (const node of nodes) {
      const { kind = 'push', axis = [0, 0, 0], amount = 0, on: host } = node.userData, id = node.name.slice(2), c = { id, job: job(id), node, kind, amount, axis: new THREE.Vector3(...axis), base: node.position.clone(), lamps: [], p: 0, a: 0, held: 0 };
      box.makeEmpty(); node.traverse((o) => { if (!o.isMesh) return; o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox); o.castShadow = kind === 'top' || (kind === 'window' && false); o.receiveShadow = kind === 'top';
        const m = o.material; if (m.transparent) { m.depthWrite = false; m.side = THREE.DoubleSide; } if (!LAMP.test(m.name)) return; const own = o.material = m.clone(); own.emissive.copy(own.color); if (m.name !== 'domelens') own.color.multiplyScalar(m.name === 'tubeg' ? .5 : .22); own.emissiveIntensity = 0; c.lamps.push(own); });
      box.getBoundingSphere(ball); c.middle = ball.center.clone(); c.size = Math.min(ball.radius, .05); c.click = !/^(lamp|needle|wiper|top|window|popup)$/.test(kind) && known(id); c.small = c.click || kind === 'needle' || (kind === 'lamp' && !/reactor|tubes|vent|arch/.test(id));
      const p = part[host]; if (p) { p.updateMatrixWorld(true); p.attach(node); c.base.copy(node.position); } else body.add(node); this.all.push(c); this.byId.set(id, c);
    }
    // everything else in the cabin that glows by itself
    const seen = new Map(); this.self = []; for (const n of Object.keys(part).filter((k) => /^(interior|steering|door_|needle_)/.test(k))) part[n].traverse((o) => { if (!o.isMesh || !SELF.test(o.material.name) || this.all.some((c) => c.lamps.includes(o.material))) return; const m = o.material; if (!seen.has(m)) { const k = m.clone(); seen.set(m, k); this.self.push({ m: k, full: m.emissiveIntensity, kind: m.name }); } o.material = seen.get(m); });
    this.light = new THREE.PointLight(0xffe2b8, 0, 2.4, 1.6); this.light.position.set(0, spec.mirror.at[1] - .03, spec.hip.z + .22); body.add(this.light); this.wipe = 0; this.moved = { winL: null, winR: null, top: null }; this.risen = this.byId.has('popup') ? 0 : 1;
  }
  has(id) { return this.byId.has(id) && this.byId.get(id).click; }
  /** Moves a button under a finger. */
  kick(id, dir = 1) { const c = this.byId.get(id); if (c) { c.held = .16; c.dir = dir; } }
  /** The control under a point on the screen (pixels), or null. */
  pick(x, y, camera, width, height) {
    let best = null, least = 1; const at = new THREE.Vector3(), way = new THREE.Vector3(), eye = camera.getWorldPosition(new THREE.Vector3()), k = height / 2 / Math.tan(camera.fov * D / 2);
    for (const c of this.all) {
      if (!c.click) continue; at.copy(c.middle).applyMatrix4(c.node.matrixWorld); const far = at.distanceTo(eye); if (far > 3) continue; way.copy(c.axis).transformDirection(c.node.parent.matrixWorld); const facing = way.dot(at.clone().sub(eye).divideScalar(far)); if (c.kind === 'push' && facing < .04 && c.job !== 'dome' && c.job !== 'seatmove') continue; if (c.kind === 'turn' && facing > -.04) continue;
      const size = Math.max(11, c.size / far * k); at.project(camera); if (at.z > 1) continue; const sx = (at.x + 1) / 2 * width, sy = (1 - at.y) / 2 * height, d = Math.hypot(sx - x, sy - y) / size; if (d < least) { least = d; best = { id: c.id, side: x < sx ? -1 : 1, x: sx, y: sy }; }
    }
    return best;
  }
  /** s: state of the car. l: { on, head, left, right, flash, night, mph, rpm (0..1), gas, time, near, doors } */
  update(dt, s, l) {
    const ease = (v, to, r) => v + (to - v) * (1 - Math.exp(-dt * r)), blink = l.time % .7 < .4 ? 1 : 0, slide = (key, to, seconds) => { const v = this.moved[key] ?? to; return this.moved[key] = v + clamp(to - v, -dt / seconds, dt / seconds); }, winL = slide('winL', s.winL, 1.6), winR = slide('winR', s.winR, 1.6), top = slide('top', s.top, 4.2), back = 1 - .85 * l.night;
    if (s.wipers || this.wipe % 1 > .001) { const was = this.wipe; this.wipe += dt * [1.15, .55, .85, 1.35][s.wipers]; if (!s.wipers && Math.floor(this.wipe) > Math.floor(was)) this.wipe = 0; this.swept = Math.floor(this.wipe * 2) !== Math.floor(was * 2); } else { this.wipe = 0; this.swept = false; }
    const moving = top > .001 && top < .999, charge = Math.max(l.spark ?? 0, s.flux && l.on ? clamp(l.mph / 88, .12, 1) : 0), wave = .5 + .5 * Math.sin(l.time * (4 + 14 * charge));
    for (const c of this.all) {
      const n = c.node; if (c.small && !l.near) { n.visible = false; continue; } n.visible = true; c.held = Math.max(0, c.held - dt); c.p = ease(c.p, c.held > 0 ? 1 : 0, 30);
      if (c.kind === 'push') n.position.copy(c.base).addScaledVector(c.axis, c.amount * c.p);
      else if (c.kind === 'turn') { const to = { volume: s.volume * 4.6 - 2.3, station: s.station * .62, temp_l: (s.tempL - 72) * .19, temp_r: (s.tempR - 72) * .19, fan: s.fan * .55 - 1.2, mode: s.air * .7 - 1, dimmer: (s.dim - .25) * 5 - 1.6, lights: l.head ? 1 : 0, mirrors: (l.tilt ?? 0) * .7, start: l.on ? .95 : 0, wipers: s.wipers * .6, win_l: winL * 9, win_r: winR * 9 }[c.job] ?? 0; c.a = c.job.startsWith('win_') ? to : ease(c.a, to, 14); n.quaternion.setFromAxisAngle(c.axis, -c.a); }
      else if (c.kind === 'slide') { const to = { temp_l: (s.tempL - 60) / 25, fan: s.fan / 5, mode: s.air / 3, lights: l.head ? 1 : 0, top: s.top, esc: s.esc, sport: s.drive === 1 ? 1 : 0, park: s.park, lock: s.lock }[c.job] ?? 0; c.a = ease(c.a, to, 14); n.position.copy(c.base).addScaledVector(c.axis, c.amount * c.a); }      // sliders and knobs that pull out
      else if (c.kind === 'popup') { this.risen = clamp(this.risen + clamp((l.head ? 1 : 0) - this.risen, -dt / .62, dt / .62), 0, 1); const v = this.risen; n.quaternion.setFromAxisAngle(c.axis, c.amount * v * v * (3 - 2 * v)); }
      else if (c.kind === 'flip') { const to = { flux_on: s.flux ? -1 : 1, flux_off: s.flux ? 1 : -1, sport: s.drive === 1 ? 1 : 0, esc: s.esc ? 0 : 1, top: s.top ? 1 : 0, park: s.park ? 1 : 0, lights: l.head ? 1 : 0, hazard: l.left && l.right ? 1 : 0, def: s.def }[c.job] ?? 0; c.a = ease(c.a, to + c.p * .4, 22); n.quaternion.setFromAxisAngle(c.axis, c.amount * c.a); }
      else if (c.kind === 'lever') { const both = l.left && l.right, to = { signal: both ? 0 : l.left ? -1 : l.right ? 1 : 0, wipers: s.wipers * .5, park: s.park, timelever: s.circuits ? 1 : -1 }[c.job] ?? c.p; c.a = ease(c.a, to, 16); n.quaternion.setFromAxisAngle(c.axis, c.amount * c.a); }
      else if (c.kind === 'window') { const w = c.id.endsWith('_p') ? winR : winL; n.position.copy(c.base).addScaledVector(c.axis, 1 - w); n.visible = w > .02; }
      else if (c.kind === 'top') { const t = top * top * (3 - 2 * top); n.visible = top > .015; n.scale.set(1, mix(.12, 1, Math.min(1, t * 1.7)), mix(.06, 1, t)); }
      else if (c.kind === 'wiper') n.quaternion.setFromAxisAngle(c.axis, c.amount * (.5 - .5 * Math.cos(this.wipe * 2 * Math.PI)));
      else if (c.kind === 'needle') { c.a = ease(c.a, !l.on ? 0 : clamp((c.id === 'n_rads' ? .16 + .5 * charge + .1 * l.rpm : .22 + .25 * l.rpm + .4 * charge) + .025 * Math.sin(l.time * 7.3) + .015 * Math.sin(l.time * 17), 0, 1), 7); n.quaternion.setFromAxisAngle(c.axis, c.amount * (1 - 2 * c.a)); }
      if (c.lamps.length) { const v = this.lamp(c, s, l, { blink, moving, charge, wave }); for (const m of c.lamps) m.emissiveIntensity = v; }
    }
    for (const { m, full, kind } of this.self) m.emissiveIntensity = full * s.dim * (kind === 'ink' ? mix(1, 3.2, l.night) * (l.on ? 1 : .5) : l.on || l.head ? mix(1, .62, l.night) : kind === 'ambient' ? .12 : .05);
    const lamp = clamp(Math.max(s.dome, l.doors > .06 ? 1 : 0), 0, 1); this.glow = ease(this.glow ?? 0, lamp, 7); this.light.intensity = this.glow * mix(.35, .55, l.night);
  }
  /** How bright one lamp is. */
  lamp(c, s, l, { blink, moving, charge, wave }) {
    const full = 2.1, idle = l.on ? mix(.10, .30, l.night) * s.dim : .03, lit = (v) => (v ? full : idle);
    switch (c.job) {
      case 'start': return l.on ? 1.3 : .25 + .5 * (.5 + .5 * Math.sin(l.time * 3)); case 'hazard': return l.left && l.right ? full * l.flash + .1 : idle * 1.6; case 'lock': return lit(s.lock);
      case 'flight': return l.fold > .01 && l.fold < .99 ? full * blink : lit(l.flying);
      case 'ac': return lit(s.ac); case 'auto': return lit(s.auto); case 'mode': return lit(s.air); case 'def': return lit(s.def); case 'seat_l': return s.seatL ? full * (.3 + .23 * s.seatL) : idle; case 'seat_r': return s.seatR ? full * (.3 + .23 * s.seatR) : idle;
      case 'sport': return lit(s.drive === 1); case 'esc': return lit(!s.esc); case 'top': return moving ? full * blink : lit(s.top); case 'park': return lit(s.park); case 'cruise': return s.cruise ? 1.5 : idle * 1.5; case 'horn': return c.p > .2 || l.horn ? 1.6 : idle * 1.5; case 'steam': return c.p > .2 || l.steam ? 1.8 : idle * 1.5; case 'dome': return 1.5 * (this.glow ?? 0);
    }
    const power = l.on ? 1 : .08, typed = s.typed.length;
    switch (c.id) {
      case 'l_arch': return 2.4 * l.fold;
      case 'l_speed': return s.circuits && l.on ? (l.mph >= 85 ? full * blink : full * .7) : .03;
      case 'l_key1': return s.circuits && l.on ? full * (typed || s.set ? .25 : 1) : .03; case 'l_key2': return typed && typed < 12 ? full * blink : idle; case 'l_key3': return typed === 12 ? full * blink : idle; case 'l_key4': return s.set && s.circuits ? full : idle;
      case 'l_box1': return l.on && !s.flux ? full : idle; case 'l_box2': return charge ? full * (l.mph < 88 ? blink : 1) : idle; case 'l_box3': return charge && s.circuits && l.mph >= 80 ? full : idle;
      case 'l_coil': return charge * (1.2 + 1.8 * wave); case 'l_rads': return power * 1.5 * s.dim; case 'l_roent': return power * .85 * s.dim; case 'l_reactor': return l.on ? .30 + .30 * l.rpm + charge * (.5 + .7 * wave) : .02; case 'l_tubes': return l.on ? .55 + .25 * charge * wave : .04; case 'l_vent': return charge && (.30 + 1.5 * charge * (.7 + .3 * wave) * (.5 + .5 * l.gas));
    }
    return idle;
  }
  dispose() { this.light.dispose(); }
}
