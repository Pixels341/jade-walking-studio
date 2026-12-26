// Talking to each other: the microphone goes straight to the other player's computer, and what is said moves the mouth.
// Nothing is recorded, and nothing is sent anywhere else. The microphone is only opened after somebody turned it on.
const KEY = 'jade-talk', clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), SHAPES = ['aa', 'ih', 'ou', 'ee', 'oh'];
const WHY = { NotAllowedError: 'The browser did not allow the microphone. Click the symbol beside the address at the top to allow it, then try again.', NotFoundError: 'No microphone was found. Plug one in and try again.', NotReadableError: 'Another program is using the microphone. Close it and try again.' };

/** From loudness in four bands to a mouth. L 220-620 Hz, M 620-1250, H 1700-3200, S 4200-8000, all as power; open: 0 to 1. */
export function mouthOf(L, M, H, S, open) {
  const e = 1e-12, wide = clamp((Math.log10((H + e) / (L + M + e)) + 1.45) / 1.05), dark = clamp((-.30 - Math.log10((M + e) / (L + e))) / .85) * (1 - wide), hiss = clamp((Math.log10((S + e) / (L + M + e)) + .1) / .7), o = open * (1 - .75 * hiss); return { aa: o * clamp(1 - .72 * wide - .85 * dark), ih: open * (.42 * wide * (1 - hiss) + .28 * hiss), ou: o * dark * .8, ee: o * wide * .5, oh: o * .34 * (1 - wide) * (1 - Math.abs(dark - .4)) };
}

export class Talk {
  constructor(drive) {
    this.drive = drive; let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { /* storage is off */ } this.want = !!s.on; this.volume = Number.isFinite(s.volume) ? clamp(s.volume) : 1; this.state = 'off'; this.level = 0; this.mouth = Object.fromEntries(SHAPES.map((n) => [n, 0])); this.theirs = false; this.their = 0; this.floor = -62;
    addEventListener('keydown', (e) => { if (e.code !== 'KeyY' || e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.target?.closest?.('input, textarea, select')) return; this.toggle(); });
    this.sign = document.createElement('div'); this.sign.id = 'talk-sign'; this.sign.className = 'ui'; this.sign.innerHTML = '<span class="me"><i></i>Microphone on</span><span class="they"><i></i><b></b></span>'; document.body.append(this.sign);
    const q = (x) => document.querySelector(x); q('#talk-on').onclick = (e) => { e.currentTarget.blur(); this.toggle(); }; const v = q('#talk-volume'); v.value = Math.round(this.volume * 100); v.oninput = () => { this.loud(v.value / 100); drive.mixer?.show('voice'); }; v.onchange = () => v.blur(); this.show();
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify({ on: this.want, volume: this.volume })); } catch { /* storage is off */ } }
  /** How loud the other player is, 0 to 1. */
  loud(v) { this.volume = clamp(v); if (this.ear) this.ear.volume = this.volume; this.drive.play?.room?.loud(this.volume); this.save(); document.querySelector('#talk-volume').value = Math.round(this.volume * 100); }
  toggle() { if (this.state === 'asking') return; if (this.state === 'on') { this.want = false; this.save(); this.stop(); this.drive.toast?.('Microphone off', 'info', 1500); } else { this.want = true; this.save(); this.start(); } }
  async start() {
    if (this.state !== 'off') return; if (!navigator.mediaDevices?.getUserMedia) { this.drive.toast?.('This browser gives no access to a microphone. Open Jade in Chrome or Edge.', 'warn', 7000); return; } this.state = 'asking'; this.show(); let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false }); } catch (e) { this.state = 'off'; this.want = false; this.show(); this.drive.toast?.(WHY[e.name] ?? 'The microphone could not be opened.', 'warn', 8000); return; }
    this.stream = stream; this.track = stream.getAudioTracks()[0]; this.track.onended = () => { this.stop(); this.drive.toast?.('The microphone was unplugged.', 'warn', 4000); }; const c = this.ctx ??= new (window.AudioContext || window.webkitAudioContext)(); c.resume?.(); this.src = c.createMediaStreamSource(stream); this.ana = c.createAnalyser(); this.ana.fftSize = 1024; this.ana.smoothingTimeConstant = .25; this.src.connect(this.ana); this.wave = new Float32Array(1024); this.bins = new Float32Array(512); this.floor = -58; this.state = 'on'; this.join(); this.show(); this.drive.toast?.(this.drive.two === 'on' ? `Microphone on. ${this.drive.other} can hear you.` : 'Microphone on. Your mouth moves when you talk.', 'ok', 3500);
  }
  stop() { this.state = 'off'; if (this.track) this.track.onended = null; this.stream?.getTracks().forEach((t) => t.stop()); this.src?.disconnect(); this.stream = this.track = this.src = this.ana = null; this.level = 0; this.join(); this.show(); }
  // ---------------------------------------------------------------- the other player
  /** Puts the microphone on the line, or takes it off. */
  join() { this.extra?.(this.track ?? null); const n = this.drive.net; n?.line?.sender.replaceTrack(this.track ?? null).catch(() => {}); if (n?.state === 'open') n.tellOther({ t: 'talk', on: this.state === 'on' }); }
  /** Both are there. */
  met() { this.join(); if (this.want && this.state === 'off') this.start(); else if (this.state === 'off') this.drive.toast?.('Press Y to turn on your microphone and talk to each other.', 'info', 6000); this.show(); }
  /** What arrives from the other computer. */
  hear(stream) { this.gone(); const a = this.ear = new Audio(); a.autoplay = true; a.srcObject = stream; a.volume = this.volume; const go = () => a.play().catch(() => { const again = () => { for (const n of ['pointerdown', 'keydown']) removeEventListener(n, again, true); if (this.ear === a) go(); }; for (const n of ['pointerdown', 'keydown']) addEventListener(n, again, true); }); go(); }
  gone() { if (this.ear) { this.ear.pause(); this.ear.srcObject = null; this.ear = null; } this.theirs = false; this.their = 0; this.show(); }
  heard(m) { this.theirs = !!m.on; if (!this.theirs) this.their = 0; this.show(); }
  // ---------------------------------------------------------------- every frame
  /** values: a Map of the face, which gets the mouth of what is said. */
  update(dt, values) {
    const M = this.mouth; let want = null;
    if (this.ana) {
      this.ana.getFloatTimeDomainData(this.wave); let e = 0; for (const v of this.wave) e += v * v; const db = 10 * Math.log10(e / this.wave.length + 1e-9); this.floor += (db - this.floor) * (1 - Math.exp(-dt * (db < this.floor ? 6 : .10))); this.floor = clamp(this.floor, -80, -38); const open = clamp((db - this.floor - 9) / 24) ** .75; this.level += (open - this.level) * (1 - Math.exp(-dt * (open > this.level ? 30 : 9)));
      if (open > .02) { this.ana.getFloatFrequencyData(this.bins); const hz = this.ctx.sampleRate / 1024, band = (a, b) => { let s = 0; for (let i = Math.round(a / hz); i <= Math.round(b / hz); i++) s += 10 ** (this.bins[i] / 10); return s; }; want = mouthOf(band(220, 620), band(620, 1250), band(1700, 3200), band(4200, 8000), open); }
    } else this.level = 0;
    for (const n of SHAPES) { const w = want?.[n] ?? 0; M[n] += (w - M[n]) * (1 - Math.exp(-dt * (w > M[n] ? 34 : 15))); if (M[n] < .004) M[n] = 0; else if (values?.set) values.set(n, Math.max(values.get(n) ?? 0, M[n])); }
    if (this.theirs) { const r = this.drive.net?.line?.receiver, s = r?.getSynchronizationSources?.()[0], l = s ? clamp((20 * Math.log10((s.audioLevel ?? 0) + 1e-6) + 50) / 30) : 0; this.their += (l - this.their) * (1 - Math.exp(-dt * (l > this.their ? 30 : 7))); }
    if ((this.next = (this.next ?? 0) - dt) > 0) return; this.next = .07; const s = this.sign; s.style.setProperty('--me', this.level.toFixed(2)); s.style.setProperty('--they', this.their.toFixed(2)); document.querySelector('#talk-level')?.style.setProperty('--me', this.level.toFixed(2));
  }
  show() { const on = this.state === 'on', q = (x) => document.querySelector(x); this.sign.classList.toggle('mine', on); this.sign.classList.toggle('theirs', this.theirs); if (this.theirs) this.sign.querySelector('b').textContent = this.drive.other; q('#talk-state').textContent = this.state === 'asking' ? 'Waiting for permission' : on ? 'On' : 'Off'; q('#talk-on').firstChild.textContent = on ? 'Turn off your microphone ' : 'Turn on your microphone '; q('#talk-on').classList.toggle('primary', !on); q('#talk-level').style.display = on ? '' : 'none'; }
}
