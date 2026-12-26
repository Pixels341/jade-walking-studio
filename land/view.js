// A plain page to look at the models one by one, in the same light as in the game.
import * as THREE from 'three';
import * as L from '../src/drive/land.js';
import { lampions } from '../src/drive/lampions.js';
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); document.body.style.margin = 0; document.body.append(R.domElement); R.toneMapping = THREE.NeutralToneMapping; R.shadowMap.enabled = true;
const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(32, 1, .05, 900), SUN = new THREE.Vector3(.62, .66, .42).normalize(); S.background = new THREE.Color(.42, .56, .72);
const sky = new THREE.Scene(); sky.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){float h=normalize(d).y;gl_FragColor=vec4(h>0.?mix(vec3(.6,.74,.88),vec3(.075,.215,.56),pow(h,.5)):vec3(.15,.148,.14),1.);}' }))); const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(sky, 0, .1, 100).texture; S.environmentIntensity = .86;
const sun = new THREE.DirectionalLight(new THREE.Color(1, .94, .84), 3.3); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.normalBias = .03; sun.shadow.bias = -.0005; S.add(sun, sun.target, new THREE.HemisphereLight(new THREE.Color(.86, .92, 1), new THREE.Color(.4, .39, .34), .62));
const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#5a6f35', roughness: 1 })); floor.receiveShadow = true; S.add(floor);
let extra = null; const ready = (async () => { for (const id of window.PACKS) { const h = await L.loadPack(id); if (h.bulbs) extra = h; } })();
/** list: [[model, x, z, turn, version]…]; cam: [x,y,z, tx,ty,tz, fov]. */
window.shot = async (w, h, list, cam, { night = 0, floor: f = true, sun: way = null, back = null } = {}) => {
  await ready; R.setSize(w, h); const g = new THREE.Group(); let r = 3; for (const [id, x = 0, z = 0, a = 0, lod = 0, s = 1, y = 0] of list) { const o = L.single(id, lod); o.position.set(x, y, z); o.rotation.y = a; o.scale.setScalar(s); g.add(o); const b = L.size(id); r = Math.max(r, Math.hypot(x, z) + Math.max(b[1][0], b[1][1], b[1][2]) * 1.6); } if (extra && list.some((q) => q[0] === 'home')) g.add(lampions(extra.bulbs)); S.add(g); L.paintSigns(); await L.settled();
  floor.visible = f; const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 6 * r; c.updateProjectionMatrix(); S.background.set(back ?? '#6b8fb8'); sun.position.copy(way ? new THREE.Vector3(...way).normalize() : SUN).multiplyScalar(3 * r); L.lights(night); sun.intensity = 3.3 - 2.9 * night; S.environmentIntensity = .86 - .74 * night;
  C.aspect = w / h; C.fov = cam[6] ?? 32; C.position.set(cam[0], cam[1], cam[2]); C.lookAt(cam[3], cam[4], cam[5]); C.updateProjectionMatrix(); R.render(S, C); R.render(S, C); const u = R.domElement.toDataURL('image/jpeg', .9); g.removeFromParent(); return u;
};
window.modelNames = async () => { await ready; return L.names(); }; window.ready = ready;
