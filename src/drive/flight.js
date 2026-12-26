// Flying: the car rises, its wheels fold flat under the arches and it is steered through the air. Pure maths, like the driving.
import { clamp, mix, smooth } from './map.js';

export const FLY = { hover: 1.3, ceiling: 78, climb: 9, push: 10.5, drag: .0040, back: -8, turn: 1.05, fold: 1.5, tilt: 84 * Math.PI / 180, out: .905, drop: .175 };
const ease = (v, to, k) => v + (to - v) * k;

/** True where the car can stand: dry, inside the map and with no tree or lamp post under it. */
export function clear(car, x = car.x, z = car.z) {
  const { map, spec } = car, { half } = spec; if (map.blocked(x, z)) return false; const s = Math.sin(car.yaw), c = Math.cos(car.yaw);
  for (const [ahead, r] of spec.circles) { const px = x + ahead * s, pz = z + ahead * c; if (map.blocked(px, pz)) return false; for (const o of map.near(px, pz)) if (Math.hypot(px - o.x, pz - o.z) < r + o.r + .25) return false; for (const o of car.others) if (!o.gone) for (const [b, q] of o.spec.circles) { const [ox, oz] = o.at(0, b); if ((o.lift ?? 0) < 2 && Math.hypot(px - ox, pz - oz) < r + q + .2) return false; } }
  if (car.high > 3 && [half[1], 0, -half[1]].some((q) => map.roofed(x + q * s, z + q * c))) return false;                         // a house is under it
  const h = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => map.height(...car.at(a * spec.track, b * spec.wheelbase / 2))); return Math.max(...h) - Math.min(...h) < 1.5;
}
/** One small step through the air. rise: -1 (down) to 1 (up). */
export function fly(car, dt, { drive = 0, steer = 0, rise = 0, build = false }) {
  const { map } = car, k = (r) => 1 - Math.exp(-dt * r), s = Math.sin(car.yaw), c = Math.cos(car.yaw); let f = car.vx * s + car.vz * c, l = car.vx * c - car.vz * s; const was = f, v = Math.hypot(f, l);
  // thrust, air drag and a gentle stop when nothing is pressed
  let a = 0, brake = 0; if (drive > 0) a = f < -.4 ? drive * 13 : drive * FLY.push; else if (drive < 0) { if (f > .4) { brake = -drive; a = drive * 13; } else a = drive * 5 * clamp((f - FLY.back) / 3, 0, 1); }
  a -= Math.sign(f) * (FLY.drag * f * f) + (drive ? 0 : .42 * f); if (build && f > 83 / 2.23694) a = Math.min(a, 1); f += a * dt; if (brake && f < 0) f = 0; if (!drive && Math.abs(f) < .04) f = 0; l *= Math.exp(-dt * 1.9);
  car.turn += clamp(steer - car.turn, -3 * dt, 3 * dt); const rate = car.turn * FLY.turn * mix(.85, 1, clamp(v / 14, 0, 1)) * mix(1, .62, clamp(v / 50, 0, 1)); car.yaw += rate * dt; car.steer = ease(car.steer, 0, k(8));
  const s1 = Math.sin(car.yaw), c1 = Math.cos(car.yaw), wx = f * s + l * c, wz = f * c - l * s, swing = k(2.4), f1 = wx * s1 + wz * c1, l1 = (wx * c1 - wz * s1) * (1 - swing); car.vx = f1 * s1 + l1 * c1; car.vz = f1 * c1 - l1 * s1;
  const nx = car.x + car.vx * dt, nz = car.z + car.vz * dt; if (map.outside(nx, nz)) { car.vx *= -.2; car.vz *= -.2; } else { car.x = nx; car.z = nz; }
  car.collide(); if (car.others.length) car.bumpCars();
  // height: hold it, climb or sink on the keys, and rise in time for a hillside
  car.ground(); const lift = car.high - car.floor; let want;
  if (car.flying) { want = rise * FLY.climb; if (lift < FLY.hover && rise <= 0) want = clamp((FLY.hover - lift) * 2.4, .0, 2.2); let crest = -99, need = -99; for (const t of [.3, .6, .9, 1.4, 2, 2.7]) { const h = map.height(car.x + car.vx * t, car.z + car.vz * t); crest = Math.max(crest, h); need = Math.max(need, (h + FLY.hover + 1 - car.high) / Math.max(.55, t)); } const top = Math.max(FLY.ceiling, crest + 40); if (need > 0 && v > 3) want = Math.max(want, need * 1.35); if (car.high > top) want = Math.min(want, (top - car.high) * 1.2); }
  else { car.clear = clear(car); const to = !car.clear ? 3.2 : car.fold > .02 ? .5 : 0; want = clamp((to - lift) * 1.7, -7, 4); if (!to && lift < .3) want = Math.min(want, -.30); }
  car.rise = ease(car.rise, want, k(car.flying ? 3.2 : 4.5)); car.high += car.rise * dt; const least = car.floor + (car.flying ? Math.min(.45, lift) : 0); if (car.high < least) { car.high = least; car.rise = Math.max(car.rise, 0); }
  const roof = map.roofed(car.x, car.z); if (roof) { if (car.high < roof - 1) { if (car.high > 1.6) { car.high = 1.6; car.rise = Math.min(0, car.rise); } } else if (car.high < roof + .5) { car.high = roof + .5; car.rise = Math.max(0, car.rise); } }      // stays under the ceiling, or above the roof
  car.lift = Math.max(0, car.high - car.floor); const folding = car.flying ? (car.lift > .16 ? 1 : 0) : (car.lift < 4 && car.clear ? 0 : 1); car.fold = clamp(car.fold + Math.sign(folding - car.fold) * dt / FLY.fold, 0, 1);
  if (!car.flying && car.lift <= .004 && car.fold <= 0) { car.lift = car.rise = car.bank = car.nose = 0; car.bumpRate -= .32; car.landed = true; }
  // it leans into turns, lifts its nose to climb and dips it to speed up
  const along = (f1 - was) / dt; car.bank = ease(car.bank, -.46 * car.turn * clamp(v / 20, .12, 1) * smooth(.3, 2, car.lift), k(3.2)); car.nose = ease(car.nose, clamp(-.020 * car.rise + .010 * clamp(along, -13, 11), -.34, .26) * smooth(.3, 2, car.lift), k(2.8));
  car.sway = (car.sway ?? 0) + dt; car.accel = ease(car.accel, clamp(along, -13, 13), k(9)); car.side = ease(car.side, clamp(f1 * rate, -12, 12) * .35, k(8)); car.slip = 0; car.reversing = f1 < -.3;
  for (const n of ['roll', 'pitch', 'bump']) { car[n] = ease(car[n], 0, k(4)); car[n + 'Rate'] *= Math.exp(-dt * 6); } car.gas = ease(car.gas, Math.max(drive, 0) || (rise > 0 ? .6 : 0), k(10)); car.brake = ease(car.brake, brake, k(12)); car.hand = 0; car.spin = car.spin.map((w) => (w + f1 / car.spec.radius * dt * (1 - car.fold)) % (2 * Math.PI)); car.hit *= Math.exp(-dt * 5);
}
/** Where a wheel is while it folds: [outwards, height, tilt] for a fold of 0..1. */
export function wheelAt(fold, x, y) { const go = smooth(0, .82, fold), turn = smooth(.10, 1, fold); return [mix(x, FLY.out, go), mix(y, FLY.drop, go), turn * FLY.tilt]; }
