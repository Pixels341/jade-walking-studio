// The three screens of the helicopter: how it lies in the air with speed and height, the map, and the engine with the radio.
import { Dash, plan } from './dash.js';
import { roadName } from './atlas.js';
import { STATIONS } from './controls.js';
import { WATER, clamp } from './map.js';

const { PI, round, abs, max } = Math, FT = 3.28084, FONT = 'system-ui, sans-serif';
export class Cockpit extends Dash {
  constructor(parts, map, spec) { super(parts, map, spec); this.fly = this.display(['info'], 540, 360); this.screen = this.display(['screen'], 600, 400); this.eng = this.display(['tuner'], 540, 360); this.fuel = .82; }
  update(dt, car, { time, on, others, s, head, rotor = 0 }) {
    this.now = time;     if (time < this.next) return; this.next = time + (on ? .05 : .4); this.trip += car.speed * dt; if (!on && rotor < .02) { if (this.blank) return; this.blank = true; for (const d of [this.fly, this.screen, this.eng]) { const { g } = d; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#05070a'; g.fillRect(0, 0, d.w, d.h); d.t.needsUpdate = true; } return; } this.blank = false;
    const kmh = car.speed * 2.23694, feet = max(0, (car.y - WATER)) * FT, over = max(0, car.lift ?? 0) * FT; this.lie(car, kmh, feet, over); this.chart(car, others, s); this.engine(car, rotor, s, head, over);
  }
  words_(g, x, y, t, size, color, align = 'left', weight = 600) { g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(t, x, y); }
  /** Horizon, speed on the left, height on the right, heading below. */
  lie(car, mph, feet, over) {
    const { g, w, h, t } = this.fly, cx = w / 2, cy = h * .46, deg = 5.2; g.setTransform(1, 0, 0, 1, 0, 0); g.save(); g.translate(cx, cy); g.rotate(car.bank ?? 0); g.translate(0, -(car.nose ?? 0) * 180 / PI * deg); g.fillStyle = '#1b62b8'; g.fillRect(-w, -900, 2 * w, 900); g.fillStyle = '#7a4c22'; g.fillRect(-w, 0, 2 * w, 900); g.fillStyle = '#fff'; g.fillRect(-w, -1.5, 2 * w, 3);
    for (let d = -40; d <= 40; d += 5) { if (!d) continue; const y = -d * deg, l = d % 10 ? 22 : 46; g.fillRect(-l, y - 1, 2 * l, 2); if (!(d % 10)) { this.words_(g, -l - 8, y, String(abs(d)), 17, '#fff', 'right'); this.words_(g, l + 8, y, String(abs(d)), 17, '#fff'); } } g.restore();
    g.strokeStyle = '#ffd21f'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - 88, cy); g.lineTo(cx - 40, cy); g.lineTo(cx - 28, cy + 14); g.moveTo(cx + 88, cy); g.lineTo(cx + 40, cy); g.lineTo(cx + 28, cy + 14); g.stroke(); g.fillStyle = '#ffd21f'; g.fillRect(cx - 4, cy - 4, 8, 8);
    const tape = (x, v, step, px, right) => { g.save(); g.beginPath(); g.rect(x, 0, 92, h - 58); g.clip(); g.fillStyle = 'rgba(8,12,18,.62)'; g.fillRect(x, 0, 92, h); for (let i = Math.floor(v / step) - 6; i < v / step + 7; i++) { if (i < 0) continue; const y = cy + (v - i * step) * px; g.fillStyle = '#cfd8e4'; g.fillRect(right ? x : x + 80, y - 1, 12, 2); if (!(i % 2)) this.words_(g, right ? x + 18 : x + 74, y, String(i * step), 20, '#cfd8e4', right ? 'left' : 'right', 500); } g.fillStyle = '#05070a'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.rect(x + 2, cy - 20, 88, 40); g.fill(); g.stroke(); this.words_(g, x + 82, cy + 1, String(round(v)), 29, '#fff', 'right', 700); g.restore(); };
    tape(0, mph, 10, 3.6, false); tape(w - 92, feet, 50, .55, true); this.words_(g, 46, 16, 'MPH', 15, '#7fd0ff', 'center'); this.words_(g, w - 46, 16, 'FEET', 15, '#7fd0ff', 'center');
    const climb = clamp((car.rise ?? 0) / 13, -1, 1); g.fillStyle = 'rgba(8,12,18,.62)'; g.fillRect(w - 108, cy - 90, 14, 180); g.fillStyle = '#4be08a'; g.fillRect(w - 107, cy - max(0, climb) * 88, 12, abs(climb) * 88);
    g.fillStyle = '#0a0e14'; g.fillRect(0, h - 58, w, 58); const face = ((180 - car.yaw * 180 / PI) % 360 + 360) % 360; g.save(); g.beginPath(); g.rect(110, h - 58, w - 220, 58); g.clip(); for (let d = Math.floor(face / 10) * 10 - 60; d <= face + 60; d += 10) { const x = cx + (d - face) * 5, n = ((d % 360) + 360) % 360; g.fillStyle = '#cfd8e4'; g.fillRect(x - 1, h - 58, 2, 10); if (!(n % 30)) this.words_(g, x, h - 32, { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[n] ?? String(n / 10), 24, n % 90 ? '#cfd8e4' : '#ffd21f', 'center'); } g.restore(); g.fillStyle = '#ffd21f'; g.beginPath(); g.moveTo(cx, h - 50); g.lineTo(cx - 9, h - 62); g.lineTo(cx + 9, h - 62); g.fill();
    if (over < 400) { this.words_(g, w - 14, h - 28, `${round(over / 5) * 5} ft`, 25, over < 15 ? '#ffc65a' : '#4be08a', 'right'); this.words_(g, 14, h - 28, 'above ground', 14, '#8fa6bf'); } else this.words_(g, 14, h - 28, 'cruising', 15, '#8fa6bf'); t.needsUpdate = true;
  }
  /** The map with the nose up. */
  chart(car, others, s) {
    const { g, t, w, h } = this.screen, big = !!this.map.wide && !this.map.course; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0c2233'; g.fillRect(0, 0, w, h); const mx = w / 2, my = h * .66;
    if (big) { const C = plan(this.map), z = s.zoom ? 1.7 : .85, [cx, cy] = C.at(car.x, car.z); g.save(); g.translate(mx, my); g.rotate(car.yaw); g.scale(z, z); g.translate(-cx, -cy); g.drawImage(C.c, 0, 0); for (const o of others) this.dot(g, o.x, o.z, o.yaw, '#ff7ab8', C.at); g.restore(); }
    g.strokeStyle = 'rgba(207,216,228,.35)'; g.lineWidth = 2; for (const r of [70, 150, 230]) { g.beginPath(); g.arc(mx, my, r, 0, 7); g.stroke(); } g.fillStyle = '#ffd21f'; g.strokeStyle = '#0a0d12'; g.lineWidth = 3; g.save(); g.translate(mx, my); g.beginPath(); g.ellipse(0, -2, 7, 14, 0, 0, 7); g.rect(-2, 8, 4, 22); g.rect(-8, 27, 16, 4); g.fill(); g.lineWidth = 4; g.strokeStyle = '#ffd21f'; g.beginPath(); g.moveTo(-19, -20); g.lineTo(19, 16); g.moveTo(19, -20); g.lineTo(-19, 16); g.stroke(); g.restore();
    g.fillStyle = 'rgba(8,12,18,.8)'; g.fillRect(0, 0, w, 44); this.words_(g, 16, 23, big ? roadName(this.map, car.x, car.z) : 'No map of this place', 22, '#e8eef7'); this.words_(g, w - 16, 23, new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }), 22, '#e8eef7', 'right'); if (this.words && this.now < this.words[1]) { g.fillStyle = 'rgba(38,52,78,.96)'; g.fillRect(60, h / 2 - 40, w - 120, 62); this.words_(g, w / 2, h / 2 - 8, this.words[0], 26, '#fff', 'center'); } t.needsUpdate = true;
  }
  /** Rotor, engine, fuel, lamps and the radio. */
  engine(car, rotor, s, head, over) {
    const { g, t, w, h } = this.eng, dial = (x, y, r, v, name, text, warn = .92) => { g.lineWidth = 13; g.lineCap = 'butt'; g.strokeStyle = '#1b2430'; g.beginPath(); g.arc(x, y, r, PI * .75, PI * 2.25); g.stroke(); g.strokeStyle = v > warn ? '#ff5a4a' : '#4be08a'; g.beginPath(); g.arc(x, y, r, PI * .75, PI * (.75 + 1.5 * clamp(v, 0, 1))); g.stroke(); this.words_(g, x, y - 2, text, 34, '#fff', 'center', 700); this.words_(g, x, y + r * .72, name, 17, '#8fa6bf', 'center', 500); };
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#070a0f'; g.fillRect(0, 0, w, h); const work = clamp(rotor * (.44 + .22 * max(0, car.slip ?? 0) + .20 * (car.gas ?? 0) + .10 * abs(car.turn ?? 0)), 0, 1); this.work = (this.work ?? 0) + (work - (this.work ?? 0)) * .2; this.fuel = max(.15, this.fuel - rotor * 1.5e-6);
    dial(104, 112, 74, rotor * .9, 'ROTOR', round(rotor * 100) + '%', .95); dial(270, 112, 74, this.work, 'TORQUE', round(this.work * 100) + '%'); dial(436, 112, 74, .25 + .5 * this.work + .1 * rotor, 'ENGINE', round(rotor * (410 + 260 * this.work)) + '°');
    this.words_(g, 24, 226, 'FUEL', 17, '#8fa6bf'); g.fillStyle = '#1b2430'; g.fillRect(84, 215, 300, 20); g.fillStyle = this.fuel < .2 ? '#ffb03a' : '#4aa3ff'; g.fillRect(84, 215, 300 * this.fuel, 20); this.words_(g, 398, 226, round(this.fuel * 58) + ' gal', 20, '#fff');
    const lamp = (x, name, v, c) => { g.fillStyle = v ? c : '#141b24'; g.beginPath(); g.roundRect(x, 258, 116, 34, 6); g.fill(); this.words_(g, x + 58, 276, name, 17, v ? '#04070b' : '#516074', 'center', 700); }; lamp(24, 'ROTOR LOW', rotor < .8, '#ffb03a'); lamp(150, 'ON GROUND', over < .2, '#4be08a'); lamp(276, 'LANDING LT', !!head, '#ffffff'); lamp(402, 'LOW', over > .2 && over < 60, '#ffb03a');
    this.words_(g, 24, 330, s.radio ? '♪ ' + STATIONS[s.station].join('  ') : 'Radio off', 22, s.radio ? '#8fd0ff' : '#6d7d93'); t.needsUpdate = true;
  }
}
