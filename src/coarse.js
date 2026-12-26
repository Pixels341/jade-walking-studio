// Dense shapes in a coarser grain. A person here has more than two million triangles, and from a few steps away most of them are smaller than a dot of the picture.
// The points stay the same ones: only the list of triangles is a shorter one, so that joints, faces, cloth and cuts work as before. Up close, everything is drawn as it is.
import { calmly } from './calm.js';

export const CELLS = [.0025, .005, .010, .020, .040], MANY = 24000;
const STRANDS = /hair strands$|^Hair new$/i, LEAFY = /^(green|leaf|petal|blade)/, NONE = 0xffffffff;

/** Numbers in place of keys made of two whole numbers. */
class Names {
  constructor(n) { let s = 1024; while (s < n * 2) s *= 2; this.mask = s - 1; this.a = new Uint32Array(s); this.b = new Uint32Array(s); this.v = new Uint32Array(s).fill(NONE); this.n = 0; }
  of(a, b) { let h = Math.imul(a ^ Math.imul(b, 0x9e3779b1), 0x85ebca6b); h = (h ^ (h >>> 15)) & this.mask; for (;;) { const v = this.v[h]; if (v === NONE) { this.a[h] = a; this.b[h] = b; return this.v[h] = this.n++; } if (this.a[h] === a && this.b[h] === b) return v; h = (h + 1) & this.mask; } }
}
/** Which points hang together: for every point the first one of its piece. */
export function* pieces(index, n) {
  const up = new Uint32Array(n); for (let i = 0; i < n; i++) up[i] = i; const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let t = 0; t < index.length; t += 3) { if (!(t % 12288)) yield; const a = root(index[t]), b = root(index[t + 1]), c = root(index[t + 2]), m = Math.min(a, b, c); up[a] = up[b] = up[c] = m; }
  for (let i = 0; i < n; i++) { if (!(i & 16383)) yield; up[i] = root(i); } return up;
}
/** What the points of a shape have in common at every grain: their pieces, and which of them lie in the same place. */
export function* study(position, index) {
  const n = position.count, P = position.array, S = position.isInterleavedBufferAttribute ? position.data.stride : position.itemSize, O = position.offset ?? 0, piece = yield* pieces(index, n), x = new Float32Array(3), bits = new Uint32Array(x.buffer), flat = new Names(n), places = new Names(n), place = new Uint32Array(n);
  for (let i = 0; i < n; i++) { if (!(i & 8191)) yield; x[0] = P[i * S + O] + 0; x[1] = P[i * S + O + 1] + 0; x[2] = P[i * S + O + 2] + 0; place[i] = places.of(flat.of(bits[0], bits[1]), bits[2]); } const many = new Uint8Array(places.n); for (let i = 0; i < n; i++) if (many[place[i]] < 255) many[place[i]]++; return { n, P, S, O, piece, place, many };
}
/** For every point the one that stands for it: one for each small box and each piece. Where two pieces meet, both take a point in the same place, so that no gap opens. scale: size of one step of the numbers. */
export function* gather(s, cell, scale = 1) {
  const { n, P, S, O, piece, place, many } = s, k = scale / cell, flat = new Names(n), boxes = new Names(n), box = new Uint32Array(n); for (let i = 0; i < n; i++) { if (!(i & 8191)) yield; box[i] = boxes.of(flat.of(Math.floor(P[i * S + O] * k) + 0x40000000, Math.floor(P[i * S + O + 1] * k) + 0x40000000), Math.floor(P[i * S + O + 2] * k) + 0x40000000); }
  const best = new Uint32Array(boxes.n).fill(NONE); for (let i = 0; i < n; i++) { if (!(i & 16383)) yield; const b = box[i], w = best[b]; if (w === NONE || many[place[i]] > many[w]) best[b] = place[i]; }
  const own = new Names(n), rep = new Uint32Array(n), map = new Uint32Array(n); for (let i = 0; i < n; i++) { if (!(i & 8191)) yield; const q = own.n, o = map[i] = own.of(box[i], piece[i]); if (o === q || place[i] === best[box[i]]) rep[o] = i; } for (let i = 0; i < n; i++) map[i] = rep[map[i]]; return map;
}
/** Hairs: every one of them stays, with fewer bends. Each is a ribbon with two points in every row. Null if they are made in another way. */
export function* bends(s, skip) {
  const { n, piece } = s, map = new Uint32Array(n); for (let a = 0; a < n;) { if (!(a & 1023)) yield; let b = a + 1; while (b < n && piece[b] === a) b++; if (piece[a] !== a || (b - a) % 2) return null; const rows = (b - a) / 2; for (let i = a; i < b; i++) { const r = (i - a) >> 1; map[i] = r === rows - 1 ? i : a + 2 * (Math.floor(r / skip) * skip) + ((i - a) & 1); } a = b; } return map;
}
/** The triangles that are left. few: of every so many hairs only one. */
export function* shorter(index, map, piece = null, few = 1) {
  const out = new Uint32Array(index.length); let k = 0; for (let t = 0; t < index.length; t += 3) { if (!(t % 24576)) yield; const a = map[index[t]], b = map[index[t + 1]], c = map[index[t + 2]]; if (a === b || b === c || a === c || (few > 1 && (Math.imul(piece[a], 0x9e3779b1) >>> 16) % few)) continue; out[k++] = a; out[k++] = b; out[k++] = c; } return out.slice(0, k);
}

export class Coarse {
  /** make(array): an index for three.js. */
  constructor(renderer, make) {
    this.make = make; this.known = new WeakMap(); this.queue = []; this.busy = false; this.on = true; this.dot = 0; this.eye = null; this.saved = 0; const self = this, draw = renderer.renderBufferDirect;
    renderer.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      const ix = geometry.index; if (ix === null || ix.count < MANY * 3 || !self.dot) return draw.call(renderer, camera, scene, geometry, material, object, group); const other = self.pick(scene === null, geometry, material, object, group); if (!other) return draw.call(renderer, camera, scene, geometry, material, object, group);
      geometry.index = other; try { draw.call(renderer, camera, scene, geometry, material, object, group); } finally { geometry.index = ix; }
    };
  }
  /** Before a picture: how large one dot of it is, seen from one meter away; 0: everything is drawn as it is. */
  look(eye, dot) { this.eye = eye; this.dot = this.on ? dot : 0; }
  pick(shade, g, material, o, group) {
    if (group || g.drawRange.start || g.drawRange.count !== Infinity) return null; let e = g.coarse; if (e === undefined || (e && (e.from !== g.index || e.version !== g.index.version))) e = g.coarse = this.meets(g, material, o); if (!e) return null;
    const cell = shade ? (o.userData.isUmbra ? .02 : .010) : 2.4 * this.dot * this.away(o, g); let l = CELLS.length - 1; while (l >= 0 && CELLS[l] > cell) l--; for (let want = l; l >= 0; l--) { const x = e.levels[l]; if (x) return x.index; if (l === want && x === undefined) { e.levels[l] = null; this.queue.push([e, l]); this.work(); } } return null;
  }
  /** How far the nearest part of it may be. */
  away(o, g) { const E = this.eye; let s = o.boundingSphere ?? null, m = o.matrixWorld.elements; if (!s && o.isSkinnedMesh) { m = o.skeleton.bones[0].matrixWorld.elements; return Math.max(.2, Math.hypot(m[12] - E.x, m[13] - E.y, m[14] - E.z) - .75); } s ??= g.boundingSphere; if (!s) return 0; const c = s.center, x = m[0] * c.x + m[4] * c.y + m[8] * c.z + m[12], y = m[1] * c.x + m[5] * c.y + m[9] * c.z + m[13], z = m[2] * c.x + m[6] * c.y + m[10] * c.z + m[14]; return Math.max(0, Math.hypot(x - E.x, y - E.y, z - E.z) - s.radius * Math.hypot(m[0], m[1], m[2])); }
  meets(g, material, o) { const p = g.attributes.position; if (!p || !p.array || !g.index.array || p.isInstancedBufferAttribute || LEAFY.test(material.name) && !o.userData.dense || (o.isInstancedMesh && o.instanceMatrix.count > 6) || p.usage === 35048) return null; return { g, from: g.index, version: g.index.version, position: p, hair: STRANDS.test([o.material].flat()[0].name), levels: [] }; }
  async work() {
    if (this.busy) return; this.busy = true; await null; while (this.queue.length) { const [e, l] = this.queue.shift(); if (e.g.coarse !== e) continue; try { const a = await calmly(this.build(e, l), 3, 6); if (e.g.coarse !== e) continue; e.levels[l] = a && a.length < e.from.count * .8 ? { index: this.make(a) } : l ? null : null; } catch (x) { console.error(x); } } this.busy = false;
  }
  *build(e, l) {
    const ix = e.from.array, p = e.position; let k = this.known.get(p); if (!k || k.version !== p.version) this.known.set(p, k = { version: p.version, maps: [], study: yield* study(p, ix) }); const s = k.study, few = e.hair && l > 1 ? 2 : 1; k.maps[l] ??= e.hair ? yield* bends(s, [2, 3, 5, 6, 6][l]) : yield* gather(s, CELLS[l]); return k.maps[l] ? yield* shorter(ix, k.maps[l], s.piece, few) : null;
  }
}
