// F8: the console comes down from the top. It shows what scripts say, and takes commands that begin with a slash.
import { el, overlays } from './overlay.js';

export class Console {
  constructor(api) {
    this.api = api; this.typing = true; this.past = []; this.at = 0;
    this.box = el('<div id="console" class="hidden" role="dialog" aria-label="Console"><div class="lines" role="log"></div><form autocomplete="off"><span>&gt;</span><input type="text" spellcheck="false" maxlength="300" aria-label="Command" placeholder="/help lists all commands"><small>F8 or Esc closes this</small></form></div>'); document.body.append(this.box);
    this.lines = this.box.querySelector('.lines'); this.field = this.box.querySelector('input'); this.box.querySelector('form').onsubmit = (e) => { e.preventDefault(); this.enter(); }; overlays.keys.set('F8', () => overlays.toggle(this)); for (const l of api.log) this.print(l);
  }
  shown() { this.field.value = ''; this.at = this.past.length; this.field.focus(); this.lines.scrollTop = 1e6; }
  print(line) { const p = document.createElement('p'); p.className = line.kind; p.textContent = line.text; this.lines.append(p); while (this.lines.childElementCount > 300) this.lines.firstChild.remove(); this.lines.scrollTop = 1e6; }
  clear() { this.lines.textContent = ''; }
  enter() { const t = this.field.value.trim(); this.field.value = ''; if (!t) return; this.past = [...this.past.filter((x) => x !== t), t].slice(-40); this.at = this.past.length; this.print({ text: '> ' + t, kind: 'typed' }); if (!this.api.run(t)) this.print({ text: `There is no command ${t.split(/\s/)[0]}. /help lists them all.`, kind: 'error' }); }
  /** Up and down: earlier lines. Tab: completes the name of a command. */
  key(e) {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { this.at = Math.max(0, Math.min(this.past.length, this.at + (e.key === 'ArrowUp' ? -1 : 1))); this.field.value = this.past[this.at] ?? ''; return true; }
    if (e.key === 'Tab') { const m = /^\/?(\S*)$/.exec(this.field.value); if (m) { const fit = [...this.api.commands.keys()].filter((n) => n.startsWith(m[1].toLowerCase())).sort(); if (fit.length === 1) this.field.value = `/${fit[0]} `; else if (fit.length) this.print({ text: fit.map((n) => '/' + n).join('  '), kind: 'info' }); } return true; } return false;
  }
}
