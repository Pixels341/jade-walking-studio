// Checks the pose solver against synthetic skeletons: run with `npm test`.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { BodySolver } from '../src/solver/body.js';
import { TrackingState } from '../src/tracking/state.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// A simple T-pose humanoid facing +Z (+X is the avatar's left).
const REST = {
  hips: V(0, 1, 0), spine: V(0, 1.1, 0), chest: V(0, 1.25, 0), upperChest: V(0, 1.35, 0),
  neck: V(0, 1.45, 0), head: V(0, 1.55, 0),
};
for (const [side, s] of [['left', 1], ['right', -1]]) {
  Object.assign(REST, {
    [`${side}Shoulder`]: V(0.05 * s, 1.4, 0),
    [`${side}UpperArm`]: V(0.15 * s, 1.4, 0),
    [`${side}LowerArm`]: V(0.4 * s, 1.4, 0),
    [`${side}Hand`]: V(0.65 * s, 1.4, 0),
    [`${side}ThumbMetacarpal`]: V(0.67 * s, 1.39, 0.03),
    [`${side}ThumbProximal`]: V(0.7 * s, 1.38, 0.06),
    [`${side}ThumbDistal`]: V(0.72 * s, 1.38, 0.08),
    [`${side}IndexProximal`]: V(0.73 * s, 1.4, 0.03),
    [`${side}IndexIntermediate`]: V(0.77 * s, 1.4, 0.03),
    [`${side}IndexDistal`]: V(0.8 * s, 1.4, 0.03),
    [`${side}MiddleProximal`]: V(0.74 * s, 1.4, 0),
    [`${side}MiddleIntermediate`]: V(0.78 * s, 1.4, 0),
    [`${side}MiddleDistal`]: V(0.81 * s, 1.4, 0),
    [`${side}LittleProximal`]: V(0.72 * s, 1.4, -0.04),
    [`${side}LittleIntermediate`]: V(0.75 * s, 1.4, -0.04),
    [`${side}LittleDistal`]: V(0.77 * s, 1.4, -0.04),
    [`${side}UpperLeg`]: V(0.1 * s, 0.95, 0),
    [`${side}LowerLeg`]: V(0.1 * s, 0.5, 0),
    [`${side}Foot`]: V(0.1 * s, 0.08, 0),
    [`${side}Toes`]: V(0.1 * s, 0, 0.12),
  });
}
const avatar = { has: (n) => n in REST, restPos: (n) => REST[n] ?? null };

// Pose landmarks (in the avatar frame) for a person standing in the same T-pose.
function tposeLandmarks() {
  const p = Array.from({ length: 33 }, () => V(0, 0, 0));
  const set = (i, v) => p[i].copy(v).sub(V(0, 1, 0)); // MediaPipe world origin = hips
  set(0, V(0, 1.6, 0.1)); set(7, V(0.07, 1.62, 0)); set(8, V(-0.07, 1.62, 0));
  for (const [s, o] of [[1, 0], [-1, 1]]) {
    set(11 + o, V(0.15 * s, 1.4, 0)); set(13 + o, V(0.4 * s, 1.4, 0)); set(15 + o, V(0.65 * s, 1.4, 0));
    set(17 + o, V(0.75 * s, 1.4, -0.04)); set(19 + o, V(0.78 * s, 1.4, 0.03)); set(21 + o, V(0.7 * s, 1.38, 0.06));
    set(23 + o, V(0.1 * s, 0.95, 0)); set(25 + o, V(0.1 * s, 0.5, 0)); set(27 + o, V(0.1 * s, 0.08, 0));
    set(29 + o, V(0.1 * s, 0.03, -0.05)); set(31 + o, V(0.1 * s, 0.02, 0.16));
  }
  return p;
}

// Hand landmarks for a flat hand in T-pose (fingers along ±X, palm down, thumb forward).
function flatHand(s) {
  const pts = [
    V(0, 0, 0), V(0.02, -0.01, 0.03), V(0.05, -0.02, 0.06), V(0.07, -0.02, 0.08), V(0.09, -0.02, 0.09),
    V(0.08, 0, 0.03), V(0.12, 0, 0.03), V(0.15, 0, 0.03), V(0.17, 0, 0.03),
    V(0.09, 0, 0), V(0.13, 0, 0), V(0.16, 0, 0), V(0.18, 0, 0),
    V(0.085, 0, -0.02), V(0.12, 0, -0.02), V(0.15, 0, -0.02), V(0.17, 0, -0.02),
    V(0.07, 0, -0.04), V(0.1, 0, -0.04), V(0.12, 0, -0.04), V(0.14, 0, -0.04),
  ];
  return pts.map((v) => V(v.x * s, v.y, v.z));
}

const settings = { trackBody: true, trackFace: false, trackHands: true, trackLegs: true, bodyMode: 'full', moveInSpace: false, calibration: null };

function makeTrack(landmarks, hands = {}) {
  const t = new TrackingState();
  landmarks.forEach((v, i) => t.pose.world[i].copy(v));
  t.pose.vis.fill(1);
  t.pose.seen = 100;
  for (const side of ['left', 'right']) {
    if (hands[side]) {
      hands[side].forEach((v, i) => t.hands[side].world[i].copy(v));
      t.hands[side].seen = 100;
    }
  }
  return t;
}

/** Runs the solver long enough for every blend weight to settle. */
function solve(track) {
  const solver = new BodySolver();
  solver.prepare(avatar);
  let out;
  for (let i = 0; i < 120; i++) out = solver.solve(track, settings, 100, 1 / 30);
  return out;
}

const angle = (q) => (2 * Math.acos(Math.min(1, Math.abs(q.w))) * 180) / Math.PI;
const restDir = (a, b) => REST[b].clone().sub(REST[a]).normalize();
const posedDir = (D, a, b) => restDir(a, b).applyQuaternion(D[a]);
const near = (v, w, tol = 0.02, msg = '') => assert.ok(v.distanceTo(w) < tol, `${msg}: got ${v.toArray().map((x) => x.toFixed(3))}, want ${w.toArray().map((x) => x.toFixed(3))}`);

let passed = 0;
const test = (name, fn) => {
  fn();
  passed++;
  console.log(`ok - ${name}`);
};

test('T-pose landmarks give a rest pose', () => {
  const { deltas: D, offset } = solve(makeTrack(tposeLandmarks(), { left: flatHand(1), right: flatHand(-1) }));
  for (const name of ['hips', 'spine', 'chest', 'leftUpperArm', 'leftLowerArm', 'leftHand', 'rightUpperArm', 'rightHand', 'leftUpperLeg', 'rightLowerLeg', 'leftFoot', 'leftIndexIntermediate', 'rightMiddleDistal']) {
    assert.ok(angle(D[name]) < 4, `${name} rotated ${angle(D[name]).toFixed(1)}°`);
  }
  assert.ok(Math.abs(offset.y) < 0.03, `feet should stay on the floor, offset ${offset.y}`);
});

test('arms down: upper arms point down without twisting', () => {
  const p = tposeLandmarks();
  for (const [s, o] of [[1, 0], [-1, 1]]) {
    p[13 + o].set(0.17 * s, 0.15, 0); // elbow (hips-relative)
    p[15 + o].set(0.19 * s, -0.1, 0); // wrist
    p[17 + o].set(0.19 * s, -0.2, -0.03);
    p[19 + o].set(0.19 * s, -0.2, 0.03);
  }
  const { deltas: D } = solve(makeTrack(p));
  near(posedDir(D, 'leftUpperArm', 'leftLowerArm'), V(0.08, -1, 0).normalize(), 0.05, 'left upper arm');
  near(posedDir(D, 'rightUpperArm', 'rightLowerArm'), V(-0.08, -1, 0).normalize(), 0.05, 'right upper arm');
  // No twist: a straight arm lowered sideways keeps the elbow hinge facing forward.
  const hinge = V(0, -1, 0).applyQuaternion(D.leftUpperArm); // rest hinge of the left elbow is -Y
  assert.ok(hinge.x < -0.9, `left elbow hinge should face -X after lowering, got ${hinge.toArray()}`);
});

test('elbow bent forward 90°: forearm points forward without twisting the upper arm', () => {
  const p = tposeLandmarks();
  p[13].set(0.17, 0.12, 0); // left elbow below shoulder
  p[15].set(0.17, 0.12, 0.25); // left wrist in front
  p[17].set(0.15, 0.12, 0.33);
  p[19].set(0.2, 0.12, 0.33);
  const { deltas: D } = solve(makeTrack(p));
  near(posedDir(D, 'leftLowerArm', 'leftHand'), V(0, 0, 1), 0.05, 'forearm');
  near(posedDir(D, 'leftUpperArm', 'leftLowerArm'), V(0.02, -0.28, 0).normalize(), 0.05, 'upper arm');
  const elbowHinge = V(0, -1, 0).applyQuaternion(D.leftUpperArm);
  near(elbowHinge, V(-1, 0, 0), 0.1, 'hinge = cross(upper, forearm)');
});

test('finger curl bends toward the palm and is limited to the curl plane', () => {
  const hand = flatHand(1);
  // Curl the index finger: PIP→DIP→TIP bend down toward the palm (-Y).
  hand[7].set(0.13, -0.03, 0.03);
  hand[8].set(0.115, -0.05, 0.03);
  const { deltas: D } = solve(makeTrack(tposeLandmarks(), { left: hand }));
  const inter = posedDir(D, 'leftIndexIntermediate', 'leftIndexDistal');
  assert.ok(inter.y < -0.5, `intermediate should bend toward the palm, got ${inter.toArray()}`);
  assert.ok(Math.abs(inter.z) < 0.15, `no sideways bend, got z=${inter.z}`);
  assert.ok(angle(D.leftMiddleIntermediate.clone().multiply(D.leftMiddleProximal.clone().invert())) < 6, 'middle finger stays straight');
});

test('knee bend: shin swings backwards and the hips drop to keep the feet grounded', () => {
  const p = tposeLandmarks();
  for (const o of [0, 1]) {
    const s = o ? -1 : 1;
    p[25 + o].set(0.1 * s, -0.4, 0.2); // knees forward
    p[27 + o].set(0.1 * s, -0.75, -0.05); // ankles back under the body
    p[29 + o].set(0.1 * s, -0.8, -0.1);
    p[31 + o].set(0.1 * s, -0.82, 0.12);
  }
  const { deltas: D, offset } = solve(makeTrack(p));
  const shin = posedDir(D, 'leftLowerLeg', 'leftFoot');
  assert.ok(shin.z < -0.3, `shin should point backwards, got ${shin.toArray()}`);
  assert.ok(offset.y < -0.05, `hips should drop when crouching, got ${offset.y}`);
});

test('mirror mode swaps left and right', () => {
  const st = new TrackingState();
  const world = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 1 }));
  world[15] = { x: 0.5, y: -0.3, z: 0, visibility: 1 }; // user's left wrist, image-right, raised
  const res = { pose: { world, landmarks: world.map((l) => ({ ...l, x: 0.5 + l.x })) }, hands: [] };
  st.update(res, 1, true);
  // In mirror mode the user's left wrist drives the avatar's right wrist (index 16), on the -X side.
  assert.ok(st.pose.world[16].x < -0.4 && st.pose.world[16].y > 0.2, `got ${st.pose.world[16].toArray()}`);
  const st2 = new TrackingState();
  st2.update(res, 1, false);
  assert.ok(st2.pose.world[15].x > 0.4, 'without mirror the left wrist stays on the avatar\'s left (+X)');
});

console.log(`\n${passed} tests passed`);
