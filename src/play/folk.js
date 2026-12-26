// People to talk to: whoever you are not. One looks after the paint shop, one after the games, one is the barber. They look at you, wave, answer, and come along when asked.
import * as THREE from 'three';
import { PEOPLE, personById } from '../people.js';
import { CARS } from '../drive/cars.js';
import { PLACES } from '../drive/places.js';
import { Body, loadLite, nameTag } from './body.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = (l) => l[Math.floor(Math.random() * l.length)];
/** Where they stand: x, z, and which way they look. */
const SPOTS = { now: { shop: [-20.9, 26.2, 2.75], games: [-20.6, 9.6, 2.2], barber: [-14.7, -63.2, 1.35] }, fifties: { shop: [-37.6, 4.4, 1.2], games: [-20.6, 9.6, 2.2] } };
const HELLO = { shop: ['Hello! Bring your car in whenever you like.', 'Hi there. New paint makes any car faster. That is my opinion, anyway.', 'Good to see you. What shall we do with your car today?'], games: ['Hey! Do you want to play something?', 'There you are. The track is ready, and so are the others.', 'Hi! Pick a game and I will set it up.'], barber: ['Welcome to Fresh Cuts! Take any chair you like.', 'Hello! What will it be today? Everything is possible, really everything.', 'Good to see you. A little off the top, or something completely new?'] };
const TALK = {
  jade: ['I like the convertible best. Everything looks better with the roof down.', 'If you hold V you can look all the way around yourself. I do it all the time.', 'I once sat on every stool in the diner. The third one from the door is the best.'],
  d: ['The Timewing needs a long straight road. Eighty-eight on the dial, then hold on tight.', 'Hold F and push toward a door, and you get in on that side. Saves you walking around.', 'The rifle is for distance. For everything else there is the pistol.'],
  robin: ['Hold C to stay low. People look for a head, not for a hat behind a wall.', 'The hose at the car wash reaches all the way around your car. Do the wheels last.', 'M opens the map. The coast road is the long way round, and the better one.'],
  pixels: ['Press X if somebody is hiding on your left. You will see around the corner first.', 'My best lap was a clean one. The slow corners are where races are won.', 'A claymore only looks one way. Put it down with the front toward the door.'],
};
const PAST = ['It is 1955 and gas costs 29 cents a gallon. Fill it up.', 'Everybody comes to the diner on a Saturday. Try the cherry pie.', 'They say there will be a man on the moon one day. In a car, probably.'];

export class Folk {
  constructor(play) { this.play = play; this.drive = play.drive; this.list = []; this.view = new THREE.Frustum(); this.M = new THREE.Matrix4(); }
  /** Who can be there: the people that neither of the players is. */
  get free() { const me = this.drive.stage.avatar?.person, they = this.drive.remote ? this.drive.theirWho ?? 'jade' : null; return PEOPLE.map((p) => p.id).filter((id) => id !== me && id !== they && id !== this.drive.tennis?.cpu?.set.person); }
  /** Puts the right people in the right places; called when anything about it changed. */
  async set() {
    const { drive: d } = this, spots = SPOTS[d.world?.era], want = !d.active || !spots || this.play.busy ? [] : this.free.slice(0, spots.barber ? 3 : 2), roles = want.length === 1 ? ['games'] : spots?.barber ? (want.length === 2 ? ['games', 'barber'] : ['shop', 'games', 'barber']) : ['shop', 'games'], key = want.join() + '|' + d.world?.era + '|' + this.play.busy; if (key === this.key) return; this.key = key;
    for (const f of this.list) this.leave(f); this.list = []; for (const [i, who] of want.entries()) { const set = await loadLite(who).catch((e) => { console.error(e); return null; }); if (!set || this.key !== key) return; this.come(set, who, roles[i], spots[roles[i]]); }
  }
  come(set, who, role, [x, z, yaw]) {
    const { drive: d } = this, body = new Body(set, d.world.root, { name: personById(who).name }), f = { body, who, role, home: V(x, 0, z), yaw, met: false, near: 0, said: 0 }; body.put(x, d.map.height(x, z), z, yaw); f.tag = nameTag(body.name); d.world.root.add(f.tag); f.solid = d.map.addSolid(x, z, .26, 1e3); f.solid.who = true;
    f.use = d.use.add({ at: () => body.position, r: 2.1, words: () => (this.play.busy ? null : `Talk to ${body.name}`), go: () => this.talk(f) }); this.list.push(f); body.hidden = true; d.stage.compiled(body.root).then(() => { body.hidden = false; }); return f;
  }
  leave(f) { this.drive.use.remove(f.use); f.body.dispose(); f.tag.material.map.dispose(); f.tag.material.dispose(); f.tag.removeFromParent(); f.solid.off = true; }
  clear() { for (const f of this.list) this.leave(f); this.list = []; this.key = null; }

  // ---------------------------------------------------------------- talking
  say(f, text) { f.talk = 1.2 + text.length * .045; return text; }
  talk(f, text) {
    const { drive: d } = this, past = d.world.era === 'fifties', line = text ?? this.say(f, pick(HELLO[past && f.role === 'shop' ? 'games' : f.role])), menu = d.use.menu, name = f.body.name, again = (t) => { this.talk(f, this.say(f, t)); return true; }; f.met = true;
    const follow = f.follow ? { text: 'Wait here', go: () => { f.follow = false; return again('All right, I will be here.'); } } : { text: 'Come with me', go: () => { f.follow = true; f.body.wave = 0; d.toast(`${name} comes along. Talk to ${name} again to stop.`, 'info', 4000); } };
    const chat = { text: 'What is new?', go: () => again(this.next(f, past)) }, bye = { text: 'See you', go: () => { f.body.wave = 1.9; } };
    const jobs = f.role === 'barber' ? [{ text: 'Do my hair, please', note: '12 styles, 16 colors', go: () => { d.venues.barber.sit(d.venues.barber.free()); } }] : f.role === 'shop' && !past ? [{ text: 'Paint my car', note: 'drives into the shop', go: () => { d.garage.go(); } }, { text: 'I want to drive something else', note: 'nine cars, a dirt bike and a four-wheeler', go: () => { this.cars(f); return true; } }] : [{ text: 'Let us play a game', note: 'race or battle royale', go: () => { this.play.games(f.body.position); return true; } }, { text: 'Take me to another time', go: () => { this.play.times(f.body.position); return true; } }];
    menu.open({ title: name, text: `“${line}”`, at: f.body.position, choices: f.role === 'barber' ? [...jobs, chat, bye] : [...jobs, chat, follow, bye] });
  }
  next(f, past) { const l = past ? [...PAST, ...TALK[f.who]] : TALK[f.who]; return l[f.said++ % l.length]; }
  cars(f) { const d = this.drive; d.use.menu.open({ title: f.body.name, text: '“Of course. Which one?”', at: f.body.position, choices: CARS.map((c) => ({ text: c.name, note: c.id === d.model ? 'yours now' : '', off: c.id === d.model, go: () => { d.pickCar(c.id); } })) }); }

  // ---------------------------------------------------------------- every frame
  update(dt) {
    const { drive: d } = this; if (!this.list.length) return; const cam = d.stage.camera, me = d.walk.root.position, foot = d.state === 'foot', eye = foot ? V(me.x, me.y + (d.stage.avatar?.headHeight ?? 1.45), me.z) : V(d.hostCar.x, d.hostCar.y + 1.2, d.hostCar.z); this.view.setFromProjectionMatrix(this.M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const f of this.list) {
      const job = f.role === 'barber' ? this.barber(f) : null, b = f.body, p = b.position, far = Math.hypot(eye.x - p.x, eye.z - p.z), seen = b.view(cam, this.view); let go = null, run = 0, face = f.yaw;
      const to = f.follow && foot ? V(me.x - p.x, 0, me.z - p.z) : V(f.home.x - p.x, 0, f.home.z - p.z), gap = to.length(), stop = f.follow && foot ? 1.7 : f.role === 'barber' ? .10 : .25; f.going = gap > stop + (f.going ? 0 : f.role === 'barber' ? .22 : .9);
      if (f.follow && gap > 45) { const back = d.walk.root.rotation.y, q = d.map.standing(V(me.x - Math.sin(back) * 3, 0, me.z - Math.cos(back) * 3)); b.put(q.x, d.map.height(q.x, q.z), q.z, back); } else if (f.going) { go = to.divideScalar(gap); run = gap > 5 ? Math.min(1, (gap - 5) / 6 + .3) : 0; if (gap < 2.2 && !f.follow) go.multiplyScalar(.6); this.round(p, go); face = null; } else if (f.follow || (far < 3.2 && d.use.menu.on)) face = Math.atan2(eye.x - p.x, eye.z - p.z);
      f.talk = Math.max(0, (f.talk ?? 0) - dt); if (job && !f.going) face = Math.atan2(job.p.x - p.x, job.p.z - p.z); if (!f.met && far < 7 && far > 2.4 && foot) { f.met = true; b.wave = 1.9; } if (far > 30) f.met = false;
      b.step(dt, { go, run, face, look: job ? job.p : far < 9 ? eye : null, work: job && !f.going ? job : null, talk: Math.min(1, f.talk * 2), detail: !b.root.visible ? (f.going ? .6 : .05) : seen < (f.going || f.talk || b.wave ? 25 : 9) ? 1 : seen < 60 ? .6 : .2 }); f.solid.off = true; d.map.keepOut(p, .26); for (const c of [d.car, d.remote?.car]) if (c && !c.gone) c.pushOut(p); const y = d.visit.floor(p) ?? d.map.height(p.x, p.z); p.y += (y - p.y) * (1 - Math.exp(-dt * 16)); f.solid.off = false; f.solid.x = p.x; f.solid.z = p.z; f.solid.top = p.y + 1.7; this.move(f);
      const near = seen < 14 && b.root.visible; f.tag.visible = near; if (near) { const s = THREE.MathUtils.clamp(seen * .05, .2, .5); f.tag.scale.set(s, s * .328, 1); f.tag.position.set(p.x, p.y + b.set.height + .16, p.z); f.tag.material.opacity = THREE.MathUtils.clamp((seen - 1.2) / 1, 0, 1) * THREE.MathUtils.clamp((14 - seen) / 4, 0, 1); }
    }
  }
  /** The barber stands beside the chair where somebody sits, and else near the door. */
  barber(f) { const d = this.drive, B = d.venues?.barber, job = B?.job, L = B?.lot; if (!L) return null; if (job) f.home.copy(L.spot(-2.16, B.stations[job.i] + .36, 0)); else f.home.set(SPOTS.now.barber[0], 0, SPOTS.now.barber[1]); return job; }
  /** Goes round whatever stands in the way. */
  round(p, go) { const { map } = this.drive; for (const o of map.near(p.x + go.x, p.z + go.z)) { if (o.who || o.house?.rooms || o.top < p.y + .4) continue; const dx = o.x - p.x, dz = o.z - p.z, a = dx * go.x + dz * go.z, r = o.r + .5; if (a < 0 || a > 2.4 + o.r) continue; const s = dx * go.z - dz * go.x; if (Math.abs(s) > r) continue; const k = (s > 0 ? -1 : 1) * (1 - Math.max(0, a - o.r) / 2.4) * 1.6, x = go.x + go.z * k, z = go.z - go.x * k, n = Math.hypot(x, z) || 1; go.x = x / n; go.z = z / n; } }
  /** The map keeps solid things in squares of 12 m; somebody who walks changes the square. */
  move(f) { const { map } = this.drive, key = Math.floor(f.solid.x / 12) + ':' + Math.floor(f.solid.z / 12); if (f.cell === key) return; const old = map.cells.get(f.cell ?? Math.floor(f.home.x / 12) + ':' + Math.floor(f.home.z / 12)); if (old?.includes(f.solid)) old.splice(old.indexOf(f.solid), 1); if (!map.cells.has(key)) map.cells.set(key, []); if (!map.cells.get(key).includes(f.solid)) map.cells.get(key).push(f.solid); f.cell = key; }
}
export { PLACES };
