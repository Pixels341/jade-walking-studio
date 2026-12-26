// Which spot of somebody's clothes is under the mouse? The graphics card knows, because it alone moves the cloth: the person is drawn once more, a few
// points large, and instead of colours it writes down where each point lies while they stand in their rest pose.
import * as THREE from 'three';
import { inkOf } from './fabric.js';

const LAYER = 9, SIDE = 5, STEP = 9,   /* so many points a side, so many dots of the screen apart; the one in the middle is the spot itself, the others tell which way the cloth faces round it */
   VERTEX = `varying vec3 vAt, vTo, vUp; varying vec2 vPic;
#include <common>
#include <skinning_pars_vertex>
void main() {
  #include <beginnormal_vertex>
  #include <begin_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
  vAt = ( bindMatrix * vec4( position, 1. ) ).xyz; vTo = mat3( bindMatrix ) * normal; vUp = mat3( bindMatrix ) * ( transpose( mat3( modelMatrix ) * mat3( skinMatrix ) ) * vec3( 0., 1., 0. ) ); vPic = uv;
}`, FRAGMENT = `precision highp float; uniform float kind; uniform sampler2D map; varying vec3 vAt, vTo, vUp; varying vec2 vPic; layout( location = 0 ) out vec4 oAt; layout( location = 1 ) out vec4 oTo; layout( location = 2 ) out vec4 oUp;
void main() { float k = min( kind, 1. ); if ( kind > 1.5 ) { vec3 q = sqrt( texture2D( map, vPic ).rgb ); k = 1. - step( .5, smoothstep( .05, .12, q.r - q.b ) * smoothstep( .28, .42, q.r ) ); } oAt = vec4( vAt, k > .5 ? 1. : .5 ); oTo = vec4( normalize( vTo ), 1. ); oUp = vec4( normalize( vUp ), 1. ); }`;
const HAIR = /hair|lash|lens|cornea|brow/i;

export class Picker3 {
  constructor(stage) { this.stage = stage; this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = this.cam.matrixWorldAutoUpdate = false; this.cam.layers.set(LAYER); this.made = new WeakMap(); this.out = new Float32Array(4 * SIDE * SIDE); }
  /** The stand-in for a material while the spot is looked up. */
  plain(m) { let p = this.made.get(m); if (!p) { const own = inkOf(m); p = new THREE.ShaderMaterial({ name: 'Spot', glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide, uniforms: { kind: { value: own === undefined ? 0 : own && m.map ? 2 : 1 }, map: { value: own ? m.map : null } } }); this.made.set(m, p); } return p; }
  /** x, y: the place in the picture, -1 … 1. Returns { cloth, at, to, up } in the rest pose, or null. */
  at(avatar, x, y) {
    const { stage, cam } = this, r = stage.renderer, c = stage.camera, w = r.domElement.width, h = r.domElement.height, scene = avatar.vrm.scene, back = []; if (Math.abs(x) >= 1 || Math.abs(y) >= 1) return null; const T = this.target ??= new THREE.WebGLRenderTarget(SIDE, SIDE, { count: 3, type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
    // the same view, so much larger that these few points fill it
    const X = (Math.floor((x + 1) / 2 * w) + .5) / w * 2 - 1, Y = (Math.floor((y + 1) / 2 * h) + .5) / h * 2 - 1; c.updateMatrixWorld(); cam.near = c.near; cam.far = c.far; cam.matrixWorld.copy(c.matrixWorld); cam.matrixWorldInverse.copy(c.matrixWorldInverse); const kx = w / SIDE / STEP, ky = h / SIDE / STEP; cam.projectionMatrix.set(kx, 0, 0, -X * kx, 0, ky, 0, -Y * ky, 0, 0, 1, 0, 0, 0, 0, 1).multiply(c.projectionMatrix); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    scene.traverseVisible((o) => { const m = o.material; if (!o.isSkinnedMesh || Array.isArray(m) || HAIR.test(o.name + ' ' + m.name) || m.transparent) return; back.push([o, m, o.frustumCulled]); o.material = this.plain(m); o.frustumCulled = false; o.layers.enable(LAYER); });
    const was = r.getRenderTarget(), color = r.getClearColor(new THREE.Color()), alpha = r.getClearAlpha(), auto = r.autoClear; let l = null;
    try { r.setRenderTarget(T); r.setClearColor(0, 0); r.autoClear = true; r.render(scene, cam); l = [0, 1, 2].map((i) => { r.readRenderTargetPixels(T, 0, 0, SIDE, SIDE, this.out, undefined, i); return Float32Array.from(this.out); }); }
    finally { r.setRenderTarget(was); r.setClearColor(color, alpha); r.autoClear = auto; for (const [o, m, f] of back) { o.material = m; o.frustumCulled = f; o.layers.disable(LAYER); } }
    const m = 4 * (SIDE * SIDE >> 1); if (!l || l[0][m + 3] < .25 || !l.every((q) => [0, 1, 2].every((e) => Number.isFinite(q[m + e])))) return null; const [at, to, up] = l.map((q) => new THREE.Vector3().fromArray(q, m)), v = new THREE.Vector3(), sum = to.clone();
    for (let i = 0; i < 4 * SIDE * SIDE; i += 4) if (i !== m && l[0][i + 3] > .75 && v.fromArray(l[0], i).distanceTo(at) < .07 && v.fromArray(l[1], i).dot(to) > -.2) sum.add(v); if (sum.lengthSq() > .01) to.copy(sum).normalize(); return { cloth: l[0][m + 3] > .75, at, to, up };
  }
}
