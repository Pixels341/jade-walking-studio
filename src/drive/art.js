// The designs that are drawn: flames, blossoms, camouflage and so on. Each is painted once on a flat sheet that is then
// laid round the car. Along the sheet: metres from the middle of the car, front to the right. Up: height on the side of
// the car, and from its shoulder on across the hood or roof to the middle. Both sides of the car use the same sheet.
import { rng } from './map.js';

export const SHEET = { w: 3072, h: 1024, high: 2.3 };      // pixels, and metres from bottom to top
const hsl = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), a = Math.max(r, g, b), z = Math.min(r, g, b), l = (a + z) / 2, d = a - z, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, h = !d ? 0 : a === r ? ((g - b) / d + 6) % 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s * 100, l * 100]; };
/** A colour beside another one: turn degrees round the colour circle, more or less strong, lighter or darker. */
export const tone = (hex, turn = 0, strong = 0, light = 0, alpha = 1) => { const [h, s, l] = hsl(hex), c = (v) => Math.min(100, Math.max(0, v)); return `hsla(${((h + turn) % 360 + 360) % 360},${c(s + strong)}%,${c(l + light)}%,${alpha})`; };
const TAU = Math.PI * 2;

/** A closed soft blob. */
function blob(g, x, y, r, R, n = 7, rough = .45) {
  const p = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, k = r * (1 - rough / 2 + rough * R()); return [x + Math.cos(a) * k * 1.35, y + Math.sin(a) * k * .8]; }), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  g.beginPath(); g.moveTo(...mid(p[n - 1], p[0])); for (let i = 0; i < n; i++) g.quadraticCurveTo(...p[i], ...mid(p[i], p[(i + 1) % n])); g.closePath(); g.fill();
}
/** Tongues that lick back from the front, with round hollows between them. rows: [middle, tip] of each from the bottom up; round: 1 for flames, 0 for straight spears */
function tongues(g, S, rows, valley, round) {
  const F = S.L + 1.2, r = round ? .048 : .040; g.beginPath(); g.moveTo(F, -.1); g.lineTo(valley(0), -.1); let low = rows[0][0] - .22; g.lineTo(valley(0), low); g.lineTo(valley(0) - r, low + r);
  rows.forEach(([c, tip], i) => {
    const last = i + 1 === rows.length, high = last ? c + .30 : (c + rows[i + 1][0]) / 2, z0 = valley(i) - r, z1 = valley(i + 1) - r, l0 = z0 - tip, l1 = z1 - tip, sway = .034 * (i % 2 ? 1 : -1);
    if (round) { g.bezierCurveTo(z0 - .22 * l0, low + r, z0 - .26 * l0, c - .085 + sway, z0 - .46 * l0, c - .048 + sway); g.bezierCurveTo(z0 - .66 * l0, c - .012 + sway, z0 - .80 * l0, c - .040 - sway, tip, c + .02); g.bezierCurveTo(z1 - .76 * l1, c + .010 - sway, z1 - .62 * l1, c + .064 + sway, z1 - .44 * l1, c + .050 + sway); g.bezierCurveTo(z1 - .26 * l1, c + .032 + sway, z1 - .20 * l1, high - r, z1, high - r); }
    else { g.lineTo(tip, c); g.lineTo(z1, high - r); }
    g.arc(z1, high, r, -Math.PI / 2, Math.PI / 2); low = high;
  });
  g.lineTo(valley(rows.length), S.high + .1); g.lineTo(F, S.high + .1); g.closePath();
}
function petals(g, x, y, r, a, colour, deep, squash = 1) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(1, squash); for (let i = 0; i < 5; i++) { g.save(); g.rotate(i / 5 * TAU); const s = g.createRadialGradient(0, 0, r * .05, 0, 0, r); s.addColorStop(0, deep); s.addColorStop(.42, colour); s.addColorStop(1, tone('#ffffff', 0, 0, 0, .96)); g.fillStyle = s; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-r * .62, r * .30, -r * .55, r * .98, -r * .13, r); g.lineTo(0, r * .86); g.lineTo(r * .13, r); g.bezierCurveTo(r * .55, r * .98, r * .62, r * .30, 0, 0); g.fill(); g.restore(); }
  g.strokeStyle = deep; g.fillStyle = '#ffe08a'; g.lineWidth = r * .035; for (let i = 0; i < 9; i++) { const t = i / 9 * TAU + .3, k = r * (.30 + .12 * (i % 3)); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(t) * k, Math.sin(t) * k); g.stroke(); g.beginPath(); g.arc(Math.cos(t) * k, Math.sin(t) * k, r * .045, 0, TAU); g.fill(); } g.restore();
}

/** S: L half the length of the car, X half its width, high; ink: the second colour. */
export const ART = {
  flames(g, S, ink) {
    const L = S.L, rows = [[.30, -L * .10], [.52, L * .05], [.74, -L * .42], [.97, L * .02], [1.20, -L * .20], [1.44, L * .10], [1.68, -L * .30], [1.92, L * .06], [2.14, -L * .14]], v = (i) => L * [.52, .60, .50, .58, .47, .60, .52, .62, .55, .60][i];
    tongues(g, S, rows, v, 1); const f = g.createLinearGradient(L, 0, -L * .35, 0); f.addColorStop(0, tone(ink, 22, 10, 14)); f.addColorStop(.30, tone(ink, 14, 5, 6)); f.addColorStop(.62, ink); f.addColorStop(1, tone(ink, -18, 0, -10)); g.fillStyle = f; g.fill(); g.lineJoin = 'round'; g.lineWidth = .030; g.strokeStyle = 'rgba(8,8,10,.92)'; g.stroke(); g.lineWidth = .011; g.strokeStyle = tone(ink, 30, 10, 30); g.stroke();
  },
  scallops(g, S, ink) {
    const L = S.L, rows = [[.34, -L * .25], [.62, -L * .62], [.90, -L * .20], [1.20, -L * .50], [1.50, -L * .05], [1.80, -L * .50], [2.12, -L * .30]], v = () => L * .62;
    tongues(g, S, rows, v, 0); g.fillStyle = ink; g.fill(); g.lineJoin = 'round'; g.lineWidth = .026; g.strokeStyle = 'rgba(245,245,240,.95)'; g.stroke();
  },
  checkers(g, S, ink) {
    const q = .088, R = rng(31), L = S.L; g.fillStyle = ink; for (let i = -40; i < 60; i++) for (let j = 0; j < 27; j++) { if ((i + j) % 2) continue; const x = i * q, t = (x + L * .95) / (L * 1.75), k = 1 - Math.max(0, t) ** 1.25 * 1.12; if (k <= .06 || x < -L - 1.2) continue; const s = q * Math.min(1, k + .10 * (R() - .5) * (t > .15 ? 1 : 0)) * 1.004, o = (q - s) / 2; g.fillRect(x + o, .12 + j * q + o, s, s); }
  },
  blossom(g, S, ink) {
    const R = rng(77), L = S.L, deep = tone(ink, -8, 10, -26), soft = tone(ink, 4, 0, 5), wood = '#2b1a17'; g.lineCap = 'round'; const spots = [];
    const branch = (x, y, a, len, w, depth) => { let px = x, py = y; const n = 9; for (let i = 0; i < n; i++) { a += (R() - .5) * .42; const nx = px + Math.cos(a) * len / n, ny = py + Math.sin(a) * len / n; g.strokeStyle = wood; g.lineWidth = w * (1 - .75 * i / n); g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke(); px = nx; py = ny; if (depth && i > 1 && R() < .55) branch(px, py, a + (i % 2 ? -1 : 1) * (.40 + R() * .4), len * (.20 + R() * .16), w * .5, depth - 1); if (!depth || i > 5) if (R() < .8) spots.push([px, py]); } };
    branch(-L - .5, .34, .20, L * 1.75, .050, 2); branch(-L - .3, 1.02, .32, L * 1.35, .042, 2); branch(L * .30, 2.38, -.62, L * .95, .036, 2); branch(-L * .15, 2.38, -2.4, L * .8, .034, 2);
    spots.sort(() => R() - .5); for (const [x, y] of spots.slice(0, 150)) for (let i = 0, n = 1 + Math.floor(R() * 2.6); i < n; i++) petals(g, x + (R() - .5) * .16, y + (R() - .5) * .14, .042 + R() * .042, R() * 6, soft, deep, .72 + R() * .28);
    for (let i = 0; i < 130; i++) { const x = -L - .6 + R() * (2 * L + 1.2), y = .15 + R() * 2.1; g.save(); g.translate(x, y); g.rotate(R() * 6); g.fillStyle = i % 3 ? soft : tone(ink, 0, 0, 14); g.beginPath(); const r = .012 + R() * .016; g.ellipse(0, 0, r, r * (.45 + R() * .3), 0, 0, TAU); g.fill(); g.restore(); }
  },
  bolt(g, S, ink) {
    const R = rng(12), L = S.L; g.lineJoin = 'miter'; g.lineCap = 'round'; const strike = (x, y, a, len, w, depth) => { const p = [[x, y]], n = Math.max(4, Math.round(len / .16)); for (let i = 1; i <= n; i++) { const s = (i % 2 ? 1 : -1) * (.030 + .055 * R()); p.push([x + Math.cos(a) * len * i / n - Math.sin(a) * s, y + Math.sin(a) * len * i / n + Math.cos(a) * s]); if (depth && i > 1 && R() < .24) strike(...p[i], a + (R() < .5 ? -1 : 1) * (.35 + .45 * R()), len * (.18 + .25 * R()), w * .5, depth - 1); } lines.push([p, w]); }, lines = [];
    strike(L + .8, .62, Math.PI + .015, 2 * L + .9, .046, 2); strike(L + .6, 1.42, Math.PI - .06, L * 1.7, .036, 2); strike(L * .8, 2.05, Math.PI + .10, L * 1.9, .034, 2);
    for (const [k, c] of [[5, tone(ink, 0, 10, 0, .13)], [3, tone(ink, 0, 10, 4, .24)], [1.7, ink], [.62, tone(ink, 0, 0, 40)]]) for (const [p, w] of lines) { for (let i = 1; i < p.length; i++) { g.strokeStyle = c; g.lineWidth = w * k * (1 - .8 * i / p.length); g.beginPath(); g.moveTo(...p[i - 1]); g.lineTo(...p[i]); g.stroke(); } }
  },
  splash(g, S, ink) {
    const R = rng(58), L = S.L, spot = (x, y, r, c) => { g.fillStyle = c; blob(g, x, y, r, R, 11, .5); const n = 16 + Math.floor(R() * 12); for (let i = 0; i < n; i++) { const a = R() * TAU, far = r * (1.0 + 1.6 * R() ** 1.6), k = r * .26 * (1.25 - far / (r * 2.8)) * (.4 + R()), px = x + Math.cos(a) * far * 1.3, py = y + Math.sin(a) * far; g.beginPath(); g.moveTo(x + Math.cos(a + .10) * r * 1.0, y + Math.sin(a + .10) * r * .72); g.quadraticCurveTo((x + px) / 2, (y + py) / 2, px, py); g.quadraticCurveTo((x + px) / 2, (y + py) / 2, x + Math.cos(a - .10) * r * 1.0, y + Math.sin(a - .10) * r * .72); g.fill(); g.beginPath(); g.ellipse(px, py, k * 1.25, k, a, 0, TAU); g.fill(); } if (y < 1.2) for (let i = 0; i < 4; i++) { const dx = x + (R() - .5) * r * 1.6, l = r * (.8 + 1.1 * R()); g.lineCap = 'round'; g.strokeStyle = c; g.lineWidth = .016 + .012 * R(); g.beginPath(); g.moveTo(dx, y); g.lineTo(dx, y - r * .5 - l * .6); g.stroke(); } };
    const c = [ink, tone(ink, 150, 0, 6), tone(ink, 60, 0, 10), tone(ink, -70, 0, 4)]; [[-.72, .72, .20], [-.35, .48, .13], [.05, .80, .17], [.46, .60, .20], [.80, .86, .13], [-.9, 1.35, .15], [.30, 1.38, .19], [.62, 1.72, .23], [-.55, 1.75, .20], [.02, 1.95, .16], [.92, 1.45, .13], [-.15, 1.30, .10]].forEach(([x, y, r], i) => spot(x * L, y, r, c[i % 4]));
  },
  tiger(g, S, ink) {
    const R = rng(9), L = S.L, stripe = (x, y0, y1, w) => { const a = [], b = [], n = 14, sway = .05 + .05 * R(), f = R() * 6, lean = (R() - .3) * .35; for (let i = 0; i <= n; i++) { const t = i / n, y = y0 + (y1 - y0) * t, c = x - lean * t + Math.sin(f + t * 5) * sway, k = w * (1 - t) ** .75 * (1 + .35 * Math.sin(t * 13 + f)) + .002; a.push([c - k, y]); b.unshift([c + k, y]); } g.beginPath(); [...a, ...b].forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fill(); };
    g.fillStyle = ink; for (let x = -L - 1; x < L + 1; x += .19 + .07 * R()) { stripe(x, 2.32, .95 + .45 * R(), .040 + .022 * R()); if (R() < .85) stripe(x + .09, .05, .50 + .32 * R(), .036 + .018 * R()); if (R() < .5) stripe(x + .05, .98 + .1 * R(), .62 + .1 * R(), .026); }
  },
  camo(g, S, ink) {
    const R = rng(4), L = S.L; g.fillStyle = tone(ink, 0, -6, 14); g.fillRect(-L - 2, -.1, 2 * L + 4, 2.6); for (const [c, n, r] of [[ink, 70, .24], [tone(ink, -28, -4, -14), 62, .19], [tone(ink, 10, -12, -24), 44, .14]]) { g.fillStyle = c; for (let i = 0; i < n; i++) { const x = -L - 1.2 + R() * (2 * L + 2.4), y = R() * 2.35; blob(g, x, y, r * (.6 + .7 * R()), R, 8, .8); blob(g, x + (R() - .5) * r * 2.2, y + (R() - .5) * r, r * .6, R, 7, .8); } }
  },
  galaxy(g, S, ink) {
    const R = rng(21), L = S.L; g.fillStyle = '#06050f'; g.fillRect(-L - 2, -.1, 2 * L + 4, 2.6); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 150; i++) { const x = -L - 1 + R() * (2 * L + 2), y = .75 + .55 * Math.sin(x * 1.25 + .6) + (R() + R() - 1) * .75, r = .12 + .42 * R(), a = g.createRadialGradient(x, y, 0, x, y, r), t = [0, -45, 50, -90][i % 4]; a.addColorStop(0, tone(ink, t, 0, 0, .17)); a.addColorStop(1, tone(ink, t, 0, 0, 0)); g.fillStyle = a; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    for (let i = 0; i < 1900; i++) { const x = -L - 1.2 + R() * (2 * L + 2.4), y = R() * 2.35, k = R() ** 7; g.fillStyle = `rgba(${230 + 25 * R()},${225 + 30 * R()},255,${.35 + .65 * R()})`; g.beginPath(); g.arc(x, y, .0016 + .0075 * k, 0, TAU); g.fill(); if (k > .55) { g.lineWidth = .0024; g.strokeStyle = 'rgba(235,240,255,.75)'; for (const [a, b] of [[1, 0], [0, 1]]) { g.beginPath(); g.moveTo(x - a * .035, y - b * .035); g.lineTo(x + a * .035, y + b * .035); g.stroke(); } } } g.globalCompositeOperation = 'source-over';
  },
  neon(g, S, ink) {
    const L = S.L, sky = g.createLinearGradient(0, .2, 0, 2.3), other = tone(ink, -110, 10, 0); sky.addColorStop(0, '#0a0618'); sky.addColorStop(.30, '#1b0a3a'); sky.addColorStop(.36, '#090416'); sky.addColorStop(1, '#120632'); g.fillStyle = sky; g.fillRect(-L - 2, -.1, 2 * L + 4, 2.6); const H = .86;
    { const x = -L * .02, y = H, r = .30, a = g.createLinearGradient(0, y, 0, y + r); a.addColorStop(0, ink); a.addColorStop(1, '#ffd34d'); g.save(); g.beginPath(); for (let i = 0; i < 9; i++) { const y0 = y + i * r / 8 * .98; g.rect(x - r, y0 + .012 * (1 - i / 9), 2 * r, r / 8 - .012 * (1 - i / 9) + .001); } g.clip(); g.fillStyle = a; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore(); }
    const line = (c, w, f) => { for (const [k, o] of [[6, .14], [3, .22], [1, 1]]) { g.strokeStyle = c; g.globalAlpha = o; g.lineWidth = w * k; g.beginPath(); f(); g.stroke(); } g.globalAlpha = 1; }; line(ink, .010, () => { g.moveTo(-L - 2, H); g.lineTo(L + 2, H); }); line(other, .0065, () => { for (let i = 0; i < 9; i++) { const y = H - .035 * 1.42 ** i; g.moveTo(-L - 2, y); g.lineTo(L + 2, y); } for (let i = -34; i <= 34; i++) { g.moveTo(i * .10, H); g.lineTo(i * .10 * 4.2, 0); } }); line(ink, .0065, () => { for (let i = 0; i < 9; i++) { const y = 1.30 + i * .125; g.moveTo(-L - 2, y); g.lineTo(L + 2, y); } for (let x = -L - 1.5; x < L + 1.5; x += .25) { g.moveTo(x, 1.30); g.lineTo(x, 2.4); } });
  },
};
/** Paints a design on a canvas. Returns metres per half sheet, front to back. */
export function draw(id, canvas, { half, ink }, under) {
  const g = canvas.getContext('2d'), S = { L: half[1], X: half[0], high: SHEET.high }, reach = S.L + S.X + .05, k = canvas.width / (2 * reach); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); if (under) { g.fillStyle = under; g.fillRect(0, 0, canvas.width, canvas.height); }
  g.setTransform(k, 0, 0, -canvas.height / SHEET.high, canvas.width / 2, canvas.height); ART[id]?.(g, S, ink); g.setTransform(1, 0, 0, 1, 0, 0); return reach;
}
