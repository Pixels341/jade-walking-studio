// The tools page of the admin menu (F4). Scripts put their own buttons, switches and sliders into it.
import { el } from './overlay.js';

export class Admin {
  constructor(api, menu) { this.api = api; this.menu = menu; this.page = menu.q('[data-page=tools]'); this.page.append(el('<p class="lead"></p>'), el('<div class="groups" id="admin"></div>')); menu.tools = () => this.build(); }
  changed() { if (this.menu.page === 'tools') this.build(); }
  build() {
    const { api } = this, box = this.page.querySelector('.groups'), groups = new Map(), may = api.game.isAdmin(); box.textContent = ''; this.live = []; this.page.querySelector('.lead').textContent = may ? 'For trying things out. Not while a race or a battle is running.' : 'The one who created the game can use these. They open for you at a criminal rating of 10,000.'; if (!may) return;
    for (const a of api.admin.values()) { if (!groups.has(a.group)) { const s = el('<section><h3></h3><div></div></section>'); s.querySelector('h3').textContent = a.group; box.append(s); groups.set(a.group, s.querySelector('div')); } groups.get(a.group).append(this.row(a)); }
  }
  /** Whether it may be used now: nothing here may decide a race or a battle. */
  ok(a) { if (!this.api.game.isAdmin()) return false; if (this.api.game.playing() && !a.always) { this.api.game.toast('Not while a game is running.', 'info'); return false; } return true; }
  row(a) {
    const { api } = this; if (a.kind === 'button') { const b = document.createElement('button'); b.type = 'button'; b.textContent = a.label; b.onclick = () => { b.blur(); if (this.ok(a)) api.guard(a.run, api.game.player()); this.refresh(); }; return b; }
    const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span'); s.textContent = a.label; if (a.kind === 'toggle') { l.className = 'switch'; i.type = 'checkbox'; const read = () => { i.checked = !!api.guard(a.read); }; read(); this.live.push(read); i.onchange = () => { if (this.ok(a)) api.guard(a.run, i.checked); i.blur(); read(); }; l.append(i, s); return l; }
    l.className = 'slide'; const o = document.createElement('output'); i.type = 'range'; i.min = a.min; i.max = a.max; i.step = a.step; const show = () => { o.textContent = Number(i.value).toFixed(a.step < 1 ? 2 : 0); }, read = () => { if (document.activeElement !== i) i.value = api.guard(a.read) ?? 0; show(); }; read(); this.live.push(read); i.oninput = () => { if (this.ok(a)) api.guard(a.run, Number(i.value)); show(); }; i.onchange = () => i.blur(); s.append(o); l.append(s, i); return l;
  }
  refresh() { for (const f of this.live ?? []) f(); }
}
