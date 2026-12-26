// Skirts: the cloth hangs from the waist, keeps out of the legs, lies on them when somebody sits, and never flies apart.
import assert from 'node:assert/strict'; import test from 'node:test'; import * as THREE from 'three'; import { Drape } from '../src/outfit/drape.js';

const NAMES = ['Hips', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot'], AT = [[0, .95, 0], [.1, .9, 0], [.1, .5, 0], [.1, .1, 0], [-.1, .9, 0], [-.1, .5, 0], [-.1, .1, 0]], UP = [-1, 0, 1, 2, 0, 4, 5];
/** Somebody with two legs, and a skirt of a given length around them. */
function person({ long = .5, wide = .28, hold = .035, kind = 'drape' } = {}) {
  const bones = NAMES.map((n) => Object.assign(new THREE.Bone(), { name: n })); bones.forEach((b, i) => { if (UP[i] >= 0) bones[UP[i]].add(b); b.position.fromArray(AT[i]); if (UP[i] >= 0) b.position.sub(new THREE.Vector3(...AT[UP[i]])); }); bones[0].updateWorldMatrix(true, true); const skeleton = new THREE.Skeleton(bones), rows = 7, cols = 24, at = [], w = [], joint = [], weight = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const a = c / cols * 2 * Math.PI - Math.PI, v = Math.max(0, r - 1) / (rows - 2), R = .15 + (wide - .15) * Math.min(1, v * 1.4), y = r ? 1.02 - long * v : 1.05, x = Math.sin(a) * R; at.push(x, y, Math.cos(a) * R); w.push(2 * Math.PI * R / cols * 1.5); const down = Math.min(1, Math.max(0, (.95 - y) / .15)), left = Math.min(1, Math.max(0, x / .15 + .5)); joint.push(0, 1, 4, 0); const l = Math.round(255 * down * left), q = Math.round(255 * down) - l; weight.push(255 - l - q, l, q, 0); }
  const time = { now: 10 }, grid = { rows, cols, at: Float32Array.from(at), wide: Float32Array.from(w), joints: NAMES, joint: Uint8Array.from(joint), weight: Uint8Array.from(weight), kind, hold, leg: 1, names: Object.fromEntries(NAMES.map((n) => [n, n])) }, d = new Drape(grid, { skeleton, bindMatrix: new THREE.Matrix4() }, () => null, () => time.now);
  const run = (seconds, pose = () => {}) => { for (let i = 0, n = Math.round(seconds * 60); i < n; i++) { time.now += 1 / 60; pose(i / 60); bones[0].updateWorldMatrix(true, true); d.skeleton.update(); } }; return { bones, d, run, time, rows, cols };
}
const at = (d, r, c) => d.x.slice(3 * (r * d.cols + c), 3 * (r * d.cols + c) + 3), front = 12, inside = ({ d, bones }) => { let least = 9; const p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Vector3(); for (const [i, j, r0, r1] of [[1, 2, .093, .065], [2, 3, .066, .046], [4, 5, .093, .065], [5, 6, .066, .046]]) { a.setFromMatrixPosition(bones[i].matrixWorld); b.setFromMatrixPosition(bones[j].matrixWorld); const s = new THREE.Line3(a.clone(), b.clone()); for (let n = 2 * d.cols; n < d.n; n++) { p.fromArray(d.x, 3 * n); const t = s.closestPointToPointParameter(p, true); s.at(t, q); least = Math.min(least, p.distanceTo(q) - (r0 + (r1 - r0) * t)); } } return least; };
const whole = (d) => { assert.ok(d.x.every(Number.isFinite), 'places'); assert.ok(d.out.every(Number.isFinite), 'matrices'); };

test('skirt: at rest it hangs where it was sewn, and its matrices leave it there', () => {
  const p = person(); p.run(2); whole(p.d); let most = 0; for (let n = 0; n < p.d.n; n++) most = Math.max(most, Math.hypot(...[0, 1, 2].map((k) => p.d.x[3 * n + k] - p.d.rest[3 * n + k]))); assert.ok(most < .09, `moved ${most}`); const low = p.d.x.filter((_, i) => i % 3 === 1).reduce((a, b) => Math.min(a, b)); assert.ok(Math.abs(low - .52) < .05, `hem ${low}`);
  for (let i = 0; i < 2 * p.cols; i++) for (let k = 0; k < 16; k++) assert.ok(Math.abs(p.d.out[16 * i + k] - (k % 5 === 0 ? 1 : 0)) < .01);
});
test('skirt: a stride pushes the cloth, no leg comes through', () => {
  for (const o of [{}, { long: .85, wide: .34 }, { kind: 'pleat', hold: .1 }]) { const p = person(o); p.run(.5); let least = 9; for (let i = 0; i < 90; i++) { p.run(1 / 60, () => { const t = i / 60 * 9; p.bones[1].rotation.x = -.75 * Math.sin(t); p.bones[4].rotation.x = .75 * Math.sin(t); p.bones[2].rotation.x = .5 + .5 * Math.cos(t); p.bones[0].position.z = i / 60 * 4; }); least = Math.min(least, inside(p)); } whole(p.d); assert.ok(least > -.006, `${JSON.stringify(o)} ${least}`); }
});
test('skirt: when somebody sits, it lies on the thighs', () => {
  const p = person(); p.run(.4); p.run(1.5, () => { p.bones[1].rotation.x = p.bones[4].rotation.x = -1.5; p.bones[2].rotation.x = p.bones[5].rotation.x = 1.5; }); whole(p.d); const hem = at(p.d, p.rows - 1, front); assert.ok(hem[1] > .85 && hem[2] > .25, `hem in front ${[...hem]}`); assert.ok(inside(p) > -.006);
});
test('skirt: somebody on their head keeps it on', () => { const p = person(); p.run(.4); p.run(1.5, () => { p.bones[0].rotation.x = Math.PI; }); const hem = at(p.d, p.rows - 1, front), hips = p.bones[0].position.y; assert.ok(hem[1] > hips + .2, `hem ${hem[1]} hips ${hips}`); });
test('skirt: travelling through time, fast cars and pauses do not tear it', () => {
  const p = person(); p.run(.5); p.bones[0].position.set(500, 40, -300); p.run(1 / 60); assert.ok(Math.abs(at(p.d, 6, 3)[0] - 500) < .6); p.run(2, (t) => { p.bones[0].position.x = 500 + 70 * t; }); whole(p.d); let far = 0; for (let n = 0; n < p.d.n; n++) far = Math.max(far, Math.abs(p.d.x[3 * n] - p.bones[0].position.x)); assert.ok(far < .7, `far ${far}`); p.time.now += 30; p.run(1 / 60); whole(p.d); const was = p.d.x.slice(); p.d.move(); assert.deepEqual(p.d.x, was);
});
test('skirt: it costs next to nothing', () => { const p = person(); p.run(1); const t = performance.now(); p.run(2); const each = (performance.now() - t) / 120; assert.ok(each < 1.2, `${each.toFixed(2)} ms for a picture`); });
