// Vehicles and things that are put into the country from the admin menu. Far away they are taken out, and they are back when somebody comes near. F at a vehicle gets into it like into your own.
import * as THREE from 'three';
import { Car } from '../drive/car.js';
import { CARS } from '../drive/cars.js';
import { CarView } from '../drive/carview.js';
import { el } from '../api/overlay.js';

const KEY = 'jade-spawn-1', V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), AWAY = V(9000, -400, 9000), num = (v, m) => Number.isFinite(v) && Math.abs(v) <= m;
export const FAR = { car: [150, 172], prop: [150, 172] }, MOST = { car: 8, prop: 60 }, EACH = 16;      // [comes back within, goes beyond] in metres
/** light: radius and middle of something that falls over. solid: what is in the way: [left, ahead, radius, height]. gap: how far in front of you it is put. */
export const PROPS = [
  { id: 'cone', name: 'Traffic cone', light: [.20, .30] }, { id: 'crate', name: 'Wooden crate', light: [.36, .30] }, { id: 'crate2', name: 'Small crate', light: [.28, .25] }, { id: 'barrel', name: 'Barrel', light: [.36, .45] }, { id: 'drum', name: 'Oil drum', light: [.31, .45] }, { id: 'drumblue', name: 'Blue drum', light: [.31, .45] }, { id: 'ashcan', name: 'Trash can', light: [.27, .40] }, { id: 'bin', name: 'Litter bin', light: [.28, .52] },
  { id: 'bench', name: 'Bench', solid: [[.5, 0, .32, .9], [-.5, 0, .32, .9]] }, { id: 'table', name: 'Picnic table', solid: [[0, 0, .85, .75]], gap: 1 }, { id: 'planter', name: 'Planter', solid: [[.4, 0, .42, .6], [-.4, 0, .42, .6]] }, { id: 'hydrant', name: 'Hydrant', solid: [[0, 0, .2, .7]] }, { id: 'mailbox', name: 'Mailbox', solid: [[0, 0, .2, 1.3]] }, { id: 'soda', name: 'Soda machine', solid: [[0, 0, .48, 1.9]] },
  { id: 'parking', name: 'Parking sign', solid: [[0, 0, .1, 2.4]] }, { id: 'barrier', name: 'Crash barrier', solid: [[1.3, 0, .2, .8], [0, 0, .2, .8], [-1.3, 0, .2, .8]], gap: .8 }, { id: 'shelter', name: 'Bus shelter', solid: [[1.5, .62, .16, 2.4], [.75, .62, .16, 2.4], [0, .62, .16, 2.4], [-.75, .62, .16, 2.4], [-1.5, .62, .16, 2.4]], gap: 1.6, reach: 'house', turn: Math.PI }, { id: 'fence_picket', name: 'Picket fence', solid: [[.75, 0, .2, 1.1], [0, 0, .2, 1.1], [-.75, 0, .2, 1.1]] },
  { id: 'fence_rail', name: 'Rail fence', solid: [[.75, 0, .2, 1.1], [0, 0, .2, 1.1], [-.75, 0, .2, 1.1]] }, { id: 'rock1', name: 'Boulder', solid: [[0, 0, .7, .9]], gap: .8 }, { id: 'log', name: 'Tree trunk', solid: [[1.2, 0, .38, .9], [.4, 0, .38, .9], [-.4, 0, .38, .9], [-1.2, 0, .38, .9]], gap: .6 }, { id: 'stump', name: 'Tree stump', solid: [[0, 0, .5, .5]] }, { id: 'bush_b', name: 'Bush', solid: [], gap: .8 }, { id: 'birch', name: 'Birch', solid: [[0, 0, .24, 8]], gap: 1.2, reach: 'tree' }, { id: 'pine', name: 'Pine tree', solid: [[0, 0, .3, 8]], gap: 1.6, reach: 'tree' },
];
export class Spawner {
  constructor(glue, store) {
    this.glue = glue; this.drive = glue.drive; this.store = store; this.list = []; this.sets = new Map(); this.page = glue.drive.menu.q('[data-page=spawn]');
    this.page.append(el('<p class="lead">Click one and it stands in front of you. F gets into a vehicle.</p>'), el('<h4>Vehicles</h4>'), el('<div id="spawn-cars" role="group" aria-label="Vehicles"></div>'), el('<h4>Things</h4>'), el('<div id="spawn-props" class="chips" role="group" aria-label="Things"></div>'), el('<div id="spawn-tidy"><p class="hint"></p><button type="button" data-do="near">Remove the nearest one</button><button type="button" data-do="all">Remove everything</button></div>'));
    for (const c of CARS) { const b = el(`<button type="button" data-car="${c.id}"><b></b></button>`); b.querySelector('b').textContent = c.name; b.onclick = () => { b.blur(); this.add('car', c.id); }; this.page.querySelector('#spawn-cars').append(b); } for (const p of PROPS) { const b = el('<button type="button"></button>'); b.textContent = p.name; b.onclick = () => { b.blur(); this.add('prop', p.id); }; this.page.querySelector('#spawn-props').append(b); }
    this.page.querySelector('[data-do=near]').onclick = (e) => { e.currentTarget.blur(); this.nearest(); }; this.page.querySelector('[data-do=all]').onclick = (e) => { e.currentTarget.blur(); for (const s of [...this.list]) this.remove(s); }; glue.drive.menu.spawns = () => this.words(); this.load();
  }
  words() { const n = (k) => this.list.filter((e) => e.kind === k).length; this.page.querySelector('.hint').textContent = `${n('car')} of ${MOST.car} vehicles, ${n('prop')} of ${MOST.prop} things. They are gone when you are far away and back when you return.`; for (const b of this.page.querySelectorAll('#spawn-tidy button')) b.disabled = !this.list.length; }
  // ---------------------------------------------------------------- remembering
  load() { let l = null; try { l = JSON.parse(this.store?.getItem(KEY) ?? 'null'); } catch { /* nothing there */ } if (Array.isArray(l)) for (const q of l.slice(0, MOST.car + MOST.prop)) { const e = this.read(q); if (e) this.list.push(e); } }
  keep() { try { this.store?.setItem(KEY, JSON.stringify(this.list.filter((e) => !e.theirs).map((e) => this.plain(e)))); } catch { /* storage is off */ } this.words(); }
  plain(e) { return { id: e.id, k: e.kind, w: e.what, x: +e.x.toFixed(2), z: +e.z.toFixed(2), a: +e.yaw.toFixed(3) }; }
  /** One of them as it was remembered or as it came from the other computer; null if it makes no sense. */
  read(q) { if (!q || typeof q.id !== 'string' || !/^[a-z0-9]{4,12}$/.test(q.id) || !num(q.x, 3000) || !num(q.z, 3000) || !num(q.a, 1e4) || !['car', 'prop'].includes(q.k) || !(q.k === 'car' ? CARS : PROPS).some((c) => c.id === q.w)) return null; return { id: q.id, kind: q.k, what: q.w, x: q.x, z: q.z, yaw: q.a, on: false }; }
  // ---------------------------------------------------------------- putting and taking away
  /** Why not now, or null. */
  get why() { const d = this.drive; return d.play.mode ? 'Not while a game is running.' : !this.glue.here ? 'This works in the country of today.' : d.state !== 'foot' ? 'Get out first.' : d.visit?.inside ? 'Go outside first.' : d.loading ? 'One moment.' : null; }
  add(kind, what) {
    const d = this.drive, say = (t) => { d.toast(t, 'info', 3000); }; if (this.why) return say(this.why); const mine = this.list.filter((e) => e.kind === kind && !e.theirs); if (mine.length >= MOST[kind]) return say(kind === 'car' ? `There are ${MOST.car} vehicles already. Remove one first.` : `There are ${MOST.prop} things already. Remove some first.`); if (kind === 'prop' && this.list.filter((e) => e.what === what && e.kind === kind).length >= EACH) return say('There are enough of these already. Pick another one.');
    const at = kind === 'car' ? this.glue.spotFor(CARS.find((c) => c.id === what)) : this.spot(PROPS.find((p) => p.id === what)); if (!at) return say('There is no room for it here. Turn to an open place.'); const e = { id: Math.random().toString(36).slice(2, 10).padEnd(6, '0'), kind, what, ...at, on: false }; this.list.push(e); this.keep(); d.net?.tellOther({ t: 'spawn', do: 'put', e: this.plain(e) }); this.show(e); return e;
  }
  /** A free place in the direction you look. */
  spot(p) {
    const d = this.drive, r = d.walk.root, yaw = d.over.view ? d.over.yaw : r.rotation.y, { map } = d, wide = p.light?.[0] ?? Math.max(.3, ...p.solid.map((s) => Math.hypot(s[0], s[1]) + s[2])), clear = (x, z) => !map.near(x, z).some((o) => Math.hypot(o.x - x, o.z - z) < o.r + wide * .8) && !this.list.some((e) => e.on && Math.hypot(e.x - x, e.z - z) < (e.kind === 'car' ? 2.6 : .34) + wide) && !this.glue.vehicles().some(([c]) => Math.hypot(c.x - x, c.z - z) < 2.5 + wide) && map.height(x, z) > -1.2;
    for (const far of [0, .8, 1.6, 2.6, 4]) for (const turn of [0, .3, -.3, .6, -.6]) { const l = 1.7 + (p.gap ?? 0) + wide + far, x = r.position.x + Math.sin(yaw + turn) * l, z = r.position.z + Math.cos(yaw + turn) * l; if (clear(x, z)) return { x, z, yaw: yaw + Math.PI + (p.turn ?? 0) }; } return null;
  }
  remove(e, tell = true) { this.hide(e); e.over = true; e.view?.dispose(); e.view = null; this.list = this.list.filter((x) => x !== e); this.keep(); if (tell) this.drive.net?.tellOther({ t: 'spawn', do: 'gone', id: e.id }); }
  nearest() { const p = this.glue.you(), far = (e) => Math.hypot(e.x - p.x, e.z - p.z); const e = this.list.reduce((a, b) => (!a || far(b) < far(a) ? b : a), null); if (e) this.remove(e); }
  // ---------------------------------------------------------------- there and gone
  async show(e) {
    if (e.on || e.busy || e.over) return; const d = this.drive, { map } = d; if (e.kind === 'prop') { const p = PROPS.find((q) => q.id === e.what), s = this.set(p); if (!s) return; if (p.light) { const o = s.items.find((q) => !q.by); if (!o) return; o.by = e; e.item = o; o.home = [e.x, map.height(e.x, e.z), e.z]; o.turn.setFromAxisAngle(V(0, 1, 0), e.yaw); this.rest(s, o); } else { const i = s.items.find((q) => !q.by); if (!i) return; i.by = e; e.item = i; Object.assign(i, { x: e.x, z: e.z, y: map.height(e.x, e.z), a: e.yaw, on: true }); s.land.settle(s.set, i); const c = Math.cos(e.yaw), n = Math.sin(e.yaw); e.solids = p.solid.map(([a, b, r, top]) => map.addSolid(e.x + a * c + b * n, e.z - a * n + b * c, r, i.y + top)); } e.on = true; return; }
    e.busy = true; try {
      const source = await d.source(e.what); if (e.over) return; const { spec } = source; if (!e.view) { const v = e.view = new CarView(source.scene.clone(true), map, { spec, live: true, soiled: true }); v.lamps(false); v.root.visible = false; this.dress(e); await v.parts.job; }
      e.car ??= new Car(map, { x: e.x, z: e.z, yaw: e.yaw }, spec); if (e.over) return; d.stage.scene.add(e.view.root); e.view.place(e.car, 0); this.still(e); await d.stage.compiled(e.view.root, false, null, true); if (e.over) return; e.on = true; e.view.root.visible = true; this.park();
    } catch (err) { console.error(err); } finally { e.busy = false; if (e.over) { e.view?.dispose(); e.view = null; } }
  }
  /** Its color and everything from the shop. */
  dress(e) { const d = this.drive, i = CARS.findIndex((c) => c.id === e.what); if (e.theirs) e.view.paint(d.theirs?.[i] ?? null, d.garage.theirs[e.what] ?? null, d.garage.other); else { e.view.paint(d.coatOf(e.what), d.garage.lookOf(e.what), d.garage.pics); d.garage.fetch(e.what); } e.view.dark(); }
  /** Standing there with the engine and the lamps off. */
  still(e) { const d = this.drive; e.view.update(.001, e.car, { on: false }, { night: d.night, camera: d.stage.camera, height: 800, time: d.time, others: [], me: e.car, mine: e.view, own: {}, sound: () => {} }); e.view.dark(); }
  hide(e) {
    if (!e.on) return; e.on = false; if (e.kind === 'car') { e.view.root.visible = false; e.view.root.removeFromParent(); e.view.dispose(); e.view = null; this.park(); return; }
    const o = e.item, s = this.sets.get(e.what); e.item = null; if (!o) return; o.by = null; if (s.crowd) { this.out(s, o); } else { o.on = false; s.land.settle(s.set, o); for (const q of e.solids ?? []) this.drive.map.dropSolid(q); e.solids = null; }
  }
  /** Which vehicles stand in the way, can be opened, and stop bullets. */
  park() { const on = this.shown ? this.list.filter((e) => e.kind === 'car' && e.on) : []; this.drive.car.parked = on.map((e) => e.car); this.drive.parked = on; }
  /** Room for a number of things of one kind, made when the first one is put somewhere. */
  set(p) {
    if (this.sets.has(p.id)) return this.sets.get(p.id); const { world, map, stage } = this.drive; let s; if (p.light) { const crowd = world.crowd(p.id, Array.from({ length: EACH }, () => [0, 0, 0]), ...p.light, 'Spawned'); s = { crowd, items: crowd.items }; for (const o of crowd.items) this.out(s, o); world.props.push(crowd); }
    else { const { land } = world.nature, set = land.add(p.id, Array.from({ length: EACH }, () => ({ x: 0, z: 0, a: 0, y: 0, s: 1, on: false })), { name: 'Spawned', ...(p.reach ? { reach: p.reach } : {}) }); if (!set) return null; for (const i of set.items) i.on = false; s = { set, land, items: set.items }; void map; }
    this.sets.set(p.id, s); const parts = s.crowd ? s.crowd.mesh.children : s.set.lods.flat(), go = (on) => { s.wait = !on; if (s.crowd) s.crowd.mesh.visible = on && !!this.shown; else s.set.on = on && !!this.shown; }; go(false); stage.compiled({ traverse: (f) => parts.forEach((m) => f(m)) }).catch(() => {}).then(() => go(true)); return s;
  }
  rest(s, o) { o.p = V(...o.home); o.v = V(); o.w = V(); o.q = o.turn.clone(); o.moving = o.down = false; this.drive.world.place(s.crowd, o, s.items.indexOf(o)); for (const m of s.crowd.mesh.children) m.instanceMatrix.needsUpdate = true; }
  out(s, o) { o.home = AWAY.toArray(); this.rest(s, o); }
  /** Somebody gets into a parked one: it becomes theirs, and the vehicle they had stays where it is. */
  swap(e) { const d = this.drive, was = d.adopt(e); Object.assign(e, was, { theirs: false }); e.view.dark(); e.view.root.visible = true; this.still(e); this.park(); this.keep(); d.net?.tellOther({ t: 'spawn', do: 'swap', e: this.plain(e) }); }
  // ---------------------------------------------------------------- the two of you
  met() { for (const e of this.list) if (!e.theirs) this.drive.net?.tellOther({ t: 'spawn', do: 'put', e: this.plain(e) }); }
  left() { for (const e of this.list.filter((x) => x.theirs)) this.remove(e, false); }
  heard(m) {
    if (m.do === 'gone') { const e = this.list.find((x) => x.id === m.id); if (e) this.remove(e, false); return; } const e = this.read(m.e); if (!e) return; const old = this.list.find((x) => x.id === e.id); if (m.do === 'swap') { if (old) this.remove(old, false); } else if (m.do !== 'put' || old) return;
    if (this.list.filter((x) => x.kind === e.kind && x.theirs).length >= MOST[e.kind]) return; e.theirs = true; this.list.push(e); this.words();
  }
  // ---------------------------------------------------------------- every picture
  update(dt) {
    const d = this.drive; if (!d.world?.root || !this.list.length && !this.sets.size) return; const show = this.glue.here && !d.play.mode; if (show !== this.shown) { this.shown = show; for (const s of this.sets.values()) if (!s.wait) { if (s.crowd) s.crowd.mesh.visible = show; else s.set.on = show; } for (const e of this.list) { if (e.view) e.view.root.visible = show && e.on; for (const q of e.solids ?? []) q.off = !show; } this.park(); this.due = 0; }
    if (show) for (const e of this.list) { const o = e.kind === 'prop' && e.on && this.sets.get(e.what)?.crowd ? e.item : null; if (o && !o.moving && (Math.abs(o.p.x - e.x) > .3 || Math.abs(o.p.z - e.z) > .3)) { e.x = o.p.x; e.z = o.p.z; o.home = o.p.toArray(); o.turn.copy(o.q); this.later = 1; } }     // knocked over: it stays where it came to rest
    if (this.later > 0 && (this.later -= dt) <= 0) this.keep(); this.due = (this.due ?? 0) - dt; if (this.due > 0 || !show || d.loading) return; this.due = .4; const p = this.glue.you(); let made = 0; for (const e of this.list) { const far = Math.hypot(e.x - p.x, e.z - p.z), [near, off] = FAR[e.kind]; if (e.on && far > off) this.hide(e); else if (!e.on && !e.busy && far < near && made++ < (e.kind === 'car' ? 1 : 6)) this.show(e); }
  }
}
