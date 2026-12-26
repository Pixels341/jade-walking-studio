// Going into the diner: walls and furniture you cannot walk through, sitting down, ordering, eating, the jukebox,
// and everything on the staff side that can be used. What the two players do here is told to each other in a few words.
import { personById } from '../people.js';
import * as THREE from 'three';
import { alignQuat, clamp, lerp } from '../math.js';
import { Diner, HALF, SPOT, edible, heading, toLocal, toWorld } from './diner.js';
import { Jukebox, SONGS } from './jukebox.js';
import { reach } from './seat.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = THREE.Quaternion, PI = Math.PI, ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const BOOTHS = [-2.13, -3.89, -5.65, -7.41, 3.90, 5.66, 7.42], HIP = .115;
/** Every place to sit. x, z: under the hips, a: the way you look, y: height of the seat, top: height of the table. */
export const SEATS = [...Array.from({ length: 12 }, (_, i) => { const x = -5.35 + .74 * i; return { stool: true, x, z: .02, a: PI, y: .80, top: 1.05, from: { x, z: .58, a: PI }, plate: [x, -.47], turn: 0 }; }),
  ...BOOTHS.flatMap((c) => [-1, 1].map((s) => ({ x: c + s * .625, z: 2.31, a: -s * PI / 2, y: .478, top: .75, from: { x: c + s * .62, z: 1.60, a: PI }, plate: [c + s * .165, 2.31], turn: s * PI / 2 })))];
export const MENU = [['meal', 'Burger and fries'], ['shake', 'Milkshake'], ['cola', 'Cola'], ['coffee', 'Coffee'], ['pie', 'Apple pie'], ['cherry', 'Cherry pie']], DRINKS = ['shake', 'cola', 'coffee'];
const BITES = { meal: 9, shake: 5, cola: 5, coffee: 4, pie: 5, cherry: 5 }, DOES = { meal: 'Take a bite', shake: 'Have a sip', cola: 'Have a sip', coffee: 'Have a sip', pie: 'Eat some pie', cherry: 'Eat some pie' };

/** What people on foot cannot walk through: x0, x1, z0, z1. */
const H = HALF.x, W = HALF.z, O = .16, WALLS = [[-H - O, -.53, W, W + O], [.53, H + O, W, W + O], [-H - O, H + O, -W - O, -W], [-H - O, -H, -W, W], [H, H + O, -W, W],
  [-6.36, 5.56, -1.04, -.40], [-H, 5.58, -W, -2.44], [-H, -1.27, 1.94, W], [3.04, H, 1.94, W], [1.62, 2.54, 2.46, W], [-1.12, -.74, 2.76, W], [7.78, 8.12, -2.87, -2.53], [6.40, 7.40, -W, -3.12], [.93, 1.06, W + O, 5.2], [-1.06, -.93, W + O, 5.2]];
const PAD = .22;
/** Tall things that the camera stays in front of: the jukebox, the fridge, the backs of the first booths. x from, x to, top, z from, z to. */
const TALL = [[1.55, 2.62, 1.62, 2.34, W], [-H, -7.35, 2.1, -W, -2.30], [2.98, 3.14, 1.16, 1.86, W], [-1.37, -1.21, 1.16, 1.86, W]];
/** Height of the steps in front of the door, going down from the floor. */
const step = (x, z) => (Math.abs(x) < 1.1 && z < 5.6 ? -clamp((z - 4.27) * .583, 0, .72) : -.72);
const inRoom = (l, by = 0) => Math.abs(l.x) < H + O + by && Math.abs(l.z) < W + O + by;

/** Things that can be used standing up. at: where the hand goes. */
const THINGS = [
  { id: 'songs', x: 2.08, z: 2.02, r: .95, at: [2.0, .80, 2.40], text: 'Choose a song' },
  { id: 'gum', x: -.93, z: 2.35, r: .60, at: [-.93, .81, 2.76], text: 'Get a gumball' }, { id: 'phone', x: 7.75, z: -2.32, r: .75, at: [8.26, 1.36, -2.32], text: 'Use the telephone' },
  { id: 'lamps', x: 1.36, z: 2.72, r: .62, at: [1.36, 1.20, 3.13], text: 'Lights' }, { id: 'bell', x: 4.05, z: .10, r: .55, at: [4.05, 1.09, -.42], text: 'Ring the bell' },
  { id: 'till', x: 4.92, z: -1.45, r: .60, at: [4.92, 1.24, -.95], text: 'Open the register' }, { id: 'coffee', x: -5.30, z: -2.02, r: .60, at: [-5.30, 1.22, -2.52], text: 'Pour a coffee', seat: 0, steam: [-5.30, 1.02, -2.62] },
  { id: 'shake', x: -3.95, z: -2.02, r: .62, at: [-3.95, 1.24, -2.62], text: 'Mix a milkshake', seat: 2 }, { id: 'cola', x: -3.02, z: -2.02, r: .48, at: [-3.02, 1.26, -2.60], text: 'Pour a cola', seat: 3 },
  { id: 'pie', x: -.94, z: -2.02, r: .70, at: [-.94, 1.20, -2.52], text: 'Cut a slice of pie', seat: 6 }, { id: 'meal', x: .70, z: -2.02, r: .85, at: [.68, 1.02, -2.50], text: 'Cook a burger', seat: 8, steam: [.70, .98, -2.75] },
];

/** One plate, glass or cup in front of a seat. */
class Dish {
  constructor(visit, kind, seat) {
    const D = visit.diner, s = SEATS[seat], drink = DRINKS.includes(kind); Object.assign(this, { visit, kind, seat, drink, left: BITES[kind], age: 0, full: BITES[kind] }); this.root = new THREE.Group(); const side = drink ? .215 : 0, c = Math.cos(s.a), n = Math.sin(s.a);
    // drinks stand to the right of the plate, as seen by the one who sits there
    this.root.position.set(s.plate[0] - c * side, -(s.plate[1] + n * side), s.top); this.root.rotation.z = s.turn; D.stand.add(this.root); this.cuts = null; this.things = {};
    const add = (name, own, x = 0, y = 0, z = 0, turn = 0) => { const from = D.nodes['food_' + name], g = own ? from.geometry.clone() : from.geometry, o = new THREE.Mesh(g, from.material); o.position.set(x, y, z); o.rotation.z = turn; o.receiveShadow = true; o.castShadow = true; o.name = name; this.root.add(o); this.things[name] = o; o.userData.home = [o.position.clone(), o.quaternion.clone()]; o.userData.own = own; return o; };
    if (kind === 'meal') { add('meal'); this.eat(add('burger', false, -.045, -.012, .0088)); add('fries', true); add('fry').visible = false; }
    else if (kind === 'coffee') { add('coffee', false, 0, 0, 0, .5); add('mug', true, 0, 0, .0065, -.35); }
    else if (drink) { const g = new THREE.Group(); g.userData.home = [V(), new Q()]; add(kind, true, 0, 0, 0, PI + .5); add(kind + '_glass', false, 0, 0, 0, PI + .5); for (const o of [...this.root.children]) g.add(o); this.root.add(g); this.things.glass = g; }
    else { this.eat(add(kind, false, 0, 0, 0, PI / 2), ['crust', 'apple', 'cherry', 'cream']); add('fork', false, .125, -.05, .002, -1.75); }
  }
  eat(o, only) { this.cuts = null; o.material = o.material.map((m) => { const n = m.name.slice(6); if (only && !only.includes(n)) return m; const c = edible(this.visit.diner.fresh(n)); if (this.cuts) c.userData.uniforms.uCuts = this.cuts; else this.cuts = c.userData.uniforms.uCuts; return c; }); }
  /** What the next bite is taken of. */
  get part() { if (this.kind !== 'meal') return this.kind; return (this.full - this.left) % 3 === 2 ? 'fries' : 'burger'; }
  /** One bite or sip less. */
  less() {
    const n = this.full - this.left, part = this.part; this.left = Math.max(0, this.left - 1);
    if (part === 'burger') { const k = n - Math.floor(n / 3), list = [[0, -.064, .045, .032], [-.036, -.046, .045, .030], [.036, -.046, .045, .030], [0, -.036, .045, .036], [-.034, -.012, .045, .038]]; if (list[k]) this.cuts.value[k].set(...list[k]); else this.things.burger.visible = false; }
    else if (part === 'fries') { const g = this.things.fries.geometry, all = g.index.count, k = Math.floor(n / 3) + 1; g.setDrawRange(0, k > 2 ? Math.floor(all * .10 / 36) * 36 : Math.floor(all * (1 - k * .34) / 36) * 36); }
    else if (this.kind === 'pie' || this.kind === 'cherry') { const r = [.056, .078, .100, .122][n]; if (r) this.cuts.value[0].set(-.092, 0, .03, r); else this.cuts.value[0].set(0, 0, .06, .115); }
    else this.level(this.left / this.full);
  }
  /** Lowers what is in the glass or cup. */
  level(f) {
    const o = this.things[this.kind === 'coffee' ? 'mug' : this.kind], g = o.geometry, P = g.attributes.position, was = (o.userData.full ??= P.array.slice()), names = this.visit.diner.head.nodes.find((d) => d.name === 'food_' + o.name).groups.map((x) => x[0]), liquid = names.indexOf({ shake: 'pink', cola: 'cola', coffee: 'coffee' }[this.kind]);
    const each = (k, fn) => { const G = g.groups[k], seen = new Set(); for (let i = G.start; i < G.start + G.count; i++) { const v = g.index.array[i]; if (!seen.has(v)) { seen.add(v); fn(v); } } }, inner = this.kind === 'coffee' ? (z) => .0325 + (z - .014) * .088 : this.kind === 'cola' ? (z) => (z < .04 ? .0255 + (z - .011) * .035 : z < .09 ? .0265 + (z - .04) * .07 : .030 + (z - .09) * .086) : (z) => (z < .058 ? Math.max(.001, (z - .044) * 1.68) : z < .11 ? .0235 + (z - .058) * .115 : .0295 + (z - .11) * .13);
    const top = { shake: .176, cola: .125, coffee: .068 }[this.kind], low = { shake: .048, cola: .013, coffee: .016 }[this.kind], z = lerp(low, top, f); each(liquid, (v) => { const h = was[v * 3 + 2]; if (h > z || this.kind === 'coffee') { const r = Math.hypot(was[v * 3], was[v * 3 + 1]), k = r > 1e-4 ? Math.min(1, inner(z) / inner(Math.max(h, z))) : 1; P.setXYZ(v, was[v * 3] * k, was[v * 3 + 1] * k, Math.min(h, z)); } });
    if (this.kind === 'cola') each(names.indexOf('ware'), (v) => P.setZ(v, was[v * 3 + 2] - (top - Math.max(z, .024)))); if (this.kind === 'shake') for (const n of ['cream', 'cherry', 'pickle']) { const k = names.indexOf(n); if (k >= 0) each(k, (v) => { const s = f > .7 ? .75 : 0; P.setXYZ(v, was[v * 3] * s, was[v * 3 + 1] * s, s ? was[v * 3 + 2] - .012 : z - .002); }); } P.needsUpdate = true;
  }
  /** What the hand takes to the mouth now. */
  get moved() { const T = this.things; return this.kind === 'meal' ? (this.part === 'burger' ? T.burger : T.fry) : this.kind === 'coffee' ? T.mug : this.drink ? T.glass : T.fork; }
  home(o) { this.root.add(o); o.position.copy(o.userData.home[0]); o.quaternion.copy(o.userData.home[1]); o.scale.setScalar(1); }
  clear() { this.root.removeFromParent(); for (const o of Object.values(this.things)) { if (o.userData.own) o.geometry.dispose(); o.removeFromParent(); } if (this.cuts) for (const m of [this.things.burger ?? this.things[this.kind]].flatMap((o) => o.material)) if (m.userData.key === 'eaten') m.dispose(); }
}

/** Somebody eating: takes the thing up with the hand and brings it back. Works for you and for the other player. */
const TIMES = { grab: .54, up: 1.12, bite: 1.32, down: 1.62, put: 2.16, end: 2.62 };
class Bite {
  constructor(dish, hand) { this.dish = dish; this.hand = hand; this.t = 0; this.o = dish.moved; this.part = dish.part; if (this.part === 'fries') { this.o.position.set(.055, .035, .040); this.o.quaternion.setFromAxisAngle(V(0, 0, 1), 1.2); this.o.userData.home = [this.o.position.clone(), this.o.quaternion.clone()]; } }
  update(dt, sound) {
    const was = this.t, t = this.t = was + dt, o = this.o, bone = this.hand(), past = (a) => was < a && t >= a; if (past(TIMES.grab)) { o.visible = true; o.updateMatrixWorld(true); bone.updateWorldMatrix(true, false); this.rel = bone.matrixWorld.clone().invert().multiply(o.matrixWorld); this.held = true; if (this.dish.drink) sound('clink', .5); }
    if (past(TIMES.bite)) { sound(this.dish.drink ? (this.dish.left < 2 && this.dish.kind !== 'coffee' ? 'slurp' : 'sip') : 'bite'); this.dish.less(); if (this.part === 'fries') o.visible = false; } if (past(TIMES.put)) { this.held = false; this.dish.home(o); if (this.part === 'fries') o.visible = false; if (this.dish.drink) sound('clink', .7); }
    if (this.held) { bone.updateWorldMatrix(true, false); const M = bone.matrixWorld.clone().multiply(this.rel).premultiply(this.dish.root.matrixWorld.clone().invert()); M.decompose(o.position, o.quaternion, o.scale); } return t < TIMES.end;
  }
  stop() { if (this.held) this.dish.home(this.o); if (this.part === 'fries') this.o.visible = false; }
}

export class Visit {
  constructor(drive) {
    this.drive = drive; this.dishes = []; this.orders = []; this.bites = []; this.song = -1; this.seat = -1; this.theirs = -1; this.lean = 0; this.steam = [];
    this.bar = document.createElement('div'); this.bar.id = 'diner-bar'; this.bar.className = 'ui hidden'; document.body.append(this.bar); this.bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { b.blur(); this.key(b.dataset.key); } });
  }
  /** The building is there in this time, and it is ready. */
  get here() { return !!this.diner?.ready && this.diner.root.visible; }
  get local() { return toLocal(this.drive.walk.root.position, here); }
  get dining() { return this.here && inRoom(this.local) && this.local.y > -.4; }
  /** Under some roof: in the diner, or in the brick house. */
  get inside() { return this.dining || !!this.stay?.inside || !!this.drive.venues?.here; }
  async prepare() { if (!this.diner) { this.diner = new Diner(this.drive.stage.renderer); this.drive.world.root.add(this.diner.root); this.diner.root.visible = false; } await this.diner.load(); if (!this.plate) { const g = new THREE.BoxGeometry(.075, .006, .115), h = new THREE.BoxGeometry(.012, .022, .026); this.plate = new THREE.Mesh(g, this.diner.material('chrome', 'free')); this.plate.position.set(1.36, -W + .004, 1.20); this.lever = new THREE.Mesh(h, this.diner.material('china', 'free')); this.lever.position.set(1.36, -W + .012, 1.20); this.lever.name = 'light switch'; this.diner.stand.add(this.plate, this.lever); this.puffs(); } }
  /** The world is now another one. */
  moved(era) { const on = !!era?.diner; this.drive.act?.leave(true); if (this.seat >= 0) this.leave(true); this.tidy(); if (this.diner) this.diner.root.visible = on; this.song = -1; this.anchor = null; if (this.dressed) { this.diner.dress(this.wore?.vrm.scene, false); this.dressed = false; } if (on && !this.diner?.ready) this.prepare().then(() => { this.diner.root.visible = !!this.drive.world.eras.get(this.drive.world.era)?.diner; }).catch((e) => { console.error(e); this.drive.toast('Could not open the diner. Keep the assets folder beside this page.', 'error', 6000); }); }
  tidy() { for (const b of this.bites) b.stop(); this.bites = []; for (const d of this.dishes) d.clear(); this.dishes = []; this.orders = []; this.stage = null; }

  // ---------------------------------------------------------------- walking
  /** Keeps somebody on foot out of the walls. Returns the height of the floor there, or null away from the building. */
  /** For the camera: true if p is behind a wall of the diner, seen from somebody at `from`. */
  shuts(p, from) { if (!this.here) return false; const a = toLocal(p, V()), b = toLocal(from, V()), in_ = (l, m) => Math.abs(l.x) < H + m && Math.abs(l.z) < W + m; return in_(b, 0) ? !in_(a, -.10) || a.y > 2.62 : in_(a, O + .1) && a.y < 4.2; }
  floor(p, pad = PAD) {
    const up = this.drive?.map.level?.(p) ?? null; if (up !== null) return up; if (!this.here) return null; const l = toLocal(p, here); if (Math.abs(l.x) > H + 2 || Math.abs(l.z) > 7 || l.y < -3 || l.y > 2.5) return null;
    for (let n = 0; n < 3; n++) { let hit = false; const push = (x0, x1, z0, z1) => { const x = clamp(l.x, x0, x1), z = clamp(l.z, z0, z1), dx = l.x - x, dz = l.z - z, d = Math.hypot(dx, dz); if (d >= pad - 1e-5) return; hit = true; if (d > 1e-5) { l.x = x + dx / d * pad; l.z = z + dz / d * pad; } else { const s = [[l.x - x0, -1, 0], [x1 - l.x, 1, 0], [l.z - z0, 0, -1], [z1 - l.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; if (s[1]) l.x = s[1] < 0 ? x0 - pad : x1 + pad; else l.z = s[2] < 0 ? z0 - pad : z1 + pad; } }; for (const w of WALLS) push(...w); if (hit && !n && Math.abs(l.x) > .2 && Math.abs(l.x) < 1.0 && Math.abs(Math.abs(l.z - W - O / 2) - pad - O / 2) < .06) l.x -= Math.sign(l.x) * .013; /* beside the door: slide into it */ if (this.diner.open > .4) push(-.55, -.50, 2.25, W); else push(-.55, .55, W + .04, W + .10); for (const s of SEATS) if (s.stool) { const dx = l.x - s.x, dz = l.z, d = Math.hypot(dx, dz), r = .19 + pad * .75; if (d < r) { hit = true; l.x = s.x + dx / (d || 1) * r; l.z = dz / (d || 1) * r; } } if (!hit) break; }
    const y = l.y; toWorld(l.x, y, l.z, p); if (inRoom(l) || (Math.abs(l.x) < 1.1 && l.z > 0 && l.z < 5.5)) return SPOT.floor + (inRoom(l) ? 0 : step(l.x, l.z)); return null;
  }
  /** E opens and closes the door. It falls shut after a while, but never onto somebody. */
  get doorway() { return toWorld(0, 0, W, V()); }
  swing2(on = !(this.ajar > 0), tell = true) { this.ajar = on ? 7 : 0; if (tell) this.tell({ do: 'door', on }); }
  /** Somebody stands in the doorway. */
  wanted() { const L = [this.drive.walk.root.position, ...(this.drive.remote && !this.drive.apart ? [this.drive.remote.root.position] : [])]; return L.some((p) => { const l = toLocal(p, there); return Math.abs(l.x) < .62 && l.z > W - .45 && l.z < W + .60 && l.y > -.6 && l.y < 1; }); }

  // ---------------------------------------------------------------- sitting
  free(i) { return i !== this.seat && i !== this.theirs; }
  /** What E does here: a seat or a thing to use, the nearest one in front of you. */
  near() {
    if (this.here) { const l = toLocal(this.drive.walk.root.position, there); if (Math.abs(l.x) < 1.1 && l.z > W - 1.15 && l.z < W + 1.5) return { id: 'door', door: true }; } if (!this.dining) return null; const l = this.local, a = this.drive.walk.root.rotation.y - PI / 2, fx = Math.sin(a), fz = Math.cos(a); let best = null, score = 9; const see = (x, z, r, what) => { const dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, dz); if (d > r) return; const s = d - .35 * (dx * fx + dz * fz) / (d || 1); if (s < score) { score = s; best = what; } };
    SEATS.forEach((s, i) => { if (this.free(i) && l.z > -.35) see(s.stool ? s.x : s.from.x, s.stool ? .30 : 1.95, .95, { seat: i }); }); for (const t of THINGS) see(t.x, t.z, t.r, t); return best;
  }
  sit(i) {
    const d = this.drive, s = SEATS[i], r = d.walk.root, was = this.middle(); this.seat = i; d.walk.auto = null; d.walk.held.clear(); d.hold(s.stool ? .75 : 1.05); r.position.copy(toWorld(s.x, s.y + HIP - .5, s.z)); r.rotation.set(0, heading(s.a), 0); r.updateMatrixWorld(true); d.state = 'seat'; this.lean = 0; this.sound('sit'); this.tell({ do: 'sit', seat: i }); this.glide(was); this.swing = s.stool ? null : { t: 0, to: V(Math.sin(s.a) * .72, .30, -.80).normalize() }; d.refresh();
  }
  leave(quick = false) {
    const d = this.drive, s = SEATS[this.seat], r = d.walk.root, was = this.middle(); if (!s) return; for (const b of this.bites.filter((b) => b.mine)) b.stop(); this.bites = this.bites.filter((b) => !b.mine); if (!quick) d.hold(s.stool ? .70 : .95); const at = this.seat; this.seat = -1; d.walk.reset(); r.position.copy(toWorld(s.from.x, 0, s.from.z)); r.rotation.set(0, heading(s.from.a), 0); r.updateMatrixWorld(true); if (d.state === 'seat') d.state = 'foot'; if (!quick) this.glide(was); this.songs = false; this.tell({ do: 'stand', seat: at }); for (const x of this.dishes.filter((x) => x.seat === at && !x.left)) this.take(x); d.refresh();
  }
  take(dish) { dish.clear(); this.dishes = this.dishes.filter((d) => d !== dish); }
  /** One frame on a seat. */
  sitting(dt, body, status, live) {
    const d = this.drive, s = SEATS[this.seat], walk = d.walk; if (walk.held.size && !this.bites.some((b) => b.mine)) { walk.held.clear(); this.leave(); return 'Standing up'; } walk.stance.advance(dt, status, { weight: 0, run: 0 }); const breath = Math.sin(walk.stance.breathPhase), t = walk.stance.t ?? 0, bite = this.bites.find((b) => b.mine), rise = s.y + HIP - .5, top = s.top - rise, k = bite ? ease((bite.t - TIMES.grab) / (TIMES.up - TIMES.grab)) * (1 - ease((bite.t - TIMES.down) / (TIMES.put - TIMES.down))) : 0;
    const near = bite ? ease(bite.t / .42) * (1 - ease((bite.t - TIMES.put) / (TIMES.end - TIMES.put))) * (1 - .62 * k) : 0;       // bends over the plate to take something
    this.lean += ((bite ? 1 : 0) - this.lean) * (1 - Math.exp(-dt * 4)); const gx = (walk.stance.yaw ?? 0) * .9, gy = (walk.stance.pitch ?? 0) * .5, L = this.lean, sway = .010 * Math.sin(t * .6), look = .22 * Math.sin(t * .31) * Math.max(0, Math.sin(t * .13)) * (1 - L), seat = d.seat;
    seat.car = { hip: V(0, .5, 0), spots: this.reaches(bite, top, k) }; const F = s.stool ? [[.105, -.085, .235, .05, .10], [-.105, -.085, .235, .05, -.10]] : [[.115, .102 - rise, .20, 0, .10], [-.115, .102 - rise, .235, 0, -.08]];
    seat.solve({ hips: [0, .5 + .0015 * breath, 0], pelvis: [-.10 + .05 * L + .10 * near, look * .06, 0], torso: [.045 + .10 * L + .24 * near - .014 * breath, look * .25, sway], neck: [.02 + gy * .4, look * .6 + gx * .5, sway], head: [.03 + gy + .10 * L * (1 - k) - .10 * near, look + gx, -sway], left: F[0], right: F[1], hands: [['spot', 'spot', 1], ['spot', 'spot', 1]], turn: 0, door: 0, breath }, body.deltas, body.offset, live && (status.face || status.body)); d.ease(dt, body); return bite ? (bite.dish.drink ? 'Drinking' : 'Eating') : 'Sitting';
  }
  /** Where both hands are: on the table, or on the way to the food and the mouth. Everything in the frame of the seat. */
  reaches(bite, top, k) {
    const s = SEATS[this.seat], full = this.dishes.some((x) => x.seat === this.seat), away = this.away = (this.away ?? 0) + ((full ? 1 : 0) - (this.away ?? 0)) * .08, rest = [1, -1].map((g) => ({ p: V(g * (.145 + .01 * away), top + .030, .405 - .085 * away), along: V(-g * .62, .04, .78).normalize(), thumb: V(-g * .78, .10, -.62).normalize(), curl: .24 })); if (!bite) return rest;
    const root = this.drive.walk.root, dish = bite.dish, back = root.matrixWorld.clone().invert(), mouth = this.mouth(), o = bite.o, from = dish.root.localToWorld(o.userData.home[0].clone()).applyMatrix4(back), on = ease(bite.t / .38), off = ease((bite.t - TIMES.put) / (TIMES.end - TIMES.put)), hold = on * (1 - off), out = rest.map((r) => ({ ...r }));
    // i: which hand. p: where it takes hold. tip: the part that has to reach the mouth, seen from there. turn: how the hand turns on the way up
    const go = (i, p, tip, along, thumb, curl, tilt = 0, yaw = 0, gap = V(), pull = V()) => { const r = rest[i], end = new Q().setFromAxisAngle(V(0, 1, 0), yaw).multiply(new Q().setFromAxisAngle(V(1, 0, 0), tilt)), q = new Q().slerp(end, k), up = mouth.clone().add(gap).sub(tip.clone().applyQuaternion(end)).add(pull), h = out[i]; h.p = p.clone().lerp(up, k); h.p.y += .04 * Math.sin(PI * k); if (bite.t < TIMES.grab) h.p.y += .05 * Math.sin(PI * on); h.p = r.p.clone().lerp(h.p, hold); h.along = r.along.clone().lerp(along.clone().applyQuaternion(q), hold).normalize(); h.thumb = r.thumb.clone().lerp(thumb.clone().applyQuaternion(q), hold).normalize(); h.curl = lerp(r.curl, curl, hold); };
    const round = (r, side, along) => V(0, 1, 0).cross(along).multiplyScalar(-side * (r - .0155));      // a thicker thing keeps the palm further away
    if (bite.part === 'burger') { const c = from.clone().add(V(0, .045, 0)), eaten = dish.full - dish.left; for (const [i, g] of [[0, 1], [1, -1]]) { const w = V(g * .036, 0, -.004); go(i, c.clone().add(w), V(-g * .036, -.004, -.044 + .007 * eaten), V(-g * .50, .30, .81).normalize(), V(-g * .20, .82, -.42).normalize(), .50, -.42, 0, V(0, 0, .004)); } }
    else if (bite.part === 'fries') { const a = V(.38, -.45, .80).normalize(), w = a.clone().multiplyScalar(-.075).add(V(0, .012, 0)); go(1, from.clone().add(w), a.clone().multiplyScalar(.095), a, V(.80, .45, -.05).normalize(), .74, -.45, 1.75, V(0, -.004, .004)); }
    else if (dish.drink) { const a = V(.72, .02, .69).normalize(), cup = dish.kind === 'coffee', h = cup ? .046 : dish.kind === 'shake' ? .098 : .072, w = round(cup ? .043 : .033, -1, a).add(V(0, h, 0)), tip = (cup ? V(0, .080, -.040) : this.straw(dish, back, from)).sub(w); go(1, from.clone().add(w), tip, a, V(0, 1, 0), .60, cup ? -.62 + .10 * dish.left : 0, 0, cup ? V(0, -.006, .004) : V(0, 0, .004)); }
    else { const w = V(-.030, .018, -.095); go(1, from.clone().add(w), w.clone().negate(), V(.62, -.22, .75).normalize(), V(.45, .78, -.40).normalize(), .66, .10, 1.85, V(0, -.002, -.004)); }
    return out;
  }
  /** From the foot of the glass to the end of its straw. */
  straw(dish, back, from) { const tip = dish.kind === 'shake' ? V(.040, .030, .290) : V(.022, -.012, .225), o = dish.things[dish.kind]; const w = tip.applyQuaternion(o.quaternion); const p = dish.root.localToWorld(dish.things.glass.userData.home[0].clone().add(w)).applyMatrix4(back); return p.sub(from); }
  mouth() { const a = this.drive.stage.avatar, h = a.bones.get('head').node, eye = a.vrm.humanoid.getNormalizedBoneNode('leftEye')?.position, [y, z] = personById(a.person)?.mouth ?? (eye ? [eye.y - .066, eye.z + .022] : [.04, .11]); h.updateWorldMatrix(true, false); return V(0, y, z).applyMatrix4(h.matrixWorld).applyMatrix4(this.drive.walk.root.matrixWorld.clone().invert()); }

  // ---------------------------------------------------------------- keys, words on the screen
  /** E. True when it did something here. */
  use() { const act = this.drive.act; if (act) return act.key('e'); if (this.drive.state === 'seat') { this.leave(); return true; } const n = this.near(); if (!n) { if (!this.dining) return false; this.drive.toast('Walk up to a stool, a booth, a machine or the door and press E.', 'info', 4500); return true; } if (n.door) this.swing2(); else if (n.seat !== undefined && n.id === undefined) this.sit(n.seat); else this.touch(n); return true; }
  /** Numbers, Space and 0. Returns true when they mean something here. */
  key(k) {
    if (this.drive.act) return this.drive.act.key(k);
    if (k === 'e') return this.use(); if (this.songs) { if (/^[1-6]$/.test(k)) { this.choose(Number(k) - 1); return true; } if (k === '0') { this.choose(-1); return true; } if (k === 'back') { this.songs = false; this.shown = null; return true; } }
    if (this.drive.state !== 'seat') return false; if (k === '0') { this.songs = !this.songs; return true; } if (/^[1-6]$/.test(k)) { this.order(this.seat, MENU[k - 1][0]); return true; } if (k === ' ') return this.taste(); return false;
  }
  words() {
    const d = this.drive, b = (key, name, text) => `<button data-key="${key}"><kbd>${name}</kbd> ${text}</button>`; if (d.act) return d.act.words(); if (!this.here || !['foot', 'seat'].includes(d.state) || d.loading) return '';
    if (this.songs) return `<span>Jukebox</span>${SONGS.map((s, i) => b(i + 1, i + 1, s.name).replace('<button', i === this.song ? '<button class="active"' : '<button')).join('')}${b(0, 0, 'Off')}${b('back', '&larr;', 'Back')}`;
    if (d.state === 'seat') { const dish = this.mine(), wait = this.orders.some((o) => o.seat === this.seat); return `${dish ? b(' ', 'Space', DOES[dish.kind]) : ''}<span>${wait ? 'Your order is on its way' : dish ? 'Order more' : 'Order'}</span>${MENU.map(([, n], i) => b(i + 1, i + 1, n)).join('')}${b(0, 0, 'Music')}${b('e', 'E', 'Stand up')}`; }
    const n = this.near(); if (!n) return ''; if (n.door) return b('e', 'E', this.ajar > 0 ? 'Close the door' : 'Open the door'); if (n.id === undefined) return b('e', 'E', n.seat < 12 ? 'Sit at the counter' : 'Sit down'); return b('e', 'E', n.id === 'lamps' ? `Lights ${this.diner.lamps ? 'off' : 'on'}` : n.text);
  }
  show() { const w = this.words(); if (w !== this.shown) { this.shown = w; this.bar.innerHTML = w; this.bar.classList.toggle('hidden', !w); } }

  // ---------------------------------------------------------------- food
  mine() { const L = this.dishes.filter((x) => x.seat === this.seat && x.left > 0); return L.length > 1 ? L[(this.turn ?? 0) % L.length] : L[0]; }
  order(seat, kind, tell = true, wait = 3.4) {
    const drink = DRINKS.includes(kind); if (this.orders.some((o) => o.seat === seat && DRINKS.includes(o.kind) === drink)) return; if (tell) this.tell({ do: 'order', seat, kind, wait }); this.orders.push({ seat, kind, t: wait }); this.sound('click', .7, seat);
  }
  arrive({ seat, kind }) { const drink = DRINKS.includes(kind), old = this.dishes.find((x) => x.seat === seat && x.drink === drink); if (old) { const b = this.bites.find((x) => x.dish === old); if (b) { b.stop(); this.bites = this.bites.filter((x) => x !== b); } this.take(old); } this.dishes.push(new Dish(this, kind, seat)); this.sound('ding', .8, seat); this.sound('clink', 1, seat); }
  taste() { if (this.bites.some((b) => b.mine)) return true; const dish = this.mine(); if (!dish || this.drive.old) return true; this.tell({ do: 'bite', seat: this.seat, drink: dish.drink }); this.turn = (this.turn ?? 0) + 1; this.start(dish, true); return true; }
  start(dish, mine) { const a = this.drive.stage.avatar, r = this.drive.remote, hand = mine ? () => a.vrm.humanoid.getRawBoneNode('rightHand') : () => r.body.limbs.find((l) => l?.name === 'rightHand').raw; const b = new Bite(dish, hand); b.mine = mine; this.bites.push(b); }

  // ---------------------------------------------------------------- things to use
  touch(thing, tell = true) {
    if (thing.id === 'songs') { this.songs = !this.songs; this.arm(thing); return; } if (tell && this.busy?.[thing.id] > 0) return; (this.busy ??= {})[thing.id] = { coffee: 3, shake: 3.4, cola: 3, meal: 4, pie: 1.6, phone: 4, gum: 1.2 }[thing.id] ?? .4; if (tell) { this.arm(thing); this.tell({ do: 'use', id: thing.id, on: thing.id === 'lamps' ? !this.diner.lamps : undefined }); }
    const at = [thing.at[0], thing.at[2]]; this.sound({ gum: 'gum', phone: 'dial', lamps: 'click', bell: 'ding', till: 'till', coffee: 'pour', shake: 'mixer', cola: 'fizz', pie: 'clink', meal: 'sizzle' }[thing.id], 1, at);
    if (thing.id === 'lamps') { this.diner.lamps = !this.diner.lamps; this.lever.rotation.x = this.diner.lamps ? .45 : -.45; } if (thing.steam) this.steam.push({ at: thing.steam, t: thing.id === 'meal' ? 4 : 2.6 });
    if (thing.seat !== undefined) { this.orders = this.orders.filter((o) => !(o.seat === thing.seat && DRINKS.includes(o.kind) === DRINKS.includes(thing.id))); this.orders.push({ seat: thing.seat, kind: thing.id, t: this.busy[thing.id] }); if (tell) this.drive.toast(`${{ coffee: 'Coffee', shake: 'A milkshake', cola: 'A cola', pie: 'Apple pie', meal: 'A burger with fries' }[thing.id]} is coming to the stool across the counter. Sit there to have it.`, 'info', 4500); }
    if (thing.id === 'gum' && tell) this.drive.toast(`You got a ${['red', 'yellow', 'blue', 'white', 'pink'][Math.floor(Math.random() * 5)]} gumball.`, 'info', 2500); if (thing.id === 'phone' && tell) this.drive.toast('It rings, but nobody answers.', 'info', 3500);
  }
  choose(n, tell = true) { this.song = n; this.sound('latch', .5, [2.08, 2.5]); if (tell) { this.tell({ do: 'song', n }); this.songs = false; if (n >= 0) this.drive.toast(`Now playing: ${SONGS[n].name}`, 'info', 3000); } }
  /** The right hand goes to a thing and back while standing. */
  arm(thing) { this.hand = { p: toWorld(...thing.at), t: 0 }; }
  arms(dt, body) {
    const h = this.hand; if (!h) return; h.t += dt; const k = ease(h.t / .32) * (1 - ease((h.t - .62) / .42)); if (h.t > 1.1) { this.hand = null; return; } const d = this.drive, a = d.stage.avatar, r = d.walk.root, D = body.deltas, R = (n) => a.restPos(n), chain = ['hips', 'spine', 'chest', 'upperChest', 'rightShoulder', 'rightUpperArm'].filter((n) => R(n)); r.updateMatrixWorld(true);
    const want = h.p.clone().sub(r.position), yaw = Math.atan2(want.x, want.z), turn = Math.atan2(Math.sin(yaw - r.rotation.y), Math.cos(yaw - r.rotation.y)); if (h.t < .4) r.rotation.y += turn * (1 - Math.exp(-dt * 9)); r.updateMatrixWorld(true); let p = R('hips').clone().add(body.offset), q = new Q(); for (let i = 0; i < chain.length; i++) { if (i) p.add(R(chain[i]).clone().sub(R(chain[i - 1])).applyQuaternion(q)); q = D[chain[i]] ?? q; } const last = D[chain.at(-2)] ?? new Q();
    const A = R('rightLowerArm').clone().sub(R('rightUpperArm')), B = R('rightHand').clone().sub(R('rightLowerArm')), to = h.p.clone().applyMatrix4(r.matrixWorld.clone().invert()), dir = to.clone().sub(p).normalize(); to.addScaledVector(dir, -.13); const [u, l] = reach(p, to, A.length(), B.length(), V(-.62, -1, -.12)), mixTo = (n, rest, way) => { const now = D[n] ?? last.clone(), aim = now.clone(); const v = rest.clone().normalize().applyQuaternion(now); aim.premultiply(new Q().setFromUnitVectors(v, way)); D[n] = now.clone().slerp(aim, k); };
    mixTo('rightUpperArm', A, u); mixTo('rightLowerArm', B, l); const g = d.seat?.hands?.[1]; if (g) D.rightHand = (D.rightHand ?? D.rightLowerArm).clone().slerp(alignQuat(g.along, g.across, dir.clone().setY(dir.y * .4).normalize(), V(.55, .8, 0)), k);
  }
  puffs() { const g = new THREE.BufferGeometry(); this.cloud = Array.from({ length: 40 }, () => ({ t: 9, p: V(), v: V() })); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(120), 3)); g.setAttribute('age', new THREE.BufferAttribute(new Float32Array(40).fill(1), 1)); this.fog = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { size: { value: 900 }, light: { value: .5 } }, vertexShader: 'attribute float age; varying float a; uniform float size; void main(){ a = age; vec4 p = modelViewMatrix * vec4( position, 1. ); gl_Position = projectionMatrix * p; gl_PointSize = age >= 1. ? 0. : size * ( .05 + .16 * age ) / - p.z; }', fragmentShader: 'varying float a; uniform float light; void main(){ float r = length( gl_PointCoord - .5 ) * 2.; float k = smoothstep( 1., 0., r ) * .16 * ( 1. - a ) * smoothstep( 0., .12, a ); gl_FragColor = vec4( vec3( light ), k ); }' })); this.fog.frustumCulled = false; this.drive.world.root.add(this.fog); }
  fogs(dt) {
    this.steam = this.steam.filter((s) => (s.t -= dt) > 0); const list = this.steam.map((s) => s.at); for (const x of this.dishes) if (x.kind === 'coffee' && x.left > 0 && x.age < 90 && Math.random() < dt * 3) { const p = toLocal(x.things.mug.getWorldPosition(V())); list.push([p.x, p.y + .07, p.z, 1]); } for (const [x, y, z, few] of list) if (few || Math.random() < dt * 16) { const c = this.cloud.find((q) => q.t >= 1); if (c) { c.t = 0; const s = few ? .010 : .10; toWorld(x + (Math.random() - .5) * s * 2, y, z + (Math.random() - .5) * s, c.p); c.v.set((Math.random() - .5) * .05, few ? .10 : .34, (Math.random() - .5) * .05); c.small = few; } }
    const P = this.fog.geometry.attributes; this.cloud.forEach((c, i) => { if (c.t < 1) { c.t += dt / (c.small ? 1.5 : 1.9); c.p.addScaledVector(c.v, dt); } P.position.setXYZ(i, c.p.x, c.p.y, c.p.z); P.age.setX(i, Math.min(1, c.t)); }); P.position.needsUpdate = P.age.needsUpdate = true; this.fog.material.uniforms.size.value = this.drive.stage.renderer.domElement.height; this.fog.material.uniforms.light.value = .25 + .6 * this.diner.power; this.fog.visible = this.diner.root.visible;
  }
  /** A sound at a place in here: a seat number, [x, z], or where you are. */
  sound(name, power = 1, where) { const s = this.drive.sound; if (!s.ctx || !name) return; const p = where === undefined ? this.drive.walk.root.position : Array.isArray(where) ? toWorld(where[0], 1.2, where[1], V()) : toWorld(SEATS[where].x, 1, SEATS[where].z, V()), c = this.drive.stage.camera.position; s.once(name, undefined, power / (1 + (p.distanceTo(c) / 4.5) ** 1.3) * (inRoom(toLocal(c, there)) ? 1 : .3)); }

  // ---------------------------------------------------------------- every frame
  update(dt) {
    const d = this.drive, D = this.diner; if (!D) return; if (!this.here) { this.show(); this.blend = 0; if (this.box) this.music(true); return; } const cam = d.stage.camera, remote = d.remote && !d.apart ? d.remote : null, a = d.stage.avatar, on = this.dining && !d.inCar;
    for (const o of [...this.orders]) if ((o.t -= dt) <= 0) { this.orders.splice(this.orders.indexOf(o), 1); this.arrive(o); } for (const k in this.busy ?? {}) this.busy[k] -= dt; for (const x of this.dishes) x.age += dt;
    this.ajar = Math.max(0, (this.ajar ?? 0) - dt); const want = this.ajar > 0 || (D.open > .4 && this.wanted()) ? 1 : 0; if (want && !this.opened) this.sound('bell', .8, [0, 3.1]); if (!want && this.opened && D.open < .12) { this.opened = false; this.sound('latch', .5, [0, 3.1]); } if (want) this.opened = true;
    const people = [], bones = (get) => (n) => get(n); if (!d.inCar && a) people.push(bones((n) => a.vrm.humanoid.getRawBoneNode(n))); if (remote && !remote.flags.riding) people.push(bones((n) => remote.body.limbs.find((l) => l?.name === n)?.raw));
    D.update(dt, { night: d.night, camera: cam, people: people.filter((_, i) => i || on || !d.inCar), playing: this.song >= 0, open: want }); d.walk.indoors = on;
    if (on !== this.dressed || a !== this.wore) { if (this.wore && this.wore !== a) D.dress(this.wore.vrm.scene, false); D.dress(a?.vrm.scene, on); if (this.dressed !== on) { this.dressed = on; d.refresh(); } this.wore = a; } if (remote) { const theirs = inRoom(toLocal(remote.root.position, there)) && !remote.flags.riding; if (theirs !== this.dressed2 || remote.body.scene !== this.wore2) { this.dressed2 = theirs; this.wore2 = remote.body.scene; D.dress(remote.body.scene, theirs, on ? D.skins(a.vrm.scene) : null); } } else this.dressed2 = undefined;
    this.blend = (this.blend ?? 0) + ((on || D.inside ? 1 : 0) - (this.blend ?? 0)) * (1 - Math.exp(-dt * 3.2)); const b = this.blend, n = d.night, s = d.stage, mix = (x, y, k) => x + (y - x) * k; s.renderer.toneMappingExposure = mix(1, 1.2, n) * mix(1, mix(1.35, 1.05, n), b); s.fillLight.intensity = mix(.62, .26, n) * (1 - .94 * b); s.scene.environmentIntensity = mix(.86, .08, n) * (1 + .15 * b);
    this.bites = this.bites.filter((x) => { const seat = x.dish.seat, go = x.update(dt, (name, p = 1) => this.sound(name, p, seat)); return go; }); this.fogs(dt); this.music(); this.show();
  }
  music(quiet = false) {
    const d = this.drive, s = d.sound; if (!s.ctx || (!this.box && this.song < 0)) return; this.box ??= new Jukebox(s); const cam = d.stage.camera, v = toWorld(2.08, 1, 2.6, V()).sub(cam.position), dist = v.length(), pan = v.dot(V(1, 0, 0).applyQuaternion(cam.quaternion)) / (dist || 1), L = toLocal(cam.position, there); if (!this.box.play(quiet ? -1 : this.song, { distance: dist, pan, inside: inRoom(L) && L.y < 3 ? 1 : 0 })) this.song = -1;
  }

  // ---------------------------------------------------------------- the camera
  /** How far the camera can go back from a point before it meets a wall. */
  far(from, dir, want) {
    const o = toLocal(from, here), x = -dir.z, y = dir.y, z = dir.x; if (inRoom(o)) { const lim = (p, v, a, b) => (v > 1e-5 ? (b - p) / v : v < -1e-5 ? (a - p) / v : 1e9); const X1 = lim(o.x, x, -H + .16, H - .16), Y1 = lim(o.y, y, .16, 2.42), Z1 = lim(o.z, z, -W + .16, W - .14); let d = Math.min(X1, Y1, Z1); if (Z1 === d && z > 0) { const at = d + (.5 / z); if (Math.abs(o.x + x * d) < .42 && Math.abs(o.x + x * at) < .42 && o.y + y * at < 2.0 && o.y + y * at > .1) d = want; } d = Math.min(d, want); for (const [x0, x1, y1, z0, z1] of TALL) { if (o.x > x0 && o.x < x1 && o.z > z0) continue; let a = 0, b = d; for (const [p, v, lo, hi] of [[o.x, x, x0, x1], [o.y, y, -1, y1], [o.z, z, z0, z1]]) { if (Math.abs(v) < 1e-6) { if (p < lo || p > hi) b = -1; continue; } const s = (lo - p) / v, t = (hi - p) / v; a = Math.max(a, Math.min(s, t)); b = Math.min(b, Math.max(s, t)); } if (a < b && a > .02) d = Math.min(d, Math.max(.4, a - .10)); } return d; }
    // outside: not through the walls into the building
    const lim = [[o.x, x, -H - .45, H + .45], [o.y, y, -1, 3.7], [o.z, z, -W - .5, W + .5]]; let t0 = 0, t1 = want; for (const [p, v, a, b] of lim) { if (Math.abs(v) < 1e-6) { if (p < a || p > b) return want; continue; } const u = (a - p) / v, w = (b - p) / v; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); } return t0 < t1 && t0 > .01 ? Math.max(.5, t0) : want;
  }
  /** After the usual camera has been placed. */
  camera(dt, cam, c) {
    const close = this.here && Math.hypot(this.drive.walk.root.position.x - SPOT.x, (this.drive.walk.root.position.z - SPOT.z) * .5) < 14; if (!close || !['foot', 'seat'].includes(this.drive.state)) { this.reach = null; this.tall = this.up = 0; return 0; }
    const on = this.dining, lost = V(this.anchor.x - c.target.x, 0, this.anchor.z - c.target.z); if (on && lost.length() > 3) { cam.position.add(lost); c.target.add(lost); }      // never left behind outside
    const off = cam.position.clone().sub(c.target); let d = off.length() || 1; off.divideScalar(d); if (this.reach && Math.abs(d / this.reach.shown - 1) > .002) this.reach.want = clamp(this.reach.want * d / this.reach.shown, .7, 12); this.reach ??= { want: d, shown: d, now: d }; const R = this.reach, most = on ? Math.min(R.want, 3.4) : R.want, high = (on ? (this.drive.state === 'seat' ? 1.18 : 1.34) : .95), k = 1 - Math.exp(-dt * 5);
    const goal = this.anchor.y + high, dy = (goal - c.target.y) * k; if (on || this.tall) { c.target.y += dy; cam.position.y += dy; this.tall = on ? 1 : Math.abs(dy) > 1e-4 ? 1 : 0; }
    // in a booth: round to the aisle, where the face and the food can be seen
    if (this.swing && this.drive.state === 'seat') { const w = this.swing, g = w.to, to = V(g.z, g.y, -g.x), f = 1 - Math.exp(-dt * 4.5 * Math.min(1, w.t * 2)); w.t += dt; const a = Math.atan2(off.x, off.z), b = Math.atan2(to.x, to.z), turn = Math.atan2(Math.sin(b - a), Math.cos(b - a)) * f, e = Math.asin(clamp(off.y, -1, 1)), e2 = e + (Math.asin(to.y) + (this.up ?? 0) - e) * f; off.set(Math.sin(a + turn) * Math.cos(e2), Math.sin(e2), Math.cos(a + turn) * Math.cos(e2)); R.want += (2.1 - R.want) * f; if (w.t > 1.8) this.swing = null; } else this.swing = null;
    // something low in the way: look over it instead of coming very close
    const flat = Math.hypot(off.x, off.z), low = Math.atan2(off.y, flat) - (this.up ?? 0), turned = (e) => V(off.x / (flat || 1) * Math.cos(e), Math.sin(e), off.z / (flat || 1) * Math.cos(e)); let up = 0;
    if (on && flat > .05) { let best = -1; for (const u of [0, .15, .3, .45, .6]) { if (low + u > 1.1) break; const f = this.far(c.target, turned(low + u), most); if (f >= Math.min(most, 1.9)) { up = u; break; } if (f * (1 - .2 * u) > best) { best = f * (1 - .2 * u); up = u; } } }
    this.up = (this.up ?? 0) + (up - (this.up ?? 0)) * (1 - Math.exp(-dt * 6)); if (this.up < 1e-3) this.up = 0; else off.copy(turned(low + this.up));
    const free = this.far(c.target, off, most); R.now = free < R.now ? R.now + (free - R.now) * (1 - Math.exp(-dt * 26)) : R.now + (free - R.now) * (1 - Math.exp(-dt * 3.5)); if (on || D_(this)) R.now = Math.min(R.now, free + .02); R.now = Math.max(.42, R.now); cam.position.copy(c.target).addScaledVector(off, R.now); R.shown = R.now; c.minDistance = .4; this.wide = (this.wide ?? 0) + ((on ? 1 : 0) - (this.wide ?? 0)) * k; return this.wide;
  }
  /** The point under you that the camera follows. */
  middle(v = V()) { const p = this.drive.walk.root.position; return v.set(p.x, this.drive.state === 'seat' && this.seat >= 0 ? SPOT.floor : p.y, p.z); }
  /** Sitting down and getting up move you at once; the camera comes after slowly. */
  glide(was) { this.gap = (this.gap ?? V()).add(was).sub(this.middle()); }
  follow(dt) { this.gap ??= V(); this.gap.multiplyScalar(Math.exp(-dt * 4.2)); if (this.gap.lengthSq() > 9) this.gap.set(0, 0, 0); return this.anchor = this.middle(this.anchor ?? V()).add(this.gap); }

  // ---------------------------------------------------------------- the other player
  tell(m) { this.drive.net?.tellOther({ t: 'diner', ...m }); }
  /** Everything that has happened so far, for somebody who joins or comes to this time. */
  greet() { if (!this.here) return; this.tell({ do: 'use', id: 'lamps', on: this.diner.lamps }); this.tell({ do: 'song', n: this.song }); if (this.seat >= 0) this.tell({ do: 'sit', seat: this.seat }); }
  /** It comes from another computer, so only what is known here counts. */
  heard(m) {
    if (!this.here || this.drive.apart) return; if (m.do === 'door') { if (typeof m.on === 'boolean') this.swing2(m.on, false); return; } const seat = Number.isInteger(m.seat) && SEATS[m.seat] ? m.seat : -1;
    if (m.do === 'sit' && seat >= 0) { this.theirs = seat; if (seat === this.seat) { if (this.drive.net?.role === 'guest') { this.drive.toast(`${this.drive.other} was sitting there first.`, 'info', 3000); this.leave(); } } } else if (m.do === 'stand') { const was = this.theirs; this.theirs = -1; for (const b of this.bites.filter((b) => !b.mine)) b.stop(); this.bites = this.bites.filter((b) => b.mine); for (const x of this.dishes.filter((x) => x.seat === was && !x.left)) this.take(x); }
    else if (m.do === 'order' && seat >= 0 && MENU.some(([k]) => k === m.kind)) this.order(seat, m.kind, false, clamp(Number(m.wait) || 3.4, .5, 6)); else if (m.do === 'bite' && seat >= 0) { const dish = this.dishes.find((x) => x.seat === seat && x.drink === !!m.drink && x.left > 0); if (dish && !this.bites.some((b) => b.dish === dish) && this.drive.remote) this.start(dish, false); }
    else if (m.do === 'song' && Number.isInteger(m.n) && m.n >= -1 && m.n < SONGS.length) { if (m.n !== this.song) this.choose(m.n, false); } else if (m.do === 'use') { const t = THINGS.find((x) => x.id === m.id); if (!t || t.id === 'songs') return; if (t.id === 'lamps') { if (typeof m.on === 'boolean' && m.on !== this.diner.lamps) this.touch(t, false); } else this.touch(t, false); }
  }
}
const here = V(), there = V(), D_ = (v) => v.diner?.inside;
