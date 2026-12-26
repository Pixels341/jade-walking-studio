// Everything there is to do besides driving: the games board, the weapon rack, people to talk to, and the games themselves.
import { Designer } from '../fight/designer.js';
import * as THREE from 'three';
import { Gun, flat, kitReady, piece } from '../guns/kit.js';
import { GUNS } from '../guns/hold.js';
import { PLACES } from '../drive/places.js';
import { prune } from '../prune.js';
import { Folk } from './folk.js';
import { Hose } from './hose.js';
import { Race } from '../race/race.js';
import { Battle } from '../fight/battle.js';
import { LastStop } from '../squad/last.js';
import { Lobby } from '../squad/lobby.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Only for trying it out on one computer: another service that matches codes. */
const LOCAL = /[#&]broker=(ws:\/\/(?:127\.0\.0\.1|localhost):\d+\/\w+)/.exec(globalThis.location?.hash ?? '')?.[1];
export const MODES = { race: Race, battle: Battle, station: LastStop };
/** The games there are. */
export const GAMES = [
  { id: 'race', name: 'Race track', about: 'Against the computer and each other' }, { id: 'battle', name: 'Battle royale', about: 'Be the last one standing' }, { id: 'station', name: 'Last Stop', about: 'Waves of the dead, up to four players' },
];
const BOARD = [-22.6, 8.6, 2.2], RACK = [-5.75, -13.2, -Math.PI / 2];

/** What stands on the screen of the games board. */
function screen() { const c = document.createElement('canvas'); c.width = 512; c.height = 384; const g = c.getContext('2d'); const a = g.createLinearGradient(0, 0, 0, 384); a.addColorStop(0, '#1b2350'); a.addColorStop(1, '#0c1024'); g.fillStyle = a; g.fillRect(0, 0, 512, 384); g.fillStyle = '#ff9ccb'; g.font = '700 58px system-ui'; g.textAlign = 'center'; g.fillText('GAMES', 256, 74); g.font = '600 34px system-ui'; g.textAlign = 'left'; ['Race track', 'Battle royale', 'Last Stop', 'Shooting range', 'Time travel'].forEach((t, i) => { g.fillStyle = ['#f5b041', '#ff6b5e', '#4fe0cf', '#5aa9ff', '#4be08a'][i]; g.beginPath(); g.roundRect(42, 104 + i * 53, 40, 40, 10); g.fill(); g.fillStyle = '#fff'; g.fillText(t, 104, 136 + i * 53); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

export class Play {
  constructor(drive) { this.drive = drive; this.mode = null; this.folk = new Folk(this); this.root = prune(new THREE.Group()); this.root.name = 'Games'; this.solids = []; }
  /** A game is running, or being set up. */
  get busy() { return !!this.mode || !!this.setting; }
  /** Everybody else who walks about and can be seen. */
  bodies() { const list = [...(this.mode?.bots?.map((b) => (b.gone ? null : b.body)) ?? []), ...(this.folk.all ?? this.folk.list ?? []).map((f) => f.body)]; return list.filter((b) => b?.nodes && b.root.visible); }
  blocks(what) { return !!this.mode?.blocks?.(what); }
  get armed() { return this.drive.armed; }
  // ---------------------------------------------------------------- what stands on the car park
  /** Once the outdoors and the models are there. */
  build() {
    if (this.built || !kitReady() || !this.drive.world) return; this.built = true; const { map, world, use } = this.drive, solid = (x, z, r, top) => this.solids.push(map.addSolid(x, z, r, map.height(x, z) + top)); world.root.add(this.root);
    const put = (name, [x, z, a]) => { const o = piece(name); o.position.set(x, map.height(x, z), z); o.rotation.y = a; this.root.add(o); return o; }; const board = put('kiosk', BOARD), face = new THREE.Mesh(new THREE.PlaneGeometry(.58, .36), new THREE.MeshStandardMaterial({ map: screen(), emissive: '#ffffff', emissiveIntensity: .62, roughness: .3 })); face.material.emissiveMap = face.material.map; face.position.set(0, 1.115, .1205); face.rotation.x = -1.0; face.name = 'Screen'; board.add(face); this.face = face; solid(BOARD[0], BOARD[1], .34, 1.25);
    use.add({ at: V(BOARD[0], map.height(BOARD[0], BOARD[1]), BOARD[1]), r: 1.7, words: () => (!this.root.visible ? null : this.mode ? 'Stop the game' : 'Choose a game'), go: () => this.games(V(BOARD[0], 0, BOARD[1])) });
    const rack = this.rack = put('rack', RACK); for (const d of [-.5, 0, .5]) solid(RACK[0] + Math.sin(RACK[2]) * 0, RACK[1] + d, .24, 1.7); const hang = (id, x, y, z, roll, turn = Math.PI / 2) => { const g = new Gun(id); g.root.matrixAutoUpdate = true; g.root.visible = true; g.root.position.set(x, y, z); g.root.rotation.set(0, turn, roll, 'YXZ'); g.root.name = 'Rack ' + id; rack.add(g.root); return g; };
    hang('goshawk', -.10, 1.345, .012, 0); hang('nightjar', .30, 1.075, .010, 0); hang('talon', -.12, 1.085, .012, 0); hang('lanner', -.25, 1.562, .020, 0); [-.42, -.16, .10].forEach((x) => { const o = piece('claymore'); o.position.set(x, .352, .03); rack.add(o); });
    this.rackFar = flat('rack', () => { const c = rack.clone(true); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); return [c]; }); this.rackFar.position.copy(rack.position); this.rackFar.rotation.copy(rack.rotation); this.root.add(this.rackFar);
    use.add({ at: V(RACK[0], map.height(RACK[0], RACK[1]), RACK[1]), r: 1.9, words: () => (!this.root.visible || this.mode ? null : 'Weapons'), go: () => this.weapons(V(RACK[0], 0, RACK[1])) }); this.hose = new Hose(this); this.place();
  }
  /** The board and the rack belong to the times with a paved car park. */
  place() { const on = !['wild', 'west'].includes(this.drive.world?.era) && !this.drive.track?.on && !this.mode?.away; this.root.visible = on; this.hose?.place(); for (const s of this.solids) s.off = !on; if (this.built && this.drive.active) this.folk.set(); }

  // ---------------------------------------------------------------- menus
  games(at) {
    const d = this.drive; if (this.mode) { d.use.menu.open({ title: this.mode.name, text: 'A game is running.', at, choices: [{ text: 'Stop the game', go: () => { this.quit(); } }, { text: 'Go on playing' }] }); return; }
    d.use.menu.open({ title: 'Games', text: d.remote ? `You play with ${d.other}.` : 'Computer players join in. With a second player connected you both play.', at, choices: [...GAMES.map((g) => ({ text: g.name, note: g.about, go: () => { this.choose(g.id, at); } })), { text: 'Shooting range', note: 'targets and a counter', go: () => { this.armed.toRange(); } }, { text: 'Travel in time', go: () => { this.times(at); return true; } }] });
  }
  times(at) { const d = this.drive; d.use.menu.open({ title: 'Travel in time', text: 'The same place, another year.', at, choices: PLACES.map((p) => ({ text: p.name, note: p.year ?? '', go: () => { d.visitPlace(p); } })) }); }
  weapons(at) {
    const a = this.armed, d = this.drive, now = a.gun, take = (id) => () => { a.take(id); }; d.use.menu.open({ title: 'Weapons', text: 'The rack is always full.', at, choices: [...['goshawk', 'nightjar', 'talon', 'lanner'].map((id) => ({ text: `${GUNS[id].name}, ${GUNS[id].kind.toLowerCase()}`, note: now === id ? 'in your hands' : `key ${['goshawk', 'nightjar', 'talon', 'lanner'].indexOf(id) + 1}`, off: now === id, go: take(id) })), { text: 'New claymores', note: `you have ${a.mines.left}`, go: () => { a.mines.refill?.(); a.sounds('in', null, .6); } }, ...(now ? [{ text: 'Put it away', go: take(null) }] : [])] });
  }
  // ---------------------------------------------------------------- games
  /** What to choose before a game starts. */
  choose(id, at) { const M = MODES[id]; if (!M) { this.drive.toast('This game is not ready yet.', 'info', 2500); return; } if (this.may()) M.setup(this, (o) => this.start(id, o), at); }
  /** From the menu at the side, wherever you are. */
  async now(id, o) {
    const d = this.drive; if (this.busy || d.loading) return; if (!d.active) { await d.start(async () => {}); if (d.state !== 'foot') return; } if (d.state === 'walkTo') d.stayOut(); if (d.garage.on) { d.toast('Drive out of the shop first.', 'info', 3000); return; } if (id === 'race' && d.own.spec.copter) { d.toast('The helicopter cannot race. Press K for a car first.', 'info', 4000); return; } if (!['foot', 'drive'].includes(d.state) || d.visit.inside || d.car.airborne) { d.toast(d.car.airborne ? 'Land first.' : d.visit.inside ? 'Go outside first.' : 'Get out first, then start the game.', 'info', 3000); return; } this.start(id, o);
  }
  /** Nobody may sit in the other player's car, and both have to be here. */
  may() { const d = this.drive, r = d.remote; if (!r) return true; const why = r.flags.aboard || (d.guest && d.inCar) ? 'Get out of the shared car first.' : r.flags.shop ? `${d.other} is in the paint shop.` : ''; if (why) d.toast(why, 'info', 3500); return !why; }
  /** o: how to play it. With a second player connected they are asked first. */
  start(id, o = {}) {
    const d = this.drive; if (this.busy || d.loading || !MODES[id] || !this.may()) return; if (MODES[id].party) { if (d.net) this.apart(id, o); else this.run(id, o, 'alone'); return; } o = { ...o, seed: 1 + Math.floor(Math.random() * 1e8) }; if (!d.remote) return this.run(id, o, 'alone');
    const ask = (this.asked = { id, o }), stop = () => { if (this.asked !== ask) return; this.asked = null; this.tell({ a: 'cancel' }); }; this.tell({ a: 'ask', id, o }); d.use.menu.open({ title: `Waiting for ${d.other}`, text: MODES[id].about(o), choices: [{ text: 'Cancel', go: stop }, { text: 'Play without them', go: () => { stop(); this.run(id, o, 'alone'); } }], shut: () => setTimeout(stop) });
  }
  tell(m) { this.drive.net?.tellOther({ t: 'game', ...m }); }
  /** Last Stop has its own connection for up to four. */
  apart(id, o) {
    const d = this.drive, r = d.remote; d.use.menu.open({ title: MODES[id].title, text: r ? `${MODES[id].title} has its own connection for up to four players. The one between you and ${d.other} ends when it starts.` : 'You are still waiting for a second player. That ends when the game starts.', choices: [...(r ? [{ text: `Play it with ${d.other}`, go: () => { this.lobby({ invite: true }); } }] : []), { text: 'Play alone', go: async () => { d.leaveGame(); await sleep(300); this.run(id, o, 'alone'); } }, { text: 'Not now' }] });
  }
  /** The meeting room for up to four. */
  async lobby(o) { const d = this.drive; if (this.busy || d.loading) return; if (!d.active) { await d.start(async () => {}); if (d.state !== 'foot') return; } if (d.state === 'walkTo') d.stayOut(); if (d.garage.on || d.visit.inside || !['foot', 'drive'].includes(d.state) || d.car.airborne) { d.toast(d.car.airborne ? 'Land first.' : 'Go outside first, then start the game.', 'info', 3500); return; } (this.room ??= new Lobby(this, LOCAL)).open(o); }
  /** Gets everything ready behind a dark screen and starts. role: 'alone', 'host' (this computer thinks for the computer players) or 'guest'. */
  async run(id, o, role) {
    const d = this.drive; if (this.busy || d.loading) return; this.setting = id; this.ready = { me: false, them: this.early?.id === id, plan: this.early?.plan }; this.early = null; d.use.menu.close(); if (d.active) d.menu.away(); d.over.keep = true; d.over.grab(); d.walk.held.clear(); d.keys.clear(); document.activeElement?.blur?.(); d.loading = true; d.refresh(); d.fade.classList.add('on'); const note = d.toast(MODES[id].loading, 'info', 60000), left = () => !d.active || (role !== 'alone' && !d.remote); await sleep(280); let mode = null; const moved = async (shift) => { await d.prepareTime(shift); d.goTo(shift, false); }; this.shift = 0;
    try {
      mode = new MODES[id](this, o, role); if (mode.today && d.world.era !== 'now') { const was = d.shift; await moved(d.when() - d.shift); this.shift = was; } await mode.load(); if (left()) throw Error('left'); if (role !== 'alone') { this.tell({ a: 'ready', id, plan: role === 'host' ? mode.made : undefined }); for (let i = 0; i < 900 && !this.ready.them && !left(); i++) await sleep(50); if (left()) role = mode.role = 'alone'; if (!d.active) throw Error('left'); if (role === 'guest') mode.plan = this.ready.plan; else if (mode.role !== role && !mode.made && mode.draft) mode.made = mode.draft(Math.random); }
      this.mode = this.armed.mode = mode; mode.begin(); this.place(); await sleep(40); await d.stage.compiled(d.stage.scene, true); await sleep(120); mode.opened?.();
    } catch (e) { if (e.message !== 'left') { console.error(e); d.toast('Could not start the game. Keep the assets folder beside this page.', 'error', 6000); } if (this.mode) this.stop(); else mode?.drop?.(); if (this.shift && d.active) await moved(d.when() + this.shift).catch(() => {}); this.shift = 0; }
    finally { note.remove(); this.setting = null; d.loading = false; d.over.keep = false; if (d.active) d.fade.classList.remove('on'); if (d.over.on && d.over.view) d.over.grab(); else d.over.drop(); d.refresh(); }
  }
  stop() { const m = this.mode; this.mode = this.armed.mode = null; m?.end?.(); this.place(); }
  /** Out of the game, back to the car park. dark: something else follows at once. */
  async quit(dark = false) {
    const d = this.drive; if (!this.mode || d.loading) return; d.use.menu.close(); d.loading = true; d.refresh(); d.fade.classList.add('on'); await sleep(260); if (!d.active) return; const m = this.mode; this.stop(); if (m?.moves) d.toPark(); if (Math.abs(this.shift ?? 0) > 6e4) { await d.prepareTime(d.when() + this.shift); d.goTo(d.when() + this.shift, false); } this.shift = 0; await sleep(140); d.loading = false; if (!dark) d.fade.classList.remove('on'); d.refresh();
  }
  /** What the other player's app says about games. */
  hear(m) {
    const d = this.drive, M = MODES[m.id], menu = d.use.menu; if (m.a === 'squad') { if (/^\d{4}$/.test(m.code ?? '') && !this.busy && !d.loading && d.active) { menu.open({ title: `Last Stop: ${d.other} asks you`, text: 'Waves of the dead in the underground, up to four players together.', choices: [{ text: 'Join', go: () => { this.lobby({ code: m.code }); } }, { text: 'Not now' }] }); d.sound.once('beep', undefined, .4); } return; } if (m.a === 'ask' && M && !M.party) {
      if (this.busy || d.loading || this.asked || !['foot', 'drive'].includes(d.state) || d.garage.on || d.car.airborne || (m.id === 'race' && d.own.spec.copter) || d.armed.down || !d.active) { this.tell({ a: 'no', busy: true }); d.toast(`${d.other} would like to play: ${M.title}. You are busy right now.`, 'info', 5000); return; }
      const o = M.clean(m.o), got = (this.got = { id: m.id, o }), say = (yes) => { if (this.got !== got) return; this.got = null; this.tell({ a: yes ? 'yes' : 'no' }); if (yes) this.run(m.id, o, 'guest'); }; menu.open({ title: `${M.title}: ${d.other} asks you`, text: M.about(o), choices: [{ text: 'Join', go: () => say(true) }, { text: 'Not now', go: () => say(false) }], shut: () => setTimeout(() => say(false)) }); d.sound.once('beep', undefined, .4);
    }
    else if (m.a === 'cancel') { if (this.got) { this.got = null; menu.close(); d.toast(`${d.other} does not play after all.`, 'info', 3000); } }
    else if (m.a === 'yes' && this.asked) { const { id, o } = this.asked; this.asked = null; menu.close(); this.run(id, o, 'host'); }
    else if (m.a === 'no' && this.asked) { const { id, o } = this.asked; this.asked = null; menu.open({ title: m.busy ? `${d.other} is busy right now` : `${d.other} does not want to play now`, choices: [{ text: 'Play without them', go: () => { this.run(id, o, 'alone'); } }, { text: 'Not now' }] }); }
    else if (m.a === 'ready' && M) { if (this.setting === m.id) { this.ready.plan = m.plan; this.ready.them = true; } else this.early = { id: m.id, plan: m.plan }; }
  }
  /** Back to the room. */
  leave() { if (this.mode) this.stop(); this.hose?.quit(); this.folk.clear(); this.drive.use.menu.close(); }
  /** The other player went away. */
  met() { if (!this.drive.remote) { this.mode?.alone?.(); if (this.asked || this.got) { this.asked = this.got = null; this.drive.use.menu.close(); } } this.place(); }
  heard(m) { if (m.t === 'game') { this.hear(m); return true; } if (m.t === 'hose') return this.hose?.heard(m) ?? true; return !!this.mode?.heard2?.(m); }
  // ---------------------------------------------------------------- every frame
  /** Design your parachute. */
  sails(after) { (this.designer ??= new Designer(this.drive)).open(after); }
  before(dt) { this.mode?.before?.(dt); }
  update(dt) { if (!this.drive.active) return; if (this.rack) { const near = this.drive.stage.camera.position.distanceTo(this.rack.position) < 11; this.rack.visible = near; this.rackFar.visible = !near; } this.folk.update(dt); this.hose?.update(dt); this.mode?.update?.(dt); }
}
