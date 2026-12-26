// The clothes a person came in, in other colours. Skin, hair and metal stay as they are; what is cloth is told apart by its colour and by where it sits on the body.
import * as THREE from 'three';
import { NOISE3, unsoiled } from '../grime.js';

const rgb = (h) => { const c = new THREE.Color(h); return `vec3( ${[c.r, c.g, c.b].map((v) => v.toFixed(5)).join(', ')} )`; };
/** Spots in three tones over a ground tone; gear (vest, belt) and boots in one tone each. */
const camo = (a, b, c, gear, boots) => `float n1 = dn( vDye * vec3( 13., 19., 13. ) ) * .6 + dn( vDye * 31. + 5. ) * .28 + dn( vDye * 70. ) * .12, n2 = dn( vDye * vec3( 16., 22., 16. ) + 11. ) * .6 + dn( vDye * 38. + 3. ) * .28 + dn( vDye * 80. ) * .12;
    vec3 to = mix( mix( ${rgb(a)}, ${rgb(b)}, smoothstep( .50, .515, n1 ) ), ${rgb(c)}, smoothstep( .575, .59, n2 ) ); float vest = step( 1.215, vDye.y ) * step( abs( vDye.x ), .168 ) * step( vDye.y, 1.535 ), belt = step( 1.095, vDye.y ) * step( vDye.y, 1.185 ) * step( abs( vDye.x ), .20 );
    to = mix( to, ${rgb(gear)}, max( vest, belt ) * .92 ); to = mix( to, ${rgb(boots)}, step( vDye.y, .185 ) ); to *= clamp( pow( l / .0125, .62 ), .42, 1.75 ); float cloth = ( 1. - smoothstep( .075, .17, l ) ) * ( 1. - smoothstep( 1.622, 1.630, vDye.y - .055 * smoothstep( .01, -.03, vDye.z ) ) ) * ( 1. - skin );`;
const DYES = {
  jade: { parts: /^$|^Jade (sleeve cloth|cloth inside|glove leather)$/, desert: camo('#c4aa7c', '#977a50', '#65502f', '#7d613b', '#93734a'), arctic: camo('#d6dade', '#a2abb3', '#566069', '#79828a', '#aab0b5') },
  robin: { parts: /^Robin body$/, cherry: `float jean = smoothstep( .32, .52, ( c.b - c.r ) / max( c.b, .001 ) ) * ( 1. - smoothstep( 1.02, 1.05, vDye.y ) ); vec3 to = mix( ${rgb('#a3141f')} * clamp( pow( l / .040, .8 ), .25, 1.9 ), vec3( .0165, .017, .0205 ) * clamp( pow( l / .085, .9 ), .3, 2.6 ), jean );
    float cloth = max( jean, ( 1. - smoothstep( .11, .20, l ) ) * smoothstep( .855, .865, vDye.y + .06 * step( abs( vDye.x ), .5 ) ) * ( 1. - smoothstep( .015, .06, q.r - q.b ) ) ) * ( 1. - skin );` },
};
const undyed = new WeakMap();   // what is dyed anew is always the cloth as it came
/** The materials with the new colours: [{ o, was, now }] for every mesh that changes. */
export function dye(meshes, person, id) {
  const all = DYES[person], code = all[id], made = new Map(), out = [];
  for (const o of meshes) { const m = undyed.get(o.material) ?? o.material; if (Array.isArray(m) || !m.isMeshStandardMaterial || !all.parts.test(m.name)) continue; if (!made.has(m)) made.set(m, again(m, code, `${person}-${id}`)); out.push({ o, was: m, now: made.get(m) }); } return out;
}
function again(m, code, key) {
  const { userData } = m; m.userData = {}; const n = m.clone(); m.userData = userData; const [was, name] = unsoiled(m), k = name.call(m);
  undyed.set(n, m); n.onBeforeCompile = (s, r) => {
    was.call(n, s, r); const put = (kind, a, b) => { if (!s[kind].includes(a)) throw new Error('shader: ' + a); s[kind] = s[kind].replace(a, a + b); };
    put('vertexShader', '#include <common>', '\nvarying vec3 vDye;'); put('vertexShader', '#include <begin_vertex>', '\n#ifdef USE_SKINNING\n  vDye = ( bindMatrix * vec4( position, 1. ) ).xyz;\n#else\n  vDye = position;\n#endif\n  vDye.y += ' + (key.startsWith('jade') ? '.951' : '0.') + ';'); put('fragmentShader', '#include <common>', '\nvarying vec3 vDye; ' + NOISE3.replaceAll('gh(', 'dh(').replaceAll('gn(', 'dn('));
    put('fragmentShader', '#include <color_fragment>', `\n  { vec3 c = diffuseColor.rgb, q = sqrt( c ); float l = dot( c, vec3( .3, .55, .15 ) ), skin = smoothstep( .05, .12, q.r - q.b ) * smoothstep( .28, .42, q.r ); ${code} diffuseColor.rgb = mix( c, to, cloth ); }`);
  }; n.customProgramCacheKey = () => `${k}|dye-${key}`; return n;
}
