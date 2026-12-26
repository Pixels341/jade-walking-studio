// P: the phone. It lists the vehicles in your garage; the one you pick comes driving up to you.
import { el, overlays } from '../api/overlay.js';
import { CARS } from '../drive/cars.js';

export class Phone {
  constructor(glue) {
    this.glue = glue; this.drive = glue.drive; this.box = el('<div id="phone" class="hidden" role="dialog" aria-label="Phone"><div class="screen"><header><time></time><span>Lakeside Mobile</span></header><h2>Garage</h2><p></p><div class="cars"></div><footer><kbd>P</kbd> puts it away</footer></div></div>'); document.body.append(this.box);
    const list = this.box.querySelector('.cars'); for (const c of CARS) { const b = el(`<button type="button" data-car="${c.id}"><b></b><i></i></button>`); b.querySelector('b').textContent = c.name; b.onclick = () => { b.blur(); this.call(c.id); }; list.append(b); }
    overlays.keys.set('KeyP', () => { if (!this.drive.active) return false; if (overlays.open.includes(this)) overlays.shut(this); else if (!overlays.open.length) { this.drive.use.menu.close(); overlays.show(this); } else return false; return true; });
  }
  shown() { this.drive.sound.wake(); this.drive.sound.once?.('click'); this.words(); }
  /** Why nothing can be called now, or null. */
  get why() { const d = this.drive; return d.play.mode ? 'Not while a game is running.' : !this.glue.here ? 'No signal in this time. It works today.' : d.visit?.inside ? 'Go outside first, a vehicle needs room.' : d.state !== 'foot' ? 'Get out first, then call a vehicle.' : d.remote?.flags.aboard ? `${d.other} is sitting in your vehicle.` : null; }
  words() {
    const d = this.drive, { why } = this, p = this.glue.you(); this.box.querySelector('time').textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); this.box.querySelector('p').textContent = why ?? 'Pick one and it comes to you.';
    for (const b of this.box.querySelectorAll('[data-car]')) { const mine = b.dataset.car === d.model, far = Math.round(Math.hypot(d.car.x - p.x, d.car.z - p.z)); b.disabled = !!why; b.classList.toggle('active', mine); b.querySelector('i').textContent = mine ? (d.inCar ? 'You are in it' : `Parked ${far < 1000 ? far + ' m' : (far / 1000).toFixed(1) + ' km'} away`) : 'In the garage'; }
  }
  update(dt) { if (!overlays.open.includes(this) || (this.due = (this.due ?? 0) - dt) > 0) return; this.due = .5; this.words(); }
  async call(id) {
    const { why, drive: d } = this; if (why) { d.toast(why, 'info', 3000); return; } if (d.loading || this.coming) return; overlays.shut(this); this.coming = true;
    try { if (id !== d.model || d.special) { const note = d.toast(`${CARS.find((c) => c.id === id).name} is on its way.`, 'info', 20000); try { if (!(await d.fetchCar(id))) return; } finally { note?.remove?.(); } } if (d.state !== 'foot') return; if (!this.glue.arrive()) d.toast('There is no room for it here. Try a wider place, such as a road.', 'info', 4000); }
    finally { this.coming = false; }
  }
}
