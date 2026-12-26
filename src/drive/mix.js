// The mixer: which kinds of sound there are, each with its own slider, and which kind a short sound belongs to.
// Everything still goes through the main volume afterwards.
import { Announcer } from '../fight/announcer.js';
/** id, name on the slider, what to play when somebody lets go of it (null: nothing short to play). */
export const KINDS = [
  ['announcer', 'Announcer', null], ['voice', 'Other player\'s voice', null], ['engine', 'Engines', 'start'], ['tires', 'Tires and wind', null], ['doors', 'Horn, doors and switches', 'door'], ['radio', 'Radio and jukebox', null],
  ['guns', 'Weapons and hits', 'nightjar'], ['game', 'Signals and points', 'lap'], ['arcade', 'Arcade games and tennis', 'poolclick'], ['plane', 'Plane, parachute and glider', 'wingopen'], ['steps', 'Jumping, skating, mud and water', 'splosh'], ['diner', 'Diner', 'ding'], ['time', 'Time jumps and fire', 'zap'],
];
const LISTS = {
  engine: 'start lift podon podgo', plane: 'hookshot hookhit hookoff reel wingopen wingshut', doors: 'snip slide slideshut door latch tick click wipe motor fold key wrong right horn2 whirr', time: 'jump back zap charge crackle', game: 'beep go lap win lose',
  guns: 'goshawk nightjar lanner boltopen boltshut punch swish stab out in rack case mag dry draw holster boom ping clank tin tink shatter thud crack whiz body hurt fall plant pickup heal', steps: 'skpop skland skpush skcatch skjoint hop land squelch splosh splash crawl wallow suck churn cloth thump',
  arcade: 'cuehit poolclick poolrail poolsink puck puckwall goalhorn bowlstrike hooprim hoopboard hoopswish hoopthrow hoopscore cabshoot cabboom cabcrash cablines cabland rackset chalk poolbreak puckdrop cheer aww bowlstep bowlspare hoopbounce hoopbuzz hoophot hoopcold streak1 streak2 streak3 streak4 streak5 streak6 cabcoin cabstart cabcount cabgo cabturn cabmove cabdrop cabboost cabrise cabquad cabwave cabpower cabhit cabover stepup clawgo clawshut curtain flash ticket coins rattle locker squeak flushing rustle crunch popping balls tenhit tenslice tenbounce tennet tenfence tenswish',
  diner: 'steam ring needle bell ding till pour fizz mixer sizzle dial gum bite sip slurp clink sit',
};
const OF = new Map(Object.entries(LISTS).flatMap(([kind, names]) => names.split(' ').map((n) => [n, kind])));
export const kindOf = (name) => OF.get(name) ?? 'doors', known = (name) => OF.has(name);
/** Levels from what was stored: 0 to 1 each, full if there is nothing sensible. */
export const readLevels = (o) => Object.fromEntries(KINDS.map(([k]) => [k, Number.isFinite(o?.[k]) ? Math.min(1, Math.max(0, o[k])) : 1]));
/** What a slider's place means for the ear: half way sounds about half as loud. */
export const loud = (v) => v ** 1.6;

/** The sliders in the settings. */
export class Mixer {
  constructor(drive, box) {
    this.drive = drive; const { sound } = drive; box.innerHTML = `${KINDS.map(([k, n]) => `<div class="mix" data-kind="${k}"><label for="mix-${k}">${n}</label><input type="range" id="mix-${k}" min="0" max="100" step="5"><output></output></div>`).join('')}<button type="button" id="mix-full" class="wide">Everything back to full</button>`; this.box = box;
    for (const [k, , sample] of KINDS) { const i = box.querySelector('#mix-' + k); i.oninput = () => { this.set(k, i.value / 100); this.show(k); }; i.onchange = () => { sound.save(); i.blur(); if (sample) this.sample(sample); else this.example(k); }; }
    box.querySelector('#mix-full').onclick = (e) => { e.currentTarget.blur(); for (const [k] of KINDS) this.set(k, 1); sound.save(); this.show(); }; this.show();
  }
  /** The other player's voice does not come through the app's own sounds, so talk.js has its volume. */
  set(k, v) { if (k === 'voice') this.drive.talk?.loud(v); else { this.drive.sound.levels[k] = v; this.drive.sound.level(); } }
  get(k) { return k === 'voice' ? this.drive.talk?.volume ?? 1 : this.drive.sound.levels[k]; }
  sample(name) { const { sound } = this.drive; if (sound.muted) return; sound.wake(); setTimeout(() => sound.once(name, sound.spot(0), .7), 40); }
  /** An example for the kinds that have no short sound of their own: a line, some notes, a rush of air. */
  example(k) {
    const { sound } = this.drive; if (sound.muted || k === 'voice') return; sound.wake(); if (k === 'announcer') { const a = this.caller ??= new Announcer(sound); a.loaded.then(() => a.speak({ kind: 'five', rank: 9 })); return; }
    const c = sound.ctx; if (!c) return; const t = c.currentTime + .05, to = sound.way(k, sound.room), end = (src, g, at, len, level) => { g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(level, at + .04); g.gain.exponentialRampToValueAtTime(.0005, at + len); src.start(at); src.stop(at + len + .02); };
    if (k === 'radio') { [57, 61, 64, 69].forEach((n, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = 440 * 2 ** ((n - 57) / 12); o.connect(g).connect(to); end(o, g, t + i * .16, .5, .22); sound.keep(o, [g]); }); return; }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = sound.noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = k === 'tires' ? 1050 : 420; f.Q.value = k === 'tires' ? 3 : .6; s.connect(f).connect(g).connect(to); end(s, g, t, 1, .6); sound.keep(s, [f, g]);
  }
  show(one = null) { for (const [k] of KINDS) { if (one && k !== one) continue; const v = Math.round(this.get(k) * 100), i = this.box.querySelector('#mix-' + k); i.value = v; i.nextElementSibling.textContent = v ? v + '%' : 'Off'; } }
}
