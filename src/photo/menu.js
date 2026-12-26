// The switch for the realistic picture: in the settings, and F9.
import { LEVELS, PARTS } from './photo.js';
import { overlays } from '../api/overlay.js';

const WORDS = { off: 'The plain picture, as in earlier versions. Fastest.', light: 'The look of a photo with a little less work for the computer.', full: 'Everything: for computers with a good graphics card.' };
export function photoMenu(photo, box, toast) {
  box.innerHTML = `<h3 id="photo-title">Realistic picture <kbd>F9</kbd></h3><div class="row" role="group" aria-labelledby="photo-title">${LEVELS.map(([k, name]) => `<button class="grow" data-level="${k}">${name}</button>`).join('')}</div><p class="hint"></p><details><summary>Choose the effects one by one</summary>${PARTS.map(([k, name, what]) => `<label class="check"><input type="checkbox" data-part="${k}"><span>${name}<small>${what}</small></span></label>`).join('')}</details>`;
  let last = photo.on ? photo.level : 'full'; const show = () => {
    for (const b of box.querySelectorAll('[data-level]')) { const on = b.dataset.level === photo.level; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); }
    for (const c of box.querySelectorAll('[data-part]')) { c.checked = photo.parts[c.dataset.part]; c.disabled = !photo.on; } box.querySelector('.hint').textContent = WORDS[photo.level]; if (photo.on) last = photo.level;
  };
  for (const b of box.querySelectorAll('[data-level]')) b.onclick = () => { b.blur(); photo.set(b.dataset.level); }; for (const c of box.querySelectorAll('[data-part]')) c.onchange = () => { c.blur(); photo.part(c.dataset.part, c.checked); };
  photo.changed = show; show(); overlays.keys.set('F9', () => { photo.set(photo.on ? 'off' : last); toast(photo.on ? 'Realistic picture: on' : 'Realistic picture: off', 'info', 1600); });
}
