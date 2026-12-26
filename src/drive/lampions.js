// The small lights of the brick house: string lights, candles and lanterns as soft points. One picture for all of them.
import * as THREE from 'three';
import { AIR, HOME } from './land.js';
/** list: [x, y, z, size, hue] each. A hue below zero: the glow of a fire, without a wick in the middle. */
export function lampions(list, name = 'String lights') {
  const n = list.length, P = new Float32Array(n * 3), D = new Float32Array(n * 3), g = new THREE.BufferGeometry(); list.forEach(([x, y, z, s, h], i) => { P.set([x, y, z], i * 3); D.set([s, h, (i * 2.399) % 6.283], i * 3); }); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('data', new THREE.BufferAttribute(D, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...AIR, ...HOME, uHigh: { value: 900 } },
    vertexShader: `attribute vec3 data; uniform float uTime, uHigh, uGlow; varying vec4 vC; varying float vCore;
      void main() { vec4 p = modelViewMatrix * vec4( position, 1. ); gl_Position = projectionMatrix * p; float d = max( .3, - p.z ), size = data.x * ( .055 + .040 * uGlow ), px = size * projectionMatrix[ 1 ][ 1 ] * uHigh / d; float least = 2.4; gl_PointSize = clamp( px, least, 220. ); gl_Position.z -= .0004 * gl_Position.w;
      float still = data.x > 2. ? .90 + .10 * sin( uTime * 7. + data.z ) * sin( uTime * 4.3 + data.z * 3. ) : .94 + .06 * sin( uTime * 1.7 + data.z ); vCore = data.y < 0. ? - 1. : clamp( px / 9., 0., 1. ); vC = vec4( data.y < 0. ? vec3( 1., .36, .07 ) : mix( vec3( 1., .70, .30 ), vec3( 1., .82, .50 ), data.y ), min( 1., px / least ) * still * ( .40 + .62 * uGlow ) * exp( - d * .0022 ) ); }`,
    fragmentShader: `varying vec4 vC; varying float vCore; void main() { vec2 q = gl_PointCoord * 2. - 1.; float r = dot( q, q ); if ( r > 1. ) discard; float halo = pow( 1. - r, 3. ), core = vCore < 0. ? 0. : smoothstep( .085, .02, r ); vec3 c = vC.rgb * halo * .62 + vec3( 1., .93, .74 ) * core * mix( .9, 1.25, vCore ); gl_FragColor = vec4( c * vC.a, 1. ); }` });
  const o = new THREE.Points(g, m); o.name = name; o.renderOrder = 3; o.raycast = () => {}; const size = new THREE.Vector2(); o.onBeforeRender = (r) => { const t = r.getRenderTarget(); m.uniforms.uHigh.value = t ? t.height : r.getDrawingBufferSize(size).y; }; return o;
}
