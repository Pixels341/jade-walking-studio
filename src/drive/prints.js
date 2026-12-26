// Everybody and everything that touches the mud leaves a mark in it: feet, hands, knees, a whole body, and tyres.
import * as THREE from 'three';
import { POOL } from './mud.js';
import { clamp } from './map.js';

const V = () => new THREE.Vector3(), A = V(), B = V(), D = V(), UP = new THREE.Vector3(0, 1, 0);
/** from and to: joints the part lies between, how far along, how thick, half length and half width of its mark, how deep it may go. */
const PARTS = [['leftFoot', 'leftToes', .55, .055, .135, .050, .055, 'foot'], ['rightFoot', 'rightToes', .55, .055, .135, .050, .055, 'foot'], ['leftHand', null, 0, .035, .09, .055, .05], ['rightHand', null, 0, .035, .09, .055, .05], ['leftLowerArm', 'leftHand', .25, .045, .12, .05, .06], ['rightLowerArm', 'rightHand', .25, .045, .12, .05, .06],
  ['leftLowerLeg', 'leftFoot', .15, .06, .13, .065, .07], ['rightLowerLeg', 'rightFoot', .15, .06, .13, .065, .07], ['leftUpperLeg', 'leftLowerLeg', .55, .09, .18, .09, .07], ['rightUpperLeg', 'rightLowerLeg', .55, .09, .18, .09, .07], ['hips', 'spine', .3, .12, .16, .17, .08, 'body'], ['chest', 'neck', .35, .125, .18, .18, .08, 'body'], ['head', null, 0, .09, .10, .09, .05]];

export class Prints {
  constructor(map, spray, say) { Object.assign(this, { map, spray, say }); this.people = new Map(); this.quiet = 0; }
  /** node(name): the joint. size: how tall against Jade. */
  person(id, node, size, dt) {
    const { map, spray } = this, mud = map.mud, hips = node('hips'); if (!hips || !(dt > 0)) return; const e = hips.matrixWorld.elements; if (map.course || !mud.pit(e[12], e[14])) { this.people.delete(id); return; } let s = this.people.get(id); const fresh = !s; if (!s) this.people.set(id, s = { was: PARTS.map(V), down: PARTS.map(() => false), ring: 0 }); s.ring -= dt;
    PARTS.forEach(([from, to, k, r, long, wide, cap, kind], i) => {
      const a = node(from), b = to && node(to); if (!a) return; A.setFromMatrixPosition(a.matrixWorld); if (b) { B.setFromMatrixPosition(b.matrixWorld); D.subVectors(B, A); A.lerp(B, k); } else D.set(e[8], 0, e[10]); if (kind === 'foot') r = .035; const speed = fresh ? 0 : A.distanceTo(s.was[i]) / dt, vy = fresh ? 0 : (A.y - s.was[i].y) / dt, vx = fresh ? 0 : (A.x - s.was[i].x) / dt, vz = fresh ? 0 : (A.z - s.was[i].z) / dt; s.was[i].copy(A); const p = mud.pit(A.x, A.z); if (!p || speed > 40) return; const m = p.read(p.much, A.x, A.z); if (m < .3) return;
      const rest = p.level + p.read(p.rest, A.x, A.z), low = A.y - r * size, over = low - rest, lift = p.level + p.read(p.high, A.x, A.z); if (low > Math.max(rest, lift) + .035) { if (low > Math.max(rest, lift) + .07 && s.down[i]) { s.down[i] = false; if (kind === 'foot' && speed > .3) { this.say?.('suck', A, .5 * Math.random() + .25); spray.burst(A, D.set(vx * .25, .5, vz * .25), 2, { size: .006 }); } } return; }
      const flat = Math.hypot(D.x, D.z), level = flat > .3 * D.length(); mud.press(A.x, A.z, level ? D.x : 1, level ? D.z : 0, (level ? long : wide) * size, wide * size, Math.min(cap, Math.max(.02, .012 - over)), { rise: kind === 'foot' ? .28 : .35, round: true, soft: .6 });
      const wet = POOL + p.level - (p.level + p.read(p.high, A.x, A.z)) > .004, moving = Math.hypot(vx, vz);
      if (!s.down[i]) { s.down[i] = true; const hit = Math.min(1, Math.max(-vy, moving * .5) / 3.2); if (kind === 'foot') { this.say?.(wet ? 'splosh' : 'squelch', A, .35 + .6 * hit); spray.burst(A, D.set(vx * .22, .7 + 1.4 * hit, vz * .22), Math.round((wet ? 6 : 2) + 9 * hit), { spread: .8, size: wet ? .007 : .008 }); } else if (hit > .15) { const n = kind === 'body' ? 95 : 18; spray.burst(A, D.set(vx * .45, 1 + 2.2 * hit, vz * .45), Math.round(n * hit), { spread: 1, size: .011 }); if (kind === 'body') this.say?.(wet ? 'splash' : 'wallow', A, .5 + .5 * hit); } if (wet) mud.ring(A.x, A.z, .3 + .7 * hit); }
      else if (kind !== 'foot' && moving > 1.1 && Math.random() < dt * moving * 9) spray.burst(A, D.set(vx * .55, .6 + .25 * moving, vz * .55), 2, { spread: .8, size: .008 });
      if (wet && moving > .25 && s.ring < 0) { s.ring = .28; mud.ring(A.x, A.z, Math.min(.6, .15 + moving * .2)); }
    });
  }
  /** The wheels of a car: ruts, clods thrown up behind them, and tracks on the road afterwards. guess: only its movement is known. */
  car(id, car, view, dt, guess = false) {
    const { map, spray } = this, mire = view.mire; if (!(dt > 0) || map.course) return; if (car.gone || car.lift > .12) { this.people.delete(id); mire?.update(dt, 0, false); return; } const { wheelbase, track, radius } = car.spec, sn = Math.sin(car.yaw), cs = Math.cos(car.yaw), v = car.forward; let s = this.people.get(id); if (!s) this.people.set(id, s = { was: [0, 1, 2, 3].map(() => null), due: [0, 0, 0, 0], ring: 0, say: 0, far: 0 }); s.ring -= dt; s.say -= dt;
    const near = map.mud.near(car.x, car.z), single = car.spec.bike; let all = 0, most = 0; if (guess) { car.mud = near ? map.muddy(car.x, car.z) : 0; const to = car.mud > .3 && car.gas > .35 ? car.gas * 9 * clamp(1 - Math.abs(v) / 15, 0, 1) : 0; car.whirl += (to - car.whirl) * (1 - Math.exp(-dt * 6)); }
    for (let i = 0; i < 4; i++) {
      if (single && i % 2) continue; const side = single ? 0 : i % 2 ? -track : track, rear = i > 1, [x, z] = car.at(side, (rear ? -1 : 1) * wheelbase / 2), was = s.was[i], p = near ? map.mud.pit(x, z) : null, m = p ? p.read(p.much, x, z) : 0; all += m / (single ? 2 : 4); most = Math.max(most, m); s.was[i] = [x, z]; if (m < .3 || !p) continue;
      const whirl = rear ? car.whirl ?? 0 : 0, dx = was ? x - was[0] : 0, dz = was ? z - was[1] : 0, go = Math.hypot(dx, dz), fast = Math.abs(v) + Math.abs(whirl), wide = car.spec.tyre ?? .115, deep = Math.min(.12, .062 + .006 * Math.abs(whirl)) * (single ? .85 : 1), water = p.level - .105 - (p.level + p.read(p.high, x, z)); const steer = rear ? 0 : car.steer, fx = Math.sin(car.yaw + steer), fz = Math.cos(car.yaw + steer);
      if (go > .004 && go < 2.5 || Math.abs(whirl) > .8) { const n = Math.max(1, Math.min(8, Math.ceil(go / .11))); for (let k = 1; k <= n; k++) map.mud.press(x - dx * (1 - k / n), z - dz * (1 - k / n), fx, fz, .13, wide, deep, { rise: .5, soft: .8 }); }
      if (water > .004 && fast > .6 && s.ring < 0) { s.ring = .10; map.mud.ring(x, z, Math.min(1, .2 + fast * .07)); }
      // what the tread picks up leaves it on the way up, backwards and high; a wheel that spins throws far more
      const wet = water > .004 ? 1.5 : 1; s.due[i] += dt * m * wet * (Math.min(Math.abs(v), 16) * (rear ? 4.2 : 3) + Math.abs(whirl) * 34 + Math.abs(car.slip) * 5); while (s.due[i] >= 1) {
        s.due[i]--; const back = Math.sign(v + whirl || 1), turn = Math.abs(v) + Math.abs(whirl), a = .16 + .74 * Math.random() ** 1.5, u = Math.min(11.5, turn) * (.55 + .5 * Math.random()), out = v - back * u * Math.cos(a) * (Math.abs(whirl) > 1 ? 1 : 1.12), up = Math.min(4.6, u * Math.sin(a) * .8 + .5), across = (Math.random() - .5) * (1.2 + .10 * turn) + (single ? 0 : Math.sign(side) * .5 * Math.random()), size = Math.random() < .55 ? .004 + .006 * Math.random() : (.008 + .020 * Math.random() ** 2) * (Math.abs(whirl) > 2 && Math.random() < .25 ? 1.8 : 1);
        spray.throw(x - fx * back * radius * .55 + (Math.random() - .5) * wide * 2 * cs, p.level + p.read(p.high, x, z) + .06 + .12 * Math.random(), z - fz * back * radius * .55 - (Math.random() - .5) * wide * 2 * sn, fx * out + cs * across, up, fz * out - sn * across, size);
      }
      // astride a wheel you get your share: drops come up between the fenders, onto legs, back and arms
      if (car.spec.saddle && fast > 1.5) { s.up = (s.up ?? 0) + dt * m * wet * Math.min(60, fast * 3.2); while (s.up >= 1) { s.up--; const r = Math.random, back = rear ? -.2 + 1.0 * r() : -(1.2 + 2.6 * r()), over = (r() - .5) * (single ? 1.5 : 1.1) - (single ? 0 : Math.sign(side) * (.4 + .9 * r())), lift = rear ? 2.6 + 2.0 * r() : 1.2 + 2.4 * r(), ax = x - fx * radius * (rear ? -.5 : .6), az = z - fz * radius * (rear ? -.5 : .6); spray.throw(ax + cs * (r() - .5) * .2, p.level + p.read(p.high, x, z) + radius * 1.1, az - sn * (r() - .5) * .2, sn * (v + back) + cs * over, lift, cs * (v + back) - sn * over, .005 + .010 * r()); } }
    }
    const fast = Math.abs(v) + 1.5 * Math.abs(car.whirl ?? 0); if (most > .3) { mire?.splash(dt, all, fast, Math.abs(car.whirl ?? 0)); if (s.say < 0 && fast > 1) { s.say = clamp(.55 - fast * .018, .13, .5) * (.8 + .4 * Math.random()); this.say?.(Math.abs(car.whirl) > 3 ? (Math.random() < .5 ? 'churn' : 'squelch') : Math.random() < .6 ? 'squelch' : 'splosh', A.set(car.x, car.y, car.z), clamp(.25 + fast * .05, 0, .9)); } }
    else if (mire && mire.wheel > .45 && mire.wet > .3 && Math.abs(v) > .5) { s.far += Math.abs(v) * dt; if (s.far > .42) { s.far = 0; for (const i of single ? [2] : [2, 3]) { const w = s.was[i]; if (w && Math.random() < mire.wheel) spray.splat(w[0], map.height(...w), w[1], .10 + .10 * Math.random()); } } }
    mire?.update(dt, Math.abs(v), most < .3);
  }
  forget(id) { this.people.delete(id); }
}
void UP;
