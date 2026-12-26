// The outfits of the person you are, as small pictures on the Characters page.
import { choices, KINDS, OUTFITS } from './list.js';
import { mixId, offers, SLOTS, startMix } from './mix.js';
import { rememberOutfit } from './wardrobe.js';

/** root: an element to fill. person: () => who it is for, now: () => what they wear, pick(id): puts it on and says whether it worked */
export class Rack {
  constructor(root, { person, now, pick }) { Object.assign(this, { root, person, now, pick }); root.classList.add('wear-pick'); root.role = 'group'; root.ariaLabel = 'Outfit'; this.want = ''; this.busy = false; this.who = null; this.show(); }
  fill(who) {
    this.who = who; this.root.dataset.of = who; const all = choices(who); this.root.style.setProperty('--of', all.length); const button = ({ id, name }) => { const b = document.createElement('button'), n = document.createElement('b'); b.type = 'button'; b.dataset.outfit = id; b.style.setProperty('--n', all.findIndex((o) => o.id === id)); n.textContent = name; b.append(document.createElement('i'), n); b.onclick = () => { b.blur(); this.choose(id); }; return b; };
    this.root.replaceChildren(this.mixer(who, all), ...Object.entries(KINDS).flatMap(([kind, title]) => { const l = all.filter((o) => o.kind === kind); if (!l.length) return []; const h = document.createElement('h4'); h.textContent = title; return [h, ...l.map(button)]; }));
  }
  /** Tops, bottoms, shoes, ties and bags on their own. */
  mixer(who, all) {
    const box = document.createElement('details'), title = document.createElement('summary'), tabs = document.createElement('div'), grid = document.createElement('div'); box.className = 'mixer'; title.textContent = 'Mix and match'; tabs.className = 'mix-tabs'; grid.className = 'mix-grid'; tabs.setAttribute('role', 'tablist'); box.append(title, tabs, grid); this.slot = 'top';
    const open = (slot) => { this.slot = slot; for (const b of tabs.children) { const on = b.dataset.slot === slot; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); } grid.dataset.slot = slot; const l = offers(OUTFITS[who] ?? [], slot), item = (id, name) => { const b = document.createElement('button'), n = document.createElement('b'); b.type = 'button'; b.dataset.piece = id; n.textContent = name; b.style.setProperty('--n', all.findIndex((o) => o.id === id)); b.append(document.createElement('i'), n); b.title = name; b.onclick = () => { b.blur(); this.swap(this.slot, id); }; return b; }; grid.replaceChildren(...(slot === 'tie' || slot === 'bag' ? [item('', 'None')] : []), ...l.map((o) => item(o.id, o.name))); this.mark(); };
    for (const [slot, name] of Object.entries(SLOTS)) { if (!offers(OUTFITS[who] ?? [], slot).length) continue; const b = document.createElement('button'); b.type = 'button'; b.dataset.slot = slot; b.setAttribute('role', 'tab'); b.textContent = name; b.onclick = () => { b.blur(); open(slot); }; tabs.append(b); } this.open = open; open('top'); return box;
  }
  /** One piece out of another outfit. */
  swap(slot, id) { const l = OUTFITS[this.who] ?? [], m = startMix(l, this.want); m[slot] = id; this.choose(mixId(l, m)); }
  mark() { const l = OUTFITS[this.who] ?? []; if (!l.length) return; const m = startMix(l, this.want), own = !this.want || l.find((o) => o.id === this.want)?.dye; for (const b of this.root.querySelectorAll('[data-piece]')) { const on = !own && (m[this.slot] || '') === b.dataset.piece; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); } }
  /** The last thing that was clicked wins; what is still being got out is finished first. */
  async choose(id) {
    this.want = id; const late = this.busy; this.busy = true; this.show(); if (late) return;
    try { while (this.person() && this.now() !== this.want) { const w = this.want, who = this.person(); if (!await this.pick(w)) { this.want = this.now(); break; } rememberOutfit(who, w); if (this.person() !== who) { this.want = this.now(); break; } } } finally { this.busy = false; this.show(); }
  }
  show(fresh = false) { const who = this.person(); this.root.classList.toggle('hidden', !who); if (!who) return; if (fresh || !this.busy) this.want = this.now(); if (who !== this.who) this.fill(who); this.root.classList.toggle('busy', this.busy); this.mark(); for (const b of this.root.querySelectorAll('[data-outfit]')) { const on = b.dataset.outfit === this.want; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); } }
}
