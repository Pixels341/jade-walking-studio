import './api/overlay.js';   // first, so that it hears every key before the game does
import { Glue } from './api/glue.js';
import { Walk } from './walk.js';
import { Stage } from './scene.js';
import { Avatar, loadVRM } from './avatar.js';
import { CameraTracker } from './tracking/camera.js';
import { TrackingState } from './tracking/state.js';
import { DualPoseFusion } from './tracking/dual-pose.mjs';
import { bindSecondaryCameraUI } from './tracking/secondary-camera.mjs';
import { BodySolver } from './solver/body.js';
import { EMOTIONS, FaceSolver } from './solver/face.js';
import { Preview } from './preview.js';
import { loadSettings, saveSettings } from './settings.js';
import { saveLastModel } from './storage.js';
import {
  bindSettings, buildExpressionButtons, markExpression, populateCameras, refreshControl, setPill, statusToast, toast,
} from './ui.js';
import { lerp } from './math.js';
import { Drive } from './drive/drive.js';
import { Picker } from './hair/picker.js';
import { dress, hairOf, lastHair } from './hair/salon.js';
import { Grime } from './grime.js';
import { full } from './menu/full.js';
import { Rack } from './outfit/picker.js';
import { Stickers } from './outfit/stick.js';
import { attire, lastOutfit, wornBy } from './outfit/wardrobe.js';
import { PEOPLE, lastPerson, loadPerson, nameOf, personById, rememberPerson } from './people.js';

const $ = (id) => document.getElementById(id);

const settings = loadSettings();
const steadyTracking = () => settings.fastResponse && settings.steadyTracking;
const motionSmoothing = () => settings.fastResponse && !steadyTracking() ? Math.min(settings.smoothing, 0.1) : settings.smoothing;
import { trackingProfile } from './tracking/wide-profile.js';
const activePoseModel = () => trackingProfile({ ...settings, gpu: settings.gpu && !fallback }).poseModel;
const activeResolution = () => trackingProfile(settings).resolution;
const stage = new Stage($('view'));
const walk = new Walk(stage.avatarRoot);
const track = new TrackingState();
const bodySolver = new BodySolver();
const faceSolver = new FaceSolver();
const preview = new Preview($('preview-canvas'), $('preview-placeholder'));
const showStatus = statusToast();
const drive = new Drive({ stage, walk, settings, toast });
let avatar = null;
let trackerReady = null;
let starting=false, attempt=0, fallback=false, engineMessage='Preparing tracking…', engineError='', cameraError='';
const title='Jade • Walking Studio 4.6';
const engineOptions=()=>({gpu:settings.gpu&&!fallback,poseModel:activePoseModel(),enable:enabledTasks()});
function cameraInfo(){
 const current=tracker.stream?.getVideoTracks()?.[0];
 const label=current?.label || (tracker.stream?'Webcam':'Video');
 const on=tracker.active;
 const st=bodySolver.status;
 const live=st.body||st.face||st.left||st.right;
 const engine=engineError||engineMessage||(tracker.ready?
   (on?(!Object.values(tracker.enable).some(Boolean)?'Enable Face, Body or Hands below.':live?'Following your movement':tracker.fps?'Looking for you. Face the camera in good light.':'Waiting for frames…'):'Tracking ready'):'Preparing tracking…');
 const message=cameraError||(starting?'Waiting for camera access. Choose Allow in the browser prompt.':(on?label:'Camera off')+' · '+engine);
 const info=$('cam-status');
 if(info.textContent!==message)info.textContent=message;
 info.classList.toggle('cam-error',!!(cameraError||engineError));
 $('retry-engine').hidden=!engineError;
 const mode=on?(live?'Tracking live':'Preview on'):engineError?engineError.slice(0,150):tracker.ready?'Tracker ready':engineMessage||'Preparing tracker';
 if(document.title!==title+' · '+mode)document.title=title+' · '+mode;
}
function failedEngine(e){
 trackerReady=null;
 engineMessage='';
 engineError='Tracking unavailable. '+(e?.message??e);
 cameraInfo();
}
function retryEngine(){
 fallback=true;engineError='';engineMessage='Starting CPU tracking…';trackerReady=null;
 cameraInfo();initTracker().catch(failedEngine);
}
$('retry-engine').onclick=retryEngine;

track.setSmoothing(motionSmoothing(), steadyTracking());
track.setCalibration(settings.calibration);
stage.applySettings(settings);

const dual = new DualPoseFusion();
let dualStatusAt = 0;
const tracker = new CameraTracker({
  onResult: (res, raw = res) => {
    const now=performance.now();
    if(res.pose&&secondary.active){
      dual.updatePrimary(res,now);
      if(dual.calibration){
        res=dual.fuse(res,now);
        if(now-dualStatusAt>450){
          dualStatusAt=now;
          secondary.setCalibrationStatus(dual.lastCount
            ? ('Calibrated. Camera 2 is supporting '+dual.lastCount+' body landmarks.')
            : 'Calibrated. Camera 1 leads; Camera 2 helps when paired and needed.');
        }
      }
    }
    track.update(res, now / 1000, settings.mirror);
    track.raw = raw; // Camera 1 preview remains its own, unmodified image measurements.
  },
  onStatus: msg=>{engineMessage=msg;cameraInfo()},
  onError: msg=>{
    if(!tracker.active){cameraError=msg;secondary.stop();updateCameraButton();return}
    if(!fallback)retryEngine();else failedEngine(msg);
  },
});

const secondary=bindSecondaryCameraUI({
  primary:tracker,getOptions:()=>({gpu:settings.gpu}),
  onResult:(result,receivedMs)=>dual.updateSecondary(result,receivedMs),
  onReset:()=>{dual.clear();secondary.setCalibrationStatus('Camera 2 is not calibrated.');},
  onCalibrate:()=>{
    if(!tracker.stream||!secondary.active)return;
    const c=dual.calibrate(performance.now());
    secondary.setCalibrationStatus(c.ok
      ? ('Calibrated from '+c.frames+' paired frames. Camera 1 leads.')
      : c.reason);
    if(c.ok)toast('Two-camera body tracking calibrated.');
  },
  onClear:()=>{dual.clearCalibration();secondary.setCalibrationStatus('Camera 2 is not calibrated.');},
});
tracker.fastResponse = settings.fastResponse;
track.matchVisibleFingers = settings.matchVisibleFingers;

const enabledTasks = () => ({
  face: settings.trackFace,
  pose: settings.trackBody || settings.trackLegs,
  hands: settings.trackHands,
});

function initTracker() {
  if (!trackerReady) {
    trackerReady = tracker
      .init(engineOptions()).then(()=>{engineMessage='';engineError='';cameraInfo()})
      .catch((err) => {
        trackerReady = null;
        throw err;
      });
  }
  return trackerReady;
}

// ------------------------------------------------------------------ avatar

/** Puts another body on screen in place of the one that is there. */
function wear(next) {
  const old = avatar;
  if (old && old !== next) { if (old.person) old.vrm.scene.removeFromParent(); else old.dispose(); }
  avatar = next;
  stage.avatarRoot.add(avatar.vrm.scene);
  stage.setAvatar(avatar);
  bodySolver.prepare(avatar);
  walk.prepare(avatar);
  $('empty-state').classList.add('hidden');
  $('model-info').textContent = `${avatar.title} · ${avatar.version}${avatar.perfectSync ? ' · Perfect Sync' : ''}`;
  $('recenter').querySelector('span').textContent = 'Center ' + nameOf(avatar);
  if (avatar.person) $('save-jade').textContent = `Save ${nameOf(avatar)} as VRM`;
  window.__app.avatar = avatar;
  showPeople(); prints.dress(avatar);
}

let choosing = null, hairs = null, clothes = null;
function showPeople() {
  for (const b of $('people').children) { b.classList.toggle('active', b.dataset.person === (choosing ?? avatar?.person)); b.setAttribute('aria-pressed', String(b.dataset.person === avatar?.person)); b.disabled = !!choosing; }
  hairs?.show(true); clothes?.show(true); drive.refresh(); $('person-state').textContent = choosing ? 'Loading' : avatar && !avatar.person ? 'Your own model' : '';
}
for (const p of PEOPLE) {
  const b = document.createElement('button'); b.type = 'button'; b.dataset.person = p.id; const n = document.createElement('b'); n.textContent = p.name; b.append(n);
  b.onclick = () => { b.blur(); choosePerson(p.id); }; $('people').append(b);
}
// hairstyles: the picture stays as it is until the new one is ready
const settle = (o) => stage.compiled(o, false, null, true);
async function wearHair(hair) {
  const body = avatar; if (!body?.person) return false; $('hair-state').textContent = 'One moment';
  try { await dress(body, hair, settle); drive.tellWho(); return true; } catch (err) { console.error(err); toast('This hairstyle could not be made. Keep the assets folder beside this page.', 'error', 6000); return false; } finally { $('hair-state').textContent = ''; drive.resetHair(); if (drive.act) setTimeout(() => hairs.show(true)); }
}
const haircut = { person: () => (choosing ? '' : avatar?.person ?? ''), now: () => hairOf(avatar), pick: wearHair }; hairs = new Picker($('hair'), haircut); drive.venues.barber.hair = haircut;
async function wearOutfit(id) {
  const body = avatar; if (!body?.person) return false; $('wear-state').textContent = 'One moment';
  try { await attire(body, id, settle); drive.attired(); prints.dress(body); drive.tellWho(); return true; } catch (err) { console.error(err); toast('This outfit could not be loaded. Keep the assets folder beside this page.', 'error', 6000); return false; } finally { $('wear-state').textContent = ''; }
}
clothes = new Rack($('outfit'), { person: () => (choosing ? '' : avatar?.person ?? ''), now: () => wornBy(avatar), pick: wearOutfit });
const prints = new Stickers($('prints'), { avatar: () => (choosing ? null : avatar), stage, garage: () => drive.garage, toast, changed: () => drive.tellWho() }); drive.garage.onArrived = () => prints.arrived();
/** Become somebody else, on the spot. Not while sitting in a car. */
async function choosePerson(id) {
  if (choosing || avatar?.person === id || !drive.maySwap()) return;
  const note = toast(`Getting ${personById(id).name}…`, 'info', 60000);
  choosing = id; showPeople();
  try {
    const next = await loadPerson(id); stage.casts(next);
    if (drive.active) next.dirt ??= await Grime.slowly(next.vrm.scene, true);   // what can get dirty is another shader: before the wait, not when they are on screen already
    await attire(next, lastOutfit(id)).catch((e) => console.error(e)); await dress(next, lastHair(id)).catch((e) => console.error(e)); await stage.compiled(next.vrm.scene);
    if (!drive.maySwap()) return;
    if (avatar && !avatar.person) drive.avatarChanged();
    const root = walk.root, at = root.position.clone(), way = root.rotation.y;
    wear(next);
    if (avatar.person && (drive.active || at.lengthSq() > 0)) { root.position.copy(at); root.rotation.y = way; }
    if (!drive.active) stage.frame('full', avatar);
    drive.swapped(avatar); rememberPerson(id);
  } catch (err) {
    console.error(err);
    toast(`Could not load ${personById(id).name}. Keep the assets folder beside this page.`, 'error', 8000);
  } finally {
    choosing = null; showPeople(); prints.show(); note.remove();
  }
}

async function loadModel(buffer, name, remember = true) {
  const note = toast(`Loading ${name}…`, 'info', 60000);
  try {
    const vrm = await loadVRM(buffer);
    drive.avatarChanged();
    wear(new Avatar(vrm, name));
    stage.frame('full', avatar);
    if (remember) await saveLastModel(name, buffer);
  } catch (err) {
    console.error(err);
    toast(`Could not load ${name}: ${err.message}`, 'error', 8000);
  } finally {
    note.remove();
  }
}

async function loadFile(file) {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.vrm') || lower.endsWith('.glb')) {
    await loadModel(await file.arrayBuffer(), file.name);
  } else if (file.type.startsWith('video/')) {
    await startVideoFile(file);
  } else {
    toast('Please choose a .vrm file.', 'warn');
  }
}

// ------------------------------------------------------------------ camera

/** The menu shows whether the webcam runs, and the readout of the tracking belongs to it. */
function updateCameraButton() {
  applyVisibility(); document.body.classList.toggle('cam-on', starting || tracker.active); drive.menu?.sync();
  $('camera-toggle').textContent = starting?'Cancel':tracker.active?'Stop camera':'Start camera';
  $('video-file-btn').disabled=starting;
  $('camera-select').disabled=starting;
  cameraInfo();
}

function explainCameraError(err) {
  switch (err?.name) {
    case 'NotAllowedError':
      return 'Camera blocked. Allow camera access in Chrome’s site controls and check Windows Settings → Privacy & security → Camera → Let desktop apps access your camera.';
    case 'NotReadableError':
      return 'The camera is busy. Close other apps that use it (VSeeFace, Zoom, Teams, OBS virtual camera…) and try again.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No camera found. Plug in a webcam or pick another one.';
    default:
      return `Could not start the camera: ${err?.message ?? err}`;
  }
}

async function startCamera(file=null) {
  const id=++attempt;
  secondary.stop();
  starting=true;cameraError='';
  updateCameraButton();
  try {
    // Request capture directly from the click, even on a slow tracker startup.
    const open=file?tracker.startFile(file):tracker.startCamera(settings.cameraId,activeResolution());
    initTracker().catch(failedEngine);
    await open;
    if(id!==attempt)return;
    starting=false;updateCameraButton();
    if(file)return;
    const actual=tracker.stream?.getVideoTracks()[0]?.getSettings()?.deviceId;
    if(settings.cameraId && actual && settings.cameraId!==actual){
      settings.cameraId=actual;saveSettings(settings);
      toast('Saved webcam unavailable. Using '+tracker.stream.getVideoTracks()[0].label);
    }
    const devices=await tracker.listCameras().catch(()=>[]);
    if(id!==attempt)return;
    populateCameras(devices,actual || settings.cameraId);
    await secondary.refresh();
  } catch (err) {
    if(id!==attempt)return;
    tracker.stop();
    cameraError=file?'Could not play '+file.name+'. '+err.message:explainCameraError(err);
    starting=false;
    updateCameraButton();
  }
}
function startVideoFile(file){return startCamera(file)}
function stopCamera() {
  attempt++;starting=false;cameraError='';
  secondary.stop();
  tracker.stop();
  track.raw=null;
  for(const part of [track.face,track.pose,track.hands.left,track.hands.right])part.seen=-Infinity;
  secondary.refresh();
  updateCameraButton();
}
window.addEventListener('pagehide',stopCamera);

// ------------------------------------------------------------------ calibration

let calibrating = false;
async function calibrate() {
  if (calibrating) return;
  if (!tracker.active) {
    toast('Start the camera first, then calibrate.', 'warn');
    return;
  }
  calibrating = true;
  const box = $('countdown');
  box.classList.remove('hidden');
  for (let i = 3; i > 0; i--) {
    box.innerHTML = `<b>${i}</b>Sit or stand straight and look at the screen`;
    await new Promise((r) => setTimeout(r, 1000));
  }
  box.classList.add('hidden');
  calibrating = false;
  const { calib, parts } = bodySolver.calibrate(track, performance.now() / 1000, settings.calibration);
  if (!parts.length) {
    toast('Calibration failed: nobody was visible to the camera.', 'warn');
    return;
  }
  settings.calibration = calib;
  track.setCalibration(calib);
  saveSettings(settings);
  showCalibration();
  toast(`Calibrated: ${parts.join(', ')}.`);
}

function clearCalibration() {
  settings.calibration = null;
  track.setCalibration(null);
  saveSettings(settings);
  showCalibration();
}

function showCalibration() {
  const c = settings.calibration;
  $('calib-info').textContent = c
    ? 'Calibrated. Recalibrate if you move the camera or change seats.'
    : 'Not calibrated. Face the screen in a neutral pose and press Calibrate.';
}

// ------------------------------------------------------------------ expressions

function pickExpression(name) {
  const active = faceSolver.setEmotion(name);
  markExpression(active);
}

// ------------------------------------------------------------------ UI wiring

function toggleUI(force) {
  const hidden = force ?? !document.body.classList.contains('ui-hidden');
  document.body.classList.toggle('ui-hidden', hidden);
  $('show-ui').classList.toggle('hidden', !hidden);
}

function applyVisibility() {
  $('preview').classList.toggle('hidden', !settings.showPreview || !tracker.active);
  $('custom-color-field').classList.toggle('hidden', settings.background !== 'custom');
}

bindSettings(settings, (key) => {
  saveSettings(settings);
  if (key === 'background' && drive.active) drive.leave(); // picking a backdrop goes back indoors
  switch (key) {
    case 'mirror':
      if (settings.calibration) {
        clearCalibration();
        toast('Mirror changed: calibration cleared, please calibrate again.', 'warn');
      }
      break;
    case 'matchVisibleFingers':
      track.matchVisibleFingers = settings.matchVisibleFingers;
      break;
    case 'steadyTracking':
    case 'smoothing':
      track.setSmoothing(motionSmoothing(), steadyTracking());
      break;
    case 'wideShot':
    case 'bodyMode':
    case 'fastResponse':
      tracker.fastResponse = settings.fastResponse;
      track.setSmoothing(motionSmoothing(), steadyTracking());
      if (tracker.active && tracker.stream) toast('New capture resolution applies next time you start the camera.');
      // Fall through to update the detector without reopening the webcam.
    case 'trackFace':
    case 'trackBody':
    case 'trackHands':
    case 'trackLegs':
    case 'poseModel':
    case 'gpu':
      if(key==='gpu')fallback=false;
      if(trackerReady){
        engineError='';engineMessage='Updating tracking…';
        trackerReady=trackerReady.then(()=>tracker.configure(engineOptions()))
          .then(()=>{engineMessage='';cameraInfo()});
        trackerReady.catch(failedEngine);
      }else initTracker().catch(failedEngine);
      break;
    case 'cameraId':
    case 'resolution':
      if (tracker.active && tracker.stream) startCamera();
      break;
    default:
      break;
  }
  stage.applySettings(settings);
  applyVisibility();
});

$('camera-select').value = settings.cameraId;
$('camera-select').addEventListener('change', (e) => {
  cameraError='';
  settings.cameraId = e.target.value;
  saveSettings(settings);
  if (tracker.active) startCamera();
});

$('save-jade').addEventListener('click',async()=>{
  const button=$('save-jade');
  button.disabled=true;
  try {
    const who=personById(avatar?.person)??PEOPLE[0];
    const bytes=await window.jadeAsset(who.id);
    const url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));
    const link=document.createElement('a');
    link.href=url;
    link.download=who.file;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  } catch (err) {toast('Could not read the bundled model. Keep the assets folder beside this page.','error');}
  finally {button.disabled=false;}
});
$('open-vrm').addEventListener('click', () => $('vrm-file').click());
$('empty-open').addEventListener('click', () => $('vrm-file').click());
$('vrm-file').addEventListener('change', (e) => {
  const f = e.target.files?.[0];
  if (f) loadFile(f);
  e.target.value = '';
});
$('video-file-btn').addEventListener('click', () => $('video-file').click());
$('video-file').addEventListener('change', (e) => {
  const f = e.target.files?.[0];
  if (f) startVideoFile(f);
  e.target.value = '';
});
$('camera-toggle').addEventListener('click', () => (starting || tracker.active ? stopCamera() : startCamera()));
$('calibrate').addEventListener('click', calibrate);
$('clear-calibration').addEventListener('click', clearCalibration);
function recenter() {if(drive.active){drive.reset();return;}walk.reset();drive.over.set(0,true);stage.frame('full',avatar);}
walk.bind(()=>{if(!drive.armed.reload())recenter()});
$('recenter').onclick=recenter;
$('reset-pose').addEventListener('click', () => avatar?.resetPose());
$('hide-ui').addEventListener('click', () => toggleUI(true));
$('show-ui').addEventListener('click', () => toggleUI(false));
document.querySelectorAll('[data-frame]').forEach((b) =>
  b.addEventListener('click', () => { drive.over.set(0); if (drive.active) drive.shot(b.dataset.frame); else stage.frame(b.dataset.frame, avatar); }),
);
buildExpressionButtons(pickExpression);

let tabbed = false;                                                    // moving from button to button with Tab: then Space presses the button
window.addEventListener('pointerdown', () => { tabbed = false; });
window.addEventListener('keydown', (e) => {
  const tag = e.target?.tagName;
  if (e.key === 'Tab') tabbed = true;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || e.ctrlKey || e.altKey || e.metaKey) return;
  const k = e.key.toLowerCase();
  if (k === ' ' && !drive.active && !(tabbed && tag === 'BUTTON')) { e.preventDefault(); if (!e.repeat && avatar && !drive.armed.down && walk.leap()) { drive.sound.wake(); drive.armed.sounds('hop', null, .5); } return; }
  if (k === 'h') toggleUI(); else if (e.key === 'Escape') { if (document.body.classList.contains('ui-hidden')) toggleUI(false); else if (!drive.active) drive.menu.go('home'); }
  else if (k === 'c') { if (!drive.active) calibrate(); }              // outside, C crouches (see armed.js)
  else if (k === 'p') {
    settings.showPreview = !settings.showPreview;
    refreshControl(settings, 'showPreview');
    saveSettings(settings);
    applyVisibility();
  } else if (k === 'o') {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => {});
  } else if (e.defaultPrevented) return;                               // in the diner the numbers order food
  else if (k === '0') pickExpression('neutral');
  else if (/^[5-9]$/.test(k) && EMOTIONS[Number(k) - 5]) pickExpression(EMOTIONS[Number(k) - 5]);         // 1, 2 and 3 take the weapons
});

// drag & drop
let dragDepth = 0;
window.addEventListener('dragenter', (e) => {
  e.preventDefault();
  dragDepth++;
  $('drop-overlay').firstElementChild.textContent = drive.garage.on ? 'Drop a picture to put it on the car' : 'Drop your .vrm file to load it';
  $('drop-overlay').classList.remove('hidden');
});
window.addEventListener('dragleave', () => {
  if (--dragDepth <= 0) {
    dragDepth = 0;
    $('drop-overlay').classList.add('hidden');
  }
});
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => {
  e.preventDefault();
  dragDepth = 0;
  $('drop-overlay').classList.add('hidden');
  const f = e.dataTransfer?.files?.[0];
  if (f && drive.garage.on && f.type.startsWith('image/')) drive.garage.file(f); // in the paint shop: a picture for the car
  else if (f) loadFile(f);
});

navigator.mediaDevices?.addEventListener?.('devicechange', async () => {
  populateCameras(await tracker.listCameras(), settings.cameraId);
});

// ------------------------------------------------------------------ main loop

let last = performance.now(), stillFor = 0;
let hudTimer = 0;
let sideInset = 324;
let renderFrames = 0;
let renderFps = 0;
let fpsTimer = 0;
let lastErrorLog = -Infinity;

function updateHud(dt) {
  renderFrames++;
  fpsTimer += dt;
  if (fpsTimer >= 1) {
    renderFps = renderFrames / fpsTimer;
    renderFrames = 0;
    fpsTimer = 0;
  }
  hudTimer += dt;
  if (hudTimer < 0.25) return;
  hudTimer = 0;
  cameraInfo();
  const st = bodySolver.status;
  $('hud-track-fps').textContent = tracker.active
    ? `Tracking ${tracker.fps.toFixed(0)} fps${tracker.delegates.length ? ` (${[...new Set(tracker.delegates)].join('/')})` : ''}`
    : 'Tracking: off';
  const actual = tracker.active ? tracker.stream?.getVideoTracks()?.[0]?.getSettings() : null;
  $('hud-capture-size').textContent = actual?.width ? actual.width + '×' + actual.height : '';
  $('hud-processing-ms').textContent = tracker.active && tracker.processingMs > 0 ? `Processing ${Math.round(tracker.processingMs)} ms` : '';
  $('hud-hand-details').textContent = tracker.active && settings.trackHands ? ['left','right'].map(side => {
    const h=track.hands[side], age=Math.round(performance.now()-1000*h.seen), active=st[side];
    return side[0].toUpperCase()+': '+ (h.seen<0 || age>390 ? 'no hand' : (active?'live':'not used')+(h.period ? ' '+Math.round(1/h.period)+' Hz' :'')+(h.screenFit?' · screen':''));
  }).join(' / ') : '';
  $('hud-render-fps').textContent = `Render ${renderFps.toFixed(0)} fps`;
  setPill('pill-face', st.face);
  setPill('pill-body', st.body);
  setPill('pill-lhand', st.left);
  setPill('pill-rhand', st.right);
  setPill('pill-legs', st.legs);
  $('hud-mode').textContent = tracker.active ? (st.full ? 'Full body' : 'Upper body') : '';
}

function frame(t) {
  // The camera's pictures are read by the same graphics card. On a fast screen it draws less often then, so that they are ready sooner.
  if (tracker.active && t - last < 13) { requestAnimationFrame(frame); return; }
  const dt = Math.min(0.1, Math.max(0, (t - last) / 1000)), gap = t - last, began = performance.now();
  last = t;
  const now = t / 1000;
  requestAnimationFrame(frame);
  drive.pause?.update();
  if (drive.pause?.still) { if ((stillFor += dt) > .07) { stillFor = 0; stage.render(0); } return; }             // the pause: the picture stands still
  if (avatar) {
    try {
      track.predict(now);
      const body = bodySolver.solve(track, settings, now, dt);
      walk.motion=Math.max(.6,Math.min(1.4,Number(settings.bodyMotion)||1));
      let label;
      if(drive.active) label=drive.tick(dt,body,bodySolver.status,tracker.active);
      else {
        stage.captureOffset.copy(body.offset).setY(0);
        drive.armed.before(dt);walk.prone.ground=null;
        const moving=walk.tick(dt,drive.over.azimuth??stage.controls.getAzimuthalAngle(),tracker.active,body,bodySolver.status);
        walk.root.position.y=walk.low=walk.air; if(walk.jump.landed)drive.armed.sounds('land',null,.55+.35*walk.jump.run);
        drive.armed.tick(dt,body);
        stage.captureOffset.multiplyScalar(1-walk.weight);
        const gait=walk.run>.5?'Running':'Walking';
        label=moving?(tracker.active?gait+' + camera':gait):(tracker.active && (bodySolver.status.body || bodySolver.status.face)?'Camera':'Idle');
      }
      if ($('walk-state').textContent!==label) $('walk-state').textContent=label;
      glue.pose(dt, body);
      avatar.setPose(body.deltas, body.offset);
      const face = faceSolver.solve(track, avatar, settings, now, dt, walk.stance);
      drive.talk.update(dt, face.values);
      avatar.setExpressions(face.values);
      // Steps are already smooth, and extra smoothing would flatten the quick parts of a stride and let the feet slide.
      const ease=lerp(30, 9, settings.smoothing);
      drive.hair.go();
      avatar.update(dt, drive.snap ? 1e6 : settings.fastResponse && tracker.active ? 65 : settings.fastResponse || drive.inCar || drive.state === 'seat' ? 50 : tracker.active ? ease : lerp(ease, 120, walk.jump.on || walk.prone.on || drive.armed.down ? 1 : Math.max(walk.weight, drive.armed.arms?.out ?? 0)), face.look);
      drive.snap = false;
      if (drive.active) drive.after(dt); else drive.armed.after(dt);
      glue.update(dt);
    } catch (err) {
      if (now - lastErrorLog > 5) {
        lastErrorLog = now;
        console.error('[pose]', err);
      }
    }
  }
  { // room for the panel on the right; in the paint shop there is one on both sides
    const want = document.body.classList.contains('ui-hidden') || drive.menu.shut || (drive.garage.on && drive.garage.phase !== 'turn') ? 0 : 340; sideInset = !drive.active || Math.abs(want - sideInset) < 1 ? want : sideInset + (want - sideInset) * (1 - Math.exp(-dt * 7)); stage.setSideInset(Math.round(sideInset));
  }
  stage.render(dt);
  if (settings.showPreview) {
    preview.draw(tracker.video, track.raw, {
      mirror: settings.mirror,
      landmarks: settings.showLandmarks,
      steady: steadyTracking(),
      active: tracker.active,
    });
  }
  updateHud(dt);
  stage.photo.pace(gap, performance.now() - began, stage.renderer.domElement.height);
}

// ------------------------------------------------------------------ startup

/** The first picture, until there is something to see. It takes the place of the note that drive.start shows otherwise. */
const opening = {
  el: $('opening'), k: 0,
  at(k, text) { this.k = Math.max(this.k, k); this.el.style.setProperty('--k', this.k.toFixed(3)); if (text) $('opening-text').textContent = text; },
  get textContent() { return $('opening-text').textContent; }, set textContent(t) { const p = /(\d+) %/.exec(t); this.at(p ? .75 + p[1] / 400 : .75, t); },
  remove() { this.at(1); }, done() { if (this.over) return; this.over = true; this.at(1); this.el.classList.add('gone'); setTimeout(() => this.el.remove(), 900); },
};
/** Browsers give a page sound and the full screen only after the first key or click. */
function waken() { const go = () => { for (const n of ['pointerdown', 'keydown']) window.removeEventListener(n, go, true); if (!drive.active) return; drive.sound.start(); full.enter(); }; for (const n of ['pointerdown', 'keydown']) window.addEventListener(n, go, true); }

const glue = new Glue(drive, stage);
window.__app = { glue, prints, choosePerson, walk, settings, stage, tracker, track, bodySolver, faceSolver, avatar, loadModel, dual, secondary, drive };
applyVisibility();
showCalibration();
updateCameraButton();
requestAnimationFrame(frame);
stage.compiled(stage.scene, true);

(async () => {
  try {
    const who=lastPerson();
    choosing=who.id;showPeople();
    const body=await loadPerson(who.id).catch(e=>{if(who===PEOPLE[0])throw e;return loadPerson(PEOPLE[0].id)});
    if(!avatar){stage.casts(body);await attire(body,lastOutfit(who.id)).catch(e=>console.error(e));await dress(body,lastHair(who.id)).catch(e=>console.error(e));await stage.compiled(body.vrm.scene)}
    if(!avatar){wear(body);stage.frame('full',avatar)}
  } catch (e) {console.error(e);toast('Choose a VRM model using Open VRM.', 'warn');}
  choosing=null;showPeople();prints.show();
  // the game begins outside; with #room behind the address it begins in the room
  if (avatar && location.hash !== '#room') { opening.at(.3, 'Building the world…'); drive.progress = (n) => opening.at({ car: .36, map: .40, landscape: .50, world: .68, shop: .72 }[n] ?? 0); drive.menu.away(); await drive.start(null, opening); waken(); }
  opening.done();
  if (!avatar) $('empty-state').classList.remove('hidden');
  initTracker().catch(failedEngine);
  if (navigator.mediaDevices?.enumerateDevices) {
    populateCameras(await tracker.listCameras(), settings.cameraId);
  }
})();

