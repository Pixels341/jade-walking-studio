// Puts Jade, the car and the outdoors together: getting in and out, driving, cameras and controls.
import { COLORS, colorName, loadPaints, readCoats, savePaint } from './paint.js';
import { feelOf, loadTunes, readTune, saveTune } from './tune.js';
import { Mixer } from './mix.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DriveMap, START, clamp, mix } from './map.js';
import { Car } from './car.js';
import { CarView, beams } from './carview.js';
import { Hair } from './hair.js';
import { hairOf, readHair } from '../hair/salon.js';
import { readPrints } from '../outfit/print.js';
import { breathe } from '../outfit/sway.js';
import { readOutfit, wornBy } from '../outfit/wardrobe.js';
import { sturdy } from '../sturdy.js';
import { Link, REASONS, isCode } from './net.js';
import { Remote, pack } from './remote.js';
import { Grime } from '../grime.js';
import { loadPerson, nameOf, personById, whose } from '../people.js';
import { Cabin } from './cabin.js';
import { Sound } from './sound.js';
import { CARS, carById } from './cars.js';
import { Entry, wayRound } from './entry.js';
import { Seat, level, mirrored } from './seat.js';
import { SUN, World } from './world.js';
import { hallPictures, loadPack } from './land.js';
import { Atlas } from './atlas.js';
import { Gates } from './gates.js';
import { Trip } from './trip.js';
import { Air, FALL } from '../air/air.js';
import { likeScreen } from '../swift.js';
import { Talk } from './talk.js';
import { ERAS, eraOf, loadTime, timeReady } from './eras.js';
import { inWords, isDark, today } from './when.js';
import { stamp } from './controls.js';
import { PLACES, arrival } from './places.js';
import { Visit } from './visit.js';
import { Venues } from '../venue/venues.js';
import { Stay } from '../home/stay.js';
import { Garage } from './garage.js';
import { SHOP } from './map.js';
import { Shoulder } from '../shoulder.js';
import { heading, toWorld as inDiner } from './diner.js';
import { Armed } from '../guns/armed.js';
import { Use } from '../play/use.js';
import { Play } from '../play/play.js';
import { SideMenu } from '../menu/menu.js';
import { calmly } from '../calm.js';
import { headless } from '../eyes.js';
import { overlays } from '../api/overlay.js';
import { full } from '../menu/full.js';
import { AWAY, MPH, TimeFx, sparkLevel } from './timejump.js';
import { Skate } from '../skate/skate.js';
import { Tennis } from '../tennis/tennis.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), HIP = V(), smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const near = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const VIEWS = ['follow', 'jade', 'both', 'eyes'], VIEW_NAMES = { follow: () => 'From behind', jade: (who) => 'Facing ' + who, both: () => 'Facing both', eyes: (who) => whose(who) + ' eyes' };
// camera and target in the car's frame, and the field of view
const SHOTS = { follow: [V(0, 2.25, -6.6), V(0, .95, .4), 46], jade: [V(-.62, 1.52, 2.05), V(.30, 1.05, -.30), 30], both: [V(0, 1.60, 2.55), V(0, 1.02, -.30), 34], entry: [V(5.1, 1.80, -3.3), V(.85, .80, -.15), 33], foot: [V(4.6, 2.0, -4.6), V(.9, .9, -.6), 38] };
/** Where the second player starts: in line behind the first. */
const START2 = { x: START.x - 9.6 * Math.sin(START.yaw), z: START.z - 9.6 * Math.cos(START.yaw), yaw: START.yaw };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// for tests only: a stand-in for the matchmaking service, on this computer
const LOCAL = /[#&]broker=(ws:\/\/(?:127\.0\.0\.1|localhost):\d+\/\w+)/.exec(location.hash)?.[1];

/** Bare stainless steel: bright, a little blue, with a soft brushed shine. */
function steel(scene) { const seen = new Set(); scene.traverse((o) => { const m = o.material; if (o.isMesh && m.name === 'paint' && !seen.has(m)) { seen.add(m); m.color.setRGB(1.42, 1.48, 1.56); m.roughness = .34; m.envMapIntensity = 1.2; } }); }

export class Drive {
  constructor({ stage, walk, settings, toast, onChange }) {
    Object.assign(this, { stage, walk, settings, toast, onChange, state: 'off', view: 'follow', keys: new Set(), snap: false, time: 0, blend: 1, night: 0, dark: false, running: false, two: 'none', sound: new Sound(), guest: false, coat: null, theirs: null, shift: 0, theirShift: 0, paints: loadPaints(), sources: {}, sw: { head: false, left: false, right: false } });
    try { this.model = carById(localStorage.getItem('jade-drive-car')).id; } catch { this.model = CARS[0].id; }
    this.hair = new Hair(() => this.stage.avatar?.vrm.springBoneManager, walk.root);
    this.visit = new Visit(this); this.buildPanel(); this.garage = new Garage(this); this.atlas = new Atlas(this); this.trip = new Trip(this); this.air = new Air(this); this.skate = new Skate(this); this.tennis = new Tennis(this); this.talk = new Talk(this); this.mixer = new Mixer(this, document.getElementById('mixer')); this.bindKeys(); this.cabin = new Cabin(this); this.over = new Shoulder({ stage, walk, drive: this }); this.over.changed = () => this.refresh(); stage.over = this.over; this.armed = new Armed(this); this.armed.extras.push({ cast: (from, dir, take) => this.air.traffic.cast(from, dir, take) }); this.use = new Use(this); this.gates = new Gates(this); this.stay = new Stay(this); /** what you are busy with on a seat or at a game, see venue/ */ this.act = null; this.venues = new Venues(this); this.play = new Play(this); this.menu = new SideMenu(this); this.refresh();
  }
  get active() { return this.state !== 'off'; }
  /** The name of the person you are. */
  get who() { return nameOf(this.stage.avatar); }
  /** True while the car Jade sits in is away in another time. */
  get away() { return this.inCar && !!this.hostCar?.gone; }
  /** Nothing lies over the game that needs the mouse. */
  get hands() { return !overlays.open.length && !this.use?.menu.on && !this.atlas?.on && (!this.active || !this.menu || this.menu.shut); }
  elsewhere() { if (!this.away) return false; this.toast('One moment, the car is traveling through time.', 'info', 2000); return true; }
  get wheelAngle() { return this.own?.wheelAngle ?? 0; }
  get inCar() { return ['enter', 'drive', 'ride', 'exit'].includes(this.state); }
  // The car Jade uses: her own, or the other player's when she rides along. side: 1 at the driver's door, -1 at the passenger's.
  get hostCar() { return this.guest && this.remote ? this.remote.car : this.car; }
  get hostView() { return this.guest && this.remote ? this.remote.view : this.own; }
  get spec() { return this.hostView.spec; }
  /** The place somebody takes: on a bike or four-wheeler the passenger sits behind the driver. */
  get place_() { const s = this.spec; return this.side < 0 && s.rear ? s.rear : s; }
  /** What the thing you use is called. */
  get kind() { return this.own && this.spec.kind || 'car'; }
  /** The right words: you get in a car, but on a bike. */
  get getOn() { return this.own && this.spec.saddle ? 'Get on' : 'Get in'; }
  get getOff() { return this.own && this.spec.saddle ? 'Get off' : 'Get out'; }
  get side() { return this.guest || this.passenger ? -1 : 1; }
  get body() { return this.hostView.body; }
  get carRoot() { return this.own.root; }
  get other() { return this.remote?.name ?? 'The other player'; }
  /** True while both players sit in one car. */
  get shared() { return !!this.remote && (this.guest ? this.inCar : !!this.remote.flags.aboard); }

  // ---------------------------------------------------------------- panel, readout and keys
  buildPanel() {
    const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
    this.panel = document.getElementById('panel'); const fill = (s, html) => { this.panel.querySelector(s).innerHTML = html; };
    fill('#drive-cars', CARS.map((c) => `<button data-car="${c.id}" title="${c.about}"><b>${c.name}</b><i>${c.about}</i></button>`).join(''));
    fill('#drive-paint .swatches', `<button data-paint="original" title="Original" aria-label="Original color"></button>${COLORS.map(([n, c]) => `<button data-paint="${c}" title="${n}" aria-label="${n}" style="--c:${c}"></button>`).join('')}<label title="Your own color"><input type="color" id="drive-paint-own" aria-label="Your own color" value="#1f7a8c"></label>`);
    fill('#drive-places .places', PLACES.map((p) => `<button data-place="${p.id}"><b>${p.name}</b><i>${p.year}</i></button>`).join(''));
    this.hud = el('<div id="drive-hud" class="ui hidden"><div class="speed"><b>0</b><span>mph</span></div><i class="lamp left"></i><div class="gear">P</div><i class="lamp right"></i><span class="alt"></span><span class="lamp head">Lights</span><span class="back"></span><div class="keys"></div></div>'); document.body.append(this.hud);
    this.fade = el('<div id="drive-fade"></div>'); document.body.append(this.fade);
    this.white = el('<div id="drive-white"></div>'); document.body.append(this.white);
    this.sign = el('<div id="drive-code" class="ui hidden"><span>Two-player code</span><b></b><span>Waiting for the other player</span></div>'); document.body.append(this.sign);
    const press = (id, fn) => { this.panel.querySelector(id).onclick = (e) => { e.currentTarget.blur(); fn(); }; };
    press('#drive-main', () => { const game = !!this.play?.mode; this.menu.away(); if (game) return; this.doorKey(true); this.doorKey(false); }); press('#drive-fly', () => this.liftOff()); press('#drive-clean', () => this.clean()); press('#drive-diner', () => { this.menu.away(); this.toDiner(); }); press('#drive-shop', () => { this.menu.away(); this.garage.go(); }); press('#drive-today', () => { this.menu.away(); this.stepTo(0); }); this.panel.querySelector('#drive-date').addEventListener('change', (e) => this.travelTo(e.target.value)); press('#two-follow', () => { this.menu.away(); this.stepTo(this.theirShift); }); press('#drive-ride', () => { this.menu.away(); this.rideAlong(); }); this.panel.querySelector('#drive-switches').ontoggle = () => { if (this.cabin) { this.cabin.listed = null; this.cabin.list(); } }; for (const c of CARS) press(`[data-car=${c.id}]`, () => this.pickCar(c.id)); for (const p of PLACES) press(`[data-place=${p.id}]`, async () => { this.menu.away(); if (!this.active) { await this.start(async () => {}); if (this.state !== 'foot') return; } if ((this.world?.era ?? 'now') !== p.id) this.visitPlace(p); }); for (const b of this.panel.querySelectorAll('[data-paint]')) b.onclick = () => { b.blur(); this.setPaint(b.dataset.paint); }; const own = this.panel.querySelector('#drive-paint-own'); own.oninput = () => this.setPaint(own.value, false); own.onchange = () => { this.setPaint(own.value); own.blur(); }; press('#drive-view', () => (this.state === 'foot' ? this.over.next() : this.nextView())); press('#drive-home', () => this.leave());
    press('#drive-head', () => this.lights()); press('#drive-night', () => this.setNight(!this.dark)); press('#drive-mute', () => this.mute());
    const volume = this.panel.querySelector('#drive-volume'); volume.value = Math.round(this.sound.volume * 100); volume.oninput = () => { this.sound.volume = volume.value / 100; this.sound.muted = false; this.sound.save(); this.refresh(); }; volume.onchange = () => volume.blur();
    press('#two-host', () => this.hostGame()); press('#two-join', () => { this.two = 'typing'; this.refresh(); this.panel.querySelector('#two-code').focus(); }); press('#two-leave', () => (this.two === 'typing' ? (this.two = 'none', this.refresh()) : this.leaveGame()));
    const code = this.panel.querySelector('#two-code'); code.oninput = () => { code.value = code.value.replace(/\D/g, '').slice(0, 4); }; for (const n of ['keydown', 'keyup']) code.addEventListener(n, (e) => e.stopPropagation());
    this.panel.querySelector('#two-form').onsubmit = (e) => { e.preventDefault(); if (!isCode(code.value)) { this.toast('Type the four digits the other player sees.', 'warn'); return; } code.blur(); this.joinGame(code.value); };
    this.refresh();
  }
  refresh() {
    const q = (s) => this.panel.querySelector(s), s = this.state, busy = this.loading || ['walkTo', 'enter', 'exit'].includes(s);
    const text = { off: `${this.who} is in the room`, walkTo: `Walking to the ${this.kind}`, enter: this.getOn.replace('Get', 'Getting'), drive: this.own && this.spec.saddle ? 'Riding' : 'Driving', exit: this.getOff.replace('Get', 'Getting'), ride: 'Riding along', foot: 'On foot', seat: this.act?.name ?? 'In the diner' }[s] ?? ''; const shop = !!this.garage?.on; q('#drive-shop').style.display = shop ? 'none' : ''; q('#drive-shop').disabled = busy || s === 'seat' || s === 'ride'; const waiting = s === 'walkTo' && this.waiting, on = this.two === 'on' && !!this.remote, ride = q('#drive-ride'); for (const b of this.panel.querySelectorAll('[data-car]')) { b.classList.toggle('active', b.dataset.car === this.model); b.disabled = busy || s === 'ride'; }
    const paint = this.coatOf(this.model) ?? 'original', named = colorName(paint); q('#drive-paint').dataset.car = this.model; q('#drive-paint-name').textContent = named; for (const b of this.panel.querySelectorAll('[data-paint]')) { const on = b.dataset.paint === paint; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); } q('.swatches label').classList.toggle('active', named === 'Your own color'); if (named === 'Your own color') q('#drive-paint-own').value = paint;
    const flies = (this.own?.spec.flies || this.own?.spec.copter) && s === 'drive' && !shop, air = this.car?.flying; q('#drive-fly').style.display = flies ? '' : 'none'; q('#drive-fly').innerHTML = (air ? 'Land' : this.car?.airborne ? 'Landing… stay up' : 'Fly') + ' <kbd>J</kbd>'; q('#drive-fly').classList.toggle('active', !!air);
    ride.style.display = on && s !== 'off' ? '' : 'none'; ride.disabled = !!this.loading || ['enter', 'exit'].includes(s) || (s === 'walkTo' && !this.guest); ride.innerHTML = (s === 'ride' ? `${this.getOff}${this.own && this.spec.saddle ? '' : ' of'} the ${this.kind}` : s === 'walkTo' && this.guest ? 'Stay here' : `Ride with ${this.other}`) + ' <kbd>U</kbd>'; q('#drive-state').textContent = this.loading ? 'Loading' : shop ? 'In the paint shop' : waiting ? `Waiting for the ${this.kind}` : text;
    const game = this.play?.mode; if (game && !this.loading) { q('#drive-state').textContent = game.name; q('#drive-main').innerHTML = 'Back to the game <kbd>F4</kbd>'; q('#drive-main').disabled = false; } else q('#drive-main').innerHTML = (s === 'off' ? 'Go outside' : shop ? 'Drive out' : s === 'drive' || s === 'ride' ? (this.leaving ? 'Stopping…' : this.getOff) : s === 'walkTo' ? 'Stay here' : s === 'foot' || s === 'seat' ? this.getOn : text + '…') + ' <kbd>F</kbd>'; if (!game || this.loading) q('#drive-main').disabled = this.loading || s === 'seat' || ['enter', 'exit'].includes(s); q('#drive-diner').disabled = busy || ['drive', 'ride'].includes(s); q('#drive-diner').style.display = s === 'seat' ? 'none' : '';
    { const here = s === 'off' ? null : this.world?.era ?? 'now', shut = this.loading || this.away || ['enter', 'exit'].includes(s); for (const b of this.panel.querySelectorAll('[data-place]')) { const on = b.dataset.place === here; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); b.disabled = shut; } q('#drive-place-name').textContent = here ? 'You are in: ' + PLACES.find((p) => p.id === here).name + '. Click a picture to go there.' : 'Click a picture to go there.'; }
    q('#drive-clean').style.display = this.dirt?.isDirty || this.own?.mire?.isDirty ? '' : 'none'; q('#drive-more').style.display = s === 'off' ? 'none' : ''; q('#drive-view').innerHTML = (s === 'foot' && this.over ? ['Normal view', 'Over the shoulder', 'Further back', whose(this.who) + ' eyes'][this.over.view] : VIEW_NAMES[this.view](this.who)) + ' <kbd>V</kbd>'; q('#drive-view').disabled = shop || !['drive', 'ride', 'foot'].includes(s); q('#drive-home').disabled = busy;
    q('#drive-help').textContent = shop ? 'Choose what you like in the panel on the left. Drag to look around the car. F drives out.' : s === 'drive' && this.car.airborne && this.own.spec.copter ? 'W and S: forward and back. A and D: turn. Space: up. Q: down and land. F: jump out.' : s === 'drive' && this.car.airborne ? 'W and S: faster and slower. A and D: turn. Space: up. Q: down. J: land.' : s === 'drive' && this.own?.spec.copter ? 'Hold Space to lift off. W and S: forward and back. A and D: turn. Space: up. Q: down. F gets out.' : s === 'drive' && this.play?.mode ? 'W and S: go and brake. A and D: steer. Space: handbrake. R: back on the track. E: race menu.' : s === 'drive' && this.own?.spec.auto ? 'This car drives itself. M: pick a place on the map. Space: stop and go on. W A S D: steer it yourself.' : s === 'drive' ? 'W and S: go, brake and reverse. A and D: steer. Space: handbrake. R: back to the car park.' : this.play?.mode && s === 'foot' ? 'E: pick up weapons and open crates. 1, 2, 3: weapons. Q: claymore. Stay inside the zone. G: the menu of the game.' : s === 'ride' ? (this.passenger ? this.spec.saddle ? 'You are on the back seat. W slides forward to the handlebars, F gets off.' : 'You are in the passenger seat. W slides over to the wheel, F gets out.' : `${this.other} is driving. V changes the view, F asks to stop and gets ${this.spec.saddle ? 'off' : 'out'}.`) : s === 'seat' ? 'Press a number to order, Space to eat or drink. E stands up.' : s === 'foot' && this.visit.inside ? 'WASD walks. Walk up to a seat, a machine or the door and press E.' : waiting ? `${this.other} has to stop first. Then ${this.who} walks over and gets in.` : s === 'foot' && this.armed?.gun === 'hose' ? 'Hold the left mouse button for water, the right one for a wide spray. Walk around the vehicle until the mud is gone. E hangs the hose up.' : s === 'foot' && this.own?.mire?.isDirty ? `Your ${this.own.spec.saddle ? this.own.spec.kind : 'car'} is muddy. Park it in the blue WASH bay at the edge of the car park and press E at the hose. F gets you in.` : s === 'foot' ? (this.own?.spec.saddle ? `WASD walks, F gets on the ${this.own.spec.kind}. Hold F and push toward the front or back seat to take that one. E uses things and talks to people.` : 'WASD walks, F gets in the car. Hold F and push toward a door to take that door. E uses things and talks to people.') : 'Outside you can walk around, drive, race and play.';
    q('#drive-when').style.display = s === 'off' ? 'none' : ''; q('#drive-when span').textContent = (Math.abs(this.shift) < 9e7 ? 'Today, ' : '') + inWords(this.when()); q('#drive-today').style.display = Math.abs(this.shift) < 9e7 ? 'none' : ''; q('#drive-today').disabled = q('#two-follow').disabled = this.loading || this.away; q('#two-follow').style.display = this.otherTime ? '' : 'none'; q('#two-follow').textContent = `Go to ${this.other}'s time`;
    { const own = this.own?.state, can = s !== 'off' && !!this.spec?.flies && !(this.guest && this.inCar), field = q('#drive-date'), set = can && own?.set; q('#drive-to').style.display = q('#drive-to-text').style.display = can ? '' : 'none'; if (can && document.activeElement !== field) field.value = set ? new Date(own.dest).toISOString().slice(0, 16) : ''; q('#drive-to-text').textContent = set ? `Drive at 88 mph to arrive on ${inWords(own.dest)}.` : 'Pick any past or future date, then drive at 88 mph.'; }
    q('#drive-extra').style.display = s === 'off' ? 'none' : ''; q('#drive-head').classList.toggle('active', this.sw.head); q('#drive-night').classList.toggle('active', this.dark); q('#drive-mute').innerHTML = (this.sound.muted ? 'Unmute' : 'Mute') + ' <kbd>I</kbd>';
    const t = this.two, show = (id, on) => { q(id).style.display = on ? '' : 'none'; }; q('#two-state').textContent = { none: 'Off', typing: 'Join', opening: 'Connecting', waiting: 'Waiting', joining: 'Connecting', on: 'Connected' }[t]; show('#two-start', t === 'none'); show('#two-form', t === 'typing'); show('#two-show', t === 'waiting'); show('#two-leave', t !== 'none'); q('#two-show').textContent = this.sign.querySelector('b').textContent = t === 'waiting' ? this.net.code : ''; this.sign.classList.toggle('hidden', t !== 'waiting'); q('#two-leave').textContent = t === 'on' ? 'Disconnect' : 'Cancel';
    q('#two-help').textContent = { none: 'One of you creates a game and reads out the code. The other one joins with it.', typing: 'Type the four digits the other player sees.', opening: 'Getting a code…', waiting: 'Read this code to the other player. They choose Join a game and type it in.', joining: 'Connecting to the other player…', on: `You are connected with ${this.other}. Each of you has a vehicle, or press U to ride together in one. T opens the chat.` }[t];
    this.hud.classList.toggle('hidden', shop || (s !== 'drive' && s !== 'ride')); this.hud.querySelector('.keys').innerHTML = this.play?.mode?.keys ? this.play.mode.keys : s === 'ride' ? (this.passenger ? `<kbd>W</kbd> to the ${this.spec.saddle ? 'front' : 'wheel'} ` : '') + `<kbd>V</kbd> view <kbd>M</kbd> map <kbd>I</kbd> mute <kbd>F</kbd> ${this.getOff.toLowerCase()}` : this.own?.spec.copter ? (this.car.airborne ? '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> fly <kbd>Space</kbd> up <kbd>Q</kbd> down <kbd>L</kbd> lights <kbd>V</kbd> view <kbd>M</kbd> map <kbd>F</kbd> jump out' : 'hold <kbd>Space</kbd> lift off <kbd>L</kbd> lights <kbd>V</kbd> view <kbd>M</kbd> map <kbd>F</kbd> get out') : this.car?.airborne ? '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> fly <kbd>Space</kbd> up <kbd>Q</kbd> down <kbd>J</kbd> land <kbd>V</kbd> view' : this.own?.spec.auto ? '<kbd>M</kbd> where to <kbd>Space</kbd> stop, go on <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> steer yourself <kbd>L</kbd> lights <kbd>G</kbd> horn <kbd>V</kbd> view <kbd>F</kbd> ' + this.getOff.toLowerCase() : (this.own?.spec.flies ? '<kbd>J</kbd> fly ' : '') + '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> drive <kbd>Space</kbd> handbrake <kbd>L</kbd> lights <kbd>Z</kbd><kbd>X</kbd> signals <kbd>G</kbd> horn <kbd>V</kbd> view <kbd>M</kbd> map <kbd>F</kbd> ' + this.getOff.toLowerCase();
    this.armed?.refresh(); this.menu?.sync(); this.onChange?.(s);
  }
  bindKeys() {
    addEventListener('keydown', (e) => {
      if (e.altKey || e.metaKey || e.ctrlKey || e.target?.isContentEditable || e.target?.matches?.('input:not([type=range]):not([type=checkbox]):not([type=color]),textarea,select')) return;
      if (this.active && !this.loading && !e.repeat && ['foot', 'seat'].includes(this.state)) { const k = e.code === 'Space' ? ' ' : /^(?:Digit|Numpad)([0-6])$/.exec(e.code)?.[1]; if (k && this.visit.key(k)) { e.preventDefault(); return; } }
      if (e.code === 'Space' && this.active) { e.preventDefault(); if (this.state === 'foot' && !this.loading) { if (!e.repeat) this.leap(); return; } this.keys.add('hand'); return; }
      if (e.code === 'KeyQ' && this.state === 'drive') { this.keys.add('down'); return; }
      if (e.repeat) return;
      if (e.code === 'KeyF') this.doorKey(true); else if (e.code === 'KeyE') this.interact(); else if (e.code === 'KeyV' && ['drive', 'ride'].includes(this.state) && !this.garage.on) this.nextView(); else if (e.code === 'KeyB' && ['drive', 'ride', 'foot', 'seat'].includes(this.state)) this.leave();
      else if (e.code === 'KeyU') this.rideAlong(); else if (e.code === 'KeyK' && this.active) this.pickCar(CARS[(CARS.findIndex((c) => c.id === this.model) + 1) % CARS.length].id);
      else if (!this.active || this.loading) return; else if (e.code === 'KeyZ' && this.state === 'foot') this.air.key(); else if (e.code === 'KeyC' && this.state === 'foot' && this.air.on) this.air.swing(); else if (e.code === 'KeyL') this.lights(); else if (e.code === 'KeyN') this.setNight(!this.dark); else if (e.code === 'KeyI') this.mute();
      else if (this.state !== 'drive' || this.garage.on) return; else if (e.code === 'KeyJ') this.liftOff(); else if (e.code === 'KeyG') this.keys.add('horn'); else if (e.code === 'KeyZ') this.signal('left'); else if (e.code === 'KeyX') this.signal('right');
    });
    addEventListener('keyup', (e) => { if (e.code === 'Space') this.keys.delete('hand'); if (e.code === 'KeyG') this.keys.delete('horn'); if (e.code === 'KeyQ') this.keys.delete('down'); if (e.code === 'KeyF') this.doorKey(false); if (e.code === 'KeyE') this.use.let(); }); addEventListener('blur', () => { this.keys.clear(); this.fDown = null; });
  }
  /** Somebody who lies there is long: head and feet stay out of walls and trunks as well. */
  lieOut(p) { const y = this.walk.root.rotation.y, s = Math.sin(y), c = Math.cos(y), k = this.walk.prone.low; for (const far of [.72, -.72]) { const q = p.clone(); q.x += s * far * k; q.z += c * far * k; const x = q.x, z = q.z; this.map.keepOut(q, .16); this.visit.floor(q, .16); this.car.pushOut(q); for (const o of this.car.parked) o.pushOut(q); p.x += q.x - x; p.z += q.z - z; } }
  /** A jump, on foot. */
  leap() { if (this.air.space()) return; if (this.play.mode?.hop?.()) return; if (!this.armed.down && this.walk.leap()) this.sound.once('hop', undefined, .5); }
  /** E: whatever is in front of you. */
  interact() { if (this.loading || this.away) return; if (this.state === 'foot' && this.air.canopy()) return; if (this.armed.down) { const m = this.play.mode; if (m?.menu && (m.once || m.stay)) m.menu(); return; } if (this.state === 'drive' && this.play.mode?.menu) { this.play.mode.menu(); return; } if (this.state === 'foot' && this.use.press()) return; if (this.state === 'foot' && this.armed.gun === 'hose') { this.armed.stow(); return; } if (this.state === 'foot' || this.state === 'seat') { if (this.visit.use()) return; } else if (this.garage.on) this.garage.driveOut(); else if (this.inCar && !this.toldF) { this.toldF = true; this.toast(this.spec.saddle ? `F gets off the ${this.kind}.` : 'F gets out of the car.', 'info', 3000); } }
  /** F: in and out of the cars. Tapped: into the nearest one, through the nearest door. Held while pushing toward a door: through that door, and that is where you stay. */
  doorKey(on) {
    if (!on) { const f = this.fDown; this.fDown = null; if (f && !f.used && this.state === 'foot') this.toDoor(this.closest(), true); return; }
    if (this.loading || this.elsewhere() || this.walk.jump.flying || this.armed.down || this.armed.out) return; if (this.garage.on) { this.garage.driveOut(); return; } const s = this.state; if (s === 'off') { this.start(); return; }
    if (s === 'foot' && this.air.board()) return; if (this.stops(s === 'foot' ? 'car' : 'out')) return;
    if ((s === 'drive' || s === 'ride') && this.spec.copter && (this.hostCar.lift > 2.5 || (this.hostCar.lift > 1.2 && !this.hostCar.clear))) { this.jumpOut(); return; }
    this.fDown = { t: this.time, used: s !== 'foot' }; if (s === 'drive') { this.leaving = !this.leaving; this.then = null; this.refresh(); } else if (s === 'ride') this.askToStop(); else if (s === 'walkTo') this.stayOut();
  }
  /** Both doors of every car: whose it is, which side (1 the driver's), and where. */
  doors() { const list = []; for (const [car, spec, theirs] of [[this.car, this.own.spec, false], ...(this.remote && !this.apart ? [[this.remote.car, this.remote.view.spec, true]] : [])]) if (!car.gone && !(spec.copter && car.lift > .3)) for (const side of [1, -1]) { const [x, z] = car.at(side * spec.half[0] * .9, (side < 0 && spec.rear ? spec.rear : spec).mark.z + (spec.saddle ? 0 : .25)); list.push({ theirs, side, x, z }); } if (!this.play.mode) for (const e of this.parked ?? []) for (const side of [1, -1]) { const { car } = e, { spec } = car, [x, z] = car.at(side * spec.half[0] * .9, (side < 0 && spec.rear ? spec.rear : spec).mark.z + (spec.saddle ? 0 : .25)); list.push({ theirs: false, side, x, z, parked: e }); } return list; }
  /** The door in the direction somebody pushes. */
  doorToward(way) { const p = this.walk.root.position; let best = null, least = .2; for (const d of this.doors()) { const dx = d.x - p.x, dz = d.z - p.z, far = Math.hypot(dx, dz), s = (dx * way.x + dz * way.z) / (far || 1); if (far > 16 || (s < .45 && far > .7)) continue; const n = s - far * .06; if (n > least) { least = n; best = d; } } return best; }
  /** Without a direction: the nearest door of all, on whichever side. A seat that is taken or locked does not count while there is another way; the other player's car only counts while you are near it. */
  closest() { const p = this.walk.root.position, far = (d) => Math.hypot(d.x - p.x, d.z - p.z), f = this.remote?.flags ?? {}, can = (d) => (d.parked ? d.side > 0 || !d.parked.car.spec.saddle : d.theirs ? far(d) < 12 && !f.aboard && !f.locked && !f.passenger : d.side > 0 || !(f.aboard || this.spec.saddle)), all = this.doors(), open = all.filter(can); return (open.length ? open : all).reduce((a, b) => (!a || far(b) < far(a) ? b : a), null); }
  /** tapped: nobody chose a side, so from the passenger's door you go on to the wheel. */
  toDoor(d, tapped = false) {
    this.across = false; if (!d || this.state !== 'foot') return; if (d.parked) { if (this.remote?.flags.aboard) { this.toast(`${this.other} is sitting in your ${this.kind}.`, 'info', 3000); return; } if (!d.parked.on || this.loading) return; this.spawner.swap(d.parked); d = { theirs: false, side: d.side }; } if (d.theirs) { if (d.side > 0 && !tapped) this.toast(`${this.other} drives that car. You get in on the other side.`, 'info', 3500); this.rideAlong(); return; }
    if (d.side < 0 && this.remote?.flags.aboard) { this.toast(`${this.other} is sitting there.`, 'info', 3000); return; } this.walkToCar(false, d.side < 0); this.across = tapped && d.side < 0 && this.state === 'walkTo';
  }
  /** Which way the keys push, on the ground, seen from the camera. */
  pushing() { const h = this.walk.held, on = (...k) => k.some((x) => h.has(x)), v = V(on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), 0, on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp')); return v.lengthSq() ? v.normalize().applyAxisAngle(Y, this.over.azimuth ?? this.stage.controls.getAzimuthalAngle()) : null; }
  /** Gets out: on your own side, or through the door that A or D points at while F is held. */
  getOut() {
    const h = this.walk.held, l = h.has('KeyA') || h.has('ArrowLeft'), r = h.has('KeyD') || h.has('ArrowRight'), want = this.fDown && l !== r ? (l ? 1 : -1) : this.side; this.leaving = false;
    if (want !== this.side && !this.guest && !this.remote?.flags.aboard) { this.passenger = want < 0; this.hold(.7); this.ridePlace(); this.sit(this.passenger); } this.openUp(this.side < 0); this.keys.clear(); this.clock = this.entry.end; this.hold(.16); this.state = 'exit'; this.fly('entry', .7); this.refresh();
  }
  /** Out of the helicopter high up: you fall with its speed, and it stays there in the air. */
  jumpOut() {
    const c = this.hostCar, r = this.walk.root, s = this.side, M = this.body.matrixWorld, p = V(s * 1.45, .75, .45).applyMatrix4(M), out = V(s * 3.4, 1.6, .4).transformDirection(M).multiplyScalar(3.4); this.air.prepare(); this.hold(.35); this.hair.ride(false); this.walk.reset(); r.position.copy(p); r.rotation.set(0, c.yaw + s * .9, 0); r.updateMatrixWorld(true);
    if (this.guest) this.net?.tellOther({ t: 'sit', on: false }); this.open2 = 0; this.old = null; this.guest = this.passenger = this.waiting = this.leaving = false; this.keys.clear(); this.fDown = this.then = null; this.state = 'foot'; if (!this.over.view) this.over.set(1, true); this.over.yaw = c.yaw; this.air.v.set(c.vx + out.x, (c.rise ?? 0) * .5 + 2.2, c.vz + out.z); this.air.o = { yaw: c.yaw }; this.air.deck = false; this.air.enter(FALL); this.empty = 0; this.sound.once('hop', undefined, .8); this.cut('foot'); this.resetHair(); this.refresh();
  }
  /** Up into the helicopter you hang from: at the stick of your own, or beside the other player. */
  climbIn(view) {
    if (this.loading || this.state !== 'foot') return; const mine = view === this.own; if (!mine && view === this.remote?.view) { const f = this.remote.flags; if (f.aboard || f.passenger || f.locked) { this.toast(f.locked ? `${this.other} has locked it.` : `${this.other} is sitting there.`, 'info', 3000); return; } } else if (!mine) { this.takeOver(view); return; }
    const c = this.car; this.air.clear(); this.old = null; this.hold(.45); if (mine) { this.atWheel(); c.flying = true; this.toast('You are at the stick. Space goes up, Q goes down.', 'ok', 3500); }
    else { const w = this.walk; w.auto = null; w.held.clear(); w.reset(); w.root.rotation.set(0, 0, 0); this.guest = true; this.passenger = this.waiting = this.leaving = this.pending = false; this.then = this.path = this.fDown = null; this.state = 'ride'; this.sit(true); this.hair.ride(true); this.clock = this.entry.seconds; this.seat.lean = this.seat.push = 0; this.hostView.live(); this.ridePlace(); this.net?.tellOther({ t: 'sit', on: true }); this.lookX = this.lookY = 0; this.cut('follow'); this.resetHair(); this.refresh(); }
    this.sound.once('land', undefined, .8);
  }
  /** The helicopter that flies about by itself becomes yours; what you had stays where it is. */
  takeOver(view) {
    const T = this.air.traffic; if (view !== T.copter?.view) return; if (this.remote?.flags.aboard) { this.toast(`${this.other} is sitting in your ${this.kind}.`, 'info', 3000); return; } const { car } = T.taken(), e = { id: Math.random().toString(36).slice(2, 10).padEnd(6, '0'), kind: 'car', what: 'copter', view, car, x: car.x, z: car.z, yaw: car.yaw, on: true }; this.spawner.list.push(e); this.spawner.swap(e); this.net?.tellOther({ t: 'air', take: 1 }); this.climbIn(this.own);
  }
  /** Nobody is in the helicopter up there: it waits a while, then it comes down by itself. */
  hovers(dt, input) {
    const c = this.car; if (this.state === 'drive' || !this.own.spec.copter) { this.empty = 0; return input; } if (!c.airborne) { if (this.empty) { this.empty = 0; this.running = false; } return input; } this.empty = (this.empty ?? 0) + dt; const a = this.air, held = (a.on && a.at?.view === this.own) || (a.hook?.view === this.own) || this.air.their.u?.w === 2; if (held) this.empty = Math.min(this.empty, 25); return { drive: 0, steer: 0, rise: this.empty > 40 ? -.45 : 0, run: true };
  }
  get starter() { return this.spec.auto ? 'podon' : this.spec.copter ? 'whirr' : 'start'; }
  /** From the passenger seat of your own car to the wheel. */
  slideOver() { this.hold(.8); this.passenger = false; this.sit(false); this.ridePlace(); this.closeUp(true); this.state = 'drive'; this.leaving = this.engineOff = false; this.ignition = .75; this.sound.once(this.starter); this.seat.lean = this.seat.push = this.seat.foot = 0; this.fly(this.view, .8); this.refresh(); }

  /** J: up into the air, or down again. */
  liftOff() {
    if (this.elsewhere() || (this.state === 'drive' && this.stops('fly'))) return; const c = this.car; if (this.guest && this.inCar) { this.toast('Only the driver can fly the car.', 'info', 2500); return; } if (this.state !== 'drive' || this.leaving) return; if (this.own.spec.copter) { if (c.airborne) { if (c.flying) c.land(); else c.takeOff(); } else if (!this.running || (c.rotor ?? 0) < .8) { if (this.engineOff) this.ignite(); this.toast('One moment, the rotor is still speeding up.', 'info', 2000); } else c.takeOff(); this.refresh(); return; } if (!this.own.spec.flies) { this.toast('Only the Timewing and the helicopter can fly. Press K to change cars.', 'info', 3500); return; }
    if (c.flying) c.land(); else { if (!this.running) { if (this.engineOff) this.ignite(); this.toast('One moment, the engine is starting.', 'info', 2000); return; } if (!c.airborne) this.sound.once('lift'); c.takeOff(); if (!this.flewOnce) { this.flewOnce = true; this.toast('Flying: Space goes up, Q goes down, W A S D steer. J lands.', 'info', 7000); } } this.own.controls.kick('flight'); this.refresh();
  }
  ignite() { this.engineOff = false; this.running = false; this.ignition = .60; this.sound.once(this.starter); }
  lights() { if (this.elsewhere()) return; if (this.guest && this.inCar) { this.toast('Only the driver can use the lights.', 'info', 2500); return; } this.sw.head = !this.sw.head; this.sound.once('tick', undefined, .5); this.refresh(); }
  mute() { this.sound.muted = !this.sound.muted; this.sound.save(); this.refresh(); }
  /** Opens the way for somebody getting in or out: soft top and window on that side go down. */
  openUp(guest) { const s = this.own.state, { gull, roof, auto } = this.own.spec; if (gull || auto) return; if (!roof) s.top = 0; s[guest ? 'winR' : 'winL'] = 0; }
  /** Closes that window again in a car with a fixed roof, once the door is shut. */
  closeUp(guest) { if (this.own.spec.roof && !this.own.spec.gull) this.own.state[guest ? 'winR' : 'winL'] = 1; }
  /** The colour a car of ours has now: the one chosen for it, or null for the original. The joining player's car is red until a colour is chosen, except the steel car, which is always bare steel. */
  coatOf(id) { if (this.special && id === this.model) return this.special.colour; const p = this.paints[id]; return p === 'original' ? null : p ?? (carById(id).bare ? null : this.coat); }
  setPaint(c, done = true) { if (this.special) { this.special.colour = c === 'original' ? null : c; this.paintOwn(); if (done) this.tellPaint(); this.refresh(); return; } this.paints[this.model] = c; if (this.own?.spec.id === this.model) this.paintOwn(); if (done) { savePaint(this.model, c); this.tellPaint(); } this.refresh(); }
  /** Your car as it was chosen: colour, and everything from the shop. */
  /** How this car was set up in the shop: null as built. */
  tuneOf(id) { return (this.tunes ??= loadTunes(CARS))[id] ?? null; }
  /** Changes some of its numbers. null: back to the original ones. done: false while a slider is still being moved. */
  setTune(part, done = true) { const { spec } = this.own, t = part && readTune(spec, { ...this.tuneOf(spec.id), ...part }); if (t) this.tunes[spec.id] = t; else { this.tuneOf(spec.id); delete this.tunes[spec.id]; } this.tuneUp(); if (done) saveTune(CARS, spec, t); }
  tuneUp() { const { spec } = this.own, t = this.special ? null : this.tuneOf(spec.id); this.car.tuned = t ? feelOf(spec, t) : null; }
  paintOwn() { this.tuneUp(); const { id } = this.own.spec; this.own.paint(this.coatOf(id), this.garage.lookOf(id), this.garage.pics); this.garage.fetch(id); }
  tellPaint() { this.net?.tellOther({ t: 'paint', c: CARS.map((c) => this.coatOf(c.id)) }); }
  signal(side) { const on = !this.sw[side]; this.sw.left = this.sw.right = false; this.sw[side] = on; this.turned = false; }
  setNight(on, tell = true) { this.dark = on; if (on && this.state === 'drive') this.sw.head = true; if (tell) this.net?.tellOther({ t: 'night', on }); this.refresh(); }

  // ---------------------------------------------------------------- other times
  /** The date in the world around you. shift: how far that is from the real date. */
  when() { return today() + this.shift; }
  /** True while the other player is in another time, so you cannot see or meet each other. */
  get apart() { return this.otherTime || (this.together && !!this.track?.on !== !!this.theirTrack); }
  get together() { return !!this.remote && !this.remote.flags.aboard && !(this.guest && this.inCar); }
  get otherTime() { return this.together && Math.abs(this.shift - this.theirShift) > 1.3e8; }
  /** Where the other player is, when that is somewhere else. */
  get whereabouts() { return this.otherTime ? `in ${inWords(today() + this.theirShift)}. Go to that time first` : this.theirTrack ? 'at the race track' : 'still at the car park'; }
  tellTrack(on) { this.net?.tellOther({ t: 'track', on }); if (this.remote) this.remote.car.was = this.apart || this.remote.flags.gone; }
  /** True, with a word about it, when a game does not allow something now. */
  stops(what) { if (!this.play?.blocks(what)) return false; this.toast(this.play.mode.why, 'info', 2600); return true; }
  /** Gets another time ready while the car is away. */
  async prepareTime(ms) {
    if (!this.world) return; if (this.world.who !== this.stage.avatar) this.world.person(this.stage.avatar); await loadTime(eraOf(ms, today())); if (!this.world) return; const e = this.world.prepare(eraOf(ms, today())); if (e?.diner) await this.visit.prepare().catch((x) => console.error(x)); if (!e || e.warm) return; e.warm = true; const r = this.stage.renderer; const maps = new Set(); e.root.traverse((o) => { for (const m of [o.material].flat()) for (const t of [m?.map, m?.emissiveMap, m?.uniforms?.map?.value]) if (t?.isTexture) maps.add(t); }); for (const t of maps) { await new Promise(requestAnimationFrame); r.initTexture(t); } await new Promise(requestAnimationFrame); await this.stage.compiled(e.root);
  }
  /** Changes the world around you to a date. You stay exactly where you are. */
  goTo(ms, words = true) {
    if (!timeReady(eraOf(ms, today()))) { this.prepareTime(ms).then(() => this.goTo(ms, words)); return; }
    if (this.world.who !== this.stage.avatar) this.world.person(this.stage.avatar); this.shift = Math.abs(ms - today()) < 6e4 ? 0 : ms - today(); const id = eraOf(ms, today()), was = this.world.era; this.world.go(id, ms, today(), this.stage, this.night); this.visit.moved(this.world.eras.get(id)); this.garage.moved(); this.armed.place(); this.play.place(); this.armed.fx?.clear(); this.fx.clear(); this.world.resetThings(); this.net?.tellOther({ t: 'time', ms: this.shift }); if (this.remote) this.remote.car.was = this.apart || this.remote.flags.gone;
    const s = this.own.state; if (Math.abs(s.now - ms) > 6e4) { s.now = ms; } this.setNight(isDark(ms), !this.apart); this.clearSpot(); if (!this.inCar) { const p = this.walk.root.position; if (this.map.outside(p.x, p.z)) { const q = this.map.onRoad(p.x, p.z); p.x = q.x + q.dz * 7; p.z = q.z - q.dx * 7; } this.map.standing(p); this.car.pushOut(p); this.path = null; } if (words) this.toast(`You are now in ${inWords(ms)}. ${id === 'now' ? (was === 'now' ? 'The place still looks the same.' : 'Everything is as you know it.') : ERAS[id].words}`, 'ok', 7000); this.refresh();
  }
  /** Something may stand where the car is now: move it to the nearest free place on the road. */
  clearSpot() {
    const c = this.car, hit = () => c.spec.circles.some(([a, r]) => { const [x, z] = c.at(0, a), y = c.y; return this.map.near(x, z).some((o) => o.top > y + .3 && Math.hypot(o.x - x, o.z - z) < o.r + r); }); if (!hit() && !this.map.blocked(c.x, c.z)) return; const p = this.map.onRoad(c.x, c.z), d = { x: p.dx, z: p.dz }, side = Math.sin(c.yaw) * d.x + Math.cos(c.yaw) * d.z < 0 ? -1 : 1, v = Math.hypot(c.vx, c.vz); c.x = p.x - d.z * 2.4 * side; c.z = p.z + d.x * 2.4 * side; c.yaw = Math.atan2(d.x * side, d.z * side); c.vx = Math.sin(c.yaw) * v; c.vz = Math.cos(c.yaw) * v; c.settle(); this.placeCar(0);
  }
  /** The date field in the panel: does the same as typing it on the keypad in the steel car. */
  travelTo(text) { const m = /^(\d{4,})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(text), s = this.own?.state; if (!s) return; if (m) { s.dest = stamp(...m.slice(1).map(Number)); s.set = 1; s.typed = ''; } else s.set = 0; this.refresh(); }
  /** A button in the panel: straight to that place, from the room as well. With somebody beside you in the steel car it sets the date, so you go together. */
  async visitPlace(p) {
    if (this.loading || this.elsewhere() || this.stops('travel')) return; const ms = arrival(p);
    if (this.state === 'off') return this.start(async () => { await this.prepareTime(ms); this.goTo(ms); this.own.state.set = 0; this.own.state.dest = this.when(); });
    if (this.world.era === p.id) { this.toast(`You are already here: ${inWords(this.when())}.`, 'info', 3000); return; }
    if (this.state === 'drive' && this.remote?.flags.aboard && this.own.spec.flies) { const s = this.own.state; s.dest = ms; s.set = 1; s.typed = ''; this.refresh(); this.toast(`${p.name} is set. Drive at 88 mph and ${this.other} comes with you.`, 'ok', 5000); return; }
    return this.stepTo(ms - today());
  }
  /** Straight to another time from the panel, without the car. */
  async stepTo(shift) {
    if (!this.active || this.loading || this.elsewhere() || this.stops('travel')) return; if (this.guest && this.inCar) { this.toast('The driver decides where to go.', 'info', 3000); return; } if (this.remote?.flags.aboard) { this.toast(`${this.other} is riding with you. Use the car, so you go together.`, 'info', 4500); return; }
    this.loading = true; this.refresh(); this.fade.classList.add('on'); await sleep(280); try { await this.prepareTime(today() + shift); await sleep(60); if (this.active) { this.goTo(today() + shift); this.own.state.set = 0; this.own.state.dest = this.when(); } await sleep(120); } finally { this.loading = false; this.fade.classList.remove('on'); this.refresh(); }
  }

  /** From the panel: to the car park in front of the diner, in 1955 if there is no diner here. */
  async toDiner() {
    if (this.loading || this.elsewhere() || this.stops('travel')) return; if (this.remote?.flags.aboard) { this.toast(`${this.other} is sitting in your car.`, 'info', 3500); return; } if (!this.active) { await this.start(async () => {}); if (this.state !== 'foot') return; } if (this.state === 'walkTo') this.stayOut(); if (this.state !== 'foot') { this.toast('Get out of the car first.', 'info', 3000); return; }
    this.loading = true; this.refresh(); this.fade.classList.add('on'); await sleep(280);
    try {
      if (this.world.eras.get(this.world.era)?.diner) await this.visit.prepare(); else { const ms = stamp(1955, 7, 16, 14, 0); await this.prepareTime(ms); await sleep(60); if (this.active) { this.goTo(ms); this.own.state.set = 0; } } if (!this.active) return;
      const r = this.walk.root, cam = this.stage.camera; this.walk.reset(); const px = this.net?.role === 'guest' ? .95 : 0; inDiner(px, 0, 7.6, r.position); r.position.y = this.map.height(r.position.x, r.position.z); r.rotation.set(0, heading(Math.PI), 0); r.updateMatrixWorld(true); this.shotName = 'foot'; this.flight = null; this.wantCut = false; this.visit.reach = this.visit.anchor = null; cam.position.copy(inDiner(px * 2.1, 1.55, 12.4)); this.stage.controls.target.copy(r.position).y += .95; this.rig = null; this.resetHair(); await sleep(150);
    } catch (e) { console.error(e); this.toast('Could not open the diner. Keep the assets folder beside this page.', 'error', 6000); } finally { this.loading = false; this.fade.classList.remove('on'); this.refresh(); }
  }

  // ---------------------------------------------------------------- two players
  hostGame() { this.openLink((l) => l.host(), 'opening'); }
  joinGame(code) { this.openLink((l) => l.join(code), 'joining'); }
  openLink(go, first) {
    if (this.net || this.loading) return; if (!this.stage.avatar) { this.two = 'none'; this.refresh(); this.toast('Load a person first.', 'warn'); return; } this.sound.start(); this.two = first; this.theirs = this.theirWho = null; this.theirShift = 0; this.garage.left(); let link; const mine = (fn) => (...a) => { if (this.net === link) fn(...a); };
    link = this.net = new Link({
      waiting: mine(() => { this.two = 'waiting'; this.dropRemote(); this.refresh(); if (this.state === 'off') this.start(); }), connecting: mine(() => { this.two = 'joining'; this.refresh(); }), open: mine(() => this.joined(link)), voice: mine((s) => this.talk.hear(s)),
      message: mine((b) => this.remote?.receive(b, performance.now())), event: mine((m) => { this.heard(m); }),
      closed: mine((why) => { this.net = null; this.two = 'none'; this.dropRemote(); this.refresh(); if (why) this.toast(REASONS[why] ?? 'The two-player game ended.', why === 'left' ? 'info' : 'warn', 7000); }),
    }, LOCAL); go(link); this.refresh();
  }
  async joined(link) {
    this.tellWho(); while (this.loading) await sleep(60); link.tellOther({ t: 'time', ms: this.shift }); if (this.net !== link) return; const guest = link.role === 'guest'; this.startAt = guest ? START2 : START;
    if (this.state === 'off') await this.start(); else if (guest) this.reset(true); if (this.net !== link || !this.active) { link.end(); return; }
    this.tellWho(); for (let i = 0; i < 12 && !this.theirWho; i++) await sleep(60);
    const body = await this.theirBody(), source = await this.source(this.model); if (this.net !== link || !this.active) { link.end(); return; }
    // the lamp that stands in for the one of their car goes in the moment that car is there: one lamp less, and everything in sight would have to be got ready again
    this.remote = new Remote({ settle: (o) => this.stage.compiled(o), shown: () => this.spareBeam.removeFromParent(), worn: () => this.attired(true), scene: this.stage.scene, avatar: body, source, fetch: (id) => this.source(id), map: this.map, colour: guest ? null : '#8f0d12', start: guest ? START : START2, name: guest ? 'Player 1' : 'Player 2' }); this.remote.styled = this.theirHair ?? null; this.remote.clad = this.theirOutfit ?? ''; if (!this.play.mode) this.car.others = [this.remote.car]; if (this.track?.on) this.tellTrack(true);
    if (this.theirs) this.remote.paint(this.theirs); this.remote.dress(this.garage.theirs, this.garage.other); this.remote.print(this.theirPrints ?? [], this.garage.other); this.coat = guest ? '#8f0d12' : null; this.paintOwn(); this.tellPaint(); this.garage.greet(); this.spawner?.met(); this.two = 'on'; this.play.place(); this.armed.met(); this.visit.greet(); this.stay.greet(); this.venues.greet(); this.cabin.sent = null; if (!guest) link.tellOther({ t: 'night', on: this.dark }); this.refresh(); const they = personById(this.theirWho ?? 'jade').name; this.toast(they === this.who ? `Connected. You are both ${they} now.` : `Connected. You are ${this.who}, ${this.other} is ${they}.`, 'ok', 4000); this.talk.met();
  }
  dropRemote() { this.theirTrack = false; this.talk.gone(); if (!this.remote) return; this.spawner?.left(); if (this.guest) this.stepOff(); this.then = null; this.own?.door2(0); this.remote.dispose(); this.remote = null; this.play.met(); this.armed.met(); this.voices?.other?.stop(); if (this.voices) this.voices.other = null; if (this.car && !this.play.mode) this.car.others = []; this.world?.root.add(this.spareBeam); this.coat = null; this.garage.left(); if (this.own) this.paintOwn(); this.startAt = START; }
  leaveGame() { this.net?.end(); }
  /** Something the other player's app says. It comes from another computer, so only these few words count. */
  heard(m) {
    if (m.t === 'talk') { this.talk.heard(m); return; } if (this.onApi?.(m)) return;
    if (m.t === 'night' && typeof m.on === 'boolean') { if (!this.apart) this.setNight(m.on, false); }
    else if (m.t === 'dest' && Number.isFinite(m.ms)) { if (this.guest && this.inCar) setTimeout(() => this.guest && this.prepareTime(today() + clamp(m.ms, -7e13, 3e14)), 900); }
    else if (m.t === 'time' && Number.isFinite(m.ms)) {
      const was = this.otherTime; this.theirShift = clamp(m.ms, -7e13, 3e14); const go = () => this.goTo(today() + this.theirShift); if (this.guest && this.inCar) { if (this.hostCar.gone) this.follow = go; else if (Math.abs(this.shift - this.theirShift) > 6e4) go(); }
      else if (this.otherTime !== was || this.otherTime) { this.toast(this.otherTime ? `${this.other} is now in ${inWords(today() + this.theirShift)}.` : `${this.other} is in your time again.`, 'info', 6000); if (!this.apart) { this.visit.greet(); this.stay.greet(); this.venues.greet(); } } this.refresh();
    }
    else if (m.t === 'track' && typeof m.on === 'boolean') { this.theirTrack = m.on; this.refresh(); } else if (this.armed.heardFrom(m) || this.play.heard(m)) return; else if (m.t === 'diner') this.visit.heard(m); else if (m.t === 'home') this.stay.heard(m); else if (m.t === 'venue') this.venues.heard(m); else if (this.garage.heard(m)) return;
    else if (['press', 'cabin', 'call', 'jump', 'door'].includes(m.t)) this.cabin.heard(m); else if (m.t === 'trip') this.trip.heard(m); else if (m.t === 'gates') this.gates.heard(m); else if (m.t === 'air') this.air.heard(m); else if (m.t === 'skate') this.skate.heard(m); else if (m.t === 'tennis') this.tennis.heard(m);
    else if (m.t === 'paint') { const c = readCoats(m.c); if (c) { this.theirs = c; this.remote?.paint(c); } }
    else if (m.t === 'who' && personById(m.p)) { const hair = this.theirHair = readHair(m.h), outfit = this.theirOutfit = readOutfit(m.p, m.o), prints = this.theirPrints = readPrints(m.s); for (const id of this.garage.other.missing(prints.map((p) => p.id))) this.net?.tellOther({ t: 'need', id }); if (this.theirWho === m.p) { this.remote?.comb(hair); this.remote?.clothe(outfit); this.remote?.print(prints, this.garage.other); return; } this.theirWho = m.p; if (this.active) this.play.place(); const r = this.remote; if (r) loadPerson(m.p).then((a) => { if (this.remote === r && this.theirWho === m.p) { r.print(this.theirPrints, this.garage.other); r.be(a, this.theirHair, this.theirOutfit); } }).catch((e) => console.error(e)); }
    else if (m.t === 'wash') { if (m.only !== 'car') this.remote?.dirt?.wash(); if (m.only !== 'me') this.remote?.view.mire?.wash(); } else if (m.t === 'spawn') this.spawner?.heard(m);
    else if (m.t === 'sit' && this.car) this.car.rollRate += m.on ? .10 : -.08;
    else if ((m.t === 'lift' || m.t === 'stop') && this.state === 'drive' && this.time > (this.told ?? -9) + 4) { this.told = this.time; this.toast(m.t === 'lift' ? `${this.other} wants to ride with you. Stop the car so they can get in.` : `${this.other} wants to get out. Stop the car.`, 'info', 6000); }
  }
  /** U: get in beside the other player, or out again. */
  rideAlong() {
    if (this.loading || !this.active || this.elsewhere() || this.armed.down || this.stops('ride')) return; if (this.garage.on) { this.toast('Drive out of the shop first.', 'info', 3000); return; } const s = this.state; if (!this.remote) { this.toast('Two players: connect first, then ride together.', 'info', 3500); return; }
    if (this.apart) { this.toast(`${this.other} is ${this.whereabouts}.`, 'info', 5000); return; }
    if (s === 'ride') this.askToStop(); else if (s === 'walkTo' && this.guest) this.stayOut();
    else if (this.remote.flags.aboard) this.toast(`${this.other} is riding with you, so you drive.`, 'info', 3500);
    else if (this.remote.flags.locked) this.toast(`${this.other} has locked the doors.`, 'info', 3500); else if (this.remote.flags.passenger) this.toast(`${this.other} is sitting there.`, 'info', 3000);
    else if (s === 'drive') { this.leaving = true; this.then = 'ride'; this.refresh(); } else if (s === 'foot') this.walkToCar(true);
  }
  stayOut() { this.closeUp(this.side < 0); if (this.active && this.spec.auto && this.state === 'walkTo') this.door(0); this.guest = this.passenger = this.waiting = false; this.walk.auto = null; this.state = 'foot'; this.refresh(); }
  askToStop() { this.leaving = !this.leaving; if (this.leaving && (this.hostCar.speed > .3 || this.hostCar.lift > 0)) this.net?.tellOther({ t: 'stop' }); this.refresh(); }
  /** Puts Jade on her feet beside her own car, straight away. */
  stepOff() {
    const was = this.inCar; this.guest = this.passenger = this.waiting = this.leaving = false; if (!this.active || !this.guestWas(was)) return;
    this.hair.ride(false); this.old = null; this.pending = false; this.walk.reset(); this.beside(); this.snap = true; this.resetHair(); this.refresh();
  }
  guestWas(inCar) { if (!inCar) { this.walk.auto = null; if (this.state === 'walkTo') this.state = 'foot'; this.refresh(); } return inCar; }
  beside() { this.walk.auto = null; const p = this.toWorld(2.2, -2.2); this.walk.root.position.set(p.x, this.map.height(p.x, p.z), p.z); this.walk.root.rotation.set(0, this.car.yaw + Math.PI, 0); this.state = 'foot'; this.cut('foot'); }

  // ---------------------------------------------------------------- loading
  load() { return this.loads ??= this.build().catch((e) => { this.loads = null; throw e; }); }
  async build() {
    if (this.world) return;
    const T = this.timing = {}; let t0 = performance.now(); const lap = (n) => { const t = performance.now(); T[n] = Math.round(t - t0); t0 = t; this.progress?.(n); };
    const source = await this.source(this.model); lap('car'); this.map = new DriveMap(); lap('map'); await new Promise((r) => setTimeout(r));
    await Promise.all(['landtex', 'landnature', 'landnow', 'landtown', 'landhome', 'landhomein', 'landsalon', 'landarcade'].map(loadPack)); lap('landscape'); await hallPictures(this.stage.renderer, this.map.sites.find((s) => s.id === 'arcade')); const world = new World(this.stage.renderer, this.map, this.stage.photo.sky); world.hold = await this.stage.alone(world.sky); await calmly(world.steps()); this.world = world; this.fx = new TimeFx(this.world.root, this.map); this.car = new Car(this.map, START, source.spec); this.world.root.visible = false; this.stage.scene.add(this.world.root);   // switched off until somebody goes outside: its lamps would change everything in the room
    lap('world'); this.fit(source); this.startAt ??= START;   // whoever joins straight from the room has a place of their own already
    // a second pair of headlight beams is always there, so nothing has to be rebuilt when another player joins
    this.spareBeam = new THREE.Group(); for (const b of beams()) this.spareBeam.add(b, b.target); this.spareBeam.add(new THREE.PointLight(0xffffff, 0, 2.4)); this.world.root.add(this.spareBeam); this.placeCar(0); this.garage.build(); lap('shop');
  }
  /** Reads a car's model once; every car on the road is a copy of it. */
  source(id) {
    return this.sources[id] ??= (async () => {
      const spec = carById(id), bytes = await window.jadeAsset(spec.asset), gltf = await sturdy(new GLTFLoader()).parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), ''); if (spec.bare) steel(gltf.scene); return { spec, scene: gltf.scene };
    })().catch((e) => { delete this.sources[id]; throw e; });
  }
  /** Gives Jade this car, in place of the one she has. */
  fit({ spec, scene }) {
    const old = this.own, view = this.own = new CarView(scene.clone(true), this.map, { spec, live: true, soiled: true }); view.prepare = (list) => this.stage.compiled({ traverse: (f) => list.forEach((o) => o.traverse(f)) }); this.car.spec = spec; this.car.vx = this.car.vz = this.car.turn = this.car.steer = 0; this.car.settle(); this.stage.scene.add(view.root, view.puffs.points); view.root.visible = view.puffs.points.visible = this.active;
    if (old) { if (this.mirror?.glass.parent === old.body) this.mirror.glass.removeFromParent(), this.mirror.cam.removeFromParent(); old.dispose(); view.rpm = this.running ? spec.engine.idle : 0; } this.paintOwn(); this.tellClock(); this.voices?.own?.stop(); if (this.voices) this.voices.own = null; this.placeCar(0);
  }
  /** The time circuits of the car show the date around it. */
  tellClock() { const s = this.own.state; s.now = s.dest = s.last = this.when(); s.set = 0; }
  /** One of our vehicles with a look of its own that is not kept: { name, car, colour, look }. It goes when another vehicle is chosen. */
  async showSpecial(s) { if (this.model !== s.car) { await this.pickCar(s.car); if (this.model !== s.car || this.own?.spec.id !== s.car) return false; } this.special = s; this.paintOwn(); await this.own.parts.job; this.tellPaint(); this.garage.tell(s.car); this.refresh(); return true; }
  /** K or the panel: choose the car. Outside or at the wheel it is swapped on the spot. */
  async pickCar(id) {
    const s = this.state; if (id === this.model || this.loading || this.elsewhere() || this.stops('swap')) return; const keep = () => { this.model = id; try { localStorage.setItem('jade-drive-car', id); } catch { /* storage is off */ } };
    if (s === 'off') { keep(); this.refresh(); return; }
    if (this.guest || !['foot', 'drive'].includes(s)) { this.toast(s === 'ride' ? 'Get out first, then change your own car.' : 'One moment, then change the car.', 'info', 3000); return; }
    if (this.remote?.flags.aboard) { this.toast(`${this.other} is sitting in your car.`, 'info', 3500); return; } if (this.car.airborne && s === 'foot' && this.own.spec.copter) this.car.drop(); if (this.car.airborne) { this.toast('Land first, then change the car.', 'info', 3000); return; }
    this.loading = true; this.refresh(); this.fade.classList.add('on'); await sleep(260);
    try {
      const source = await this.source(id); if (!this.active) return; const was = this.special; this.special = null; if (was) { this.garage.tell(was.car); this.tellPaint(); } keep(); this.fit(source); this.old = null; this.snap = true;
      if (s === 'drive') { this.sit(false); this.ridePlace(); if (this.garage.on) this.garage.fitted(); else this.cut(this.view); } else this.car.pushOut(this.walk.root.position); this.resetHair();
      await this.stage.compiled(this.stage.scene, true); await sleep(60);
    } catch (e) { console.error(e); this.toast('Could not load that car. Keep the assets folder beside this page.', 'error', 6000); }
    finally { this.loading = false; this.fade.classList.remove('on'); this.refresh(); }
  }
  /** Another one of your vehicles, for the phone: got ready while you go on playing, then it stands where the old one was, still unseen. True when it is there. */
  async fetchCar(id) {
    if (this.stops('swap') || this.loading) return false; try {
      const source = await this.source(id); if (!this.active || this.state !== 'foot' || this.loading || this.play.mode) return false; const was = this.special; this.special = null; if (was) { this.garage.tell(was.car); this.tellPaint(); } this.model = id; try { localStorage.setItem('jade-drive-car', id); } catch { /* storage is off */ }
      this.fit(source); const { own } = this; own.root.visible = false; this.car.hidden = true; await own.parts.job; await this.stage.compiled({ traverse: (f) => { own.root.traverse(f); own.puffs.points.traverse(f); } }, false, null, true); if (this.own !== own) return false; this.refresh(); return true;
    } catch (e) { console.error(e); this.toast('Could not load that vehicle. Keep the assets folder beside this page.', 'error', 6000); return false; } finally { this.car.hidden = false; if (this.active) this.own.root.visible = true; }
  }
  /** Takes over a vehicle that stands around, and leaves the one you had where it is. Gives back what stands there now. */
  adopt(e) {
    const { car: c, own: old, stage } = this, view = e.view, was = { what: this.model, x: c.x, z: c.z, yaw: c.yaw, view: old, on: true }; if (this.mirror?.glass.parent === old.body) { this.mirror.glass.removeFromParent(); this.mirror.cam.removeFromParent(); } old.door(0); old.door2(0); old.lamps(false); old.puffs.points.visible = false; old.puffs.points.removeFromParent();
    was.car = new Car(this.map, { x: c.x, z: c.z, yaw: c.yaw }, old.spec); if (this.special) { this.special = null; this.garage.tell(this.model); this.tellPaint(); }
    this.model = e.what; try { localStorage.setItem('jade-drive-car', this.model); } catch { /* storage is off */ } this.own = view; view.prepare = (list) => stage.compiled({ traverse: (f) => list.forEach((o) => o.traverse(f)) }); view.lamps(true); stage.scene.add(view.puffs.points); view.puffs.points.visible = view.root.visible = true; c.spec = view.spec; const high = e.car.lift > .3; Object.assign(c, { x: e.car.x, z: e.car.z, yaw: e.car.yaw, vx: high ? e.car.vx : 0, vz: high ? e.car.vz : 0, turn: 0, steer: 0, roll: 0, rollRate: 0, flying: high, lift: high ? e.car.lift : 0, high: high ? e.car.high : 0, rotor: high ? 1 : 0, rise: 0, fold: 0, bank: high ? e.car.bank : 0, nose: high ? e.car.nose : 0 }); c.settle(); this.running = false; this.paintOwn(); this.tellClock(); this.voices?.own?.stop(); if (this.voices) this.voices.own = null; this.placeCar(0); this.mirrors(); this.refresh(); return was;
  }
  /** Fits Jade's seat to the car she is about to use. */
  sit(guest) { const spec = guest && this.spec.rear ? this.spec.rear : this.spec; this.seat.car = spec; this.seat.still = undefined; this.entry = new Entry(guest ? this.seat.riding({ alone: this.alone }) : this.seat.driving(), spec, guest); }
  /** True on the seat behind an empty driver's seat. */
  get alone() { return this.passenger || !this.remote?.flags.riding || !!this.remote.flags.aboard; }
  /** From the room to the car park. You stand beside the car then. first: something to do in the dark before you see it. */
  async start(first, opening = null) {
    const avatar = this.stage.avatar; if (!avatar) { this.toast('Load a person first, then drive.', 'warn'); return; } if (!opening) full.enter();
    this.sound.start(); this.loading = true; this.refresh(); const note = opening ?? this.toast('Going outside…', 'info', 240000); let held = false;
    try {
      await this.load(); this.air.traffic.make(); await Promise.all([this.garage.prepare().catch(() => {}), this.armed.outside().catch((e) => console.error(e))]); if (this.own.spec.id !== this.model) this.fit(await this.source(this.model)); this.guest = this.waiting = false; this.seat = new Seat(avatar, this.own.spec); if (!this.seat.ready) throw Error('this model has no full skeleton');
      this.sit(false); this.fade.classList.add('on'); await new Promise((r) => setTimeout(r, 260)); this.dirtOn(avatar);
      this.stage.held = (this.stage.held ?? 0) + 1; held = true; this.stage.setOutdoor(this); this.world.root.visible = this.carRoot.visible = this.own.puffs.points.visible = true; this.running = false; this.car.reset(this.startAt); this.world.resetThings(); this.placeCar(0); this.mirrors();
      this.walk.reset(); { const m = this.map, far = (a, b) => ({ get: () => (m.wide && !m.course ? b() : a) }); this.walk.space = Object.defineProperties({}, { minX: far(-330, () => m.wide.x0 + 40), maxX: far(500, () => m.wide.x1 - 40), minZ: far(-415, () => m.wide.z0 + 40), maxZ: far(415, () => m.wide.z1 - 40) }); }
      const p = this.toWorld(3.3, 2.5); this.walk.root.position.set(p.x, this.map.height(p.x, p.z), p.z); this.walk.root.rotation.set(0, this.car.yaw + Math.PI * 1.08, 0);
      this.state = 'foot'; if (!this.over.view) this.over.set(1, true); if (first) await first(); this.cut('foot'); this.loading = false; this.resetHair(); this.play.build(); this.play.place();
      const t1 = performance.now(), way = note.textContent; await this.stage.compiled(this.stage.scene, false, (k) => { if (performance.now() - t1 > 2500) note.textContent = `Getting the graphics ready: ${Math.min(99, Math.round(k * 100))} %. Only the first time takes this long.`; }); note.textContent = way; this.stage.held--; held = false; this.timing.compile = Math.round(performance.now() - t1); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      this.timing.first = Math.round(performance.now() - t1); this.fade.classList.remove('on'); if (!first) this.toast(`You are outside. F gets into the ${this.kind}, Tab opens your bag, P your phone.`, 'info', 6000);
    } catch (err) { console.error(err); this.loading = false; this.fade.classList.remove('on'); if (this.active) this.leaveNow(); this.toast('Could not start the car: ' + err.message + '. Keep the assets folder beside this page.', 'error', 8000); }
    finally { if (held) this.stage.held--; note.remove(); this.refresh(); }
  }
  async leave() {
    if (!this.active || this.loading) return; this.loading = true; this.fade.classList.add('on'); await new Promise((r) => setTimeout(r, 260)); this.leaveNow(); this.loading = false; this.refresh(); this.fade.classList.remove('on');
  }
  leaveNow() {
    this.act?.leave(true); this.skate.clear(); this.tennis.clear(); this.state = 'off'; this.play.leave(); this.armed.calmDown(); this.garage.quit(); if (this.car) this.car.gone = this.car.was = false; this.net?.end(); this.follow = null; this.passenger = false; this.shift = 0; if (this.world && this.world.era !== 'now') { this.world.go('now', today(), today()); this.visit.moved(null); this.garage.moved(); this.fx.clear(); } if (this.own) this.tellClock(); this.guest = this.waiting = false; this.then = null; this.hair.ride(false); this.state = 'off'; this.leaving = this.engineOff = false; this.running = false; this.lookX = this.lookY = 0; this.sound.sleep(); this.sw.left = this.sw.right = false; this.blend = 1; this.old = null; this.snap = true; this.walk.auto = null; this.walk.face = null; this.walk.space = undefined; this.walk.root.rotation.set(0, 0, 0); this.walk.reset();
    if (this.world) this.world.root.visible = this.carRoot.visible = this.own.puffs.points.visible = false; this.own?.dark();
    headless(this.stage.avatar, false); this.inside = false;
    this.stage.setOutdoor(null); this.stage.applySettings(this.settings); this.over.set(0, true); this.stage.frame('full', this.stage.avatar); this.resetHair(); this.refresh();
  }
  /** R: put the car and everything that was knocked over back. */
  reset(quiet = false) {
    if (this.loading) return; if (this.play.mode?.reset) { if (!quiet) this.play.mode.reset(); return; } if (this.guest && this.inCar) { if (!quiet) this.toast('Only the driver can put the car back.', 'info', 3000); return; } if (!this.inCar) this.passenger = false; this.guest = this.waiting = false; this.garage.quit(); this.world.resetThings(); this.armed.range?.reset(); this.car.reset(this.startAt); this.car.was = false; this.own.wheelAngle = 0; this.placeCar(0); this.walk.held.clear();
    if (!this.inCar) this.beside(); else this.cut(this.state === 'drive' ? this.view : 'entry');
    this.resetHair(); this.refresh();
  }
  /** Dirt on this person's skin, clothes and hair. Everybody keeps their own until it is washed off. */
  dirtOn(avatar) { this.dirt = avatar.dirt ??= new Grime(avatar.vrm.scene); }
  /** Clean and dry again, all at once. */
  clean() { this.dirt?.wash(); this.own?.mire?.wash(); this.walk.load = 0; this.net?.tellOther({ t: 'wash' }); this.refresh(); }
  /** Another person can take over anywhere but in a car. */
  maySwap() { if (this.stops('person')) return false; if (!this.loading && ['off', 'foot', 'walkTo'].includes(this.state)) return true; this.toast(this.loading ? 'One moment, then change the person.' : this.state === 'seat' ? 'Stand up first, then change the person.' : 'Get out of the car first, then change the person.', 'info', 3500); return false; }
  swapped(avatar) {
    this.dirt = avatar.dirt ?? null; if (this.active) this.dirtOn(avatar); this.walk.load = this.dirt?.load ?? 0;    this.world?.person(avatar); if (this.active) this.play.place(); this.armed.person(avatar); this.old = null; this.snap = true; headless(avatar, false); this.inside = false; if (this.active) { this.seat = new Seat(avatar, this.spec); this.stayOut(); this.sit(false); this.shotName = 'foot'; } this.resetHair(); this.tellWho(); this.refresh();
  }
  tellWho() { const a = this.stage.avatar; this.net?.tellOther({ t: 'who', p: a?.person ?? 'jade', h: hairOf(a), o: wornBy(a), s: a?.fabric?.prints?.list ?? [] }); }
  /** Somebody has other clothes on: they get the light of the room they are in once more. */
  attired(theirs = false) { const v = this.visit; if (theirs) { v.wore2 = null; if (this.remote) this.remote.inShop = false; } else v.wore = null; }
  /** The other player's body: loaded when it is a different person, otherwise a second one of yours. */
  async theirBody() { const id = this.theirWho ?? 'jade'; return loadPerson(id); }
  /** A different model was loaded. */
  avatarChanged(avatar) { this.net?.end(); if (!this.active) return; this.old = null; this.leaveNow(); }

  /** Straight to the wheel of your own car, wherever it stands. */
  atWheel() {
    const w = this.walk; w.auto = null; w.held.clear(); w.reset(); w.root.rotation.set(0, 0, 0); this.guest = this.passenger = this.waiting = this.leaving = this.engineOff = this.pending = false; this.then = this.old = this.path = this.fDown = null; this.state = 'drive'; this.placeCar(0); this.sit(false); this.door(0); this.closeUp(false); this.hair.ride(true); this.running = true; this.clock = this.entry.seconds; this.own.wheelAngle = 0; if (!(this.own.rpm > 300)) this.own.rpm = this.own.spec.engine.idle; this.sw.left = this.sw.right = false; this.sw.head = this.dark; this.seat.lean = this.seat.push = this.seat.foot = 0; this.ridePlace(); if (this.view === 'both' || this.view === 'jade') this.view = 'follow'; this.lookX = this.lookY = 0; this.cut(this.view); this.snap = true; this.resetHair(); this.refresh();
  }
  /** Back to the car park, on foot beside the car. */
  toPark() { this.running = this.leaving = this.passenger = this.guest = this.waiting = this.pending = false; this.sw.left = this.sw.right = this.sw.head = false; this.car.reset(this.startAt); this.car.was = false; this.own.wheelAngle = 0; this.placeCar(0); this.door(0); this.walk.held.clear(); this.hair.ride(false); this.old = null; this.walk.reset(); this.beside(); this.snap = true; this.resetHair(); this.refresh(); }

  // ---------------------------------------------------------------- places
  toWorld(x, z) { const [a, b] = this.hostCar.at(x, z); return V(a, 0, b); }
  toCar(p) { const h = this.hostCar, dx = p.x - h.x, dz = p.z - h.z, s = Math.sin(h.yaw), c = Math.cos(h.yaw); return [dx * c - dz * s, dx * s + dz * c]; }
  placeCar(dt) { this.own.place(this.car, dt); }
  door(open) { if (this.side < 0) { this.hostView.door2(open); this.open2 = open; } else this.own.door(open); }
  /** Jade's root rides on the car body. */
  ridePlace() { const r = this.walk.root; r.position.copy(V(this.side * this.spec.hip.x, 0, 0).applyMatrix4(this.body.matrixWorld)); this.body.getWorldQuaternion(r.quaternion); r.updateMatrixWorld(true); }

  resetHair() { this.hairReset = 2; }

  // ---------------------------------------------------------------- pose changes without a jump
  /** Remembers the current pose, then eases from it. Call before moving Jade's root. */
  hold(seconds) {
    const a = this.stage.avatar, r = this.walk.root; r.updateMatrixWorld(true); this.old = { q: new Map([...a.bones].map(([n, b]) => [n, b.world.clone().premultiply(r.quaternion)])), hips: a.restPos('hips').clone().add(a.hipsOffset).applyMatrix4(r.matrixWorld) }; this.blend = 0; this.blendTime = seconds; this.snap = true;
  }
  ease(dt, body) {
    if (!this.old) return; this.blend = Math.min(1, this.blend + dt / this.blendTime); if (this.blend >= 1) { this.old = null; return; }
    const a = this.stage.avatar, r = this.walk.root, k = smooth(this.blend), back = r.quaternion.clone().invert(); r.updateMatrixWorld(true);
    for (const b of a.order) { const now = body.deltas[b.name] ?? (b.parent ? body.deltas[b.parent] : new THREE.Quaternion()); body.deltas[b.name] = this.old.q.get(b.name).clone().premultiply(back).slerp(now, k); }
    const hips = this.old.hips.clone().applyMatrix4(r.matrixWorld.clone().invert()).sub(a.restPos('hips')); body.offset.copy(hips.lerp(body.offset, k));
  }

  // ---------------------------------------------------------------- getting in and out
  walkToCar(guest = false, passenger = false) { if (this.state !== 'foot') return; this.guest = guest; this.passenger = passenger; this.path = null; this.waiting = false; this.state = 'walkTo'; if (guest) this.net?.tellOther({ t: 'door' }); else this.openUp(passenger); this.walk.held.clear(); this.sit(guest || passenger); this.refresh(); }
  /** Works out the way to the door. From far off she is taken there. */
  plan() {
    const at = this.toCar(this.walk.root.position), { half } = this.spec, { mark, approach } = this.place_, s = this.side; if (Math.hypot(...at) > 34 || this.visit.floor(this.walk.root.position.clone()) !== null) { this.hop(); return; }
    this.path = [...wayRound(at, [s * approach.x, approach.z], half), [s * mark.x, mark.z]]; this.waited = 0; this.fly('entry', .9);
  }
  async hop() {
    this.loading = true; this.fade.classList.add('on'); await sleep(260); if (this.state === 'walkTo') { const p = this.toWorld(this.side * 3.1, -2.2), r = this.walk.root; r.position.set(p.x, this.map.height(p.x, p.z), p.z); r.rotation.set(0, this.hostCar.yaw - this.side * 1.4, 0); this.path = null; this.cut('entry'); this.resetHair(); await sleep(120); }
    this.loading = false; this.fade.classList.remove('on'); this.refresh();
  }
  sitDown() {
    if (this.guest && (this.remote.flags.aboard || this.remote.flags.locked)) { this.toast(this.remote.flags.aboard ? `${this.other} is getting into your car, so you drive.` : `${this.other} has locked the doors.`, 'info', 3500); this.stayOut(); return; }
    this.walk.auto = null; this.walk.held.clear(); this.hold(.26); this.walk.root.rotation.set(0, 0, 0); this.ridePlace(); this.hair.ride(true); this.clock = this.entry.begin; this.cranked = null; this.state = 'enter'; if (this.guest) this.hostView.live(); this.refresh();
  }
  standUp() {
    this.hold(.30); const { mark } = this.place_, yaw = this.hostCar.yaw + this.side * mark.yaw, p = this.toWorld(this.side * mark.x, mark.z), r = this.walk.root; this.hair.ride(false); this.walk.reset(); r.position.set(p.x, this.map.height(p.x, p.z), p.z); r.rotation.set(0, yaw, 0); r.updateMatrixWorld(true); if (this.spec.auto) this.trip.after(); else this.door(0); if (!this.guest) this.closeUp(this.passenger); this.open2 = 0; this.guest = this.passenger = false; this.state = 'foot'; if (this.then === 'ride') { this.then = null; this.rideAlong(); } this.refresh();
  }
  /** One frame. Fills in Jade's pose and returns what she is doing. */
  tick(dt, body, status, live) {
    this.time += dt; breathe(this.time, !this.visit.inside && !this.air.deck); const walk = this.walk, car = this.car, down = (n) => Number([...walk.held].some((k) => ({ KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' })[k] === n));
    let input = { drive: 0, steer: 0, hand: 1 }; const stop = () => ({ drive: Math.abs(car.forward) > .3 ? -Math.sign(car.forward) : 0, steer: 0, hand: 1 });
    // the car waits while the other player gets in or out
    const held = !!this.remote?.flags.busy && performance.now() - this.remote.heard < 2500; if (held !== !!this.held) { this.held = held; if (held && this.state === 'drive') this.toast(`${this.other} is getting ${this.beside_ ? 'out' : 'in'}.`, 'info', 3500); } if (!held) this.beside_ = !!this.remote?.flags.aboard;
    if (this.garage.on) input = { drive: 0, steer: 0, hand: 0 }; else if (this.state === 'drive') { input = { drive: down('up') - down('down'), steer: down('left') - down('right'), ease: 1, hand: this.keys.has('hand') ? 1 : 0, rise: Number(this.keys.has('hand')) - Number(this.keys.has('down')) }; if (this.engineOff && (input.drive || (input.rise > 0 && this.own.spec.copter))) this.ignite(); if (!this.running) { input.drive = 0; if (!this.engineOff && (this.ignition -= dt) <= 0) { this.running = true; this.own.flare = this.own.spec.engine.idle * 1.25; } } if (car.airborne && !car.flying && input.rise > 0 && !this.leaving) { car.takeOff(); this.refresh(); } input = this.trip.input(dt, input); if (held || this.loading || this.play.blocks('go')) input = stop(); input.run = this.running; if (this.leaving) { input = stop(); if (car.flying) { car.land(); this.refresh(); } if (!car.airborne) this.openUp(false); if (!car.airborne && !(this.fDown && this.time - this.fDown.t < .18) && car.speed < .5 && Math.abs(this.wheelAngle) < .5 && !((this.own.controls.moved.top ?? 0) > .3) && this.trip.door()) { this.running = false; this.sw.left = this.sw.right = false; this.getOut(); } } }
    const up = car.airborne, folds = car.fold; input = this.hovers(dt, input); car.step(dt, this.coming ? { drive: 0, steer: 0, hand: 0, run: true, ...this.coming.input?.() } : this.garage.on ? input : this.garage.guide(this.cabin.input(input))); this.garage.hold(dt); this.coming?.(dt); this.airEvents(up, folds); this.cabin.tick(dt); this.own.ridden = this.inCar && !this.guest && !this.passenger && (this.state === 'drive' || this.clock > this.entry.moments.seat); this.placeCar(dt); this.trip.tick(dt); this.surroundings(dt); let label = 'Driving'; if (this.state === 'seat') return (this.act ?? this.visit).sitting(dt, body, status, live);
    if (this.state === 'foot' || this.state === 'walkTo') {
      const p = walk.root.position; walk.auto = null;
      if (this.state === 'walkTo') {
        const wait = this.guest && (this.hostCar.gone || this.hostCar.speed > .4 || this.hostCar.lift > .02 || this.hostCar.fold > 0); if (wait !== !!this.waiting) { this.waiting = wait; this.path = null; if (wait) this.net?.tellOther({ t: 'lift' }); this.refresh(); }
        if (!this.path && !wait && !this.loading) this.plan();
      }
      if (this.state === 'walkTo' && this.path) {
        const [x, z] = this.path[0], to = this.toWorld(x, z).sub(p).setY(0), d = to.length(), last = this.path.length === 1; this.waited += d > 12 ? dt * .2 : dt; walk.hurry = d > 1.5 || !last ? clamp(.35 + (d - 1.5) / 6, .35, 1) : 0; if (d < 4.5) this.trip.door();      // runs, and takes the last step at a walk
        if (d < (last ? .30 : .55)) this.path.shift(); else walk.auto = to.multiplyScalar(1 / d);
        if ((!this.path.length || this.waited > 25) && !this.trip.door()) { this.path.unshift([x, z]); walk.auto = null; } else if (!this.path.length || this.waited > 25) { this.sitDown(); if (this.state === 'enter') return this.tick(0, body, status, live); }
      }
      if (this.state === 'foot' && this.fDown && !this.fDown.used && this.time - this.fDown.t > .09) { const way = this.pushing(), d = way && this.doorToward(way); if (d) { this.fDown.used = true; this.toDoor(d); } }
      { const dry = this.visit.inside || this.air.deck || this.air.on, mud = dry ? 0 : this.map.muddy(p.x, p.z), deep = dry ? 0 : this.map.depth(p.x, p.z); walk.wade = Math.max(.32 * mud, .5 * smooth(deep / 1.05)); if (deep > .34 && walk.prone.lying) walk.prone.up(); { const to = this.dirt?.load ?? 0; walk.load = (walk.load ?? 0) + (to - (walk.load ?? 0)) * Math.min(1, dt * 3); if (to > .34 && !this.toldMud && this.dirt.mudShare > .16) { this.toldMud = true; this.toast('All that mud makes you heavier. Wash it off in the lake, or crawl through the grass. A friend can also hose you down.', 'info', 4200); } } walk.prone.slip = mud > .4 ? 1.7 : undefined; } if (this.state === 'foot') this.armed.before(dt); this.air.tick(dt); this.skate.tick(dt); if (walk.sky.on) this.play.mode?.air?.(dt); if (walk.sky.on) { walk.low = 0; walk.tick(dt, 0, false, body, status); walk.root.updateMatrixWorld(true); this.armed.tick(dt, body); this.ease(dt, body); return this.skate.on ? 'Skateboarding' : this.air.on ? 'In the air' : 'Parachuting'; } walk.prone.ground = this.visit.inside || this.air.deck ? null : (this.surface ??= (x, z) => this.map.height(x, z)); p.y -= walk.low; const moving = walk.tick(dt, this.over.azimuth ?? this.stage.controls.getAzimuthalAngle(), live && this.state === 'foot', body, status), air = walk.air; if (walk.jump.landed) this.sound.once('land', undefined, .55 + .35 * walk.jump.run); p.y += air;
      if (this.state === 'foot') { this.play.hose?.leash(p); this.map.keepOut(p); if (!this.visit.inside && !this.air.deck) { this.map.shore(p); this.map.park?.hold(p); } if (walk.prone.on) this.lieOut(p); } const floor = this.visit.floor(p) ?? this.air.floor(p); if ((this.state === 'foot' || this.guest) && !car.hidden && !this.coming) car.pushOut(p); for (const o of car.parked) o.pushOut(p); if (this.state === 'foot' || !this.guest) this.remote?.car.pushOut(p); p.y += ((floor ?? this.map.height(p.x, p.z)) + air - p.y) * (dt ? 1 - Math.exp(-dt * 18) : 1); walk.low = air; walk.root.updateMatrixWorld(true); this.visit.arms(dt, body); this.venues.arcade.carry(dt, body); this.armed.tick(dt, body); this.ease(dt, body);
      return this.waiting ? 'Waiting' : this.state === 'walkTo' ? 'Going to the car' : moving ? (walk.run > .5 ? 'Running' : 'Walking') : 'Idle';
    }
    if (walk.prone.on) walk.prone.reset(); walk.stance.advance(dt, status, { weight: 0, run: 0 }); this.ridePlace(); let P; const breath = Math.sin(walk.stance.breathPhase), facing = live && (status.face || status.body);
    if (this.state === 'drive') P = this.seat.driving({ dt, turn: this.wheelAngle, gas: car.gas, brake: car.brake, side: car.side, accel: car.accel, speed: car.speed, reversing: car.reversing, stance: walk.stance, lean: car.turn, slip: car.slip });
    else if (this.state === 'ride') {
      const c = this.hostCar; P = mirrored(this.seat.riding({ dt, side: -c.side, accel: c.accel, alone: this.alone, stance: walk.stance })); label = 'Riding along';
      if (this.leaving && c.speed < .3 && !(c.lift > .02) && !(c.fold > 0)) { if (this.trip.door()) this.getOut(); } else if (this.passenger && (down('up') || this.across) && !this.leaving && !this.loading) { this.across = false; this.slideOver(); P = this.seat.driving({ dt, turn: this.wheelAngle, stance: walk.stance }); }
    } else {
      const before = this.clock, way = this.state === 'enter' ? 1 : -1; this.clock = clamp(before + dt * way * this.entry.pace(before) * (way < 0 ? 1.12 : 1), this.entry.begin, this.entry.end); P = this.entry.sample(this.clock, breath); this.door(P.door); if (this.side < 0) P = mirrored(P); label = this.spec.saddle ? (way > 0 ? 'Getting on' : 'Getting off') : way > 0 ? 'Getting in' : 'Getting out';
      const passed = (t) => (before - t) * (this.clock - t) < 0; if (passed(this.entry.moments.seat)) { if (this.guest) this.net?.tellOther({ t: 'sit', on: way > 0 }); else car.rollRate -= .10 * way * this.side; if (way > 0 && this.side > 0) { this.cranked = this.time; this.sound.once(this.starter); } } if (passed(this.entry.moments.slam)) { if (way > 0 && !this.guest) car.rollRate += .11 * this.side; this.sound.once(way > 0 ? 'door' : 'latch'); } if (passed(this.entry.moments.latch)) this.sound.once(way > 0 ? 'latch' : 'door');
      if (way > 0 && this.clock >= this.entry.end && this.side < 0) { this.state = 'ride'; this.leaving = false; this.door(0); if (this.passenger) this.closeUp(true); this.seat.lean = this.seat.push = 0; this.hold(.28); this.fly(this.view, .8); this.refresh(); }
      else if (way > 0 && this.clock >= this.entry.end) { this.state = 'drive'; this.closeUp(false); if (this.dark) this.sw.head = true; this.engineOff = false; this.ignition = clamp(.5 - (this.time - (this.cranked ?? this.time - 1)), .02, .5); this.door(0); this.seat.lean = this.seat.push = this.seat.foot = 0; this.hold(.28); this.fly(this.view, .8); this.refresh(); }
    }
    if (this.hostView.tilt) level(P, this.hostView.tilt); this.seat.solve(P, body.deltas, body.offset, facing && (this.state === 'drive' || this.state === 'ride')); this.ease(dt, body); this.hair.wind(this.hostCar, this.time, this.hostView.closed ? .12 : 1);
    if (way0(this) && this.clock <= this.entry.begin) { this.pending = true; }
    return label;
  }
  /** Sounds and words for taking off and landing. */
  airEvents(up, folds) {
    const c = this.car; if ((folds <= 0 && c.fold > 0) || (folds >= 1 && c.fold < 1)) this.sound.once('fold', undefined, .8); if (c.landed) { c.landed = false; this.sound.once('thump', undefined, .45); } if (up !== c.airborne) this.refresh();
    if (c.airborne && (!c.flying || (this.own.spec.copter && this.state === 'drive')) && !c.clear && this.time > (this.warned ?? -9) + 6) { this.warned = this.time; this.toast('No clear ground below. ' + (this.own.spec.copter ? 'Fly on to open grass, a road or a square. F jumps out here.' : 'Steer to open grass or road and the car lands by itself.'), 'info', 5000); }
  }
  /** Other player, loose objects, lamps, smoke, night and sound. */
  surroundings(dt) {
    const { car, sw, stage, sound } = this, now = performance.now(), camera = stage.camera, target = this.dark ? 1 : 0, size = stage.renderer.domElement.height;
    if (this.night !== target) { this.night = Math.abs(target - this.night) < .004 ? target : this.night + (target - this.night) * (1 - Math.exp(-dt * 2.6)); this.world.daylight(stage, this.night); }
    const flat = V(1, 0, 0).applyQuaternion(camera.quaternion), hear = (c) => { const d = V(c.x, c.y + .6, c.z).sub(camera.position), far = d.length(); return { distance: far, pan: far > .5 ? d.dot(flat) / far * clamp(far / 4, 0, 1) : 0 }; };
    const ctx = { night: this.night, camera, height: size, time: this.time, others: [], me: car, mine: this.own, beside: this.guest, own: this.cabin.own, apart: this.apart, sound: (n, c) => { if (sound.ctx) { const h = hear(c); sound.once(n, undefined, 1 / (1 + (h.distance / 9) ** 1.35)); } } };
    if (this.remote) { this.remote.update(dt, now, ctx); ctx.others = this.remote.car.gone ? [] : [this.remote.car];
      const r = this.remote, now2 = r.flags.busy ? r.door2 : 0, was = this.garage.ajar ? now2 : this.own.open2; if (!(this.passenger && this.inCar)) this.own.door2(now2); if (was < .02 && now2 >= .02) sound.once('latch'); if (was > .04 && now2 <= .04) { sound.once('door'); this.closeUp(true); }
      if (this.guest && this.inCar && r.flags.aboard && this.net?.role === 'guest') { this.toast('You both got in as passengers. One of you has to drive.', 'info', 4000); this.stepOff(); } }
    this.travel(dt, ctx); const there = (c) => (c.gone ? { ...c, x: 1e5, speed: 0 } : c); this.world.update(dt, this.remote ? [there(car), there(this.remote.car)] : [there(car)], this.time, this.stage.camera); this.visit.update(dt); this.stay.update(dt); this.venues.update(dt); this.gates.tick(dt); this.garage.update(dt); if (sw.left || sw.right) { const t = car.turn * (sw.left ? 1 : -1); if (t > .55) this.turned = true; else if (this.turned && t < .12) sw.left = sw.right = this.turned = false; }
    if (this.own.update(dt, car, { ...sw, on: this.running || !!this.coming, horn: this.honk, steam: this.cabin.steam > 0, ...this.cabin.own, muted: sound.muted }, ctx) && this.state === 'drive') sound.once('tick', undefined, .32); if (car.hit > (this.hit ?? 0) + 1.2) sound.once('thump', undefined, clamp(car.hit / 9, .2, 1)); this.hit = car.hit;
    if (!sound.ctx) return; this.voices ??= { own: null, other: null }; this.voices.own ??= sound.voice(true, this.own.spec.engine.sound); const mix_ = (view, c, on, horn) => ({ rpm: view.rpm, gas: c.gas, on, speed: c.speed, slip: c.slip, brake: c.brake, horn: horn && (view.look?.horn ?? 'original'), paved: this.map.paved(c.x, c.z), fold: c.fold, lift: c.lift, gone: c.gone, ...hear(c) }); this.voices.own.update(mix_(this.own, car, this.running || !!this.coming, this.honk));
    if (this.remote?.flags.on !== undefined) { const kind = this.remote.view.spec.engine.sound; if (this.voices.other && this.voices.other.kind !== kind) { this.voices.other.stop(); this.voices.other = null; } this.voices.other ??= sound.voice(false, kind); this.voices.other.update(mix_(this.remote.view, this.remote.car, this.remote.flags.on, this.remote.flags.horn)); }
  }
  /** Lightning, fire and the moments a car leaves and comes back, for both cars. */
  travel(dt, ctx) {
    const list = [[this.car, this.own, this.running], ...(this.remote?.flags.on !== undefined ? [[this.remote.car, this.remote.view, this.remote.flags.on]] : [])].map(([car, view, on]) => {
      const mine = this.inCar && car === this.hostCar; if (!!car.gone !== !!car.was) { car.was = !!car.gone; car.goneAt = performance.now(); const name = car.gone ? 'jump' : 'back'; if (car.gone) this.fx.vanish(car); else this.fx.arrive(car); if (mine) { if (!car.gone && this.follow) { this.follow(); this.follow = null; } this.cabin.flash(name); this.resetHair(); if (car.gone) this.lookBack(car); else this.cut(['drive', 'ride'].includes(this.state) ? this.view : 'entry'); this.refresh(); } else ctx.sound(name, car); }
      if (car.gone) car.goneFor = (performance.now() - car.goneAt) / 1000;      // by the clock, so it is ten seconds on a slow computer too
      const level = view.spec.flies && on && view.state.circuits && !car.gone && !this.track?.on ? sparkLevel(car.speed * MPH) : 0; view.spark = level; if (level && !car.sparked) ctx.sound('charge', car); car.sparked = level > 0; if (level && Math.random() < dt * (10 + 26 * level)) ctx.sound('zap', car); return { car, view, level };
    });
    this.fx.update(dt, list, { time: this.time, night: this.night, camera: this.stage.camera, puffs: this.own.puffs }); this.fireSound(dt, ctx);
  }
  fireSound(dt, ctx) {
    const { sound } = this; if (!sound.ctx) return; let near = 0, spot = null; for (const f of this.fx.burning) for (let i = 0; i < f.points.length; i += 9) { const p = f.points[i], d = Math.hypot(p.x - ctx.camera.position.x, p.y - ctx.camera.position.y, p.z - ctx.camera.position.z), v = Math.min(1, (13 - f.age) / 4, f.age * 4) / (1 + (d / 7) ** 1.5); if (v > near) { near = v; spot = p; } }
    if (near > .002 || this.roar) { this.roar ??= sound.hiss('lowpass', 520, .5, sound.way('time')); this.roar.g.gain.setTargetAtTime(near * .62, sound.ctx.currentTime, .08); } if (spot && Math.random() < dt * 16) sound.once('crackle', undefined, near);
  }
  /** Where to watch from while the car is away: behind the spot, looking along the two lines of fire. */
  lookBack(car) {
    const free = (side) => { const [x, z] = car.at(side * 1.5, -12.5); return [side, x, z, Math.min(9, ...this.map.near(x, z).map((o) => Math.hypot(o.x - x, o.z - z) - o.r))]; }, [side, x, z] = [1, -1].map(free).sort((a, b) => b[3] - a[3])[0], [tx, tz] = car.at(0, 2.5); this.watch = { from: V(x, Math.max(car.y, this.map.height(x, z)) + 2.3, z), to: V(tx, car.y + .45, tz), side, yaw: car.yaw };
  }
  /** Tells the other computer what Jade and the car look like now. */
  share(dt) {
    if (this.net?.state !== 'open' || !this.remote) return; this.due = (this.due ?? 0) - dt; if (this.due > 0) return; this.due = Math.max(0, this.due + 1 / 32); const a = this.stage.avatar, c = this.car, r = this.walk.root;
    this.net.send(pack({ time: performance.now(), model: CARS.indexOf(this.own.spec), car: { ...c, door: this.own.open, door2: this.trip.out ?? (this.guest ? this.open2 ?? 0 : this.own.spec.auto ? this.own.open2 : this.side < 0 && this.inCar ? this.open2 ?? 0 : 0) }, root: { p: r.position, q: r.quaternion }, hips: a.bones.get('hips').node.position, bones: (n) => a.bones.get(n)?.node.quaternion, face: (n) => a.exprCurrent.get(n), flags: { ...this.sw, riding: this.hair.riding, on: this.running || !!this.coming, horn: this.honk, flying: c.flying, gone: c.gone, reversing: c.reversing, hand: c.hand, aboard: this.guest && this.inCar, busy: (this.guest && ['enter', 'exit'].includes(this.state)) || this.trip.busy, locked: !!this.own.state.lock, shop: this.garage.on, passenger: this.passenger && this.inCar, back: !!this.own.backTo, hindL: !!this.own.hindTo.L, hindR: !!this.own.hindTo.R }, weapon: this.armed.arms?.out > .18 ? this.armed.index(this.armed.arms.id) : 0 }));
  }
  get honk() { return this.keys.has('horn') || this.cabin.horn > 0; }
  /** After the skeleton has been updated. */
  /** Marks in the mud, from everybody who can be seen. */
  tracks(dt) {
    const { prints } = this.world; prints.say ??= (name, at, power) => { const cam = this.stage.camera, d = at.clone().sub(cam.position), far = d.length(); if (far < 45) this.sound.once(name, this.sound.ctx ? this.sound.spot(far > .5 ? d.dot(V(1, 0, 0).applyQuaternion(cam.quaternion)) / far * .8 : 0) : undefined, power * Math.min(1, 5 / (4 + far))); };
    const { spray } = this.world, flying = spray.n > 0, low = (n, p) => n.getWorldPosition(HIP).y - this.map.height(HIP.x, HIP.z) < .46, dirt = (g, p, node, dt) => { const w = g.last ??= p.clone(), moved = Math.min(4, Math.hypot(p.x - w.x, p.z - w.z) / Math.max(dt, .001)); w.copy(p); g.touch(this.map, dt, { down: node ? low(node) : false, moved, flying }); };
    if (!this.caught) { this.caught = true; spray.catch((x, y, z, s) => ((this.state === 'foot' || this.state === 'walkTo' || !this.hostView.closed) && !this.visit.inside && this.dirt?.caught(x, y, z, s)) || (this.remote?.group.visible && this.remote.dirt?.caught(x, y, z, s))); }
    if (this.dirt) { if (['foot', 'walkTo'].includes(this.state) && !this.visit.inside && !this.play.busy) dirt(this.dirt, this.walk.root.position, this.stage.avatar.vrm.humanoid.getRawBoneNode('hips'), dt); else { if (flying && !this.hostView.closed) this.dirt.pose(); this.dirt.dry(dt); } const is = this.dirt.isDirty || !!this.own.mire?.isDirty; if (is !== this.wasDirty) { this.wasDirty = is; this.refresh(); } }
    this.stage.avatar?.outfit?.carry(!this.inCar && !(this.visit.seat >= 0)); this.remote?.body.outfit?.carry(!this.remote.flags.riding);
    if (this.remote) { const r = this.remote; if (r.dirt && r.dirtOf === r.body) { if (r.group.visible && r.body.scene.visible && !r.flags.riding) dirt(r.dirt, r.root.position, r.limb('hips')?.raw, dt); else r.dirt.dry(dt); } }
    { const { splash } = this.world, own = this.stage.avatar, r = this.remote; splash.say ??= prints.say; if (own && ['foot', 'walkTo'].includes(this.state) && !this.visit.inside) { const f = (n) => own.vrm.humanoid.getNormalizedBoneNode(n); splash.person('me', f, 1, dt); if (this.dirt?.wetShare > .12) splash.drip(f, this.dirt.wetShare, dt); } if (r?.group.visible && r.body.scene.visible && !r.flags.riding) { const f = (n) => r.limb(n)?.node; splash.person('other', f, 1, dt); if (r.dirt?.wetShare > .12) splash.drip(f, r.dirt.wetShare, dt); } }
    prints.car('mine', this.car, this.own, dt); if (this.remote?.group.visible) prints.car('theirs', this.remote.car, this.remote.view, dt, true);
    const me = this.stage.avatar; if (me && ['foot', 'walkTo'].includes(this.state) && !this.visit.inside) prints.person('me', (n) => me.vrm.humanoid.getNormalizedBoneNode(n), 1, dt); const r = this.remote; if (r?.group.visible && r.body.scene.visible && !r.flags.riding) prints.person('other', (n) => r.limb(n)?.node, 1, dt); for (const b of this.play.bodies?.() ?? []) prints.person(b, (n) => b.nodes.get(n), b.size, dt);
  }
  after(dt) {
    this.atlas.update(dt); this.air.after(dt); this.skate.after(dt); this.tennis.after(dt); this.air.again(dt);
    this.tracks(dt); this.share(dt); this.armed.after(dt); this.play.update(dt); this.use.tick(dt);
    if (this.pending) { this.pending = false; this.standUp(); }
    if (this.hairReset > 0 && !--this.hairReset) { this.hair.reset(); }
    const mark = this.own.state.set ? this.own.state.dest : 0; if (mark !== this.mark) { this.mark = mark; this.refresh(); }
    const back = this.away ? Math.max(1, Math.ceil(AWAY - this.hostCar.goneFor)) : 0; if (back !== (this.backIn ?? 0)) { this.backIn = back; this.hud.classList.toggle('away', back > 0); this.hud.querySelector('.back').textContent = back ? `Back in ${back}` : ''; }
    if (this.state !== 'drive' && this.state !== 'ride') return; const car = this.hostCar, view = this.hostView, lit = [view.level.left > .5, view.level.right > .5, view.level.head > .5].join(); if (lit !== this.lit) { this.lit = lit; const [l, r, h] = lit.split(','); this.hud.querySelector('.lamp.left').classList.toggle('on', l === 'true'); this.hud.querySelector('.lamp.right').classList.toggle('on', r === 'true'); this.hud.querySelector('.lamp.head').classList.toggle('on', h === 'true'); }
    const mph = Math.round(Math.abs(car.forward) * 2.23694); if (mph !== this.mph) { this.mph = mph; this.hud.querySelector('b').textContent = mph; }
    const feet = car.lift > .05 ? Math.round(car.lift * 3.28084 / 5) * 5 + ' ft' : ''; if (feet !== this.feet) { this.feet = feet; this.hud.querySelector('.alt').textContent = feet; }
    const gear = car.lift > .02 || car.fold > 0 ? 'F' : car.reversing ? 'R' : mph < 1 && car.gas < .05 ? 'P' : 'D'; if (gear !== this.gear) { this.gear = gear; this.hud.querySelector('.gear').textContent = gear; }
  }

  // ---------------------------------------------------------------- cameras
  nextView() { if (this.elsewhere()) return; this.lookX = this.lookY = 0; do this.view = VIEWS[(VIEWS.indexOf(this.view) + 1) % VIEWS.length]; while (this.view === 'both' && !this.shared); if (this.state === 'drive' || this.state === 'ride') this.cut(this.view); this.refresh(); }
  shot(kind) { if (this.garage.on) return; if (this.state !== 'drive' && this.state !== 'ride') { this.cut(kind === 'full' ? 'foot' : 'entry'); return; } this.view = kind === 'full' ? 'follow' : 'jade'; this.cut(this.view); this.refresh(); }
  cut(name) { this.shotName = name; this.flight = null; this.rig = null; this.wantCut = true; this.camYaw = this.hostCar.yaw; }
  /** Camera, target and field of view for a named shot, for this car and the side Jade sits on. */
  place(name) {
    const [p, t, fov] = SHOTS[name], a = p.clone(), b = t.clone(), base = CARS[0].hip, S = this.spec, h = this.place_.hip; if (S.copter && (name === 'follow' || name === 'entry')) { if (name === 'follow') { a.set(0, 4.7, -13.2); b.set(0, 1.95, 1); } else { a.set(7.2, 2.5, -2.6); b.set(.7, 1.25, .5); } } else if (S.saddle && name !== 'foot') { const y = h.y; if (name === 'follow') { a.set(0, 2.02, S.bike ? -4.7 : -5.1); b.set(0, 1.08, .5); } else if (name === 'jade') { a.set(-1.05, y + .72, h.z + 2.35); b.set(0, y + .42, h.z); } else if (name === 'both') { a.set(-1.9, y + .55, 2.1); b.set(0, y + .30, -.30); } else { a.set(3.6, 1.65, -2.5); b.set(.25, .95, -.20); } } else if (name === 'jade' || name === 'both') { const lift = h.y - base.y, back = h.z - base.z; a.y += lift; b.y += lift; a.z += back * .6; b.z += back; if (name === 'jade' && S.face) a.set(...S.face); } if (name !== 'follow' && this.side < 0) { a.x = -a.x; b.x = -b.x; } return [a, b, fov];
  }
  /** Glides to another camera position. */
  fly(name, seconds) { if (name === 'eyes') return this.cut(name); const M = this.rigMatrix(name).invert(), cam = this.stage.camera, c = this.stage.controls; this.flight = { t: 0, seconds, from: [cam.position.clone().applyMatrix4(M), c.target.clone().applyMatrix4(M), cam.fov], name }; this.shotName = name; this.rig = null; }
  rigMatrix(name) {
    if (name === 'foot') { const p = this.visit.anchor ?? this.walk.root.position; return new THREE.Matrix4().makeTranslation(p.x, p.y - .72 * this.walk.low, p.z); /* the camera follows a jump only a little */ }
    const c = this.hostCar, yaw = name === 'follow' ? this.camYaw ?? c.yaw : c.yaw; return new THREE.Matrix4().makeRotationY(yaw).setPosition(c.x, this.smoothY ?? c.y, c.z);
  }
  /** Called by the stage just before drawing. */
  camera(dt) {
    const cam = this.stage.camera, c = this.stage.controls, car = this.hostCar, k = (r) => 1 - Math.exp(-dt * r); this.smoothY = this.smoothY === undefined || Math.abs(this.smoothY - car.y) > 3 ? car.y : this.smoothY + (car.y - this.smoothY) * k(9);
    let back = car.yaw; if (car.speed > 3 && car.forward > 0) back = car.yaw + clamp(near(Math.atan2(car.vx, car.vz) - car.yaw), -.5, .5) * .5; this.camYaw ??= car.yaw; this.camYaw += near(back - this.camYaw) * k(4.2);
    if (this.garage.on) { if (this.inside) { this.inside = false; headless(this.stage.avatar, false); } this.wantCut = false; this.flight = this.rig = null; this.garage.camera(dt); return; } this.garage.loose(cam, c);
    this.visit.follow(dt); if (this.wantCut) this.visit.reach = null; if ((this.state === 'foot' || this.state === 'seat') && this.shotName !== 'foot' && !this.flight) { this.shotName = 'foot'; this.rig = null; }
    const name = this.shotName, wide = this.settings.fov - 30, M = this.rigMatrix(name); let fov = (SHOTS[name]?.[2] ?? (this.spec.saddle ? 78 : 62)) + wide;
    if (name === 'follow') fov += 9 * clamp(car.speed / 40, 0, 1);
    const gone = this.away && !!this.watch; if (this.inside !== (name === 'eyes' && !gone)) { this.inside = name === 'eyes' && !gone; headless(this.stage.avatar, this.inside); }
    if (gone) { const w = this.watch, t = car.goneFor, out = V(Math.cos(w.yaw), 0, -Math.sin(w.yaw)).multiplyScalar(w.side * .08 * t); c.enabled = false; cam.up.copy(Y); cam.position.copy(w.from).add(out).add(V(0, .035 * t, 0)); c.target.copy(w.to); cam.lookAt(w.to); this.wantCut = false; this.flight = null; this.rig = null; if (Math.abs(cam.fov - 46 - wide) > .01) { cam.fov = 46 + wide; cam.updateProjectionMatrix(); } return; }
    c.enabled = name !== 'eyes'; c.minDistance = name === 'jade' ? .5 : 1.4; c.maxDistance = this.spec.copter ? 40 : 26; c.maxPolarAngle = 1.54;
    if (name === 'eyes') {
      if (this.lookX && !this.cabin.press && this.state === 'drive' && car.speed > 5 && this.time > (this.looked ?? 0) + 2.2) { const ease = Math.exp(-dt * 2.2); this.lookX *= ease; this.lookY *= ease; }
      const E = this.body.matrixWorld, turn = this.side < 0 ? this.lookX ?? 0 : this.wheelAngle * .22 + (this.lookX ?? 0), [ex, ey, ez] = this.place_.eye, x = ex * this.side, high = ey + [0, .035, -.035][this.cabin.own.height], down = (this.spec.saddle ? -.36 : -.031) + (this.lookY ?? 0), k4 = 4 * Math.cos(down); const eye = V(x, high, ez).applyMatrix4(E), aim = V(x + Math.sin(turn) * k4, high + 4 * Math.sin(down), ez + Math.cos(turn) * k4).applyMatrix4(E); let up = V(0, 1, 0); if (this.spec.bike) { const over = this.hostView.tilt, flat = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -over * .72), to = turn - over * .30; eye.copy(V(x + over * .13, high, ez).applyMatrix4(E)); aim.copy(V(Math.sin(to) * k4, 4 * Math.sin(down), Math.cos(to) * k4).applyQuaternion(flat).transformDirection(E).multiplyScalar(4).add(eye)); up.applyQuaternion(flat); }   /* on a bike the head stays more level than the bike, and looks into the corner */ cam.position.copy(eye); c.target.copy(aim); cam.up.copy(up.transformDirection(E)); cam.lookAt(aim);
    } else {
      cam.up.copy(Y);
      if (this.flight) {
        const f = this.flight; f.t = Math.min(1, f.t + dt / f.seconds); const s = smooth(f.t), [p, t] = name === 'foot' ? [f.from[0], f.from[1]] : this.place(name), a = f.from[0].clone().lerp(p, s), b = f.from[1].clone().lerp(t, s); a.y += Math.sin(Math.PI * s) * .25; cam.position.copy(a.applyMatrix4(M)); c.target.copy(b.applyMatrix4(M)); fov = mix(f.from[2], fov, s); c.enabled = false; if (f.t >= 1) this.flight = null;
      } else if (this.wantCut) { const s = this.place(name); if (name === 'foot') { const C = this.rigMatrix('entry'); cam.position.copy(s[0]).applyMatrix4(C); c.target.copy(this.walk.root.position).add(V(0, .95, 0)); } else { cam.position.copy(s[0]).applyMatrix4(M); c.target.copy(s[1]).applyMatrix4(M); } }
      else if (this.rig) { const D = M.clone().multiply(this.rig.clone().invert()); cam.position.applyMatrix4(D); c.target.applyMatrix4(D); }
      const ground = this.map.height(cam.position.x, cam.position.z) + .22; if (cam.position.y < ground) cam.position.y = ground; const w = this.visit.camera(dt, cam, c); if (w > .001) fov = mix(fov, 56 + wide, w); if (this.act?.camera) { const f = this.act.camera(dt, cam, c); if (f) fov = f + wide; this.flight = null; } this.garage.limit(cam, c); if (this.flight) cam.lookAt(c.target);   // nobody else turns the camera while it glides
    }
    this.wantCut = false; this.rig = M; this.stage.fovShift = wide; if (this.over.camera(dt)) { this.flight = null; this.shotName = 'foot'; return; } if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }
  /** True where the camera of somebody on foot cannot be: in the ground, a trunk, a wall or a car. from: where the person's head is. */
  blocks(p, from) {
    if (p.y < this.map.height(p.x, p.z) + .12) return true; for (const o of this.map.near(p.x, p.z)) if (!o.car && !o.house?.rooms && p.y < o.top && Math.hypot(p.x - o.x, p.z - o.z) < o.r + .08) return true;
    if (this.visit.shuts(p, from) || this.map.walled(p)) return true; if (this.map.shop) { const box = (q, m) => Math.abs(q.x - SHOP.x) < SHOP.half[0] + m && Math.abs(q.z - SHOP.z) < SHOP.half[1] + m && q.y < SHOP.roof + m; if (box(p, .1) && !box(from, 0)) return true; }
    for (const [car, spec] of [[this.car, this.own.spec], ...(this.remote ? [[this.remote.car, this.remote.view.spec]] : [])]) { if (car.gone) continue; const s = Math.sin(car.yaw), c = Math.cos(car.yaw), dx = p.x - car.x, dz = p.z - car.z, h = p.y - car.y; if (h > 0 && h < (spec.roof ? 1.28 : .95) && Math.abs(dx * c - dz * s) < (spec.bike ? .16 : spec.half[0]) + .06 && Math.abs(dx * s + dz * c) < spec.half[1] + .06) return true; }
    return false;
  }
  /** The rear-view mirror shows the real road behind, whenever you look through Jade's eyes. */
  before() { this.own?.mire?.sync(); this.remote?.view.mire?.sync(); const { shop } = this.garage; this.world.nature.indoors = !!shop?.within && shop.open < .02; this.world.nature.before(this.stage, [this.stage.avatar?.vrm.scene, ...this.world.props.map((s) => s.mesh), ...(this.armed?.mines?.list ?? []).map((m) => m.o)]); this.venues.veil(); }
  mirrors() {
    this.garage.mirror();
    if (!this.mirror) {
      const target = likeScreen(new THREE.WebGLRenderTarget(560, 144, { samples: 4 })), g = new THREE.PlaneGeometry(.216, .0535), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
      const glass = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { map: { value: target.texture }, dim: { value: .96 } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: 'uniform sampler2D map; uniform float dim; varying vec2 vUv; void main() { gl_FragColor = vec4( texture2D( map, vUv ).rgb * dim, 1. ); }' })), cam = new THREE.PerspectiveCamera(17, 216 / 53.5, 1.2, 900); glass.rotation.y = Math.PI; glass.name = 'Rear-view mirror'; cam.rotation.set(-.035, 0, 0); this.mirror = { target, glass, cam, n: 0 };
    }
    if (this.mirror.glass.parent !== this.body) { const { at: [x, y, z], size: [w, h] } = this.spec.mirror, { glass, cam } = this.mirror; glass.scale.set(w / .216, h / .0535, 1); glass.position.set(x, y, z); cam.position.set(x, y + .015, z - .022); cam.near = this.spec.mirror.near ?? 1.2; cam.updateProjectionMatrix(); this.body.add(glass, cam); }
    const { target, glass, cam } = this.mirror, o = this.cabin.own; cam.rotation.x = -.035 + [0, -.05, .05][o.tilt]; glass.material.uniforms.dim.value = o.dimmed ? .61 : .96; const none = this.spec.mirror.none; glass.visible = !!this.inside && !none; const sight = this.venues.aim(); this.world.nature.land.back = glass.visible ? cam : sight;
  }
  /** Right after a picture was drawn: what the mirror shows, about thirty times a second. Everything already knows where it is. The glass is small, so what stands behind you may be simple. */
  rear() {
    this.venues.reflect(); const now = performance.now(); if (!this.inside || !this.mirror?.glass.visible || this.mirror.n++ % 2 || now - (this.mirror.last ?? 0) < 28) return; this.mirror.last = now; const { target, glass, cam } = this.mirror, { scene } = this.stage, off = []; for (const l of [this.world.root, ...this.world.root.children.filter((o) => o.name === 'Country')]) for (const o of l.children) if (o.visible && (o.userData.tiny ??= tiny(o))) { o.visible = false; off.push(o); }
    const r = this.stage.renderer, jade = this.stage.avatar?.vrm.scene, was = r.shadowMap.autoUpdate; glass.visible = false; if (jade) jade.visible = false; r.shadowMap.autoUpdate = scene.matrixWorldAutoUpdate = false; r.setRenderTarget(target); r.clear(); r.render(scene, cam); r.setRenderTarget(null); scene.matrixWorldAutoUpdate = true; for (const o of off) o.visible = true; r.shadowMap.autoUpdate = was; if (jade) jade.visible = true; glass.visible = true;
  }
  /** What the realistic picture has to know about the light here (see photo/photo.js). */
  light(L) {
    const { stage, world } = this, key = stage.keyLight, on = this.visit.inside || world.nature.indoors ? 0 : 1, now = performance.now(), dt = Math.min(.1, (now - (this.litAt ?? now)) / 1000); this.litAt = now; this.outside = (this.outside ?? on) + (on - (this.outside ?? on)) * (1 - Math.exp(-dt * 4));
    L.sun.copy(SUN); L.color.copy(key.color).multiplyScalar(key.intensity); L.air.copy(world.fog.color); L.fog = world.fog.density; L.high = stage.camera.position.y; L.moon = this.night; L.out = this.outside; this.lensing(stage, dt); return L;
  }
  /** In film scenes and in the paint shop only what the camera looks at is sharp. */
  lensing({ photo, camera, controls }, dt) {
    const a = this.venues?.arcade, film = a?.mine?.shotName && !['aim', 'watch', 'top', 'over', null].includes(a.lens.kind), shop = this.garage.on && this.garage.phase !== 'turn' && !this.garage.inside, open = film ? .8 : shop ? .6 : 0; photo.open += (open - photo.open) * (1 - Math.exp(-dt * (open ? 5 : 9))); if (!open) return;
    const what = film && a.mine.sharp?.(), far = Math.max(.4, what ? camera.position.distanceTo(what) : film ? a.lens.s.r.x : camera.position.distanceTo(controls.target)), k = photo.open < .1 ? 1 : 1 - Math.exp(-dt * 7); photo.focus = (photo.focus ?? far) + (far - (photo.focus ?? far)) * k; photo.sharp = film ? .5 + far * .10 : 2.3;
  }
  /** What the sun's shadow should be centred on. */
  /** The middle and half the width of what gets sharp shadows: the whole diner when you are in or near it. */
  get span() { return this.atDiner ? 9.8 : 9; }
  get atDiner() { const p = this.walk.root.position; return this.visit.here && ['foot', 'seat'].includes(this.state) && Math.hypot(p.x + 50, p.z * .7) < 11; }
  focus() { if (this.atDiner) return V(-50.4, 1.6, 0); return this.state === 'foot' || this.state === 'seat' ? this.walk.root.position : V(this.hostCar.x, this.hostCar.y, this.hostCar.z); }
  get sun() { return SUN; }
}
const way0 = (d) => d.state === 'exit', TINY = /^(Rocks|Logs|Reeds|Grass|Small plants|Tree shade|Mud|Mud .*|Water .*|Rings .*|Bend signs|Country signs|Street things|Kerb|Wires|Shooting range|Spray gun|Hose|Wet ground|Mist|Time jump|Marker posts|Cones)$/;   // what nobody would find in the mirror; never a lamp: one more or less, and everything is made anew
const tiny = (o) => { let lamp = false; o.traverse((x) => { lamp ||= !!x.isLight; }); return !lamp && TINY.test(o.name); };
