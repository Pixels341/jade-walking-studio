// A jump, standing or running: dip, push off from the toes, flight, and a landing that the knees take up.
// It works on top of whatever pose walking or standing has made, so it goes with all three people.
import { Vector3 as V, Quaternion as Q, MathUtils } from 'three';

const X = new V(1, 0, 0), Z = new V(0, 0, 1), { clamp, lerp } = MathUtils, G = 9.81;
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, turn = (axis, a) => new Q().setFromAxisAngle(axis, a);
export const STAND = { dip: .11, push: .13, depth: .17, speed: 3.05 }, RUN = { dip: .03, push: .08, depth: .06, speed: 3.25 }, RISE = .055, SETTLE = .62;

export class Jump {
  /** ik: two-bone leg solver of the walk */
  constructor(ik) { this.ik = ik; this.run = this.lead = 0; this.reset(); }
  reset() { this.phase = 'none'; this.air = 0; this.t = 0; this.dip = 0; }
  get on() { return this.phase !== 'none'; }
  get flying() { return this.phase === 'air'; }
  /** run: 0 standing or walking, 1 running. lead: the leg in front, 0 left, 1 right. False while a jump is still under way. */
  start(run = 0, lead = 0, load = 0) {
    if (this.on && !(this.phase === 'land' && this.t > .14)) return false; const from = this.dip, mix = (k) => lerp(STAND[k], RUN[k], run);
    Object.assign(this, { phase: 'dip', t: 0, run, lead, from, dipTime: mix('dip') * (1 + .5 * load), pushTime: mix('push') * (1 + .25 * load), depth: mix('depth') * (1 + .3 * load), speed: mix('speed') * (1 - .17 * load), air: 0 }); this.time = 2 * this.speed / G; this.left = this.landed = false; return true;
  }
  /** Moves time on. Returns how high the feet are above the ground. */
  step(dt) {
    this.left = this.landed = false; if (!this.on) return 0; this.t += dt;
    if (this.phase === 'dip' && this.t >= this.dipTime) { this.t -= this.dipTime; this.phase = 'push'; }
    if (this.phase === 'push' && this.t >= this.pushTime) { this.t -= this.pushTime; this.phase = 'air'; this.left = true; }
    if (this.phase === 'air') { this.air = this.speed * this.t - G / 2 * this.t * this.t; if (this.air <= 0 && this.t > .05) { this.t -= this.time; this.air = 0; this.phase = 'land'; this.landed = true; } }
    if (this.phase === 'land' && this.t >= SETTLE) this.reset(); return this.air;
  }
  /** Bends the pose: D is a rotation for every bone, offset the movement of the hips. arms: false while something else moves them. */
  pose(walk, D, offset, status = {}) {
    const low = walk.crouch ?? 0; if ((!this.on && low < .001) || !walk.legs.every(Boolean)) return; const L = walk.length, { t, run, phase } = this;
    let drop = 0, heel = 0, fold = 0, arm = 0, lean = 0, toes = 0;          // hips down, heels up, legs into the pose of the flight, arms forward, chest forward
    if (phase === 'none') { /* only kneeling down */ } else if (phase === 'dip') { const u = smooth(t / this.dipTime); drop = lerp(this.from, this.depth, u); arm = -.62 * u; lean = .30 * u; }
    else if (phase === 'push') { const u = t / this.pushTime; drop = this.depth - (this.depth + RISE) * u * u; heel = smooth((u - .25) / .75); arm = lerp(-.62, 1.22, smooth(u)); lean = .30 * (1 - smooth(u)) - .06 * u; }
    else if (phase === 'air') {
      const s = t / this.time; drop = -RISE * (1 - smooth(t / .16)); fold = smooth(t / .15) * (1 - smooth((s - .66) / .34)); heel = 1 - smooth(t / .10); toes = .5 * smooth(s * 6) * (1 - smooth((s - .55) / .45)) + .20 * smooth((s - .6) / .3); arm = lerp(1.22, .34, smooth(s * 1.2)); lean = -.06 + .16 * smooth(s);
    } else { const u = t / .115, k = u * Math.exp(1 - u); drop = lerp(.155, .10, run) * k * (1 - smooth((t - .34) / .28)); arm = .34 * (1 - smooth(t / .5)) + .16 * k; lean = .10 * (1 - smooth(t / .2)) + .24 * k * (1 - smooth((t - .3) / .3)); toes = .20 * (1 - smooth(t / .07)); }
    this.dip = drop; arm *= 1 - .55 * run; lean *= 1 - .4 * run; drop += .40 * L / .84 * low; lean += .62 * low; const duck = walk.ducked ?? 0, still = 1 - (walk.weight ?? 0), set = duck * still; heel = Math.max(heel, lerp(.55, .30 * still, duck) * low);
    // where the feet are now, before the hips move
    const hips = D.hips ?? new Q(), hip = walk.legs.map((l) => l.hipOffset.clone().applyQuaternion(hips).add(walk.hips).add(offset)), rot = ['left', 'right'].map((s) => [D[s + 'UpperLeg'], D[s + 'LowerLeg']]), ankle = walk.legs.map((l, i) => l.thigh.clone().multiplyScalar(l.a).applyQuaternion(rot[i][0] ?? hips).add(l.shin.clone().multiplyScalar(l.b).applyQuaternion(rot[i][1] ?? hips)).add(hip[i]));
    const back = duck * low * .085 * L; offset.y -= drop; offset.z -= back; if (!status.legs) for (let i = 0; i < 2; i++) {
      const side = i ? 'right' : 'left', sign = i ? -1 : 1, l = walk.legs[i], h = hip[i].clone(); h.y -= drop; h.z -= back; const to = ankle[i].clone(), first = i === this.lead; const up = heel * lerp(1, i ? 1.85 : 0, set); let pitch = up * .95 + toes; if (set > .01) { to.z += (i ? -.17 : .13) * L * set; to.x += sign * .035 * L * set; }
      if (up > 0) { to.z += l.toe * (1 - Math.cos(up * .95)) + l.height * Math.sin(up * .95) * .5; to.y += l.toe * Math.sin(up * .95) - l.height * (1 - Math.cos(up * .95)); }
      if (fold > 0) {
        // standing: knees come up, one a little more than the other. Running: one leg reaches ahead, the other trails.
        const high = new V(sign * .012 * L, -L * (first ? .775 : .835), L * (first ? -.03 : -.115)), far = first ? new V(0, -.66 * L, .36 * L) : new V(sign * .01 * L, -.60 * L, -.50 * L); to.lerp(high.lerp(far, run).add(h), fold); pitch = lerp(pitch, lerp(first ? .42 : .58, first ? .10 : 1.05, run), fold);
      }
      const [a, b] = this.ik(l, to.sub(h)), k = 1, foot = D[side + 'Foot'] ?? new Q(); D[side + 'UpperLeg'] = (D[side + 'UpperLeg'] ?? new Q()).clone().slerp(a, k); D[side + 'LowerLeg'] = (D[side + 'LowerLeg'] ?? new Q()).clone().slerp(b, k);
      D[side + 'Foot'] = foot.clone().slerp(new Q(), fold * .8).premultiply(turn(X, pitch)); D[side + 'Toes'] = (D[side + 'Toes'] ?? foot).clone().slerp(new Q(), fold * .8).premultiply(turn(X, fold > 0 || phase === 'land' ? pitch * .85 : pitch * .12));
    }
    if (!status.body) { for (const [n, k] of [['spine', .45], ['chest', .8], ['upperChest', 1], ['neck', .45], ['head', .12]]) if (D[n]) D[n] = D[n].clone().premultiply(turn(X, lean * k)); }
    for (let i = 0; i < 2; i++) {
      const side = i ? 'right' : 'left', sign = i ? -1 : 1; if (status[side] || status.body) continue; const own = run * (i === this.lead ? -.45 : .22) * smooth(fold * 1.5), up = arm + own, bend = .52 * Math.abs(arm) * (1 - .9 * run) + .22 * fold * (1 - run), out = .16 * clamp(arm, 0, 1) + .26 * fold * (1 - .5 * run);
      if (D[side + 'Shoulder']) D[side + 'Shoulder'] = D[side + 'Shoulder'].clone().premultiply(turn(X, lean)).premultiply(turn(Z, sign * .14 * clamp(arm / 1.3, 0, 1)));
      const whole = turn(Z, sign * out).multiply(turn(X, -up)), low = turn(Z, sign * out * .35).multiply(turn(X, -up - bend));
      for (const b of Object.keys(D)) if (b.startsWith(side) && !/Leg|Foot|Toes|Shoulder/.test(b)) D[b] = D[b].clone().premultiply(b.endsWith('UpperArm') ? whole : low);
    }
  }
}
