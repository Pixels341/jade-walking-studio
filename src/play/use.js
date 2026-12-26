// E: everything you can use, pick up, open or talk to. Things say where they are and what they do; the nearest one in front of you gets the key.
import { Vector3 as V } from 'three';

const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }, NEAR = 1.7;
const typing = (e) => e.altKey || e.metaKey || e.ctrlKey || e.target?.isContentEditable || e.target?.matches?.('input:not([type=range]):not([type=checkbox]):not([type=color]),textarea,select');

/** A small menu that something in the world opens: numbers or the mouse choose, E or Esc closes it. */
export class Menu {
  constructor(drive) {
    this.drive = drive; this.box = el('<div id="world-menu" class="hidden" role="dialog"><strong></strong><p></p><div class="choices"></div><small>Press a number, or click. <kbd>E</kbd> closes this.</small></div>'); document.body.append(this.box);
    addEventListener('keydown', (e) => { if (!this.on || typing(e)) return; const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1]; if (n || e.code === 'KeyE' || e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (n) this.pick(Number(n) - 1); else this.close(); } }, true);
  }
  get on() { return !!this.now; }
  /** what: { title, text, rows: a table, the last value of a row marks yours, at: where it belongs (walking away closes it), choices: [{ text, note, off, go }], shut: called when it closes }. A choice that returns true keeps the menu open. */
  open(what) {
    this.now = what; const title = this.box.querySelector('strong'), text = this.box.querySelector('p'), list = this.box.querySelector('.choices'); title.textContent = what.title; text.textContent = what.text ?? ''; text.style.display = what.text ? '' : 'none'; list.textContent = '';
    what.choices.slice(0, 9).forEach((c, i) => { const b = document.createElement('button'), k = document.createElement('kbd'), s = document.createElement('span'), n = document.createElement('i'); b.type = 'button'; b.disabled = !!c.off; k.textContent = i + 1; s.textContent = c.text; n.textContent = c.note ?? ''; b.append(k, s, n); b.onclick = () => this.pick(i); list.append(b); });
    this.box.querySelector('table')?.remove(); if (what.rows) { const t = document.createElement('table'); for (const row of what.rows) { const r = t.insertRow(); r.className = row[row.length - 1] ? 'me' : ''; for (const v of row.slice(0, -1)) r.insertCell().textContent = v; } list.before(t); }
    this.box.classList.remove('hidden'); if (!what.race) this.drive.walk.held.clear(); this.drive.over.drop(); this.drive.sound.once?.('click');
  }
  pick(i) { const c = this.now?.choices[i]; if (!c || c.off) return; const now = this.now; this.drive.sound.once?.('click'); if (c.go?.() !== true && this.now === now) this.close(); }
  close() { if (!this.on) return; const was = this.now; this.now = null; was.shut?.(); this.box.classList.add('hidden'); if (this.drive.over.on && this.drive.over.view) this.drive.over.grab(); }
  tick() { const at = this.now?.at, p = this.drive.walk.root.position; if (at && Math.hypot(at.x - p.x, at.z - p.z) > 3.2) this.close(); }
}

export class Use {
  constructor(drive) { this.drive = drive; this.things = new Set(); this.menu = new Menu(drive); this.hint = el('<div id="use-hint" class="hidden"><kbd>E</kbd><span></span><i></i></div>'); document.body.append(this.hint); this.done = 0; addEventListener('blur', () => this.let()); }
  /** t: { at: a point or a function, r: reach, low: only when there is nothing else, high: before everything else, words(): text or null, hold: seconds E has to be held, go(), busy(k): while it is held } */
  add(t) { this.things.add(t); return t; }
  remove(t) { this.things.delete(t); if (this.now === t) { this.now = null; this.let(); } }
  where(t) { return typeof t.at === 'function' ? t.at() : t.at; }
  /** The thing that E means now. */
  find() {
    const d = this.drive; if (d.state !== 'foot' || d.loading || d.armed?.down || d.armed?.out) return null; const p = d.walk.root.position, over = d.over, yaw = over.on && over.view ? over.yaw : d.walk.root.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw); let best = null, least = 1e9;
    for (const t of this.things) { const q = this.where(t); if (!q) continue; const dx = q.x - p.x, dz = q.z - p.z, far = Math.hypot(dx, dz); if (far > (t.r ?? NEAR) || Math.abs(q.y - p.y) > 2.4) continue; const s = far - .6 * (dx * fx + dz * fz) / (far || 1) + (t.low ? 50 : t.high ? -50 : 0); if (s >= least || !t.words()) continue; least = s; best = t; } return best;
  }
  /** E goes down. True when there was something to do. */
  press() { const t = this.now = this.find(); if (!t) return false; if (t.hold) { this.held = t; this.done = 0; } else t.go(); return true; }
  let() { if (this.held) { this.held.busy?.(0); this.held = null; this.done = 0; } }
  tick(dt) {
    this.menu.tick(); const t = this.menu.on ? null : this.find(); if (this.held) { if (t !== this.held || this.drive.walk.held.size > 0) this.let(); else { this.done += dt / t.hold; t.busy?.(this.done); if (this.done >= 1) { const go = this.held; this.held = null; this.done = 0; go.busy?.(0); go.go(); } } }
    this.now = t; const text = t ? (t.hold ? 'Hold: ' : '') + t.words() : ''; if (text !== this.shown) { this.shown = text; this.hint.classList.toggle('hidden', !text); this.hint.querySelector('span').textContent = text; } const w = this.held ? Math.round(this.done * 100) : 0; if (w !== this.wide) { this.wide = w; this.hint.querySelector('i').style.width = w + '%'; }
  }
}
