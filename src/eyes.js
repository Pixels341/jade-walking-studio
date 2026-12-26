// Looking through your own eyes: your hair would hang in front of them, and you would see the inside of your face.
import * as THREE from 'three';

const CLOSE = .07, CHIN = .035;   // nothing is drawn closer than this; how far the head reaches below its joint

/** Gets a person's materials ready for it once, when the person is loaded. Afterwards looking through these eyes changes one number, and nothing has to be made anew. */
export function sighted(avatar) {
  const near = avatar.near = { value: 0 }, done = new Set(), head = avatar.vrm.humanoid.getRawBoneNode('head'); if (avatar.person === 'jade' || !head) return avatar;
  avatar.vrm.scene.traverse((o) => { if (o.isMesh) for (const m of [o.material].flat()) { if (done.has(m) || !m.isMeshStandardMaterial || /hair/i.test(o.name + ' ' + m.name)) continue; done.add(m); seeing(m, near, chinOf(o.skeleton, head)); } }); return avatar;
}
/** How high the head begins, where a person stands as modelled. */
export function chinOf(skeleton, head) { const i = skeleton?.bones.indexOf(head) ?? -1; return i < 0 ? -1e3 : new THREE.Vector3().setFromMatrixPosition(skeleton.boneInverses[i].clone().invert()).y - CHIN; }
/** The same for one material: also for clothes that are put on later. */
export function seeing(m, near, high) {
    const was = m.onBeforeCompile, key = m.customProgramCacheKey?.() ?? '', chin = { value: high };
    m.onBeforeCompile = (s, r) => {
      was?.call(m, s, r); s.uniforms.eyesNear = near; s.uniforms.eyesChin = chin; const put = (k, a, b) => { if (!s[k].includes(a)) throw new Error('shader: ' + a); s[k] = s[k].replace(a, a + '\n' + b); };
      put('vertexShader', '#include <common>', 'uniform float eyesChin; varying float vHead;'); put('vertexShader', '#include <begin_vertex>', '#ifdef USE_SKINNING\n  vHead = ( bindMatrix * vec4( position, 1. ) ).y - eyesChin;\n#else\n  vHead = 1.;\n#endif');
      put('fragmentShader', '#include <common>', 'uniform float eyesNear; varying float vHead;'); put('fragmentShader', '#include <clipping_planes_fragment>', 'if ( eyesNear > 0. && ( vHead > 0. || vViewPosition.z < eyesNear ) ) discard;');
    }; m.customProgramCacheKey = () => key + '|eyes'; m.needsUpdate = true; return m;
}
/** While the camera still glides towards the eyes, everything behind them is out of sight too. eye: where the eyes are. */
export function cutAt(avatar, camera, eye) { const e = camera.matrixWorld.elements; if (avatar?.near?.value) avatar.near.value = CLOSE + Math.max(0, (camera.position.x - eye.x) * e[8] + (camera.position.y - eye.y) * e[9] + (camera.position.z - eye.z) * e[10]); }
export function headless(avatar, on) {
  if (!avatar) return; if (avatar.near) avatar.near.value = on ? CLOSE : 0;
  avatar.hairs ??= (() => { const l = [], own = avatar.person && avatar.person !== 'jade'; avatar.vrm.scene.traverse((o) => { if (!o.isMesh) return; const m = [o.material].flat()[0]; if (/hair/i.test(o.name + ' ' + m.name) || (own && !m.isMeshStandardMaterial)) l.push(o); }); return l; })(); for (const o of avatar.hairs) o.visible = !on && !o.userData.off;
}
