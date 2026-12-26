// What makes the arcade lively: lights that run along the lanes, rims that flash, nets that move, balls that come back, sparks and paper.
// Placed like everything in show.js: x along the front, y up, z towards the road. Nothing here changes a game.
import * as THREE from 'three';
import * as Bowl from './bowl.js';
import * as Hoop from './hoops.js';
import * as Ice from './hockey.js';
import * as Pool from './pool.js';
import { CLOTH, colourOf, FLOOR, FONT, ICE } from './hall.js';
import { PARTY, Spark } from './spark.js';

const { PI, sin, cos, exp, abs, min, max, hypot, floor } = Math, C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), X = new THREE.Vector3(1, 0, 0), smooth = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
const HOCKEY = [['#ff2f8e', '#1fb4ff'], ['#ffa21f', '#8a4aff']], LAMPS = 26, MOUTH = -7.77, SLOT = (k) => -7.56 + k * .222, REST = FLOOR + .520 + Bowl.BALL * .80;

export class Life {
  constructor(show) { this.show = show; this.plan = show.plan; this.spark = new Spark(show.live, FLOOR); this.time = 0; this.rims(); this.chase(); this.nets(); this.glares(); this.racks(); }
  glow(geometry, n) { const m = this.show.many(geometry, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), n); for (let i = 0; i < n; i++) m.setColorAt(i, C.setRGB(0, 0, 0)); m.renderOrder = 4; return m; }
  tick(dt) { this.time += dt; this.spark.tick(dt); this.tickRims(dt); this.tickChase(dt); this.tickNets(dt); this.tickRacks(dt); this.tickPockets(dt); for (const g of this.glare) { if (!g.v) continue; g.v = max(0, g.v - dt * 1.9); g.m.visible = g.v > 0; g.m.material.color.copy(g.c).multiplyScalar(g.v * g.v * 1.3); } }

  // ---------------------------------------------------------------- pool
  /** Dust from the chalk, more after a hard shot. */
  chalk(i, x, y, angle, power) { const t = this.plan.pool[i]; this.spark.burst(t[0] + x - cos(angle) * Pool.R, CLOTH + Pool.R, t[1] + y - sin(angle) * Pool.R, { n: 6 + floor(18 * power), c: ['#16283c', '#223446'], v: .12 + .34 * power, dir: [-cos(angle) * .6, .5, -sin(angle) * .6], wide: .6, life: .42, size: .008, heavy: .4, drag: 4.5, floor: CLOTH }); }
  /** Ball k falls into the pocket next to (x, y) and rolls into the tray a moment later. */
  pocket(t, k, x, y, slot) { const [a, b] = [t.a, t.b], q = Pool.POCKETS.reduce((m, p) => (hypot(p[0] - x, p[1] - y) < hypot(m[0] - x, m[1] - y) ? p : m)); (t.fall ??= new Map()).set(k, { t: 0, x, y, to: q, slot }); this.spark.ring(a + q[0], CLOTH + .012, b + q[1], { c: k ? colourOf(k === 8 ? 0 : k) : '#ff4a4a', from: .055, to: .15, life: .7 }); this.spark.burst(a + q[0], CLOTH + .02, b + q[1], { n: 12, c: k ? [colourOf(k === 8 ? 0 : k), '#ffffff'] : ['#ff6a5a'], v: .7, dir: [0, 1, 0], wide: .5, life: .55, size: .013, heavy: 2.4, floor: CLOTH }); }
  tickPockets(dt) {
    const s = this.show; for (const t of s.tables) { if (!t.fall?.size) continue; for (const [k, f] of t.fall) { f.t += dt; const j = t.i * 16 + k; if (f.t < .15) { const q = f.t / .15; s.balls.setMatrixAt(j, M.compose(P.set(t.a + f.x + (f.to[0] - f.x) * smooth(q * 1.3), CLOTH + Pool.R - .13 * q * q, t.b + f.y + (f.to[1] - f.y) * smooth(q * 1.3)), t.q[k], S.set(1, 1, 1))); continue; }
        if (!k || f.t < .85) { s.balls.setMatrixAt(j, M.makeScale(0, 0, 0)); if (!k) t.fall.delete(k); continue; } const end = s.tray(t, f.slot), q = min(1, (f.t - .85) / .8), e = 1 - (1 - q) ** 2.2, from = t.a - .26, x = from + (end.x - from) * e, d = (f.at ?? from) - x; f.at = x; t.q[k].premultiply(Q.setFromAxisAngle(P.set(0, 0, 1), d / Pool.R)); s.balls.setMatrixAt(j, M.compose(P.set(x, end.y, end.z), t.q[k], S.set(1, 1, 1))); if (q >= 1) t.fall.delete(k); } s.balls.instanceMatrix.needsUpdate = true; }
  }

  // ---------------------------------------------------------------- air hockey: the rim of each half shines
  rims() {
    this.rim = this.glow(new THREE.BoxGeometry(1, 1, 1), 12); const { HX, HY } = Ice; this.halves = []; this.plan.hockey.forEach(([a, b], i) => { for (const s of [-1, 1]) { const n = this.halves.length * 3, h = ICE + .0495; [[s * HX / 2, -HY - .045, HX - .03, .016], [s * HX / 2, HY + .045, HX - .03, .016], [s * (HX + .042), 0, .022, 2 * HY + .02]].forEach(([x, z, w, d], k) => this.rim.setMatrixAt(n + k, M.compose(P.set(a + x, h, b + z), Q.identity(), S.set(w, .007, d)))); this.halves.push({ i, n, v: 0, goal: 0, c: new THREE.Color(HOCKEY[i][s > 0 ? 1 : 0]), was: -1 }); } }); S.set(1, 1, 1); this.trail = this.plan.hockey.map(() => null);
  }
  tickRims() { let any = false; const dt = min(.05, this.time - (this.rimAt ?? this.time)); this.rimAt = this.time; for (const h of this.halves) { h.v *= exp(-dt * 7); h.goal = max(0, h.goal - dt); const k = floor(200 * min(1.4, h.v + (h.goal ? (sin(h.goal * 26) > -.2 ? 1.25 : .1) * min(1, h.goal * 2) : 0) + (h.on ? .10 + .05 * sin(this.time * 2.2) : 0))) / 200; if (k === h.was) continue; h.was = k; any = true; C.copy(h.c).multiplyScalar(k); for (let q = 0; q < 3; q++) this.rim.setColorAt(h.n + q, C); } if (any) this.rim.instanceColor.needsUpdate = true; }
  /** The table is in use. */
  table(i, on) { this.halves[i * 2].on = this.halves[i * 2 + 1].on = on; if (!on) this.trail[i] = null; }
  puckHit(i, what, p, x, y) {
    const [a, b] = this.plan.hockey[i], c = i ? ['#b6ff8a', '#ffffff'] : ['#ff9a6a', '#ffffff'], wall = what !== 'puck'; this.halves[i * 2 + (x > 0 ? 1 : 0)].v += wall ? .25 + .6 * p : .1 * p; if (p < .12) return;
    this.spark.burst(a + x, ICE + .012, b + y, { n: 3 + floor(15 * p), c, v: .5 + 1.9 * p, dir: wall ? [abs(x) > Ice.HX - .06 ? -Math.sign(x) : 0, .5, abs(y) > Ice.HY - .06 ? -Math.sign(y) : 0] : [0, .5, 0], wide: .8, life: .32, size: .011, heavy: 3, floor: ICE + .004 }); if (p > .4) this.spark.ring(a + x, ICE + .006, b + y, { c: c[0], from: .03, to: .09 + .12 * p, life: .3 });
  }
  /** The light behind a fast puck. */
  puck(i, x, y, v) { const [a, b] = this.plan.hockey[i], was = this.trail[i]; this.trail[i] = [x, y]; if (!was || v < 1.1) return; const d = hypot(x - was[0], y - was[1]); if (d > .5) return; const k = min(1, (v - 1.1) / 3), n = max(1, min(5, Math.ceil(d / .03))); C.set(i ? '#7dff4a' : '#ff5a2b').multiplyScalar(.10 + .22 * k); const c = '#' + C.getHexString(); for (let q = 0; q < n; q++) this.spark.dot(a + was[0] + (x - was[0]) * q / n, ICE + .010, b + was[1] + (y - was[1]) * q / n, c, .062, .10 + .16 * k); }
  /** side: who let it in. */
  goal(i, side, won) {
    const [a, b] = this.plan.hockey[i], s = side ? 1 : -1, by = this.halves[i * 2 + 1 - side], c = '#' + by.c.getHexString(); by.goal = won ? 3.2 : 1.5; this.halves[i * 2 + side].v = 1; const x = a + s * (Ice.HX + .01);
    this.spark.burst(x, ICE + .03, b, { n: 60, c: [c, '#ffffff', '#ffe27a'], v: 1.9, dir: [-s * .9, .8, 0], wide: .75, life: .8, size: .016, heavy: 3.4, floor: ICE + .004 }); for (const k of [0, 1]) this.spark.ring(x - s * .05, ICE + .008 + k * .002, b, { c: k ? '#ffffff' : c, from: .05, to: .36 + k * .20, life: .5 + k * .25 });
    if (won) for (const q of [-.6, .6]) this.spark.confetti(a + q, ICE + .5, b, 60, .8, 1.8, [a - Ice.HX, a + Ice.HX, b - Ice.HY, b + Ice.HY, ICE + .004]);
  }

  // ---------------------------------------------------------------- bowling: lights beside the lanes
  chase() { this.lamps = this.glow(new THREE.CircleGeometry(.034, 14).rotateX(-PI / 2), 4 * 2 * LAMPS); let n = 0; for (const a of this.plan.lanes) for (const s of [-1, 1]) for (let k = 0; k < LAMPS; k++) this.lamps.setMatrixAt(n++, M.makeTranslation(a + s * .800, FLOOR + .0195, this.plan.foul - .5 - k * .66)); this.beams = this.plan.lanes.map((_, i) => ({ i, what: '', t: 0, z: -9, on: false })); this.lampAt = 0; }
  tickChase(dt) {
    if ((this.lampAt -= dt) > 0) return; this.lampAt = .03; const m = this.lamps; for (const l of this.beams) { l.t += .03; const base = new THREE.Color(['#1fd0ff', '#ff2f8e', '#1fd0ff', '#ff2f8e'][l.i]); if (l.what && l.t > (l.what === 'strike' ? 3.4 : 2.2)) l.what = ''; const fade = l.what ? min(1, ((l.what === 'strike' ? 3.4 : 2.2) - l.t) * 2) : 0;
      for (let k = 0; k < LAMPS; k++) { const z = .5 + k * .66, d = z - l.z; let v = l.on ? .22 + .55 * max(0, sin(this.time * 2.6 - k * .42)) ** 6 : .10; C.copy(base); if (l.z > -5) v += 2.2 * exp(-d * d * (d > 0 ? .55 : .16)); if (l.what === 'strike') { C.set(PARTY[(k + floor(l.t * 14)) % 6]); v = v * (1 - fade) + fade * (((k + floor(l.t * 18)) % 3) ? .35 : 1.3); } else if (l.what === 'spare') { C.set('#39d7ff'); v += fade * 1.3 * max(0, sin(l.t * 13 - k * .55)) ** 3; } else if (l.what === 'gutter') { C.set('#7a5cff'); v += fade * .5 * max(0, sin(l.t * 5 + k * .3)) ** 2; } C.multiplyScalar(v); m.setColorAt(l.i * 2 * LAMPS + k, C); m.setColorAt((l.i * 2 + 1) * LAMPS + k, C); } }
    m.instanceColor.needsUpdate = true;
  }
  /** Where the ball of a lane is (-9: none), and whether somebody plays there. */
  lane(i, z = -9, on = true) { this.beams[i].z = z; this.beams[i].on = on; }
  /** The first pin is hit: white flecks and a flash. power 0 to 1. */
  crash(i, x, z, power) { const a = this.plan.lanes[i] - x, b = this.plan.foul - z; this.spark.burst(a, FLOOR + .16, b, { n: 16 + floor(34 * power), c: ['#ffffff', '#ffe9c0', '#ff9ac8'], v: 1.1 + 2.2 * power, dir: [0, .7, -.5], wide: .9, life: .65, size: .020, heavy: 5 }); this.flash(i, '#fff2dc', .35 + .5 * power); }
  flash(i, c, v) { const g = this.glare[i]; g.c.set(c); g.v = max(g.v, v); }
  party(i, what) {
    const a = this.plan.lanes[i], b = this.plan.foul; Object.assign(this.beams[i], { what, t: 0 }); if (what === 'gutter') return; this.flash(i, what === 'strike' ? '#ff5fb0' : '#4fd8ff', 1.15); this.spark.confetti(a, FLOOR + .75, b - 17.4, what === 'strike' ? 80 : 40, .9, 2.4); if (what === 'strike') for (const s of [-1, 1]) this.spark.burst(a + s * .62, FLOOR + .10, b - 17.7, { n: 44, c: PARTY, v: 3.1, dir: [-s * .15, 1.1, .35], wide: .26, life: 1.0, size: .024, heavy: 4.6 });
  }
  glares() { const map = this.show.soft ??= picture(128, (g) => { const l = g.createRadialGradient(64, 64, 2, 64, 64, 63); l.addColorStop(0, '#fff'); l.addColorStop(.4, 'rgba(255,255,255,.42)'); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.fillStyle = l; g.fillRect(0, 0, 128, 128); }); this.glare = this.plan.lanes.map((a) => { const m = this.show.one(new THREE.PlaneGeometry(3.0, 2.5), new THREE.MeshBasicMaterial({ map, color: '#000', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.position.set(a, FLOOR + .75, this.plan.foul - 17.80); m.renderOrder = 4; m.visible = false; return { m, c: new THREE.Color(), v: 0 }; }); }

  // ---- the balls on the two returns: one is taken for a throw and comes back out of the hood
  racks() { this.rack = [0, 1].map((n) => ({ slots: [0, 1, 2, 3].map((k) => ({ m: this.show.rest[n * 4 + k], id: k, z: SLOT(k), h: REST, up: 1 })), gone: new Set() })); }
  /** The ball of this lane is in somebody's hands or on its way. */
  take(i) { const r = this.rack[i >> 1], k = r.slots.findIndex((q) => q && q.id === i % 2); if (k < 0) return; const q = r.slots[k]; r.slots[k] = null; q.m.visible = false; r.gone.add(q); }
  /** It comes back; true when it was away. */
  bring(i) { const r = this.rack[i >> 1], q = [...r.gone].find((x) => x.id === i % 2); if (!q) return false; r.gone.delete(q); const free = r.slots.indexOf(null); for (let k = free < 0 ? 3 : free; k > 0; k--) r.slots[k] = r.slots[k - 1]; r.slots[0] = q; q.z = MOUTH - .10; q.up = 0; q.m.visible = true; q.m.position.set(q.m.position.x, REST - .3, q.z); return true; }
  tickRacks(dt) { for (const r of this.rack) r.slots.forEach((q, k) => { if (!q) return; const to = SLOT(k); if (q.up < 1) q.up = min(1, q.up + dt / .55); else if (abs(q.z - to) < .0005) { return; } const d = q.up < 1 ? 0 : (to - q.z) * (1 - exp(-dt * 3.4)); q.z += d; q.m.position.y = REST - .30 * (1 - smooth(q.up)); q.m.position.z = q.z; q.m.quaternion.premultiply(Q.setFromAxisAngle(X, (d + (q.up < 1 ? dt * .5 : 0)) / Bowl.BALL)); }); }

  // ---------------------------------------------------------------- hoops: nets that swing, a ring that lights up
  nets() {
    const at = [], ix = [], R = .0036, V3 = (j, g, q) => { const u = j * PI / 6 + g * q * .52, r = .193 - .085 * q; return [r * cos(u), -.30 * q, r * sin(u)]; }; for (let j = 0; j < 12; j++) for (const g of [-1, 1]) for (let n = 0; n <= 6; n++) { const p = V3(j, g, n / 6); for (let k = 0; k < 3; k++) { const w = k * 2 * PI / 3; at.push(p[0] + cos(w) * R, p[1], p[2] + sin(w) * R); } if (n) { const e = at.length / 3 - 3; for (let k = 0; k < 3; k++) { const a = e - 3 + k, b = e - 3 + (k + 1) % 3, c = e + k, d = e + (k + 1) % 3; ix.push(a, c, b, b, c, d); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(ix); g.computeVertexNormals(); this.net = this.plan.hoops.map(([a, b]) => {
      const u = { value: new THREE.Vector4(0, 0, 0, 0) }, m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .85, emissive: '#cfc8e8', emissiveIntensity: .28, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.uniforms.swing = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 swing;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float q = clamp( -transformed.y / .30, 0., 1. ); transformed.xz *= 1. + swing.x * sin( 3.1416 * min( 1., q * 1.15 ) ) - swing.x * .25 * q * q; transformed.y += swing.y * q * q * .17; transformed.xz += swing.zw * q * q; }'); }; m.customProgramCacheKey = () => 'hoopnet';
      const o = this.show.one(g, m); o.position.set(a + Hoop.RIM.z, FLOOR + 2.055, b); const ring = this.show.one(new THREE.TorusGeometry(Hoop.RIM.r, .0125, 10, 48).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); ring.position.set(a + Hoop.RIM.z, FLOOR + Hoop.RIM.y, b); return { a, b, u: u.value, t: 9, hit: 9, side: 0, ring, v: 0, c: new THREE.Color('#ff7a2a') }; });
  }
  tickNets(dt) { for (const n of this.net) { if (n.t > 3 && n.hit > 2 && !n.v) continue; n.t += dt; n.hit += dt; const t = n.t, h = n.hit, flick = t < 3 ? exp(-t * 4.2) * sin(max(0, t - .07) * 17) : 0, wag = t < 3 ? exp(-t * 2.6) * sin(t * 9.5) * .055 : 0, tap = h < 2 ? exp(-h * 5) * sin(h * 22) * .018 : 0; n.u.set(t < .22 ? .42 * sin(PI * t / .22) : -.16 * flick, t < .07 ? -.35 * t / .07 : flick, wag * n.side + tap, wag * .6 - tap * .7); n.v = max(0, n.v - dt * 1.5); n.ring.material.color.copy(n.c).multiplyScalar(n.v ** 1.5 * 1.6); } }
  rimHit(i, p) { const n = this.net[i]; n.hit = 0; n.v = max(n.v, .18 + .35 * p); n.c.set('#ff7a2a'); }
  /** A basket: how many in a row, whether it counts three. */
  basket(i, row = 1, hot = false) { const n = this.net[i], x = n.a + Hoop.RIM.z; n.t = 0; n.side = Math.random() < .5 ? -1 : 1; n.v = 1; n.c.set(row > 2 ? '#ff5a1a' : hot ? '#ffd23d' : '#7dff9a'); this.spark.burst(x, FLOOR + 1.80, n.b, { n: 12 + min(30, row * 5), c: row > 2 ? ['#ffb040', '#ff5a1a', '#ffe9a0'] : hot ? ['#ffd23d', '#ffffff'] : ['#7dff9a', '#ffffff'], v: 1.1, dir: [-.2, -.2, 0], wide: .9, life: .55, size: .016, heavy: 2.4 }); this.spark.ring(x, FLOOR + Hoop.RIM.y + .01, n.b, { c: '#' + n.c.getHexString(), from: .2, to: .46, life: .4 }); }
  /** Fire behind a ball after three in a row. */
  flame(i, p) { const n = this.net[i]; for (let k = 0; k < 2; k++) this.spark.burst(n.a + p[2], FLOOR + p[1], n.b - p[0], { n: 2, c: ['#ff8a2a', '#ff4a1a', '#ffd060'], v: .28, dir: [0, .7, 0], wide: .7, life: .34, size: .055, heavy: -.8, drag: 2 }); }
  cheer(i) { const n = this.net[i]; this.spark.confetti(n.a + 1.2, FLOOR + 2.5, n.b, 80, .7, 1.2); n.v = 1; }
}

const picture = (w, f, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const WORDS = new Map();
/** A shining word, painted once. */
function shine(text, c) { const key = text + c; if (!WORDS.has(key)) { if (WORDS.size > 14) WORDS.delete(WORDS.keys().next().value); const o = document.createElement('canvas'); o.width = 1000; o.height = 300; const g = o.getContext('2d'); let s = 200; g.font = `italic 900 ${s}px ${FONT}`; const w = g.measureText(text).width; if (w > 900) g.font = `italic 900 ${s = floor(s * 900 / w)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.shadowColor = c; g.shadowBlur = 44; g.lineWidth = 22; g.strokeStyle = c; g.strokeText(text, 500, 156); g.strokeText(text, 500, 156); g.shadowBlur = 0; g.lineWidth = 12; g.strokeStyle = '#1a0b34'; g.strokeText(text, 500, 156); const l = g.createLinearGradient(0, 70, 0, 230); l.addColorStop(0, '#fff'); l.addColorStop(.55, '#fff6d8'); l.addColorStop(1, '#ffd23d'); g.fillStyle = l; g.fillText(text, 500, 156); WORDS.set(key, o); } return WORDS.get(key); }
const pinShape = (g, s) => { g.beginPath(); g.moveTo(-.10 * s, .5 * s); g.bezierCurveTo(-.26 * s, .20 * s, -.20 * s, -.02 * s, -.07 * s, -.20 * s); g.bezierCurveTo(-.03 * s, -.28 * s, -.12 * s, -.36 * s, -.09 * s, -.43 * s); g.bezierCurveTo(-.06 * s, -.52 * s, .06 * s, -.52 * s, .09 * s, -.43 * s); g.bezierCurveTo(.12 * s, -.36 * s, .03 * s, -.28 * s, .07 * s, -.20 * s); g.bezierCurveTo(.20 * s, -.02 * s, .26 * s, .20 * s, .10 * s, .5 * s); g.closePath(); g.fillStyle = '#fdfaf2'; g.fill(); g.lineWidth = s * .018; g.strokeStyle = 'rgba(30,14,60,.55)'; g.stroke(); g.fillStyle = '#e02440'; g.fillRect(-.062 * s, -.225 * s, .124 * s, .034 * s); g.fillRect(-.052 * s, -.282 * s, .104 * s, .030 * s); };
/** The picture over a lane after a strike, a spare or a ball in the gutter. t: seconds since. */
export function cheer(g, w, h, { what, text, t }) {
  const A = { strike: ['#ff2f8e', '#4a0f7e', '#ff8ac4'], spare: ['#1f9fff', '#10247a', '#7fe6ff'], gutter: ['#2a2a5a', '#101028', '#8f8cff'] }[what], l = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * .62); l.addColorStop(0, A[0]); l.addColorStop(1, A[1]); g.fillStyle = l; g.fillRect(0, 0, w, h);
  g.save(); g.translate(w / 2, h / 2); if (what !== 'gutter') { g.globalAlpha = .20; g.fillStyle = A[2]; for (let i = 0; i < 14; i++) { const a = i * PI / 7 + t * (what === 'strike' ? .9 : -.6); g.beginPath(); g.moveTo(0, 0); g.lineTo(cos(a) * w, sin(a) * w); g.lineTo(cos(a + .22) * w, sin(a + .22) * w); g.fill(); } g.globalAlpha = 1; }
  if (what === 'strike') for (let i = 0; i < 10; i++) { const a = i * 2.4 + .5, d = 60 + 620 * (1 - exp(-t * (1.0 + (i % 3) * .35))), r = 70 + (i % 4) * 24; g.save(); g.translate(cos(a) * d, sin(a) * d * .72 + 60 * t * t); g.rotate(a + t * (3 + i % 4) * (i % 2 ? 1 : -1)); pinShape(g, r * 1.5); g.restore(); }
  if (what === 'spare') { g.save(); g.rotate(-.42); const k = smooth(t / .4); g.fillStyle = 'rgba(255,255,255,.24)'; g.fillRect(-w * .75, -46, w * 1.5 * k, 92); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-w * .75, 58, w * 1.5 * smooth((t - .1) / .4), 12); g.restore(); }
  if (what === 'gutter') { const x = -w * .6 + t * 420; g.fillStyle = '#08081a'; g.fillRect(-w / 2, h * .30, w, 60); g.save(); g.translate(x, h * .30); g.rotate(t * 6); const b = g.createRadialGradient(-12, -14, 4, 0, 0, 46); b.addColorStop(0, '#c9a0ff'); b.addColorStop(1, '#3a1a7a'); g.fillStyle = b; g.beginPath(); g.arc(0, 0, 44, 0, 7); g.fill(); g.fillStyle = '#0a0618'; for (const [p, q] of [[-9, -14], [9, -14], [0, 6]]) { g.beginPath(); g.arc(p, q, 5, 0, 7); g.fill(); } g.restore(); }
  const e = min(1, t / .42), s = e < 1 ? 1 + 1.9 * (1 - e) ** 2 - .18 * sin(e * PI) : 1 + .025 * sin(t * 7), o = shine(text, A[0]); g.globalAlpha = min(1, t / .12); g.rotate(-.045); g.scale(s, s); g.drawImage(o, -w * .47, -w * .141 - (what === 'gutter' ? 40 : 0), w * .94, w * .282); g.restore(); g.globalAlpha = 1;
  if (what !== 'gutter') for (let i = 0; i < 36; i++) { const a = i * 2.39996, d = (t * (150 + (i * 53) % 210)) % (w * .62); g.fillStyle = PARTY[i % 6]; g.globalAlpha = 1 - d / (w * .62); g.fillRect(w / 2 + cos(a) * d - 5, h / 2 + sin(a) * d * .7 - 5, 10, 10); } g.globalAlpha = 1;
}
