// Everything that lies over the game and takes the keyboard: console, chat, emotes, pause, inventory, phone. Esc closes the topmost one.
// This file is loaded before everything else, so its listener comes first and the game never sees a key that is meant for an overlay.
export const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const inField = (e) => !!e.target?.isContentEditable || !!e.target?.matches?.('input:not([type=range]):not([type=checkbox]):not([type=color]),textarea,select');

class Overlays {
  constructor() {
    this.open = []; this.keys = new Map(); this.more = [];
    if (typeof addEventListener !== 'function') return;
    addEventListener('keydown', (e) => {
      const top = this.open.at(-1), stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
      if (e.key === 'Escape' && top) { stop(); if (!e.repeat && performance.now() - (top.at ?? 0) > 250) this.shut(top); return; }
      if (top?.key?.(e)) { stop(); return; }
      const plain = !e.altKey && !e.ctrlKey && !e.metaKey, f = plain && this.keys.get(e.code); if (f && (/^F\d/.test(e.code) || (!inField(e) && !top?.typing))) { if (e.repeat || f() !== false) stop(); return; }
      if (top?.typing && inField(e)) { e.stopImmediatePropagation(); return; }                 // typing: no other part of the game hears it
      if (!inField(e) && plain) for (const g of this.more) if (g(e)) { stop(); return; }
    }, true);
    // letters that are typed must not count as held keys when they are let go
    addEventListener('keyup', (e) => { if (this.open.at(-1)?.typing && inField(e)) e.stopImmediatePropagation(); }, true);
    // a click into the picture leads back into the game
    addEventListener('pointerdown', (e) => { if (e.target?.matches?.('#stage canvas')) for (const o of [...this.open]) if (!o.stays) this.shut(o); }, true);
  }
  /** o: { box, typing, shown(), hidden(), key(e), stays } */
  show(o) { if (this.open.includes(o)) return; this.open.push(o); o.at = performance.now(); this.taken?.(); o.box.classList.remove('hidden'); o.shown?.(); }
  shut(o) { const i = this.open.indexOf(o); if (i < 0) return; this.open.splice(i, 1); o.box.classList.add('hidden'); if (o.box.contains(document.activeElement)) document.activeElement.blur(); o.hidden?.(); if (!this.open.length) this.given?.(); }
  toggle(o) { if (this.open.includes(o)) this.shut(o); else this.show(o); }
  get typing() { return this.open.some((o) => o.typing); }
}
export const overlays = new Overlays();
