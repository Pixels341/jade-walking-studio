// Connects the Game API to the game: what scripts can ask for and do, the built-in commands, and what is updated in every picture.
import * as THREE from 'three';
import { GameAPI, stateOf } from './api.js';
import { Admin } from './admin.js';
import { Chat, tidy } from './chat.js';
import { Console } from './console.js';
import { Copperhead } from './copperhead.js';
import { EMOTES, Emotes } from './emotes.js';
import { Marker } from './markers.js';
import { overlays } from './overlay.js';
import { Bag } from '../bag/bag.js';
import { Phone } from '../bag/phone.js';
import { Spawner } from '../bag/spawn.js';
import { Stashes } from '../bag/stash.js';
import { CARS } from '../drive/cars.js';
import { PLACES } from '../drive/places.js';
import { GUNS } from '../guns/hold.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), WEAPONS = { rifle: 'goshawk', pistol: 'nightjar', knife: 'talon', sniper: 'lanner' };
const store = (() => { try { const s = window.localStorage; s.getItem('x'); return s; } catch { return null; } })();

export class Glue {
  constructor(drive, stage) {
    this.drive = drive; this.stage = stage; this.time = 0; this.marks = new Set(); this.buttons = new Set(); this.icons = new Map(); const game = this.game();
    const api = this.api = window.GameAPI = new GameAPI(game, store); drive.api = api; this.console = new Console(api); this.admin = new Admin(api, drive.menu); this.chat = new Chat(api, drive); this.emotes = new Emotes(api, drive); this.copper = new Copperhead(drive); this.stashes = new Stashes(this); this.bag = drive.armed.bag = new Bag(this, store); this.phone = new Phone(this); this.spawner = drive.spawner = new Spawner(this, store); drive.use.add({ at: () => (this.behind ? drive.walk.root.position : null), r: 99, words: () => { const g = drive.gates?.of(this.behind); return !g ? 'Open the trunk' : g.backTo ? 'Look into the trunk' : null; }, go: () => this.bag.open(this.behind) });
    game.printed = (l) => this.console.print(l); game.adminChanged = () => this.admin.changed(); overlays.taken = () => this.freeze(); overlays.given = () => { const o = drive.over; if (o.on && o.view && drive.state === 'foot' && !o.mouse) o.grab(); drive.menu.hint(); };
    this.extend(api); this.commands(api); this.buttonsOf(api); this.clicks(); api.onEvent('titleChanged', (d) => { if (d.id === 'criminal') game.toast(`Criminal rating ${d.value.toLocaleString('en-US')}: ${d.title}`, 'info', 5000); });
    this.panels = document.createElement('div'); this.panels.id = 'api-panels'; this.panels.className = 'ui'; document.body.append(this.panels); game.panelGone = (id) => this.panels.querySelector(`[data-panel="${id}"]`)?.remove();
    addEventListener('load', () => setTimeout(() => { if (!this.loading) api.start(); }, 0));   // without a scripts folder as well
    overlays.more.push((e) => !overlays.open.length && api.key(e));   // keys for scripts
    drive.atlas.marks = (g, at) => this.blips(g, at); drive.onApi = (m) => this.heard(m);
  }
  /** A key overlay is open: nobody keeps on walking, driving or shooting. */
  freeze() { const d = this.drive; d.over.drop(); d.walk.held.clear(); d.keys.clear(); d.armed.trigger = d.armed.aiming = false; d.armed.queued = 0; this.copper.held = false; if (d.active) d.menu.close(true); d.menu.hint(); }

  // ---------------------------------------------------------------- what the API needs from the game
  spot(pos) { if (!pos) return null; const { map, active } = this.drive, a = Array.isArray(pos) ? (pos.length > 2 ? pos : [pos[0], null, pos[1]]) : [pos.x, pos.y ?? null, pos.z]; return V(Number(a[0]) || 0, a[1] ?? (active || map ? map?.height(a[0], a[2]) ?? 0 : 0), Number(a[2]) || 0); }
  you() { const d = this.drive; return d.inCar ? V(d.hostCar.x, d.hostCar.y, d.hostCar.z) : d.walk.root.position; }
  game() {
    const d = this.drive; return {
      player: () => this.player(), send: (m) => { if (d.net?.state !== 'open') return false; d.net.tellOther(m); return true; }, toast: (t, k = 'info', ms = 4000) => d.toast(String(t).slice(0, 300), k, ms), playing: () => !!d.play?.mode,
      // the one who created the game, or plays alone, runs it; a guest only as an angel
      isAdmin: () => d.net?.state !== 'open' || d.net.role === 'host' || stateOf(this.api.getScore('criminal')) === 'ANGEL_ADMIN',
      interactable: (o) => { const at = typeof o.pos === 'function' ? () => this.here && this.spot(o.pos()) : (() => { let p; return () => (this.here ? p ??= this.spot(o.pos) : null); })(), t = d.use.add({ at, r: o.radius, hold: o.hold || undefined, words: o.words, go: o.go }); return () => d.use.remove(t); },
      worldButton: (o) => { this.buttons.add(o); o.use = d.use.add({ at: () => (this.aimed === o ? d.walk.root.position : null), r: 99, words: o.words, go: o.go }); return () => { this.buttons.delete(o); d.use.remove(o.use); }; },
      marker: (o) => { const m = new Marker(o, { height: (p) => this.spot(p), ready: (r) => { stage_add(this, r); return this.stage.compiled(r).catch(() => {}); } }); this.marks.add(m); if (o.use) m.take = d.use.add({ at: () => (m.inside && this.here ? d.walk.root.position : null), r: 99, words: () => String(o.label ?? 'Use'), go: o.use }); return { set: (p) => m.set(p), remove: () => { m.remove(); this.marks.delete(m); if (m.take) d.use.remove(m.take); } }; },
      menu: (m) => d.use.menu.open({ ...m, at: m.at ? this.spot(m.at) : undefined }), partsChanged: () => { d.garage.offered = null; },
    };
  }
  /** Scripts put things into the country of today. */
  get here() { const d = this.drive; return d.active && !!d.map?.wide && !d.map.course; }
  player() { const d = this.drive, p = d.active || d.map ? this.you() : d.walk.root.position, c = d.inCar ? d.hostCar : null; return { id: 'me', name: d.who, x: p.x, y: p.y, z: p.z, yaw: c ? c.yaw : d.walk.root.rotation.y, outside: d.active, state: d.state, health: Math.round(d.armed.health), down: d.armed.down, weapon: d.armed.gun, vehicle: c ? { id: d.spec.id, name: d.special?.name ?? d.spec.name, mph: Math.abs(c.forward) * 2.23694, driving: d.state === 'drive' } : null }; }

  // ---------------------------------------------------------------- what scripts can do besides registering things
  extend(api) {
    const d = this.drive, out = (what) => { if (d.active) return true; api.print(`${what} works outside. Press F or choose a vehicle first.`, 'error'); return false; };
    Object.assign(api, {
      THREE, getPlayer: () => this.player(), getOther: () => { const r = d.remote; if (!r?.group.visible) return null; const p = r.root.position; return { id: 'other', name: d.other, x: p.x, y: p.y, z: p.z, health: d.armed.theirHealth, driving: !!r.flags.riding }; }, isHost: () => d.net?.role !== 'guest', isAdmin: () => api.game.isAdmin(), isPlaying: () => api.game.playing(),
      toast: (t, kind) => api.game.toast(t, kind), say: (t) => this.chat.me(String(t)), chat: (t) => this.chat.line('', tidy(String(t)), 'info'), heightAt: (x, z) => d.map?.height(x, z) ?? 0, sound: (name, volume = 1) => d.sound.once?.(name, undefined, volume),
      /** Puts you somewhere, with the vehicle if you sit in it. */
      teleport: (x, z, yaw) => { if (!out('Teleporting') || !Number.isFinite(x) || !Number.isFinite(z)) return false; return this.teleport(x, z, yaw); },
      isNight: () => d.dark, setNight: (on) => { d.setNight(!!on); }, setHealth: (n) => { d.armed.health = Math.max(1, Math.min(100, Number(n) || 0)); d.armed.tellLife(); },
      giveWeapon: (id) => { const g = WEAPONS[id] ?? (id && GUNS[id] ? id : null); if (g) this.bag.ensure(g); return d.armed.take(g); }, openInventory: () => overlays.show(this.bag), openPhone: () => { if (d.active) overlays.show(this.phone); }, callVehicle: (id) => this.phone.call(id), spawnVehicle: (id) => { const c = CARS.find((q) => q.id === id); if (!c) throw new Error(`There is no vehicle "${id}".`); return !!this.spawner.add('car', id); }, spawnProp: (id) => !!this.spawner.add('prop', String(id)), giveVehicle: (id) => { const c = CARS.find((c) => c.id === id || c.name.toLowerCase() === String(id).toLowerCase()); if (!c) throw new Error(`There is no vehicle "${id}".`); return d.pickCar(c.id); }, bringVehicle: () => out('This') && this.bring(), getVehicles: () => CARS.map((c) => ({ id: c.id, name: c.name })),
      travel: (era) => { const p = PLACES.find((q) => q.id === era); if (!p || !out('Traveling')) return false; document.querySelector(`[data-place="${era}"]`)?.click(); return true; }, playEmote: (n) => this.emotes.play(n), stopEmote: () => this.emotes.stop(), openEmotes: () => overlays.show(this.emotes),
      /** Adds an object of your own to the country. It appears once it can be drawn without a pause. */
      addObject: (o) => { if (!o?.isObject3D) throw new Error('addObject needs a three.js object. Make one with GameAPI.THREE.'); o.visible = false; o.name ||= 'Script'; stage_add(this, o); this.stage.compiled(o).catch(() => {}).then(() => { o.visible = true; }); return o; }, removeObject: (o) => o?.removeFromParent?.(),
      loadScripts: (names) => this.load(names),
    });
  }
  teleport(x, z, yaw) {
    const d = this.drive; if (d.loading || d.play.mode || !['foot', 'drive'].includes(d.state)) return false; const far = d.map.land; if (far && (x < far.x0 || x > far.x1 || z < far.z0 || z > far.z1)) return false;
    if (d.state === 'drive') { const c = d.car; if (c.airborne && !d.own.spec.copter) return false; const up = c.lift; Object.assign(c, { x, z, vx: 0, vz: 0 }); if (up > 0) c.high = d.map.height(x, z) + up; if (Number.isFinite(yaw)) c.yaw = yaw; c.settle(); d.placeCar(0); d.cut(d.view); } else { const p = V(x, 0, z), r = d.walk.root; d.map.keepOut(p, .3); d.walk.held.clear(); r.position.set(p.x, d.map.height(p.x, p.z), p.z); if (Number.isFinite(yaw)) r.rotation.set(0, yaw, 0); d.over.now = null; d.over.y = undefined; d.cut('foot'); }
    d.snap = true; d.resetHair(); this.api.emit('teleported', { x, z }); return true;
  }
  /** Every vehicle that can be opened from behind: [car, spec]. */
  vehicles() { const d = this.drive; return d.car && d.own ? [[d.car, d.own.spec], ...(d.parked ?? []).map((e) => [e.car, e.car.spec])] : []; }
  vehicleName(id) { return CARS.find((c) => c.id === id)?.name ?? 'vehicle'; }
  /** Room for a vehicle near you: { x, z, yaw }, its side toward you. */
  spotFor(spec) {
    const d = this.drive, { map } = d, p = d.walk.root.position, look = d.over.view ? d.over.yaw : d.walk.root.rotation.y, free = (x, z, r) => !map.near(x, z).some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r) && !map.blocked(x, z) && map.height(x, z) > -1 && !this.vehicles().some(([c]) => !c.gone && Math.hypot(c.x - x, c.z - z) < 3.4 + r) && !(d.remote && Math.hypot(d.remote.car.x - x, d.remote.car.z - z) < 3.4 + r) && !this.spawner.list.some((e) => e.kind === 'prop' && e.on && Math.hypot(e.x - x, e.z - z) < .5 + r);
    if (spec.copter) { for (const far of [8, 10, 13, 17, 22]) for (const t of [0, .35, -.35, .75, -.75, 1.2, -1.2, 1.8, -1.8, 2.5, -2.5, 3.1]) { const a = look + t, x = p.x + Math.sin(a) * far, z = p.z + Math.cos(a) * far, yaw = a + Math.PI / 2; if (free(x, z, 3.6) && spec.circles.every(([b, r]) => free(x + Math.sin(yaw) * b, z + Math.cos(yaw) * b, r)) && Math.abs(map.height(x + 1.5, z) - map.height(x - 1.5, z)) + Math.abs(map.height(x, z + 1.5) - map.height(x, z - 1.5)) < .9) return { x, z, yaw }; } return null; }
    for (const far of [4.6, 6, 8, 10.5]) for (const t of [0, .35, -.35, .75, -.75, 1.2, -1.2, 1.8, -1.8, 2.5, -2.5, 3.1]) { const a = look + t, x = p.x + Math.sin(a) * far, z = p.z + Math.cos(a) * far, yaw = a + Math.PI / 2; if (spec.circles.every(([b, r]) => free(x + Math.sin(yaw) * b, z + Math.cos(yaw) * b, r))) return { x, z, yaw }; } return null;
  }
  /** Your vehicle comes driving up to you, the last stretch of the way. False without room. */
  arrive() {
    const d = this.drive, c = d.car; if (d.loading || d.state !== 'foot' || c.gone || (c.airborne && !d.own.spec.copter) || d.play.mode || d.remote?.flags.aboard || d.coming) return false; const was = { x: c.x, z: c.z }; c.x = 9e4; const at = this.spotFor(d.own.spec); c.x = was.x; if (!at) return false; const { map } = d, p = d.walk.root.position; if (d.own.spec.copter) return this.descend(at);
    // the longest free way that leads there without passing through you
    let best = null; for (const s of [1, -1]) { const dx = Math.sin(at.yaw) * s, dz = Math.cos(at.yaw) * s; let l = 0; while (l < 30) { const x = at.x - dx * (l + 2), z = at.z - dz * (l + 2); if (map.near(x, z).some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 1.5) || map.blocked(x, z) || map.height(x, z) < -1 || Math.abs(map.height(x, z) - map.height(x + dx * 2, z + dz * 2)) > .7 || Math.hypot(x - p.x, z - p.z) < 2.6 || this.spawner.list.some((e) => e.on && Math.hypot(e.x - x, e.z - z) < (e.kind === 'car' ? 4.4 : 1.6)) || (d.remote && Math.hypot(d.remote.car.x - x, d.remote.car.z - z) < 4.4)) break; l += 2; } if (!best || l > best.l) best = { l, dx, dz, yaw: Math.atan2(dx, dz) }; }
    const { l, dx, dz, yaw } = best, T = Math.max(.01, l / 6.2), to = (u) => { const s = l * (1 - u) * (1 - u), v = 2 * l / T * (1 - u); Object.assign(c, { x: at.x - dx * s, z: at.z - dz * s, yaw, vx: dx * v, vz: dz * v, turn: 0, steer: 0 }); c.settle(); }; let t = 0; c.reset({ x: at.x, z: at.z, yaw }); if (l < 4) { to(1); d.placeCar(0); d.snap = false; this.honk(); return true; } to(0); d.placeCar(0);
    d.coming = (dt) => { t += dt; if (d.state !== 'foot' && d.state !== 'walkTo') t = T; to(Math.min(1, t / T)); c.brake = t > T * .3 ? .6 : 0; if (t >= T) { c.vx = c.vz = c.brake = 0; d.coming = null; this.honk(); } }; return true;
  }
  /** The helicopter comes flying in and sets down in front of you. */
  descend(at) {
    const d = this.drive, c = d.car, T = 7.5, soft = (a, b, u) => { u = Math.max(0, Math.min(1, (u - a) / (b - a))); return u * u * (3 - 2 * u); }, s = Math.sin(at.yaw), n = Math.cos(at.yaw), end = d.map.height(at.x, at.z); let t = 0, was = null; c.reset({ x: at.x, z: at.z, yaw: at.yaw }); d.running = false;
    const to = (u, dt) => { const far = 85 * (1 - soft(-.25, .66, u)), high = end + 34 * (1 - soft(.10, .97, u)), x = at.x - s * far, z = at.z - n * far, v = was && dt > 0 ? [(x - was[0]) / dt, (z - was[1]) / dt] : [0, 0], floor = d.map.height(x, z); was = [x, z]; Object.assign(c, { x, z, yaw: at.yaw, vx: v[0], vz: v[1], turn: 0, steer: 0, rotor: 1, flying: true, high: Math.max(high, floor + .02), bank: 0, nose: -.16 * soft(.05, .3, u) * (1 - soft(.5, .72, u)) }); c.lift = Math.max(.001, c.high - floor); c.settle(); };
    to(0, 0); d.placeCar(0); d.coming = (dt) => { t += dt; if (d.state !== 'foot') t = T; to(Math.min(1, t / T), dt); if (t >= T) { d.coming = null; c.drop(); d.sound.once('thump', undefined, .35); } }; return true;
  }
  honk() { const k = this.drive.cabin; k.horn = Math.max(k.horn ?? 0, .22); }
  /** Your vehicle, parked a few steps away from you. */
  bring() {
    const d = this.drive, c = d.car; if (d.loading || d.state !== 'foot' || c.gone || (c.airborne && !d.own.spec.copter) || d.play.mode || d.remote?.flags.aboard) return false; if (d.own.spec.copter) { const at = this.spotFor(d.own.spec); if (!at) return false; c.drop(); Object.assign(c, at); c.settle(); d.placeCar(0); return true; } const p = d.walk.root.position, clear = (x, z) => !d.map.near(x, z).some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 2.4) && !d.map.blocked(x, z) && d.map.height(x, z) > -1;
    for (const far of [4.5, 6, 8]) for (let i = 0; i < 12; i++) { const a = d.walk.root.rotation.y + .5 + i * Math.PI / 6, x = p.x + Math.sin(a) * far, z = p.z + Math.cos(a) * far; if (!clear(x, z)) continue; Object.assign(c, { x, z, vx: 0, vz: 0, yaw: a + Math.PI / 2 }); c.settle(); d.placeCar(0); return true; } return false;
  }

  // ---------------------------------------------------------------- commands and the admin menu
  commands(api) {
    const d = this.drive, admin = (f) => (...a) => { if (!api.game.isAdmin()) { api.print('Only the one who created the game can do that.', 'error'); return; } if (api.game.playing()) { api.print('Not while a game is running.', 'error'); return; } return f(...a); }, C = (n, help, f) => api.registerCommand(n, f, { help }), A = (n, help, f) => api.registerCommand(n, admin(f), { help, admin: true }), num = (s) => Number(s);
    C('quit', 'Ends what you are doing and goes back to the room with the menu', () => { overlays.shut(this.console); d.play.quit?.(); if (d.active) d.leave(); d.menu.go('home'); }); C('clear', 'Empties the console', () => this.console.clear()); C('me', 'Text over your head: /me waves', (a, t) => { if (t) this.chat.me(t); else api.print('Write something after /me.', 'error'); });
    C('emotemenu', 'All emotes, with search and keys of your own', () => { overlays.shut(this.console); overlays.show(this.emotes); }); C('e', 'Plays an emote: /e wave, /e dance2, /e stop. Your own word: /e name hi wave', ([n, w, to]) => { if (!n) return void overlays.show(this.emotes); if (n === 'stop' || n === 'c') return this.emotes.stop(); if (n === 'name') return api.print(this.emotes.alias(w, to) ? `/e ${w} now plays ${to}.` : 'Like this: /e name hi wave', 'info'); if (!this.emotes.play(n)) api.print(`There is no emote "${n}". There are: ${EMOTES.map((e) => e[0]).join(', ')}.`, 'error'); });
    C('items', 'What you carry', () => { const l = api.getItems(); api.print(`Cash: $${api.getCash().toLocaleString('en-US')}`); if (!l.length) api.print('You carry nothing else.'); for (const i of l) api.print(`${i.name}: ${i.count.toLocaleString('en-US')}`); }); C('rating', 'Your criminal rating and title', () => api.print(`Criminal rating ${api.getScore('criminal').toLocaleString('en-US')}: ${api.titleOf('criminal')}`)); C('scripts', 'Which scripts are loaded', () => { if (!api.scripts.length) api.print('No scripts are loaded.'); for (const s of api.scripts) api.print(s.name); });
    C('where', 'Where you are, for writing scripts', () => { const p = this.player(); api.print(`x ${p.x.toFixed(1)}, z ${p.z.toFixed(1)}, height ${p.y.toFixed(1)}, looking ${p.yaw.toFixed(2)}`); });
    A('tp', 'Puts you somewhere else: /tp 0 120', ([x, z]) => { if (!api.teleport(num(x), num(z))) api.print('That did not work. Like this: /tp 0 120', 'error'); }); A('car', 'Another vehicle: /car roadster', async ([...n]) => { try { await api.giveVehicle(n.join(' ')); } catch (e) { api.print(`${e.message} There are: ${CARS.map((c) => c.id).join(', ')}.`, 'error'); } }); A('bring', 'Your vehicle comes to you', () => { if (!api.bringVehicle()) api.print('There is no room for it here.', 'error'); });
    A('night', 'Night or day: /night on, /night off', ([s]) => api.setNight(s ? s === 'on' : !api.isNight())); A('heal', 'Full health', () => api.setHealth(100)); A('give', 'Gives you something: /give iron 5', ([id, n = 1]) => { try { if (!api.giveItem(String(id).toLowerCase(), num(n))) api.print('That did not work.', 'error'); } catch (e) { api.print(e.message, 'error'); } }); A('cash', 'Changes your cash: /cash 500', ([n]) => { if (!api.addCash(num(n))) api.print('That did not work.', 'error'); }); A('setrating', 'Sets your criminal rating: /setrating 0', ([n]) => { if (Number.isFinite(num(n))) api.addScore('criminal', Math.max(-10000, Math.min(10000, num(n))) - api.getScore('criminal')); });
    api.registerCheatCommand('howdoiturnthison', { ratingPenalty: 500, help: 'The Copperhead', handler: () => { if (!d.active || d.play.mode || d.loading || !['foot', 'drive'].includes(d.state)) { api.game.toast(d.play.mode ? 'Not while a game is running.' : 'Go outside first, then try that again.'); return false; } this.copper.call().then((ok) => { if (!ok) return; if (d.state === 'foot') this.bring(); d.toast('The Copperhead. Hold C at the wheel to fire its guns.', 'ok', 7000); }).catch((e) => api.print(e.message, 'error')); } });
  }
  buttonsOf(api) {
    const d = this.drive, B = (group, id, label, onPress) => api.registerAdminButton({ id, group, label, onPress }), go = (x, z, yaw) => () => { if (!api.teleport(x, z, yaw)) api.game.toast(d.active ? 'One moment, that does not work right now.' : 'Go outside first.'); };
    api.registerAdminToggle({ id: 'god', group: 'You', label: 'Nothing can hurt you', get: () => !!this.god, set: (on) => { this.god = on; } }); B('You', 'heal', 'Full health', () => api.setHealth(100)); B('You', 'clean', 'Wash off mud', () => d.active && d.clean());
    api.registerAdminToggle({ id: 'night', group: 'World', label: 'Night', get: () => d.dark, set: (on) => d.setNight(on) }); B('World', 'tp-park', 'Go to the car park', go(-24, 0)); B('World', 'tp-village', 'Go to the village', () => { const h = d.map?.land?.homes?.[0], p = h && nearRoad(d.map, h.x, h.z); go(...(p ?? [0, 0]))(); }); B('World', 'tp-light', 'Go to the lighthouse', () => { const l = d.map?.land?.light; go(l ? l.x + 7 : 0, l ? l.z + 7 : 0)(); }); B('World', 'tp-pier', 'Go to the pier', () => { const p = d.map?.land?.deck; go(p ? p.x1 - 2 : 0, p ? (p.z0 + (p.z1 ?? p.z0)) / 2 : 0)(); });
    B('Vehicle', 'bring', 'Bring my vehicle here', () => { if (!api.bringVehicle()) api.game.toast('That works outside, on foot, where there is room for it.'); }); for (const c of CARS) B('Vehicle', 'car-' + c.id, c.name, () => api.giveVehicle(c.id));
    for (const [n, id] of Object.entries(WEAPONS)) B('Weapons', 'gun-' + n, GUNS[id].kind, () => { this.bag.ensure(id); d.armed.take(id); }); B('Points', 'rating0', 'Criminal rating back to 0', () => api.addScore('criminal', -api.getScore('criminal'))); B('Points', 'cash1000', 'Add $1,000', () => api.addCash(1000));
  }

  // ---------------------------------------------------------------- mouse, map, every picture
  /** Buttons in the world: a click on them, or with the mouse caught, while the crosshair is on them. */
  clicks() {
    const canvas = this.stage.renderer.domElement, ray = this.ray = new THREE.Raycaster(); addEventListener('mousedown', (e) => {
      const o = this.drive.over; if (e.button !== 0 || (e.target !== canvas && !o.locked)) return; const b = o.locked ? this.aimed : this.under(e.clientX, e.clientY); if (b) { e.preventDefault(); e.stopImmediatePropagation(); b.go(); } else if (o.mouse) e.stopImmediatePropagation();
    }, true); ray.far = 60;
  }
  under(x, y) { if (!this.buttons.size) return null; const r = this.stage.renderer.domElement.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), this.stage.camera); return this.meets(); }
  meets() { const you = this.you(); let best = null, least = 1e9; for (const b of this.buttons) { if (!b.mesh.parent || !b.mesh.visible) continue; const h = this.ray.intersectObject(b.mesh, true)[0]; if (h && h.distance < least && Math.hypot(h.point.x - you.x, h.point.z - you.z) < b.reach + (this.drive.inCar ? 1.5 : 0)) { least = h.distance; best = b; } } return best; }
  /** A small dot in the middle, so that buttons in the world can be aimed at. */
  dot(on) { if (on === !!this.dotted) return; this.dotted = on; if (!this.spotEl) { this.spotEl = document.createElement('div'); this.spotEl.id = 'aim-dot'; document.body.append(this.spotEl); } this.spotEl.classList.toggle('hidden', !on); }
  /** The dots of scripts on the big map. */
  blips(g, at) {
    const you = this.you(); for (const b of this.api.blips.values()) { if (b.visibility === 'MINIMAP_ONLY') continue; const p = typeof b.pos === 'function' ? this.api.guard(b.ask ??= { f: b.pos, by: `blip ${b.id}` }) : b.pos, q = this.spot(p); if (!q || (b.radius && Math.hypot(q.x - you.x, q.z - you.z) > b.radius)) continue; const [x, y] = at(q.x, q.z), pic = b.icon && this.icon(b.icon, b.color);
      g.save(); if (pic) g.drawImage(pic, x - 17, y - 17, 34, 34); else { g.beginPath(); g.arc(x, y, 10, 0, 7); g.fillStyle = b.color; g.strokeStyle = '#14161f'; g.lineWidth = 3.5; g.stroke(); g.fill(); } if (b.label) { g.font = '600 20px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = 'rgba(250,250,244,.85)'; g.strokeText(b.label, x, y + 27); g.fillStyle = '#23303c'; g.fillText(b.label, x, y + 27); } g.restore(); }
  }
  /** A black and white picture in one color. */
  icon(src, colour) { const k = src + '|' + colour; if (this.icons.has(k)) return this.icons.get(k); this.icons.set(k, null); const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 64, 64); g.globalCompositeOperation = 'source-in'; g.fillStyle = colour; g.fillRect(0, 0, 64, 64); this.icons.set(k, c); }; i.onerror = () => this.api.print(`The picture ${src} was not found.`, 'error'); i.src = src; return null; }
  heard(m) { if (m.t === 'chat' || m.t === 'me') this.chat.heard(m); else if (m.t === 'emote') this.emotes.heard(m); else if (m.t === 'api') this.api.heard(m); else return false; return true; }
  update(dt) {
    if (this.waiting && this.drive.world?.root) { for (const o of this.waiting) this.drive.world.root.add(o); this.waiting = null; }
    this.time += dt; const { drive: d, api } = this, { here } = this; if (this.god && !d.play.mode) { d.armed.safe = Math.max(d.armed.safe, .5); d.armed.health = Math.max(d.armed.health, 100); } this.copper.update(dt); this.behind = this.bag.near(); if (!this.behind?.startsWith('trunk-')) this.behind = null; this.stashes.update(dt); this.bag.update(dt); this.phone.update(dt); this.spawner.update(dt); const you = this.marks.size && here ? this.you() : null; for (const m of this.marks) m.update(dt, this.time, you, here);
    this.aimed = null; if (this.buttons.size && d.over.on && d.over.view && d.state === 'foot') { this.ray.setFromCamera(new THREE.Vector2(0, 0), this.stage.camera); this.aimed = this.meets(); } this.dot(!!this.buttons.size && d.over.locked && !d.armed.out && [...this.buttons].some((b) => b.mesh.parent && b.mesh.getWorldPosition(this.v ??= V()).distanceTo(d.walk.root.position) < b.reach + 2.5)); api.tick(dt); this.chat.update(dt, this.stage.camera);
    this.next = (this.next ?? 0) - dt; if (this.next > 0 || !api.panels.size) return; this.next = .25; for (const p of api.panels.values()) { let b = this.panels.querySelector(`[data-panel="${p.id}"]`); if (!b) { b = document.createElement('div'); b.dataset.panel = p.id; b.className = p.side === 'right' ? 'right' : ''; b.append(document.createElement('b'), document.createElement('span')); this.panels.append(b); } const t = api.guard(p.read); b.hidden = t === null || t === undefined || t === ''; b.firstChild.textContent = p.title; b.lastChild.textContent = String(t ?? '').slice(0, 600); }
  }
  pose(dt, body) { this.emotes.pose(dt, body); }

  // ---------------------------------------------------------------- the scripts folder
  /** Loads files from the scripts folder, one after the other. scripts/list.js says which. */
  async load(names) {
    this.loading = true; const { api } = this; for (const n of [].concat(names)) { if (typeof n !== 'string' || !/^[\w][\w .()-]*(?:\/[\w][\w .()-]*)*\.js$/.test(n)) { api.print(`"${n}" is not the name of a script.`, 'error'); continue; } let bad = null; const hear = (e) => { bad = e.message; }; addEventListener('error', hear); const was = api.current; api.current = n.replace(/\.js$/, '');
      const ok = await new Promise((r) => { const s = document.createElement('script'); s.src = './scripts/' + n.split('/').map(encodeURIComponent).join('/'); s.onload = () => r(true); s.onerror = () => r(false); document.head.append(s); }); removeEventListener('error', hear); api.current = was; if (!ok) api.print(`scripts/${n} was not found.`, 'error'); else if (bad) api.print(`scripts/${n}: ${/^Script error/.test(bad) ? 'there is a mistake in it. F12 shows the line.' : bad}`, 'error'); }
    api.start();
  }
}
/** Into the country once there is one; until then it waits. */
function stage_add(glue, o) { const w = glue.drive.world?.root; if (w) w.add(o); else (glue.waiting ??= []).push(o); }
/** The nearest spot on a road. */
function nearRoad(map, x, z) { const n = map.wide.closest(x, z); const a = n?.road?.pts[n.i], b = n?.road?.pts[n.i + 1] ?? a; return a ? [a.x + (b.x - a.x) * (n.t ?? 0), a.z + (b.z - a.z) * (n.t ?? 0), Math.atan2(b.x - a.x, b.z - a.z)] : null; }
