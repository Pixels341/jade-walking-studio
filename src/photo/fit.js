// How finely the picture is drawn. A very large screen has four times the dots of a normal one, and even a good graphics card may not manage all of them often enough.
// Then the game draws with somewhat fewer and enlarges the finished picture. It only does so when that really helps: if the processor is what takes long, fewer dots change nothing.
// When other programs fill the memory of the graphics card, most pictures still come in time, but some take very long. Those count as well: what matters is the time for all of them together.

/** The steps: how much of the full height and width is drawn. */
export const STEPS = [1, .84, .72, .62, .54], LEAST = 1060, SCREENS = [60, 72, 75, 90, 100, 120, 144, 165, 180, 240];
const LOOK = 1100, middle = (l) => l.sort((a, b) => a - b)[l.length >> 1], BACK = 150000;

/** The time for one picture, all of them together. */
const span0 = (f) => f.span / f.gaps.length;

export class Fit {
  /** most: more pictures a second than this are never asked for. */
  constructor({ most = 120 } = {}) { this.most = most; this.at = 0; this.screen = 60; this.clear(); this.trial = null; this.waits = this.late = false; this.rest = 0; this.patience = this.doubt = 1; this.good = this.low = 0; this.sure = false; }
  clear() { this.gaps = []; this.works = []; this.span = 0; }
  get k() { return STEPS[this.at]; }
  /** The finest step that is still coarser than nothing: small pictures are never made smaller. */
  last(height) { let n = 0; while (n + 1 < STEPS.length && height * STEPS[n + 1] >= LEAST) n++; return n; }
  /** The time there is for one picture, with a little to spare. */
  get goal() { return 1000 / Math.min(this.most, this.screen) * 1.09; }
  /** After every picture. gap: milliseconds since the one before; work: how many of them the game itself was busy; height: of the full picture. Returns true when the step changed. */
  tick(gap, work, height) {
    const last = this.last(height); if (this.at > last) { this.at = last; this.trial = null; this.clear(); return true; } if (!(gap > 0) || gap > 250) { this.clear(); return false; }
    this.gaps.push(gap); this.works.push(work); this.span += gap; if (this.span < LOOK || this.gaps.length < 12) return false;
    const typical = middle(this.gaps), m = span0(this), busy = middle(this.works), span = this.span, waits = this.gaps.reduce((a, g) => a + Math.max(0, g - typical * 1.8), 0) / span > .08, stuck = waits && this.waits; this.waits = waits; this.clear(); this.rest = Math.max(0, this.rest - span); this.low = this.at ? this.low + span : 0;   // stuck: twice in a row, so that one hiccup is nothing
    const hz = 1000 / typical; for (const s of SCREENS) if (s > this.screen && hz > s * .97) this.screen = s;   // the screen can do at least as much as it has just shown
    if (this.trial) { const { from, was, up } = this.trial; this.trial = null; if (up) { this.low = 0; if (m > Math.max(this.goal, was * 1.05)) { this.at = from; this.patience = Math.min(8, this.patience * 2); this.rest = 20000 * this.patience; return true; } this.patience = 1; } else if (m > was * .94) { this.at = from; this.rest = 45000 * this.doubt; this.doubt = Math.min(8, this.doubt * 2); this.sure = true; return true; } else this.doubt = 1; }
    if (!last) return false; const late = m > this.goal, again = late && this.late; this.late = late; const free = !this.rest && this.at < last && (again || !late) && (stuck || busy <= m * .82), less = () => { this.trial = { from: this.at, was: m }; this.at = Math.min(last, this.at + (stuck || m > this.goal * 1.7 ? 2 : 1)); return true; }, more = () => { this.good = this.low = 0; this.trial = { from: this.at, was: m, up: true }; this.at--; return true; };
    if (!this.sure && this.screen < this.most && m <= this.goal) return free && less();   // is it the screen that shows no more than this, or the graphics card? Only trying tells
    if (m > this.goal) { this.good = 0; if (free) return less(); return this.at > 0 && this.low > BACK * this.patience && !this.rest && more(); }   // much later: perhaps it was only something else that kept the card busy
    return this.at > 0 && ++this.good >= 12 && !this.rest && more();
  }
}
