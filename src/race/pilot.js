// Who is where in the race, and how a computer driver steers, brakes and overtakes. Pure maths: it only gives the same orders a player gives with the keys.
import { clamp, mix } from '../drive/map.js';
import { HALF } from './course.js';

const near = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Follows a car round the lap. run: how many points of the middle line it has passed since the start, below 0 on the grid. */
export class Lap {
  constructor(course, car) { this.course = course; this.car = car; this.reset(); }
  reset() { const w = this.course.where(this.car.x, this.car.z); this.i = w.i; this.run = w.i > this.course.count / 2 ? w.i - this.course.count : w.i; this.best = this.run; this.o = w.o; this.wrong = 0; }
  /** Call after the car has moved. */
  tick(dt) { const n = this.course.count, w = this.course.where(this.car.x, this.car.z, this.i); let d = w.i - this.i; if (d > n / 2) d -= n; else if (d < -n / 2) d += n; this.run += d; this.i = w.i; this.o = w.o; const c = this.car, v = c.vx * w.dx + c.vz * w.dz; this.along = v; this.wrong = v < -2 && Math.sin(c.yaw) * w.dx + Math.cos(c.yaw) * w.dz < -.2 ? this.wrong + dt : 0; this.best = Math.max(this.best, this.run); }
  /** Laps that are done. */
  get laps() { return Math.max(0, Math.floor(this.best / this.course.count)); }
}

/** How good the computer drivers are: share of the possible speed in bends, and how late they brake. */
export const LEVELS = { easy: { name: 'Easy', speed: .80, stop: 5.6, push: .84 }, medium: { name: 'Medium', speed: .895, stop: 7.2, push: .94 }, hard: { name: 'Hard', speed: .97, stop: 8.6, push: 1 } };

export class Pilot {
  /** talent: about 0 to 1, differs a little from driver to driver. */
  constructor(course, car, { level = 'medium', talent = .5, seed = 1 } = {}) {
    this.course = course; this.car = car; this.level = LEVELS[level] ?? LEVELS.medium; this.talent = talent; this.lap = new Lap(course, car); this.off = 0; this.want = 0; this.stuck = 0; this.back = 0; this.mood = seed * 1.7; this.time = 0; this.delay = .10 + .35 * (1 - talent) * ((seed * .377) % 1);
    const F = car.feel, side = F.grip * .92 * .90; this.pace = course.pace(side, Math.min(this.level.stop, F.brake * .82), Math.min(60, F.top)); this.skill = this.level.speed * mix(.965, 1.02, talent);
  }
  /** What the driver does now. others: Laps of all other cars. ahead: how far the best player is in front of this car, in points of the lap. */
  think(dt, others, ahead = 0) {
    const { course: C, car, lap } = this, v = Math.max(0, car.forward), n = C.count; this.time += dt; if (this.time < this.delay) return { drive: 0, steer: 0, hand: 0 };
    // a slower car in front: go round it on the side with more room
    let want = 0, hold = 60; const mine = lap.o; for (const q of others) {
      let gap = (q.run - lap.run) % n; if (gap > n / 2) gap -= n; else if (gap < -n / 2) gap += n; gap *= C.step; const len = car.spec.half[1] + q.car.spec.half[1], side = q.o - mine, close = v - Math.max(0, q.along ?? 0); if (gap < -len || gap > 10 + v * .9) continue;
      if (Math.abs(gap) < len + .8) { if (Math.abs(side) < 2.9) want += side > 0 ? -1.5 : 1.5; continue; }                       // side by side: leave room
      if (gap > 0 && close > -1.5) { const line = C.value(C.line, q.i), room = q.o > line * .3 ? -1 : 1, to = clamp(q.o + room * 2.7, -HALF + 1.2, HALF - 1.2); want = clamp(to - C.value(C.line, lap.i + 6), -5, 5); if (Math.abs(side) < 1.9 && gap < len + 1.2 + Math.max(0, close) * .55) hold = Math.max(3, q.along - .6); }
    } this.want = want; this.off += clamp(want - this.off, -dt * 3.4, dt * 3.4);
    const far = 5.5 + v * .42, to = lap.i + far / C.step, side = clamp(C.value(C.line, to) + this.off + .25 * Math.sin(this.time * .31 + this.mood), -HALF + 1.15, HALF - 1.15), p = C.at(to, side), a = near(Math.atan2(p.x - car.x, p.z - car.z) - car.yaw), d = Math.hypot(p.x - car.x, p.z - car.z), L = car.spec.wheelbase, angle = Math.atan(2 * L * Math.sin(a) / Math.max(3, d)), grip = car.feel.grip, lock = Math.min(car.feel.lock, Math.atan(L * grip * .92 / Math.max(1, v * v)));
    // nobody drives away from you, and nobody is left alone for long
    const help = 1 + clamp(ahead / 260, -.05, .055), wobble = 1 + .012 * Math.sin(this.time * .7 + this.mood * 3), goal = Math.min(hold, C.value(this.pace, lap.i + v * .16 / C.step) * this.skill * help * wobble), e = goal - v; let drive = e > 0 ? clamp(e * .7, 0, 1) * Math.min(1, this.level.push * help * mix(.97, 1.03, this.talent)) : e < -.6 ? clamp(e * .32, -1, 0) : 0, steer = clamp(angle / lock, -1, 1);
    // nose in the wall: back out of it
    if (v < 1 && Math.abs(car.forward) < 1.2) this.stuck += dt; else if (this.back <= 0) this.stuck = 0; if (this.stuck > 1.6) { this.back = 1.5; this.stuck = 0; this.tries = (this.tries ?? 0) + 1; } if (this.back > 0) { this.back -= dt; return { drive: -.8, steer: -steer, hand: 0 }; } if (Math.abs(a) > 1.9) { drive = .5; steer = Math.sign(a); }
    return { drive, steer, hand: 0 };
  }
  /** Lifts the car back onto the track when nothing else helps. */
  get lost() { return (this.tries ?? 0) >= 3 || this.lap.wrong > 6; }
  rescue() { this.tries = this.stuck = this.back = 0; const l = this.lap, p = this.course.at(l.i, this.course.value(this.course.line, l.i)); this.car.reset(p); l.wrong = 0; }
}
/** Everybody in order: those who have finished by their time, the rest by how far they have come. list: { lap, done: seconds or null }. */
export function order(list) { return [...list].sort((a, b) => (a.done != null && b.done != null ? a.done - b.done : a.done != null ? -1 : b.done != null ? 1 : b.lap.run - a.lap.run)); }
export const clockText = (s) => { const m = Math.floor(s / 60), r = s - m * 60; return `${m}:${r < 10 ? '0' : ''}${r.toFixed(2)}`; };
