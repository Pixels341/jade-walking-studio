import test from 'node:test';
import assert from 'node:assert/strict';
import { Rope, along, throwAt, within } from '../src/play/rope.js';

const flat = () => 0, V = (x, y, z) => ({ x, y, z });
const settle = (r, a, b, seconds, push) => { for (let i = 0; i < seconds * 60; i++) r.step(1 / 60, a, b, flat, push); };
test('the hose hangs between its ends, lies on the ground and comes to rest', () => {
  const r = new Rope(), a = V(0, .93, 0), b = V(6, 1.0, 0); r.lay(a, b, 7.2); settle(r, a, b, 6); let low = 9, gap = 0; for (let i = 0; i < r.n; i++) { low = Math.min(low, r.p[i * 3 + 1]); if (i) gap = Math.max(gap, Math.hypot(r.p[i * 3] - r.p[i * 3 - 3], r.p[i * 3 + 1] - r.p[i * 3 - 2], r.p[i * 3 + 2] - r.p[i * 3 - 1])); }
  assert.ok(low >= r.r - 1e-6 && low < .03, 'low ' + low); assert.ok(gap < 7.2 / (r.n - 1) * 1.15, 'gap ' + gap); assert.ok(Math.abs(r.p[r.n * 3 - 3] - 6) < 1e-6); assert.ok(r.rest > .2, 'moves still');
});
test('it follows somebody who runs away, and is wound up afterwards', () => {
  const r = new Rope(), a = V(0, .93, 0); let x = .5; r.lay(a, V(x, 1, 0), 1.5); for (let i = 0; i < 240; i++) { x += 5 / 60; r.feed(1 / 60, x); r.step(1 / 60, a, V(x, 1, 0), flat); assert.ok(Number.isFinite(r.p[60])); } assert.ok(r.long > x && r.long < x * 1.3 + 1, r.long + ' for ' + x); assert.ok(r.tight < 1.08, 'tight ' + r.tight);
  for (let i = 0; i < 900; i++) { if (x > 2) x -= 2 / 60; r.feed(1 / 60, x); r.step(1 / 60, a, V(x, 1, 0), flat); } assert.ok(r.long < 4.5, 'left ' + r.long);
});
test('it goes round a car instead of through it', () => {
  const r = new Rope(), a = V(0, .93, 0), b = V(8, 1, 0), push = (p) => { if (Math.abs(p.x - 4) > 1 || Math.abs(p.z - .4) > 2.4 || p.y > .9) return false; const l = p.z - .4 + 2.4, h = 2.4 - p.z + .4; p.z = l < h ? -2 : 2.8; return true; }; r.lay(a, b, 9); for (let i = 0; i < 400; i++) { r.feed(1 / 60, 8); r.step(1 / 60, a, b, flat, push); }
  for (let i = 0; i < r.n; i++) { const x = r.p[i * 3], y = r.p[i * 3 + 1], z = r.p[i * 3 + 2]; assert.ok(!(Math.abs(x - 4) < .9 && Math.abs(z - .4) < 2.3 && y < .5), `inside at ${x} ${y} ${z}`); } assert.ok(r.tight < 1.05, 'tight ' + r.tight);
});
test('let go, it slides to the reel', () => { const r = new Rope(), a = V(0, .93, 0); r.lay(a, V(9, 1, 0), 10); for (let i = 0; i < 60; i++) { r.long = Math.max(1.5, r.long - 13 / 60); r.step(1 / 60, a, null, flat); } assert.ok(Math.hypot(r.p[r.n * 3 - 3], r.p[r.n * 3 - 1]) < 1.7); });
test('water that is aimed arrives', () => {
  for (const to of [V(5, .4, 2), V(-3, 2.5, 7), V(.8, .2, .1)]) { const from = V(0, 1.1, 0), d = throwAt(from, to, 24), l = Math.hypot(to.x, to.z) / Math.hypot(d.x, d.z), p = along(from, d, 24, l); assert.ok(Math.hypot(p.x - to.x, p.y - to.y, p.z - to.z) < .05); }
  const w = within(V(1, 0, 0), V(0, 0, 1), .2); assert.ok(Math.abs(Math.acos(w.z) - .2) < 1e-6); assert.deepEqual(within(V(0, 0, 1), V(0, 0, 1), .2), V(0, 0, 1));
});
