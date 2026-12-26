// Flying the helicopter. Pure maths, like the driving. It holds its height and slows to a hover by itself when nothing is pressed.
import { WATER, clamp, mix, smooth } from './map.js';
import { clear } from './flight.js';

/** Speeds in m/s. push: how hard it pulls away, stop: how hard it brakes, spin: seconds until the rotor is up to speed, ready: from here on it lifts off. */
export const HELI = { top: 62, back: -13, push: 11, stop: 12, turn: 1.2, climb: 13, sink: -9.5, low: 1.1, ceiling: 280, spin: 1.7, ready: .8 };
const ease = (v, to, k) => v + (to - v) * k;
/** How far the stick leans [x, y, z] and the lever is up, for a state of flight. The hands of the pilot use the same numbers. */
export const stickOf = (c) => [.17 * ((c.gas ?? 0) - (c.brake ?? 0)), 0, -.15 * (c.turn ?? 0)], leverOf = (c) => .10 + .13 * clamp(c.slip ?? 0, -1, 1);

/** One small step. drive: -1 to 1, steer: 1 left, rise: -1 (down) to 1 (up), run: somebody is at the controls and the engine runs. */
export function heli(car, dt, { drive = 0, steer = 0, rise = 0, run = false } = {}) {
  const { map } = car, k = (r) => 1 - Math.exp(-dt * r); let up = car.flying || car.lift > 0; car.rotor = clamp((car.rotor ?? 0) + (run || up ? dt / HELI.spin : -dt / 6), 0, 1); car.hand = 0; car.fold = 0; car.whirl = 0; car.mud = 0; car.reversing = false;
  car.turn += clamp(steer - car.turn, -3.2 * dt, 3.2 * dt); car.gas = ease(car.gas, Math.max(drive, 0), k(6)); car.brake = ease(car.brake, Math.max(-drive, 0), k(6)); car.slip = ease(car.slip, up || run ? rise : 0, k(5)); car.hit *= Math.exp(-dt * 5); car.steer = 0;
  for (const n of ['roll', 'pitch', 'bump']) { car[n] = ease(car[n], 0, k(6)); car[n + 'Rate'] *= Math.exp(-dt * 6); }
  if (!up) {                                                              // on its skids nothing rolls
    car.vx = car.vz = car.rise = 0; car.accel = ease(car.accel, 0, k(6)); car.side = ease(car.side, 0, k(6)); car.bank = car.nose = 0; if (!run || rise <= 0 || car.rotor < HELI.ready) return; car.ground(); car.high = car.floor; car.flying = true; car.clear = true; up = true;
  }
  const s = Math.sin(car.yaw), c = Math.cos(car.yaw); let f = car.vx * s + car.vz * c, l = car.vx * c - car.vz * s; const was = f, v = Math.hypot(f, l), low = clamp(car.lift / 2, 0, 1);
  let a = drive > 0 ? (f < 0 ? HELI.stop : HELI.push * (1 - (f / HELI.top) ** 2)) * drive : drive < 0 ? (f > .5 ? HELI.stop : 6 * clamp((f - HELI.back) / 4, 0, 1)) * drive : -clamp(f * .5, -6, 6); a *= mix(.25, 1, low); f += a * dt; l *= Math.exp(-dt * 1.5);
  const rate = car.turn * HELI.turn * mix(1, .58, clamp(v / 55, 0, 1)) * mix(.35, 1, low); car.yaw += rate * dt; const s1 = Math.sin(car.yaw), c1 = Math.cos(car.yaw), wx = f * s + l * c, wz = f * c - l * s, f1 = wx * s1 + wz * c1, l1 = (wx * c1 - wz * s1) * (1 - k(1.7)); car.vx = f1 * s1 + l1 * c1; car.vz = f1 * c1 - l1 * s1;
  const nx = car.x + car.vx * dt, nz = car.z + car.vz * dt; if (map.outside(nx, nz)) { car.vx *= -.2; car.vz *= -.2; } else { car.x = nx; car.z = nz; } car.collide(); if (car.others.length || car.parked.length) car.bumpCars();
  // up and down: the keys, a hillside ahead, the ceiling, and the ground when it wants to land
  car.ground(); const base = Math.max(car.floor, WATER + .9), wet = car.floor < WATER - .1, lift = car.high - base; if (!car.flying) rise = -1; let want = rise > 0 ? HELI.climb * rise : rise < 0 ? Math.max(HELI.sink * -rise, -(.65 + Math.max(0, lift) * .80)) : 0, need = 0, crest = car.floor;
  for (const t of [.4, .8, 1.3, 2, 2.8, 3.6]) { const h = Math.max(WATER, map.height(car.x + car.vx * t, car.z + car.vz * t)); crest = Math.max(crest, h); if (v > 7) need = Math.max(need, (h + 5 - car.high) / t); } if (need > 0) want = Math.max(want, Math.min(need * 1.3, 24)); const top = crest + HELI.ceiling; if (car.high > top - 6) want = Math.min(want, (top - car.high) * 1.2);
  car.clear = true; if (want < 0 && lift < 3.2) { const ok = !wet && v < 6 && clear(car); if (!ok) { car.clear = v >= 6; want = Math.max(want, (HELI.low + .7 - lift) * 1.6); } } else if (rise <= 0 && lift < HELI.low && car.flying) want = Math.max(want, (HELI.low - lift) * 2);
  car.rise = ease(car.rise, want, k(rise < 0 && lift < 7 ? 13 : 2.8)); car.high += car.rise * dt;
  const roof = map.roofed(car.x, car.z); if (roof && car.high < roof + .7 && car.high > roof - 2.5) { car.high = roof + .7; car.rise = Math.max(0, car.rise); } if (car.high <= car.floor + .02) { car.high = car.floor; if (want < 0 || car.rise <= 0) { car.flying = false; car.lift = 0; car.rise = 0; car.landed = true; car.vx *= .3; car.vz *= .3; return; } }
  car.lift = Math.max(.001, car.high - car.floor);
  // the nose goes down to pull away and comes up to brake; it leans into its turns
  const along = (f1 - was) / dt, high = smooth(.2, 2.4, car.lift); car.nose = ease(car.nose, clamp(.026 * clamp(along, -12, 12) + .0030 * f1, -.34, .36) * high, k(2.6)); car.bank = ease(car.bank, (-.62 * car.turn * clamp(v / 24, .10, 1) + clamp(l1 * .012, -.12, .12)) * high, k(2.6)); car.sway = (car.sway ?? 0) + dt; car.accel = ease(car.accel, clamp(along, -10, 10) * .5, k(6)); car.side = ease(car.side, clamp(f1 * rate, -12, 12) * .3, k(6));
}
