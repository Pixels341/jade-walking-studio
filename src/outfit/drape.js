// A skirt in motion. Its cloth hangs on a grid of places (wear/sew.py `hanger`): the two upper rows go with the waist, the others fall, swing and are pushed by the legs.
// To three.js the grid is a skeleton of its own, so the skirt is drawn like any other piece of clothing.
import * as THREE from 'three';
import { breeze } from './sway.js';

const { min, max, abs, sqrt, exp } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => max(a, min(b, x)), step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const M = new THREE.Matrix4(), LEGS = [['LeftUpLeg', 'LeftLeg', 'LeftFoot'], ['RightUpLeg', 'RightLeg', 'RightFoot']], ROUND = [[.093, .065], [.066, .046]], GAP = .013;   // how thick thigh and shin are at both ends, and how far the cloth keeps away
const flat = (n) => n.replace(/\s/g, '_').replace(/[[\].:/]/g, '');

class Hanging extends THREE.Skeleton {
  constructor(drape) { super(Array.from({ length: drape.n }, () => new THREE.Bone())); this.drape = drape; }
  update() { this.drape.move(); this.boneMatrices.set(this.drape.out); if (this.boneTexture) this.boneTexture.needsUpdate = true; }
}

export class Drape {
  /** grid: what the outfit's file says about it. like: a mesh of the person, for its joints. manager: knows the wind (manager.blow), if there is any. */
  constructor(grid, like, manager = () => null, clock = () => performance.now() / 1000) {
    const { rows, cols } = grid, n = this.n = rows * cols, S = like.skeleton, at = new Map(S.bones.map((b, i) => [flat(b.name), i])), bone = (name) => { const i = at.get(flat(name)); if (i === undefined) throw new Error(`skirt: no joint ${name}`); return i; }; Object.assign(this, { grid, rows, cols, manager, clock, S });
    this.rest = new Float32Array(3 * n); const v = V(); for (let i = 0; i < n; i++) v.fromArray(grid.at, 3 * i).applyMatrix4(like.bindMatrix).toArray(this.rest, 3 * i);
    this.used = grid.joints.map(bone); this.G = new Float32Array(16 * this.used.length); this.leg = LEGS.map((l) => l.map((k) => S.bones[bone(grid.names[k])])); this.hips = bone(grid.names.Hips);
    this.x = new Float32Array(3 * n); this.v = new Float32Array(3 * n); this.old = new Float32Array(3 * n); this.goal = new Float32Array(3 * n); this.out = new Float32Array(16 * n); this.time = null; this.calm = 0; this.go = V(); this.pull = V(); this.was = V(); this.yaw = 0;
    // how near the legs come to the cloth when they stand as they were scanned: no leg pushes it out further than that
    const joint = (b) => V().setFromMatrixPosition(M.copy(S.boneInverses[S.bones.indexOf(b)]).invert()), leg = this.leg.map((l) => l.map(joint)), p = V(), line = new THREE.Line3(), size = grid.leg; this.near = leg.flatMap((l) => [0, 1].map((j) => { line.set(l[j], l[j + 1]); return Float32Array.from({ length: n }, (_, i) => { p.fromArray(this.rest, 3 * i); const t = line.closestPointToPointParameter(p, true), r0 = ROUND[j][0] * size, r1 = j ? max(ROUND[1][1] * size, grid.boot ?? 0) : ROUND[0][1] * size, full = r0 + (r1 - r0) * t + GAP; line.at(t, v); return Math.min(1, max(.55, p.distanceTo(v) / full * .985)); }); }));
    // over the hips the cloth has a body below it: there it cannot sink in
    const crotch = (leg[0][0].y + leg[1][0].y) / 2; this.firm = Array.from({ length: n }, (_, i) => i).filter((i) => i >= 2 * cols && this.rest[3 * i + 1] > crotch - .13 * size);
    // how far apart they are at rest, and how far the cloth between them reaches when its folds are pulled out
    const R = this.rest, far = (a, b) => Math.hypot(R[3 * a] - R[3 * b], R[3 * a + 1] - R[3 * b + 1], R[3 * a + 2] - R[3 * b + 2]); this.links = []; const id = (r, c) => r * cols + (c + cols) % cols;
    for (let r = 1; r < rows; r++) for (let c = 0; c < cols; c++) { const a = id(r, c); if (r < rows - 1) { const b = id(r + 1, c), l = far(a, b); this.links.push([a, b, l, l * 1.01, r === 1 ? 0 : 1, 1, .8]); for (const d of [-1, 1]) { const e = id(r + 1, c + d), q = far(a, e), w = max(grid.wide[a], grid.wide[e]); this.links.push([a, e, q, max(q * 1.03, Math.hypot(l, w)), r === 1 ? 0 : 1, 1, .06]); } } if (r > 1) { const b = id(r, c + 1), l = far(a, b); this.links.push([a, b, l, max(l * 1.02, grid.wide[a]), 1, 1, .10]); if (r < rows - 2) { const e = id(r + 2, c), q = far(a, e); this.links.push([a, e, q, q * 1.02, 1, 1, .05]); } } }
    this.links = this.links.map((l) => Float64Array.from(l)); this.hold = Array.from({ length: rows }, (_, r) => max(grid.hold, [1, 1, .60, .26, .10][r] ?? 0)); this.turn = this.frames(this.rest); this.skeleton = new Hanging(this);
  }
  /** Which way the cloth lies at every place: three axes each. */
  frames(x, out = new Float32Array(9 * this.n)) {
    const { rows, cols } = this; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c, l = 3 * (r * cols + (c + cols - 1) % cols), q = 3 * (r * cols + (c + 1) % cols), a = 3 * (max(0, r - 1) * cols + c), b = 3 * (min(rows - 1, r + 1) * cols + c); let ux = x[q] - x[l], uy = x[q + 1] - x[l + 1], uz = x[q + 2] - x[l + 2], vx = x[b] - x[a], vy = x[b + 1] - x[a + 1], vz = x[b + 2] - x[a + 2], k = 1 / (Math.hypot(vx, vy, vz) || 1); vx *= k; vy *= k; vz *= k;
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; k = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= k; ny *= k; nz *= k; out.set([vy * nz - vz * ny, vz * nx - vx * nz, vx * ny - vy * nx, vx, vy, vz, nx, ny, nz], 9 * i); } return out;
  }
  /** Where the joints alone would carry every place. */
  carried() {
    const { G, S, goal, rest, grid, n, used } = this; used.forEach((j, k) => { M.multiplyMatrices(S.bones[j].matrixWorld, S.boneInverses[j]).toArray(G, 16 * k); });
    for (let i = 0; i < n; i++) { const x = rest[3 * i], y = rest[3 * i + 1], z = rest[3 * i + 2]; let X = 0, Y = 0, Z = 0; for (let k = 0; k < 4; k++) { const w = grid.weight[4 * i + k] / 255; if (!w) continue; const e = 16 * grid.joint[4 * i + k]; X += w * (G[e] * x + G[e + 4] * y + G[e + 8] * z + G[e + 12]); Y += w * (G[e + 1] * x + G[e + 5] * y + G[e + 9] * z + G[e + 13]); Z += w * (G[e + 2] * x + G[e + 6] * y + G[e + 10] * z + G[e + 14]); } goal[3 * i] = X; goal[3 * i + 1] = Y; goal[3 * i + 2] = Z; }
  }
  move() {
    const now = this.clock(), gone = this.time === null ? 9 : now - this.time; if (gone < .004) return; this.time = now; const dt = min(gone, .05), { x, v, old, goal, n, cols, S } = this; this.carried(); const H = M.multiplyMatrices(S.bones[this.hips].matrixWorld, S.boneInverses[this.hips]).elements, size = Math.hypot(H[4], H[5], H[6]) || 1, up = H[5] / size, yaw = Math.atan2(H[8], H[10]), here = this.here ??= V(); here.setFromMatrixPosition(S.bones[this.hips].matrixWorld); const leg = this.legs ??= LEGS.map(() => [V(), V(), V()]); this.leg.forEach((l, i) => l.forEach((b, k) => leg[i][k].setFromMatrixPosition(b.matrixWorld)));
    const far = this.was.distanceTo(here); let turned = yaw - this.yaw; turned = Math.atan2(Math.sin(turned), Math.cos(turned));
    if (gone > .4 || far > max(1.5, 90 * dt)) { x.set(goal); v.fill(0); this.go.set(0, 0, 0); this.pull.set(0, 0, 0); this.was.copy(here); this.yaw = yaw; this.calm = 1; this.settled = 0; this.legWas = null; }
    else {
      // it travels with the hips; what it feels of the way is the air and every start and stop
      const dx = here.x - this.was.x, dy = here.y - this.was.y, dz = here.z - this.was.z, go = this.go, speed = this.speed ??= V(), pull = this.pull; speed.set(dx, dy, dz).divideScalar(dt); const ease = 1 - exp(-dt * 14), jerk = this.jerk ??= V(); jerk.copy(speed).sub(go).multiplyScalar(ease / dt).clampLength(0, 14); go.lerp(speed, ease); pull.lerp(jerk, 1 - exp(-dt * 20)); const t = turned * .55, c = Math.cos(t), s = Math.sin(t);
      for (let i = 2 * cols; i < n; i++) { const a = 3 * i, X = x[a] - this.was.x, Z = x[a + 2] - this.was.z; x[a] = here.x + X * c + Z * s; x[a + 1] += dy; x[a + 2] = here.z + Z * c - X * s; } this.was.copy(here); this.yaw = yaw;
      // sitting, crouching, lying: then the cloth lies on the legs
      const bent = leg.map(([a, b]) => { const X = b.x - a.x, Y = b.y - a.y, Z = b.z - a.z; return Math.acos(clamp(-(X * H[4] + Y * H[5] + Z * H[6]) / size / (Math.hypot(X, Y, Z) || 1), -1, 1)); }), lying = max(step(.75, 1.15, min(...bent)), step(.78, .45, up)); this.calm += (lying - this.calm) * (1 - exp(-dt * (lying > this.calm ? 14 : 5))); const calm = this.calm;
      const blow = this.manager()?.blow, air = this.air ??= V(); blow ? air.copy(blow) : air.copy(go).negate().add(breeze); air.clampLength(0, 6); const drag = this.grid.kind === 'drape' ? 1.25 : .9, legWas = this.legWas ?? leg.map((l) => l.map((p) => p.clone().sub(here))), far2 = leg.reduce((m, l, i) => l.reduce((m, p, k) => max(m, Math.hypot(p.x - here.x - legWas[i][k].x, p.y - here.y - legWas[i][k].y, p.z - here.z - legWas[i][k].z)), m), 0), N = min(8, max(dt > .02 ? 3 : 2, Math.ceil(far2 / (.032 * size)))), way = this.way ??= LEGS.map(() => [V(), V(), V()]), h = dt / N, low = min(leg[0][2].y, leg[1][2].y) - .16 * size, soft = exp(-2.2 * h), hold = this.hold.map((k) => 1 - (1 - k * (1 - calm) - calm * .80) ** (h * 120)), first = 6 * cols;
      for (let q = 0; q < N; q++) {
        // a quick leg goes its way in small steps, so that it never jumps through the cloth
        const f = (q + 1) / N; way.forEach((l, i) => l.forEach((p, k) => p.copy(leg[i][k]).sub(here).lerp(legWas[i][k], 1 - f).add(here))); for (let i = 0; i < first; i++) x[i] += (goal[i] - x[i]) * (q === N - 1 ? 1 : 1 / (N - q)); old.set(x); const flutter = min(1, air.length() / 5) * 1.6, T = now + f * dt;
        for (let i = 2 * cols; i < n; i++) { const a = 3 * i, r = i / cols | 0, g = hold[r], w = flutter * Math.sin(T * 13 + (i % cols) * 1.7 + r * .9); v[a] = (v[a] + h * (drag * (air.x - v[a]) - pull.x * .55 + w * air.z * .3)) * soft; v[a + 1] = (v[a + 1] - h * (9.3 * size + pull.y * .4 - drag * air.y * .6)) * soft; v[a + 2] = (v[a + 2] + h * (drag * (air.z - v[a + 2]) - pull.z * .55 - w * air.x * .3)) * soft; for (let k = 0; k < 3; k++) { x[a + k] += v[a + k] * h; x[a + k] += (goal[a + k] - x[a + k]) * g; } }
        for (let e = 0; e < 3; e++) { for (const l of this.links) { const a = 3 * l[0], b = 3 * l[1], X = x[b] - x[a], Y = x[b + 1] - x[a + 1], Z = x[b + 2] - x[a + 2], d = sqrt(X * X + Y * Y + Z * Z) || 1e-6, most = l[3] * size; let k = d > most ? (d - most) / d : 0; k += (min(d, most) - l[2] * size) / d * l[6] * (1 - k); const w = k / (l[4] + l[5]), p = w * l[4], s2 = w * l[5]; x[a] += X * p; x[a + 1] += Y * p; x[a + 2] += Z * p; x[b] -= X * s2; x[b + 1] -= Y * s2; x[b + 2] -= Z * s2; } this.push(way, size, low); }
        const slow = 1 / h; for (let i = first; i < 3 * n; i += 3) { for (let k = 0; k < 3; k++) v[i + k] = (x[i + k] - old[i + k]) * slow; const l = Math.hypot(v[i], v[i + 1], v[i + 2]); if (l > 5) { const k = 5 / l; v[i] *= k; v[i + 1] *= k; v[i + 2] *= k; } }
      }
    }
    this.legWas = (this.legWas ?? LEGS.map(() => [V(), V(), V()])); this.legWas.forEach((l, i) => l.forEach((p, k) => p.copy(leg[i][k]).sub(here)));
    // as the matrices of joints
    const F = this.frames(x, this.now ??= new Float32Array(9 * n)), Q = this.turn, { out, rest, G, grid } = this;
    for (let i = 0; i < 2 * cols; i++) for (let k = 0; k < 16; k++) { let s = 0; for (let j = 0; j < 4; j++) { const w = grid.weight[4 * i + j]; if (w) s += w * G[16 * grid.joint[4 * i + j] + k]; } out[16 * i + k] = s / 255; }
    for (let i = 2 * cols; i < n; i++) { const a = 9 * i, o = 16 * i, X = rest[3 * i], Y = rest[3 * i + 1], Z = rest[3 * i + 2]; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) out[o + 4 * c + r] = size * (F[a + r] * Q[a + c] + F[a + 3 + r] * Q[a + 3 + c] + F[a + 6 + r] * Q[a + 6 + c]); for (let r = 0; r < 3; r++) out[o + 12 + r] = x[3 * i + r] - out[o + r] * X - out[o + 4 + r] * Y - out[o + 8 + r] * Z; out[o + 15] = 1; }
  }
  /** Out of the legs and the ground. */
  push(leg, size, low) {
    const { x, n, cols, grid } = this, k = grid.leg * size; let q4 = 0; for (const l of leg) for (let j = 0; j < 2; j++) { const near = this.near[q4++];
      const p = l[j], q = l[j + 1], dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, L = dx * dx + dy * dy + dz * dz || 1, r0 = ROUND[j][0] * k + GAP * size, r1 = (j ? max(ROUND[1][1] * k, (grid.boot ?? 0) * size) : ROUND[0][1] * k) + GAP * size; for (let i = 6 * cols; i < 3 * n; i += 3) { const X = x[i] - p.x, Y = x[i + 1] - p.y, Z = x[i + 2] - p.z, t = clamp((X * dx + Y * dy + Z * dz) / L, 0, 1), ex = X - t * dx, ey = Y - t * dy, ez = Z - t * dz, R = (r0 + (r1 - r0) * t) * near[i / 3], d2 = ex * ex + ey * ey + ez * ez; if (d2 >= R * R || d2 < 1e-10) continue; const m = R / sqrt(d2) - 1; x[i] += ex * m; x[i + 1] += ey * m; x[i + 2] += ez * m; } }
    const { goal } = this, h = this.was; for (const i of this.firm) { const a = 3 * i, ox = goal[a] - h.x, oz = goal[a + 2] - h.z, l = Math.hypot(ox, oz) || 1, d = ((x[a] - goal[a]) * ox + (x[a + 2] - goal[a + 2]) * oz) / l + .004 * size; if (d < 0) { x[a] -= ox / l * d; x[a + 2] -= oz / l * d; } }
    for (let i = 6 * cols + 1; i < 3 * n; i += 3) if (x[i] < low) x[i] = low;
  }
}
