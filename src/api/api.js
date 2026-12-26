// window.GameAPI: the one door through which scripts change the game. Everything a script gives is checked, and an error in a
// script is written to the console (F8) instead of stopping the game. GAME_API.md describes every function.
import { addPart } from '../drive/parts.js';

const LIMIT = 10000, KEY = 'jade-save-1', word = (s) => typeof s === 'string' && /^[a-z0-9][a-z0-9_.-]{0,39}$/i.test(s);
/** Titles of the criminal rating, one for every thousand points in either direction. */
const GOOD = ['Visitor', 'Pickpocket', 'Lookout', 'Getaway driver', 'Safecracker', 'Fixer', 'Smuggler', 'Captain', 'Crime lord', 'Kingpin', 'Criminal mastermind'], BAD = ['Visitor', 'Button masher', 'Shortcut taker', 'Coin duplicator', 'Wall walker', 'Code breaker', 'Rule bender', 'Glitch in the crowd', 'Known cheater', 'Feathered menace', 'Chicken'];
export const titleOf = (rating) => { const n = Math.min(10, Math.floor(Math.abs(rating) / 1000)); return (rating < 0 ? BAD : GOOD)[n]; };
export const stateOf = (rating) => (rating <= -LIMIT ? 'CHICKEN' : rating >= LIMIT ? 'ANGEL_ADMIN' : 'NORMAL');
/** A command line taken apart: '/give iron 5' is ['give', ['iron', '5'], 'iron 5']. Words in "quotation marks" stay together. */
export function parse(line) { const m = /^\/?(\S+)\s*([\s\S]*)$/.exec(line.trim()); if (!m) return null; return [m[1].toLowerCase(), [...m[2].matchAll(/"([^"]*)"|(\S+)/g)].map((q) => q[1] ?? q[2]), m[2].trim()]; }
/** What may travel to the other player: plain data that is not too long. */
export function sendable(data) { try { const s = JSON.stringify(data ?? null); return s && s.length <= 4000 ? JSON.parse(s) : undefined; } catch { return undefined; } }

export class GameAPI {
  /** game: what the app itself provides (see glue.js). store: where things are remembered. */
  constructor(game, store) {
    this.version = 1; this.game = game; this.store = store; this.scripts = []; this.hooks = { start: [], tick: [], key: [], event: [] }; this.commands = new Map(); this.cheats = new Map(); this.items = new Map(); this.scorecards = new Map(); this.recipes = []; this.missions = new Map(); this.markers = new Map(); this.blips = new Map(); this.interactables = new Map(); this.worldButtons = new Map(); this.admin = new Map(); this.panels = new Map(); this.lists = new Map(); this.log = []; this.started = false; this.current = null; this.faults = new Map(); this.sent = []; this.load();
    this.registerItem({ id: 'iron', name: 'Iron', kind: 'mats', stack: 999 }); this.registerItem({ id: 'gold', name: 'Gold', kind: 'mats', stack: 9999 }); this.registerScorecard({ id: 'criminal', name: 'Criminal rating', title: titleOf });
    this.registerCommand('help', (args) => this.help(args[0]), { help: 'Lists all commands, or explains one: /help give' });
  }
  // ---------------------------------------------------------------- scripts
  /** A script: { name, onStart(api), onTick(dt), onKeyDown(key, event), onEvent(name, data), onStop() }. */
  registerScript(s) {
    if (!s || typeof s !== 'object' || typeof s.name !== 'string') throw new Error('registerScript needs an object with a name.'); const it = { name: s.name.slice(0, 40), s, dead: false }; this.scripts.push(it); const by = (kind, f) => typeof f === 'function' && this.hooks[kind].push({ f: f.bind(s), by: it.name }); by('tick', s.onTick); by('key', s.onKeyDown); by('event', s.onEvent); if (typeof s.onStart === 'function') { const h = { f: s.onStart.bind(s), by: it.name }; if (this.started) this.guard(h, this); else this.hooks.start.push(h); } this.print(`Script "${it.name}" is loaded.`, 'ok'); return it.name;
  }
  /** Without a script object: the same four hooks as single functions. */
  onStart(f) { this.hook('start', f); if (this.started && typeof f === 'function') this.guard({ f, by: this.current ?? 'script' }, this); }
  onTick(f) { return this.hook('tick', f); }
  onKeyDown(f) { return this.hook('key', f); }
  /** onEvent(f) hears everything, onEvent('name', f) one kind of event, and onEvent('name', data) lets one happen. */
  onEvent(name, data) { if (typeof name === 'function') return this.hook('event', name); if (typeof data === 'function') return this.hook('event', (n, d) => { if (n === name) data(d, n); }); this.emit(name, data); return undefined; }
  hook(kind, f) { if (typeof f !== 'function') throw new Error('This needs a function.'); const h = { f, by: this.current ?? 'script' }; this.hooks[kind].push(h); return () => { this.hooks[kind] = this.hooks[kind].filter((x) => x !== h); }; }
  /** Runs something from a script. After 20 errors the same function is not called again. */
  guard(h, ...args) { if (h.off) return undefined; const was = this.current; this.current = h.by; try { return h.f(...args); } catch (e) { h.bad = (h.bad ?? 0) + 1; if (h.bad <= 3) this.print(`${h.by}: ${e?.message ?? e}`, 'error'); if (h.bad >= 20) { h.off = true; this.print(`${h.by}: switched off after too many errors.`, 'error'); } console.error(e); return undefined; } finally { this.current = was; } }
  own(f) { return { f, by: this.current ?? 'script' }; }
  emit(name, data) { for (const h of [...this.hooks.event]) this.guard(h, name, data); }
  start() { if (this.started) return; this.started = true; for (const h of this.hooks.start.splice(0)) this.guard(h, this); this.emit('gameStarted', {}); }
  tick(dt) { if (!this.started) return; for (const h of [...this.hooks.tick]) this.guard(h, dt); }
  /** True if a script used the key up: it called event.preventDefault(). */
  key(e) { for (const h of [...this.hooks.key]) this.guard(h, e.code, e); return e.defaultPrevented; }

  // ---------------------------------------------------------------- commands and cheats
  registerCommand(name, handler, { help = '', admin = false } = {}) { this.name(name); this.func(handler); this.commands.set(name.toLowerCase(), { name, help, admin, by: this.current, run: this.own(handler) }); }
  registerCheatCommand(name, { ratingPenalty = 100, handler, help = '' } = {}) { this.name(name); this.func(handler); this.cheats.set(name.toLowerCase(), { name, help, ratingPenalty: Math.abs(Number(ratingPenalty) || 0), by: this.current, run: this.own(handler) }); }
  /** Runs what somebody typed. Gives false if there is no such command. */
  run(line) {
    const p = parse(line); if (!p) return false; const [name, args, rest] = p, c = this.commands.get(name); if (c) { const r = this.guard(c.run, args, rest); if (typeof r === 'string') this.print(r); return true; }
    const k = this.cheats.get(name); if (k) { const r = this.guard(k.run, args, rest); if (r === false) return true; if (typeof r === 'string') this.print(r); this.addScore('criminal', -k.ratingPenalty); this.emit('cheatUsed', { name: k.name, ratingPenalty: k.ratingPenalty }); return true; } return false;
  }
  help(name) { const one = name && (this.commands.get(name.replace(/^\//, '').toLowerCase()) ?? this.cheats.get(name.replace(/^\//, '').toLowerCase())); if (one) { this.print(`/${one.name}  ${one.help || 'No description.'}`); return; } if (name) { this.print(`There is no command /${name.replace(/^\//, '')}.`, 'error'); return; } for (const c of [...this.commands.values()].sort((a, b) => a.name.localeCompare(b.name))) this.print(`/${c.name}  ${c.help}`); }
  print(text, kind = 'info') { const line = { text: String(text).slice(0, 600), kind }; this.log.push(line); if (this.log.length > 300) this.log.shift(); this.game.printed?.(line); }

  // ---------------------------------------------------------------- things in the world
  /** Something you walk up to and use with E: { id, pos, label, onInteract(player), radius, hold, when() }. pos: [x, z], [x, y, z], { x, y, z } or a function. */
  registerInteractable(o) { this.name(o?.id); this.func(o.onInteract); this.removeInteractable(o.id); const h = this.own(o.onInteract), w = typeof o.label === 'function' ? this.own(o.label) : null, when = o.when ? this.own(o.when) : null; this.interactables.set(o.id, { ...o, take: this.game.interactable({ pos: o.pos, radius: Number(o.radius) || 1.8, hold: Number(o.hold) || 0, words: () => (when && !this.guard(when) ? null : String((w ? this.guard(w) : o.label) ?? 'Use')), go: () => this.guard(h, this.game.player()) }) }); return o.id; }
  removeInteractable(id) { this.interactables.get(id)?.take?.(); this.interactables.delete(id); }
  /** A button in the world that is pressed by looking at it and pressing E, or with a click: { id, mesh, label, onPress, reach }. */
  registerWorldButton(o) { this.name(o?.id); this.func(o.onPress); if (!o.mesh?.isObject3D) throw new Error('registerWorldButton needs a mesh.'); this.removeWorldButton(o.id); const h = this.own(o.onPress); this.worldButtons.set(o.id, { ...o, take: this.game.worldButton({ mesh: o.mesh, reach: Number(o.reach) || 2.6, words: () => String(o.label ?? 'Press'), go: () => this.guard(h, this.game.player()) }) }); return o.id; }
  removeWorldButton(id) { this.worldButtons.get(id)?.take?.(); this.worldButtons.delete(id); }
  /** A dot or a small picture on the map: { id, pos, color, label, icon, visibility: 'MAP_ONLY' | 'MINIMAP_ONLY' | 'BOTH', radius, factionId }. */
  registerBlip(o) { this.name(o?.id); const b = { visibility: 'BOTH', color: '#ffd21e', label: '', ...o, radius: Number(o.radius) || 0 }; if (!['MAP_ONLY', 'MINIMAP_ONLY', 'BOTH'].includes(b.visibility)) throw new Error('visibility is MAP_ONLY, MINIMAP_ONLY or BOTH.'); this.blips.set(o.id, b); this.game.blip?.(b); return o.id; }
  removeBlip(id) { this.blips.delete(id); }
  /** A see-through shape in the world: { id, type, shapeOrModel, pos, scale, color, opacity, radius, onEnter, onExit, onInteract, label, spin, bob, pulse }. */
  registerMarker(o) { this.name(o?.id); this.removeMarker(o.id); const f = (k) => (typeof o[k] === 'function' ? this.own(o[k]) : null), [enter, exit, use] = ['onEnter', 'onExit', 'onInteract'].map(f), m = { ...o, inside: false, enter, exit, use }; this.markers.set(o.id, m); m.show = this.game.marker({ ...o, enter: () => enter && this.guard(enter, this.game.player()), exit: () => exit && this.guard(exit, this.game.player()), use: use && (() => this.guard(use, this.game.player())) }); return { id: o.id, set: (p) => m.show.set(p), remove: () => this.removeMarker(o.id) }; }
  removeMarker(id) { this.markers.get(id)?.show?.remove(); this.markers.delete(id); }

  // ---------------------------------------------------------------- menus and panels
  /** A menu in the middle of the screen: { title, text, choices: [{ text, note, off, go }], at }. */
  openMenu(m) { const choices = (m.choices ?? []).slice(0, 9).map((c) => { const h = c.go ? this.own(c.go) : null; return { text: String(c.text ?? ''), note: c.note === undefined ? '' : String(c.note), off: !!c.off, go: () => (h ? this.guard(h, this.game.player()) : undefined) }; }); this.game.menu({ title: String(m.title ?? ''), text: m.text ? String(m.text) : '', choices, at: m.at }); }
  /** A button in the admin menu (F4): { id, label, group, onPress }. */
  registerAdminButton(o) { this.name(o?.id); this.func(o.onPress); this.admin.set(o.id, { kind: 'button', group: 'Scripts', label: o.id, ...o, run: this.own(o.onPress) }); this.game.adminChanged?.(); return o.id; }
  /** A switch in the admin menu: { id, label, group, get(), set(on) }. */
  registerAdminToggle(o) { this.name(o?.id); this.func(o.get); this.func(o.set); this.admin.set(o.id, { kind: 'toggle', group: 'Scripts', label: o.id, ...o, read: this.own(o.get), run: this.own(o.set) }); this.game.adminChanged?.(); return o.id; }
  /** A slider in the admin menu: { id, label, group, min, max, step, get(), set(value) }. */
  registerAdminSlider(o) { this.name(o?.id); this.func(o.get); this.func(o.set); this.admin.set(o.id, { kind: 'slider', group: 'Scripts', label: o.id, min: 0, max: 1, step: .01, ...o, read: this.own(o.get), run: this.own(o.set) }); this.game.adminChanged?.(); return o.id; }
  /** A small box on the screen that shows text: { id, title, text() , side: 'left' | 'right' }. The text is asked for four times a second. */
  registerPanel(o) { this.name(o?.id); this.func(o.text); this.panels.set(o.id, { side: 'left', title: '', ...o, read: this.own(o.text) }); return o.id; }
  removePanel(id) { this.panels.delete(id); this.game.panelGone?.(id); }

  // ---------------------------------------------------------------- items, money, points
  /** { id, name, kind: 'mats' | 'use' | 'weapon' | 'key' | 'trophy', stack, onUse }. */
  registerItem(o) { this.name(o?.id); this.items.set(o.id, { kind: 'mats', stack: 99, ...o, name: String(o.name ?? o.id), by: this.current }); return o.id; }
  countItem(id) { return this.save.items[id] ?? 0; }
  /** Gives n of something, or takes it away with a negative n. False if there is not enough. */
  giveItem(id, n = 1) { if (!this.items.has(id)) throw new Error(`There is no item "${id}".`); n = Math.trunc(Number(n)); if (!Number.isFinite(n)) return false; const left = this.countItem(id) + n; if (left < 0) return false; if (left) this.save.items[id] = Math.min(left, 1e9); else delete this.save.items[id]; this.keep(); this.emit('itemChanged', { id, count: left, change: n }); return true; }
  takeItem(id, n = 1) { return this.giveItem(id, -Math.abs(n)); }
  /** Everything you carry: [{ id, name, kind, count }]. */
  getItems() { return Object.entries(this.save.items).map(([id, count]) => ({ id, count, name: this.items.get(id)?.name ?? id, kind: this.items.get(id)?.kind ?? 'mats' })); }
  getCash() { return this.save.cash; }
  addCash(n) { n = Math.round(Number(n)); if (!Number.isFinite(n) || this.save.cash + n < 0) return false; this.save.cash = Math.min(this.save.cash + n, 1e12); this.keep(); this.emit('cashChanged', { cash: this.save.cash, change: n }); return true; }
  /** A number from -10,000 to 10,000: { id, name, title(value) }. */
  registerScorecard(o) { this.name(o?.id); this.scorecards.set(o.id, { name: o.id, ...o }); return o.id; }
  getScore(id) { return this.save.scores[id] ?? 0; }
  titleOf(id) { const c = this.scorecards.get(id); return c?.title ? String(this.guard({ f: c.title, by: 'scorecard' }, this.getScore(id)) ?? '') : ''; }
  addScore(id, n) {
    if (!this.scorecards.has(id)) throw new Error(`There is no scorecard "${id}".`); n = Math.round(Number(n)); if (!Number.isFinite(n) || !n) return this.getScore(id); const was = this.getScore(id), now = Math.max(-LIMIT, Math.min(LIMIT, was + n)), before = this.titleOf(id); this.save.scores[id] = now; this.keep(); const title = this.titleOf(id); this.emit('scoreChanged', { id, value: now, change: now - was, title });
    if (title !== before) this.emit('titleChanged', { id, value: now, title }); if (id === 'criminal' && stateOf(was) !== stateOf(now)) this.emit('onCriminalRatingThreshold', { playerId: 'me', rating: now, state: stateOf(now) }); return now;
  }
  /** { benchType, inputs: { iron: 3 }, output: { id, count } }. craft(recipe) makes it from what you carry. */
  registerRecipe(o) { const inputs = Object.entries(o?.inputs ?? {}); if (!inputs.length || !o.output?.id) throw new Error('A recipe needs inputs and an output.'); this.recipes.push({ benchType: 'toolbench', ...o }); return this.recipes.length - 1; }
  recipesFor(benchType) { return this.recipes.filter((r) => r.benchType === benchType); }
  craft(r) { const need = Object.entries(r.inputs); if (need.some(([id, n]) => this.countItem(id) < n)) return false; for (const [id, n] of need) this.takeItem(id, n); this.giveItem(r.output.id, r.output.count ?? 1); return true; }
  /** Things of later stages of the plan are kept here until the game uses them: missions, businesses, factions and so on. */
  register(kind, o) { this.name(o?.id); if (!this.lists.has(kind)) this.lists.set(kind, new Map()); this.lists.get(kind).set(o.id, o); this.emit('registered', { kind, id: o.id }); return o.id; }
  registered(kind) { return [...(this.lists.get(kind)?.values() ?? [])]; }

  // ---------------------------------------------------------------- vehicles
  /** Something for the Parts page of the paint shop: { slot, id, name, make(kit), fits(spec) }. slot: a name from the list, or { id, name, look }. */
  registerCarCustomization({ slot, ...o } = {}) { const make = this.own(o.make); this.func(o.make); addPart(slot, { ...o, make: (k) => { this.guard(make, k); } }); this.game.partsChanged?.(); return `${typeof slot === 'string' ? slot : slot.id}:${o.id}`; }

  // ---------------------------------------------------------------- the two of you
  /** Sends an event to the other player, whose scripts get it through onEvent with data.from === 'other'. */
  broadcast(name, data = {}) { this.name(name); const d = sendable(data); if (d === undefined) throw new Error('This cannot be sent: only plain data up to 4000 characters.'); const now = Date.now(); this.sent = this.sent.filter((t) => now - t < 1000); if (this.sent.length >= 40) return false; this.sent.push(now); return this.game.send({ t: 'api', n: name, d }); }
  /** From the other computer. Nothing in it is trusted. */
  heard(m) { if (!word(m.n)) return; const now = Date.now(); this.got = (this.got ?? []).filter((t) => now - t < 1000); if (this.got.length >= 60) return; this.got.push(now); const d = m.d && typeof m.d === 'object' && !Array.isArray(m.d) ? { ...m.d } : { value: m.d }; d.from = 'other'; this.emit(m.n, d); }

  // ---------------------------------------------------------------- remembering
  load() { this.save = { items: {}, cash: 0, scores: {} }; let o = null; try { o = JSON.parse(this.store?.getItem(KEY) ?? 'null'); } catch { /* nothing there */ } if (!o || typeof o !== 'object') return; for (const [k, v] of Object.entries(o.items ?? {})) if (word(k) && Number.isFinite(v) && v > 0) this.save.items[k] = Math.trunc(v); if (Number.isFinite(o.cash) && o.cash > 0) this.save.cash = Math.trunc(o.cash); for (const [k, v] of Object.entries(o.scores ?? {})) if (word(k) && Number.isFinite(v)) this.save.scores[k] = Math.max(-LIMIT, Math.min(LIMIT, Math.trunc(v))); }
  keep() { try { this.store?.setItem(KEY, JSON.stringify(this.save)); } catch { /* storage is off: it lasts until the page is closed */ } }
  name(s) { if (!word(s)) throw new Error(`"${s}" is not a usable name: letters, numbers, - and _ only.`); }
  func(f) { if (typeof f !== 'function') throw new Error('A function is missing.'); }
}
