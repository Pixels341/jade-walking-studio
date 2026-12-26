// Your own pictures on clothes: the part of the Characters page where they are added, and the hand that drags them along the cloth.
import * as THREE from 'three';
import { READY } from '../drive/pictures.js';
import { BIG, PRINTS, printsOf, rememberPrints, SMALL } from './print.js';
import { Picker3 } from './pick.js';
import { wornBy } from './wardrobe.js';

const small = (im, n = 56) => { const c = document.createElement('canvas'), k = n / Math.max(im.width, im.height); c.width = Math.max(1, im.width * k); c.height = Math.max(1, im.height * k); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); return c; };
export class Stickers {
  /** root: an element to fill. avatar: () => who you are. garage: keeps pictures (drive/garage.js). changed(): they are different now */
  constructor(root, { avatar, stage, garage, toast, changed }) {
    Object.assign(this, { root, avatar, stage, garage, toast, changed }); this.chosen = -1; this.pick = new Picker3(stage);
    root.innerHTML = `<details class="prints"><summary>Your own pictures on the clothes</summary><p class="hint">Add a picture, then drag it along the clothes to where you want it.</p><button type="button" class="wide" data-do="add">Add a picture…</button><input type="file" accept="image/*" hidden><h4>Ready-made</h4><div class="prints-row" data-list="ready">${READY.map(([id, n]) => `<button type="button" data-ready="${id}" title="${n}" aria-label="${n}"></button>`).join('')}</div>
      <div data-part="has"><h4>On these clothes</h4><div class="prints-row" data-list="has"></div></div><div data-part="edit"><label>Size <input type="range" data-edit="size" min="${SMALL * 100}" max="${BIG * 100}" step="1"></label><label>Angle <input type="range" data-edit="turn" min="-180" max="180" step="1"></label><button type="button" class="wide" data-do="gone">Remove this picture</button></div></details>`;
    const q = this.q = (s) => root.querySelector(s); for (const b of root.querySelectorAll('[data-ready]')) b.append(small(READY.find((r) => r[0] === b.dataset.ready)[2]()));
    root.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; b.blur(); const D = b.dataset; if (D.ready) this.add(READY.find((r) => r[0] === D.ready)[2]()); else if (D.pick) this.choose(+D.pick); else if (D.do === 'add') q('input[type=file]').click(); else if (D.do === 'gone') this.remove(); });
    q('input[type=file]').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) this.file(f); }; q('details').ontoggle = () => { if (!q('details').open) this.choose(-1); };
    for (const [k, of] of [['size', (v) => v / 100], ['turn', (v) => v * Math.PI / 180]]) { const i = q(`[data-edit=${k}]`); i.oninput = () => this.edit({ [k]: of(+i.value) }, false); i.onchange = () => { this.edit({ [k]: of(+i.value) }, true); i.blur(); }; }
    addEventListener('pointerdown', (e) => this.down(e), true); addEventListener('pointermove', (e) => this.drag(e), true); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => this.up(e), true);
    addEventListener('keydown', (e) => { if (this.on && this.chosen >= 0 && ['Delete', 'Backspace'].includes(e.code) && !e.target?.matches?.('input[type=text],textarea')) { e.preventDefault(); e.stopPropagation(); this.remove(); } }, true); this.show();
  }
  get prints() { const f = this.avatar()?.fabric; return f?.ready ? f.prints : null; }
  /** True while this part of the page is open: only then the mouse belongs to the pictures. */
  get on() { return !!this.prints && this.q('details').open && this.root.offsetParent !== null; }
  /** Puts the pictures on that belong to what somebody wears. */
  dress(body) { const p = body?.fabric?.ready && body.fabric.prints; if (p) { const l = body.person ? printsOf(body.person, wornBy(body)) : []; p.set(l, this.garage().pics); this.garage().pics.want(l.map((x) => x.id)); } if (body === this.avatar()) this.choose(-1); this.show(); }
  /** Pictures that were stored have arrived. */
  arrived() { this.prints?.place(); this.show(); }
  show() {
    const p = this.prints, L = p?.list ?? []; this.root.classList.toggle('hidden', !p || !this.avatar()?.person); this.q('[data-part=has]').style.display = L.length ? '' : 'none';
    this.q('[data-list=has]').replaceChildren(...L.map((x, i) => { const b = document.createElement('button'), im = p.pics?.get(x.id); b.type = 'button'; b.dataset.pick = i; b.title = `Picture ${i + 1}`; b.setAttribute('aria-label', b.title); if (im) b.append(small(im)); return b; })); this.choose(this.chosen < L.length ? this.chosen : -1);
  }
  choose(i) { this.chosen = i; const p = this.prints, x = p?.list[i]; p?.mark(x ? i : -1); this.q('[data-part=edit]').style.display = x ? '' : 'none'; if (x) { this.q('[data-edit=size]').value = Math.round(x.size * 100); this.q('[data-edit=turn]').value = Math.round(x.turn * 180 / Math.PI); } for (const b of this.root.querySelectorAll('[data-pick]')) b.classList.toggle('active', +b.dataset.pick === i); }
  save(list) { const a = this.avatar(); this.prints.set(list, this.garage().pics); rememberPrints(a.person, wornBy(a), list); this.show(); this.changed(); }
  edit(part, done) { const p = this.prints, i = this.chosen; if (!p?.list[i]) return; const l = p.list.map((x, n) => (n === i ? { ...x, ...part } : x)); if (done) this.save(l); else { p.list = l; p.place(); } }
  remove() { const p = this.prints, i = this.chosen; if (!p?.list[i]) return; this.choose(-1); this.save(p.list.filter((_, n) => n !== i)); }
  async file(f) { if (!f.type.startsWith('image/')) { this.toast('That is not a picture.', 'warn', 3000); return; } let im; try { im = await createImageBitmap(f); } catch { this.toast('This picture could not be read. Try a PNG or a JPEG.', 'warn', 5000); return; } await this.add(im); }
  async add(im) {
    const p = this.prints, a = this.avatar(); if (!p) return; if (p.list.length >= PRINTS) { this.toast(`There is room for ${PRINTS} pictures on an outfit. Remove one first.`, 'info', 4000); return; } const id = await this.garage().keepPicture(im); if (!id || this.avatar() !== a) return;
    const n = p.list.length, h = this.middle(a, n); this.save([...p.list, { id, at: h.at.toArray(), to: h.to.toArray(), up: h.up.toArray(), turn: 0, size: .16 }]); this.choose(n); if (!this.taught) { this.taught = true; this.toast('Drag the picture along the clothes.', 'ok', 3500); }
  }
  /** A good place for a new one: the middle of what one sees of the upper body, or else the chest. */
  middle(a, n) {
    const J = a.joints, at = (b) => b.getWorldPosition(new THREE.Vector3()), chest = at(J.upperChest ?? J.chest ?? J.spine), hips = at(J.hips); for (const [k, x] of [[0, 0], [.35, 0], [.6, 0], [-.1, .06], [.2, -.06], [.8, .05]].map((_, i, l) => l[(i + n) % l.length])) { const s = chest.clone().lerp(hips, k).project(this.stage.camera); if (s.z > 1) continue; const h = this.pick.at(a, s.x + x, s.y); if (h?.cloth) return h; }
    const c = a.fabric.body.J, u = c.upperChest ?? c.chest ?? c.spine; return { at: new THREE.Vector3(u.x, u.y, u.z + .12), to: new THREE.Vector3(0, 0, 1), up: new THREE.Vector3(0, 1, 0) };
  }
  spotOf(e) { const b = this.stage.renderer.domElement.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2]; }
  hit(e) { const h = this.pick.at(this.avatar(), ...this.spotOf(e)); return h?.cloth ? h : null; }
  down(e) {
    if (e.button || !this.on || e.target !== this.stage.renderer.domElement) return; const h = this.hit(e), i = h ? this.prints.which(h.at.toArray(), h.to) : -1; if (i < 0) { this.idle = [e.clientX, e.clientY]; return; }
    e.preventDefault(); e.stopPropagation(); this.choose(i); const x = this.prints.list[i]; this.grab = { off: new THREE.Vector3(...x.at).sub(h.at), x: e.clientX, y: e.clientY }; this.free = this.stage.controls.enabled; this.stage.controls.enabled = false; document.body.classList.add('shop-drag');
  }
  drag(e) {
    const now = performance.now(); if (!this.grab) { if (this.on && !e.buttons && e.target === this.stage.renderer.domElement && this.prints.list.length && now - (this.felt ?? 0) > 90) { this.felt = now; const h = this.hit(e); this.over(!!h && this.prints.which(h.at.toArray(), h.to) >= 0); } else if (this.hand && e.target !== this.stage.renderer.domElement) this.over(false); return; }
    e.preventDefault(); e.stopPropagation(); this.last = e; if (this.wait) return; this.wait = requestAnimationFrame(() => { this.wait = 0; this.pull(); });
  }
  /** The picture comes along with the mouse; the hand soon has it by the middle. */
  pull() { const g = this.grab, e = this.last; if (!g || !e || !this.prints) return; const h = this.hit(e); if (!h) return; g.far = Math.max(g.far ?? 0, Math.hypot(e.clientX - g.x, e.clientY - g.y)); const at = h.at.clone().addScaledVector(g.off, Math.max(0, 1 - g.far / 70)); this.edit({ at: at.toArray(), to: h.to.toArray(), up: h.up.toArray() }, false); }
  over(on) { if (this.hand === on) return; this.hand = on; document.body.classList.toggle('shop-over', on); }
  up(e) {
    if (this.grab) { this.pull(); this.grab = this.last = null; this.stage.controls.enabled = this.free; document.body.classList.remove('shop-drag'); this.edit({}, true); return; }
    if (this.idle && this.on && e.target === this.stage.renderer.domElement && Math.hypot(e.clientX - this.idle[0], e.clientY - this.idle[1]) < 5) this.choose(-1); this.idle = null;
  }
}
