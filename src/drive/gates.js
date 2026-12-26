// Doors nobody gets in by: two at the back that swing open to the sides, and a second one on each side of a car with four doors. E opens them, and looking into the trunk with Tab opens the ones at the back. They shut again when you walk away or get in.
const GOES = 1.35, SIDE_GOES = .95, FAR = .80, LEFT_SHUT = 1 / 3, clamp = (v) => Math.min(1, Math.max(0, v)), soft = (t) => t * t * (3 - 2 * t);
/** How far each door at the back is on its way when v of the time has passed: the right one starts and ends the movement, because the left one lies behind it. */
export const halves = (v) => [v * 1.5 - .5, v * 1.5].map((t) => soft(clamp(t)));
/** A second door on the side, 'L' or 'R', when v of the time has passed. */
export const swing = (v) => soft(clamp(v));
export const SIDES = { L: 1, R: -1 };
/** Where the edge of such a door is, in the car's frame, seen from above: [x, z] of the hinge and of the free end. */
export function leaf(spec, id, v) { const { hinge: [x, z], long, open } = spec.hind, s = SIDES[id], a = open * swing(v); return [[s * x, z], [s * (x + long * Math.sin(a)), z - long * Math.cos(a)]]; }
/** Where somebody at a, b (the car's frame, from above) stands once the door has made room for them: out of the way it swings, and never in the door itself. */
export function room(spec, id, v, moving, [a, b], pad = .27) {
  const [[hx, hz], [ex, ez]] = leaf(spec, id, v), s = SIDES[id]; if (a * s < hx * s - .05) return [a, b];
  if (moving && b < hz + .05) { const dx = a - hx, dz = b - hz, far = Math.hypot(dx, dz), need = spec.hind.long + pad; if (far < need) { const k = far > .05 ? need / far : 0; return k ? [hx + dx * k, hz + dz * k] : [hx + s * need * .6, hz - need * .8]; } }
  const lx = ex - hx, lz = ez - hz, t = clamp(((a - hx) * lx + (b - hz) * lz) / (lx * lx + lz * lz)), px = hx + lx * t, pz = hz + lz * t, dx = a - px, dz = b - pz, far = Math.hypot(dx, dz); if (far >= pad) return [a, b]; const k = far > 1e-4 ? pad / far : 0; return k ? [px + dx * k, pz + dz * k] : [px, pz - pad];
}
export class Gates {
  constructor(drive) {
    this.d = drive; this.looked = null;
    drive.use.add({ at: () => this.near()?.at ?? null, r: 1.35, words: () => { const n = this.near(); if (!n || drive.play.mode) return null; const on = this.goal(n); if (n.id !== 'back') return on ? 'Close the rear door' : 'Open the rear door'; return on && !n.theirs ? null : on ? 'Close the back doors' : 'Open the back doors'; }, go: () => { const n = this.near(); if (n) this.set(n, !this.goal(n)); } });
  }
  /** Every car here with such doors: { car, view, theirs }. */
  cars() {
    const d = this.d, l = []; if (d.own) l.push({ car: d.car, view: d.own }); for (const e of d.parked ?? []) if (e.view && e.car) l.push({ car: e.car, view: e.view }); if (d.remote && !d.apart) l.push({ car: d.remote.car, view: d.remote.view, theirs: true });
    return l.filter((n) => (n.view.spec.gates || n.view.spec.hind) && !n.car.gone && !(n.car.lift > .05));
  }
  /** The same, one entry for each opening: id is 'back', 'L' or 'R'. */
  all() { return this.cars().flatMap((n) => [...(n.view.spec.gates ? ['back'] : []), ...(n.view.spec.hind ? ['L', 'R'] : [])].map((id) => ({ ...n, id }))); }
  goal(n) { return n.id === 'back' ? n.view.backTo : n.view.hindTo[n.id]; }
  aim(n, on) { if (n.id === 'back') n.view.backTo = on; else n.view.hindTo[n.id] = on; }
  spot(n) { const S = n.view.spec, h = S.hind, [x, z] = n.id === 'back' ? n.car.at(0, -S.half[1] - .55) : n.car.at(SIDES[n.id] * (S.half[0] + .42), h.hinge[1] - h.long - .02); return { x, y: this.d.map.height(x, z), z }; }
  near() { const d = this.d; if (d.state !== 'foot' || d.loading) return null; const p = d.walk.root.position; let best = null, least = 1.36; for (const n of this.all()) { if (Math.abs(n.car.speed) > .5) continue; const at = this.spot(n), far = Math.hypot(at.x - p.x, at.z - p.z); if (far < least) { least = far; best = { ...n, at }; } } return best; }
  /** Nobody is near it any more, neither this player nor the other one. */
  away(n) { const at = this.spot(n), d = this.d; return [d.walk.root.position, ...(d.remote && !d.apart ? [d.remote.root.position] : [])].every((p) => Math.hypot(at.x - p.x, at.z - p.z) > 3.8); }
  set(n, on) { if (n.theirs) this.d.net?.tellOther({ t: 'gates', on, id: n.id }); else this.aim(n, on ? 1 : 0); }
  /** The other player opens or shuts the doors of this player's car. */
  heard(m) { const { own, car } = this.d; if (typeof m.on !== 'boolean' || !own || Math.abs(car.speed) >= .6) return; const n = { view: own, id: m.id }; if (m.id === 'back' ? own.spec.gates : own.spec.hind && Object.hasOwn(SIDES, m.id)) this.aim(n, m.on ? 1 : 0); }
  /** The car a trunk belongs to, if it has such doors. */
  of(id) { return id?.startsWith('trunk-') ? this.cars().find((c) => !c.theirs && c.view.spec.gates && 'trunk-' + c.view.spec.id === id)?.view : undefined; }
  /** The trunk of a car is looked into (its id), or no longer (null). */
  peek(id) { if (this.looked) { this.looked.backTo = 0; this.looked = null; } const v = this.of(id); if (v && !v.backTo) { v.backTo = 1; this.looked = v; } }
  /** Somebody gets into this car or out of it, or sits in it: the doors on the sides would be in the way. */
  boarding(car) { const d = this.d, f = d.remote?.flags ?? {}; return (d.state !== 'foot' && car === d.hostCar) || (car === d.car && !d.apart && !!(f.aboard || f.busy)); }
  tick(dt) {
    const d = this.d, cam = d.stage.camera.position, sound = (car, name, much) => { const far = Math.hypot(car.x - cam.x, car.z - cam.z); if (far < 60) d.sound.once(name, undefined, much / (1 + (far / 9) ** 1.35)); };
    for (const n of this.all()) {
      const { car, view, theirs, id } = n, back = id === 'back', board = !back && this.boarding(car);
      if (theirs) this.aim(n, d.remote.flags[back ? 'back' : 'hind' + id] ? 1 : 0); else if (this.goal(n) && (Math.abs(car.speed) > .6 || (car === d.car && d.state === 'drive') || board || this.away(n))) this.aim(n, 0);
      const was = back ? view.back : view.hind[id], to = this.goal(n), step = dt / (back ? GOES : SIDE_GOES) * (board ? 1.9 : 1), v = to > was ? Math.min(1, was + step) : Math.max(0, was - step), moving = was !== to;
      if (moving) { if (back) view.gates(v); else view.rear(id, v); if (!was) sound(car, 'latch', 1); if (v < was) { if (back && was > LEFT_SHUT && v <= LEFT_SHUT) sound(car, 'door', .8); if (!v) sound(car, 'door', 1); } }
      if (d.state !== 'foot' || (!moving && (back || !v))) continue;
      // whoever stands in the way of the doors takes a step back
      const p = d.walk.root.position, dx = p.x - car.x, dz = p.z - car.z; if (Math.abs(p.y - car.y) > 1.6) continue; const s = Math.sin(car.yaw), k = Math.cos(car.yaw), along = dx * s + dz * k, side = dx * k - dz * s;
      if (back) { const least = -view.spec.half[1] - FAR; if (along < -view.spec.half[1] + .3 && along > least && Math.abs(side) < 1.1) { const go = Math.min(along - least, dt * 1.5); p.x -= s * go; p.z -= k * go; } }
      else { const [a, b] = room(view.spec, id, v, moving, [side, along]), ga = a - side, gb = b - along, far = Math.hypot(ga, gb); if (far > 1e-4) { const m = moving ? Math.min(1, dt * 1.9 / far) : 1; p.x += (ga * k + gb * s) * m; p.z += (gb * k - ga * s) * m; } }
    }
  }
}
