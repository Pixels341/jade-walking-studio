// Runs the MediaPipe models off the main thread so rendering stays smooth.
import { FilesetResolver, FaceLandmarker, HandLandmarker, PoseLandmarker } from '@mediapipe/tasks-vision';

import { faceCrop, fromCrops, handCrops, heldCrops, plausibleHand } from './wide-profile.js';

const state = {
  fileset: null,
  paths: null,
  delegate: 'GPU',
  poseModel: 'full',
  face: null,
  pose: null,
  hands: null,
  loadedPoseModel: null,
  lastTs: 0,
  lastHandTs: -Infinity,
  lastHandCostMs: 0,
};

const post = (type, data = {}) => self.postMessage({ type, ...data });

// The worker is assembled with the matching classic runtime at build time.
// Reuse the binary for every task, including CPU retries. No remote imports.
function loadFileset() {
  if(typeof self.jadeRuntime!=='function') throw Error('Missing bundled camera runtime.');
  return {wasmLoaderPath:'',wasmBinaryPath:'vision_wasm_internal.wasm',crossOriginStorage:false};
}
async function createTask(Task, model, options) {
  const delegates = state.delegate === 'GPU' ? ['GPU', 'CPU'] : ['CPU'];
  let lastErr;
  for (const delegate of delegates) {
    for (const path of [model]) {
      try {
        self.ModuleFactory = options => self.jadeRuntime({...options, instantiateWasm(imports,done){const instance=new WebAssembly.Instance(state.compiled,imports);done(instance);return instance.exports}});
        const task = await Task.createFromOptions(state.fileset, {
          baseOptions: { modelAssetBuffer: path, delegate },
          runningMode: 'VIDEO',
          ...options,
        });
        return { task, delegate };
      } catch (err) {
        lastErr = err;
        console.warn(`[tracker] ${Task.name} failed (${delegate})`, err);
      }
    }
  }
  throw lastErr ?? new Error(`Could not create ${Task.name}`);
}

async function ensureTasks(enable) {
  const used = [];
  if (enable.face && !state.face) {
    post('status', { message: 'Loading face model…' });
    const r = await createTask(FaceLandmarker, state.paths.face, {
      numFaces: 1,
      outputFaceBlendshapes: true,
      outputFacialTransformationMatrixes: true,
      minFaceDetectionConfidence: 0.5,
      minFacePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
    state.face = r.task;
    used.push(r.delegate);
  }
  if (enable.pose && (!state.pose || state.loadedPoseModel !== state.poseModel)) {
    post('status', { message: `Loading body model (${state.poseModel})…` });
    state.pose?.close();
    state.pose = null;
    const r = await createTask(PoseLandmarker, state.paths.pose[state.poseModel], {
      numPoses: 1,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
    state.pose = r.task;
    state.loadedPoseModel = state.poseModel;
    used.push(r.delegate);
  }
  if (enable.hands && !state.hands) {
    post('status', { message: 'Loading hand model…' });
    const r = await createTask(HandLandmarker, state.paths.hand, {
      numHands: 2,
      minHandDetectionConfidence: 0.35,               // where the wrists are is known from the body, so a doubtful hand is checked against that
      minHandPresenceConfidence: 0.4,
      minTrackingConfidence: 0.5,
    });
    state.hands = r.task;
    used.push(r.delegate);
  }
  return used;
}

function closeAll() {
  for (const k of ['face', 'pose', 'hands']) {
    try {
      state[k]?.close();
    } catch {
      /* ignore */
    }
    state[k] = null;
  }
  state.loadedPoseModel = null;
}

const plain = (l) => ({ x: l.x, y: l.y, z: l.z, visibility: l.visibility ?? 0 });

const CROP_SIZE = 384;
let cropCanvas = null;
let cropCtx = null;
const TILE = 320, GAP = 16;
let handCanvas = null, handCtx = null;

/**
 * Square region around the head (from the body landmarks) when the face is
 * too small for the face model to find in the full frame; otherwise null.
 */

/** place: where the body was last seen by the other worker, if this one does not look for it. ready(part, value): called as soon as a part is known. */
function detect(bitmap, ts, enable, ready, handsSampled, place) {
  const w = bitmap.displayWidth ?? bitmap.width, h = bitmap.displayHeight ?? bitmap.height;
  const out = { ts, width: w, height: h, face: null, pose: null, hands: [], handsSampled, timings: {} };
  let t0 = performance.now();

  if (enable.pose && state.pose) {
    const r = state.pose.detectForVideo(bitmap, ts);
    if (r.landmarks?.length) {
      out.pose = { landmarks: r.landmarks[0].map(plain), world: r.worldLandmarks[0].map(plain) };
    }
    const t1 = performance.now();
    out.timings.pose = t1 - t0;
    t0 = t1;
    ready?.('pose', out.pose);
  }

  if (enable.face && state.face) {
    // When the face is small (standing back for full-body tracking) the face
    // model can't find it in the whole frame, so zoom in on the head first.
    const near = out.pose?.landmarks ?? place, crop = near ? faceCrop(near, w, h) : null;
    let source = bitmap;
    if (crop) {
      cropCanvas ??= new OffscreenCanvas(CROP_SIZE, CROP_SIZE);
      cropCtx ??= cropCanvas.getContext('2d');
      cropCtx.drawImage(bitmap, crop.x, crop.y, crop.size, crop.size, 0, 0, CROP_SIZE, CROP_SIZE);
      source = cropCanvas.transferToImageBitmap();
    }
    const r = state.face.detectForVideo(source, ts);
    if (source !== bitmap) source.close();
    if (r.faceLandmarks?.length) {
      const blend = {};
      for (const c of r.faceBlendshapes?.[0]?.categories ?? []) blend[c.categoryName] = c.score;
      const toFrame = crop
        ? (l) => ({
            x: (crop.x + l.x * crop.size) / w,
            y: (crop.y + l.y * crop.size) / h,
            z: l.z,
          })
        : (l) => ({ x: l.x, y: l.y, z: l.z });
      out.face = {
        landmarks: r.faceLandmarks[0].map(toFrame),
        blend,
        matrix: r.facialTransformationMatrixes?.[0] ? Array.from(r.facialTransformationMatrixes[0].data) : null,
        cropped: !!crop,
      };
    }
    const t1 = performance.now();
    out.timings.face = t1 - t0;
    t0 = t1;
    ready?.('face', out.face);
  }

  if (handsSampled && enable.hands && state.hands) {
    const crops = state.crops = heldCrops(handCrops(out.pose?.landmarks ?? place, w, h), state.crops); let source = bitmap;
    if (crops) {
      handCanvas ??= new OffscreenCanvas(2 * TILE + GAP, TILE); handCtx ??= handCanvas.getContext('2d');
      handCtx.fillRect(0, 0, 2 * TILE + GAP, TILE);
      crops.forEach((c, i) => { if (!c) return; const X = i * (TILE + GAP); handCtx.save(); handCtx.beginPath(); handCtx.rect(X, 0, TILE, TILE); handCtx.clip(); handCtx.drawImage(bitmap, c.x, c.y, c.size, c.size, X, 0, TILE, TILE); handCtx.restore(); });
      source = handCanvas.transferToImageBitmap();
    }
    const r = state.hands.detectForVideo(source, ts);
    if (source !== bitmap) source.close();
    const handedness = r.handedness ?? r.handednesses ?? [];
    for (let i = 0; i < (r.landmarks?.length ?? 0); i++) {
      out.hands.push({
        landmarks: r.landmarks[i].map(plain),
        world: r.worldLandmarks[i].map(plain),
        label: handedness[i]?.[0]?.categoryName ?? '',
        score: handedness[i]?.[0]?.score ?? 0,
      });
    }
    if (crops) out.hands = fromCrops(out.hands, crops, TILE, GAP, w, h);
    out.hands = out.hands.filter((hand) => plausibleHand(hand, out.pose?.landmarks ?? place, w, h));
    out.timings.hands = performance.now() - t0;
    state.lastHandTs = ts;
    state.lastHandCostMs = out.timings.hands;
  }
  return out;
}

let queue = Promise.resolve();
const serial = (fn) => (queue = queue.then(fn, fn));

self.onmessage = (e) => {
  const msg = e.data;
  if (msg.type === 'init') {
    serial(async () => {
      try {
        state.paths = msg.paths;
        state.delegate = msg.gpu ? 'GPU' : 'CPU';
        state.poseModel = msg.poseModel;
        post('status', { message: 'Loading tracking runtime…' });
        state.compiled = await WebAssembly.compile(msg.paths.wasm.bin); state.fileset = loadFileset();
        const used = await ensureTasks(msg.enable);
        if(typeof OffscreenCanvas==='function' && used.length){
          const blank = new OffscreenCanvas(128,128);
          blank.getContext('2d').fillRect(0,0,128,128);
          const probe = blank.transferToImageBitmap();
          try {detect(probe,++state.lastTs,msg.enable,null,true)} finally {probe.close()}
        }
        post('ready', { delegates: used });
      } catch (err) {
        post('error', { message: String(err?.message ?? err) });
      }
    });
  } else if (msg.type === 'configure') {
    serial(async () => {
      try {
        const gpu = msg.gpu ? 'GPU' : 'CPU';
        if (gpu !== state.delegate) {
          closeAll();
          state.delegate = gpu;
        }
        state.poseModel = msg.poseModel;
        state.lastHandTs = -Infinity;
        const used = await ensureTasks(msg.enable);
        post('ready', { delegates: used });
      } catch (err) {
        post('error', { message: String(err?.message ?? err) });
      }
    });
  } else if (msg.type === 'frame') {
    serial(async () => {
      const { bitmap } = msg;
      try {
        if (!state.fileset) {
          post('result', { frameId: msg.frameId, result: null });
          return;
        }
        const ts = Math.max(msg.ts, state.lastTs + 1);
        state.lastTs = ts;
        const tag = { frameId: msg.frameId, capturedAt: msg.at ?? msg.ts };
        const mixed = msg.enable.pose || msg.enable.face;
        // Only reduce finger cadence when it was expensive and recently sampled.
        // Hands still run on every frame in Balanced and in a hands-only session.
        const handsSampled = !msg.fast || !mixed || !msg.enable.hands
          || state.lastHandCostMs <= 14 || ts - state.lastHandTs >= 48;
        const result = detect(bitmap, ts, msg.enable, (part, value) => post('part', { ...tag, part, value, width: bitmap.displayWidth ?? bitmap.width, height: bitmap.displayHeight ?? bitmap.height }), handsSampled, msg.place);
        post('result', { ...tag, result });
      } catch (err) {
        post('result', { frameId: msg.frameId, result: null, error: String(err?.message ?? err) });
      } finally {
        bitmap.close();
      }
    });
  }
};

