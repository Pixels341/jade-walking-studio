// What stands on the screen in the game Last Stop: points, chain and pot, wave, the double zone, health, cards, and words at the place of a hit.
import * as THREE from 'three';
import { el } from '../api/overlay.js';
import { CARDS } from './rules.js';
import { COLOURS } from './mates.js';

const n0 = (v) => Math.round(v).toLocaleString('en-US'), clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'), P = new THREE.Vector3(), POPS = 16;
export class Hud {
  constructor() {
    this.root = el(`<div id="ls-hud" class="ui" aria-hidden="true">
      <div class="ls-points"><div class="best">BEST <b>0</b></div><div class="sum"><i></i><b>0</b></div><div class="chain off"><span class="x">×1</span><div><b></b><em></em><div class="bar"><i></i></div></div></div><div class="pot off"><kbd>B</kbd><span>BANK</span><b></b></div><div class="streak"></div></div>
      <div class="ls-wave"><div class="no"><span>WAVE</span><b>01</b></div><div class="left"><b>0</b> LEFT</div><div class="clock">0:00</div><div class="zone off"><b class="x2">×2</b><svg viewBox="-12 -12 24 24"><path d="M0-9 7 7 0 3-7 7Z"/></svg><div><b class="far"></b><span class="name"></span></div><em></em></div><ul></ul></div>
      <div class="ls-life"><div class="row"><b>100</b><div class="segs">${'<i><u></u></i>'.repeat(10)}</div></div><div class="flare"><kbd>G</kbd> FLARE <b>2</b><span class="lamp"><kbd>F</kbd> LIGHT</span><span class="lamp mic off"><kbd>N</kbd> MIC <u></u></span></div></div>
      <div class="ls-mid"><div class="over"><kbd>T</kbd><span>OVERDRIVE</span><div class="bar"><i></i></div></div><div class="wheel"><kbd>Y</kbd><span>ROULETTE</span><b>1,500</b></div></div>
      <div class="ls-big"><b></b><span></span></div><div class="ls-note"></div><div class="ls-cards off"></div><div class="ls-spin off"><span></span></div><svg class="ls-arcs" viewBox="-100 -100 200 200"></svg><div class="ls-pops"></div><div class="ls-list off"></div></div>`);
    const q = (s) => this.root.querySelector(s); this.q = Object.fromEntries(Object.entries({ best: '.best b', zeros: '.sum i', sum: '.sum b', sumBox: '.sum', chain: '.chain', x: '.chain .x', n: '.chain b', to: '.chain em', bar: '.chain .bar i', pot: '.pot', potN: '.pot b', streak: '.streak', wave: '.no b', left: '.left b', clock: '.clock', zone: '.zone', arrow: '.zone svg', far: '.zone .far', zname: '.zone .name', ztime: '.zone em', mates: '.ls-wave ul', life: '.ls-life .row b', segs: '.segs', lifeBox: '.ls-life', flare: '.flare b', mic: '.mic', micOn: '.mic u', over: '.over', overBar: '.over .bar i', wheel: '.wheel', big: '.ls-big', note: '.ls-note', cards: '.ls-cards', spin: '.ls-spin', arcs: '.ls-arcs', pops: '.ls-pops', list: '.ls-list' }).map(([k, s]) => [k, q(s)]));
    this.had = {}; this.pops = Array.from({ length: POPS }, () => { const e = el('<div><b></b><span></span></div>'); this.q.pops.append(e); return { e, t: 9 }; }); this.nextPop = 0; this.arcs = []; this.shown = 0; document.body.append(this.root);
  }
  /** Only what changed is written. */
  set(k, v, fn) { if (this.had[k] !== v) { this.had[k] = v; fn(v); } }
  text(k, v) { this.set(k, v, () => { this.q[k].textContent = v; }); }
  flag(k, name, on) { this.set(k + name, !!on, () => this.q[k].classList.toggle(name, !!on)); }
  beat(k, name = 'beat') { const c = this.q[k].classList; c.remove(name); void this.q[k].offsetWidth; c.add(name); }
  // ---------------------------------------------------------------- every frame
  /** s: { score, best, wave, left, time, zone: { far, turn, name, left, in }, health, flares, over: left of the overdrive or 0, overAll, wheel: whether it can be turned, lamp } */
  show(dt, s) {
    const S = s.score; this.shown += (S.all - this.shown) * (1 - Math.exp(-dt * 11)); if (Math.abs(S.all - this.shown) < 1) this.shown = S.all; const sum = Math.round(this.shown); this.set('sum', sum, () => { const t = n0(sum); this.q.sum.textContent = t; this.q.zeros.textContent = sum > 999999 ? '' : '000,000'.slice(0, 7 - (sum ? t.length : 0)).replace(/,$/, (c) => (t.length === 3 ? c : '')); if (!sum) this.q.sum.textContent = ''; }); this.text('best', n0(Math.max(s.best, S.all)));
    const on = S.chain > 0, times = S.times * (S.two ? 2 : 1); this.flag('chain', 'off', !on && S.times < 2); this.set('x', '×' + times, (v) => { this.q.x.textContent = v; this.beat('chain'); }); this.text('n', `${S.chain} IN A ROW`); this.text('to', S.next ? `${S.next} TO ×${(S.times + 1) * (S.two ? 2 : 1)}` : 'AS HIGH AS IT GOES'); const w = on ? Math.round(S.left / S.long * 100) : 0; this.set('bar', w, () => { this.q.bar.style.width = w + '%'; this.q.bar.classList.toggle('low', w < 30); }); this.flag('chain', 'two', S.two);
    this.flag('pot', 'off', !(S.pot > 0)); this.text('potN', '+' + n0(S.pot)); this.flag('pot', 'much', S.pot > 6000); this.text('wave', String(s.wave).padStart(2, '0')); this.text('left', n0(s.left)); this.text('clock', clock(s.time));
    const z = s.zone; this.flag('zone', 'off', !z); if (z) { this.text('far', z.in ? 'YOU ARE IN IT' : Math.round(z.far) + ' M'); this.text('zname', z.name); this.text('ztime', clock(Math.max(0, z.left))); this.flag('zone', 'in', z.in); const a = Math.round(z.turn * 57.3 / 3) * 3; this.set('arrow', a, () => { this.q.arrow.style.transform = `rotate(${a}deg)`; }); }
    const h = Math.max(0, Math.ceil(s.health)); this.text('life', h); this.set('segs', h, () => { [...this.q.segs.children].forEach((e, i) => { e.firstChild.style.width = Math.min(100, Math.max(0, h - i * 10) * 10) + '%'; }); }); this.flag('lifeBox', 'low', h < 35); this.text('flare', s.flares); const o = Math.round((s.over > 0 ? s.over / s.overAll : S.charge) * 100); this.set('overBar', o, () => { this.q.overBar.style.width = o + '%'; }); this.flag('over', 'full', S.charge >= 1 && !(s.over > 0)); this.flag('over', 'on', s.over > 0); this.flag('wheel', 'off', !s.wheel);
    if (this.bigLeft > 0 && (this.bigLeft -= dt) <= 0) this.q.big.classList.remove('on'); if (this.noteLeft > 0 && (this.noteLeft -= dt) <= 0) this.q.note.classList.remove('on'); if (this.streakLeft > 0 && (this.streakLeft -= dt) <= 0) this.q.streak.classList.remove('on');
    for (const a of this.arcs) { a.t += dt; a.e.style.opacity = Math.max(0, 1 - a.t / 1.3); } this.arcs = this.arcs.filter((a) => a.t < 1.3 || (a.e.remove(), false));
  }
  /** The words that float where somebody was hit. */
  float(dt, camera, box) { for (const p of this.pops) { if (p.t > 1.25) { if (p.on) { p.on = false; p.e.className = ''; } continue; } p.t += dt; P.copy(p.at).project(camera); const x = box.left + (P.x + 1) / 2 * box.width, y = box.top + (1 - P.y) / 2 * box.height - p.t * 34; p.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; p.e.style.opacity = P.z > 1 ? 0 : Math.min(1, (1.25 - p.t) * 3); } }
  pop(at, words, points, kind = '') { const p = this.pops[this.nextPop++ % POPS]; p.at = at.clone(); p.t = 0; p.on = true; p.e.className = 'on ' + kind; p.e.firstChild.textContent = '+' + n0(points); p.e.lastChild.textContent = words.join(' · '); }
  /** Where a blow came from. turn: 0 is in front, to the right positive. */
  arc(turn) { const a = document.createElementNS('http://www.w3.org/2000/svg', 'path'); a.setAttribute('d', 'M-26-78A82 82 0 0 1 26-78L20-70A73 73 0 0 0-20-70Z'); a.setAttribute('transform', `rotate(${(turn * 57.3).toFixed(0)})`); this.q.arcs.append(a); this.arcs.push({ e: a, t: 0 }); }
  big(text, more = '', seconds = 3, kind = '') { this.q.big.className = 'ls-big on ' + kind; this.q.big.firstChild.textContent = text; this.q.big.lastChild.textContent = more; this.bigLeft = seconds; }
  note(text, seconds = 2.2, kind = '') { this.q.note.textContent = text; this.q.note.className = 'ls-note on ' + kind; this.noteLeft = seconds; }
  streak(text) { this.q.streak.textContent = text; this.q.streak.className = 'streak on'; this.beat('streak'); this.streakLeft = 2.2; }
  // ---------------------------------------------------------------- cards, wheel, players
  /** ids: three cards, or null. rank(id), about: { title, text, next } */
  cards(ids, rank, about) {
    const box = this.q.cards; box.textContent = ''; box.classList.toggle('off', !ids); if (!ids) return; box.append(el(`<div class="head"><b></b><span></span><em>CHOOSE AN UPGRADE</em></div>`)); box.querySelector('.head b').textContent = about.title; box.querySelector('.head span').textContent = about.text; const row = el('<div class="row"></div>');
    ids.forEach((id, i) => { const c = CARDS[id], r = rank(id), e = el(`<div class="card g${['WEAPONS', 'SCORE', 'SURVIVAL', 'RIGHT NOW'].indexOf(c.group)}"><small></small><b></b><p></p><div class="rank"></div><kbd>${i + 1}</kbd></div>`); e.querySelector('small').textContent = c.group; e.querySelector('b').textContent = c.name; e.querySelector('p').textContent = c.text; e.querySelector('.rank').innerHTML = c.now ? 'AT ONCE' : Array.from({ length: c.most }, (_, k) => `<i class="${k < r ? 'had' : k === r ? 'new' : ''}"></i>`).join(''); row.append(e); }); box.append(row, el('<div class="foot"><span></span><b></b></div>')); box.querySelector('.foot span').textContent = 'NEXT: ' + about.next;
  }
  cardTime(s) { const b = this.q.cards.querySelector('.foot b'); if (b) { const t = Math.ceil(s) + ' S'; if (b.textContent !== t) b.textContent = t; } }
  chosen(i) { const c = this.q.cards.querySelectorAll('.card'); c.forEach((e, k) => e.classList.add(k === i ? 'yes' : 'no')); }
  spinning(text, end = false) { const s = this.q.spin; s.classList.toggle('off', !text); s.classList.toggle('end', end); if (text) s.firstChild.textContent = text; }
  /** list: [{ id, name, health, down, out, talk }] */
  mates(list) { const key = list.map((m) => [m.id, m.name, Math.round(m.health / 5), m.down, m.out, m.talk]).join('|'); this.set('mates', key, () => { this.q.mates.textContent = ''; for (const m of list) { const e = el('<li><span></span><div class="bar"><i></i></div></li>'); e.firstChild.textContent = m.name + (m.out ? ' · OUT' : m.down ? ' · DOWN' : ''); e.style.setProperty('--c', COLOURS[m.id]); e.className = (m.down || m.out ? 'down ' : '') + (m.talk ? 'talk' : ''); e.querySelector('i').style.width = (m.down || m.out ? 0 : m.health) + '%'; this.q.mates.append(e); } }); }
  /** Everybody's points, while Tab is held. */
  table(rows) { const l = this.q.list; l.classList.toggle('off', !rows); if (!rows) return; l.innerHTML = '<table><tr><th>PLAYER</th><th>POINTS</th><th>GOT</th><th>HEADSHOTS</th><th>PING</th></tr></table>'; for (const r of rows) { const t = l.firstChild.insertRow(); t.className = r.me ? 'me' : ''; for (const v of [r.name, n0(r.points), r.kills, r.heads, r.me ? '' : r.ping ? r.ping + ' ms' : '…']) t.insertCell().textContent = v; } }
  dispose() { this.root.remove(); }
}
