// The meeting room of the game Last Stop: one makes a game and gets a 4-digit code, up to three others type it in. When everybody is there the host starts.
import { el, overlays } from '../api/overlay.js';
import { PEOPLE } from '../people.js';
import { LastStop, memory, remember } from './last.js';
import { COLOURS } from './mates.js';
import { MOST, Party, REASONS } from './party.js';
import { LEVELS } from './rules.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), named = (id) => PEOPLE.find((p) => p.id === id)?.name ?? 'Jade';
export class Lobby {
  constructor(play, broker) {
    this.play = play; this.broker = broker; this.typing = this.stays = true; this.party = null; this.ears = new Map(); this.busy = false;
    this.box = el(`<div id="squad" class="hidden" role="dialog" aria-label="Last Stop, play with friends"><div class="box"><h2>Last Stop with friends</h2><p class="lead">Up to four together, each on their own computer. The game connects them directly.</p>
      <section data-page="start"><label>Your name in the game<input id="sq-name" maxlength="16" autocomplete="off" spellcheck="false"></label><div class="two"><div><b>Make a game</b><p>You get a code with four digits for the others.</p><button type="button" class="primary" data-do="host">Make a game</button></div><div><b>Join a game</b><input id="sq-code" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="0000" aria-label="Code"><button type="button" class="primary" data-do="join">Join</button></div></div><button type="button" data-do="shut">Not now</button></section>
      <section data-page="wait" hidden><div class="code"><b></b><span>Give this code to your friends</span></div><ol></ol><div class="level"><p>How hard</p><div class="chips"></div></div><div class="row"><button type="button" class="primary" data-do="go">Start</button><button type="button" data-do="mic"></button><button type="button" data-do="leave">Leave</button></div></section><p class="why" role="status"></p></div></div>`); document.body.append(this.box);
    const q = this.q = (s) => this.box.querySelector(s), jobs = { host: () => this.host(), join: () => this.join(), shut: () => overlays.shut(this), leave: () => { this.leave(); this.page('start'); }, go: () => this.begin(), mic: () => this.drive.talk.toggle() }; for (const b of this.box.querySelectorAll('[data-do]')) b.onclick = () => { b.blur(); jobs[b.dataset.do](); };
    for (const [k, v] of Object.entries(LEVELS)) { const b = el('<button type="button"></button>'); b.textContent = v.name; b.dataset.level = k; b.onclick = () => { b.blur(); remember({ level: k }); this.show(); }; q('.chips').append(b); }
    q('#sq-code').oninput = (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); this.why(''); }; q('#sq-code').onkeydown = (e) => { if (e.key === 'Enter') this.join(); }; q('#sq-name').onchange = () => this.name();
  }
  get drive() { return this.play.drive; }
  get on() { return overlays.open.includes(this); }
  name() { const v = this.q('#sq-name').value.trim().slice(0, 16) || this.drive.who; this.q('#sq-name').value = v; remember({ name: v }); return v; }
  why(text, calm = false) { const w = this.q('.why'); w.textContent = text; w.classList.toggle('calm', calm); }
  page(p) { this.at = p; for (const s of this.box.querySelectorAll('section')) s.hidden = s.dataset.page !== p; this.show(); }
  /** invite: the player you are connected with gets the code at once. code: somebody sent you theirs. */
  open({ invite = false, code = '' } = {}) { this.invite = invite; if (!this.on) overlays.show(this); this.q('#sq-name').value = memory().name || this.drive.who; this.q('#sq-code').value = code; if (!this.party) this.page('start'); if (invite) this.host(); else if (code) this.join(); }
  shown() { this.why(''); this.q('#sq-name').focus({ preventScroll: true }); }
  hidden() { if (this.party && !this.started) { this.leave(); this.drive.toast('You left the group.', 'info', 2500); } }
  who() { return this.drive.stage.avatar?.person ?? 'jade'; }
  link() {
    this.started = false; const on = { waiting: (code) => { this.busy = false; this.page('wait'); if (this.invite) this.play.tell({ a: 'squad', code }); }, connecting: () => {}, list: () => { if (this.party?.role === 'guest' && this.at !== 'wait') { this.busy = false; this.page('wait'); } this.show(); }, left: (p) => { this.why(`${p.name} left.`, true); this.lost = true; }, quick: () => {}, voice: (id, s) => this.voice(id, s), message: (m, from) => { if (m?.t === 'go' && from === 0 && this.party?.role === 'guest' && !this.started) this.go(m.o); else if (this.started) this.party?.early?.push([m, from]); }, closed: (why) => { const was = this.started; this.party = null; this.busy = false; this.started = false; if (was) this.dead?.(); if (this.on) { this.page('start'); if (why) this.why(REASONS[why] ?? REASONS.lost); } } };
    const p = this.party = new Party(on, this.broker); p.early = []; const t = this.drive.talk; t.extra = (track) => { p.speak(track); this.show(); }; return p;
  }
  host() { if (this.busy || this.party) return; this.busy = true; this.why('Getting a code …', true); const n = this.name(); this.link().host(n, this.who()); this.show(); }
  join() { if (this.busy || this.party) return; const c = this.q('#sq-code').value; if (!/^\d{4}$/.test(c)) { this.why('Type the four digits you got from the host.'); return; } this.busy = true; this.why('Connecting …', true); const n = this.name(); this.link().join(c, n, this.who()); this.show(); }
  leave() { const p = this.party; this.party = null; this.busy = false; this.started = false; this.drive.talk.extra = null; p?.end(); this.hush(); }
  show() {
    const p = this.party, host = p?.role === 'host', list = p?.people ?? [], t = this.drive.talk; for (const b of this.box.querySelectorAll('[data-do=host],[data-do=join]')) b.disabled = this.busy; if (this.at !== 'wait' || !p) return; if (!this.lost || !host) this.why(host ? '' : 'The host starts the game.', true); this.lost = false; this.q('.code b').textContent = p.code; this.q('.code span').textContent = host ? 'Give this code to your friends' : 'You are in this game'; const ol = this.q('ol'); ol.textContent = '';
    for (let i = 0; i < MOST; i++) { const m = list[i], li = el('<li><span></span><i></i></li>'); li.style.setProperty('--c', m ? COLOURS[m.id] : '#33454e'); li.className = m ? '' : 'free'; li.firstChild.textContent = m ? m.name : 'Free place'; li.lastChild.textContent = m ? [named(m.who), m.id === 0 ? 'host' : '', m.id === p.me ? 'you' : '', m.talk ? 'microphone on' : ''].filter(Boolean).join(' · ') : ''; ol.append(li); }
    const l = memory().level; this.q('.level').hidden = !host; for (const b of this.box.querySelectorAll('[data-level]')) { b.classList.toggle('active', b.dataset.level === l); b.setAttribute('aria-pressed', b.dataset.level === l); } const go = this.q('[data-do=go]'); go.hidden = !host; go.style.display = host ? '' : 'none'; go.textContent = list.length > 1 ? `Start with ${list.length} players` : 'Start alone'; this.q('[data-do=mic]').textContent = t.state === 'on' ? 'Microphone off' : 'Microphone on';
  }
  /** Whoever hosts presses Start. */
  begin() { const p = this.party; if (!p || p.role !== 'host' || this.started) return; const o = LastStop.clean({ level: memory().level }); p.lock(); p.send({ t: 'go', o }); this.go(o); }
  async go(o) {
    const p = this.party, d = this.drive; if (!p) return; this.started = true; overlays.shut(this); if (d.net) { d.leaveGame(); await sleep(300); } for (let i = 0; i < 100 && d.loading; i++) await sleep(100); if (p.state === 'ended') return; if (d.loading || this.play.busy || !d.active) { this.leave(); d.toast('You were busy with something else, so the game started without you.', 'warn', 5000); return; }
    let gone = false; this.dead = () => { gone = true; }; await this.play.run(LastStop.id, { ...LastStop.clean(o), party: p }, 'alone'); this.dead = null; if (gone || this.play.mode?.party !== p) { if (p.state !== 'ended') p.end(); if (gone && !this.play.mode) d.toast('The host ended the game.', 'info', 5000); this.ended(); }
  }
  // ---------------------------------------------------------------- voices
  voice(id, stream) { const was = this.ears.get(id); if (was) { was.pause(); was.srcObject = null; this.ears.delete(id); } if (!stream) return; const a = new Audio(); a.autoplay = true; a.srcObject = stream; a.volume = this.drive.talk.volume; this.ears.set(id, a); const go = () => a.play().catch(() => { const again = () => { for (const n of ['pointerdown', 'keydown']) removeEventListener(n, again, true); if (this.ears.get(id) === a) go(); }; for (const n of ['pointerdown', 'keydown']) addEventListener(n, again, true); }); go(); }
  loud(v) { for (const a of this.ears.values()) a.volume = v; }
  hush() { for (const id of [...this.ears.keys()]) this.voice(id, null); }
  /** The game is over and everybody went their way. */
  ended() { this.party = null; this.started = false; this.busy = false; this.drive.talk.extra = null; this.hush(); }
}
