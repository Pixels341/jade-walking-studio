// Places in the arcade for one person at a time: a seat to rest and eat, a claw machine, the photo booth. They work like the games (game.js), so the other player sees them, too.
import { MathUtils, Vector3 as V } from 'three';
import { TOYS } from './goods.js';
import { EDGE, grab, HIGH, SPEED, TIMES, way } from './claw.js';
import { FLOOR } from './hall.js';
import { clamp, Game, heading, STAND } from './game.js';
import { CLAWS } from './props.js';
import { strip } from './strip.js';

const { sin, cos, min, max, abs, hypot, floor } = Math, { lerp: mix } = MathUtils, ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, num = (x, a, b) => clamp(Number(x) || 0, a, b), n = (...a) => new V(...a).normalize();
/** The way somebody looks who faces a (0: towards the road, turned like in Blender) as a heading of this app. */
const faces = (a) => heading(sin(a), cos(a));

export class SeatGame extends Game {
  constructor(A, st, me, seed, together) {
    super(A, st, me, seed, together); const q = this.plan.spots.seats[st.i]; this.title = 'Taking a break'; this.sits = true; const booth = q.kind === 'bench' && st.top, on = booth ? .10 : 0, yaw = faces(q.a);
    this.a = q.x + sin(q.a) * on; this.b = q.z + cos(q.a) * on; this.yaw = yaw; this.stool = q.kind === 'stool'; this.place = { h: q.h, top: st.top, plate: booth ? .54 : st.top > 1.063 ? .41 : .545 }; this.dir_ = [sin(q.a), cos(q.a)]; this.turn = 0; this.tilt = 0; this.eyes = false;
  }
  stand() { this.root = null; this.walk(1, this.a, this.b, this.yaw, { quick: true }); }
  update(dt) { this.time += dt; }
  out() { const [x, z] = this.dir_; return this.stool ? [this.a - x * .42, this.b - z * .42, this.yaw] : this.place.top ? [this.a + x * .10, this.b + this.away() * .95, this.yaw] : [this.a + x * .62, this.b + z * .62, this.yaw]; }
  /** Out of a booth you slide to the open end. */
  away() { const S = this.plan.spots.seats, q = S[this.st.i], mate = S.find((o) => o !== q && o.x === q.x && o.kind === q.kind && abs(o.z - q.z) < .9); return mate && mate.z > q.z ? -1 : 1; }
  down() { this.A.nibble(); }
  look() { this.eyes = !this.eyes; this.turn = this.tilt = 0; }
  move(dx, dy) { this.turn = this.eyes ? clamp(this.turn - dx * .0023, -1.25, 1.25) : this.turn - dx * .003; this.tilt = clamp(this.tilt - dy * .0022, this.eyes ? -.75 : -.45, .6); }
  tap(code) { if (code === 'Digit1' || code === 'Numpad1') this.A.service.order(this); }
  pose(dt, body, status, live) {
    const q = this.place, E = this.A.eat[0], up = E.lift, k = E.bite && E.bite.o.f.how !== 'toy' ? up : 0, s = sin(this.time * .4), H = E.hands(dt, this.d.visit.mouth()), hy = q.h + .115, foot = this.stool ? [.285, .20, .20] : [0, .36, 0], look = this.eyes ? [-this.tilt * .5, this.turn * .5] : [.03 + .10 * k, .10 * s];
    this.put(); this.body(dt, { seat: 1, hips: [0, hy, this.stool ? .02 : 0], pelvis: [-.10 + .07 * k, 0, 0], torso: [.045 + .14 * k, .012 * s, 0], neck: [.02 + .06 * k, look[1] * .4, 0], head: [look[0], look[1], 0], left: [.115, foot[0], foot[1], foot[2], .10], right: [-.115, foot[0], foot[1] + .035, foot[2], -.08], l: H.l, r: H.r }, body, status, live);
  }
  view() {
    const e = this.d.stage.avatar?.bones.get('head')?.node; if (this.eyes && e) { const w = this.d.walk.root, p = w.localToWorld(this.d.visit.mouth().add(new V(0, .075, -.015))), y = w.rotation.y + this.turn, t = -.24 + this.tilt; return { p, t: p.clone().add(new V(sin(y) * cos(t), sin(t), cos(y) * cos(t))), fov: 62, head: false, kind: 'eyes', quick: 26, soft: 26, blend: .5 }; }
    const h = this.place.h + FLOOR, t = this.spot(this.a + this.dir_[0] * .22, h + .50, this.b + this.dir_[1] * .22), y = this.yaw + .62 + this.turn, up = .30 + this.tilt, L = this.A.lot, far = 1.72, p = new V(); let d = .7; for (; d < far; d += .08) { p.set(t.x + sin(y) * cos(up) * d, t.y + sin(up) * d, t.z + cos(y) * cos(up) * d); if (L.shuts(p)) break; } d -= .08; p.set(t.x + sin(y) * cos(up) * d, t.y + sin(up) * d, t.z + cos(y) * cos(up) * d); return { p, t, fov: 44, kind: 'seat', quick: 12, soft: 9, blend: 1.1 };
  }
  words() { const E = this.A.eat[0], w = this.A.service.waiting; return { turn: '', note: w ? 'Your order is on its way' : E.items.length ? '' : 'Hungry or thirsty? They bring it to you.', keys: `<span><kbd>1</kbd> order</span>${E.items.length ? ` <span><kbd>Space</kbd> ${E.verb.toLowerCase()}</span>` : ''} <span><kbd>V</kbd> ${this.eyes ? 'camera' : 'your own eyes'}</span>` }; }
}

export class ClawGame extends Game {
  constructor(A, st, me, seed, together) { super(A, st, me, seed, together); this.title = 'Claw machine'; this.n = st.i; this.c = this.show.props.claws[this.n]; this.phase = 'aim'; this.left = 25; this.t = 0; this.hello(['cabcoin', .6, CLAWS[this.n], -.95]); this.note = ''; }
  get x() { return CLAWS[this.n]; }
  stand(quick) { this.place(1, quick); }
  place(dt, quick) { this.walk(dt, this.x + .06, -.95 - .84, faces(0), { quick }); }
  out() { return [this.x + .06, -.95 - 1.0, faces(0)]; }
  down() { if (this.me < 0) return; if (this.phase === 'done') { this.again(); return; } if (this.phase === 'aim' && this.time > .5) this.drop(); }
  again() { const P = this.A.service.purse; if (!P.pay()) { this.note = 'No tokens left. The change machine is right beside you.'; return; } this.phase = 'aim'; this.left = 25; this.note = ''; this.sound('cabcoin', .6, this.x, -.95); this.refill(); this.send({ k: 'new' }); }
  /** When most of them are won, somebody puts new ones in. */
  refill() { const c = this.c; if (c.toys.filter((t) => !t.gone).length < 4) for (const t of c.toys) if (t.gone) { t.gone = false; t.fly = null; t.y += .001; } this.show.props.setClaw(this.n); }
  drop() { const c = this.c, r = grab(c.toys, c.u, c.v, Math.random()); this.go(r); this.send({ k: 'drop', u: +c.u.toFixed(3), v: +c.v.toFixed(3), toy: r.k, slip: +r.slip.toFixed(2) }); }
  go(r) { const c = this.c, t = c.toys.find((q) => q.k === r.k && !q.gone); this.from = [c.u, c.v]; this.prey = t ?? null; this.slip = r.slip; this.deep = t ? t.y + .235 : 1.10; this.phase = 'go'; this.t = 0; this.got = false; c.press = 1; this.note = ''; this.sound('clawgo', .5, this.x, -.95); }
  heard(m) { const c = this.c; if (m.k === 'p') { this.to = [num(m.u, ...EDGE.slice(0, 2)), num(m.v, ...EDGE.slice(2))]; } else if (m.k === 'drop') { c.u = num(m.u, EDGE[0], EDGE[1]); c.v = num(m.v, EDGE[2], EDGE[3]); this.to = null; this.go({ k: Math.round(num(m.toy, -1, 7)), slip: num(m.slip, 0, 9) }); } else if (m.k === 'new') { this.phase = 'aim'; this.refill(); } }
  update(dt) {
    this.time += dt; const c = this.c, S = this.show.props; if (this.phase === 'aim') {
      if (this.me >= 0) { const x = this.on('KeyD', 'ArrowRight') - this.on('KeyA', 'ArrowLeft'), z = this.on('KeyS', 'ArrowDown') - this.on('KeyW', 'ArrowUp'), e = 1 - Math.exp(-dt * 14); c.lean[0] += (x - c.lean[0]) * e; c.lean[1] += (z - c.lean[1]) * e; const was = [c.u, c.v]; c.u = clamp(c.u + c.lean[0] * SPEED * dt, EDGE[0], EDGE[1]); c.v = clamp(c.v + c.lean[1] * SPEED * dt, EDGE[2], EDGE[3]); const go = hypot(c.u - was[0], c.v - was[1]) / dt; this.hum('claw', clamp(go / SPEED, 0, 1) * .22, this.x, -.95, 1); if (go > .001 && (this.tell = (this.tell ?? 0) - dt) <= 0) { this.tell = .09; this.send({ k: 'p', u: +c.u.toFixed(3), v: +c.v.toFixed(3) }); } this.left -= dt; if (this.left <= 0) this.drop(); }
      else if (this.to) { const e = 1 - Math.exp(-dt * 9); c.u += (this.to[0] - c.u) * e; c.v += (this.to[1] - c.v) * e; } c.press += (0 - c.press) * min(1, dt * 12); S.setClaw(this.n); return;
    }
    if (this.phase === 'go') {
      const was = this.t, t = this.t = was + dt, at = way(t, this.from, this.deep), past = (x) => was < x && t >= x, p = this.prey; Object.assign(c, at); c.lean[0] *= .9; c.lean[1] *= .9; c.press *= .93; if (t < TIMES.down || (t > TIMES.shut && t < TIMES.over)) this.hum('claw', .24, this.x, -.95, t < TIMES.down ? .8 : 1.15);
      if (past(TIMES.shut - .1)) { this.sound('clawshut', .6, this.x, -.95); if (p) { c.held = p.k; if (this.me >= 0) this.kick(1.5); } }
      const lose = (slip) => { const q = { u: c.u, v: c.v }; c.held = null; p.fly = { p: [c.u, c.y - .275, c.v], r: [0, p.turn, 0], s: 0, slip }; Object.assign(p, q); };
      if (p && c.held !== null && this.slip && t > this.slip && t < TIMES.over) { lose(true); this.sound('aww', .4, this.x, -.95); this.note = 'So close! It slipped.'; } if (p && past(TIMES.open) && c.held !== null) { lose(false); this.got = true; }
      if (p?.fly) { const f = p.fly, low = f.slip ? p.y : .30; f.s += 9 * dt; f.p[1] = max(low, f.p[1] - f.s * dt); f.r[0] += dt * 1.8; f.p[0] = mix(f.p[0], f.slip ? clamp(f.p[0], -.24, .25) : f.p[0], .1); if (f.p[1] <= low) { this.sound('thud', .3, this.x, -.95); if (f.slip) { p.u = max(p.u, p.v > .10 ? -.10 : -.25); p.fly = null; } else { p.gone = true; p.fly = null; } } }
      S.setClaw(this.n); if (t > TIMES.end) { this.phase = 'done'; c.held = null; if (p?.fly) { p.gone = !p.fly.slip; p.fly = null; } S.setClaw(this.n); if (this.me >= 0) { if (this.got) { this.note = `You won the ${TOYS[p.k]}!`; this.pop(`${TOYS[p.k]}!`, '#ffe27a'); this.sound('win', .6, this.x, -.95); this.life?.spark.confetti(this.x, 1.9, -1.9, 50, .5, .5); this.A.service.won(p.k); } else { this.note ||= 'Nothing this time.'; this.sound('cabover', .3, this.x, -.95); } } }
    }
  }
  end() { const c = this.c; if (this.phase === 'go') { if (this.prey && c.held !== null) c.held = null; if (this.prey?.fly) this.prey.fly = null; } Object.assign(c, { y: HIGH, open: 1, held: null, press: 0 }); c.lean[0] = c.lean[1] = 0; this.show?.props.setClaw(this.n); }
  snapshot() { return { gone: this.c.toys.reduce((m, t) => m | (t.gone ? 1 << t.k : 0), 0) }; }
  restore(o) { const g = num(o?.gone, 0, 255) | 0; for (const t of this.c.toys) t.gone = !!(g >> t.k & 1); this.show.props.setClaw(this.n); }
  /** A point of the machine: u to the right for the player, y over the floor, v towards the player. */
  at(u, y, v) { return this.spot(this.x - u, FLOOR + y, -.95 - v); }
  pose(dt, body, status, live) {
    this.place(dt, false); const c = this.c, P = (u, y, v) => this.d.walk.root.worldToLocal(this.at(u, y, v)), l = P(-.17 + c.lean[0] * .028, .855, .515 + c.lean[1] * .028), r = P(.08, .800 - .008 * c.press, .515);
    const lk = P(c.u, c.y - .1, c.v), yaw = clamp(Math.atan2(lk.x, lk.z), -.6, .6), pitch = clamp(Math.atan2(1.5 - lk.y, hypot(lk.x, lk.z)), -.2, .7);
    this.body(dt, { hips: [0, STAND - .008, -.02], pelvis: [.05, 0, 0], torso: [.12, yaw * .12, 0], neck: [pitch * .4, yaw * .4, 0], head: [pitch * .7, yaw * .8, 0], left: [.10, 0, .03], right: [-.105, 0, -.04], l: { p: l, along: n(-.35, -.35, .85), thumb: n(-.80, .45, -.1), curl: .75 }, r: { p: r, along: n(.10, -.45, .88), thumb: n(.95, .20, -.1), curl: .22 } }, body, status, live);
  }
  look() { this.top = !this.top; }
  view() { const c = this.c, s = this.time, o = this.top ? { p: this.at(.95 + .03 * sin(s * .5), 1.70, .95), t: this.at(0, 1.12, 0), fov: 44, body: true } : { p: this.at(.10 + c.u * .25, 1.62 + .008 * sin(s * .6), 1.12), t: this.at(c.u * .45, 1.17 + (c.y - HIGH) * .12, c.v * .3), fov: 46, body: false }; if (this.phase === 'done' && this.got) return { p: this.at(-.74, .92, 1.06), t: this.at(-.14, .54, .36), fov: 46, body: true, head: true, kind: 'won', quick: 3, soft: 2.5 }; return { ...o, head: o.body, kind: this.top ? 'side' : 'front', quick: 7, soft: 4, blend: 1.2 }; }
  words() { const P = this.A.service.purse, T = `${P.tokens} token${P.tokens === 1 ? '' : 's'}`; return this.phase === 'done' ? { turn: T, note: this.note, keys: '<span><kbd>Space</kbd> one more try, 1 token</span>' } : { turn: T, note: this.phase === 'aim' ? `${Math.ceil(this.left)} seconds` : this.note, keys: this.phase === 'aim' ? '<span><kbd>A</kbd> <kbd>D</kbd> <kbd>W</kbd> <kbd>S</kbd> move the claw</span> <span><kbd>Space</kbd> let it down</span> <span><kbd>V</kbd> from the side</span>' : '' }; }
}

const POSES = ['Smile', 'Wave', 'Peace', 'Surprise', 'Cheer', 'Thinking'];
export class BoothGame extends Game {
  constructor(A, st, me, seed, together) { super(A, st, me, seed, together); this.title = 'Photo booth'; this.pictures = []; this.t = -1; this.pick = 0; this.shut = this.show.props.shut; }
  get spotted() { return this.plan.spots.photo[0]; }
  stand() { const q = this.spotted; this.root = null; this.walk(1, q.x, q.z, faces(q.a), { quick: true }); }
  out() { const q = this.plan.spots.photoin[0]; return [q.x, q.z, faces(0)]; }
  down() { if (this.t < 0 && this.time > .9) { if (this.sheet) { this.sheet.remove(); this.sheet = null; } this.pictures = []; this.t = 0; this.send({ k: 'go' }); this.sound('cabcoin', .5, 6.9, -29.2); } }
  tap(code) { const k = /^Digit([1-6])$/.exec(code)?.[1]; if (k) this.pick = k - 1; }
  heard(m) { if (m.k === 'flash') this.flash = 1; }
  update(dt) {
    this.time += dt; const S = this.show.props, was = this.t; S.drape(S.shut + (1 - S.shut) * (1 - Math.exp(-dt * 5))); if (!this.rang) { this.rang = true; this.sound('curtain', .5, 7.2, -28.8); } this.flash = max(0, (this.flash ?? 0) - dt * 3.2); if (this.t < 0 || this.me < 0) return; const t = this.t = was + dt, k = floor(t / 3.2), f = t - k * 3.2; if (k > 3) { if (t > 13.4) this.done(); return; }
    const g = floor(f); if (g !== this.beat && f < 3) { this.beat = g; this.pop(String(3 - g), '#ffffff'); this.sound('cabcount', .4, 6.9, -29.2); } if (f > 3 && this.shot !== k) { this.shot = k; this.beat = -1; this.flash = 1; this.snap = true; this.sound('flash', .7, 6.9, -29.2); this.send({ k: 'flash' }); }
  }
  /** Right after a picture has been drawn: keeps it. */
  drawn(canvas) { if (!this.snap) return; this.snap = false; const c = document.createElement('canvas'); c.width = 480; c.height = 360; const w = canvas.width, h = canvas.height, q = min(w / 4, h / 3), W = q * 4 * .92, H = q * 3 * .92; c.getContext('2d').drawImage(canvas, (w - W) / 2, (h - H) / 2, W, H, 0, 0, 480, 360); this.pictures.push(c); document.body.classList.add('arcade-flash'); setTimeout(() => document.body.classList.remove('arcade-flash'), 60); this.pick = (this.pick + 1) % POSES.length; }
  done() { this.t = -1; this.shot = undefined; this.sound('ticket', .5, 6.7, -28.7); this.sheet = strip(this.pictures, this.d); this.A.service.strip = this.pictures; }
  end() { this.sheet?.remove(); this.sheet = null; this.show?.props.drape(0); this.sound('curtain', .4, 7.2, -28.8); this.face_(null); }
  /** The face that belongs to the pose. */
  face_(k) { const m = this.d.stage.avatar?.vrm.expressionManager; if (!m) return; if (k !== null || this.faced) for (const name of ['happy', 'surprised', 'relaxed']) m.setValue(name, 0); this.faced = k !== null; const e = { 0: ['happy', .75], 1: ['happy', .5], 2: ['relaxed', .6], 3: ['surprised', .8], 4: ['happy', 1] }[k]; if (e) m.setValue(...e); }
  pose(dt, body, status, live) {
    const q = this.spotted, hy = q.h + .115, k = this.pick, T = this.time, busy = this.t >= 0 || this.sheet === undefined, e = (this.mixed = (this.mixed ?? 0) + ((busy ? 1 : 0) - (this.mixed ?? 0)) * min(1, dt * 6)); this.was_ = this.was_ === undefined ? k : this.was_; if (this.was_ !== k) { this.was_ = k; this.fresh = 0; } this.fresh = min(1, (this.fresh ?? 0) + dt * 3.4); const f = ease(this.fresh) * e; this.put(); const lap = (g) => ({ p: new V(g * .105, hy + .06, .29), along: n(-g * .22, -.10, .97), thumb: n(-g * .95, .12, -.2), curl: .32 }), to = (a, o) => ({ p: a.p.clone().lerp(o.p, f), along: a.along.clone().lerp(o.along, f).normalize(), thumb: a.thumb.clone().lerp(o.thumb, f).normalize(), curl: mix(a.curl, o.curl, f) }), up = hy + .60, w = sin(T * 9) * .05;
    let l = lap(1), r = lap(-1), head = [0, 0, 0], tor = [.02, 0, 0]; const palm = (g, x, y, z, c = .08) => ({ p: new V(g * x, y, z), along: n(-g * .05, 1, .1), thumb: n(-g, 0, .1), curl: c });
    if (k === 1) { r = to(r, palm(-1, .27 + w, up + .02, .24)); head = [0, 0, -.08 * f]; } else if (k === 2) { r = to(r, palm(-1, .19, up, .26, .30)); head = [.03, 0, .10 * f]; } else if (k === 3) { l = to(l, palm(1, .12, up - .02, .17, .15)); r = to(r, palm(-1, .12, up - .02, .17, .15)); head = [-.06 * f, 0, 0]; } else if (k === 4) { l = to(l, palm(1, .30, up + .20 + .4 * w, .12, 1.5)); r = to(r, palm(-1, .30, up + .20 - .4 * w, .12, 1.5)); tor = [-.04, 0, .03 * sin(T * 5)]; } else if (k === 5) { r = to(r, { p: new V(-.045, up - .16, .19), along: n(.42, .80, .05), thumb: n(.2, .5, -.8), curl: .9 }); head = [.05, .22 * f, -.06 * f]; }
    this.body(dt, { seat: 1, hips: [0, hy, 0], pelvis: [-.06, 0, 0], torso: tor, neck: [.0, 0, 0], head, left: [.12, .0, .30, 0, .10], right: [-.12, .0, .33, 0, -.08], l, r }, body, status, live); this.face_(k);
  }
  view() { const q = this.spotted, h = FLOOR + q.h + .70; return { p: this.spot(6.31, h - .02, q.z), t: this.spot(q.x, h - .045, q.z), fov: 52, kind: 'lens', quick: 9, soft: 9, blend: 1.3 }; }
  words() { return { turn: this.t >= 0 ? `Picture ${min(4, floor(this.t / 3.2) + 1)} of 4` : '', note: this.t >= 0 ? POSES[this.pick] : this.sheet ? 'Your pictures are ready.' : 'Four pictures on one strip', keys: `${this.t < 0 ? `<span><kbd>Space</kbd> ${this.sheet ? 'new pictures' : 'start'}</span>` : ''} <span><kbd>1</kbd> to <kbd>6</kbd> choose a pose</span>` }; }
}
