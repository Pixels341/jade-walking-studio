// Small helpers for painted textures, shared by the present world and the other times.
import * as THREE from 'three';

export function canvas(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 12; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export function speckle(g, w, h, r, n, tones, size = 1.6) {
  for (let i = 0; i < n; i++) { g.fillStyle = tones[Math.floor(r() * tones.length)]; const s = .5 + r() * size; g.fillRect(r() * w, r() * h, s, s); }
}
/** Fresh black asphalt. The fine grain comes from the surface itself (land.js, grain); here are only the soft differences a road gets. size: pixels per metre. */
export function blacktop(g, w, h, r, size, { base = '#2b2926', cracks = 5, tracks = [] } = {}) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, s = (.5 + r() * 2.4) * size; for (const [a, b] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { const q = g.createRadialGradient(x + a, y + b, 0, x + a, y + b, s); q.addColorStop(0, i % 2 ? 'rgba(8,9,8,.13)' : 'rgba(96,98,92,.08)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x + a - s, y + b - s, 2 * s, 2 * s); } }
  for (const x of tracks) { const a = g.createLinearGradient((x - .45) * size, 0, (x + .45) * size, 0); a.addColorStop(0, 'rgba(70,72,68,0)'); a.addColorStop(.5, 'rgba(70,72,68,.16)'); a.addColorStop(1, 'rgba(70,72,68,0)'); g.fillStyle = a; g.fillRect((x - .5) * size, 0, size, h); }
  g.strokeStyle = 'rgba(9,9,9,.75)'; for (let i = 0; i < cracks; i++) { g.lineWidth = .010 * size + r() * .012 * size; g.beginPath(); let x = r() * w, y = r() * h * .7; g.moveTo(x, y); for (let k = 0; k < 14; k++) { x += (r() - .5) * .22 * size; y += r() * .24 * size; g.lineTo(x, y); } g.stroke(); }
}
/** Paint on a road: a little thin where tyres run over it. */
export function worn(g, r, x, y, w, h, colour, much = .22) { g.fillStyle = colour; g.fillRect(x, y, w, h); g.fillStyle = `rgba(40,42,40,${much * 2})`; const n = Math.min(4000, w * h * .05 * much * 4); for (let i = 0; i < n; i++) { const s = .6 + r() * 1.8; g.fillRect(x + r() * (w - s), y + r() * (h - s), s, s); } }
export function asphalt(g, w, h, r, base = '#6a6b6e') {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, s = 30 + r() * 150, a = g.createRadialGradient(x, y, 0, x, y, s); a.addColorStop(0, r() < .5 ? 'rgba(40,40,44,.07)' : 'rgba(170,168,160,.06)'); a.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = a; g.fillRect(x - s, y - s, 2 * s, 2 * s); }
  speckle(g, w, h, r, 26000, ['rgba(20,20,22,.34)', 'rgba(200,198,190,.20)', 'rgba(120,118,112,.30)', 'rgba(40,40,44,.30)']);
}
