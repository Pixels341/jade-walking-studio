// Eating and drinking in the arcade, for you and for the other player: where every cup and bag is (on the table, on a tray, in the hand), and the way of the hand to the mouth.
// The things lie in the hand as the bones of that person say, so the other player's snack is where their hand is, too.
import { Matrix4, Quaternion as Q, Vector3 as V } from 'three';
import { FOOD, known, VERB } from './goods.js';

const { min, max, PI, sin } = Math, clamp = (x, a, b) => min(b, max(a, x)), ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, X = new V(1, 0, 0), Y = new V(0, 1, 0), v = (a) => new V(...a);
const turn = (yaw, tilt = 0) => new Q().setFromAxisAngle(X, tilt).multiply(new Q().setFromAxisAngle(Y, yaw));
/** The way of a bite, in seconds. In the hand it only has to go up and down. */
const TABLE = { grab: .50, up: 1.06, bite: 1.28, down: 1.58, put: 2.08, end: 2.52 }, HAND = { grab: 0, up: .56, bite: .80, down: 1.06, put: 1.56, end: 1.60 }, PICK = { grab: .36, up: .86, bite: 1.00, down: 1.16, put: 1.5, end: 1.6 };
const HOW = { toy: { along: v([.62, .10, .78]).normalize(), thumb: v([.05, 1, 0]).normalize(), curl: .60 }, sip: { along: v([.72, .02, .69]).normalize(), thumb: v([0, 1, 0]), curl: .58 }, bite: { along: v([.50, .30, .81]).normalize(), thumb: v([.20, .82, -.42]).normalize(), curl: .56 }, pick: { along: v([.38, -.45, .80]).normalize(), thumb: v([.80, .45, -.05]).normalize(), curl: .74 } };
/** Fingertips at the lips: the hand comes from below, the palm looks at the face. */
const LIPS = { along: v([.72, .47, -.51]).normalize(), thumb: v([-.35, .89, .29]).normalize() };
const flip = (h) => ({ along: h.along.clone().setX(-h.along.x), thumb: h.thumb.clone().setX(-h.thumb.x), curl: h.curl });
const PALM = { l: { along: v([-.12, 0, 1]).normalize(), thumb: v([1, .1, .1]).normalize(), curl: .16 }, r: { along: v([.12, 0, 1]).normalize(), thumb: v([-1, .1, .1]).normalize(), curl: .16 } };
/** Where things stand on a tray: to the left, forward. */
const PLACES = [[.045, -.045], [-.125, .035], [.125, .060]];

export class Eater {
  constructor(A, mine) { this.A = A; this.d = A.drive; this.mine = mine; this.items = []; this.bite = null; this.off = new V(); this.k = 0; this.first = mine ? 0 : 3; }
  get things() { return this.A.show?.things ?? null; }
  /** bones(name): the joints as they are seen. */
  bone(n) { return this.mine ? this.d.stage.avatar?.vrm.humanoid.getRawBoneNode(n) ?? null : this.d.remote?.limb(n)?.raw ?? null; }
  get root() { return this.mine ? this.d.walk.root : this.d.remote?.root ?? null; }
  /** Standing with it, sitting with it, or it is out of sight. */
  get how() {
    const A = this.A, r = this.root, d = this.d; if (!r || !A.lot?.within(r.position, .5)) return 'away'; if (this.mine) { if (d.state === 'foot') return d.armed?.out || d.walk.prone?.on ? 'away' : 'stand'; return A.mine?.sits ? 'sit' : 'away'; }
    if (!d.remote.group.visible || !d.remote.body.scene.visible || d.remote.flags.aboard || d.remote.flags.riding) return 'away'; return A.theirs?.sits ? 'sit' : A.there ? 'away' : 'stand';
  }
  get seat() { return this.mine ? A_(this.A.mine) : A_(this.A.theirs); }
  /** A table in front, the lap with a tray on it, the hands with a tray, or one thing in the hand. */
  get where() { const h = this.how; if (h === 'away') return h; const s = h === 'sit' ? this.seat : null; if (s?.top && !(this.items.length === 1 && this.items[0].f.how === 'toy')) return 'table'; return this.items.length > 1 ? (s ? 'lap' : 'tray') : 'hand'; }

  // ---------------------------------------------------------------- what there is
  add(id, left) { if (!known(id) || this.items.length >= 3) return false; const f = FOOD[id], slot = [0, 1, 2].find((i) => !this.items.some((x) => x.slot === i)); const o = { id, f, slot, left: clamp(left ?? f.bites, 1, f.bites), h: 0 }; this.items.push(o); this.look(o); return true; }
  /** The copies this person holds; only what can be bitten needs its own surface. */
  copy(o) { return this.things?.own(o.f.model ?? 'af_' + o.id, o.f.cuts ? this.first + o.slot : null, 'p' + (this.first + o.slot)); }
  take(o) { if (this.bite?.o === o) this.stop(); this.copy(o)?.hide(); this.items = this.items.filter((x) => x !== o); }
  clear() { this.stop(); for (const o of [...this.items]) this.take(o); this.tray?.hide(); }
  /** The bites that are missing by now. */
  look(o) { const c = this.copy(o); if (!c || !o.f.cuts) return; const n = o.f.cuts.length, gone = Math.floor((o.f.bites - o.left) / o.f.bites * (n + .999)); c.bites(o.f.cuts.slice(0, gone)); }
  /** What the next bite is taken of: whatever there is more of, in turn. */
  get next() { const L = this.items; return L.length ? L[(this.turn ?? 0) % L.length] : null; }
  start(o) { if (this.bite || !o || this.how === 'away') return false; if (this.where === 'tray') return false; this.turn = (this.turn ?? 0) + 1; const table = this.where !== 'hand'; this.bite = { o, t: 0, T: o.f.how === 'pick' ? (table ? TABLE : PICK) : table ? TABLE : HAND, table }; this.off.set(0, 0, 0); this.aim = null; return true; }
  stop() { const b = this.bite; this.bite = null; if (b?.o.f.piece) this.things?.own(b.o.f.piece, null, 'q' + this.first).hide(); }
  /** For the sentence on the screen. */
  get verb() { const o = this.next; return !o ? '' : o.f.how === 'toy' ? `${VERB[o.f.act]} your ${o.f.name.toLowerCase()}` : o.f.how === 'sip' ? `Drink your ${o.f.name.toLowerCase()}` : o.f.how === 'pick' ? `Eat some ${o.f.name.toLowerCase()}` : `Take a bite of your ${o.f.name.toLowerCase()}`; }

  // ---------------------------------------------------------------- where things are, seen from the person: x to the left, y up, z forward
  /** The place of an item that nobody holds: { p, q }. */
  rest(o) {
    const s = this.seat, w = this.where, i = this.items.indexOf(o), L = this.items.length > 1, y = w === 'table' ? s.top : s ? s.h + .185 : 1.02, z = w === 'table' ? s.plate : s ? .36 : .37, [a, b] = L ? PLACES[i] : o.f.how === 'sip' ? [-.17, .02] : [0, 0], sip = o.f.how === 'sip', t = L ? .0075 : 0;
    if (o.f.stand) { const q = turn(0, 1.42); return { p: new V(a, y + t + .034, z + b - .10), q }; } return { p: new V(a, y + t, z + b), q: turn(sip ? PI + .5 : o.id === 'hotdog' || o.id.startsWith('bar') ? .25 : PI + (L ? .3 : 0)) };
  }
  /** The palm and the fingertips of a hand. */
  hand(side) {
    const g = (n) => this.bone(side + n)?.getWorldPosition(new V()) ?? null, r = this.root, w = g('Hand'), m = g('MiddleProximal'), i = g('IndexProximal'), l = g('LittleProximal'); if (!w) return null; if (!m || !i || !l) { const p = r.worldToLocal(w.clone()); return { p, n: new V(0, 1, 0), tip: p.clone() }; } r.updateMatrixWorld(true);
    for (const x of [w, m, i, l]) r.worldToLocal(x); const n = m.clone().sub(w).cross(i.clone().sub(l)).normalize().multiplyScalar(side === 'left' ? 1 : -1), p = w.clone().lerp(m, .80), ends = ['Index', 'Thumb'].map((f) => { const b = g(f + 'Distal'), a = g(f + (f === 'Thumb' ? 'Proximal' : 'Intermediate')); return a && b ? r.worldToLocal(b).clone().lerp(r.worldToLocal(a), -.75) : null; }), tip = ends[0] && ends[1] ? ends[0].lerp(ends[1], .5) : p.clone().addScaledVector(n, .04); return { p, n, tip };
  }
  /** The point where something is held. */
  point(h, f) { return f.how === 'pick' || f.r < .016 ? h.tip.clone() : h.p.clone().addScaledVector(h.n, .016 + f.r); }
  /** How far up the bite is: 0 at the table, 1 at the mouth. */
  get lift() { const b = this.bite; return b ? ease((b.t - b.T.grab) / (b.T.up - b.T.grab)) * (1 - ease((b.t - b.T.down) / (b.T.put - b.T.down))) : 0; }

  // ---------------------------------------------------------------- my own hands
  /** Both hands for this moment: { l, r }, each { p, along, thumb, curl } or null for one that is free. mouth: seen from the person. */
  hands(dt, mouth) {
    const w = this.where, s = this.seat, b = this.bite, k = this.lift; if (w === 'away') return { l: null, r: null }; const R = (h, p) => ({ p, along: h.along.clone(), thumb: h.thumb.clone(), curl: h.curl });
    if (w === 'tray') return { l: R(PALM.l, new V(.165, .985, .36)), r: R(PALM.r, new V(-.165, .985, .36)) };
    const table = w !== 'hand', low = s ? s.h + .115 : 0, top = table ? (w === 'table' ? s.top : s.h + .185) : 0, one = this.items[0], out = {}, lap = (g) => ({ p: new V(g * .105, low + .055, .30), along: v([-g * .22, -.10, .97]).normalize(), thumb: v([-g * .95, .12, -.2]).normalize(), curl: .32 }), lie = (g) => ({ p: new V(g * .155, top + .030, w === 'table' ? s.plate - .10 : .27), along: v([-g * .55, .04, .83]).normalize(), thumb: v([-g * .78, .10, -.62]).normalize(), curl: .24 });
    if (s && !one) return w === 'table' ? { l: lie(1), r: lie(-1) } : { l: lap(1), r: lap(-1) };
    if (table) { out.l = lie(1); out.r = lie(-1); if (w === 'lap') out.l = R(PALM.l, new V(.185, top - .045, .36)); }
    else if (one) { const base = s ? new V(-.15, low + .22, .30) : new V(-.19, 1.07, .27), box = one.f.how === 'pick'; if (box) { out.l = R(flip(HOW.sip), new V(-base.x - .05, base.y + .02, base.z + .02)); out.r = b ? { p: new V(-.16, base.y + .06, base.z), ...rest(HOW.pick) } : null; } else { out.r = R(HOW[one.f.how], base); out.l = s ? lap(1) : null; } }
    if (!b) { this.aim = null; this.off.multiplyScalar(Math.exp(-dt * 6)); return out; }
    // the goal of the thing itself, then the hand is moved until the thing is there
    const f = b.o.f, T = b.T, toy = f.how === 'toy', H = HOW[f.how], on = table || f.how === 'pick' ? ease(b.t / (T.grab * .8)) : 1, off = table || f.how === 'pick' ? ease((b.t - T.put) / (T.end - T.put)) : 0, hold = on * (1 - off), pick = f.how === 'pick', at = this.frame(b.o), grip = pick ? v([.004, f.top, 0]) : v(f.grip), from = table || pick ? grip.applyQuaternion(at.q).add(at.p) : out.r.p.clone(), end = pick ? new Q() : turn(f.yaw, f.tilt), up = pick ? mouth.clone().add(new V(0, -.004, .014)) : mouth.clone().add(new V(0, 0, .004)).sub(v(f.tip ?? f.grip).sub(v(f.grip)).applyQuaternion(end)); if (toy) up.copy({ hug: new V(-.045, mouth.y - .24, .20), lift: new V(-.16, mouth.y + .34, .16), wave: new V(-.26 + .10 * sin(b.t * 9), mouth.y + .10, .22), bounce: new V(-.20, 1.12, .34) }[f.act]);
    if (f.how === 'bite') up.z += .010 * (f.bites - b.o.left) / f.bites; const goal = from.clone().lerp(up, k); goal.y += .035 * sin(PI * k); if (b.t < T.grab) goal.y += .05 * sin(PI * on) * (1 - k);
    const h = this.hand('right'); if (h && hold > .5 && this.aim) { /* the hand is still where the last picture had it */ const e = this.aim.sub(this.point(h, f)); this.off.addScaledVector(e, 1 - Math.exp(-dt * 13)); if (this.off.length() > .26) this.off.setLength(.26); } this.aim = goal.clone(); const was = out.r ?? { p: from.clone(), ...rest(H) }, p = goal.add(this.off), along = pick ? H.along.clone().lerp(LIPS.along, k).normalize() : H.along.clone(), thumb = pick ? H.thumb.clone().lerp(LIPS.thumb, k).normalize() : H.thumb.clone(), q = pick ? new Q() : new Q().setFromAxisAngle(X, clamp(f.tilt, -.7, 0) * k);
    out.r = { p: was.p.clone().lerp(p, hold), along: was.along.clone().lerp(along.applyQuaternion(q), hold).normalize(), thumb: was.thumb.clone().lerp(thumb.applyQuaternion(q), hold).normalize(), curl: mix(was.curl, H.curl, hold) }; if (f.act === 'hug') { const e = up.clone().add(new V(.10, .03, .05)); out.l = { p: new V(.20, up.y - .30, .16).lerp(e, k), along: v([-.86, .20, .46]).normalize(), thumb: v([.10, .95, -.2]).normalize(), curl: .35, k }; } return out;
  }
  /** Where an item is while the hand does not carry it, or while the left hand holds the box. */
  frame(o) { if (this.where !== 'hand') return this.rest(o); const h = this.hand(o.f.how === 'pick' ? 'left' : 'right'), q = turn(o.f.how === 'pick' ? PI : o.f.yaw, 0); if (!h) return { p: new V(0, 1, .3), q }; return { p: this.point(h, { ...o.f, how: '' }).sub(v(o.f.grip).applyQuaternion(q)), q }; }
  /** Raises the arms of somebody who stands or walks with something. */
  carry(dt, body) {
    const on = this.how === 'stand' && this.items.length > 0; this.k = clamp(this.k + (on ? dt : -dt) * 3.4, 0, 1); if (!this.k) return; const hold = this.A.holder; if (!hold) return; if (on) this.last = this.hands(dt, this.d.visit.mouth()); const L = this.last; if (!L) return; const bob = this.d.walk.step ? .006 * sin((this.d.walk.phase ?? 0) * 2) : 0;
    if (L.l) hold.touch(body.deltas, body.offset, 'left', L.l.p.clone().setY(L.l.p.y + bob), ease(this.k) * (L.l.k ?? 1), L.l); if (L.r) hold.touch(body.deltas, body.offset, 'right', L.r.p.clone().setY(L.r.p.y + bob), ease(this.k), L.r);
  }

  // ---------------------------------------------------------------- every frame, when the bodies stand as they will be seen
  tick(dt) {
    const T = this.things, r = this.root; if (!T) return; const w = this.where; if (!this.items.length || w === 'away' || !r) { if (this.shown) { this.shown = false; this.stop(); for (const o of this.items) this.copy(o).hide(); this.tray?.hide(); } return; } this.shown = true; r.updateMatrixWorld(true);
    const b = this.bite, G = this.A.show.live, M = (this.M ??= new Matrix4()).copy(G.matrixWorld).invert().multiply(r.matrixWorld), put = (c, p, q, s = 1) => c.put(0, new Matrix4().compose(p, q, new V(s, s, s)).premultiply(M));
    const many = this.items.length > 1; if (many) { this.tray ??= T.add('af_tray', 1, { far: 3 }); let p; if (w === 'tray') { const a = this.hand('left'), c = this.hand('right'); p = a && c ? a.p.lerp(c.p, .5).add(new V(0, .022, .02)) : new V(0, 1, .4); this.mid = p; } else p = new V(0, w === 'table' ? this.seat.top : this.seat.h + .178, w === 'table' ? this.seat.plate : .36); put(this.tray, p, new Q()); } else this.tray?.hide();
    if (b) this.go(dt, b, put); for (const o of this.items) {
      const c = this.copy(o); let at = this.frame(o); if (w === 'tray') { const q = this.rest(o); at = { p: this.mid.clone().add(new V(q.p.x, .0075 + (o.f.stand ? .034 : 0), q.p.z - .37)), q: q.q }; }
      if (b?.o === o && o.f.how !== 'pick') { const h = this.hand('right'), k = this.lift, free = b.table ? ease((b.t - b.T.grab) / .10) * (1 - ease((b.t - b.T.put + .10) / .10)) : 1; if (h && free > 0) { const q = b.table ? at.q.clone().slerp(turn(o.f.yaw, 0), min(1, k * 2.5)) : turn(o.f.yaw, 0), e = turn(o.f.yaw, o.f.tilt); q.slerp(e, k); const p = this.point(h, o.f).sub(v(o.f.grip).applyQuaternion(q)); at = { p: at.p.clone().lerp(p, free), q: at.q.clone().slerp(q, free) }; } }
      if (b?.o === o && o.f.act === 'bounce') { const u = clamp((b.t - .42) / .66, 0, 1); at.p.y -= 4 * u * (1 - u) < .001 ? 0 : (at.p.y - .032) * (1 - Math.abs(2 * u - 1) ** 2); }
      put(c, at.p, at.q, o.f.size ?? 1);
    }
  }
  /** One step of a bite: the piece between the fingers, the sound, and what is left. */
  go(dt, b, put) {
    const was = b.t, t = b.t = was + dt, { o, T } = b, f = o.f, past = (x) => was < x && t >= x, say = (n, p = .5) => { const r = this.root.position, L = this.A.lot; this.A.v.sound(n, L, p, L.a(r.z), L.b(r.x)); };
    if (past(T.grab) && b.table) say(f.how === 'sip' ? 'clink' : f.how === 'pick' ? 'rustle' : 'tick', .22); if (past(T.bite) && f.how === 'toy') say(f.sound, .5); else if (past(T.bite)) { o.left--; say(f.how === 'sip' ? (o.left < 2 ? 'slurp' : 'sip') : f.how === 'pick' ? 'crunch' : 'bite', .6); this.look(o); }
    if (f.piece) { const c = this.things.own(f.piece, null, 'q' + this.first), h = t >= T.grab && t < T.bite ? this.hand('right') : null; if (h) { const q = new Q().setFromUnitVectors(Y, h.tip.clone().sub(h.p).normalize()); put(c, h.tip.clone().add(new V(0, -.006, 0)), f.piece === 'af_fry' ? q : turn(1.2 + 1.2 * this.lift, -.4), 1); } else c.hide(); }
    if (t >= T.end) { this.bite = null; if (o.left <= 0) { this.take(o); this.done?.(o); } }
  }
}
const rest = (h) => ({ along: h.along.clone(), thumb: h.thumb.clone(), curl: h.curl }), A_ = (g) => (g?.sits ? g.place : null);
