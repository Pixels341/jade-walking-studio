// Shoulders, elbows, wrists and knees of all three people keep to what a body can do.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { Collars, ELBOW_MAX, collarAngles, fitPose, measure, restLimbs } from '../src/anatomy.mjs';
import { CARS } from '../src/drive/cars.js';
import { Entry, SECONDS } from '../src/drive/entry.js';
import { HOLDS, Seat } from '../src/drive/seat.js';

const V = THREE.Vector3, Q = THREE.Quaternion, DEG = Math.PI / 180, SIDES = ['left', 'right'];
const people = Object.entries(JSON.parse(readFileSync(new URL('./people.json', import.meta.url)))).map(([name, at]) => { const rest = Object.fromEntries(Object.entries(at).map(([k, p]) => [k, new V(...p)])); return { name, rest, has: (n) => n in rest, restPos: (n) => rest[n] ?? null }; });
const random = (() => { let s = 3; return () => (s = s * 16807 % 2147483647) / 2147483647; })(), any = () => new Q().set(random() - .5, random() - .5, random() - .5, random() - .5).normalize();

test('Whatever a movement asks for, an elbow only bends one way and a knee only bends back', () => {
  for (const p of people) { const lim = restLimbs(p); for (let i = 0; i < 400; i++) {
    const D = {}; for (const s of SIDES) for (const b of ['UpperArm', 'LowerArm', 'Hand', 'UpperLeg', 'LowerLeg', 'Foot']) D[s + b] = any();
    const before = Object.fromEntries(SIDES.map((s) => [s, lim[s].arm.b.clone().applyQuaternion(D[s + 'LowerArm'])])); fitPose(lim, D);
    for (const s of SIDES) { const a = measure(lim[s].arm, D[s + 'UpperArm'], D[s + 'LowerArm']), k = measure(lim[s].leg, D[s + 'UpperLeg'], D[s + 'LowerLeg']);
      assert.ok(a.bend < ELBOW_MAX + .02, 'elbow ' + a.bend); if (a.sin > .42) assert.ok(Math.abs(a.off) < .03, 'elbow sideways ' + a.off); if (a.bend < ELBOW_MAX - .05) assert.ok(a.f.angleTo(before[s]) < .02, 'the forearm points elsewhere');
      if (k.sin > .42) assert.ok(Math.abs(k.off) < .03, 'knee sideways ' + k.off); assert.ok(Math.abs(k.twist) < .5, 'shin twisted ' + k.twist); }
  } }
});
test('A shoulder rises with a raised arm, comes forward with one that reaches and stays down with one that hangs', () => {
  const at = (x, y, z) => collarAngles(new V(x, y, z).normalize(), 1); assert.ok(at(.2, 1, .1).lift > 18 * DEG); assert.ok(Math.abs(at(.15, -1, .05).lift) < 4 * DEG); assert.ok(at(0, 0, 1).fwd > 8 * DEG); assert.ok(at(.1, -.6, -1).fwd < 0);
  const c = new Collars(), rest = restLimbs(people[0]), D = {}; let last = null; for (let i = 0; i < 90; i++) { const a = i / 45 * Math.PI / 2; c.step(rest, D, new Q(), 'left', new V(Math.sin(a), -Math.cos(a), 0), 1 / 60); if (last) assert.ok(D.leftShoulder.angleTo(last) < .06, 'the shoulder jumps'); last = D.leftShoulder.clone(); }
});
test('At the wheel and on the way into every car nobody bends a wrist, forearm, knee or ankle too far, and the hands stay on the wheel', () => {
  for (const p of people) { const lim = restLimbs(p); for (const car of CARS.filter((c) => !c.auto && !c.copter)) { // one drives itself without a wheel, one has a stick (copter.test.mjs)
    const seat = new Seat(p, car), check = (P, what) => {
      const D = {}, o = new V(); seat.solve(P, D, o); const before = structuredClone(Object.fromEntries(SIDES.map((s) => [s, D[s + 'Hand'].toArray()]))); fitPose(lim, D);
      for (const [i, s] of SIDES.entries()) { const g = seat.hands[i], a = measure(lim[s].arm, D[s + 'UpperArm'], D[s + 'LowerArm']), k = measure(lim[s].leg, D[s + 'UpperLeg'], D[s + 'LowerLeg']), say = (n, x) => `${p.name}, ${car.id}, ${what}, ${s} ${n} ${(x / DEG).toFixed(0)}`;
        const wrist = g.along.clone().applyQuaternion(D[s + 'LowerArm']).angleTo(g.along.clone().applyQuaternion(D[s + 'Hand'])), ankle = new V(0, 0, 1).applyQuaternion(D[s + 'Foot']).angleTo(new V(0, 0, 1).applyQuaternion(D[s + 'LowerLeg']));
        assert.ok(wrist < 76 * DEG, say('wrist', wrist)); assert.ok(Math.abs(a.twist) < 97 * DEG, say('forearm', a.twist)); assert.ok(a.sin < .42 || Math.abs(a.off) < 5 * DEG, say('elbow sideways', a.off)); assert.ok(Math.abs(k.twist) < 31 * DEG, say('shin', k.twist)); assert.ok(ankle < 62 * DEG, say('ankle', ankle)); assert.ok(before[s].every(Number.isFinite)); }
      return [D, o];
    };
    const most = car.saddle ? car.feel.lock : 1.75; for (let n = -7; n <= 7; n++) { const turn = most * n / 7; let P; for (let i = 0; i < 40; i++) P = seat.driving({ dt: .05, turn }); const [D, o] = check(P, 'wheel ' + turn.toFixed(2));
      if (Math.abs(turn) < 1) for (const [i, s] of SIDES.entries()) { // follow the bones to the palm
        const chain = ['hips', 'spine', 'chest', 'upperChest', s + 'Shoulder', s + 'UpperArm', s + 'LowerArm', s + 'Hand'].filter((n) => p.has(n)), at = p.rest.hips.clone().add(o).add(new V(car.hip.x, 0, 0)); for (let j = 1; j < chain.length; j++) at.add(p.rest[chain[j]].clone().sub(p.rest[chain[j - 1]]).applyQuaternion(D[chain[j - 1]] ?? D[chain[j - 2]]));
        const palm = at.add(seat.hands[i].hold.clone().applyQuaternion(D[s + 'Hand'])), rim = HOLDS[car.saddle ? 'bar' : 'rim']({ car, turn, sign: i ? -1 : 1 }).p; assert.ok(palm.distanceTo(rim) < .03, `${p.name}, ${car.id}, wheel ${turn}: ${s} hand is ${(palm.distanceTo(rim) * 100).toFixed(1)} cm off the ${car.saddle ? 'handlebar' : 'rim'}`);
      } }
    const e = new Entry(seat.driving({}), car, false); for (let t = 0; t <= SECONDS; t += .05) check(e.sample(t, 0), 'getting in ' + t.toFixed(2));
  } }
});
