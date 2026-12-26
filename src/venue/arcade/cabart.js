// The looks of the machines' games: the glass of the tube, blocks, space, and everything that flashes, flies and shakes. Only for the eye: a game never depends on it.
const { PI, sin, cos, random, min, max, floor } = Math, W = 640, H = 480, FONT = '"Segoe UI", system-ui, sans-serif', kept = new Map();
/** A picture that is painted once. */
export const once = (key, w, h, f) => { if (!kept.has(key)) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); kept.set(key, c); } return kept.get(key); };
const dice = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647, soft = (g, x, y, r, c, a = 1) => { const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, c); l.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = l; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.globalAlpha = 1; };
/** Lines of the tube, dark corners and a faint reflection. */
export function glass(g) { g.drawImage(once('glass', W, H, (q) => { q.fillStyle = 'rgba(4,2,16,.20)'; for (let y = 0; y < H; y += 3) q.fillRect(0, y, W, 1); const l = q.createRadialGradient(W / 2, H / 2, H * .46, W / 2, H / 2, W * .66); l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(1, 'rgba(2,0,12,.62)'); q.fillStyle = l; q.fillRect(0, 0, W, H); const r = q.createLinearGradient(0, 0, W * .5, H * .7); r.addColorStop(0, 'rgba(255,255,255,.075)'); r.addColorStop(.5, 'rgba(255,255,255,.018)'); r.addColorStop(.52, 'rgba(255,255,255,0)'); q.fillStyle = r; q.fillRect(0, 0, W, H); }), 0, 0); }
/** The floor of light under Neon Trails. */
export function grid(g, n) {
  g.drawImage(once('grid', W, H, (q) => { const l = q.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#0b0626'); l.addColorStop(1, '#12062e'); q.fillStyle = l; q.fillRect(0, 0, W, H); soft(q, 120, 260, 300, '#3a0d5a', .55); soft(q, 540, 250, 300, '#0a2f6a', .55); q.strokeStyle = 'rgba(130,110,255,.10)'; q.lineWidth = 1; q.beginPath(); for (let x = 0; x <= W; x += 20) { q.moveTo(x + .5, 40); q.lineTo(x + .5, H); } for (let y = 40; y <= H; y += 20) { q.moveTo(0, y + .5); q.lineTo(W, y + .5); } q.stroke(); q.strokeStyle = 'rgba(150,130,255,.24)'; q.beginPath(); for (let x = 0; x <= W; x += 80) { q.moveTo(x + .5, 40); q.lineTo(x + .5, H); } for (let y = 40; y <= H; y += 80) { q.moveTo(0, y + .5); q.lineTo(W, y + .5); } q.stroke(); }), 0, 0);
  const y = 40 + (n * 1.1) % (H + 60) - 30, l = g.createLinearGradient(0, y - 34, 0, y + 6); l.addColorStop(0, 'rgba(140,110,255,0)'); l.addColorStop(1, 'rgba(160,130,255,.13)'); g.fillStyle = l; g.fillRect(0, max(40, y - 34), W, 40);
}
/** Eight shining blocks beside each other, 20 pixels each. */
export const tiles = (hues) => once('tiles', 20 * hues.length, 20, (q) => hues.forEach((h, i) => { q.save(); q.translate(i * 20, 0); q.fillStyle = h; q.fillRect(1, 1, 18, 18); const l = q.createLinearGradient(0, 0, 20, 20); l.addColorStop(0, 'rgba(255,255,255,.62)'); l.addColorStop(.42, 'rgba(255,255,255,.06)'); l.addColorStop(1, 'rgba(0,0,10,.45)'); q.fillStyle = l; q.fillRect(1, 1, 18, 18); q.fillStyle = h; q.fillRect(4.5, 4.5, 11, 11); const m = q.createLinearGradient(4, 4, 16, 16); m.addColorStop(0, 'rgba(0,0,10,.22)'); m.addColorStop(1, 'rgba(255,255,255,.24)'); q.fillStyle = m; q.fillRect(4.5, 4.5, 11, 11); q.fillStyle = 'rgba(255,255,255,.75)'; q.fillRect(3, 3, 5, 1.6); q.fillRect(3, 3, 1.6, 5); q.restore(); }));
export function hall(g, n) {
  g.drawImage(once('hall', W, H, (q) => { const l = q.createLinearGradient(0, 0, W, H); l.addColorStop(0, '#1a0a3e'); l.addColorStop(.5, '#0d0a2a'); l.addColorStop(1, '#0a1c46'); q.fillStyle = l; q.fillRect(0, 0, W, H); soft(q, 60, 70, 260, '#5a1a7a', .5); soft(q, 590, 420, 280, '#0f4a8a', .5); }), 0, 0);
  g.save(); g.strokeStyle = 'rgba(150,130,255,.10)'; g.lineWidth = 2; for (let i = 0; i < 12; i++) { const x = (i * 131 + n * (.25 + (i % 3) * .12)) % (W + 80) - 40, y = (i * 211 + H * 4 - n * (.18 + (i % 4) * .07)) % (H + 80) - 40, s = 14 + (i % 4) * 9; g.save(); g.translate(x, y); g.rotate(n * .003 * (i % 2 ? 1 : -1) + i); g.strokeRect(-s / 2, -s / 2, s, s); g.restore(); } g.restore();
}
/** Space that goes by. */
export function space(g, n) {
  const far = once('space', W, H * 2, (q, w, h) => { const R = dice(77); q.fillStyle = '#04030f'; q.fillRect(0, 0, w, h); for (let i = 0; i < 15; i++) { const x = R() * w, y = R() * h, r = 90 + R() * 150, c = ['#2a0f5e', '#0c2a6a', '#5a0f4e', '#0a3a4a'][i % 4]; for (const o of [-h, 0, h]) soft(q, x, y + o, r, c, .42); } for (let i = 0; i < 200; i++) { q.fillStyle = `rgba(220,215,255,${.2 + R() * .6})`; q.fillRect(R() * w, R() * h, 1 + (R() > .85 ? 1 : 0), 1 + (R() > .85 ? 1 : 0)); } }), y = (n * .22) % (H * 2); g.drawImage(far, 0, y - H * 2); g.drawImage(far, 0, y);
}

/** What flashes and flies over a game's picture. A game reports events: spray, text, flash, shake, beam, ring. */
export class Fx {
  constructor() { this.dots = []; this.words = []; this.beams = []; this.rings = []; this.shake = 0; this.white = 0; this.tint = '#fff'; this.n = 0; }
  /** After every step of the game. */
  step(events) {
    this.n++; for (const e of events ?? []) {
      if (e.k === 'spray') for (let i = 0; i < (e.n ?? 14) && this.dots.length < 260; i++) { const a = random() * 2 * PI, v = (e.v ?? 3) * (.2 + random()); this.dots.push({ x: e.x, y: e.y, vx: cos(a) * v + (e.dx ?? 0), vy: sin(a) * v + (e.dy ?? 0), t: 1, d: 1 / ((e.t ?? 26) * (.6 + random() * .8)), s: (e.s ?? 4) * (.6 + random() * .8), c: i % 4 ? e.c : '#fff', g: e.g ?? .06 }); }
      else if (e.k === 'text') this.words.push({ ...e, t: 1 }); else if (e.k === 'flash') { this.white = max(this.white, e.a ?? .5); this.tint = e.c ?? '#fff'; } else if (e.k === 'shake') this.shake = max(this.shake, e.p); else if (e.k === 'beam') this.beams.push({ ...e, t: 1 }); else if (e.k === 'ring') this.rings.push({ ...e, t: 1 }); }
    this.shake *= .90; this.white *= .86; for (const p of this.dots) { p.x += p.vx; p.y += p.vy; p.vx *= .965; p.vy = p.vy * .965 + p.g; p.t -= p.d; } this.dots = this.dots.filter((p) => p.t > 0); for (const p of this.words) p.t -= 1 / 62; this.words = this.words.filter((p) => p.t > 0); for (const p of this.beams) p.t -= 1 / (p.len ?? 18); this.beams = this.beams.filter((p) => p.t > 0); for (const p of this.rings) p.t -= 1 / 24; this.rings = this.rings.filter((p) => p.t > 0);
  }
  /** f draws the game. */
  draw(g, f) {
    const s = this.shake > .02 ? this.shake * 11 : 0; g.fillStyle = '#04020c'; g.fillRect(0, 0, W, H); g.save(); if (s) g.translate((random() - .5) * s, (random() - .5) * s); f(); g.globalCompositeOperation = 'lighter';
    for (const b of this.beams) { g.globalAlpha = b.t; g.fillStyle = b.c; if (b.tall) { const l = g.createLinearGradient(0, b.y, 0, b.y + b.h); l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(1, b.c); g.fillStyle = l; g.fillRect(b.x, b.y, b.w, b.h); } else { const o = (1 - b.t) * b.w * .12; g.fillRect(b.x - o, b.y + b.h * (1 - b.t) / 2, b.w + 2 * o, b.h * b.t); } }
    for (const r of this.rings) { g.globalAlpha = r.t; g.strokeStyle = r.c; g.lineWidth = 1 + 6 * r.t; g.beginPath(); g.arc(r.x, r.y, 4 + (r.r ?? 40) * (1 - r.t * r.t), 0, 7); g.stroke(); } for (const p of this.dots) { g.globalAlpha = min(1, p.t * 1.5); g.fillStyle = p.c; const q = p.s * (.4 + .6 * p.t); g.fillRect(p.x - q / 2, p.y - q / 2, q, q); g.globalAlpha *= .25; g.fillRect(p.x - q * 1.5, p.y - q * 1.5, q * 3, q * 3); }
    if (this.white > .02) { g.globalAlpha = this.white; g.fillStyle = this.tint; g.fillRect(0, 0, W, H); } g.globalCompositeOperation = 'source-over';
    for (const p of this.words) { const a = 1 - p.t, k = a < .12 ? .5 + a / .12 * .7 : a < .2 ? 1.2 - (a - .12) * 2.5 : 1; g.globalAlpha = min(1, p.t * 3); g.save(); g.translate(p.x, p.y - a * (p.up ?? 26)); g.scale(k, k); g.font = `italic 900 ${p.s ?? 26}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = (p.s ?? 26) * .24; g.strokeStyle = '#12082a'; g.strokeText(p.t2, 0, 0); g.fillStyle = p.c; g.fillText(p.t2, 0, 0); g.restore(); }
    g.globalAlpha = 1; g.restore(); glass(g);
  }
}
