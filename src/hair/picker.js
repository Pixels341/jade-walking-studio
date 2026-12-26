// The hairstyles as small pictures and the colours as dots: on the Characters page and in the barber shop.
import { ALL, lastHair, rememberHair, sameHair } from './salon.js';
import { SHADES } from './styles.js';

/** root: an element to fill. person: () => who it is for, now: () => { style, color } they wear, pick(hair): puts it on and says whether it worked */
export class Picker {
  constructor(root, { person, now, pick }) {
    Object.assign(this, { root, person, now, pick }); root.classList.add('hair-pick'); this.styles = document.createElement('div'); this.styles.className = 'styles'; this.styles.role = 'group'; this.styles.ariaLabel = 'Hairstyle'; const title = document.createElement('p'); title.className = 'lead'; title.innerHTML = 'Hair color <span></span>'; this.word = title.querySelector('span'); this.dots = document.createElement('div'); this.dots.className = 'dots'; this.dots.role = 'group'; this.dots.ariaLabel = 'Hair color';
    ALL.forEach(({ id, name }, i) => { const b = document.createElement('button'), n = document.createElement('b'); b.type = 'button'; b.dataset.hair = id; b.style.setProperty('--n', i); n.textContent = name; b.append(document.createElement('i'), n); b.onclick = () => { b.blur(); this.choose({ style: id, color: this.want.color }); }; this.styles.append(b); });
    SHADES.forEach(([name, color]) => { const b = document.createElement('button'); b.type = 'button'; b.title = name; b.ariaLabel = name; b.dataset.color = color; if (color) b.style.background = color; else b.className = 'own'; b.onclick = () => { b.blur(); this.choose({ style: this.want.style, color }); }; this.dots.append(b); });
    root.append(this.styles, title, this.dots); this.want = { style: '', color: '' }; this.busy = false; this.show();
  }
  /** The last thing that was clicked wins; what is still being made is finished first. */
  async choose(hair) {
    this.want = hair; const late = this.busy; this.busy = true; this.show(); if (late) return;
    try { while (this.person() && !sameHair(this.now(), this.want)) { const w = this.want, who = this.person(); if (!await this.pick(w)) { this.want = this.now(); break; } rememberHair(who, w); if (this.person() !== who) { this.want = this.now(); break; } } } finally { this.busy = false; this.show(); }
  }
  show(fresh = false) {
    const who = this.person(); this.root.classList.toggle('hidden', !who); if (!who) return; if (fresh || !this.busy) this.want = { ...this.now() }; this.root.dataset.of = who; this.root.classList.toggle('busy', this.busy);
    for (const b of this.styles.children) { const on = b.dataset.hair === this.want.style; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); } for (const b of this.dots.children) { const on = b.dataset.color === this.want.color; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); if (on) this.word.textContent = b.title; }
  }
}
export { lastHair };
