// Pictures that were put on a car. They are made small, kept on this computer, and sent straight to the other player's
// computer when their app asks for one. What arrives is checked, drawn again and never stored.
import { isPicture } from './look.js';

export const BIG = 1024, HEAVY = 300000, PIECE = 1500; const TYPES = /^data:image\/(webp|png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/;
/** A name made from the contents: the same picture always has the same name. */
export function nameOf(text) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return [b, a].map((v) => (v >>> 0).toString(16).padStart(8, '0')).join(''); }
export const sound = (data) => typeof data === 'string' && data.length < HEAVY * 1.36 && TYPES.test(data);

async function open(data) { const [, kind, b] = TYPES.exec(data), raw = atob(b), u = new Uint8Array(raw.length); for (let i = 0; i < u.length; i++) u[i] = raw.charCodeAt(i); return createImageBitmap(new Blob([u], { type: 'image/' + kind })); }
function paint(im, w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); return c; }
/** Makes any picture small enough. Returns { id, data, canvas }. */
export function shrink(im, w = im.width, h = im.height) {
  if (!w || !h || Math.max(w, h) / Math.min(w, h) > 20) throw Error('shape'); for (const side of [BIG, 820, 640, 480, 360]) { const k = Math.min(1, side / Math.max(w, h)), c = paint(im, w * k, h * k); for (const q of [.88, .74, .58]) { const data = c.toDataURL('image/webp', q); if (data.length < HEAVY) return { id: nameOf(data), data, canvas: c }; } } throw Error('size');
}

/** Keeps pictures. keep: also on this computer's disk. ready: called when a picture that was asked for is there. */
export class Pictures {
  constructor({ keep = false, ready } = {}) { this.keep = keep; this.ready = ready; this.drawn = new Map(); this.data = new Map(); this.parts = new Map(); this.asked = new Set(); }
  get(id) { return this.drawn.get(id); }
  store() { return this.db ??= new Promise((ok, no) => { const r = indexedDB.open('jade-drive', 1); r.onupgradeneeded = () => r.result.createObjectStore('pictures'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error ?? Error('blocked')); }); }
  async run(mode, fn) { const t = (await this.store()).transaction('pictures', mode), r = fn(t.objectStore('pictures')); return new Promise((ok, no) => { t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); }
  /** Takes a new picture in. Returns its name. False in .saved if it could not be put on the disk. */
  async add(im, w, h) { const { id, data, canvas } = shrink(im, w, h); this.drawn.set(id, canvas); this.data.set(id, data); this.saved = true; if (this.keep) try { await this.run('readwrite', (s) => s.put(data, id)); } catch { this.saved = false; } return id; }
  /** Fetches pictures that were stored earlier. */
  async want(ids) {
    let fresh = false; for (const id of ids) { if (this.drawn.has(id) || this.asked.has(id)) continue; this.asked.add(id); try { const data = await this.run('readonly', (s) => s.get(id)); if (!sound(data)) continue; const im = await open(data); this.drawn.set(id, paint(im, im.width, im.height)); this.data.set(id, data); fresh = true; } catch { /* gone or storage is off */ } } if (fresh) this.ready?.();
  }
  /** Throws away stored pictures that are on no car any more. */
  async tidy(used) { try { const all = await this.run('readonly', (s) => s.getAllKeys()); for (const id of all) if (!used.has(id)) await this.run('readwrite', (s) => s.delete(id)); } catch { /* storage is off */ } }
  /** The messages that carry a picture to the other player. */
  *pieces(id) { const d = this.data.get(id); if (!d) return; const of = Math.ceil(d.length / PIECE); for (let n = 0; n < of; n++) yield { t: 'pic', id, n, of, d: d.slice(n * PIECE, (n + 1) * PIECE) }; }
  /** One such message from the other computer. Only pictures that were asked for are taken. */
  async take(m) {
    if (!isPicture(m.id) || !this.asked.has(m.id) || this.drawn.has(m.id) || !Number.isInteger(m.of) || m.of < 1 || m.of > Math.ceil(HEAVY * 1.36 / PIECE) || !Number.isInteger(m.n) || m.n < 0 || m.n >= m.of || typeof m.d !== 'string' || m.d.length > PIECE) return false;
    const p = this.parts.get(m.id) ?? this.parts.set(m.id, { of: m.of, list: [], n: 0 }).get(m.id); if (p.of !== m.of || p.list[m.n] !== undefined) return false; p.list[m.n] = m.d; if (++p.n < p.of) return false; this.parts.delete(m.id); const data = p.list.join(''); if (!sound(data) || nameOf(data) !== m.id) return false;
    try { const im = await open(data); if (Math.max(im.width, im.height) > BIG) return false; this.drawn.set(m.id, paint(im, im.width, im.height)); } catch { return false; } this.ready?.(); return true;
  }
  /** Which of these still have to be asked for. */
  missing(ids) { const out = [...new Set(ids)].filter((id) => !this.asked.has(id) && !this.drawn.has(id)).slice(0, 72); for (const id of out) this.asked.add(id); return out; }
}

// ---------------------------------------------------------------- a few ready-made ones
const TAU = Math.PI * 2, sheet = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; f(g, w, h); return c; };
const petal = (g, r) => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-r * .62, r * .30, -r * .55, r * .98, -r * .13, r); g.lineTo(0, r * .86); g.lineTo(r * .13, r); g.bezierCurveTo(r * .55, r * .98, r * .62, r * .30, 0, 0); };
const trace = (g, pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); };
export const READY = [
  ['blossom', 'Cherry blossom', () => sheet(512, 512, (g) => { g.translate(256, 262); for (let i = 0; i < 5; i++) { g.save(); g.rotate(Math.PI + i / 5 * TAU); const a = g.createRadialGradient(0, 0, 10, 0, 0, 240); a.addColorStop(0, '#d81b6a'); a.addColorStop(.4, '#ff7db4'); a.addColorStop(1, '#fff0f6'); g.fillStyle = a; petal(g, 238); g.fill(); g.lineWidth = 7; g.strokeStyle = '#c2447c'; g.stroke(); g.restore(); } for (let i = 0; i < 15; i++) { const t = i / 15 * TAU, r = 58 + 26 * (i % 3); g.strokeStyle = '#a3164f'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(t) * r, Math.sin(t) * r); g.stroke(); g.fillStyle = '#ffd84d'; g.beginPath(); g.arc(Math.cos(t) * r, Math.sin(t) * r, 9, 0, TAU); g.fill(); } })],
  ['heart', 'Heart', () => sheet(512, 480, (g) => { g.beginPath(); g.moveTo(256, 452); g.bezierCurveTo(-90, 210, 60, -40, 256, 118); g.bezierCurveTo(452, -40, 602, 210, 256, 452); g.lineWidth = 34; g.strokeStyle = '#fff'; g.stroke(); const a = g.createLinearGradient(0, 40, 0, 450); a.addColorStop(0, '#ff5b8f'); a.addColorStop(1, '#d1002f'); g.fillStyle = a; g.fill(); g.beginPath(); g.ellipse(150, 150, 46, 26, -.7, 0, TAU); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(); })],
  ['star', 'Star', () => sheet(512, 500, (g) => { const p = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 100 : 238, t = -Math.PI / 2 + i / 10 * TAU; return [256 + Math.cos(t) * r, 264 + Math.sin(t) * r]; }); trace(g, p); g.lineWidth = 28; g.strokeStyle = '#17181c'; g.stroke(); const a = g.createLinearGradient(0, 20, 0, 480); a.addColorStop(0, '#fff0a8'); a.addColorStop(.5, '#ffc21a'); a.addColorStop(1, '#e58a00'); g.fillStyle = a; g.fill(); })],
  ['number', 'Racing number', () => sheet(512, 512, (g) => { g.fillStyle = '#f6f5f0'; g.beginPath(); g.arc(256, 256, 240, 0, TAU); g.fill(); g.lineWidth = 14; g.strokeStyle = '#101114'; g.beginPath(); g.arc(256, 256, 226, 0, TAU); g.stroke(); g.lineWidth = 62; g.lineCap = 'butt'; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(142, 138); g.lineTo(356, 138); g.lineTo(232, 404); g.stroke(); })],
  ['bolt', 'Lightning', () => sheet(420, 560, (g) => { trace(g, [[250, 18], [60, 312], [196, 312], [128, 540], [362, 214], [222, 214], [330, 18]]); g.lineWidth = 30; g.strokeStyle = '#101114'; g.stroke(); const a = g.createLinearGradient(0, 0, 0, 560); a.addColorStop(0, '#fff26b'); a.addColorStop(1, '#ff9d00'); g.fillStyle = a; g.fill(); })],
  ['cat', 'Cat', () => sheet(512, 512, (g) => { const face = () => { g.beginPath(); g.moveTo(84, 60); g.quadraticCurveTo(150, 96, 184, 124); g.quadraticCurveTo(256, 104, 328, 124); g.quadraticCurveTo(362, 96, 428, 60); g.quadraticCurveTo(452, 170, 442, 262); g.bezierCurveTo(438, 392, 346, 446, 256, 446); g.bezierCurveTo(166, 446, 74, 392, 70, 262); g.quadraticCurveTo(60, 170, 84, 60); g.closePath(); }; face(); g.lineWidth = 32; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#17181c'; g.fill(); for (const s of [-1, 1]) { g.fillStyle = '#ff9cc6'; trace(g, [[256 + s * 150, 96], [256 + s * 104, 132], [256 + s * 156, 176]]); g.fill(); g.fillStyle = '#7dffb0'; g.beginPath(); g.ellipse(256 + s * 88, 258, 44, 52, 0, 0, TAU); g.fill(); g.fillStyle = '#0a0b0d'; g.beginPath(); g.ellipse(256 + s * 88, 260, 15, 46, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(256 + s * 88 + 14, 238, 9, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; for (const d of [-16, 6, 28]) { g.beginPath(); g.moveTo(256 + s * 62, 340 + d * .4); g.lineTo(256 + s * 176, 330 + d); g.stroke(); } } g.fillStyle = '#ff9cc6'; trace(g, [[238, 318], [274, 318], [256, 340]]); g.fill(); g.strokeStyle = '#ff9cc6'; g.lineWidth = 7; g.beginPath(); g.arc(232, 344, 24, 0, Math.PI); g.stroke(); g.beginPath(); g.arc(280, 344, 24, 0, Math.PI); g.stroke(); })],
];
