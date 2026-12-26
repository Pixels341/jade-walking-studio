// Esc: the pause. Alone the world stands still meanwhile; with a second player it cannot, because they go on playing.
import { el, overlays } from '../api/overlay.js';
import { full } from './full.js';

export class Pause {
  constructor(drive) {
    this.drive = drive; this.stays = true; this.deep = false;
    this.box = el('<div id="pause" class="hidden" role="dialog" aria-label="Pause"><div><h2>Paused</h2><p></p><nav><button type="button" data-do="go" class="primary">Back to the game <kbd>Esc</kbd></button><button type="button" data-do="keys">Controls</button><button type="button" data-do="settings">Settings and sound</button><button type="button" data-do="two">Two players</button><button type="button" data-do="admin">Admin menu <kbd>F4</kbd></button><button type="button" data-do="full"></button><button type="button" data-do="stop">Stop the game</button><button type="button" data-do="room">To the room</button></nav></div></div>'); document.body.append(this.box);
    const page = (p) => () => { this.deep = true; overlays.shut(this); drive.menu.open(p); }, jobs = { go: () => { full.enter(); overlays.shut(this); }, keys: page('keys'), settings: page('settings'), two: page('two'), admin: () => { overlays.shut(this); drive.menu.open('home'); }, full: () => { full.set(!full.on); }, stop: () => { overlays.shut(this); drive.play.quit(); }, room: () => { overlays.shut(this); drive.play.mode ? drive.play.quit(true).then(() => drive.leave()) : drive.leave(); } };
    for (const b of this.box.querySelectorAll('button')) b.onclick = () => { b.blur(); jobs[b.dataset.do](); }; full.changed = () => this.words(); this.words();
  }
  get on() { return overlays.open.includes(this); }
  /** The world stands still. */
  get still() { const d = this.drive; return (this.on || this.deep) && d.active && !d.loading && !d.net && !d.play?.mode?.live; }
  words() { const d = this.drive; this.box.querySelector('[data-do=full]').textContent = full.on ? 'Leave full screen' : 'Full screen'; this.box.querySelector('[data-do=stop]').hidden = !d.play?.mode; this.box.querySelector('[data-do=room]').hidden = ['enter', 'exit', 'walkTo'].includes(d.state); this.box.querySelector('p').textContent = d.play?.mode?.live ? 'The game goes on for the others.' : d.net ? (d.remote ? `The game goes on for ${d.other}.` : 'You are still waiting for the other player.') : 'Everything waits until you come back.'; this.box.querySelector('h2').textContent = d.remote || d.play?.mode?.live ? 'Menu' : 'Paused'; }
  shown() { this.deep = false; this.with = !!this.drive.remote || !!this.drive.play?.mode?.live; this.words(); this.rest(); this.box.querySelector('button').focus({ preventScroll: true }); }
  hidden() { this.rest(); }
  /** The sound stops together with the world. */
  rest() { this.drive.sound.halt(this.still); }
  /** Somebody came or left while the menu is open. */
  update() { const now = !!this.drive.remote || !!this.drive.play?.mode?.live; if (this.on && now !== this.with) { this.with = now; this.words(); } }
  open() { const d = this.drive; if (this.on || !d.active || d.loading) return; overlays.show(this); }
  toggle() { if (this.on) overlays.shut(this); else this.open(); }
  /** A page of the menu that was opened from here is closed again. */
  back() { if (!this.deep) return false; this.deep = false; this.open(); return true; }
  /** Something was chosen there: the game goes on. */
  end() { this.deep = false; this.rest(); }
}
