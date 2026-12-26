// The brick house: the ground around it, the way through the door into every room and up the stairs. And doors on cars that nobody gets in by.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { meet, sortOut } from '../src/drive/cells.js';
import { DriveMap } from '../src/drive/map.js';
import { DOOR, PORCH, STEPS } from '../src/home/plot.js';
import { CARS } from '../src/drive/cars.js';
import { SIDES, leaf, room } from '../src/drive/gates.js';
import { pack, unpack } from '../src/drive/remote.js';

const V = THREE.Vector3, bin = readFileSync(new URL('../land/homein.bin', import.meta.url)), head = JSON.parse(bin.subarray(8, 8 + bin.readUInt32LE(4))), what = head.inside;
const map = new DriveMap(), H = map.home; H.furnish(what); const [low, high] = what.floors;
/** One step of somebody walking: where they end up, with the floor under their feet. */
const step = (a, b, h, da, db) => { const s = H.spot(a + da, b + db, h), p = new V(s.x, s.y, s.z); map.keepOut(p); const f = H.level(p) ?? map.height(p.x, p.z), y = f - H.y; return Math.abs(y - h) > .42 ? null : [H.a(p.z), H.b(p.x), y]; };
/** Everywhere somebody can walk to from the path in front of the house. */
function walk(open) {
  H.open = open; const S = .14, seen = new Set(), out = [], key = (a, b, h) => `${Math.round(a / S)},${Math.round(b / S)},${Math.round(h / .5)}`, list = [[STEPS.a, 7, map.height(H.spot(0, 7).x, H.spot(STEPS.a, 7).z) - H.y]];
  while (list.length && seen.size < 40000) { const [a, b, h] = list.pop(), k = key(a, b, h); if (seen.has(k) || Math.abs(a) > 9 || b > 8 || b < -11.5) continue; seen.add(k); out.push([a, b, h]); for (const [i, j] of [[S, 0], [-S, 0], [0, S], [0, -S]]) { const n = step(a, b, h, i, j); if (n && Math.hypot(n[0] - a - i, n[1] - b - j) < .10) list.push(n); } }
  return out;
}
const inside = ([a, b, h]) => Math.abs(a) < 5.2 && b < -.5 && b > -9.3 && h > .55, there = (L, a, b, h, r = .6) => L.some((p) => Math.hypot(p[0] - a, p[1] - b) < r && Math.abs(p[2] - h) < .25);

test('the porch is reached over the steps, and the house stands only today', () => {
  const at = (a, b) => { const p = H.spot(a, b); return map.height(p.x, p.z) - H.y; }; assert.ok(Math.abs(at(STEPS.a, 2) - PORCH.floor) < .01); let last = 9; for (let b = 3; b < 5.4; b += .1) { const y = at(STEPS.a, b); assert.ok(y <= last + 1e-6 && last - y < .2 || last === 9); last = y; } assert.ok(last < .1);
  assert.ok(Math.abs(DOOR.hinge + DOOR.wide / 2 - STEPS.a) < .02, 'the door is in line with the steps'); map.today(false); assert.equal(map.home, null); const p = H.spot(0, -4); assert.equal(map.roofed(p.x, p.z), 0); map.today(true); assert.ok(map.roofed(p.x, p.z) > 5);
});
test('the shut door keeps everybody out, the open one leads into every room on both floors', () => {
  const shut = walk(0); assert.ok(there(shut, STEPS.a, 1.2, PORCH.floor), 'to the door'); assert.equal(shut.filter(inside).length, 0, 'nobody gets in through a wall'); const open = walk(1); assert.ok(open.length < 39000);
  for (const [a, b] of [[.3, -2], [.6, -8.2], [-3.4, -3.4], [-1.6, -7.2], [2.4, -3.2], [3.2, -7]]) assert.ok(there(open, a, b, low, .9), `downstairs ${a} ${b}`); for (const [a, b] of [[.5, -1.4], [-3, -1.6], [2.6, -2.4], [-2.4, -7], [2.6, -7]]) assert.ok(there(open, a, b, high, 1.0), `upstairs ${a} ${b}`);
  for (const [a, b, h] of open) if (h > high - .1) assert.ok(Math.abs(a) < 5.4 && b < 0 && b > -9.5, 'nobody walks through a wall upstairs'); H.open = 0;
});
test('the camera and shots stop at the walls inside', () => {
  const p = H.spot(-3, -3, low + 1.5), from = new V(p.x, p.y, p.z); for (let i = 0; i < 24; i++) { const w = i / 24 * Math.PI * 2, d = new V(Math.sin(w), 0, Math.cos(w)), h = H.hit(from, d); assert.ok(h && h.far < 11, `direction ${i}`); const q = from.clone().addScaledVector(d, h.far); assert.ok(Math.abs(H.a(q.z)) < 5.6 && H.b(q.x) < .1 && H.b(q.x) > -9.7); } assert.ok(!H.solidAt(from)); { const u = H.spot(-3, -7, high + 1.5), d = H.hit(new V(u.x, u.y, u.z), new V(0, -1, 0)); assert.ok(d.far < 1.6 && d.n[2] === 1, 'the upper floor stops a shot'); } assert.ok(H.hit(from, new V(0, 1, 0)).far < 2.6); assert.ok(H.hit(from, new V(0, -1, 0)).far < 1.7);
});
test('a rear side door makes room, and never pushes anybody into the car', () => {
  for (const spec of CARS.filter((c) => c.hind)) for (const id of ['L', 'R']) {
    const s = SIDES[id], [hinge, end] = leaf(spec, id, 1); assert.ok(end[0] * s > hinge[0] * s + .5 && end[1] < hinge[1]); assert.ok(Math.abs(leaf(spec, id, 0)[1][0] - hinge[0]) < 1e-9);
    for (let a = 1.16; a < 2; a += .07) for (let b = -2; b < .6; b += .07) for (const [v, moving] of [[.3, true], [.7, true], [1, false]]) { const [x, z] = room(spec, id, v, moving, [a * s, b]); assert.ok(x * s > .88, `into the car from ${a} ${b}`); assert.ok(Math.hypot(x - a * s, z - b) < 1.05); const [[hx, hz], [ex, ez]] = leaf(spec, id, v), lx = ex - hx, lz = ez - hz, t = Math.max(0, Math.min(1, ((x - hx) * lx + (z - hz) * lz) / (lx * lx + lz * lz))); assert.ok(Math.hypot(x - hx - lx * t, z - hz - lz * t) > .2, `in the door from ${a} ${b} at ${v}`); }
  }
  assert.ok(CARS.some((c) => c.hind)); const s = { time: 5, model: 1, flags: { hindR: true }, car: {}, root: { p: { x: 0, y: 0, z: 0 }, q: { x: 0, y: 0, z: 0, w: 1 } }, hips: { x: 0, y: 0, z: 0 }, bones: () => null, face: () => 0 }, u = unpack(pack(s)).flags; assert.equal(u.hindR, true); assert.equal(u.hindL, false);
});
test('a line meets a model that stands in several places where three.js says so', async () => {
  const g = new THREE.TorusKnotGeometry(1, .3, 160, 16), m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), 3), root = new THREE.Group(); root.add(m); root.position.set(3, 1, -2); root.rotation.y = .6;
  [[0, 0, 0, 1], [5, 1, 0, 1.6], [-4, 0, 3, .7]].forEach(([x, y, z, s], i) => m.setMatrixAt(i, new THREE.Matrix4().makeRotationY(i).scale(new V(s, s, s)).setPosition(x, y, z))); root.updateMatrixWorld(true); const plain = new THREE.InstancedMesh(g.clone(), m.material, 3); plain.instanceMatrix = m.instanceMatrix; plain.matrixWorld.copy(m.matrixWorld);
  await sortOut(root); let hits = 0; for (let i = 0; i < 400; i++) { const w = i * .37, ray = new THREE.Raycaster(new V(9 * Math.sin(w), 1 + Math.sin(i), 9 * Math.cos(w)), new V(3 + Math.sin(i * 1.7) * 4 - 9 * Math.sin(w), Math.cos(i * 2.3) - Math.sin(i), -2 + Math.sin(i * .9) * 4 - 9 * Math.cos(w)).normalize()), a = meet([root], ray)[0], b = []; plain.raycast(ray, b); b.sort((p, q) => p.distance - q.distance); assert.equal(!!a, !!b[0], `line ${i}`); if (a) { hits++; assert.ok(Math.abs(a.distance - b[0].distance) < 1e-3); assert.equal(a.instanceId, b[0].instanceId); } } assert.ok(hits > 60, String(hits));
});
