// Hair that moves with the car instead of being left behind by it, and blows in the wind.
import { Object3D, Vector3 } from 'three';

export class Hair {
  /** manager: () => the spring-bone manager, root: the group the character stands in */
  constructor(manager, root) { this.manager = manager; this.root = root; this.riding = false; this.with = new Object3D(); this.last = null; }
  /** Long hair on foot: it goes along with most of the way that somebody covers. The rest of it, and every turn and bob, makes it swing. */
  go() {
    const all = this.joints(); if (this.riding || (all.length < 40 && !all.some((j) => j.follows))) return; const now = this.root.position, w = this.with;
    if (!this.last) { this.last = now.clone(); w.position.copy(now); }
    const d = now.clone().sub(this.last), jump = d.length() > .8; if (!jump) { d.x *= .86; d.z *= .86; d.y *= .72; } w.position.add(d); this.last.copy(now); w.updateMatrixWorld(true);
    const late = all.filter((j) => j.center !== w); if (late.length) this.hang(late, w);
  }
  /** The place that the hair's own movement is measured from. */
  hang(all, center) { for (const j of all) for (const t of [j._currentTail, j._prevTail]) t.applyMatrix4(j._getMatrixCenterToWorld()); for (const j of all) j.center = center; for (const j of all) for (const t of [j._currentTail, j._prevTail]) t.applyMatrix4(j._getMatrixWorldToCenter()); }
  joints() { return [...(this.manager()?.joints ?? [])]; }
  ride(on) {
    if (this.riding === on) return; this.riding = on; this.last = null; this.root.updateMatrixWorld(true); const all = this.joints();
    for (const j of all) { for (const t of [j._currentTail, j._prevTail]) t.applyMatrix4(j._getMatrixCenterToWorld()); j.userGravity ??= j.settings.gravityDir.clone().multiplyScalar(j.settings.gravityPower); j.settings.gravityDir.copy(j.userGravity).normalize(); j.settings.gravityPower = j.userGravity.length(); }
    for (const j of all) j.center = on ? this.root : null; for (const j of all) for (const t of [j._currentTail, j._prevTail]) t.applyMatrix4(j._getMatrixWorldToCenter());
  }
  /** open: 1 in the open air, near 0 under a roof */
  wind(c, t, open = 1) {
    const M = this.manager(); if (!this.riding) { if (M) M.blow = null; return; } const v = c.speed * open, gust = 1 + .38 * Math.sin(t * 7.3) + .25 * Math.sin(t * 12.7 + 1) + .18 * Math.sin(t * 21.1 + 2), power = .95 * (1 - Math.exp(-v / 17)), force = new Vector3(-c.vx, 0, -c.vz); if (v > .1) force.multiplyScalar(power * gust / c.speed);
    force.addScaledVector(new Vector3(Math.cos(c.yaw), 0, -Math.sin(c.yaw)), power * .34 * Math.sin(t * 4.1) - c.side * .02).y += power * .22 * (1 + Math.sin(t * 9.1));
    if (M) M.blow = force.clone();
    for (const j of this.joints()) { if (/^Soft/.test(j.bone.name)) continue; const g = j.settings, f = (j.userGravity ?? new Vector3()).clone().addScaledVector(force, g.stiffness); g.gravityPower = f.length(); if (g.gravityPower > 1e-6) g.gravityDir.copy(f).divideScalar(g.gravityPower); }
  }
  reset() { this.root.updateMatrixWorld(true); this.manager()?.reset(); }
}
