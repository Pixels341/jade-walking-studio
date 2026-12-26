// Which triangles of a body are drawn. A hairstyle and an outfit can each cover a part of it: what both leave over is drawn.
import * as THREE from 'three';

const KEEP = 2, state = new WeakMap(), cuts = new WeakMap();   // mesh -> { whole, covers, used }, whole shape -> name -> { shape, users, at }
let clock = 0;
/** The shape of a mesh as it was loaded, whatever covers it now. */
export const whole = (o) => state.get(o)?.whole ?? o.geometry;
/** who: 'hair' or 'outfit'. c: null, or { key, gone: numbers of the triangles that are not drawn, runs: [first, how many, …] of those that still are, under: true if the shape knows which of its points lie under new skin }. The same key always means the same. */
export function cover(o, who, c) {
  let s = state.get(o); if (!s) { if (!c) return; state.set(o, s = { whole: o.geometry, covers: new Map(), used: null }); } if (c) s.covers.set(who, c); else if (!s.covers.delete(who)) return;
  const list = [...s.covers].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, x]) => x), was = s.used; s.used = null; if (!list.length) o.geometry = s.whole; else { let all = cuts.get(s.whole); if (!all) cuts.set(s.whole, all = new Map()); const name = list.map((x) => x.key).join('|'); if (!all.has(name)) all.set(name, { shape: cut(s.whole, list), users: 0 }); s.used = all.get(name); s.used.users++; s.used.at = ++clock; o.geometry = s.used.shape; }
  if (was) { was.users--; tidy(s.whole); }
}
/** Which triangles are left. */
export function left(count, list) {
  const on = new Uint8Array(count).fill(1); for (const { gone, runs } of list) { if (gone) for (const t of gone) on[t] = 0; if (runs) { let t = 0; for (let i = 0; i < runs.length; i += 2) { on.fill(0, t, runs[i]); t = runs[i] + runs[i + 1]; } on.fill(0, t); } } return on;
}
function cut(g, list) {
  const a = g.index.array, on = left(a.length / 3, list), b = new a.constructor(a.length); let n = 0; for (let t = 0; t < on.length; t++) if (on[t]) { b[n++] = a[3 * t]; b[n++] = a[3 * t + 1]; b[n++] = a[3 * t + 2]; }
  const s = new THREE.BufferGeometry(); for (const x in g.attributes) s.setAttribute(x, g.attributes[x]); if (g.userData.under && list.some((x) => x.under)) s.setAttribute('under', g.userData.underAt ??= new THREE.BufferAttribute(g.userData.under, 1, true)); s.morphAttributes = g.morphAttributes; s.morphTargetsRelative = g.morphTargetsRelative; s.setIndex(new THREE.BufferAttribute(b.slice(0, Math.max(3, n)).fill(0, n), 1)); s.boundingBox = g.boundingBox; s.boundingSphere = g.boundingSphere; return s;
}
/** Lists that nobody uses any more go, but not the points: those belong to all of them. */
function tidy(g) { const all = cuts.get(g), idle = [...all].filter(([, e]) => !e.users).sort(([, a], [, b]) => a.at - b.at); for (const [name, e] of idle.slice(0, Math.max(0, idle.length - KEEP))) { const s = e.shape; for (const x in s.attributes) s.deleteAttribute(x); s.morphAttributes = {}; s.dispose(); all.delete(name); } }
