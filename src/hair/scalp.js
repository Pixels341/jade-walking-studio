// Skin where there was none under somebody's own hair: the top and back of the head, the nape, the ears.
import * as THREE from 'three';
import { LOW, NU, NV, TOP, read, smooth } from './net.js';

/** H: where the joint of the head is. The colour of the hair is put on later (Hairdo.paint). */
export function scalp(h, H) {
  const n = NU * NV, P = new Float32Array(3 * n), N = new Float32Array(3 * n), C = new Uint8Array(4 * n), J = new Uint8Array(4 * n), W = new Uint8Array(4 * n), at = (u, v) => v * NU + ((u % NU) + NU) % NU;
  for (let v = 0; v < NV; v++) for (let u = 0; u < NU; u++) { const i = v * NU + u, p = h.net.out(h.net.point(u, v, h.r[i] + .0006)); P[3 * i] = p[0] + H.x; P[3 * i + 1] = p[1] + H.y; P[3 * i + 2] = p[2] + H.z; }
  for (let v = 0; v < NV; v++) for (let u = 0; u < NU; u++) {
    const i = v * NU + u, a = 3 * at(u + 1, v), b = 3 * at(u - 1, v), c = 3 * (v ? at(u, v - 1) : at(u + NU / 2, 1)), d = 3 * at(u, Math.min(NV - 1, v + 1)); let x, y, z;
    if (!v) { x = h.net.s * -1; y = h.net.c; z = 0; } else { const e = [P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]], f = [P[c] - P[d], P[c + 1] - P[d + 1], P[c + 2] - P[d + 2]]; x = e[1] * f[2] - e[2] * f[1]; y = e[2] * f[0] - e[0] * f[2]; z = e[0] * f[1] - e[1] * f[0]; } const l = Math.hypot(x, y, z) || 1; N[3 * i] = x / l; N[3 * i + 1] = y / l; N[3 * i + 2] = z / l;
    for (let c = 0; c < 3; c++) C[4 * i + c] = Math.round(255 * (h.col[3 * i + c] / 255) ** 2); C[4 * i + 3] = h.al[i]; W[4 * i] = h.hw[i]; W[4 * i + 1] = 255 - h.hw[i]; J[4 * i + 1] = 1;
  }
  const solid = [], rim = []; for (let v = 0; v < NV - 1; v++) for (let u = 0; u < NU; u++) { const q = [at(u, v), at(u + 1, v), at(u, v + 1), at(u + 1, v + 1)], s = q.map((i) => h.al[i]), to = Math.min(...s) > 254 ? solid : Math.max(...s) > 0 ? rim : null; if (!to) continue; if (v) to.push(q[0], q[2], q[1]); to.push(q[1], q[2], q[3]); }
  const make = (index) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', pos); g.setAttribute('normal', nor); g.setAttribute('color', col); g.setAttribute('skinIndex', joint); g.setAttribute('skinWeight', weight); g.setIndex(new THREE.BufferAttribute(Uint32Array.from(index), 1)); return g; };
  const pos = new THREE.BufferAttribute(P, 3), nor = new THREE.BufferAttribute(N, 3), col = new THREE.BufferAttribute(C, 4, true), joint = new THREE.BufferAttribute(J, 4), weight = new THREE.BufferAttribute(W, 4, true); return [make(solid), make(rim)];
}

/** Two ears, for those who have none under their own hair. place: { u: column of the net, y: metres below the middle of the skull, size, out } */
export function ears(h, ear, H, { u = 49, y = .046, size = 1 } = {}) {
  const n = ear.at.length / 3, P = new Float32Array(6 * n), C = new Uint8Array(6 * n), W = new Uint8Array(8 * n), J = new Uint8Array(8 * n), I = new Uint32Array(2 * ear.index.length);
  for (let s = 0; s < 2; s++) { const way = s ? -1 : 1; for (let i = 0; i < n; i++) {
    const v = TOP + (y - ear.at[3 * i + 1] * size) / h.net.deep * LOW, R0 = read(h.r, u, v), c = way * (u + ear.at[3 * i] * size / (2 * Math.PI * R0) * NU), q = h.net.out(h.net.point(c, v, read(h.r, c, v) + ear.at[3 * i + 2] * size)), o = s * n + i; P[3 * o] = q[0] + H.x; P[3 * o + 1] = q[1] + H.y; P[3 * o + 2] = q[2] + H.z;
    for (let k = 0; k < 3; k++) C[3 * o + k] = Math.round(255 * Math.min(1, (read(h.col, c, v, 3, k) / 255) ** 2 * ear.tone[3 * i + k])); W[4 * o] = 255; }
    for (let i = 0; i < ear.index.length; i += 3) { const o = s * ear.index.length + i; I[o] = s * n + ear.index[i]; I[o + 1] = s * n + ear.index[i + (s ? 2 : 1)]; I[o + 2] = s * n + ear.index[i + (s ? 1 : 2)]; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals(); return g;
}

/** The neckband of a shirt, all round but for the front, where it runs out. */
export function neckband(h, H) {
  const R = 7, P = [], C = [], W = [], J = [], I = [], { row, out, col } = h.band;
  for (let u = 0; u <= NU; u++) { const c = u % NU, a = Math.min(c, NU - c) / NU * 360, k = smooth((a - 48) / 14), top = row[c] - 1.6 * k, end = row[c] + 1.4 + 6 * k; for (let j = 0; j < R; j++) {
    const s = j / (R - 1), v = Math.min(NV - 1, top + (end - top) * [0, .02, .10, .3, .6, .85, 1][j]), skin = read(h.r, c, v), full = skin + .0025 + Math.max(.0015, out[c] * .5 + .0025), r = j === 0 ? skin - .001 : skin + (full - skin) * [0, .75, .97, 1, 1, .9, .45][j] * (.35 + .65 * k), q = h.net.out(h.net.point(c, v, r)), l = [.7, .95, 1, .96, 1, .9, .8][j] * (1 + .06 * (c % 2 ? 1 : -1));
    P.push(q[0] + H.x, q[1] + H.y, q[2] + H.z); for (const x of col) C.push(Math.min(1, x * l)); const b = read(h.hw, c, v) / 255; W.push(b, 1 - b, 0, 0); J.push(0, 1, 0, 0); if (u < NU && j < R - 1 && k > .02) { const i = u * R + j; I.push(i, i + 1, i + R, i + 1, i + R + 1, i + R); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4)); g.setIndex(I); g.computeVertexNormals(); return g;
}
