// Loose cloth that lags behind the body: hems, sleeves, trouser legs, hoods, ties. A few places on every person swing like small weights on springs;
// every point of the cloth knows which two it follows and how loose it is there. The graphics card moves the points (fabric.js), so it costs next to nothing.
import * as THREE from 'three';

const { PI, abs, atan2, hypot, max, min, floor, exp, sin } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => max(a, min(b, x)), step = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const M = new THREE.Matrix4(), HZ = 2 * PI;
export const NODES = ['front', 'left', 'back', 'right', 'LU', 'LF', 'RU', 'RF', 'LT', 'LS', 'RT', 'RS', 'hood', 'tie', 'tip', 'flow'], N = NODES.length; const AT = Object.fromEntries(NODES.map((n, i) => [n, i]));
/** How fast it swings, how soon it rests, how much of the air it feels, how far it gets, how far its weight pulls it down. */
const KIND = { hem: [2.1, .20, 2.0, .060, 0], arm: [3.0, .24, 1.7, .034, .012], leg: [3.1, .24, 1.6, .034, .003], hood: [2.7, .22, 1.2, .030, .002], tie: [1.7, .15, 1.6, .070, 0], tip: [1.35, .12, 1.9, .120, 0], flow: [9, 1, 0, 0, 0] };
const kind = (n) => (['front', 'left', 'back', 'right'].includes(n) ? 'hem' : /^[LR][UF]$/.test(n) ? 'arm' : /^[LR][TS]$/.test(n) ? 'leg' : n);
/** A breath of wind out of doors: set by the drive, felt by everybody who is not in a car. */
export const breeze = V();
export function breathe(t, outside) { const g = .55 + .30 * sin(t * .41) + .22 * sin(t * 1.13 + 1) + .14 * sin(t * 2.9 + 2), a = .7 + .5 * sin(t * .07); breeze.set(Math.cos(a), .05 * sin(t * 1.7), sin(a)).multiplyScalar((outside ? 1.7 : .12) * max(.08, g)); }

/** Where the joints of a person are while they stand as they were modelled. joints: name -> bone, S: the skeleton. */
export function standing(joints, S) {
  const J = {}, inv = {}, of = new Map(S.bones.map((b, i) => [b, i])); for (const [n, b] of Object.entries(joints)) {
    // a joint that moves no skin of its own is found by way of the next one above it
    let up = b; while (up && !of.has(up)) up = up.parent; if (!up) continue; inv[n] = S.boneInverses[of.get(up)].clone(); if (up !== b) { b.updateWorldMatrix(true, false); inv[n].premultiply(M.copy(b.matrixWorld).invert().multiply(up.matrixWorld)); } J[n] = V().setFromMatrixPosition(M.copy(inv[n]).invert());
  }
  // which part of the body every bone moves: 0 trunk, 1 … 4 left upper arm, right …, 5 … 8 legs
  const part = new Uint8Array(S.bones.length), KEY = [['leftUpperArm', 1], ['leftLowerArm', 1], ['leftHand', 1], ['rightUpperArm', 2], ['rightLowerArm', 2], ['rightHand', 2], ['leftUpperLeg', 3], ['leftLowerLeg', 3], ['leftFoot', 3], ['rightUpperLeg', 4], ['rightLowerLeg', 4], ['rightFoot', 4]], key = new Map(KEY.filter(([n]) => joints[n]).map(([n, k]) => [joints[n], k]));
  S.bones.forEach((b, i) => { const arm = /^Arm.(Left|Right)/.exec(b.name); if (arm) { part[i] = arm[1] === 'Left' ? 1 : 2; return; } for (let o = b; o; o = o.parent) if (key.has(o)) { part[i] = key.get(o); break; } }); return { J, inv, part };
}
const LOOSE = { tee: 1, vest: .85, hoodie: .9, sleeve: .9, collar: .5, slim: .5, jeans: .75, cargo: 1, own: .55 }, TOP = ['tee', 'vest', 'hoodie', 'sleeve', 'collar'];
/**
 * How every point of one piece moves: { to: how loose, the two places it follows and how much of the second; out: away from the body }.
 * piece: { name, P (at rest), joint, weight, tuck: height of the band it is tucked into, bare: (i) => 0 … 1 skin }
 */
export function* loosen(piece, body) {
  const { name, P, joint, weight, bare } = piece, { J, part } = body, n = P.length / 3, to = new Uint8Array(4 * n), out = new Int8Array(4 * n), own = name === 'own', much = LOOSE[name] ?? 0, top = TOP.includes(name), hips = J.hips, p = V(), a = V(), b = V(), q = V();
  const limbs = [null, ['leftUpperArm', 'leftLowerArm', 'leftHand', 'LU', 'LF'], ['rightUpperArm', 'rightLowerArm', 'rightHand', 'RU', 'RF'], ['leftUpperLeg', 'leftLowerLeg', 'leftFoot', 'LT', 'LS'], ['rightUpperLeg', 'rightLowerLeg', 'rightFoot', 'RT', 'RS']].map((l) => l && { a: J[l[0]], b: J[l[1]], c: J[l[2]], n: [AT[l[3]], AT[l[4]]] });
  let low = 9, high = -9; if (top || name === 'tie' || name === 'skirt' || name === 'tied') for (let i = 0; i < n; i++) { const y = P[3 * i + 1]; high = max(high, y); if (name === 'collar' || !top || !part[joint[4 * i]]) low = min(low, y); }
  const put = (i, l, A, B, m, x, y, z) => { const d = hypot(x, y, z) || 1; to[4 * i] = Math.round(255 * clamp(l, 0, 1)); to[4 * i + 1] = A; to[4 * i + 2] = B; to[4 * i + 3] = Math.round(255 * clamp(m, 0, 1)); out[4 * i] = Math.round(127 * x / d); out[4 * i + 1] = Math.round(127 * y / d); out[4 * i + 2] = Math.round(127 * z / d); };
  for (let i = 0; i < n; i++) {
    if (i % 6000 === 5999) yield; p.fromArray(P, 3 * i);
    if (name === 'skirt' || name === 'tied') { put(i, .9 * step((high - .06 - p.y) / max(.12, (high - low) * .8)), AT.flow, AT.flow, 0, p.x - hips.x, 0, p.z - hips.z); continue; }
    if (name === 'tie') { const s = step((high - .035 - p.y) / max(.05, high - low - .035)); put(i, s, AT.tie, AT.tip, step((s - .3) / .7), 0, 0, 1); continue; }
    if (!much) continue;
    let k = 0, s = 0; { const w = [0, 0, 0, 0, 0]; for (let e = 0; e < 4; e++) w[part[joint[4 * i + e]]] += weight[4 * i + e] / 255; for (let e = 1; e < 5; e++) if (w[e] > s) { s = w[e]; k = e; } } const skin = bare?.(i) ?? 0; if (skin > .95) continue;
    const l = limbs[k]; if (l && s > .5 && !(top && k > 2) && l.a && l.b && l.c && name !== 'collar') {
      a.copy(l.b).sub(l.a); let t = q.copy(p).sub(l.a).dot(a) / a.lengthSq(); if (t > 1) { b.copy(l.c).sub(l.b); const u = clamp(q.copy(p).sub(l.b).dot(b) / b.lengthSq(), 0, 1); q.copy(l.b).addScaledVector(b, u); t = 1 + u; } else q.copy(l.a).addScaledVector(a, max(0, t));
      let h = k < 3 ? .85 * step((t - .22) / .6) * (1 - (own ? 1 : .72) * step((t - 1.62) / .22)) : (.30 * step((t - .14) / .4) + .70 * step((t - 1.05) / .7)) * (own ? 1 - step((t - 1.62) / .2) : 1); h *= step((s - .5) / .35); q.subVectors(p, q); put(i, h * much * (1 - skin), l.n[0], l.n[1], step((t - .6) / .8), q.x, q.y, q.z); continue;
    }
    const x = p.x - hips.x, z = p.z - hips.z; if (!top) { if (own && p.y > hips.y - .04 && !k) put(i, .16 * step((J.neck.y - .16 - p.y) / .12) * (1 - skin), 0, 0, 0, x, 0, z); else continue; }
    let h = 0; if (name === 'collar') h = .5 * step((p.y - low) / -.08 + 1); else if (!own) h = piece.tuck ? .34 * step((p.y - piece.tuck - .015) / .06) * step((piece.tuck + .30 - p.y) / .16) : step((low + (name === 'hoodie' ? .16 : .24) - p.y) / .20) * (name === 'hoodie' ? .55 : 1);
    if (name === 'hoodie' && p.y > J.neck.y - .13 && p.z < J.neck.z - .045) { const f = step((J.neck.z - .045 - p.z) / .05) * step((p.y - J.neck.y + .13) / .05); if (f > h) { put(i, .7 * f, AT.hood, AT.hood, 0, x, 0, z); continue; } }
    if (own) continue; const u = atan2(x, z) / (PI / 2), g = floor(u); put(i, h * much * (1 - skin), (g + 4) % 4, (g + 5) % 4, u - g, x, 0, z);
  }
  return { to, out };
}

export class Sway {
  /** body: from standing(). joints: name -> bone of this very person. manager: knows the wind, if there is any. */
  constructor(body, joints, manager = () => null, clock = () => performance.now() / 1000) {
    const { J, inv } = body, mid = (a, b, t) => V().lerpVectors(J[a], J[b], t), chest = J.upperChest ? 'upperChest' : J.chest ? 'chest' : 'spine', limb = (s, x) => [`${s}Upper${x}`, `${s}Lower${x}`, `${s}${x === 'Arm' ? 'Hand' : 'Foot'}`];
    const h = J.hips, place = { front: [V(h.x, h.y + .02, h.z + .13), 'hips'], left: [V(h.x + .16, h.y + .02, h.z), 'hips'], back: [V(h.x, h.y + .02, h.z - .13), 'hips'], right: [V(h.x - .16, h.y + .02, h.z), 'hips'], hood: [J.neck.clone().add(V(0, .02, -.10)), chest], tie: [V(h.x, (J[chest].y + h.y) / 2 + .10, J[chest].z + .13), chest], tip: [V(h.x, h.y + .14, h.z + .14), 'spine'], flow: [h, 'hips'] };
    for (const [s, l] of [['left', 'L'], ['right', 'R']]) { const [a, b, c] = limb(s, 'Arm'), [d, e, f] = limb(s, 'Leg'); place[l + 'U'] = [mid(a, b, .8), a]; place[l + 'F'] = [mid(b, c, .6), b]; place[l + 'T'] = [mid(d, e, .65), d]; place[l + 'S'] = [mid(e, f, .8), e]; }
    this.clock = clock; this.manager = manager; this.hips = joints.hips; this.nodes = NODES.map((n) => { const [w, z, c, most, sag] = KIND[kind(n)], [at, on] = place[n]; return { n, at, bone: joints[on], inv: inv[on], w: w * HZ, z, c, most, sag, T: V(), was: V(), q: V(), v: V() }; });
    this.D = Array.from({ length: N }, () => new THREE.Vector4()); this.T = { value: 0 }; this.time = null; this.go = V(); this.pull = V(); this.last = V(); this.u = { swD: { value: this.D }, swT: this.T };
  }
  move() {
    const now = this.clock(), gone = this.time === null ? 9 : now - this.time; if (gone < .004) return; this.time = now; this.T.value = now % 1000; const dt = min(gone, .05), here = this.here ??= V(); here.setFromMatrixPosition(this.hips.matrixWorld);
    for (const k of this.nodes) { k.was.copy(k.T); k.T.copy(k.at).applyMatrix4(k.inv).applyMatrix4(k.bone.matrixWorld).sub(here); }
    if (gone > .4 || this.last.distanceTo(here) > max(1.5, 90 * dt)) { for (const k of this.nodes) { k.q.copy(k.T); k.v.set(0, 0, 0); } this.go.set(0, 0, 0); this.pull.set(0, 0, 0); this.last.copy(here); this.give(V(), dt); return; }
    // everything is seen from the hips; what the cloth feels of the way is the air and every start and stop
    const speed = V().subVectors(here, this.last).divideScalar(dt), ease = 1 - exp(-dt * 14), jerk = speed.clone().sub(this.go).multiplyScalar(ease / dt).clampLength(0, 14); this.go.lerp(speed, ease); this.pull.lerp(jerk, 1 - exp(-dt * 20)); this.last.copy(here);
    const blow = this.manager()?.blow, air = blow ? V().copy(blow) : V().copy(this.go).negate().add(breeze); air.clampLength(0, 6); const steps = Math.ceil(dt / .009), h = dt / steps, { pull } = this;
    for (const k of this.nodes) {
      if (!k.most) continue; const { q, v, T, was, w, z, c } = k, tx = (T.x - was.x) / dt, ty = (T.y - was.y) / dt, tz = (T.z - was.z) / dt, ww = w * w, d = 2 * z * w;
      for (let s = 1; s <= steps; s++) { const f = s / steps, x = was.x + (T.x - was.x) * f, y = was.y + (T.y - was.y) * f, e = was.z + (T.z - was.z) * f; v.x += h * (ww * (x - q.x) - d * (v.x - tx) + c * (air.x - v.x) - .6 * pull.x); v.y += h * (ww * (y - q.y - k.sag) - d * (v.y - ty) + c * (air.y - v.y) - .5 * pull.y); v.z += h * (ww * (e - q.z) - d * (v.z - tz) + c * (air.z - v.z) - .6 * pull.z); q.addScaledVector(v, h); }
      const X = q.x - T.x, Y = q.y - T.y, Z = q.z - T.z, l = hypot(X, Y, Z), far = 2.2 * k.most; if (l > far) { const f = far / l; q.set(T.x + X * f, T.y + Y * f, T.z + Z * f); v.x = tx + (v.x - tx) * .6; v.y = ty + (v.y - ty) * .6; v.z = tz + (v.z - tz) * .6; }
    }
    this.give(air, dt);
  }
  /** What the graphics card needs: how far each place is from where it belongs, and how much the cloth ripples there. */
  give(air, dt) { const wind = min(1, air.length() / 5); this.nodes.forEach((k, i) => { const d = this.D[i], x = k.q.x - k.T.x, y = k.q.y - k.T.y, z = k.q.z - k.T.z, stir = min(1, hypot(k.v.x - (k.T.x - k.was.x) / dt, k.v.y - (k.T.y - k.was.y) / dt, k.v.z - (k.T.z - k.was.z) / dt) / .9); // the farther, the harder it pulls back: nothing ever stops with a jerk
    const l = hypot(x, y, z), s = l > 1e-6 && k.most ? k.most * Math.tanh(l / k.most) / l : 1; d.set(x * s, y * s, z * s, .00045 + .0026 * wind + .0016 * (k.most ? stir : 0)); }); }
}
