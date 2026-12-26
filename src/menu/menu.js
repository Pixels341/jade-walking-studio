// The menu at the right: a start page with big buttons, and one page behind each of them. In the room it is always there; outside it is the admin menu, which F4 opens and closes.
import { photoMenu } from '../photo/menu.js';
import { carById } from '../drive/cars.js';
import { PLACES } from '../drive/places.js';
import { GUNS } from '../guns/hold.js';
import { GAMES, MODES } from '../play/play.js';
import { overlays } from '../api/overlay.js';
import { KEYS } from './keys.js';
import { Pause } from './pause.js';
import { full } from './full.js';

const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONS = {
  cars: '<path d="M3 16v-3.2l2.2-.8 2-4.2c.3-.5.8-.8 1.4-.8h6.6c.6 0 1.1.3 1.4.8l2 4.2 2.4.8V16h-2"/><path d="M9.4 16h5.2M5.4 12h13"/><circle cx="7.2" cy="16.4" r="2"/><circle cx="16.8" cy="16.4" r="2"/>',
  games: '<path d="M5 21V4"/><path d="M5 5c4-2.4 8 2.2 14 0v9c-6 2.2-10-2.4-14 0"/><path d="M12 5v9.6M5 9.6c4-2.4 8 2.2 14 0"/>',
  two: '<circle cx="8" cy="8" r="3"/><circle cx="16.6" cy="9" r="2.4"/><path d="M2.6 19c.4-3.6 2.5-5.6 5.4-5.6s5 2 5.4 5.6M15.4 13.8c3.4-.5 5.6 1.500 6 4.800"/>',
  places: '<path d="M12 21c4.200-4.600 6.300-8 6.300-10.700A6.300 6.300 0 0 0 5.700 10.300C5.700 13 7.800 16.400 12 21z"/><circle cx="12" cy="10.200" r="2.300"/>',
  map: '<path d="M3 6.500l6-2.500 6 2.500 6-2.500v13.500l-6 2.500-6-2.500-6 2.500z"/><path d="M9 4v13.500M15 6.500V20"/>',
  people: '<circle cx="12" cy="8" r="3.600"/><path d="M5 20c.5-4.300 3.200-6.600 7-6.600s6.500 2.300 7 6.600"/>',
  shop: '<path d="M14.500 4.500l5 5-8.200 6.200-3-3z"/><path d="M8.300 12.700c-2.600.2-3 2-3.300 3.800-.2 1.300-.9 2.100-2 2.700 2.900 1 7.300.6 8.300-3.500"/>',
  guns: '<circle cx="12" cy="12" r="6.500"/><path d="M12 2.500v5M12 16.500v5M2.500 12h5M16.500 12h5"/>',
  keys: '<rect x="2.500" y="6.500" width="19" height="11.500" rx="2.200"/><path d="M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01M7.500 14.500h9"/>',
  webcam: '<rect x="3" y="7" width="12.500" height="10.500" rx="2.200"/><path d="M15.500 11l5.500-3v8.500l-5.500-3"/>',
  tools: '<path d="M14.5 6.5a4 4 0 0 0-5.300 4.900L3.500 17.100l3.400 3.400 5.700-5.700a4 4 0 0 0 4.900-5.300l-2.600 2.600-2.500-.5-.5-2.500z"/>',
  spawn: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>',
  settings: '<path d="M4 7h9M17.500 7H20M4 12h2.500M11 12h9M4 17h8M16.500 17H20"/><circle cx="15.200" cy="7" r="2.100"/><circle cx="8.700" cy="12" r="2.100"/><circle cx="14.200" cy="17" r="2.100"/>',
};
const TILES = [['cars', 'Vehicles'], ['games', 'Games'], ['two', 'Two players'], ['map', 'Map'], ['places', 'Places and times'], ['people', 'Characters'], ['shop', 'Paint shop'], ['guns', 'Weapons'], ['spawn', 'Spawn'], ['tools', 'Admin tools'], ['keys', 'Controls'], ['webcam', 'Webcam'], ['settings', 'Settings']];
const typing = (e) => e.altKey || e.metaKey || e.ctrlKey || e.target?.isContentEditable || e.target?.matches?.('input:not([type=range]):not([type=checkbox]):not([type=color]),textarea,select');

export class SideMenu {
  constructor(drive) {
    this.drive = drive; const box = this.box = document.getElementById('panel'), q = this.q = (s) => box.querySelector(s); this.scroll = q('.scroll'); this.title = q('#menu-title'); this.brand = this.title.innerHTML; this.opener = document.getElementById('menu-open'); this.look = document.getElementById('look-hint'); this.page = 'home'; this.was = 'off'; this.tab = null;
    for (const [id, name] of TILES) { const b = el(`<button data-go="${id}">${icon(ICONS[id])}<b>${name}</b><i></i></button>`); b.onclick = () => { b.blur(); if (id === 'shop') { this.away(); drive.garage.go(); } else if (id === 'map') drive.atlas.show(); else this.go(id); }; q('#tiles').append(b); }
    q('#menu-back').onclick = () => this.go('home'); q('#menu-close').onclick = () => this.close(); this.opener.onclick = () => { this.opener.blur(); this.open(); }; q('#now-quit').onclick = (e) => { e.currentTarget.blur(); this.away(); drive.play.quit(); };
    for (const b of box.querySelectorAll('[data-do]')) b.onclick = () => { b.blur(); this.go('games'); this.unfold(b.dataset.do); };
    this.buildGames(); this.buildKeys(); this.go('home');
    this.pause = drive.pause = new Pause(drive); photoMenu(drive.stage.photo, q('#photo'), (...m) => drive.toast(...m)); full.init(drive); overlays.keys.set('F4', () => { if (document.body.classList.contains('ui-hidden')) return; if (this.pause.on) overlays.shut(this.pause); if (drive.active && !this.shut) this.close(); else this.open('home'); });
    // Esc: closes this menu, otherwise it is the pause
    addEventListener('keydown', (e) => { if (e.key !== 'Escape' || typing(e) || !drive.active || e.repeat || drive.use.menu.on || document.body.classList.contains('ui-hidden')) return; e.preventDefault(); e.stopImmediatePropagation(); if (this.shut) this.pause.open(); else this.close(); }, true);
    // In a window Esc only lets go of the mouse, and the key itself is never heard. When the game let go of it by itself, nothing happens.
    document.addEventListener('pointerlockchange', () => { const o = drive.over; if (!o.locked) { const own = o.let || performance.now() - (o.asked ?? -1e9) < 600; /* asked for again a moment ago: the browser first says it is lost */ o.let = false; if (!own && drive.hands && !drive.loading && drive.state === 'foot' && document.hasFocus()) this.pause.open(); } this.hint(); });
  }
  get shut() { return document.body.classList.contains('menu-closed'); }
  go(page) {
    this.page = page; for (const p of this.box.querySelectorAll('[data-page]')) p.hidden = p.dataset.page !== page; const at = this.q(`[data-page=${page}]`), home = page === 'home'; this.q('#menu-back').hidden = home; if (home && !this.drive.active) this.title.innerHTML = this.brand; else if (home) this.title.textContent = 'Admin menu'; else this.title.textContent = at.dataset.title; this.scroll.scrollTop = 0; if (page === 'tools') this.tools?.(); if (page === 'spawn') this.spawns?.(); if (page === 'keys') this.keys({ drive: 'car', ride: 'car' }[this.drive.state] ?? (this.drive.armed?.gun ? 'guns' : 'foot')); this.sync();
  }
  open(page) { this.drive.over.drop(); this.drive.walk.held.clear(); document.body.classList.remove('menu-closed'); if (page) this.go(page); this.sync(); }
  /** quiet: the mouse is already where it belongs. Only outside; in the room the menu stays. */
  close(quiet) { if (!this.drive.active) return; document.body.classList.add('menu-closed'); if (!quiet && this.pause.back()) { this.sync(); return; } if (!quiet && this.drive.over.on && this.drive.over.view && this.drive.state === 'foot') this.drive.over.grab(); this.sync(); }
  /** Something was chosen: out of the way, ready for the next time. */
  away() { this.pause.end(); this.go('home'); this.close(); }
  /** Out of the way without a word, because the game goes on. */
  aside() { if (this.drive.active && !this.shut) { this.pause.end(); this.close(true); } }
  /** Whenever something changed: closes when you go outside, opens again in the room, and keeps the words on the buttons right. */
  sync() {
    const d = this.drive, s = d.state, out = d.active; if (out !== (this.was !== 'off')) { this.was = s; if (out) { this.go('home'); this.close(); } else { document.body.classList.remove('menu-closed'); this.go('home'); } return; } this.was = s;
    const put = (id, text, on) => { const b = this.q(`[data-go=${id}]`); b.querySelector('i').textContent = text; b.classList.toggle('lit', !!on); }, gun = d.armed?.gun, game = d.play?.mode, where = out ? PLACES.find((p) => p.id === (d.world?.era ?? 'now')) : null;
    put('cars', carById(d.model)?.name ?? ''); put('games', game ? 'Playing now' : 'Race or battle', game); put('two', { none: 'Over the internet', typing: 'Type the code', opening: 'Connecting', waiting: d.net ? `Your code: ${d.net.code ?? ''}` : 'Waiting', joining: 'Connecting', on: `With ${d.other}` }[d.two] ?? '', d.two === 'on'); put('places', where ? where.name : 'Travel in time'); put('map', 'The whole country'); put('people', d.stage.avatar?.person ? d.who : 'Jade, D or Pixels'); put('shop', 'Colors and designs'); put('guns', gun ? GUNS[gun].name : 'Put away', gun); put('keys', 'Which key does what'); put('webcam', document.body.classList.contains('cam-on') ? 'On' : 'Off', document.body.classList.contains('cam-on')); put('settings', 'Sound, room, face'); put('spawn', 'Vehicles and props'); put('tools', 'Health, places, scripts'); for (const id of ['spawn', 'tools']) this.q(`[data-go=${id}]`).style.display = out ? '' : 'none';
    this.q('[data-go=shop]').disabled = this.q('#drive-shop').disabled; this.q('#now-quit').style.display = game ? '' : 'none'; this.q('#menu-close').style.display = out ? '' : 'none'; this.q('#hide-ui').style.display = out ? 'none' : ''; this.q('#two-do').style.display = d.two === 'on' ? '' : 'none'; this.opener.classList.toggle('hidden', !this.shut || !out || !!d.garage?.on); this.games(); this.hint();
  }
  /** On foot the mouse has to be caught by a click first. */
  hint() { const d = this.drive, o = d.over, on = d.active && d.hands && d.state === 'foot' && !d.loading && o.on && !!o.view && !o.locked && !o.open && !d.use.menu.on && !d.visit?.inside; if (on !== this.hinted) { this.hinted = on; this.look.classList.toggle('hidden', !on); } }

  // ---------------------------------------------------------------- games
  buildGames() {
    const list = this.q('#games-list'); this.cards = {}; for (const g of [...GAMES, { id: 'range', name: 'Shooting range', about: 'Targets and a counter, as long as you like' }]) {
      const c = this.cards[g.id] = el(`<div class="game" data-game="${g.id}"><button class="pic"><b>${g.name}</b><i>${g.about}</i></button><div class="set"></div></div>`); list.append(c); c.querySelector('.pic').onclick = (e) => { e.currentTarget.blur(); if (g.id === 'range') { this.away(); this.drive.armed.toRange(); } else this.unfold(this.unfolded === g.id ? null : g.id); };
    }
  }
  /** Shows what can be chosen for one game. */
  unfold(id) {
    this.unfolded = id; for (const [k, c] of Object.entries(this.cards)) { const box = c.querySelector('.set'); c.classList.toggle('open', k === id); box.textContent = ''; if (k !== id) continue; const o = MODES[id].choices(this.drive);
      if (o.text) box.append(el('<p class="hint"></p>')), box.lastChild.textContent = o.text;
      for (const [key, name, values] of o.groups) { const r = el(`<div class="pick"><span>${name}</span><div class="chips"></div></div>`); for (const [v, text] of values) { const b = el('<button type="button"></button>'); b.textContent = text; const mark = () => { for (const x of r.querySelectorAll('button')) { const on = x === b; x.classList.toggle('active', on); x.setAttribute('aria-pressed', on); } }; if (o.now[key] === v) queueMicrotask(mark); b.onclick = () => { b.blur(); o.now[key] = v; o.save(); mark(); }; r.lastChild.append(b); } box.append(r); }
      if (o.extra) { const x = el('<button type="button" class="extra"></button>'); x.textContent = o.extra.text; x.onclick = () => { x.blur(); o.extra.go(); }; box.append(x); }
      const start = el('<button type="button" class="primary big start"></button>'); start.textContent = o.start; start.onclick = () => { start.blur(); this.away(); this.drive.play.now(id, o.rules()); }; box.append(start);
    } this.games(); if (id) requestAnimationFrame(() => this.cards[id].scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  }
  games() {
    if (this.page !== 'games') return; const d = this.drive, m = d.play.mode, busy = d.loading || !!d.play.setting; this.q('#games-lead').textContent = m ? `${m.name} is running. Stop it first to play something else.` : d.remote ? `You play with ${d.other}. The computer can join in.` : 'Play against the computer, or connect a second player first.';
    for (const [id, c] of Object.entries(this.cards)) for (const b of c.querySelectorAll('.pic,.start')) b.disabled = busy || !!m || (id === 'range' && !['off', 'foot'].includes(d.state));
  }

  // ---------------------------------------------------------------- what the keys do
  buildKeys() { const tabs = this.q('#keys-tabs'); for (const k of KEYS) { const b = el(`<button role="tab" data-keys="${k.id}">${k.name}</button>`); b.onclick = () => { b.blur(); this.keys(k.id); }; tabs.append(b); } }
  keys(id) { this.tab = id; for (const b of this.q('#keys-tabs').children) { const on = b.dataset.keys === id; b.classList.toggle('active', on); b.setAttribute('aria-selected', on); } const list = this.q('#keys-list'); list.textContent = ''; for (const [name, rows] of KEYS.find((k) => k.id === id).parts) { list.append(el(`<h4>${name}</h4>`), el(`<dl>${rows.map(([k, w]) => `<div><dt>${k.split(' ').map((x) => (x === '+' || x === 'or' ? `<i>${x}</i>` : `<kbd>${x.replaceAll('_', ' ')}</kbd>`)).join('')}</dt><dd>${w}</dd></div>`).join('')}</dl>`)); } }
}
