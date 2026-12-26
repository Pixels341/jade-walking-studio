// What each vehicle can do, in everyday numbers (horsepower, pounds, miles an hour, feet, g), and what the driving sums make of
// them. The numbers in cars.js are those of the real kind of vehicle. In the paint shop you can move all of them.
const KG = .45359, MPH = 1 / 2.23694, G = 9.81, KEY = 'jade-drive-tunes', clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** How much of the grip gets a car off the line, by the wheels that are driven. */
const LAUNCH = { rear: .80, front: .66, all: 1 };
export const WHEELS_DRIVEN = [['rear', 'Rear'], ['front', 'Front'], ['all', 'All four']];
const count = (v) => Math.round(v).toLocaleString('en-US'), percent = (v) => `${Math.round(v * 100)}%`;
/** What can be moved, in the order of the panel: id, name, range, step, how it is written, back: the slider runs the other way (fewer feet are better), look: the part of the car it is about. */
export const DIALS = [
  { id: 'hp', name: 'Engine power', min: 10, max: 1500, step: 5, text: (v) => `${count(v)} hp`, look: 'hood' },
  { id: 'top', name: 'Top speed', min: 30, max: 250, step: 1, text: (v) => `${count(v)} mph`, look: 'paint' },
  { id: 'stop', name: 'Brakes', min: 60, max: 280, step: 1, back: true, text: (v) => `60 to 0 in ${count(v)} ft`, look: 'wheels' },
  { id: 'grip', name: 'Tire grip', min: .4, max: 2, step: .01, text: (v) => `${v.toFixed(2)} g`, look: 'wheels' },
  { id: 'steer', name: 'Steering', min: .5, max: 2.5, step: .01, text: (v) => `${v < .8 ? 'slow' : v < 1.08 ? 'normal' : v < 1.5 ? 'quick' : 'very quick'}, ${percent(v)}`, look: 'wheels' },
  { id: 'firm', name: 'Suspension', min: .35, max: 2.5, step: .01, text: (v) => `${v < .7 ? 'soft' : v < 1.05 ? 'normal' : v < 1.5 ? 'firm' : 'very firm'}, ${percent(v)}`, look: 'side' },
  { id: 'lb', name: 'Weight', min: 150, max: 9000, step: 10, text: (v) => `${count(v)} lb`, look: 'paint' },
];
/** The range of a dial for one vehicle: far enough both ways to play with, not so far that it stops being a vehicle. */
export function range(spec, d) { const v = spec.stats[d.id]; return d.id === 'lb' ? [Math.max(d.min, Math.round(v * .5 / 10) * 10), Math.min(d.max, Math.round(v * 2 / 10) * 10)] : d.id === 'hp' ? [d.min, Math.max(150, Math.min(d.max, Math.round(v * 3 / 50) * 50))] : [d.min, d.max]; }

/** A sound set of changes made from anything. Null if everything is as built. */
export function readTune(spec, o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null; const out = {};
  for (const d of DIALS) { const v = o[d.id]; if (typeof v !== 'number' || !Number.isFinite(v)) continue; const [a, b] = range(spec, d), w = +clamp(v, a, b).toFixed(2); if (w !== spec.stats[d.id]) out[d.id] = w; }
  if (WHEELS_DRIVEN.some(([id]) => id === o.drive) && o.drive !== spec.stats.drive && !spec.bike) out.drive = o.drive; return Object.keys(out).length ? out : null;
}
export function loadTunes(cars, text) { const out = {}; try { const o = JSON.parse(text ?? localStorage.getItem(KEY) ?? '{}'); for (const c of cars) { const t = readTune(c, o?.[c.id]); if (t) out[c.id] = t; } } catch { /* nothing stored, or storage is off */ } return out; }
export function saveTune(cars, spec, tune) { try { const all = loadTunes(cars), t = readTune(spec, tune); if (t) all[spec.id] = t; else delete all[spec.id]; localStorage.setItem(KEY, JSON.stringify(all)); return true; } catch { return false; } }

const pull = (hp, m) => hp * 745.7 * .74 / m;      // what is left of the power at the wheels, for each kilogram
const air = (P, top) => (P / (top + 2) - .16) / (top + 2) ** 2;   // the drag that just lets it reach its top speed
/** The numbers the driving sums work with. tune: what was moved, or nothing for a car as built. */
export function feelOf(spec, tune = null) {
  const own = spec.stats, s = { ...own, ...tune }, m0 = own.lb * KG + 80, m = s.lb * KG + 80, light = m0 / m, P = pull(s.hp, m), P0 = pull(own.hp, m0), top = s.top * MPH, base = Math.max(1.2e-4, air(P0, own.top * MPH)), drag = Math.min(base * light, Math.max(6e-5, air(P, top))), hard = Math.sqrt(s.firm);
  return { of: spec, lock: .55, ...spec.feel0, mass: m, power: P, push: Math.min(LAUNCH[s.drive] * s.grip * light ** .1 * G, 1.12 * P / spec.engine.gears[0]), top: top + .9, drag, brake: Math.max(1.5, (60 * MPH) ** 2 / 2 / (s.stop * .3048) - .91 - drag * 360) * light ** .35,
    grip: s.grip * G * 1.05 * light ** .12, quick: s.steer * light ** .2, roll: spec.bike ? 0 : .0044 / s.firm, pitch: spec.bike ? .0011 / s.firm : .0033 / s.firm, hard, calm: clamp(.34 + .16 * s.firm, .3, .7), drive: s.drive, stretch: Math.max(1, top / spec.engine.gears.at(-1) / 1.02) };
}
/** A car for a computer driver: still itself, but about as fast as the car it races against. k: how much of the difference goes. */
export function matched(F, to, k = .8) { const out = { ...F }; for (const n of ['power', 'push', 'top', 'drag', 'brake', 'grip', 'stretch']) out[n] = F[n] + (to[n] - F[n]) * k; return out; }
/** Drives it on paper: seconds from 0 to 60 (null if it never gets there), seconds for the quarter mile, its real top speed in mph, feet from 60 to 0, and the g in a corner. */
export function measure(F) {
  const dt = .02, full = 60 * MPH; let v = 0, x = 0, zero = null, quarter = null, t = 0, was = 0; for (; t < 120; t += dt) { const a = thrust(F, v) - .16 - F.drag * v * v; v = Math.max(0, v + a * dt); x += v * dt; if (zero === null && v >= full) zero = t; if (quarter === null && x >= 402.3) quarter = t; if (quarter !== null && t % 2 < dt) { if (v - was < .02) break; was = v; } } const top = v;
  v = full; x = 0; while (v > 0) { v -= (.91 + F.drag * v * v + F.brake) * dt; x += Math.max(0, v) * dt; } return { zero, quarter, top: top / MPH, stop: x / .3048, side: F.grip / 1.05 / G };
}
/** How hard the engine pushes at this speed, with the pedal all the way down. */
export const thrust = (F, v) => Math.min(F.push, F.power / Math.max(1, v)) * clamp((F.top - v) / .8, 0, 1);
