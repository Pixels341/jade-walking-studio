// How the dead of the game Last Stop look and move on this computer: which movement, which moment of it, whose clothes, how much light. The numbers come from
// the horde itself (on the computer that hosts) or over the line.
import * as THREE from 'three';
import { Crowd, SPOTS } from './crowd.js';
import { GONE, SWIPE } from './horde.js';
import { KINDS } from './rules.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), near = (a) => Math.atan2(Math.sin(a), Math.cos(a)), smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const SHIRTS = [[.16, .03, .03], [.04, .06, .13], [.24, .21, .15], [.05, .09, .06], [.20, .20, .21], [.13, .08, .04], [.07, .04, .09], [.22, .19, .09], [.10, .13, .16], [.17, .10, .08]], LEGS = [[.03, .04, .08], [.05, .045, .04], [.09, .08, .06], [.025, .025, .03], [.07, .06, .045]];
const TIMES = { swipe: SWIPE, reel: .75, howl: 1.5, back: 1.4, front: 1.4 };

export class Dead {
  /** sets: what loadDead gave, in the order of FACES. */
  constructor(sets, scene, place) { this.sets = sets; this.place = place; this.crowd = new Crowd(sets, scene, 44); this.map = new Map(); this.list = []; this.targets = []; this.hit = () => {}; }
  /** What there is now. exact: straight from the horde, otherwise it came over the line and is followed smoothly. */
  take(list, exact) {
    const seen = new Set(); for (const z of list) { seen.add(z.id); let v = this.map.get(z.id); if (v && (v.kind !== z.kind || v.look !== z.look)) { this.map.delete(z.id); v = null; } if (!v) this.map.set(z.id, v = this.make(z)); if (exact) { v.x = z.x; v.z = z.z; v.yaw = z.yaw; } else { v.to = { x: z.x, z: z.z, yaw: z.yaw }; v.age = 0; } v.speed = z.speed; if (v.st !== z.st || Math.abs(v.t - z.t) > .35) { if (v.st !== z.st) this.changed?.(v, z.st); v.st = z.st; v.t = z.t; } else if (exact) v.t = z.t; v.hp = exact ? z.hp / z.full : z.hp; }
    for (const id of [...this.map.keys()]) if (!seen.has(id)) this.map.delete(id); this.list = [...this.map.values()];
  }
  make(z) {
    const n = z.look, K = KINDS[z.kind], shirt = z.kind === 'heavy' ? [.34, .11, .02] : z.kind === 'runner' ? [[.20, .02, .03], [.03, .10, .17], [.13, .14, .02]][n % 3] : SHIRTS[n % SHIRTS.length];
    return { id: z.id, kind: z.kind, look: n, face: z.face, x: z.x, y: 0, z: z.z, yaw: z.yaw, size: K.size * (.96 + (n % 13) / 13 * .08), a: 0, b: 0, mix: 0, light: 1, colour: .55 + (n % 7) * .05, hurt: 0, solid: 0, dye: [...shirt, .92], legs: [...LEGS[(n >> 3) % LEGS.length], (n % 97) / 97], st: z.st, t: z.t, speed: z.speed, phase: (n % 31) / 31, clip: null, ease: 1, from: 0, hp: 1 };
  }
  get alive() { return this.list.filter((v) => v.st !== 'back' && v.st !== 'front'); }
  tick(dt) {
    for (const v of this.list) {
      if (v.to) { v.age += dt; v.t += dt; const k = 1 - Math.exp(-dt * 13), ahead = v.st === 'come' ? Math.min(v.age, .25) * v.speed : 0, x = v.to.x + Math.sin(v.to.yaw) * ahead, z = v.to.z + Math.cos(v.to.yaw) * ahead; if (Math.hypot(x - v.x, z - v.z) > 3) { v.x = x; v.z = z; } else { v.x += (x - v.x) * k; v.z += (z - v.z) * k; } v.yaw = near(v.yaw + near(v.to.yaw - v.yaw) * k); }
      this.pose(v, dt); v.hurt = Math.max(0, v.hurt - dt * 5); const down = v.st === 'back' || v.st === 'front', want = down && v.t > GONE - 1.3 ? clamp((GONE - v.t) / 1.3, 0, 1) : 1; v.solid = down ? want : Math.min(1, v.solid + dt * 2.5); const g = this.place.glow(v.x, v.z), l = clamp(1.35 + 1.7 * (g[0] * .35 + g[1] * .5 + g[2] * .15), 1.35, 3); v.light += (l - v.light) * (1 - Math.exp(-dt * 5));
    }
  }
  /** Which two rows of the written down movements are shown, and how much of each. */
  pose(v, dt) {
    const C = this.sets[v.face].clips, down = v.st === 'back' || v.st === 'front', name = v.st !== 'come' ? v.st : v.speed < .15 ? 'idle' : v.speed > 2.6 ? 'sprint' : v.speed > 2.1 ? 'run' : 'walk', c = C[name]; if (name !== v.clip) { v.from = v.clip ? (v.mix > .5 ? v.b : v.a) : c.from; v.ease = v.clip ? 0 : 1; v.clip = name; }
    let i; if (c.loop) { v.phase = (v.phase + (name === 'idle' ? dt / c.time : v.speed * dt / (c.far * v.size))) % 1; i = v.phase * c.n; } else i = clamp(v.t / TIMES[name], 0, 1) * (c.n - 1); const a = Math.min(c.n - 1, Math.floor(i)), b = c.loop ? (a + 1) % c.n : Math.min(c.n - 1, a + 1);
    if (v.ease < 1) { v.ease = Math.min(1, v.ease + dt / (down ? .10 : .16)); v.a = v.from; v.b = c.from + Math.min(c.n - 1, Math.round(i)) % c.n; v.mix = smooth(v.ease); } else { v.a = c.from + a; v.b = c.from + b; v.mix = i - a; }
  }
  /** Where a joint is in the world. */
  spot(v, name) {
    const j = SPOTS.indexOf(name); if (j < 0) return null; const s = this.sets[v.face].spots, w = SPOTS.length * 3, a = v.a * w + j * 3, b = v.b * w + j * 3, x = (s[a] + (s[b] - s[a]) * v.mix) * v.size, y = (s[a + 1] + (s[b + 1] - s[a + 1]) * v.mix) * v.size, z = (s[a + 2] + (s[b + 2] - s[a + 2]) * v.mix) * v.size, S = Math.sin(v.yaw), K = Math.cos(v.yaw); return V(v.x + K * x + S * z, v.y + y, v.z - S * x + K * z);
  }
  /** For the weapons: everybody who still stands. */
  bodies() { return this.alive.map((v) => (v.target ??= { at: V(), dead: v, spots: (n) => this.spot(v, n), yaw: () => v.yaw, hit: (n, part, dir, how, shove) => this.hit(v, n, part, dir, how, shove) })).map((t) => { t.at.set(t.dead.x, t.dead.y, t.dead.z); return t; }); }
  draw(camera, frustum) { this.crowd.draw(this.list, camera, frustum, 90); }
  dispose() { this.crowd.dispose(); this.map.clear(); this.list = []; }
}
