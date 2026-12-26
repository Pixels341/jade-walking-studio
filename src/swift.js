// The same picture with less work for the processor: fewer changes of program between two draws, and nothing said about lamps that are off.
import * as THREE from 'three';
import { cast } from './drive/umbra.js';

{ // a lamp that is off, or too far away, costs nothing on the graphics card either
  const C = THREE.ShaderChunk, all = C.lights_fragment_begin, dir = all.indexOf('NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), cut = dir < 0 ? all.length : dir, call = 'RE_Direct( directLight,', head = all.slice(0, cut);
  if (dir < 0 || !head.includes(call)) console.error('three.js changed: lamps'); else C.lights_fragment_begin = head.replaceAll(call, 'if ( directLight.visible ) ' + call) + all.slice(cut);
}

/** Things so small that they would be a few dots in the picture are left out. at: the eye, k: how small, as radius over distance; 0: everything is drawn. */
export const tiny = { at: new THREE.Vector3(), k: 0 };
{
  const ball = new THREE.Sphere(); THREE.Frustum.prototype.intersectsObject = function (o) {
    if (o.userData.coach) return false;   // drawn together with the rest of its car
    let s = o.boundingSphere; if (s === null) { o.computeBoundingSphere(); s = o.boundingSphere; } else if (s === undefined) { const g = o.geometry; if (g.boundingSphere === null) g.computeBoundingSphere(); s = g.boundingSphere; }
    ball.copy(s).applyMatrix4(o.matrixWorld); if (tiny.k && ball.radius < tiny.k * ball.center.distanceTo(tiny.at)) return false; return this.intersectsSphere(ball);
  };
}

/** Tells a program about a lamp only while it shines, and once more when it goes out. */
export function quiet(lamps) {
  const dark = lamps.seq.map(() => false);
  lamps.setValue = function (gl, value, textures) {
    for (let i = 0; i < this.seq.length; i++) { const u = this.seq[i], v = value[u.id], c = v.color, off = c.r === 0 && c.g === 0 && c.b === 0; if (off && dark[i]) continue; dark[i] = off; u.setValue(gl, v, textures); }
  };
  lamps.quiet = true;
}

/** Solid things in an order in which each program is needed only once. */
export const order = (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || (a.material.swift ?? 0) - (b.material.swift ?? 0) || a.material.id - b.material.id || a.materialVariant - b.materialVariant || a.z - b.z || a.id - b.id;

/** Glass with two sides is drawn in one go: three.js would draw it twice and set it up anew each time. */
export const once = (m) => { if (m?.transparent && m.side === THREE.DoubleSide) m.forceSinglePass = true; };

/** Tells a program the places of the shadows only when they have changed since it last heard them. */
function heard(u) {
  let was = null; u.setValue = function (gl, list) {
    const n = this.size * 16; if (was?.length !== n) was = new Float32Array(n).fill(NaN); let news = false;
    for (let i = 0, k = 0; i < this.size; i++) { const e = list[i].elements; for (let j = 0; j < 16; j++, k++) { const v = Math.fround(e[j]); if (was[k] !== v) { was[k] = v; news = true; } } } if (news) gl.uniformMatrix4fv(this.addr, false, was);
  };
}
/** Pictures that nearly every program looks at keep a place of their own, so that they are not hung up again each time. */
const PLACE = { envMap: 15, dfgLUT: 14 }, FLAT = 0x8B5E;
function hung(u, place) { const usual = u.setValue; u.setValue = function (gl, v, textures) { if (!v) { usual.call(this, gl, v, textures); return; } if (this.cache[0] !== place) { gl.uniform1i(this.addr, place); this.cache[0] = place; } textures.setTexture2D(v, place); }; }

export class Swift {
  constructor(renderer) { this.renderer = renderer; this.n = 0; this.known = 0; renderer.setOpaqueSort(order); const { shadowMap: s } = renderer, draw = s.render; s.render = function (...a) { cast(true); try { return draw.apply(this, a); } finally { cast(false); } }; }
  /** After a picture: looks at what was drawn. New programs learn to be quiet, and materials remember their program. */
  after(scene) {
    const r = this.renderer, many = r.info.programs?.length ?? 0; if (many === this.known && this.n++ % 20) return; this.known = many;
    const list = r.renderLists.get(scene, 0); for (const part of [list.opaque, list.transparent, list.transmissive]) for (const item of part) {
      const m = item.material; once(m); const p = m && r.properties.get(m).currentProgram; if (!p) continue; m.swift = p.id; if (p.swift) continue; p.swift = true; const u = p.getUniforms().map; for (const k of ['pointLights', 'spotLights']) if (u[k]?.seq && !u[k].quiet) quiet(u[k]);
      for (const k of ['spotLightMatrix', 'directionalShadowMatrix']) if (u[k]?.size) heard(u[k]); for (const k in PLACE) if (u[k]?.type === FLAT && !u[k].size) hung(u[k], PLACE[k]);
    }
  }
}

/** Something that never moves: its place is worked out once, and then nobody asks it or its parts again. */
export function still(o) { o.updateMatrixWorld(true); o.updateMatrixWorld = function (force) { if (force || this.moved) { this.moved = false; delete this.updateMatrixWorld; still(this); } }; return o; }

/** A picture that is drawn exactly like the screen itself, so that nothing has to be made ready a second time for it. Its colors are those of the finished picture. */
export function likeScreen(target) { target.isXRRenderTarget = true; target.texture.colorSpace = THREE.SRGBColorSpace; target.texture.internalFormat = 'RGBA8'; return target; }
