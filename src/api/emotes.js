// Emotes: small animations on top of standing. /e wave plays one, /emotemenu shows them all. The other player sees them, because every joint is sent anyway.
import { el, overlays } from './overlay.js';
import { place } from '../guns/fall.js';

const { sin, cos, abs, PI } = Math, soft = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
/* A pose for place(): hips [height below standing, forward], pitch of hips, chest and head, feet [out, up, forward, pitch], knees [out, forward], hands [out, up, forward], elbows. Left first. */
const STAND = { drop: .012, z: 0, pitch: 0, chest: 0, head: 0, feet: [[.10, 0, .02, 0], [.10, 0, -.02, 0]], knees: [[.12, 1], [.12, 1]], hands: [[.25, .74, .05], [.25, .74, .05]], elbows: [[.5, 0, -1], [.5, 0, -1]] };
const both = (a) => [a, a], FOLD = { hands: [[-.085, 1.185, .205], [-.075, 1.235, .245]], elbows: both([.9, -1, .05]) }, HIPS = [.205, 1.045, .035], AK = [1, 0, -.35];
/** name, what the list says, kind, what else: arms: only the arms, the legs go on standing; long: ends by itself after that many seconds; f(t): the pose. */
export const EMOTES = [
  ['wave', 'Wave', 'Greetings', { arms: 'right', long: 3.4, f: (t) => ({ hands: [0, [.42 + .13 * sin(t * 9), 1.60, .16]], elbows: [0, [1, -.7, -.1]], head: -.03, roll: .02 * sin(t * 9) }) }],
  ['wave2', 'Wave with both arms', 'Greetings', { arms: 'both', long: 3.6, f: (t) => ({ hands: [[.38 + .16 * sin(t * 7), 1.74, .10], [.38 - .16 * sin(t * 7), 1.74, .10]], elbows: both([1, -.4, 0]) }) }],
  ['salute', 'Salute', 'Greetings', { arms: 'right', long: 2.6, f: () => ({ hands: [0, [.150, 1.625, .085]], elbows: [0, [1, -.15, .1]] }) }],
  ['bow', 'Bow', 'Greetings', { long: 2.4, f: (t) => { const k = soft(t / .7) * (1 - soft((t - 1.5) / .8)); return { z: -.10 * k, pitch: .42 * k, chest: .85 * k, head: 1.0 * k, hands: [[.20, .74 - .02 * k, .07 + .20 * k], [.20, .74 - .02 * k, .07 + .20 * k]] }; } }],
  ['clap', 'Clap', 'Greetings', { arms: 'both', long: 4, f: (t) => { const o = .030 + .12 * abs(sin(t * 9.5)); return { hands: [[o, 1.30, .31], [o, 1.30, .31]], elbows: both([1, -1, -.2]) }; } }],
  ['handsup', 'Hands up', 'Gestures', { arms: 'both', f: () => ({ hands: both([.40, 1.66, .10]), elbows: both([1, -.5, 0]) }) }],
  ['point', 'Point ahead', 'Gestures', { arms: 'right', long: 3, f: () => ({ hands: [0, [.10, 1.36, .66]], elbows: [0, [.6, -1, 0]] }) }],
  ['shrug', 'Shrug', 'Gestures', { arms: 'both', long: 2, f: (t) => { const k = sin(PI * Math.min(1, t / 1.7)); return { hands: both([.36 + .06 * k, .92 + .16 * k, .24]), elbows: both([.7, -.6, -.8]), head: .04, roll: .06 * k }; } }],
  ['facepalm', 'Facepalm', 'Gestures', { arms: 'right', long: 3, f: (t) => ({ hands: [0, [.02, 1.49, .155]], elbows: [0, [.7, -1, .5]], head: .30 * soft(t / .6) }) }],
  ['armsfolded', 'Arms folded', 'Standing', { arms: 'both', f: () => FOLD }],
  ['handsonhips', 'Hands on hips', 'Standing', { arms: 'both', f: () => ({ hands: both(HIPS), elbows: both(AK) }) }],
  ['lean', 'Lean back, arms folded', 'Standing', { f: (t) => ({ ...FOLD, drop: .045, z: -.17, pitch: -.13, chest: -.10, head: .04 + .015 * sin(t * .9), feet: [[.09, 0, .10, 0], [.05, .02, .20, -.18]], knees: [[.12, 1], [.25, 1]] }) }],
  ['lean2', 'Lean on one leg', 'Standing', { f: (t) => ({ drop: .035, x: .06, roll: .07, feet: [[.07, 0, 0, 0], [.17, 0, .11, 0]], hands: [HIPS, [.25, .74, .06]], elbows: [AK, [.5, 0, -1]], head: .02 * sin(t * .8) }) }],
  ['sit', 'Sit cross-legged', 'Sitting and lying', { ground: true, f: (t) => ({ up: .125, z: -.10, pitch: -.12, chest: .05 + .01 * sin(t * 1.6), feet: [[-.12, .015, .24, 0], [-.10, .015, .32, 0]], knees: [[1.3, .35], [1.3, .35]], hands: both([.30, .24, .20]), elbows: both([1, 0, -.6]) }) }],
  ['sit2', 'Sit, legs stretched out', 'Sitting and lying', { ground: true, f: (t) => ({ up: .115, z: -.18, pitch: -.42, chest: -.28 + .01 * sin(t * 1.6), head: .02, feet: [[.10, .03, .58, -.75], [.07, .06, .60, -.85]], knees: both([.15, 1]), hands: both([.27, .03, -.55]), elbows: both([.6, 0, -1]) }) }],
  ['sit3', 'Sit, knees up', 'Sitting and lying', { ground: true, f: (t) => ({ up: .115, z: -.20, pitch: .06, chest: .34 + .01 * sin(t * 1.6), head: .22, feet: [[.09, 0, .20, 0], [.09, 0, .20, 0]], lift: 1, knees: both([.10, 1]), hands: [[-.02, .40, .235], [.02, .43, .255]], elbows: both([1, .1, .1]) }) }],
  ['sit4', 'Kneel', 'Sitting and lying', { ground: true, f: (t) => ({ up: .30, z: -.12, pitch: -.02, chest: .03 + .01 * sin(t * 1.6), feet: both([.10, -.02, -.26, 1.35]), knees: both([.14, 1]), hands: both([.13, .47, .16]), elbows: both([1, 0, -.7]) }) }],
  ['laydown', 'Lie on your back', 'Sitting and lying', { ground: true, f: (t) => ({ up: .115, z: -.10, pitch: -1.555, chest: -1.57 + .006 * sin(t * 1.5), head: -1.52, feet: [[.13, .055, .72, -1.1], [.15, .055, .70, -1.1]], knees: both([.3, 1]), hands: [[.34, .06, -.12], [.34, .06, -.12]], elbows: both([.9, -.1, -.2]) }) }],
  ['laydown2', 'Look at the stars', 'Sitting and lying', { ground: true, f: (t) => ({ up: .115, z: -.10, pitch: -1.555, chest: -1.54 + .006 * sin(t * 1.5), head: -1.36, feet: [[.12, .055, .72, -1.1], [.10, 0, .42, -.15]], knees: [[.3, 1], [.12, 1]], hands: both([.06, .115, -.80]), elbows: both([1, .05, -.35]) }) }],
  ['dance', 'Two-step', 'Dances', { shared: true, f: (t) => { const b = t * PI * 2, s = sin(b), k = abs(cos(b)); return { drop: .03 + .035 * k, x: .055 * s, roll: -.05 * s, turn: .10 * s, chest: .04, head: .03 * k, feet: [[.12 + .03 * s, .05 * soft(-s * 2), .02, 0], [.12 - .03 * s, .05 * soft(s * 2), .02, 0]], hands: [[.26 + .05 * s, 1.02 + .10 * s, .26], [.26 - .05 * s, 1.02 - .10 * s, .26]], elbows: both([1, -.4, -.5]) }; } }],
  ['dance2', 'Hands in the air', 'Dances', { shared: true, f: (t) => { const b = t * PI * 2.1, s = sin(b), q = sin(b * 2); return { drop: .045 + .03 * q, x: .04 * s, roll: .04 * s, turn: -.14 * s, head: -.08 + .05 * q, feet: [[.15, 0, .04, 0], [.15, 0, -.02, 0]], hands: [[.30 + .10 * s, 1.66 + .08 * q, .14], [.30 - .10 * s, 1.66 + .08 * q, .14]], elbows: both([1, -.5, .1]) }; } }],
  ['dance3', 'Robot', 'Dances', { shared: true, f: (t) => { const n = Math.floor(t * 2.2), k = soft((t * 2.2 - n) * 4), P = [[[.30, .92, .32], [.30, 1.42, .32]], [[.30, 1.42, .32], [.30, .92, .32]], [[.46, 1.18, .10], [.46, 1.18, .10]], [[.24, 1.18, .40], [.40, .86, .10]]], a = P[n % 4], b = P[(n + 1) % 4], m = (i) => a[i].map((v, j) => v + (b[i][j] - v) * k), T = [.26, -.26, 0, .18]; return { drop: .02, turn: T[n % 4] + (T[(n + 1) % 4] - T[n % 4]) * k, hands: [m(0), m(1)], elbows: both([1, -.3, -.3]) }; } }],
  ['dance4', 'Twist', 'Dances', { shared: true, f: (t) => { const s = sin(t * PI * 3), slow = sin(t * PI * .5); return { drop: .13 + .05 * slow, turn: .42 * s, chest: .10, feet: [[.13, .02, .05, .16], [.13, .02, -.03, .16]], knees: both([.2, 1]), hands: [[.24, 1.0, .24 - .18 * s], [.24, 1.0, .24 + .18 * s]], elbows: both([.8, -.2, -1]) }; } }],
];
const byName = new Map(EMOTES.map((e) => [e[0], e])), KEY = 'jade-emotes-1';
export const findEmote = (n) => byName.get(String(n ?? '').toLowerCase().replace(/^sharedance/, 'dance')) ?? null;
/** The numbers for place() from a pose. tall: height of the hips when standing, in the same measure. */
export function numbers(p, tall) { const q = { ...STAND, ...p }, two = (k) => [0, 1].map((i) => q[k][i] || STAND[k][i]); return [q.up ?? tall - q.drop, q.z, q.pitch, q.chest, q.head, ...two('feet').flat(), ...two('knees').flat(), ...two('hands').flat(), ...two('elbows').flat()]; }

export class Emotes {
  constructor(api, drive) {
    this.api = api; this.drive = drive; this.now = null; this.w = 0; this.t = 0; this.own = { keys: {}, names: {} }; try { const o = JSON.parse(localStorage.getItem(KEY)); for (const k of ['keys', 'names']) for (const [a, b] of Object.entries(o?.[k] ?? {})) if (findEmote(b)) this.own[k][a] = b; } catch { /* nothing kept */ }
    overlays.more.push((e) => { const n = this.own.keys[e.code]; if (!n || e.repeat || overlays.open.length) return false; this.play(n); return true; });
    this.typing = true; this.box = el('<div id="emotes" class="hidden" role="dialog" aria-label="Emotes"><header><b>Emotes</b><input type="text" placeholder="Search" spellcheck="false" aria-label="Search"><button type="button">Close <kbd>Esc</kbd></button></header><div class="list"></div><p>Click as many as you like, this stays open. Moving ends an emote. Click Key and press the key you want; click it again to remove it.</p></div>'); document.body.append(this.box); this.field = this.box.querySelector('input'); this.field.oninput = () => this.build(); this.box.querySelector('button').onclick = () => overlays.shut(this);
    this.join = drive.use.add({ at: () => { const r = drive.remote; return this.theirs && findEmote(this.theirs.n)?.[3].shared && !this.now && r?.group.visible && !drive.apart ? r.root.position : null; }, r: 2.6, words: () => 'Join the dance', go: () => { const o = this.theirs; if (o) this.play(o.n, (performance.now() - o.at) / 1000); } });
  }
  get can() { const d = this.drive; return ['off', 'foot'].includes(d.state) && !d.loading && !d.armed.down && !d.armed.out && !d.garage.on; }
  /** ahead: seconds into it, to be in step with somebody. */
  play(name, ahead = 0) { const e = findEmote(this.own.names[name] ?? name); if (!e) return false; if (!this.can) { this.api.game.toast('Only while you stand on your feet.', 'info'); return true; } const { armed, walk } = this.drive; if (walk.prone.on || walk.jump.on) return true; if (armed.gun) armed.stow(); if (walk.duck) walk.stand(); if (this.now || this.w > .05) { this.from = { e: this.now ?? this.last, t: this.t }; this.mixed = 0; } this.now = e; this.t = ahead; this.since = walk.root.position.clone(); this.api.game.send({ t: 'emote', n: e[0], p: +ahead.toFixed(2) }); this.api.emit('emote', { from: 'me', name: e[0] }); return true; }
  stop() { if (!this.now) return; this.last = this.now; this.now = null; this.lit(); this.api.game.send({ t: 'emote', n: null }); }
  heard(m) { if (m.n === null) { this.theirs = null; return; } const e = findEmote(m.n); if (!e) return; const p = Number.isFinite(m.p) ? Math.min(36000, Math.max(0, m.p)) : 0; this.theirs = { n: e[0], at: performance.now() - p * 1000 }; if (e[3].long) setTimeout(() => { if (this.theirs?.n === e[0]) this.theirs = null; }, e[3].long * 1000); this.api.emit('emote', { from: 'other', name: e[0] }); }
  /** On top of whatever the body does. */
  pose(dt, body) {
    const d = this.drive, { walk } = d; if (this.now) { this.t += dt; if (!this.can || walk.held.size || walk.jump.on || walk.prone.on || d.armed.gun || d.armed.fists.up > 0 || (this.now[3].long && this.t > this.now[3].long)) this.stop(); } this.w += ((this.now ? 1 : 0) - this.w) * (1 - Math.exp(-dt * (this.now ? 7 : 9))); if (this.w < .004) { this.w = 0; return; } const e = this.now ?? this.last; if (!e) return; if (!this.now) this.t += dt;
    const a = d.stage.avatar, w = soft(this.w), put = (e, t, w) => { const p = e[3].f(t); place(a, body.deltas, body.offset, (tall) => numbers(p, tall), w, { x: p.x ?? 0, roll: p.roll ?? 0, turn: p.turn ?? 0, only: e[3].arms, knees: p.lift ?? null }); };
    // from one emote straight into the next
    if (this.from) { this.mixed += dt / .32; if (this.mixed >= 1) this.from = null; else { this.from.t += dt; put(this.from.e, this.from.t, w); } } put(e, this.t, this.from ? w * soft(this.mixed) : w);
  }
  // ---------------------------------------------------------------- the list
  shown() { this.field.value = ''; this.build(); }
  /** Marks the one that is playing. */
  lit() { for (const b of this.box.querySelectorAll('.play')) b.classList.toggle('on', b.dataset.n === this.now?.[0]); }
  hidden() { this.wait = null; }
  key(e) { if (!this.wait) return false; if (/^(Escape|Tab|F\d+|Shift|Control|Alt|Meta|Key[WASDEFT])/.test(e.code)) { this.api.game.toast('That key is needed for something else.', 'info'); return true; } for (const k of Object.keys(this.own.keys)) if (this.own.keys[k] === this.wait || k === e.code) delete this.own.keys[k]; this.own.keys[e.code] = this.wait; this.wait = null; this.keep(); this.build(); return true; }
  keep() { try { localStorage.setItem(KEY, JSON.stringify(this.own)); } catch { /* storage is off */ } }
  /** Your own word for an emote: /e word. */
  alias(word, name) { const w = String(word).toLowerCase(); if (!/^[a-z0-9_-]{1,20}$/.test(w) || !findEmote(name) || findEmote(w)) return false; this.own.names[w] = findEmote(name)[0]; this.keep(); return true; }
  build() {
    const box = this.box.querySelector('.list'), want = this.field.value.trim().toLowerCase(); box.textContent = ''; let kind = null; for (const [n, about, k] of EMOTES) { const also = Object.keys(this.own.names).filter((w) => this.own.names[w] === n); if (want && ![n, about, k, ...also].some((s) => s.toLowerCase().includes(want))) continue; if (k !== kind) { kind = k; const h = document.createElement('h3'); h.textContent = k; box.append(h); }
      const row = el('<div class="row"><button type="button" class="play"><b></b><i></i></button><button type="button" class="key"></button></div>'), code = Object.keys(this.own.keys).find((c) => this.own.keys[c] === n), key = row.querySelector('.key'); row.querySelector('b').textContent = about; row.querySelector('i').textContent = '/e ' + [n, ...also].join(', '); { const b = row.querySelector('.play'); b.dataset.n = n; b.classList.toggle('on', this.now?.[0] === n); b.onclick = () => { b.blur(); this.play(n); this.lit(); }; } key.textContent = this.wait === n ? 'Press a key' : code ? code.replace(/^(Key|Digit)/, '').replace('Numpad', 'Num ') : 'Key'; key.classList.toggle('set', !!code); key.onclick = () => { if (code) { delete this.own.keys[code]; this.keep(); this.wait = null; } else this.wait = this.wait === n ? null : n; this.build(); }; box.append(row); }
    if (!box.childElementCount) { const p = document.createElement('p'); p.textContent = 'Nothing found.'; box.append(p); }
  }
}
