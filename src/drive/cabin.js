// What the switches inside the cars do, and how they are pressed: by mouse in the car, from the list in the Drive panel, or by the other player.
import { CARS } from './cars.js';
import { DRIVER, OWN, STATIONS, job, known, nameOf, stamp, twists, valueOf } from './controls.js';
import { Radio, loud } from './radio.js';
import { clamp } from './map.js';
import { AWAY, JUMP, MPH } from './timejump.js';
import { today } from './when.js';

/** Famous moments to travel to: the label under the top row of the time circuits steps through them. */
export const DATES = [[1969, 7, 20, 20, 17], [1903, 12, 17, 10, 35], [1885, 9, 2, 8, 0], [1955, 11, 12, 22, 4], [1989, 11, 9, 22, 45], [2015, 10, 21, 16, 29], [2045, 6, 1, 12, 0], [2130, 9, 9, 15, 0], [2130, 9, 9, 22, 0], [2500, 1, 1, 12, 0], [1200, 5, 1, 9, 0]].map((d) => stamp(...d));
/** Reads MMDDYYYYHHMM (or only MMDDYYYY, for noon). Returns milliseconds, or null when there is no such date. */
export function readDate(t) {
  if (!/^(\d{8}|\d{12})$/.test(t)) return null; const [mo, d, y, h, mi] = [t.slice(0, 2), t.slice(2, 4), t.slice(4, 8), t.slice(8, 10) || '12', t.slice(10, 12) || '0'].map(Number); if (mo < 1 || mo > 12 || h > 23 || mi > 59) return null;
  const ms = stamp(y, mo, d, h, mi), back = new Date(ms); return d >= 1 && back.getUTCMonth() === mo - 1 && back.getUTCDate() === d ? ms : null;
}
export { MPH, JUMP };

export class Cabin {
  constructor(drive) { this.d = drive; this.own = { tilt: 0, dimmed: false, height: 0 }; this.horn = this.steam = this.again = this.ms = this.held = 0; this.tip = document.createElement('div'); this.tip.id = 'drive-tip'; this.tip.className = 'ui hidden'; document.body.append(this.tip); this.mouse(); }
  get seated() { return this.d.state === 'drive' || this.d.state === 'ride'; }
  /** State of the switches in the car Jade sits in. */
  get state() { return this.d.hostView.state; }
  /** Whatever is not kept in that state. */
  get live() { const d = this.d, f = d.guest ? d.remote.flags : { on: d.running, head: d.sw.head, left: d.sw.left, right: d.sw.right, flying: d.car.flying }; return { ...f, ...this.own, muted: d.sound.muted }; }
  // ---------------------------------------------------------------- pressing
  /** This player presses a switch. dir: -1 on the left half of it (or turned left), 1 on the right. */
  use(id, dir = 1) {
    const d = this.d, view = d.hostView, j = job(id); if (!this.seated || !view.controls.has(id) || d.elsewhere()) return false;
    if (d.guest && DRIVER.test(j)) { d.toast('That one is for the driver.', 'info', 2500); return false; }
    view.controls.kick(id, dir); if (OWN.test(j)) this.personal(j, dir); else if (d.guest) { d.net?.tellOther({ t: 'press', id, dir }); d.sound.once('click'); } else this.act(id, dir); this.list(); return true;
  }
  /** Switches that change only what this player sees or hears. */
  personal(j, dir) {
    const d = this.d, o = this.own; d.sound.once('click'); if (j === 'mute') d.mute(); else if (j === 'release') { d.doorKey(true); d.doorKey(false); } else if (j === 'mirrors') o.tilt = (o.tilt + 1) % 3; else if (j === 'mirrorbtn') o.dimmed = !o.dimmed; else if (j === 'seatmove') o.height = (o.height + 1) % 3; else if (j === 'podgo') { d.trip.ask(); return; } if (j !== 'release') this.say(j);
  }
  /** Changes the car. Runs on the computer of the player who drives it. */
  act(id, dir) {
    const d = this.d, s = d.own.state, c = d.car, j = job(id), flip = (k) => { s[k] = s[k] ? 0 : 1; }, step = (k, by, lo, hi) => { s[k] = clamp(s[k] + by, lo, hi); }, tune = (by) => { s.station = (s.station + by + STATIONS.length) % STATIONS.length; s.radio = 1; }, key = /^key(\d|star|hash)$/.exec(j)?.[1], preset = +/^preset(\d)$/.exec(j)?.[1]; let sound = 'click';
    if (key) sound = this.key(key, s); else if (preset) { s.radio = preset < 7 ? 1 : 0; if (preset < 7) s.station = preset - 1; }
    else switch (j) {
      case 'start': if (c.airborne) { d.toast('Land first, then switch the engine off.', 'info', 3000); sound = 'wrong'; } else if (d.running) { d.running = false; d.engineOff = true; } else d.ignite(); break;
      case 'lights': d.lights(); return; case 'signal': d.signal(dir < 0 ? 'left' : 'right'); break; case 'hazard': { const both = d.sw.left && d.sw.right; d.sw.left = d.sw.right = !both; d.turned = false; break; } case 'horn': this.horn = .55; sound = null; break;
      case 'wipers': s.wipers = (s.wipers + 1) % 4; break; case 'radio': flip('radio'); break; case 'station': case 'next': tune(dir < 0 && j === 'station' ? -1 : 1); break; case 'prev': tune(-1); break; case 'volume': s.volume = loud(s.volume, dir * .1); break; case 'volup': s.volume = loud(s.volume, .1); break; case 'voldown': s.volume = loud(s.volume, -.1); break;
      case 'temp_l': step('tempL', dir, 60, 85); break; case 'temp_r': step('tempR', dir, 60, 85); break; case 'fan': step('fan', dir, 0, 5); s.auto = 0; break; case 'ac': flip('ac'); break; case 'auto': flip('auto'); if (s.auto) s.fan = 2; break; case 'mode': s.air = (s.air + (dir < 0 ? 3 : 1)) % 4; break; case 'def': flip('def'); break; case 'seat_l': s.seatL = (s.seatL + 1) % 4; break; case 'seat_r': s.seatR = (s.seatR + 1) % 4; break;
      case 'win_l': flip('winL'); sound = 'motor'; break; case 'win_r': flip('winR'); sound = 'motor'; break; case 'top': if (c.speed > 13) { d.toast('Slow down below 30 mph to move the roof.', 'info', 3000); sound = 'wrong'; break; } flip('top'); if (s.top) s.winL = s.winR = 1; sound = 'motor'; break;
      case 'lock': flip('lock'); sound = 'latch'; break; case 'dome': flip('dome'); break; case 'map': flip('zoom'); break; case 'home': s.zoom = 0; break; case 'phone': this.call(); return; case 'sport': s.drive = s.drive === 1 ? 0 : 1; break; case 'drivemode': s.drive = (s.drive + 1) % 3; break; case 'esc': flip('esc'); break; case 'park': flip('park'); break;
      case 'cruise': if (s.cruise) s.cruise = 0; else sound = this.hold(s, c); break; case 'con': case 'cset': sound = this.hold(s, c); break; case 'coff': s.cruise = 0; break; case 'cres': if (this.held) s.cruise = 1; else sound = this.hold(s, c); break; case 'shiftup': case 'shiftdown': d.own.manual = clamp(d.own.gear + (j === 'shiftup' ? 1 : -1), 1, d.own.spec.engine.gears.length); this.shifted = 6; break;
      case 'podstop': d.trip.toggle(); return; case 'ambient': s.dim = s.dim > .8 ? .6 : s.dim > .5 ? .25 : 1; break; case 'flight': d.liftOff(); return; case 'timelever': flip('circuits'); s.typed = ''; sound = s.circuits ? 'right' : 'click'; break; case 'flux_on': s.flux = 1; break; case 'flux_off': s.flux = 0; break; case 'steam': this.steam = .7; sound = 'steam'; break; case 'dimmer': step('dim', dir * .15, .25, 1); break;
      case 'rowd': this.date = ((this.date ?? -1) + 1) % DATES.length; s.dest = DATES[this.date]; s.set = 1; s.typed = ''; break; case 'rowp': s.dest = today(); s.set = 1; s.typed = ''; d.toast('Destination: today. Drive at 88 mph to go home.', 'info', 4000); break; case 'rowl': s.dest = s.last; s.set = 1; s.typed = ''; break;
    }
    if (sound) d.sound.once(sound, undefined, sound === 'motor' ? .8 : 1); this.say(id); d.refresh();
  }
  hold(s, c) { if (c.airborne || c.forward < 8) { this.d.toast('Cruise control works on the road, from 20 mph.', 'info', 3000); return 'wrong'; } this.held = c.forward; s.cruise = 1; return 'click'; }
  /** One key of the steel car's keypad. */
  key(k, s) {
    if (!s.circuits) { this.d.toast('Switch the time circuits on first, with the T-shaped lever.', 'info', 3500); return 'wrong'; } if (k === 'star') { s.typed = ''; return 'key'; } if (k !== 'hash') { if (s.typed.length > 11) return 'wrong'; s.typed += k; return 'key'; }
    const ms = readDate(s.typed); s.typed = ''; if (ms === null) { this.d.toast('Type month, day, year, hour and minute, like 07 20 1969 20 17. Then press #.', 'info', 5000); return 'wrong'; } s.dest = ms; s.set = 1; return 'right';
  }
  call() { const d = this.d; if (!d.remote) { d.toast('Connect a second player first, then you can call.', 'info', 3000); return; } d.net?.tellOther({ t: 'call' }); d.sound.once('ring', undefined, .6); d.toast(`Calling ${d.other}…`, 'info', 2500); }
  say(id) { const v = valueOf(id, this.state, this.live); this.d.hostView.dash?.say(v ? `${nameOf(id)}: ${v}` : nameOf(id)); }
  /** Something the other player's app says about the cars. Only known words and values count. */
  heard(m) {
    const d = this.d, r = d.remote; if (!r) return;
    if (m.t === 'press' && typeof m.id === 'string' && this.seatedDriver && r.flags.aboard) { const j = job(m.id), now = performance.now(); if (now - (this.last ?? 0) < 25 || !known(m.id) || DRIVER.test(j) || OWN.test(j) || !d.own.controls.has(m.id)) return; this.last = now; d.own.controls.kick(m.id, m.dir < 0 ? -1 : 1); this.act(m.id, m.dir < 0 ? -1 : 1); }
    else if (m.t === 'cabin' && CARS[m.model]) r.cabin({ model: m.model, s: m.s });
    else if (m.t === 'call' && performance.now() > (this.rang ?? 0)) { this.rang = performance.now() + 3000; d.sound.once('ring'); d.toast(`${d.other} is calling you.`, 'info', 4000); }
    else if (m.t === 'jump' && performance.now() > (this.sawJump ?? 0)) { this.sawJump = performance.now() + 3000; if (d.guest && d.inCar) this.flash(); else d.sound.once('jump', undefined, .4); }
    else if (m.t === 'door') { const s = d.own.state; if (!d.own.spec.gull) { s.top = 0; s.winR = 0; } }
  }
  get seatedDriver() { return this.d.state === 'drive'; }
  flash(sound = 'jump') { const f = this.d.white; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); this.d.sound.once(sound); }
  // ---------------------------------------------------------------- every frame
  /** What cruise control, drive mode and the parking brake make of the driver's keys. */
  input(i) {
    const d = this.d, s = d.own.state, c = d.car; i.mode = s.drive; i.esc = s.esc; i.build = this.armed; if (d.state !== 'drive') return i;
    if (s.park && !c.airborne) { if (i.drive && !d.leaving) { s.park = 0; this.say('park'); } else i.hand = 1; }
    if (s.cruise) { if (i.drive < 0 || i.hand || c.airborne || d.leaving || !d.running || c.forward < 5) s.cruise = 0; else if (!i.drive) i.drive = clamp((this.held - c.forward) * .55 + .07, -.25, 1); }
    return i;
  }
  tick(dt) {
    const d = this.d, s = d.own.state, mph = d.car.speed * MPH; this.horn = Math.max(0, this.horn - dt); this.steam = Math.max(0, this.steam - dt); if (this.shifted && (this.shifted -= dt) <= 0) this.shifted = d.own.manual = 0; this.ms += dt * 1000; if (this.ms >= 60000) { this.ms -= 60000; s.now += 60000; }
    if (d.car.gone) { if (s.set && !this.ahead && d.car.goneFor > .9) { this.ahead = true; d.prepareTime(s.dest); } if (d.car.goneFor >= AWAY) this.arrive(s); } else if (this.armed && !d.leaving && mph >= JUMP && d.time > this.again) { this.ahead = false; d.car.vanish(); if (s.set) d.net?.tellOther({ t: 'dest', ms: s.dest - today() }); }
    if (this.seated) { const v = d.hostView; if (v.controls.swept) d.sound.once('wipe', undefined, .5); } const away = this.talk = (this.talk ?? 0) - dt;
    if (away <= 0) { this.talk = .1; if (d.remote && d.net?.state === 'open') { const text = JSON.stringify([d.model, s]); if (text !== this.sent) { this.sent = text; d.net.tellOther({ t: 'cabin', model: CARS.indexOf(d.own.spec), s }); } } this.list(); }
    if (d.sound.ctx) { this.radio ??= new Radio(d.sound); this.radio.update(this.seated && !d.away ? this.state : null); } this.hint();
  }
  /** True when this car will jump at 88: the steel car, running, with its time circuits on. */
  get armed() { const d = this.d; return d.state === 'drive' && !!d.own.spec.flies && d.running && !!d.own.state.circuits && !d.play.blocks('jump'); }
  /** Back again, ten seconds later, or on the date that was set. */
  arrive(s) {
    const d = this.d; d.car.arrive(); this.again = d.time + 4; this.steam = 2.4; s.last = s.now; if (!s.set) { s.now += AWAY * 1000; d.toast('Ten seconds have passed. For you it was only a moment.', 'ok', 5000); return; }
    s.now = s.dest; s.set = 0; d.goTo(s.now);
  }
  // ---------------------------------------------------------------- mouse and list
  mouse() {
    const el = this.d.stage.renderer.domElement, at = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r.width, r.height]; };
    this.find = (e) => { if (!this.seated || this.d.loading) return null; const [x, y, w, h] = at(e); return this.d.hostView.controls.pick(x, y, this.d.stage.camera, w, h); };
    el.addEventListener('pointerdown', (e) => { if (!this.seated || e.button) return; this.press = { x: e.clientX, y: e.clientY, t: performance.now(), hit: this.find(e), moved: false, lx: this.d.lookX ?? 0, ly: this.d.lookY ?? 0 }; });
    el.addEventListener('pointermove', (e) => {
      const p = this.press; if (p && e.buttons & 1) { const dx = e.clientX - p.x, dy = e.clientY - p.y; if (Math.hypot(dx, dy) > 5) p.moved = true; if (p.moved && this.d.shotName === 'eyes') { this.d.lookX = clamp(p.lx + dx * .0042, -2.1, 2.1); this.d.lookY = clamp(p.ly + dy * .0036, -1.15, .9); this.d.looked = this.d.time; } }
      this.over = p?.moved ? null : this.find(e); this.where = [e.clientX, e.clientY]; el.style.cursor = this.over ? 'pointer' : '';
    });
    addEventListener('pointerup', () => { const p = this.press; this.press = null; if (p?.hit && !p.moved && performance.now() - p.t < 700) { this.use(p.hit.id, p.hit.side); this.shown = this.d.time + 1.6; } });
    el.addEventListener('pointerleave', () => { this.over = null; el.style.cursor = ''; });
    el.addEventListener('wheel', (e) => { if (this.d.shotName !== 'eyes' || !this.over || !twists(this.over.id)) return; e.preventDefault(); e.stopImmediatePropagation(); this.use(this.over.id, e.deltaY < 0 ? 1 : -1); }, { passive: false, capture: true });
  }
  /** The name of the switch under the mouse. */
  hint() {
    const o = this.seated && !this.press?.moved ? this.over : null, text = o ? [nameOf(o.id), valueOf(o.id, this.state, this.live), this.d.guest && DRIVER.test(job(o.id)) ? 'driver only' : ''].filter(Boolean).join(' · ') : ''; if (text !== this.text) { this.text = text; this.tip.textContent = text; this.tip.classList.toggle('hidden', !text); } if (text) { this.tip.style.left = clamp(this.where[0] + 16, 8, innerWidth - 230) + 'px'; this.tip.style.top = clamp(this.where[1] + 18, 8, innerHeight - 40) + 'px'; }
  }
  /** The same switches as buttons in the Drive panel, so nobody has to aim. */
  list() {
    const d = this.d, box = d.panel.querySelector('#drive-switches'); box.style.display = this.seated ? '' : 'none'; if (!this.seated || !box.open) return; const view = d.hostView, body = box.querySelector('div');
    if (this.listed !== view || this.listedGuest !== d.guest) {
      this.listed = view; this.listedGuest = d.guest; body.textContent = ''; this.rows = []; const seen = new Set();
      for (const c of view.controls.all) { if (!c.click || seen.has(c.job)) continue; seen.add(c.job); const b = (text, dir, cls) => { const e = document.createElement('button'); e.type = 'button'; e.className = cls; e.textContent = text; e.disabled = d.guest && DRIVER.test(c.job); e.onclick = () => { e.blur(); this.use(c.id, dir); }; return e; };
        const row = document.createElement('div'), main = b('', 1, 'wide'), two = twists(c.id) || c.job === 'signal'; row.className = 'switch' + (/^key/.test(c.job) ? ' key' : ''); if (two) { const l = b('−', -1, 'part'), r = b('+', 1, 'part'); if (c.job === 'signal') { l.textContent = '◀'; r.textContent = '▶'; } l.setAttribute('aria-label', nameOf(c.id) + ' down'); r.setAttribute('aria-label', nameOf(c.id) + ' up'); row.append(l, main, r); } else row.append(main); body.append(row); this.rows.push([c.id, main]); }
    }
    for (const [id, e] of this.rows) { const v = /^key/.test(id) ? '' : valueOf(id, this.state, this.live), t = /^key\d/.test(id) ? id.slice(3) : nameOf(id) + (v ? ': ' + v : ''); if (e.textContent !== t) e.textContent = t; }
  }
}
