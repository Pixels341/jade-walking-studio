// The camera on foot. It starts over the right shoulder; V: a little further back, through the person's own eyes, and over the shoulder again. Hold V: look around the person freely,
// letting go returns to the view before. X: over the other shoulder. The mouse is held by the picture meanwhile; Esc lets go of it.
import { MathUtils, Quaternion as Q, Raycaster, Vector3 as V } from 'three';
import { EYES as AT } from './guns/hold.js';
import { cutAt, headless } from './eyes.js';

const { clamp, lerp } = MathUtils, near = (a) => Math.atan2(Math.sin(a), Math.cos(a)), smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
/** d: metres behind, s: to the side, h: above the head joint, fov: field of view. */
export const VIEWS = [{ d: 4.3, s: 0, h: 0, fov: 38 }, { d: 1.55, s: .40, h: .05, fov: 50 }, { d: 2.75, s: .58, h: .16, fov: 50 }, { d: 0, s: 0, h: 0, fov: 64 }], OWN = 3, AIMED = { d: .92, s: .33, h: .03, fov: 36 };
const HOLD = .22, FAST = .0023;
/** Unit vector of a look: yaw 0 is +z, pitch up is positive. */
export const aim = (yaw, pitch, out = new V()) => out.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));

export class Shoulder {
  /** usable(): may the camera be used now. drive: outside when it is active, otherwise she is in the room. */
  constructor({ stage, walk, drive }) {
    Object.assign(this, { stage, walk, drive, view: 0, yaw: 0, pitch: -.04, side: 1, orbit: null, zoom: 0, aiming: false, now: null, swing: null, leaving: 0, pressed: 0, free: 1 }); this.canvas = stage.renderer.domElement; this.ray = new Raycaster();
    try { if (localStorage.getItem('jade-shoulder') === 'left') this.side = -1; } catch { /* storage is off */ } this.bind();
  }
  get usable() { const d = this.drive; return !!this.stage.avatar && !d.loading && (d.state === 'off' || (d.state === 'foot' && !d.garage.on)); }
  /** True while this camera shows the picture. */
  get on() { return this.usable && (this.view > 0 || !!this.orbit || this.leaving > 0); }
  /** For walking: the direction from the person to the camera, or null when another camera is in use. Looking around does not change where W goes. */
  get azimuth() { return !this.on ? null : this.orbit && !this.view ? this.orbit.home : near(this.yaw + Math.PI); }
  /** Lets the picture be seen through a scope, or not any more. */
  glass(on) { if (on === !!this.scoped) return; this.scoped = on; const c = this.stage.camera; if (on) { this.nearWas = c.near; c.near = .62; this.power ??= 6; } else c.near = this.nearWas ?? .09; c.updateProjectionMatrix(); }
  /** Through the person's own eyes. */
  get own() { return this.view === OWN && !this.far; }
  /** The picture may hold the mouse: this camera is in use, or a game is about to start, and nothing lies over it that needs the mouse. */
  get may() { return (this.on || !!this.keep) && this.drive.hands !== false; }
  get locked() { return document.pointerLockElement === this.canvas; }
  bind() {
    const typing = (e) => e.altKey || e.metaKey || e.ctrlKey || e.target?.isContentEditable || e.target?.matches?.('input:not([type=range]):not([type=checkbox]):not([type=color]),textarea,select');
    addEventListener('keydown', (e) => { if (typing(e) || e.repeat || !this.usable) return; if (this.on && this.view && !this.locked && !this.open && !['Escape', 'Tab', 'Backquote'].includes(e.code)) this.grab(); if (e.code === 'Backquote' && this.drive.active && this.drive.hands) { e.preventDefault(); if (!this.view && !this.mouse) this.set(1); this.setMouse(!this.mouse); return; } if (e.code === 'KeyV') { this.pressed = performance.now(); clearTimeout(this.timer); this.timer = setTimeout(() => this.look(), HOLD * 1000); } if (e.code === 'KeyX' && this.view) { if (this.own) this.set(1); this.swap(); } });
    addEventListener('keyup', (e) => { if (e.code !== 'KeyV' || !this.pressed) return; clearTimeout(this.timer); this.pressed = 0; if (this.orbit) this.settle(); else if (this.usable) this.next(); });
    addEventListener('wheel', (e) => { if (!this.scoped || !e.deltaY) return; const [a, b] = this.drive.armed.arms.spec.scope; this.power = e.deltaY < 0 ? b : a; }, { passive: true });
    addEventListener('blur', () => { clearTimeout(this.timer); this.pressed = 0; if (this.orbit) this.settle(); });
    document.addEventListener('mousemove', (e) => { if (!this.on || !(this.locked || (this.open && e.buttons) || (this.open && this.orbit))) return; if (Math.abs(e.movementX) < 260 && Math.abs(e.movementY) < 260) this.turn(-e.movementX * FAST, -e.movementY * FAST); });
    this.canvas.addEventListener('pointerdown', (e) => { if (this.on && !this.locked && !this.open) { this.drive.menu?.aside(); this.grab(); this.grabbed = e.timeStamp; } });
    document.addEventListener('pointerlockchange', () => { if (this.locked) this.lockedAt = performance.now(); if (this.locked && !this.may) { this.let = true; document.exitPointerLock(); } this.changed?.(); });
  }
  /** Lets the picture hold the mouse, so that moving it looks around. Where that is not possible, dragging does it. */
  grab(again = 0) { if (this.locked || this.mouse || !this.may) return; clearTimeout(this.later); const later = () => { if (again < 3) this.later = setTimeout(() => { if (this.view || this.orbit) this.grab(again + 1); }, 480); }; const no = () => { this.open = true; this.changed?.(); }; this.asked = performance.now(); try { const p = this.canvas.requestPointerLock?.(); if (p?.catch) p.catch((e) => { if (e.name === 'NotAllowedError' || e.name === 'SecurityError' || e.name === 'InvalidStateError') later(); if (e.name !== 'SecurityError' && e.name !== 'AbortError' && e.name !== 'InvalidStateError' && e.name !== 'NotAllowedError') no(); }); else if (!this.canvas.requestPointerLock) no(); } catch { no(); } }
  /** Mouse mode: the pointer is free to click things, and dragging looks around. */
  setMouse(on) { if (on === !!this.mouse) return; this.mouse = on; if (on) { this.wasOpen = !!this.open; this.open = true; this.drop(); } else { this.open = this.wasOpen; if (this.on && this.view) this.grab(); } if (!this.sign) { this.sign = document.createElement('div'); this.sign.id = 'mouse-mode'; this.sign.className = 'ui'; this.sign.innerHTML = 'The mouse is free. <kbd>`</kbd> locks it to the game again.'; document.body.append(this.sign); } this.sign.classList.toggle('hidden', !on); this.changed?.(); }
  drop() { if (this.locked) { this.let = true; document.exitPointerLock(); } }
  turn(x, y) { const o = this.orbit ?? this, k = this.scoped ? 1.1 / this.power : lerp(1, .55, this.zoom); o.yaw = near(o.yaw + x * k); o.pitch = clamp(o.pitch + y * k, -1.2, 1.36); }
  /** Sets off from the picture shown now, so that nothing jumps. */
  glide(seconds) { const c = this.stage.camera; this.from = { t: 0, seconds, p: c.position.clone(), q: c.quaternion.clone(), fov: c.fov }; }
  /** Looks from behind the person. */
  behind() { this.yaw = near(this.walk.root.rotation.y); this.pitch = -.06; }
  set(view, quiet) {
    if (view === this.view) return; const was = this.view; this.view = view; if (!was) { this.behind(); this.now = null; this.leaving = 0; this.glide(.38); } else if (this.own || was === OWN) { this.now = null; this.glide(.32); } if (view) this.grab(); else { this.leaving = .5; this.drop(); if (!this.drive.active) { this.leaving = 0; this.home(); } } if (!quiet) this.changed?.();
  }
  next() { this.set(this.view % OWN + 1); }
  swap() { this.side = -this.side; try { localStorage.setItem('jade-shoulder', this.side < 0 ? 'left' : 'right'); } catch { /* storage is off */ } this.changed?.(); }
  /** V held down: round the person. */
  look() {
    if (!this.usable) return; const c = this.stage.camera, d = c.getWorldDirection(new V()), root = this.walk.root.position; if (this.view) this.orbit = { yaw: this.yaw, pitch: this.pitch }; else { this.leaving = 0; this.orbit = { yaw: Math.atan2(d.x, d.z), pitch: Math.asin(clamp(d.y, -1, 1)), home: this.stage.controls.getAzimuthalAngle(), p: c.position.clone().sub(root), t: this.stage.controls.target.clone().sub(root) }; this.now = null; this.glide(.3); } this.grab(); this.changed?.();
  }
  /** V let go again: back to the view before. */
  settle() {
    const o = this.orbit; this.orbit = null; if (this.view) this.swing = { yaw: near(o.yaw - this.yaw), pitch: o.pitch - this.pitch }; else { this.drop(); this.back = { t: 0, p: o.p, look: o.t, q: null }; this.leaving = 9; this.glide(.35); } this.changed?.();
  }
  /** Where the eyes are, without most of the nodding of a step. */
  eye(dt, yaw, pitch) {
    const a = this.stage.avatar, r = this.walk.root.position, now = a.bones.get('head').node.getWorldPosition(new V()).sub(r), b = this.bob; if (!b || b.distanceTo(now) > .6) this.bob = now; else { const k = (x) => 1 - Math.exp(-dt * x); b.x += (now.x - b.x) * k(16); b.z += (now.z - b.z) * k(16); b.y += (now.y - b.y) * k(11); }
    const [x, y, z] = AT[a.person] ?? [0, .07, .10]; return new V(x, y, z + .015).applyAxisAngle(new V(1, 0, 0), -pitch * .55).applyAxisAngle(new V(0, 1, 0), yaw).add(this.bob).add(r);
  }
  /** The head of the person you look out of is not drawn. */
  hide(on) { const a = this.stage.avatar; if (on === !!this.hidden && (!on || this.hidden === a)) return; if (this.hidden) headless(this.hidden, false); this.hidden = on ? a : null; if (on) headless(a, true); }
  /** The usual view in the room. */
  home() { this.orbit = this.back = null; this.leaving = 0; this.now = null; this.stage.controls.enabled = true; this.stage.frame('full', this.stage.avatar); }
  /** Another camera takes over, e.g. in the car. */
  rest() { if (this.orbit) { this.orbit = null; } this.pressed = 0; clearTimeout(this.timer); this.leaving = 0; this.back = null; this.now = null; this.drop(); }
  /** Places the camera. Called just before drawing; false when another camera is in use. */
  camera(dt) {
    if (!this.on) { this.hide(false); this.glass(false); if (this.was) { this.was = false; this.rest(); if (!this.drive.active) this.stage.controls.enabled = true; } return false; }
    const { stage, walk, orbit } = this, cam = stage.camera, c = stage.controls, watch = this.follow?.(), root = watch ?? walk.root.position, low = this.low = (this.low ?? 0) + ((watch ? 0 : Math.max(walk.prone.low, .36 * (walk.ducked ?? 0))) - (this.low ?? 0)) * (1 - Math.exp(-dt * 9)), H = lerp((stage.avatar.headHeight ?? 1.45) + .03, .62, low), k = (r) => 1 - Math.exp(-dt * r); if (!this.was) { this.was = true; if (this.view && !this.from) { this.behind(); this.now = null; } }
    c.enabled = false; if (this.view && !this.locked && !this.open) this.asked ??= 0;
    const ground = root.y - .72 * (walk.low ?? 0); this.y = this.y === undefined || this.far || Math.abs(this.y - ground) > 1.5 ? ground : this.y + (ground - this.y) * k(14);
    this.zoom += ((this.aiming && this.view && !orbit ? 1 : 0) - this.zoom) * k(13); const v = this.far ?? VIEWS[this.view], want = orbit && !this.far ? { d: this.view ? Math.max(v.d, 2.3) : 3.4, s: 0, h: -.18, fov: this.view ? v.fov : 44, y: H } : { ...v, y: this.view ? H : lerp(.95, .45, low) }; if (this.view && !this.own) want.d += low * .55; if (this.view && !orbit && !this.own) { const A = this.far?.aimed ?? AIMED; for (const n in A) want[n] = lerp(want[n], A[n], this.zoom); } want.s *= this.side;
    if (!this.now) this.now = { ...want }; else for (const n in want) this.now[n] += (want[n] - this.now[n]) * k(this.far ? 3 : n === 's' ? 8 : 10); const n = this.now;
    let yaw = orbit?.yaw ?? this.yaw, pitch = orbit?.pitch ?? this.pitch; if (this.swing) { const f = Math.exp(-dt * 11); this.swing.yaw *= f; this.swing.pitch *= f; yaw += this.swing.yaw; pitch += this.swing.pitch; if (Math.abs(this.swing.yaw) + Math.abs(this.swing.pitch) < .002) this.swing = null; }
    const arms = this.drive.armed?.arms; this.glass(!!(this.view && !orbit && (!this.far || this.far.aimed) && this.aiming && this.zoom > .62 && arms?.id && arms.spec.scope && arms.reload === null && arms.raise > .6)); if (this.scoped) { const quiet = walk.held.has('ShiftLeft') || walk.held.has('ShiftRight') ? .10 : lerp(1, .45, Math.max(walk.ducked ?? 0, walk.prone.k ?? 0)) * (1 + 1.6 * (walk.weight ?? 0)); this.calmly = (this.calmly ?? 1) + (quiet - (this.calmly ?? 1)) * k(5); const t = this.beat = (this.beat ?? 0) + dt; yaw += .0021 * this.calmly * (Math.sin(t * .83) + .45 * Math.sin(t * 1.9 + 1)); pitch += .0019 * this.calmly * (Math.sin(t * 1.27 + 2) + .4 * Math.sin(t * 2.6)); }
    if (!orbit && this.kick) { pitch += this.kick[0]; yaw += this.kick[1]; } const dir = aim(yaw, pitch), head = new V(root.x, this.y + n.y, root.z), to = head.clone().add(new V(-Math.cos(yaw) * n.s, n.h, Math.sin(yaw) * n.s)).addScaledVector(dir, -n.d);
    const own = (this.own || this.scoped) && !orbit, gun = own && !this.scoped && this.zoom > .002 ? arms : null; if (own) { to.copy(this.eye(dt, yaw, pitch)); if (gun?.id && gun.gun && gun.spec.sight) { const s = gun.spot(gun.spec.sight), far = Math.max(.14, s.clone().sub(to).dot(dir)); to.lerp(s.addScaledVector(dir, -far), smooth(this.zoom)); n.fov = VIEWS[OWN].fov + (gun.spec.zoom - VIEWS[OWN].fov) * this.zoom; } }
    // nothing may stand between the camera and the person
    const clear = own ? 1 : this.clear(head, to); this.free = clear < this.free ? clear : this.free + (clear - this.free) * k(5); if (this.back) { to.copy(root).add(this.back.p); } else to.lerpVectors(head, to, this.free);
    const target = this.back ? this.back.look.clone().add(root) : to.clone().addScaledVector(dir, Math.max(.6, n.d)); cam.up.set(0, 1, 0); cam.position.copy(to); cam.lookAt(target); let fov = this.scoped ? 2 * Math.atan(Math.tan(25 * Math.PI / 180) / this.power) * 180 / Math.PI : this.back ? this.from?.fov ?? cam.fov : n.fov + (this.drive.active ? stage.fovShift ?? 0 : 0);
    if (this.from) { const f = this.from; f.t += dt / f.seconds; if (f.t >= 1) { this.from = null; } else { const s = smooth(f.t); cam.position.lerpVectors(f.p, to, s); cam.quaternion.copy(f.q.clone().slerp(cam.quaternion, s)); fov = lerp(f.fov, fov, s); } }
    this.hide(own && (!this.from || this.from.t > .6)); c.target.copy(target); if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); if (own) cutAt(stage.avatar, cam, to);
    if (this.leaving > 0 && !orbit) { this.leaving -= dt; if (this.back ? !this.from : this.leaving <= 0) { this.leaving = 0; this.back = null; this.was = false; this.now = null; c.enabled = true; } } return true;
  }
  /** How much of the way from a to b is free, 0 to 1. */
  clear(a, b) {
    const d = b.clone().sub(a), long = d.length(); if (long < .05) return 1; const { drive, stage } = this;
    if (!drive.active) { this.ray.set(a, d.divideScalar(long)); this.ray.near = .1; this.ray.far = long + .15; const hit = this.ray.intersectObject(stage.streamingRoom.root, true).find((h) => h.object.visible && h.object.material?.opacity !== 0); return hit ? clamp((hit.distance - .15) / long, .12, 1) : 1; }
    const p = new V(), N = Math.ceil(long / .08); for (let i = 1; i <= N; i++) { p.lerpVectors(a, b, i / N); if (drive.blocks(p, a)) return clamp((i - 1.5) / N, .10, 1); } return 1;
  }
}
