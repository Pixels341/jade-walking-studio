// Where a new skin lies over somebody's own (scalp.js), the old one below it is not drawn: it ends in teeth and curls where the old hair grew.
// Where the new skin runs out, the old one is drawn a little farther back on the same line of sight: a smile moves it, and it must not come through.
import { clamp, NV, read } from './net.js';

const LINE = .995;   // the new skin is full from here on. Not lower: a triangle that reaches out of the full part would lose more than is covered
/** Gets the materials of a person ready for it, once, when the person is loaded. Without the numbers in the shape nothing is cut. */
export function cuttable(avatar) {
  const done = new Set(); avatar.vrm.scene.traverse((o) => { if (o.isSkinnedMesh) for (const m of [o.material].flat()) {
    if (done.has(m) || !m.isMeshStandardMaterial || /hair|cornea|eye|lash|lens|glass/i.test(m.name)) continue; done.add(m); const was = m.onBeforeCompile, key = m.customProgramCacheKey?.() ?? '';
    m.onBeforeCompile = (s, r) => { was?.call(m, s, r); const put = (k, a, b) => { if (!s[k].includes(a)) throw new Error('shader: ' + a); s[k] = s[k].replace(a, a + '\n' + b); }; put('vertexShader', '#include <common>', 'attribute float under; varying float vUnder;'); put('vertexShader', '#include <begin_vertex>', 'vUnder = under;'); put('vertexShader', '#include <project_vertex>', 'if ( under > 0. ) gl_Position = projectionMatrix * vec4( mvPosition.xyz * ( 1. + .010 * smoothstep( 0., .22, under ) / max( .05, length( mvPosition.xyz ) ) ), 1. );'); put('fragmentShader', '#include <common>', 'varying float vUnder;'); put('fragmentShader', '#include <clipping_planes_fragment>', `if ( vUnder > ${LINE} ) discard;`); };
    m.customProgramCacheKey = () => key + '|cut'; m.needsUpdate = true;
  } }); return avatar;
}
/** How far every point of a mesh lies under the new skin, 0..1. to: turns a point of the mesh into the frame of the skull. Null if nowhere. Yields now and then. */
export function* under(position, h, to) {
  const n = position.count, out = new Uint8Array(n); let any = false; for (let i = 0; i < n; i++) { if (i % 6000 === 5999) yield; const p = to(position, i); if (!p) continue; const w = h.net.of(p); if (w[1] > NV - 1.01) continue; const r = read(h.r, w[0], w[1]); if (w[2] < r - .022 || w[2] > r + .05) continue; const a = read(h.al, w[0], w[1]); if (a > 3) { out[i] = a; any = true; } } return any ? out : null;
}
