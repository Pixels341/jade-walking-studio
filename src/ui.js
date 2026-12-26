import { EMOTIONS } from './solver/face.js';

const $ = (id) => document.getElementById(id);

const FORMAT = {
  bodyMotion:(v)=>Math.round(v*100)+'%',
  smoothing: (v) => `${Math.round(v * 100)}%`,
  blinkSensitivity: (v) => `${Math.round(v * 100)}%`,
  mouthSensitivity: (v) => `${Math.round(v * 100)}%`,
  lightIntensity: (v) => `${Math.round(v * 100)}%`,
  fov: (v) => `${v}°`,
};

const EMOTION_LABELS = { happy: 'Happy', angry: 'Angry', sad: 'Sad', relaxed: 'Relaxed', surprised: 'Surprised' };

/** Binds every control whose id matches a settings key. */
export function bindSettings(settings, onChange) {
  for (const key of Object.keys(settings)) {
    const el = $(key);
    if (!el || !(el instanceof HTMLInputElement || el instanceof HTMLSelectElement)) continue;
    const label = $(`${key}-val`);
    const show = () => {
      if (label) label.textContent = FORMAT[key] ? FORMAT[key](settings[key]) : String(settings[key]);
    };
    if (el.type === 'checkbox') el.checked = !!settings[key];
    else el.value = settings[key];
    show();
    const handler = () => {
      settings[key] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? Number(el.value) : el.value;
      show();
      onChange(key);
    };
    el.addEventListener(el.type === 'range' || el.type === 'color' ? 'input' : 'change', handler);
  }
}

export function refreshControl(settings, key) {
  const el = $(key);
  if (!el) return;
  if (el.type === 'checkbox') el.checked = !!settings[key];
  else el.value = settings[key];
}

export function toast(message, kind = 'info', ms = 4000) {
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = message;
  $('toasts').appendChild(el);
  setTimeout(() => el.remove(), ms);
  return el;
}

/** A toast that stays until updated with an empty message. */
export function statusToast() {
  let el = null;
  return (message) => {
    if (!message) {
      el?.remove();
      el = null;
      return;
    }
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      $('toasts').appendChild(el);
    }
    el.textContent = message;
  };
}

export function buildExpressionButtons(onPick) {
  const wrap = $('expr-buttons');
  wrap.innerHTML = '';
  const make = (key, name, label) => {
    const b = document.createElement('button');
    b.dataset.expr = name;
    b.innerHTML = `<kbd>${key}</kbd>${label}`;
    b.addEventListener('click', () => onPick(name));
    wrap.appendChild(b);
  };
  EMOTIONS.forEach((e, i) => make(i + 5, e, EMOTION_LABELS[e]));
  make(0, 'neutral', 'Neutral');
}

export function markExpression(active) {
  document.querySelectorAll('#expr-buttons button').forEach((b) => {
    b.classList.toggle('active', b.dataset.expr === active);
  });
}

export function setPill(id, on) {
  $(id)?.classList.toggle('on', !!on);
}

export function populateCameras(devices, selectedId) {
  const sel = $('camera-select');
  const current = selectedId || sel.value;
  sel.innerHTML = '';
  const def = document.createElement('option');
  def.value = '';
  def.textContent = 'Default camera';
  sel.appendChild(def);
  devices.forEach((d, i) => {
    const o = document.createElement('option');
    o.value = d.deviceId;
    o.textContent = d.label || `Camera ${i + 1}`;
    sel.appendChild(o);
  });
  sel.value = devices.some((d) => d.deviceId === current) ? current : '';
}
