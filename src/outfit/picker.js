// The outfits of the person you are, as small pictures on the Characters page.
import { choices } from './list.js';
import { rememberOutfit } from './wardrobe.js';

/** root: an element to fill. person: () => who it is for, now: () => what they wear, pick(id): puts it on and says whether it worked */
export class Rack {
  constructor(root, { person, now, pick }) { Object.assign(this, { root, person, now, pick }); root.classList.add('wear-pick'); root.role = 'group'; root.ariaLabel = 'Outfit'; this.want = ''; this.busy = false; this.who = null; this.show(); }
  fill(who) {
    this.who = who; this.root.dataset.of = who; this.root.replaceChildren(...choices(who).map(({ id, name }, i) => { const b = document.createElement('button'), n = document.createElement('b'); b.type = 'button'; b.dataset.outfit = id; b.style.setProperty('--n', i); n.textContent = name; b.append(document.createElement('i'), n); b.onclick = () => { b.blur(); this.choose(id); }; return b; }));
  }
  /** The last thing that was clicked wins; what is still being got out is finished first. */
  async choose(id) {
    this.want = id; const late = this.busy; this.busy = true; this.show(); if (late) return;
    try { while (this.person() && this.now() !== this.want) { const w = this.want, who = this.person(); if (!await this.pick(w)) { this.want = this.now(); break; } rememberOutfit(who, w); if (this.person() !== who) { this.want = this.now(); break; } } } finally { this.busy = false; this.show(); }
  }
  show(fresh = false) { const who = this.person(); this.root.classList.toggle('hidden', !who); if (!who) return; if (fresh || !this.busy) this.want = this.now(); if (who !== this.who) this.fill(who); this.root.classList.toggle('busy', this.busy); for (const b of this.root.children) { const on = b.dataset.outfit === this.want; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); } }
}
