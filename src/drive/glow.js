// Light of tubes under the vehicles. It is real light: the ground near a car, the wheels and the floor of the shop work out
// how much of it arrives, so it follows every bump, and what is smooth shows the tubes in it.
import * as THREE from 'three';
import { clamp } from './map.js';
import { otherOf } from './look.js';

const CARS = 2, ROWS = 5, DATA = new Float32Array(CARS * ROWS * 4), owner = new Array(CARS).fill(null), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { sin, PI, min, max } = Math;

const PARS = `
uniform vec4 glowP[ ${CARS * ROWS} ];
/** The nearest point on the frame of tubes. */
vec2 glowEdge( const in vec2 q, const in vec2 h ) { vec2 a = abs( q ), g = h - a, c = min( a, h ); if ( min( g.x, g.y ) > 0. ) c = g.x < g.y ? vec2( h.x, a.y ) : vec2( a.x, h.y ); return c * ( step( 0., q ) * 2. - 1. ); }
vec3 glowTint( const in vec2 e, const in float l, const in vec4 one, const in vec4 two ) { vec3 c = mix( two.rgb, one.rgb, .5 + .5 * e.y / l ); if ( one.w >= 0. ) c *= .10 + 1.7 * pow( .5 + .5 * cos( 6.2832 * one.w - 2. * atan( e.x, e.y ) ), 4. ); return c; }
`, CODE = `
if ( glowP[ 0 ].w + glowP[ ${ROWS} ].w > 0. ) {
  mat3 toWorld = transpose( mat3( viewMatrix ) ); vec3 gp = cameraPosition - toWorld * vViewPosition;
  for ( int i = 0; i < ${CARS}; i ++ ) {
    vec4 P = glowP[ i * ${ROWS} ]; vec3 o = gp - P.xyz; if ( P.w > 0. && dot( o, o ) < 30. ) {
      vec4 R = glowP[ i * ${ROWS} + 1 ], F = glowP[ i * ${ROWS} + 2 ], C1 = glowP[ i * ${ROWS} + 3 ], C2 = glowP[ i * ${ROWS} + 4 ]; mat3 B = transpose( mat3( R.xyz, cross( F.xyz, R.xyz ), F.xyz ) ); vec2 h = vec2( R.w, F.w );
      vec3 p = B * o, n = B * ( toWorld * geometryNormal ), v = B * ( toWorld * geometryViewDir ), r = reflect( - v, n ); vec2 e = glowEdge( p.xz, h ); vec3 l = vec3( e.x, 0., e.y ) - p; float d2 = dot( l, l ) + .004, d = sqrt( d2 ); l /= d;
      float fade = smoothstep( 30., 12., dot( o, o ) ); vec3 k = ( material.diffuseContribution * .7 + glowMore ) * glowTint( e, h.y, C1, C2 ) * max( dot( n, l ) * .68 + .32, 0. ) * ( 1. - smoothstep( -.12, .42, -l.y ) ) * .34 / ( d2 + .30 * d );
      if ( r.y > .02 && p.y < 0. && material.roughness < .85 ) { float far = - p.y / r.y; vec2 q = p.xz + r.xz * far, u = glowEdge( q, h ); float w = material.roughness * material.roughness * .8 + .02, a = length( q - u ) / ( far + .05 ), f = pow( 1. - max( dot( v, n ), 0. ), 5. ); k += ( material.specularColorBlended + f * .7 * ( 1. - material.roughness ) ) * glowTint( u, h.y, C1, C2 ) * .10 * w / ( a * a + w * w ); }
      reflectedLight.directDiffuse += k * P.w * fade;
    }
  }
}
`;
/** Lets a surface take the light of the tubes. s: its shader, from onBeforeCompile. Only what lies or rolls near a car does, since every shader that knows about it takes longer to prepare. more: asphalt is almost black and would swallow it. */
export function glows(s, more = .085) {
  if (s.fragmentShader.includes('glowEdge')) return; s.uniforms.glowP = { value: DATA }; const put = (at, code) => { if (!s.fragmentShader.includes(at)) throw new Error('shader: ' + at); s.fragmentShader = s.fragmentShader.replace(at, () => at + code); }; put('#include <lights_physical_pars_fragment>', `\nconst float glowMore = ${more.toFixed(3)};` + PARS); put('#include <lights_fragment_end>', CODE);
}

const A = new THREE.Color(), B = new THREE.Color(), R = V(), F = V(), P = V(), Y = V();
export class Glow {
  /** The tubes of one vehicle. root: the group it stands in, spec: its size. */
  constructor(root, spec) {
    this.root = root; this.spec = spec; this.slot = -1; const s = spec.bike ? [.095, .280, .25] : spec.saddle ? [.25, .27, .33] : [spec.half[0] - .13, .175, spec.half[1] - .62]; [this.w, this.y, this.l] = s; const tube = (len, x, z, turn) => { const g = new THREE.CapsuleGeometry(.011, len, 3, 8).rotateX(PI / 2).rotateY(turn).translate(x, 0, z), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false })); m.raycast = () => {}; m.name = 'Neon tube'; return m; }; this.tubes = new THREE.Group(); this.tubes.position.y = this.y; const { w, l } = this; const free = spec.saddle ? l : spec.wheelbase / 2 - spec.radius - .10; this.tubes.add(tube(free * 2, w, 0, 0), tube(free * 2, -w, 0, 0)); if (!spec.bike) this.tubes.add(tube(w * 1.6, 0, -l - .22, PI / 2), tube(w * 1.6, 0, l + .22, PI / 2)); this.tubes.visible = false; root.add(this.tubes);
  }
  /** look: what was chosen; seen: false while the vehicle is not there. */
  update(time, look, night, seen, lift = 0) {
    const on = seen && !!look?.glow; this.tubes.visible = on; if (!on) { this.free(); return; } if (this.slot < 0) { this.slot = owner.indexOf(null); if (this.slot < 0) return; owner[this.slot] = this; } const mode = look.beam ?? 'steady', bright = [.55, 1, 1.75][look.shine ?? 1]; A.set(look.glow); B.copy(A); if (mode === 'two' || mode === 'run') B.set(otherOf(look)); if (mode === 'rainbow') { const h = time * .09 % 1; A.setHSL(h, 1, .5); B.setHSL((h + .28) % 1, 1, .5); } const k = bright * (1.15 + 1.6 * (1 - night)) * (mode === 'breathe' ? .16 + .84 * (.5 - .5 * Math.cos(time * 1.9)) ** 1.4 : 1) * clamp(1 - lift / 6, .25, 1);
    // a pure blue looks darker than a yellow of the same strength
    for (const c of [A, B]) { const l = .30 * c.r + .59 * c.g + .11 * c.b; c.multiplyScalar(min(2.6, .62 / max(.12, l) ** .55)); } const e = this.root.matrixWorld.elements, i = this.slot * ROWS * 4; R.set(e[0], e[1], e[2]).normalize(); F.set(e[8], e[9], e[10]).normalize(); Y.set(e[4], e[5], e[6]).normalize(); P.set(e[12], e[13], e[14]).addScaledVector(Y, this.y); DATA.set([P.x, P.y, P.z, k, R.x, R.y, R.z, this.w, F.x, F.y, F.z, this.l, A.r, A.g, A.b, mode === 'run' ? (time * .42) % 1 : -1, B.r, B.g, B.b, 0], i);
    const T = this.tubes.children, m = min(1.6, .45 + k * .5); T.forEach((t, n) => { t.material.color.copy(n < 2 ? A.clone().lerp(B, .5) : n === 2 ? B : A).multiplyScalar(m).lerp(new THREE.Color(1, 1, 1), .22); });
  }
  free() { if (this.slot < 0) return; DATA.fill(0, this.slot * ROWS * 4, (this.slot + 1) * ROWS * 4); owner[this.slot] = null; this.slot = -1; }
  dispose() { this.free(); this.tubes.removeFromParent(); for (const t of this.tubes.children) { t.geometry.dispose(); t.material.dispose(); } }
}
