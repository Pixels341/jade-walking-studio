// What lies around to be found: rifles, pistols, rounds, first aid, claymores, and crates that E opens.
import * as THREE from 'three';
import { GUNS } from '../guns/hold.js';
import { Gun, flat, piece } from '../guns/kit.js';
import { prune } from '../prune.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), KINDS = ['goshawk', 'nightjar', 'ammo', 'medkit', 'claymore', 'crate', 'lanner'], COLOUR = { lanner: '#c79bff', goshawk: '#ffb03a', nightjar: '#ffd36a', ammo: '#d9e06a', medkit: '#ff6b6b', claymore: '#7fe08a', crate: '#6ab8ff' };
/** What a crate can hold. */
export const INSIDE = [['goshawk', 'armour'], ['ammo', 'armour'], ['goshawk', 'medkit'], ['nightjar', 'armour'], ['ammo', 'medkit', 'claymore'], ['goshawk', 'ammo'], ['lanner', 'armour']];
export const ROUNDS = { goshawk: 60, nightjar: 36, lanner: 10 }, HEAL = 60, ARMOUR = 60;
const PLAIN = { armour: 'armour', medkit: 'first aid', claymore: 'a claymore', ammo: 'rounds' };

/** A small tin of rounds, painted like the crates. */
function tin() {
  const g = new THREE.Group(), body = new THREE.MeshStandardMaterial({ color: '#4c5438', roughness: .62, metalness: .35 }), dark = new THREE.MeshStandardMaterial({ color: '#23261e', roughness: .5, metalness: .6 }), add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  add(new THREE.BoxGeometry(.28, .155, .125), body, 0, .0775, 0); add(new THREE.BoxGeometry(.288, .022, .133), body, 0, .166, 0); add(new THREE.BoxGeometry(.012, .07, .04), dark, .147, .145, 0); add(new THREE.TorusGeometry(.045, .005, 6, 14, Math.PI), dark, 0, .177, 0); for (const y of [.035, .12]) add(new THREE.BoxGeometry(.284, .006, .129), dark, 0, y, 0);
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const k = c.getContext('2d'); k.fillStyle = '#d8cf8a'; k.font = '700 46px system-ui'; k.textAlign = 'center'; k.fillText('ROUNDS', 128, 56); k.font = '600 26px system-ui'; k.fillText('RIFLE · PISTOL', 128, 98); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2 }); for (const s of [1, -1]) { const p = add(new THREE.PlaneGeometry(.24, .12), m, 0, .0785, s * .0632); p.rotation.y = s > 0 ? 0 : Math.PI; p.castShadow = false; } return g;
}

export class Loot {
  constructor(fight) { this.fight = fight; this.root = new THREE.Group(); this.root.name = 'Loot'; this.items = new Map(); this.solids = []; const g = new THREE.RingGeometry(.40, .50, 40); g.rotateX(-Math.PI / 2); this.rings = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .75, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 80); this.rings.name = 'Rings'; this.rings.frustumCulled = false; this.rings.raycast = () => {}; this.rings.material.forceSinglePass = true; this.rings.renderOrder = 2; this.rings.count = 0; this.next = 1; }
  /** Where everything lies, for a new round: [kind, x, z, turn, what is in it]. */
  static plan(r, ground, area, crates, loose) {
    const out = [], far = (p, d) => out.every((q) => Math.hypot(q[1] - p.x, q[2] - p.z) > d), put = (kind, k, d, what = 0) => { for (let i = 0; i < 40; i++) { const p = ground.pick(r, area.x, area.z, area.r * k); if (p && far(p, d)) { out.push([KINDS.indexOf(kind), +p.x.toFixed(1), +p.z.toFixed(1), +(r() * 6.28).toFixed(2), what]); return; } } }; for (let i = 0; i < crates; i++) put('crate', i % 3 ? .95 : .5, 11, i % INSIDE.length); for (let i = 0; i < loose; i++) put(['nightjar', 'ammo', 'goshawk', 'medkit', 'nightjar', 'ammo', 'medkit', 'claymore', 'lanner'][i % 9], i % 3 ? .95 : .5, 6); return out;
  }
  fill(list) { this.clear(); const { world } = this.fight.drive; if (!this.root.parent) world.root.add(this.root, this.rings); for (const [k, x, z, a, what] of list) if (KINDS[k] && [x, z, a].every(Number.isFinite)) this.add(KINDS[k], x, z, a, INSIDE[what] ?? null); }
  add(kind, x, z, a = Math.random() * 6.28, holds = null, id = this.next) {
    const { drive: d, ground } = this.fight, y = d.map.height(x, z), o = prune(new THREE.Group()); this.next = Math.max(this.next, id) + 1; o.position.set(x, y, z); o.rotation.y = a; const it = { id, kind, x, z, y, o, holds, open: 0 }; if (kind === 'crate') { const c = piece('crate'), l = piece('crate_lid'); l.position.set(0, .22, -.17); const f = flat('crate', () => { const a = piece('crate'), b = piece('crate_lid'); b.position.set(0, .22, -.17); return [a, b]; }); f.visible = false; o.add(c, l, f); it.lid = l; it.near = [c, l]; it.far = f; o.scale.setScalar(1.25); it.solid = d.map.addSolid(x, z, .40, y + .42); this.solids.push(it.solid); ground?.add(it.solid); } else if (GUNS[kind]) { const g = new Gun(kind); g.root.matrixAutoUpdate = true; g.root.visible = true; g.root.rotation.set(0, 0, Math.PI / 2); g.root.position.set(.05, .03, { goshawk: -.12, lanner: -.25 }[kind] ?? -.03); o.add(g.root); it.gun = g; it.rounds = ROUNDS[kind]; } else if (kind === 'ammo') { o.add((this.tin ??= tin()).clone()); } else { const m = piece(kind); o.add(m); }
    this.root.add(o); this.items.set(id, it); it.use = d.use.add({ at: V(x, y, z), r: kind === 'crate' ? 1.7 : 1.5, words: () => this.words(it), go: () => this.take(it) }); this.dirty = true; return it;
  }
  words(it) {
    const { armed, me } = this.fight; if (it.gone || !me.alive) return null; if (it.kind === 'crate') return 'Open the crate'; if (GUNS[it.kind]) return `${this.fight.bag[it.kind] ? 'Rounds from the' : 'Take the'} ${GUNS[it.kind].name} (${GUNS[it.kind].kind.toLowerCase()})`; if (it.kind === 'medkit') return armed.health < 100 ? `First aid: +${HEAL}` : null; if (it.kind === 'claymore') return 'Take the claymore'; return 'Take the rounds';
  }
  /** You take it. */
  take(it) { if (it.gone) return; const f = this.fight; this.remove(it, true); f.tell({ a: 'took', i: it.id }); this.get(it.kind === 'crate' ? it.holds ?? ['ammo'] : [it.kind]); }
  /** What you found goes to you. */
  get(list) {
    const f = this.fight, { armed } = f, a = armed.arms, got = []; let hand = null; for (const k of list) {
      if (GUNS[k]) { if (!f.bag[k]) { f.bag[k] = true; a.rounds[k] = GUNS[k].of; a.spare[k] = Math.max(a.spare[k], 0) + GUNS[k].of * (k === 'goshawk' ? 1 : k === 'lanner' ? 2 : 2); if (!armed.gun || armed.gun === 'talon' || (k !== 'nightjar' && armed.gun === 'nightjar')) hand = k; } else a.spare[k] += ROUNDS[k]; got.push(GUNS[k].name); }
      else if (k === 'ammo') { for (const g in ROUNDS) a.spare[g] = Math.min(240, a.spare[g] + ROUNDS[g]); got.push('rounds'); } else if (k === 'medkit') { armed.health = Math.min(100, armed.health + HEAL); armed.tellLife(); got.push(PLAIN[k]); } else if (k === 'claymore') { armed.mines.left = Math.min(4, armed.mines.left + 1); got.push(PLAIN[k]); } else if (k === 'armour') { armed.shield = Math.min(100, armed.shield + ARMOUR); got.push(PLAIN[k]); }
    } if (hand) armed.take(hand); armed.word(got.map((w, i) => (i ? w : w[0].toUpperCase() + w.slice(1))).join(', '), 2.2); armed.sounds('pickup', null, .7); armed.hud.of = null;
  }
  /** It is not there any more; a crate stays, open. */
  remove(it, near) { if (it.gone) return; it.gone = true; this.fight.drive.use.remove(it.use); if (it.kind === 'crate') { it.open = .001; this.fight.armed.sounds('latch', V(it.x, it.y, it.z), near ? .8 : .5); } else if (!(near && this.fight.arcade)) it.o.removeFromParent(); this.fight.arcade?.taken(it, near, COLOUR[it.kind]); this.dirty = true; }
  took(id) { const it = this.items.get(id); if (it) this.remove(it); }
  clear() { for (const it of this.items.values()) { this.fight.drive.use.remove(it.use); it.o.removeFromParent(); } this.items.clear(); for (const s of this.solids) { s.off = true; const m = this.fight.drive.map, l = m.cells.get(Math.floor(s.x / 12) + ':' + Math.floor(s.z / 12)); if (l?.includes(s)) l.splice(l.indexOf(s), 1); m.solids = m.solids.filter((x) => x !== s); } this.solids = []; this.next = 1; this.dirty = true; }
  // ---------------------------------------------------------------- opponents
  /** What somebody would like to have now, or null. */
  wish(bot) {
    const p = bot.pos, z = this.fight.zone, hurt = bot.health < 55, bare = !bot.ranged, low = bot.rounds < 24; if (!hurt && !bare && !low && !(bot.shield < 20 && !bot.bag.goshawk)) return null; let best = null, least = 95; for (const it of this.items.values()) {
      if (it.gone || (it.by && it.by !== bot && it.by.alive && it.by.goal?.item === it)) continue; const k = it.kind, good = k === 'crate' ? .8 : hurt && k === 'medkit' ? .5 : bare && (k === 'goshawk' || k === 'nightjar') ? .75 : low && !bare && k === 'ammo' ? .8 : !bot.bag.goshawk && k === 'goshawk' ? .8 : 0; if (!good) continue; const d = Math.hypot(it.x - p.x, it.z - p.z) * good; if (d >= least || (z && Math.hypot(it.x - z.next.x, it.z - z.next.z) > z.next.r + 12) || !this.fight.ground.open(it.x, it.z, 3)) continue; best = it; least = d; }
    if (best) best.by = bot; return best;
  }
  /** Somebody got to what they went for. */
  reach(bot, it) {
    if (it.gone || Math.hypot(it.x - bot.pos.x, it.z - bot.pos.z) > 2.4) return; this.remove(it); this.fight.tell({ a: 'took', i: it.id }); const a = bot.arms; bot.rest = .5; for (const k of it.kind === 'crate' ? it.holds ?? [] : [it.kind]) { if (GUNS[k]) { if (bot.bag[k]) a.spare[k] += ROUNDS[k]; else { bot.bag[k] = true; a.rounds[k] = GUNS[k].of; a.spare[k] = GUNS[k].of * 2; } } else if (k === 'ammo') { for (const g in ROUNDS) if (bot.bag[g]) a.spare[g] += ROUNDS[g]; } else if (k === 'medkit') bot.health = Math.min(100, bot.health + HEAL); else if (k === 'armour') bot.shield = Math.min(100, bot.shield + ARMOUR); }
  }
  /** Rings on the ground show from afar where something lies; far away the things themselves are not drawn. */
  update(dt, cam) {
    this.time = (this.time ?? 0) + dt; const show = this.fight.arcade; for (const it of this.items.values()) { const d = Math.hypot(it.x - cam.position.x, it.z - cam.position.z); it.o.visible = d < (it.kind === 'crate' ? 90 : 55); if (it.gun && it.o.visible) it.gun.simple(d > 7); if (it.far && it.o.visible) { const plain = d > 10 && !it.gone; if (plain !== it.far.visible) { it.far.visible = plain; for (const n of it.near) n.visible = !plain; } } if (show) { if (it.o.visible && it.o.parent === this.root) show.display(it, dt); } else if (it.open > 0 && it.open < 1) { it.open = Math.min(1, it.open + dt * 2.4); const k = it.open; it.lid.rotation.x = -1.9 * k * k * (3 - 2 * k); } }
    if (!this.dirty && (this.wait = (this.wait ?? 0) - dt) > 0) return; this.wait = .5; this.dirty = false; const M = new THREE.Matrix4(), c = new THREE.Color(), { map } = this.fight.drive; let n = 0; for (const it of this.items.values()) { if (it.gone || n >= 80) continue; const s = it.kind === 'crate' ? 1.5 : 1, e = .45, up = V((map.height(it.x - e, it.z) - map.height(it.x + e, it.z)) / (2 * e), 1, (map.height(it.x, it.z - e) - map.height(it.x, it.z + e)) / (2 * e)).normalize(); M.compose(V(it.x, it.y + .035, it.z), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), up), V(s, 1, s)); this.rings.setMatrixAt(n, M); this.rings.setColorAt(n, c.set(COLOUR[it.kind])); n++; } this.rings.count = n; show?.light([...this.items.values()], COLOUR); this.rings.instanceMatrix.needsUpdate = true; if (this.rings.instanceColor) this.rings.instanceColor.needsUpdate = true;
  }
  dispose() { this.clear(); this.root.removeFromParent(); this.rings.removeFromParent(); this.rings.dispose(); }
}
export { KINDS, COLOUR };
