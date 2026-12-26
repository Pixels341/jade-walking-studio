import * as THREE from 'three';
import { Follower, OneEuroBank } from '../filters.js';
import { fitVisibleHand } from './hand-project.mjs';
import { measureFaceReach } from '../solver/face-reach.mjs';
import { lerp } from '../math.js';

// MediaPipe pose landmark indices, swapped left<->right (for mirror mode).
const POSE_MIRROR = [0, 4, 5, 6, 1, 2, 3, 8, 7, 10, 9, 12, 11, 14, 13, 16, 15, 18, 17, 20, 19, 22, 21, 24, 23, 26, 25, 28, 27, 30, 29, 32, 31];
/** How strongly speed is believed and how far ahead it is used at most, in seconds. */
const TUNE = { turn: .35, reach: .14 };
/** What the camera and the body model themselves lag behind, in seconds. */
const BEHIND = .035;
// How far a joint jumps about from one picture to the next while the person holds still, in metres: sideways, and in depth, which is known less well.
const JUMP = Array.from({ length: 33 }, (_, i) => i <= 10 ? [.003, .005] : i <= 12 ? [.0025, .0050] : i <= 14 ? [.0050, .0090] : i <= 22 ? [.0100, .0160] : i <= 24 ? [.0020, .0030] : i <= 26 ? [.0060, .0100] : [.0100, .0160]);
const BODY_PARTS = JUMP.flatMap(([flat, deep], i) => [[3 * i, 2, flat], [3 * i + 2, 1, deep]]), SEEN_PARTS = JUMP.map(([flat], i) => [2 * i, 2, .0008 + flat * .25]);
const HAND_PARTS = Array.from({ length: 21 }, (_, i) => [3 * i, 3, .0034]);
const PRESENCE_TIMEOUT = 0.35; // seconds without data before a part counts as lost

const makeVecs = (n) => Array.from({ length: n }, () => new THREE.Vector3());

/**
 * Latest tracking data converted into the avatar's frame:
 * +X = avatar's left, +Y = up, +Z = towards the camera / viewer.
 * In mirror mode left and right are swapped so the avatar acts like a mirror.
 */
export class TrackingState {
  constructor() {
    this.pose = {
      world: makeVecs(33),
      img: makeVecs(33), // x, y in 0..1 (already mirrored if needed), z unused
      vis: new Float32Array(33),
      secondary: new Uint8Array(33),
      seen: -1,
    };
    this.hands = {
      left: { world: makeVecs(21), seen: -1 },
      right: { world: makeVecs(21), seen: -1 },
    };
    this.face = { blend: {}, quat: new THREE.Quaternion(), seen: -1, rawQuat: new THREE.Quaternion() };
    this.matchVisibleFingers = true;
    this.raw = null; // last raw result (for the preview overlay)
    this.imageSize = { w: 640, h: 480 };

    this.filters = {
      poseWorld: new Follower(99, BODY_PARTS),
      poseImg: new Follower(66, SEEN_PARTS),
      vis: new OneEuroBank(33, { minCutoff: 2, beta: 0 }),
      left: new Follower(63, HAND_PARTS),
      right: new Follower(63, HAND_PARTS),
      blend: new OneEuroBank(52),
      head: new Follower(4, [[0, 4, .0025]]),
    };
    this.blendNames = null;
    this.handIdentity = { left: null, right: null };
    this.setSmoothing(0.5);

    this.bodyCorr = new THREE.Quaternion();
    this.headCorr = new THREE.Quaternion();
    this._tmpM = new THREE.Matrix4();
    this._tmpV = new THREE.Vector3();
    this._tmpS = new THREE.Vector3();
  }

  setSmoothing(s, steady = this.steady ?? false) {
    this.smoothing = s;
    this.steady = steady;
    const f = this.filters, calm = steady ? lerp(.19, .07, s) : lerp(.60, .25, s), quick = steady ? lerp(.80, .50, s) : lerp(.95, .60, s), k = steady ? lerp(1.3, 3.1, s) : lerp(.5, 1.6, s);
    for (const bank of [f.poseWorld, f.poseImg, f.left, f.right, f.head]) bank.setParams({ noise: k, calm, quick, ...TUNE });
    if (steady) f.blend.setParams(3.4, 7.5, 0.024 * lerp(0.65, 1.5, s)); else f.blend.setParams(lerp(10, 2.5, s), lerp(3, 1.5, s));
  }

  setCalibration(calib) {
    this.bodyCorr.set(0, 0, 0, 1);
    this.headCorr.set(0, 0, 0, 1);
    if (calib?.bodyCorr) this.bodyCorr.fromArray(calib.bodyCorr);
    if (calib?.headCorr) this.headCorr.fromArray(calib.headCorr);
  }

  active(part, now) {
    return now - part.seen < PRESENCE_TIMEOUT;
  }

  update(res, now, mirror) {
    const at = Number.isFinite(res.capturedAt) && Math.abs(now - res.capturedAt / 1000) < 0.5 ? Math.min(now, res.capturedAt / 1000) : now; // when the picture was taken
    this.raw = res;
    this._mirror = mirror;
    if (res.width) this.imageSize = { w: res.width, h: res.height };
    const sx = mirror ? -1 : 1;

    // ---------------- body ----------------
    if (res.pose) {
      this.pose.hasImage = true;
      if (!this.active(this.pose, now)) {
        this.filters.poseWorld.reset();
        this.filters.poseImg.reset();
        this.filters.vis.reset();
      }
      const w = new Float64Array(99);
      const im = new Float64Array(66);
      const vis = new Float64Array(33);
      for (let i = 0; i < 33; i++) {
        const src = mirror ? POSE_MIRROR[i] : i;
        const lw = res.pose.world[src];
        const li = res.pose.landmarks[src];
        this._tmpV.set(sx * lw.x, -lw.y, -lw.z).applyQuaternion(this.bodyCorr);
        w[i * 3] = this._tmpV.x;
        w[i * 3 + 1] = this._tmpV.y;
        w[i * 3 + 2] = this._tmpV.z;
        im[i * 2] = mirror ? 1 - li.x : li.x;
        im[i * 2 + 1] = li.y;
        vis[i] = li.visibility ?? lw.visibility ?? 0;
        this.pose.secondary[i] = res.pose.secondary?.[src]?1:0;
      }
      const fw = this.filters.poseWorld.filter(w, at);
      const fi = this.filters.poseImg.filter(im, at);
      const fv = this.filters.vis.filter(vis, at);
      for (let i = 0; i < 33; i++) {
        this.pose.world[i].set(fw[i * 3], fw[i * 3 + 1], fw[i * 3 + 2]);
        this.pose.img[i].set(fi[i * 2], fi[i * 2 + 1], 0);
        this.pose.vis[i] = fv[i];
      }
      this.pose.seen = now;
    }

    // ---------------- hands ----------------
    const assigned = this._assignHands(res, now);
    for (const side of ['left', 'right']) {
      const hand = assigned[side];
      const h = this.hands[side];
      if (!hand) {
        if (res.handsSampled === true) h.misses = (h.misses ?? 0) + 1;
        continue;
      }
      h.misses = 0;
      if (h.seen >= 0 && now > h.seen) {
        const period=now-h.seen;
        if(period<.45)h.period=h.period ? .6*h.period+.4*period : period;
        else h.period=0;
      }
      const bank = this.filters[side];
      if (!this.active(h, now)) bank.reset();
      const arr = new Float64Array(63);
      const fitted = this.matchVisibleFingers && fitVisibleHand(hand.landmarks,hand.world,this.imageSize.w,this.imageSize.h);
      h.screenFit = !!fitted;
      for (let i = 0; i < 21; i++) {
        const l = fitted ? fitted[i] : hand.world[i];
        this._tmpV.set(sx * l.x, -l.y, -l.z).applyQuaternion(this.bodyCorr);
        arr[i * 3] = this._tmpV.x;
        arr[i * 3 + 1] = this._tmpV.y;
        arr[i * 3 + 2] = this._tmpV.z;
      }
      const f = bank.filter(arr, at);
      for (let i = 0; i < 21; i++) h.world[i].set(f[i * 3], f[i * 3 + 1], f[i * 3 + 2]);
      const image = hand.landmarks?.[0];
      h.image = image ? { x: mirror ? 1-image.x : image.x, y: image.y } : null;
      h.faceCue = measureFaceReach(res.face ?? res.associationFace, hand, res.primaryPose ?? res.pose ?? res.associationPose,
        mirror ? (side==='left'?'right':'left') : side, mirror, this.imageSize.w/this.imageSize.h);
      h.seen = now;
    }

    // ---------------- face ----------------
    if (res.face) {
      const fresh = !this.active(this.face, now);
      if (fresh) {
        this.filters.blend.reset();
        this.filters.head.reset();
      }
      if (!this.blendNames) this.blendNames = Object.keys(res.face.blend);
      const names = this.blendNames;
      const vals = new Float64Array(names.length);
      for (let i = 0; i < names.length; i++) {
        let n = names[i];
        if (mirror) n = n.endsWith('Left') ? `${n.slice(0, -4)}Right` : n.endsWith('Right') ? `${n.slice(0, -5)}Left` : n;
        vals[i] = res.face.blend[n] ?? 0;
      }
      if (this.filters.blend.size !== names.length) {
        this.filters.blend = new OneEuroBank(names.length);
        this.setSmoothing(this.smoothing);
      }
      const fb = this.filters.blend.filter(vals, at);
      for (let i = 0; i < names.length; i++) this.face.blend[names[i]] = fb[i];

      if (res.face.matrix) {
        this._tmpM.fromArray(res.face.matrix);
        const q = new THREE.Quaternion();
        this._tmpM.decompose(this._tmpV, q, this._tmpS);
        if (mirror) q.set(q.x, -q.y, -q.z, q.w);
        this.face.rawQuat.copy(q);
        q.premultiply(this.headCorr);
        if (!fresh && q.dot(this.face.quat) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
        const fq = this.filters.head.filter([q.x, q.y, q.z, q.w], at);
        this.face.quat.set(fq[0], fq[1], fq[2], fq[3]).normalize();
      }
      this.face.seen = now;
    }
  }

  /** Between two camera pictures, and for as long as a picture takes to be understood, everything moves on the way it was moving. now in seconds. */
  predict(now) {
    const f = this.filters, then = now + BEHIND;
    if (this.active(this.pose, now)) {
      const w = f.poseWorld.at(then); this.pose.world.forEach((p, i) => p.set(w[3 * i], w[3 * i + 1], w[3 * i + 2]));
      const m = f.poseImg.at(then); this.pose.img.forEach((p, i) => p.set(m[2 * i], m[2 * i + 1], 0));
    }
    for (const side of ['left', 'right']) if (this.active(this.hands[side], now)) { const h = f[side].at(then); this.hands[side].world.forEach((p, i) => p.set(h[3 * i], h[3 * i + 1], h[3 * i + 2])); }
    if (this.active(this.face, now) && f.head.t >= 0) { const q = f.head.at(then); this.face.quat.set(q[0], q[1], q[2], q[3]).normalize(); }
  }

  /**
   * Decides which detected hand belongs to which avatar side. Uses the body's
   * wrist positions when available (most reliable), else MediaPipe's handedness.
   */
  _assignHands(res, now) {
    const out = { left: null, right: null };
    const hands = (res.hands ?? []).filter((h) => Number.isFinite(h.landmarks?.[0]?.x) && Number.isFinite(h.landmarks[0].y)).slice(0, 2);
    if (!hands.length) return out;
    const pose = (res.primaryPose ?? res.pose ?? res.associationPose)?.landmarks;
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const cost = (hand, side) => {
      const point = hand.landmarks[0];
      let value = 0;
      const wrist = pose?.[side === 'left' ? 15 : 16];
      if (wrist && Number.isFinite(wrist.x) && Number.isFinite(wrist.y) && (wrist.visibility ?? 0) >= 0.52) {
        value += Math.min(0.45, distance(point, wrist)) * (wrist.visibility ?? 1);
      } else {
        value += 0.19;
      }
      const previous = this.handIdentity[side];
      if (previous && now - previous.t < 0.22) {
        value += Math.min(0.24, distance(point, previous)) * 0.35;
      }
      const label = hand.label?.toLowerCase();
      if ((label === 'left' || label === 'right') && label !== side) {
        value += 0.035 + 0.145 * Math.max(0, Math.min(1, hand.score ?? 0));
      }
      return value;
    };
    const sides = hands.length === 2
      ? cost(hands[0], 'left') + cost(hands[1], 'right') <= cost(hands[0], 'right') + cost(hands[1], 'left')
        ? ['left', 'right'] : ['right', 'left']
      : [cost(hands[0], 'left') <= cost(hands[0], 'right') ? 'left' : 'right'];
    hands.forEach((h, i) => {
      const side = sides[i];
      this.handIdentity[side] = { x: h.landmarks[0].x, y: h.landmarks[0].y, t: now };
      const avatarSide = this._mirror ? (side === 'left' ? 'right' : 'left') : side;
      out[avatarSide] = h;
    });
    return out;
  }
}
