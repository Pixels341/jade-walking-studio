// Tab: who is connected, your inventory, and beside it the stash or the trunk you are standing at. Things are moved with the mouse.
import { el, overlays } from '../api/overlay.js';
import { GUNS } from '../guns/hold.js';
import { PICTURES, START_BAG, START_STASH, THINGS } from './things.js';
import { agree, lay, put, readSlots, sums, take, unpacked } from './slots.js';

const KEY = 'jade-bag-1', SIZE = 32, ROOM = 24, OWN = new Map(THINGS.map((t) => [t.id, t])), BY_GUN = new Map(THINGS.filter((t) => t.gun).map((t) => [t.gun, t.id]));

export class Bag {
  constructor(glue, store) {
    Object.assign(this, { glue, drive: glue.drive, api: glue.api, store, held: null, beside: null, stores: {}, places: [] }); for (const t of THINGS) this.api.registerItem(t);
    this.box = el(`<div id="bag" class="hidden" role="dialog" aria-label="Inventory"><section class="who"><h2>Players</h2><ul></ul></section><div class="two"><section class="mine"><header><h2>Your bag</h2><span class="cash"></span></header><div class="grid"></div><div class="kit"></div></section><section class="other"><header><h2></h2><button type="button" class="all">Take everything</button></header><div class="grid"></div></section></div><footer><b></b><span><kbd>Click</kbd> pick up and put down</span><span><kbd>Right click</kbd> use</span><span class="far"><kbd>Shift</kbd> + <kbd>Click</kbd> to the other side</span><span><kbd>Tab</kbd> close</span></footer><div class="held"></div></div>`); document.body.append(this.box);
    this.hand = this.box.querySelector('.held'); this.box.querySelector('.all').onclick = (e) => { e.currentTarget.blur(); this.everything(); };
    this.load(); this.api.onEvent('itemChanged', () => { if (!this.busy) this.fit(); }); overlays.keys.set('Tab', () => this.tab()); this.mouse();
  }
  // ---------------------------------------------------------------- what is where
  most(id) { return Math.max(1, this.api.items.get(id)?.stack ?? 99); }
  load() {
    let o = null; try { o = JSON.parse(this.store?.getItem(KEY) ?? 'null'); } catch { /* nothing there */ } const save = this.api.save.items;
    Object.assign(this, unpacked(o, save, START_BAG, [...BY_GUN.values()], SIZE, ROOM)); agree(this.slots, save, (id) => this.most(id)); this.keep(); this.api.keep();   // both, or the next start finds a bag without counts
  }
  keep() { try { this.store?.setItem(KEY, JSON.stringify({ v: 2, slots: this.slots, stores: this.stores })); } catch { /* storage is off: it lasts until the page is closed */ } }
  /** The game gave or took something. */
  fit() { const want = { ...this.api.save.items }; if (this.held) want[this.held[0]] = (want[this.held[0]] ?? 0) - this.held[1]; agree(this.slots, want, (id) => this.most(id)); this.keep(); this.draw(); }
  /** Something was moved here: the game hears what you carry now. */
  tell() {
    const now = sums(this.slots, this.held ? [this.held] : []), { save } = this.api, was = save.items; save.items = now; this.api.keep(); this.keep(); this.busy = true; for (const id of new Set([...Object.keys(was), ...Object.keys(now)])) if (was[id] !== now[id]) this.api.emit('itemChanged', { id, count: now[id] ?? 0, change: (now[id] ?? 0) - (was[id] ?? 0) }); this.busy = false;
    const gun = this.drive.armed?.gun, id = BY_GUN.get(gun); if (id && !this.count(id) && !this.drive.play.mode) this.drive.armed.stow(); this.draw();
  }
  count(id) { return this.api.countItem(id); }
  set(id, n) { this.api.giveItem(id, n - this.count(id)); }
  room(id) { return (this.stores[id] ??= readSlots(id === 'stash-park' ? START_STASH : [], ROOM)); }
  /** Whether you have this weapon with you; otherwise where it is. In a race or a battle the game decides. */
  has(gun) { const id = BY_GUN.get(gun); return !id || this.count(id) > 0; }
  whereIs(gun) { const id = BY_GUN.get(gun), at = Object.entries(this.stores).find(([, l]) => l.some((s) => s?.[0] === id)); return `The ${OWN.get(id).name.toLowerCase()} is not in your bag.${at ? ` It is in ${this.nameOf(at[0])}.` : ' The admin menu gives you a new one.'}`; }
  /** A weapon from the admin menu or a script. */
  ensure(gun) { const id = BY_GUN.get(gun); if (id && !this.count(id)) this.api.giveItem(id, 1); }
  nameOf(id) { return this.glue.stashes.names[id] ?? (id.startsWith('trunk-') ? `the trunk of the ${this.glue.vehicleName(id.slice(6))}` : 'a stash'); }
  /** The stash or the trunk in reach: { id, name }. */
  near() {
    const d = this.drive; if (!this.glue.here || d.state !== 'foot' || d.play.mode || d.loading) return null; const p = d.walk.root.position; let best = null, least = 1e9; const look = (id, x, z, r) => { const far = Math.hypot(x - p.x, z - p.z); if (far < r && far < least) { least = far; best = id; } };
    for (const s of this.glue.stashes.list) look(s.id, s.x, s.z, 2.1); for (const [c, spec] of this.glue.vehicles()) if (!spec.saddle && !spec.copter && !c.gone && !(c.lift > .05) && Math.hypot(c.x - p.x, c.z - p.z) < 6) { const [x, z] = c.at(0, -spec.half[1] - .55); look('trunk-' + spec.id, x, z, 1.35); }
    return best;
  }
  open(id) { this.beside = id; overlays.show(this); }
  tab() { if (overlays.open.includes(this)) { overlays.shut(this); return true; } if (overlays.open.length || (!this.drive.active && document.activeElement && document.activeElement !== document.body)) return false; this.drive.use.menu.close(); this.beside = this.near(); overlays.show(this); return true; }
  shown() { this.drive.sound.wake(); this.drive.sound.once?.('cloth', undefined, .35); this.beside = this.near() ?? null; this.drive.gates?.peek(this.beside); this.draw(); this.who(true); }
  /** Nothing is ever lost: what is still held goes back into the bag. */
  hidden() { if (this.held) { const [id, n] = this.held; this.held = null; put(this.slots, id, n, this.most(id), true); this.tell(); } this.beside = null; this.drive.gates?.peek(null); this.note(null); }
  key(e) { if (e.code === 'Tab') { overlays.shut(this); return true; } return false; }

  // ---------------------------------------------------------------- the mouse
  mouse() {
    const at = (e) => e.target.closest?.('.slot'), list = (s) => (s.dataset.side === 'other' ? this.room(this.beside) : this.slots); this.box.addEventListener('contextmenu', (e) => e.preventDefault()); let down = null;
    this.box.addEventListener('pointerdown', (e) => {
      const s = at(e); this.follow(e); if (!s) return; e.preventDefault(); const L = list(s), i = Number(s.dataset.i), it = L[i]; down = null;
      if (e.button === 2) { if (this.held) { this.held = lay(L, i, this.held, this.most(this.held[0]), true); this.tell(); } else if (it) this.use(L, i, s.dataset.side); return; } if (e.button !== 0) return;
      if (this.held) { this.held = lay(L, i, this.held, this.most(this.held[0])); this.click(); this.tell(); } else if (it && e.shiftKey) this.across(L, i, s.dataset.side); else if (it) { this.held = it; L[i] = null; down = { s, x: e.clientX, y: e.clientY }; this.click(); this.tell(); }
    });
    addEventListener('pointermove', (e) => { if (this.held) this.follow(e); });
    // dragged: letting go over another slot puts it there. A click without moving keeps it in the hand until the next click.
    addEventListener('pointerup', (e) => { if (!down || !this.held) { down = null; return; } const far = Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8, s = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#bag .slot'), from = down; down = null; if (!far) return; const to = s ?? (from.s.isConnected ? from.s : null); if (!to) return; const L = list(to), i = Number(to.dataset.i); this.held = lay(L, i, this.held, this.most(this.held[0])); if (this.held && s) { const L2 = list(from.s), j = Number(from.s.dataset.i); if (!L2[j]) { L2[j] = this.held; this.held = null; } } this.click(); this.tell(); });
    this.box.addEventListener('pointerover', (e) => { const s = at(e); this.note(s ? list(s)[Number(s.dataset.i)] : null); });
    // with the keyboard: Enter picks up and puts down
    this.box.addEventListener('click', (e) => { const s = at(e); if (!s || e.detail !== 0) return; const L = list(s), i = Number(s.dataset.i); if (this.held) this.held = lay(L, i, this.held, this.most(this.held[0])); else if (L[i]) { this.held = L[i]; L[i] = null; } this.tell(); });
  }
  click() { this.drive.sound.once?.('click'); }
  follow(e) { this.hand.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; }
  /** To the other side: onto the same things first, then into a free slot. */
  across(L, i, side) { const [id, n] = L[i]; if (!this.beside) { const M = this.slots, j = i < 8 ? M.findIndex((s, k) => k >= 8 && !s) : M.findIndex((s, k) => k < 8 && !s); if (j >= 0) { M[j] = L[i]; L[i] = null; } } else { const left = put(side === 'other' ? this.slots : this.room(this.beside), id, n, this.most(id)); if (left) { L[i] = [id, left]; this.api.game.toast(side === 'other' ? 'Your bag is full.' : 'There is no room left in there.', 'info', 2500); } else L[i] = null; } this.click(); this.tell(); }
  everything() { if (!this.beside) return; const L = this.room(this.beside); L.forEach((s, i) => { if (!s) return; const left = put(this.slots, s[0], s[1], this.most(s[0])); L[i] = left ? [s[0], left] : null; }); if (L.some(Boolean)) this.api.game.toast('Your bag is full.', 'info', 2500); this.click(); this.tell(); }
  /** Right click: what it is for. */
  use(L, i, side) {
    const [id] = L[i], t = OWN.get(id), d = this.drive, { armed } = d, no = (text) => { this.api.game.toast(text, 'info', 2600); }; if (d.play.mode) return no('Not while a game is running. There you use what you find.'); if (side === 'other') return this.across(L, i, side); if (armed.down) return;
    if (t?.gun) { overlays.shut(this); armed.take(armed.gun === t.gun ? null : t.gun); return; } if (id === 'claymore') { overlays.shut(this); armed.mines.key(); return; }
    if (t?.heal) { if (armed.health >= 100) return no('You are at full health.'); armed.health = Math.min(100, armed.health + t.heal); armed.tellLife(); d.sound.once?.('pickup', undefined, .6); }
    else if (id === 'towel') { if (!d.dirt?.isDirty) return no('You are clean already.'); d.dirt.wash(); d.walk.load = 0; d.net?.tellOther({ t: 'wash', only: 'me' }); d.refresh(); d.sound.once?.('cloth', undefined, .6); this.draw(); return; }
    else { const it = this.api.items.get(id); if (typeof it?.onUse !== 'function') return no(`${it?.name ?? id}: there is nothing to do with it by itself.`); if (this.api.guard({ f: it.onUse, by: it.by ?? 'script' }, this.api.game.player()) === false) return; }
    const s = L[i]; if (s && s[0] === id) { s[1]--; if (!s[1]) L[i] = null; } this.tell();
  }

  // ---------------------------------------------------------------- what it looks like
  picture(id) { return PICTURES[id] ?? `<b class="letters">${this.name(id).slice(0, 2).replace(/[^\p{L}\p{N}]/gu, '')}</b>`; }
  name(id) { return this.api.items.get(id)?.name ?? id; }
  slot(s, i, side) { const b = document.createElement('button'); b.type = 'button'; b.className = 'slot' + (s ? ' full' : ''); b.dataset.i = i; b.dataset.side = side; if (s) { b.innerHTML = this.picture(s[0]); if (s[1] > 1) { const n = document.createElement('i'); n.textContent = s[1] > 9999 ? Math.floor(s[1] / 1000) + 'k' : s[1]; b.append(n); } b.setAttribute('aria-label', `${this.name(s[0])}, ${s[1]}`); } else b.setAttribute('aria-label', 'Empty'); return b; }
  note(s) { const t = s && OWN.get(s[0]); this.box.querySelector('footer b').textContent = s ? this.name(s[0]) + (t?.note ? `: ${t.note}` : '') : ''; }
  draw() {
    if (!overlays.open.includes(this)) return; const q = (s) => this.box.querySelector(s), game = this.drive.play.mode; this.box.classList.toggle('in-game', !!game); while (this.slots.length > SIZE && !this.slots.at(-1)) this.slots.pop(); while (this.slots.length % 8) this.slots.push(null);
    q('.mine h2').textContent = game ? `Your bag (${game.name} is running)` : 'Your bag'; q('.cash').textContent = `$${this.api.getCash().toLocaleString('en-US')}`; q('.mine .grid').replaceChildren(...this.slots.map((s, i) => this.slot(s, i, 'mine'))); q('.kit').textContent = game ? this.kit(game) : ''; const side = q('.other'); side.hidden = !this.beside; q('.far').hidden = !this.beside; this.box.classList.toggle('both', !!this.beside);
    if (this.beside) { const n = this.nameOf(this.beside).replace(/^the /, ''); q('.other h2').textContent = n[0].toUpperCase() + n.slice(1); q('.other .grid').replaceChildren(...this.room(this.beside).map((s, i) => this.slot(s, i, 'other'))); q('.all').disabled = !this.room(this.beside).some(Boolean); } this.hand.innerHTML = ''; if (this.held) { this.hand.append(...this.slot(this.held, 0, 'hand').childNodes); }
  }
  /** What you have in the battle: found there, and gone afterwards. */
  kit(m) { if (!m.bag) return 'Your own things wait here until it is over.'; const a = this.drive.armed, list = Object.keys(m.bag).filter((k) => m.bag[k] && GUNS[k]).map((k) => { const r = a.arms?.rounds?.[k], s = a.arms?.spare?.[k]; return GUNS[k].kind + (GUNS[k].of > 1 && r !== undefined ? ` (${r}${Number.isFinite(s) ? ` + ${s}` : ''})` : ''); }); if (a.mines.left) list.push(`${a.mines.left} claymore${a.mines.left > 1 ? 's' : ''}`); if (a.shield > 0) list.push(`armor ${Math.round(a.shield)}`); return `Found so far: ${list.join(', ') || 'nothing'}. Your own things wait here until it is over.`; }
  /** Everybody who is connected, and how long a message there and back takes. */
  who(now) {
    const d = this.drive, link = d.net, on = link?.state === 'open' && d.two === 'on', me = d.who, rows = [[`You${me ? ` (${me})` : ''}`, link ? (link.role === 'host' ? 'Created the game' : 'Joined') : 'Playing alone', null, true]]; if (on) rows.push([d.other, link.role === 'host' ? 'Joined' : 'Created the game', link.ping ?? NaN]);
    const key = JSON.stringify(rows) + link?.state; if (!now && key === this.told) return; this.told = key; const list = this.box.querySelector('.who ul'); list.textContent = ''; for (const [name, about, ping, mine] of rows) { const li = el('<li><b></b><span></span><em><i></i><i></i><i></i><i></i><u></u></em></li>'); li.querySelector('b').textContent = name; li.querySelector('span').textContent = about; const e = li.querySelector('em'); if (mine) e.textContent = 'This computer'; else { const known = Number.isFinite(ping); e.className = !known ? 'p0' : ping < 60 ? 'p4' : ping < 120 ? 'p3' : ping < 220 ? 'p2' : 'p1'; e.querySelector('u').textContent = known ? `${ping} ms` : 'measuring'; } list.append(li); }
    if (!on) { const li = el('<li class="none"></li>'); li.textContent = link ? (link.role === 'host' && link.code && d.two === 'waiting' ? `Waiting for the second player. Your code: ${link.code}` : 'Connecting…') : 'Nobody else is connected. Esc, then Two players.'; list.append(li); }
  }
  update(dt) { if (!overlays.open.includes(this) || (this.due = (this.due ?? 0) - dt) > 0) return; this.due = .25; this.who(); const at = this.near(); if (at !== this.beside) { this.beside = at; this.draw(); } }
}
