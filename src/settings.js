const KEY = 'vrm-motion-tracker:settings:v1';

export const DEFAULTS = {
  // camera
  cameraId: '',
  resolution: '1280x720',
  mirror: true,
  showPreview: true,
  showLandmarks: true,
  bodyMotion: 1,
  // tracking
  bodyMode: 'auto', // auto | upper | full
  trackFace: true,
  trackBody: true,
  trackShoulders: true,
  trackPelvisDetail: true,
  trackWaistBend: true,
  matchVisibleLegs: true,
  trackIK: true,
  trackHands: true,
  trackLegs: true,
  moveInSpace: true,
  smoothing: 0.5,
  fastResponse: true,
  wideShot: true,
  steadyTracking: true,
  matchVisibleFingers: true,
  poseModel: 'full', // lite | full | heavy
  gpu: true,
  calibration: null, // { headCorr: [x,y,z,w] | null, bodyCorr: [x,y,z,w] | null, refX: number | null }
  // face
  linkEyes: true,
  eyeGaze: true,
  autoEmotions: false,
  perfectSync: true,
  blinkSensitivity: 0.5,
  mouthSensitivity: 0.5,
  // scene
  background: 'room',
  customColor: '#00b140',
  lightIntensity: 1,
  studioLighting: true,
  fov: 30,
  showFloor: true,
  showSkeleton: false,
  skeletonOnly: false,
};

export function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...DEFAULTS, ...saved, showSkeleton: false, skeletonOnly: false };
  } catch {
    return { ...DEFAULTS };
  }
}

let saveTimer = 0;
export function saveSettings(settings) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      /* storage full or disabled: settings just won't persist */
    }
  }, 200);
}
