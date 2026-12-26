// Mirrors on a wall that really reflect: one picture for all that hang in the same plane, drawn from behind the glass with everything in front of it.
import * as THREE from 'three';
import { likeScreen } from '../swift.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HALF = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4();
export class Glass {
  /** panes: four corners each, against the clock seen from the front. normal: where the glass looks. target: the picture of another one that is never seen together with this one. size: width and height in metres. */
  constructor(panes, normal, target = null, size = [1.27, 1.36]) {
    this.normal = normal.clone().normalize(); this.point = panes[0][0].clone(); this.cam = new THREE.PerspectiveCamera(); this.sight = new THREE.PerspectiveCamera(); this.target = target ?? likeScreen(new THREE.WebGLRenderTarget(1120, 640, { samples: 4 })); this.last = 0;
    const g = new THREE.BufferGeometry(), pos = [], uv = [], idx = []; for (const p of panes) { const n = pos.length / 3; for (const [i, c] of p.entries()) { pos.push(c.x, c.y, c.z); uv.push(...[[0, 0], [1, 0], [1, 1], [0, 1]][i]); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingBox(); this.box = g.boundingBox;
    this.uniforms = { map: { value: this.target.texture }, at: { value: new THREE.Matrix4() }, on: { value: 0 }, dull: { value: new THREE.Color(.40, .37, .32) }, size: { value: new THREE.Vector2(...size) } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: 'uniform mat4 at; varying vec4 vAt; varying vec2 vUv; void main() { vUv = uv; vec4 w = modelMatrix * vec4( position, 1. ); vAt = at * w; gl_Position = projectionMatrix * viewMatrix * w; }',
      // a cut edge all round bends the picture a little; the glass itself takes away a trace of red
      fragmentShader: `uniform sampler2D map; uniform float on; uniform vec3 dull; uniform vec2 size; varying vec4 vAt; varying vec2 vUv; void main() { vec2 e = min( vUv, 1. - vUv ) * size, s = sign( vUv - .5 ); float a = 1. - smoothstep( .0, .022, e.x ), b = 1. - smoothstep( .0, .022, e.y ), cut = max( a, b ); vec2 u = vAt.xy / vAt.w + vec2( a * s.x, b * s.y ) * .012; vec3 c = mix( dull, texture2D( map, u ).rgb * vec3( .955, .975, .965 ), on ); gl_FragColor = vec4( c * ( 1. + .10 * step( .3, cut ) ), 1. ); }` }));
    this.mesh.name = 'Looking glass'; this.mesh.raycast = () => {};
  }
  /** Whether the camera sees the front of the glass. */
  seen(camera) { if (V().setFromMatrixPosition(camera.matrixWorld).sub(this.point).dot(this.normal) < .02) return false; const f = this.frustum ??= new THREE.Frustum(); f.setFromProjectionMatrix((this.M ??= new THREE.Matrix4()).multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); return f.intersectsBox(this.box); }
  flip(v) { return v.addScaledVector(this.normal, -2 * v.dot(this.normal)); }
  /** Looks from the other side of the glass. */
  aim(camera) {
    const { cam, normal: n, point } = this, p = V().setFromMatrixPosition(camera.matrixWorld), look = this.flip(V(0, 0, -1).transformDirection(camera.matrixWorld)), up = this.flip(V(0, 1, 0).transformDirection(camera.matrixWorld)); p.addScaledVector(n, -2 * p.clone().sub(point).dot(n)); cam.position.copy(p); cam.up.copy(up); cam.lookAt(look.add(p)); cam.near = camera.near; cam.far = camera.far; cam.updateMatrixWorld(); cam.projectionMatrix.copy(camera.projectionMatrix); this.sight.matrixWorld.copy(cam.matrixWorld); this.sight.matrixWorldAutoUpdate = this.sight.matrixAutoUpdate = false; this.sight.matrixWorldInverse.copy(cam.matrixWorldInverse); this.sight.projectionMatrix.copy(camera.projectionMatrix);
    this.to = HALF.clone().multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    // the near side of the picture is laid into the glass, so nothing behind it gets in the way
    plane.setFromNormalAndCoplanarPoint(n, point).applyMatrix4(cam.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant + .004); const e = cam.projectionMatrix.elements; q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  /** Right after a picture of the world, when everything knows where it is. hide: what is not needed. */
  draw(renderer, scene, hide = []) {
    const r = renderer, was = r.shadowMap.autoUpdate, off = hide.filter((o) => o.visible); for (const o of off) o.visible = false; this.mesh.visible = false; r.shadowMap.autoUpdate = scene.matrixWorldAutoUpdate = false; r.setRenderTarget(this.target); r.clear(); r.render(scene, this.cam); r.setRenderTarget(null); scene.matrixWorldAutoUpdate = true; r.shadowMap.autoUpdate = was; this.mesh.visible = true; for (const o of off) o.visible = true; this.uniforms.at.value.copy(this.to); this.uniforms.on.value = 1;
  }
}
