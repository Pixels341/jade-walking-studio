// T: talking to the other player in writing. What begins with /me stands over your head, other lines with a slash are commands.
import * as THREE from 'three';
import { el, overlays } from './overlay.js';

const STAY = 9, OVER = 7, MOST = 160;
export const tidy = (s) => (typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MOST) : '');
/** Breaks a text into lines that are no wider than that. */
export function wrap(text, wide, measure, most = 4) { const out = []; let line = ''; for (let w of text.split(' ')) { while (measure(w) > wide) { let n = w.length; while (n > 1 && measure(w.slice(0, n)) > wide) n--; if (line) { out.push(line); line = ''; } out.push(w.slice(0, n)); w = w.slice(n); } const t = line ? line + ' ' + w : w; if (measure(t) > wide) { out.push(line); line = w; } else line = t; } if (line) out.push(line); if (out.length > most) { out.length = most; out[most - 1] += '…'; } return out; }

/** Words over somebody's head. */
class Words {
  constructor(scene) { const c = document.createElement('canvas'); c.width = 1024; c.height = 320; const t = this.map = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.g = c.getContext('2d'); this.o = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false })); this.o.name = 'Words'; this.o.renderOrder = 20; this.o.visible = false; this.left = 0; scene.add(this.o); }
  say(text) { const { g } = this, font = 60; g.clearRect(0, 0, 1024, 320); g.font = `600 ${font}px 'Segoe UI', system-ui, sans-serif`; const lines = wrap(text, 940, (s) => g.measureText(s).width), h = lines.length * 72; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 13; g.strokeStyle = 'rgba(12,10,22,.85)'; g.fillStyle = '#ffd9f0'; lines.forEach((l, i) => { const y = 320 - h + 36 + i * 72; g.strokeText(l, 512, y); g.fillText(l, 512, y); }); this.map.needsUpdate = true; this.left = OVER; }
  place(p, camera, dt) { this.left -= dt; const on = this.left > 0 && !!p; this.o.visible = on; if (!on) return; const far = camera.position.distanceTo(p), size = Math.min(9, Math.max(.95, far * .20)); this.o.position.copy(p); this.o.position.y += size * .3125 / 2; this.o.scale.set(size, size * .3125, 1); this.o.material.opacity = Math.min(1, this.left / .6) * (far < .9 ? 0 : 1); }
}

export class Chat {
  constructor(api, drive) {
    this.api = api; this.drive = drive; this.typing = true; this.past = []; this.at = 0; this.mine = new Words(drive.stage.scene); this.theirs = new Words(drive.stage.scene);
    this.list = el('<div id="chat-list" class="ui" role="log" aria-live="polite"></div>'); this.box = el('<form id="chat" class="hidden" autocomplete="off"><input type="text" maxlength="160" spellcheck="false" aria-label="Chat" placeholder="Say something. /me stands over your head."><small>Enter sends, ↑ earlier lines</small></form>'); document.body.append(this.list, this.box);
    this.field = this.box.querySelector('input'); this.box.onsubmit = (e) => { e.preventDefault(); const t = tidy(this.field.value); overlays.shut(this); if (t) { this.past = [...this.past.filter((x) => x !== t), t].slice(-50); this.enter(t); } }; overlays.keys.set('KeyT', () => overlays.show(this));
  }
  /** Up and down: what you wrote before. What you were just writing comes back at the end. */
  key(e) { if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return false; const n = this.past.length, was = this.at; if (was === n) this.draft = this.field.value; this.at = Math.max(0, Math.min(n, was + (e.key === 'ArrowUp' ? -1 : 1))); if (this.at !== was) this.field.value = this.past[this.at] ?? this.draft ?? ''; this.field.setSelectionRange(this.field.value.length, this.field.value.length); return true; }
  shown() { this.at = this.past.length; this.draft = ''; this.field.value = ''; this.field.focus(); this.list.classList.add('open'); }
  hidden() { this.list.classList.remove('open'); }
  enter(t) { const me = /^\/me(?:\s+([\s\S]*))?$/i.exec(t); if (me) { if (me[1]) this.me(me[1]); else this.line('', 'Write something after /me.', 'info'); return; } if (t[0] === '/') { if (!this.api.run(t)) this.line('', `There is no command ${t.split(' ')[0]}. F8 opens the console, /help lists them all.`, 'error'); return; } this.line(this.drive.who, t, 'mine'); if (!this.api.game.send({ t: 'chat', x: t })) this.line('', 'Nobody else is here to read it. Two players: connect first.', 'info'); this.api.emit('chat', { from: 'me', text: t }); }
  /** Over your own head, here and at the other player's. */
  me(text) { const t = tidy(text); if (!t) return; this.mine.say(t); this.line(this.drive.who, t, 'me mine'); this.api.game.send({ t: 'me', x: t }); this.api.emit('me', { from: 'me', text: t }); }
  heard(m) { const now = performance.now(); this.got = (this.got ?? []).filter((x) => now - x < 4000); if (this.got.length > 12) return; this.got.push(now); const t = tidy(m.x); if (!t) return; if (m.t === 'me') { this.theirs.say(t); this.line(this.drive.other, t, 'me'); this.api.emit('me', { from: 'other', text: t }); } else { this.line(this.drive.other, t, 'theirs'); this.drive.sound?.once?.('click'); this.api.emit('chat', { from: 'other', text: t }); } }
  line(who, text, kind) { const p = document.createElement('p'), b = document.createElement('b'); p.className = kind; if (who) { b.textContent = kind.startsWith('me') ? who : who + ':'; p.append(b, ' '); } p.append(text); this.list.append(p); while (this.list.childElementCount > 30) this.list.firstChild.remove(); this.list.scrollTop = 1e6; setTimeout(() => p.classList.add('old'), STAY * 1000); }
  update(dt, camera) { const d = this.drive, up = (p, y) => { if (p) p.y += y; return p; }, a = d.stage.avatar, own = d.over.on && d.over.own, r = d.remote; if (this.mine.left > 0) this.mine.place(a && !own ? up(a.bones.get('head').node.getWorldPosition(new THREE.Vector3()), .30) : null, camera, dt); if (this.theirs.left > 0) this.theirs.place(r?.group.visible && !d.apart ? up(r.spot('head'), .62) : null, camera, dt); }
}
