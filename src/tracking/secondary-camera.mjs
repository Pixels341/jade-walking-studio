import { CameraTracker } from './camera.js';

const TASKS = Object.freeze({ face: false, pose: true, hands: false });
const liveVideo = (stream) => stream?.getVideoTracks().find((track) => track.readyState === 'live');
const different = (a, b) => !!a?.deviceId && !!b?.deviceId && a.deviceId !== b.deviceId
  && !(a.groupId && b.groupId && a.groupId === b.groupId);

function friendlyError(error) {
  if (error?.name === 'NotAllowedError') return 'Camera 2 access was blocked. Allow it in the browser and try again.';
  if (error?.name === 'NotReadableError') return 'Camera 2 is busy or disconnected. Camera 1 is unchanged.';
  if (error?.name === 'NotFoundError' || error?.name === 'OverconstrainedError') return 'That second camera is unavailable. Pick a different webcam.';
  return error?.message || 'Could not start Camera 2.';
}

export class SecondaryCamera {
  constructor({ primary, getOptions = () => ({}), onResult, onStatus, onError, onReset, createTracker, getMedia } = {}) {
    this.primary = primary;
    this.getOptions = getOptions;
    this.onResult = onResult;
    this.onStatus = onStatus;
    this.onError = onError;
    this.onReset = onReset;
    this.createTracker = createTracker || ((callbacks) => new CameraTracker(callbacks));
    this.getMedia = getMedia || (() => navigator.mediaDevices);
    this.epoch = 0;
    this.starting = false;
    this.deviceId = '';
  }

  get active() { return !!this.tracker?.active; }
  get video() { return this.tracker?.video ?? null; }

  async devices() {
    const primaryTrack = liveVideo(this.primary?.stream);
    const actualPrimary = primaryTrack?.getSettings();
    if (!actualPrimary?.deviceId) return [];
    const devices = await this.getMedia().enumerateDevices();
    return devices.filter((device) => device.kind === 'videoinput' && different(actualPrimary, device));
  }

  async start(deviceId) {
    if (this.active || this.starting) return false;
    const primaryTrack = liveVideo(this.primary?.stream);
    const actualPrimary = primaryTrack?.getSettings();
    if (!actualPrimary?.deviceId) {
      this.onError?.('Start Camera 1, then pick a separate physical webcam.');
      return false;
    }
    if (!deviceId || deviceId === actualPrimary.deviceId) {
      this.onError?.('Pick a different physical webcam for Camera 2.');
      return false;
    }
    const epoch = ++this.epoch;
    this.starting = true;
    this.onStatus?.('Starting Camera 2…');
    const current = () => this.epoch === epoch;
    let opened;
    try {
      const selectable = await this.devices();
      if (!current()) return false;
      if (!selectable.some((device) => device.deviceId === deviceId)) {
        throw new Error('Pick a second physical camera different from Camera 1.');
      }
      const tracker = this.tracker = this.createTracker({
        onResult: (result) => {
          if (current() && this.active && result?.pose) this.onResult?.(result, performance.now());
        },
        onStatus: (text) => { if (current() && text) this.onStatus?.(text); },
        onError: (text) => {
          if (current()) {
            this.stop();
            this.onError?.(text || 'Camera 2 tracking stopped.');
          }
        },
      });
      const { gpu = true } = this.getOptions();
      let initTimer;
      const stopInit = new Promise((resolve, reject) => {
        initTimer = setTimeout(() => reject(new Error('Camera 2 pose tracking could not initialize. Try again.')), 20000);
        this.cancelInit = () => reject(new Error('Camera 2 startup cancelled.'));
      });
      try {
        await Promise.race([tracker.init({ gpu, poseModel: 'lite', enable: TASKS }), stopInit]);
      } finally {
        clearTimeout(initTimer);
        if (current()) this.cancelInit = null;
      }
      if (!current()) return false;
      opened = await this.getMedia().getUserMedia({
        audio: false,
        video: {
          deviceId: { exact: deviceId },
          width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30, max: 30 },
        },
      });
      if (!current()) return false;
      const openedTrack = liveVideo(opened);
      const actualSecondary = openedTrack?.getSettings();
      if (liveVideo(this.primary?.stream) !== primaryTrack || actualSecondary?.deviceId !== deviceId
          || !different(actualPrimary, actualSecondary)) {
        throw new Error('Camera 2 must be a separate active webcam. Camera 1 was not changed.');
      }
      openedTrack.addEventListener('ended', () => {
        if (current()) {
          this.stop();
          this.onError?.('Camera 2 disconnected. Camera 1 is still available.');
        }
      }, { once: true });
      this.deviceId = deviceId;
      await tracker.startStream(opened);
      if (!current()) {
        tracker.stop();
        return false;
      }
      opened = null; // CameraTracker owns the tracks.
      this.onStatus?.('Camera 2 on. Looking for your body…');
      return true;
    } catch (error) {
      if (current()) {
        this.stop();
        this.onError?.(friendlyError(error));
      }
      return false;
    } finally {
      opened?.getTracks().forEach((track) => track.stop());
      if (current()) this.starting = false;
    }
  }

  stop() {
    ++this.epoch;
    this.cancelInit?.();
    this.cancelInit = null;
    this.starting = false;
    this.deviceId = '';
    const tracker = this.tracker;
    this.tracker = null;
    tracker?.stop();
    tracker?.worker?.terminate();
    this.onReset?.();
    this.onStatus?.('Camera 2 off');
  }
}

function poseConfidence(result) {
  const points = result?.pose?.landmarks || (Array.isArray(result?.pose) ? result.pose : null);
  if (!points) return 0;
  let total = 0;
  for (const index of [11, 12, 23, 24, 25, 26, 27, 28]) {
    total += points[index] ? Math.max(0, Math.min(1, points[index].visibility ?? points[index].presence ?? 1)) : 0;
  }
  return total / 8;
}

export function bindSecondaryCameraUI({ primary, getOptions, onResult, onReset, onCalibrate, onClear }) {
  const el = (id) => document.getElementById(id);
  const select = el('secondary-camera-select');
  const button = el('secondary-camera-toggle');
  const status = el('secondary-camera-status');
  const calibration = el('dual-calibration-status');
  const preview = el('secondary-camera-preview');
  const previewToggle = el('show-secondary-preview');
  const calibrate = el('calibrate-dual');
  let confidenceTime = 0;
  let staleTimer;
  let refreshEpoch = 0;
  const camera = new SecondaryCamera({
    primary, getOptions,
    onResult: (result, receivedMs) => {
      onResult?.(result, receivedMs);
      if (receivedMs - confidenceTime >= 250) {
        confidenceTime = receivedMs;
        const confidence = poseConfidence(result);
        status.textContent = confidence > 0
          ? 'Camera 2 body visibility: ' + Math.round(100 * confidence) + '%'
          : 'Camera 2 on. Looking for your body…';
        clearTimeout(staleTimer);
        staleTimer = setTimeout(() => {
          if (camera.active) status.textContent = 'Camera 2 on. Keep your shoulders, hips, knees and ankles in view.';
        }, 1250);
      }
    },
    onReset: () => { clearTimeout(staleTimer); onReset?.(); },
    onStatus: (text) => {
      status.textContent = text;
      refreshControls();
    },
    onError: (text) => { status.textContent = text; refreshControls(); },
  });
  function refreshControls() {
    const active = camera.active;
    button.textContent = active ? 'Stop Camera 2' : camera.starting ? 'Starting Camera 2…' : 'Start Camera 2';
    button.disabled = camera.starting || (!active && (!primary.active || !select.value));
    select.disabled = active || camera.starting;
    calibrate.disabled = !active;
    preview.hidden = !active || !previewToggle.checked;
    if (camera.video && preview.firstElementChild !== camera.video) preview.replaceChildren(camera.video);
    else if (!camera.video && preview.firstElementChild) preview.replaceChildren();
  }
  let chosenId = '';
  async function refresh() {
    const epoch = ++refreshEpoch;
    const prior = camera.deviceId || select.value || chosenId;
    let devices;
    try { devices = await camera.devices(); }
    catch { devices = []; }
    if (epoch !== refreshEpoch) return;
    const first = new Option(devices.length ? 'Choose a separate webcam' : 'No separate webcam available', '');
    select.replaceChildren(first, ...devices.map((device, index) => new Option(device.label || ('Camera ' + (index + 2)), device.deviceId)));
    if (devices.some((device) => device.deviceId === prior)) select.value = prior;
    if (camera.active && !devices.some((device) => device.deviceId === camera.deviceId)) camera.stop();
    refreshControls();
  }
  function stop() {
    camera.stop();
    refreshControls();
  }
  select.addEventListener('change', () => { chosenId = select.value; refreshControls(); });
  previewToggle.addEventListener('change', refreshControls);
  button.addEventListener('click', async () => {
    if (camera.active) stop();
    else await camera.start(select.value);
    refreshControls();
  });
  calibrate.addEventListener('click', () => onCalibrate?.());
  el('refresh-secondary-cameras').addEventListener('click', refresh);
  el('clear-dual-calibration').addEventListener('click', () => onClear?.());
  navigator.mediaDevices?.addEventListener('devicechange', refresh);
  window.addEventListener('pagehide', stop, { once: true });
  refresh();
  return {
    get active() { return camera.active; },
    get deviceId() { return camera.deviceId; },
    get video() { return camera.video; },
    refresh, stop,
    setCalibrationStatus(text) { calibration.textContent = text || 'Camera 2 is not calibrated.'; },
  };
}
