// The 1950s diner: you can get to every seat, and only through the door.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { SEATS, Visit } from '../src/drive/visit.js';
import { toLocal, toWorld } from '../src/drive/diner.js';

const S = .07, visit = { here: true, diner: { open: 1 } }, p = new Vector3();
const free = (x, z) => { const f = Visit.prototype.floor.call(visit, toWorld(x, 0, z, p)); if (f === null) return false; const l = toLocal(p); return Math.hypot(l.x - x, l.z - z) < .005; };
const seen = new Set(), list = [[0, Math.round(4.6 / S)]];
while (list.length) { const [i, j] = list.pop(), k = i + ',' + j; if (seen.has(k) || Math.abs(i * S) > 11 || Math.abs(j * S) > 6 || !free(i * S, j * S)) continue; seen.add(k); list.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
const spots = [...seen].map((k) => k.split(',').map((n) => n * S));

test('Every seat in the diner can be reached from the door', () => {
  assert.equal(SEATS.length, 26);
  for (const [i, s] of SEATS.entries()) assert.ok(spots.some(([x, z]) => Math.hypot(x - s.from.x, z - s.from.z) < .30), `seat ${i} at ${s.from.x.toFixed(2)}, ${s.from.z.toFixed(2)}`);
});
test('Nobody walks out through a wall of the diner', () => {
  for (const [x, z] of spots) assert.ok((Math.abs(x) < 8.34 && Math.abs(z) < 3.16) || (Math.abs(x) < 1.1 && z > 0), `${x.toFixed(2)}, ${z.toFixed(2)}`);
  assert.ok(spots.some(([x, z]) => x < -7 && z < -1.5), 'behind the counter');
});
test('Pushed into a wall, a stool or the counter, you are put back outside it', () => {
  for (let i = 0; i < 4000; i++) { const x = Math.sin(i * 12.9898) * 8.9, z = Math.sin(i * 78.233) * 3.6; toWorld(x, 0, z, p); for (let n = 0; n < 12; n++) Visit.prototype.floor.call(visit, p); const l = toLocal(p); assert.ok(Number.isFinite(l.x + l.z)); assert.ok(!(l.x > -6.36 && l.x < 5.56 && l.z > -1.04 && l.z < -.40), `in the counter at ${l.x.toFixed(2)}, ${l.z.toFixed(2)}`); }
});
