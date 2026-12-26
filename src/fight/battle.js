// Battle royale: everybody for themselves with only a knife, weapons to be found, a zone that gets smaller, and the last one standing wins.
import * as THREE from 'three';
import { clamp } from '../drive/map.js';
import { Fight, Loot, SKILL, el, next, nth, store, stored } from './fight.js';
import { plan } from './ground.js';
import { Arcade, HUES } from './arcade.js';
import { Announcer } from './announcer.js';
import { Drop, SKY, route } from './drop.js';
import { loadDesign, readDesign } from './chute.js';

const CREW = [3, 5, 7, 9, 11], KEY = 'jade-battle';
const saved = (s) => ({ crew: CREW.includes(s.crew) ? s.crew : 9, level: SKILL[s.level] ? s.level : 'medium', night: !!s.night, wins: Number.isInteger(s.wins) ? s.wins : 0, best: Number.isInteger(s.best) ? s.best : 0, voice: s.voice !== false });

export class Battle extends Fight {
  static id = 'battle'; static title = 'Battle royale'; static loading = 'Getting the battle royale ready…';
  /** Only what a game may be: it can come from the other computer. */
  static clean(o = {}) { return { crew: CREW.includes(o.crew) ? o.crew : 9, level: SKILL[o.level] ? o.level : 'medium', night: !!o.night, seed: Number.isFinite(o.seed) ? Math.floor(clamp(o.seed, 0, 1e9)) : 1 }; }
  static about(o) { const r = Battle.clean(o); return `Last one standing, ${r.crew} opponents, ${SKILL[r.level].name.toLowerCase()}${r.night ? ', at night' : ''}.`; }
  /** What the menu at the side offers. */
  static choices(drive) { const play = () => drive.play, s = stored(KEY, saved); return { now: s, save: () => store(KEY, s), text: 'Jump out of a plane, land, find weapons, stay inside the zone and be the last one standing.' + (s.wins ? ` You have won ${s.wins === 1 ? 'once' : s.wins + ' times'}.` : '') + (s.best ? ` Best score: ${s.best}.` : ''), start: 'Start the battle', groups: [['crew', 'Computer opponents', CREW.map((n) => [n, n])], ['level', 'How good they are', Object.entries(SKILL).map(([k, v]) => [k, v.name])], ['night', 'Light', [[false, 'Day'], [true, 'Night']]], ['voice', 'Announcer', [[true, 'On'], [false, 'Off']]]], rules: () => ({ crew: s.crew, level: s.level, night: s.night }), extra: { text: 'Design your parachute', go: () => play().sails() } }; }
  static setup(play, go, at) {
    const d = play.drive, s = stored(KEY, saved), menu = d.use.menu, again = () => { store(KEY, s); show(); return true; }; const show = () => menu.open({ title: 'Battle royale', text: `Jump out of a plane whenever you like. You land with a knife: find weapons, stay inside the zone, be the last one standing.${s.wins ? ` You have won ${s.wins === 1 ? 'once' : s.wins + ' times'}.` : ''}${s.best ? ` Best score: ${s.best}.` : ''}`, at, choices: [
      { text: 'Start', note: d.remote ? `with ${d.other}` : '', go: () => { go({ crew: s.crew, level: s.level, night: s.night }); } }, { text: `Computer opponents: ${s.crew}`, go: () => { s.crew = next(CREW, s.crew); return again(); } }, { text: `How good they are: ${SKILL[s.level].name.toLowerCase()}`, go: () => { s.level = next(Object.keys(SKILL), s.level); return again(); } }, { text: `Light: ${s.night ? 'night' : 'day'}`, go: () => { s.night = !s.night; return again(); } }, { text: `Announcer: ${s.voice ? 'on' : 'off'}`, go: () => { s.voice = !s.voice; return again(); } }, { text: 'Design your parachute', go: () => { store(KEY, s); play.sails(show); } }, { text: 'Back', go: () => { play.games(at); return true; } }] }); show();
  }
  constructor(...a) { super(...a); this.name = 'Battle royale'; this.once = true; this.lead = 3.3; }
  begin() { this.arcade = new Arcade(this); this.voice = new Announcer(this.drive.sound, () => this.arcade?.chip.fx); this.voice.on = stored(KEY, saved).voice; super.begin(); }
  say(text, seconds = 1.8, kind = '') { this.arcade.show(text.toUpperCase(), '', kind === 'bad' ? HUES.red : kind === 'go' ? HUES.green : HUES.white, seconds); }
  place() { return { x: -28, z: 0, r: 128 }; }
  /** Where everybody starts, what lies where, and how the zone gets smaller. */
  draft(r) {
    const A = this.area, G = this.ground, n = this.all.length, off = r() * 6.283, order = this.all.map((o) => [r(), o.id]).sort((a, b) => a[0] - b[0]).map(([, id]) => id), spots = []; for (const o of this.all) { const k = order.indexOf(o.id), a = off + k / n * 6.283, d = A.r * (.60 + .28 * r()), p = G.open(A.x + Math.sin(a) * d, A.z + Math.cos(a) * d, 40) ?? G.pick(r, A.x, A.z, A.r * .8); spots.push([+p.x.toFixed(1), +p.z.toFixed(1), +Math.atan2(A.x - p.x, A.z - p.z).toFixed(2)]); }
    const loot = Loot.plan(r, G, { ...A, r: A.r * .95 }, 13, Math.round(14 + n)); for (const s of spots) { const q = G.pick(r, s[0], s[1], 13); if (q) loot.push([r() < .6 ? 1 : 0, +q.x.toFixed(1), +q.z.toFixed(1), +(r() * 6).toFixed(2), 0]); } const zones = plan(Math.floor(r() * 1e8), A, (x, z, R) => G.free(x, z) && G.reached(x, z) && this.drive.map.lotDistance(x, z) + R > 0 && !(x > 8)).map((q) => [+q.x.toFixed(1), +q.z.toFixed(1), +q.r.toFixed(1), q.from, q.to]);
    return { spots, loot, zones, drop: route(r, A, this.drive.map, this.all, spots) };
  }
  begun(p) {
    const list = (v) => (Array.isArray(v) ? v : []), fine = (q, n) => Array.isArray(q) && q.length >= n && q.every((v) => Number.isFinite(v) && Math.abs(v) < 2000); this.zones = list(p?.zones).filter((q) => fine(q, 5)).slice(0, 9).map(([x, z, r, from, to], i) => ({ x, z, r, from: i ? from + SKY.wait : 0, to: i ? to + SKY.wait : 0 })); this.sky?.dispose(); this.sky = null; if (!this.zones.length) this.zones = null; this.loot ??= new Loot(this); this.loot.fill(list(p?.loot).filter((q) => fine(q, 5)).slice(0, 79)); this.claymores = 0; this.arcade.again(); this.wall3 ??= new Wall(this.drive.world.root); this.said2 = 0;
    this.all.forEach((o, i) => { const s = fine(p?.spots?.[i], 3) ? p.spots[i] : [this.area.x, this.area.z, 0], at = { x: s[0], z: s[1], yaw: s[2] }; if (o.kind === 'bot') o.start(at); else if (o === this.me) this.stand(at); }); this.equip({}, 'talon'); this.sky = new Drop(this, p?.drop); this.tellSail(); this.few = 99; this.knocked = 0; this.voice.quiet(); this.voice.say('fly', 1.1); this.hud.replaceChildren(el('<div class="spot"><b></b><span>left</span></div>'), el('<div><small>You got</small><b class="mine">0</b></div>'), el('<div class="zone"><small></small><b></b></div>'), el('<div class="score"><small>Score</small><b>00000</b></div>'), el('<div><kbd>G</kbd> menu</div>'));
  }
  cleared() { this.loot?.clear(); this.sky?.dispose(); this.sky = null; }
  finish() { this.voice?.end(); this.voice = null; this.sky?.dispose(); this.sky = null; this.wall3?.dispose(); this.wall3 = null; this.arcade?.end(); this.arcade = null; }
  // ---- in the air
  tellSail() { this.tell({ a: 'sail', d: loadDesign() }); }
  air(dt) { this.sky?.me(dt); }
  hop() { return this.sky?.key() ?? false; }
  open() { this.arcade.show('JUMP!', 'Press the space bar whenever you like', HUES.green, 2.4); this.arcade.chip.count(true); this.voice.say('ramp'); }
  jumped() { this.voice.say('dive', .8); }
  touchdown() { this.arcade.show('GO!', 'Find a weapon', HUES.green, 1.5); this.arcade.chip.count(true); this.voice.say('land'); }
  /** Somebody was knocked out; row: how many in a row, if it was you. */
  called(row, out) { const n = this.left.length, first = !this.knocked++; if (out) return; if (n === 2 && this.few > 2) this.voice.say('last', row ? 1.3 : 0); else if (n === 3 && this.few > 3 && this.all.length > 4) this.voice.say('three_left', row ? 1.3 : 0); else if (n === 5 && this.few > 5 && this.all.length > 7) this.voice.say('five', row ? 1.3 : 0); this.few = Math.min(this.few, n); if (n > 1 && (row || first)) this.voice.say(row >= 4 ? 'many' : row === 3 ? 'three' : row === 2 ? 'two' : first ? 'first' : 'ko'); }
  foes(bot) { return super.foes(bot).filter((o) => !this.sky?.up(o)); }
  bodies() { const s = this.sky; return super.bodies().filter((t) => !s || !this.bots.some((b) => b.target === t && b.air)); }
  /** Nobody is hurt by the zone before everybody is on the ground. */
  burn(dt) { if (!this.sky || this.sky.done) super.burn(dt); }
  /** 3, 2, 1, go. */
  count() { const t = this.clock - .25, n = t < 0 ? null : Math.min(3, Math.floor(t)); if (n === null || n === this.counted || this.clock > 6) return; this.counted = n; const A = this.arcade; A.chip.count(n === 3); if (n < 3) A.show(String(3 - n), '', [HUES.pink, HUES.orange, HUES.yellow][n], .82); else A.show('GO!', 'Find a weapon', HUES.green, 1.5); }
  get left() { return this.all.filter((o) => o.alive && !o.gone); }
  rule(dt) {
    this.sky?.update(dt); this.voice.update(dt); { const h = this.armed.health; if (h < 30 && h > 0 && (this.felt ?? 100) >= 30 && this.me.alive) this.voice.say('low', .5); this.felt = h; }
    this.wall3.update(dt, this.zone, this.drive.night); const z = this.zone; if (!z || this.phase !== 'run') return; const step = z.step * 2 + (z.moving ? 1 : 0); if (step !== this.said2) { this.said2 = step; if (z.moving) { this.arcade.show('ZONE CLOSING!', this.outside ? 'Get back inside' : 'Stay inside', this.outside ? HUES.red : HUES.violet, 1.9); this.arcade.chip.siren(); this.voice.say('zone', .35); } } if (this.outside && !this.sky?.up(this.me)) this.voice.say('outside'); if (this.outside && !this.arcade.big) this.say('Back into the zone!', .8, 'bad');
  }
  /** Is it over? */
  check() {
    if (this.phase !== 'run') return; const l = this.left; if (!this.me.alive && !this.placed) { this.placed = l.length + 1; this.arcade.finish(false, this.placed, this.all.length); this.record(); this.voice.say(this.placed === 2 ? 'second' : 'lost', .5); if (this.top) this.voice.say('best', 2.4); this.arcade.queue.push({ text: `${nth(this.placed)} PLACE`.toUpperCase(), under: `${this.arcade.score} points`, colour: HUES.cyan, seconds: 1.9, t: 0 }); setTimeout(() => { if (!this.gone && this.phase === 'run' && !this.me.alive && !this.drive.use.menu.on) this.results(); }, 3000); }
    if (l.length > 1) return; if (!this.thinks) return; this.tell({ a: 'end', w: l[0]?.id ?? -1 }); this.won(l[0] ?? null);
  }
  won(who) {
    if (this.phase !== 'run') return; this.phase = 'done'; this.zones = null; this.ended = this.clock; this.winner = who; const mine = who === this.me; if (mine) { const s = stored(KEY, saved); s.wins++; store(KEY, s); this.armed.safe = 1e9; this.arcade.finish(true, 1, this.all.length); this.record(); this.voice.say('win', .3); if (this.top) this.voice.say('best', 2.6); } else this.arcade.show(who ? `${who.name} WINS!`.toUpperCase() : 'NOBODY IS LEFT', '', HUES.cyan, 3), this.placed === 2 || this.voice.say('over', .4); setTimeout(() => { if (!this.gone && this.phase === 'done') this.results(); }, mine ? 5200 : 3400);
  }
  /** The best score is kept. */
  record() { const s = stored(KEY, saved), n = this.arcade.score; this.top = n > s.best; if (this.top) { s.best = n; store(KEY, s); } this.bestOf = s.best; }
  round(p) { this.placed = 0; this.counted = null; this.top = false; this.winner = null; super.round(p); }
  told(m, at) {
    if (m.a === 'end' && this.role === 'guest') this.won(at(m.w)); else if (m.a === 'air') this.sky?.heard(m.s);
    else if (m.a === 'sail') { const { garage, net } = this.drive, d = this.theirDesign = readDesign(m.d); if (d.picture) for (const id of garage.other.missing([d.picture])) net?.tellOther({ t: 'need', id }); this.sky?.sail(d); if (!this.greeted) { this.greeted = true; this.tellSail(); } }
  }
  results() {
    const list = [...this.all].sort((a, b) => (b.alive && !b.gone) - (a.alive && !a.gone) || b.out - a.out || b.kills - a.kills), place = this.me.alive ? 1 : this.placed || list.indexOf(this.me) + 1, done = this.phase === 'done', me = this.me; this.drive.use.menu.open({ title: this.winner === me ? 'You won!' : `You finished ${nth(place)} of ${this.all.length}`, text: `Score ${this.arcade.score}${this.top ? ', your best so far' : this.bestOf ? `, best ${this.bestOf}` : ''}. ${me.kills ? `You got ${me.kills}. ` : ''}${done ? (this.winner && this.winner !== me ? `${this.winner.name} was the last one standing.` : '') : `${this.left.length} are still in.`}`, rows: list.map((o, i) => [o, i]).filter(([o, i]) => i < 7 || o === me || (i === 7 && list.indexOf(me) < 8)).map(([o, i]) => [String(i + 1), o.name, `got ${o.kills}`, o.alive && !o.gone ? (done ? 'winner' : 'still in') : this.time(o.out), o === me]), choices: this.choices(true) });
  }
  board() {
    const z = this.zone; this.put('.spot b', String(this.left.length)); this.put('.mine', String(this.me.kills)); this.put('.zone small', !z || z.last ? 'Zone' : z.moving ? 'Zone is closing' : 'Zone closes in'); this.put('.zone b', !z || z.last ? 'smallest' : this.time(z.left));
  }
  /** What lies near you is on the map too. */
  marks(g) { this.sky?.mark(g, this.to); const p = this.me.pos; if (!this.loot) return; for (const it of this.loot.items.values()) { if (it.gone || Math.hypot(it.x - p.x, it.z - p.z) > 45) continue; const [x, y] = this.to(it.x, it.z); g.fillStyle = it.kind === 'medkit' ? '#ff6b6b' : it.kind === 'crate' ? '#6ab8ff' : '#ffd36a'; g.fillRect(x - 4, y - 4, 8, 8); } }
}

/** The edge of the zone: a wall of light that can be seen from everywhere. */
class Wall {
  constructor(root) {
    const g = new THREE.CylinderGeometry(1, 1, 1, 160, 1, true); g.translate(0, .5, 0); this.uniforms = { time: { value: 0 }, r: { value: 1 }, k: { value: 1 }, tall: { value: 46 } }; this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: this.uniforms, vertexShader: 'varying vec2 at;varying vec3 w;uniform float r,tall;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;at=vec2(atan(position.x,position.z)*r,position.y*tall);gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: 'varying vec2 at;varying vec3 w;uniform float time,k,tall;float line(float v,float t){float d=abs(fract(v)-.5);return smoothstep(.5-t-fwidth(v),.5,d);}void main(){float up=1.-at.y/tall;float far=distance(w,cameraPosition);vec2 q=vec2(at.x*.5+at.y*.29,at.y*.58);float net=max(line(q.x,.03),line(q.y,.03));float wave=.5+.5*sin(at.y*.35-time*1.6+sin(at.x*.11)*2.);float close=exp(-far*.045);float a=pow(max(up,0.),2.2)*(.10+.10*wave*wave+.25*close)+net*(.025+.5*close)*up;gl_FragColor=vec4(mix(vec3(.36,.26,1.),vec3(.55,.75,1.),wave*.6)*a*k,1.);\n#include <colorspace_fragment>\n}' })); this.mesh.name = 'Zone'; this.mesh.frustumCulled = false; this.mesh.raycast = () => {}; this.mesh.renderOrder = 6; this.mesh.visible = false; root.add(this.mesh);
  }
  update(dt, z, night) { const m = this.mesh; m.visible = !!z; if (!z) return; m.position.set(z.x, -10, z.z); m.scale.set(z.r, 46, z.r); this.uniforms.time.value += dt; this.uniforms.r.value = z.r; this.uniforms.k.value = 1 - .45 * night; }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
