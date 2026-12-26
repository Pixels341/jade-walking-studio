// Full screen, and keeping the browser's own shortcuts out of the game. Ctrl is a game key (crouch), and Ctrl + W would close the tab: in full screen the browser hands it to the game,
// in a window it asks first.
const KEY = 'jade-full';
export const full = {
  want: true, away: false,
  init(drive) {
    this.drive = drive; try { this.want = localStorage.getItem(KEY) !== '0'; } catch { /* storage is off */ }
    document.addEventListener('fullscreenchange', () => { if (this.on) this.lock(); else if (!this.leaving) this.away = true; this.leaving = false; this.changed?.(); });
    addEventListener('keydown', (e) => { if (e.code.startsWith('Control')) this.ctrl = performance.now(); if (!drive.active || !e.ctrlKey || e.altKey || e.metaKey) return; this.ctrl = performance.now(); if (/^(Key[WASDEFRGNTQXCVZ]|Digit\d|Space)$/.test(e.code) && !e.target?.matches?.('input,textarea')) e.preventDefault(); }, true);
    addEventListener('keyup', (e) => { if (e.code.startsWith('Control')) this.ctrl = performance.now(); }, true);
    addEventListener('beforeunload', (e) => { if (drive.active && !this.on && performance.now() - (this.ctrl ?? -1e9) < 900) { e.preventDefault(); e.returnValue = ''; } });
  },
  get on() { return !!document.fullscreenElement; },
  lock() { navigator.keyboard?.lock?.(['Escape', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyN', 'KeyT', 'ControlLeft', 'ControlRight', 'Tab'])?.catch?.(() => {}); },
  /** From a click or a key: goes to full screen, unless somebody left it on purpose. */
  enter() { if (!this.want || this.away || this.on) return; document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); },
  leave() { if (!this.on) return; this.leaving = true; document.exitFullscreen().catch(() => {}); },
  /** The switch. */
  set(on) { this.want = on; this.away = false; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* storage is off */ } if (on) this.enter(); else this.leave(); this.changed?.(); },
};
