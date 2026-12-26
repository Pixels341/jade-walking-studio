// Loose cloth that lags behind the body, and your own pictures on it.
import assert from 'node:assert/strict'; import test from 'node:test'; import * as THREE from 'three'; import { axes, Prints, PRINTS, readPrints } from '../src/outfit/print.js'; import { breathe, breeze, loosen, N, NODES, standing, Sway } from '../src/outfit/sway.js';

const AT = { hips: [0, .95, 0, null], spine: [0, 1.05, 0, 'hips'], chest: [0, 1.2, 0, 'spine'], neck: [0, 1.45, 0, 'chest'], head: [0, 1.52, 0, 'neck'] }; for (const [s, k] of [['left', 1], ['right', -1]]) Object.assign(AT, { [s + 'UpperArm']: [.18 * k, 1.4, 0, 'chest'], [s + 'LowerArm']: [.30 * k, 1.15, 0, s + 'UpperArm'], [s + 'Hand']: [.40 * k, .92, 0, s + 'LowerArm'], [s + 'UpperLeg']: [.1 * k, .9, 0, 'hips'], [s + 'LowerLeg']: [.1 * k, .5, 0, s + 'UpperLeg'], [s + 'Foot']: [.1 * k, .1, 0, s + 'LowerLeg'] });
function person({ leave = [] } = {}) {
  const joints = {}; for (const [n, [x, y, z, up]] of Object.entries(AT)) { const b = joints[n] = Object.assign(new THREE.Bone(), { name: n }); b.position.set(x, y, z); if (up) { b.position.sub(new THREE.Vector3(...AT[up])); joints[up].add(b); } } joints.hips.updateWorldMatrix(true, true); const S = new THREE.Skeleton(Object.entries(joints).filter(([n]) => !leave.includes(n)).map(([, b]) => b)), body = standing(joints, S), time = { now: 5 }, sway = new Sway(body, joints, () => null, () => time.now);
  const run = (seconds, pose = () => {}) => { let most = 0; for (let i = 0; i < Math.round(seconds * 60); i++) { time.now += 1 / 60; pose(i / 60); joints.hips.updateWorldMatrix(true, true); sway.move(); for (const d of sway.D) { assert.ok([d.x, d.y, d.z, d.w].every(Number.isFinite)); most = Math.max(most, Math.hypot(d.x, d.y, d.z)); } } return most; }; return { joints, S, body, sway, run, time };
}
const all = (g) => { let s; do s = g.next(); while (!s.done); return s.value; };
/** A tube of cloth round a line. */
function tube(from, to, r, joint) { const P = [], J = [], W = []; for (let i = 0; i <= 20; i++) for (let c = 0; c < 8; c++) { const t = i / 20, a = c / 8 * 2 * Math.PI; P.push(from[0] + (to[0] - from[0]) * t + Math.sin(a) * r, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t + Math.cos(a) * r); J.push(joint, 0, 0, 0); W.push(255, 0, 0, 0); } return { P: Float32Array.from(P), joint: Uint16Array.from(J), weight: Uint8Array.from(W) }; }

test('cloth: joints that move no skin of their own are found all the same', () => {
  const a = person(), b = person({ leave: ['leftLowerArm', 'rightLowerArm'] }); for (const n of Object.keys(AT)) assert.ok(a.body.J[n].distanceTo(b.body.J[n]) < 1e-6, n);
  assert.equal(b.body.part[b.S.bones.indexOf(b.joints.leftHand)], 1); assert.equal(b.body.part[b.S.bones.indexOf(b.joints.rightFoot)], 4); assert.equal(b.body.part[b.S.bones.indexOf(b.joints.chest)], 0);
});
test('cloth: hems are loose, shoulders and waistbands are not', () => {
  const { body, S, joints } = person(), id = (n) => S.bones.indexOf(joints[n]), at = (r, i) => r.to[4 * i] / 255, tee = all(loosen({ name: 'tee', ...tube([0, .85, 0], [0, 1.45, 0], .15, id('chest')) }, body)); assert.ok(at(tee, 0) > .9); assert.equal(at(tee, 8 * 20), 0);
  assert.equal(at(all(loosen({ name: 'tee', tuck: 1.0, ...tube([0, .99, 0], [0, 1.45, 0], .15, id('chest')) }, body)), 0), 0, 'tucked in');
  const leg = all(loosen({ name: 'jeans', ...tube([.1, .9, 0], [.1, .12, 0], .08, id('leftUpperLeg')) }, body)); assert.ok(at(leg, 0) < .02 && at(leg, 8 * 19) > .6); assert.equal(NODES[leg.to[4 * 8 * 19 + 2]], 'LS');
  for (const name of ['boots', 'bag', 'skin', 'nonsense']) assert.ok(all(loosen({ name, ...tube([0, .85, 0], [0, 1.45, 0], .15, 0) }, body)).to.every((v) => v === 0), name);
  const own = tube([.1, .9, 0], [.1, .12, 0], .08, id('leftUpperLeg')); assert.ok(all(loosen({ name: 'own', ...own, bare: () => 1 }, body)).to.every((v) => v === 0), 'skin keeps still'); assert.ok(all(loosen({ name: 'own', ...own, bare: () => 0 }, body)).to.some((v) => v > 60));
});
test('cloth: it rests, lags behind when somebody starts, and never gets far', () => {
  const p = person(); breathe(0, false); assert.ok(p.run(2) < .016, 'rest'); const z = () => p.sway.D[NODES.indexOf('back')].z; p.run(.25, (t) => { p.joints.hips.position.z = 6 * t; }); assert.ok(z() < -.01, `behind ${z()}`);
  let g = 1.5; const most = p.run(3, (t) => { p.joints.hips.position.z = g + 6 * t; p.joints.leftUpperLeg.rotation.x = Math.sin(t * 10); p.joints.leftUpperArm.rotation.x = -Math.sin(t * 10); }); assert.ok(most <= .1201, `${most}`); p.run(3); assert.ok(p.run(.5) < .02, 'rests again');
});
test('cloth: jumps through time, pauses and slow computers do not upset it', () => {
  const p = person(); p.run(.5); p.joints.hips.position.set(4000, 0, -900); assert.ok(p.run(.1) < .03); p.time.now += 40; assert.ok(p.run(.2) < .03); for (let i = 0; i < 40; i++) { p.time.now += .2; p.joints.hips.position.x += .5; p.joints.hips.updateWorldMatrix(true, true); p.sway.move(); for (const d of p.sway.D) assert.ok(Math.hypot(d.x, d.y, d.z) < .125); } assert.equal(p.sway.D.length, N);
});
test('cloth: outdoors there is a breath of wind, indoors hardly any', () => { let a = 0, b = 0; for (let t = 0; t < 60; t += .5) { breathe(t, true); a = Math.max(a, breeze.length()); breathe(t, false); b = Math.max(b, breeze.length()); } assert.ok(a > .8 && a < 3 && b < .25); });
test('cloth: it costs next to nothing', () => { const p = person(); p.run(.2); const t = performance.now(); p.run(5, (s) => { p.joints.hips.position.z = 5 * s; }); assert.ok((performance.now() - t) / 300 < .35); });

const print = { id: '0123456789abcdef', at: [0, 1.2, .12], to: [0, 0, 1], up: [0, 1, 0], turn: 0, size: .2 };
test('pictures on clothes: only sound ones are taken, and only so many', () => {
  assert.deepEqual(readPrints([print]), [print]); assert.equal(readPrints(Array(20).fill(print)).length, PRINTS); for (const bad of [null, 5, 'x', {}, { ...print, id: '../../x' }, { ...print, at: [0, 1] }, { ...print, at: [0, NaN, 1] }, { ...print, to: [0, 0, 0] }, { ...print, up: [9, 9, 9] }]) assert.deepEqual(readPrints([bad]), []); for (const bad of [undefined, null, 'abc', { length: 3 }]) assert.deepEqual(readPrints(bad), []);
  const [p] = readPrints([{ ...print, size: 90, turn: 'x', extra: 'y' }]); assert.equal(p.size, .6); assert.equal(p.turn, 0); assert.ok(!('extra' in p));
});
test('pictures on clothes: upright, and found where they lie', () => {
  for (const to of [[0, 0, 1], [1, 0, 0], [.6, .2, -.8], [0, 1, 0]]) for (const turn of [0, 1, -2.5]) { const [r, u, d] = axes({ ...print, to, turn }); for (const v of [r, u, d]) assert.ok(Math.abs(v.length() - 1) < 1e-6); assert.ok(Math.abs(r.dot(u)) < 1e-6 && Math.abs(r.dot(d)) < 1e-6 && Math.abs(u.dot(d)) < 1e-6); assert.ok(r.clone().cross(u).dot(d) > .99, 'not mirrored'); }
  const p = new Prints(1.5), front = new THREE.Vector3(0, 0, 1); p.list = [print, { ...print, at: [.05, 1.2, .12] }]; p.pics = new Map([[print.id, { width: 400, height: 200 }]]); assert.equal(p.which([.05, 1.2, .12], front), 1); assert.equal(p.which([-.08, 1.2, .12], front), 0); assert.equal(p.which([0, 1.28, .12], front), -1, 'above it'); assert.equal(p.which([0, 1.2, -.12], front.clone().negate()), -1, 'on the back');
});
