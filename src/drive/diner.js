// The diner beside the car park: a real building with everything in it. Shapes, pictures and the light of its lamps
// and of the day were made in Blender (see the folder diner). Here it is opened, lit and kept moving.
import * as THREE from 'three';
import { glows } from './glow.js';
import { sortOut } from './cells.js';
import { mix } from './map.js';

/** Where it stands: its front looks along +x, to the car park. floor: height of the floor inside. */
export const SPOT = { x: -50.5, z: 0, floor: .6 }, HALF = { x: 8.34, z: 3.16 }, WALL = .16;
/** Local to the building: x along the counter (left as you come in is +x), y from the floor, z to the front. */
export const toWorld = (x, y, z, v = new THREE.Vector3()) => v.set(SPOT.x + z, SPOT.floor + y, SPOT.z - x);
export const toLocal = (p, v = new THREE.Vector3()) => v.set(SPOT.z - p.z, p.y - SPOT.floor, p.x - SPOT.x);
/** Which way somebody looks in the world who looks along a in the building. */
export const heading = (a) => a + Math.PI / 2;

const BLOBS = 12, C = THREE.ShaderChunk, MIDDLE = 'EXT_DINER';
/** Everything all materials of one building share. */
const sharing = () => ({
  uLamps: { value: new THREE.Vector3(1, 1, 1) }, uDay: { value: new THREE.Vector3(1, 1, 1) }, uSun: { value: 1 }, uMax: { value: 4 }, uMean: { value: .12 },
  uBoxA: { value: new THREE.Vector3() }, uBoxB: { value: new THREE.Vector3() }, uEye: { value: new THREE.Vector3() }, uBlobs: { value: Array.from({ length: BLOBS }, () => new THREE.Vector4(0, -99, 0, 0)) },
});
/** The sun is the only lamp of the world that shines in here; everything else is in the baked light. */
function sunOnly() {
  const whole = C.lights_fragment_begin, head = whole.slice(0, whole.indexOf('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )')); if (head.length === whole.length) throw Error('three.js changed: lights');
  return head + `
  #if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
    DirectionalLight dinerSun = directionalLights[ 0 ]; getDirectionalLightInfo( dinerSun, directLight );
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      DirectionalLightShadow dinerShadow = directionalLightShadows[ 0 ];
      directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ 0 ], dinerShadow.shadowMapSize, dinerShadow.shadowIntensity, dinerShadow.shadowBias, dinerShadow.shadowRadius, vDirectionalShadowCoord[ 0 ] ) : 1.0;
    #endif
    directLight.color *= uSun;
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  #endif
  vec3 iblIrradiance = vec3( 0.0 ); vec3 irradiance = vec3( 0.0 ); vec3 radiance = vec3( 0.0 ); vec3 clearcoatRadiance = vec3( 0.0 );`;
}
const PARS = `
uniform vec3 uLamps, uDay, uBoxA, uBoxB, uEye; uniform float uSun, uMax, uMean; uniform vec4 uBlobs[ ${BLOBS} ];
varying vec3 vDiner;
#ifdef DINER_MAP
  uniform sampler2D uMapL, uMapD; varying vec2 vDinerUv;
#endif
#ifdef DINER_CORNERS
  varying vec3 vDinerL, vDinerD;
#endif
/** People standing or sitting close by take away some of the light. */
float dinerShade( vec3 p, vec3 n ) { float s = 1.0; for ( int i = 0; i < ${BLOBS}; i ++ ) { vec4 b = uBlobs[ i ]; if ( b.w > 0.0 ) { vec3 d = b.xyz - p; float q = dot( d, d ); if ( q < 1.4 ) s *= 1.0 - .85 * clamp( dot( n, d ) / sqrt( q ) + .12, 0.0, 1.0 ) * min( b.w * b.w / q, 1.0 ); } } return s; }
/** The room as it is seen from its middle, moved to where the reflection really comes from. */
vec3 dinerMirror( vec3 view, vec3 n, float rough ) {
  vec3 r = reflect( - view, n ); r = normalize( mix( r, n, pow4( rough ) ) ); r = transformDirectionByInverseViewMatrix( r, viewMatrix );
  vec3 p = clamp( vDiner, uBoxA + .02, uBoxB - .02 ), far = max( ( uBoxA - p ) / r, ( uBoxB - p ) / r ); float t = min( min( far.x, far.y ), far.z );
  return textureLod( envMap, envMapRotation * normalize( p + r * t - uEye ), roughnessToMip( rough ) ).rgb * envMapIntensity;
}
`;
const LIGHT = `
  vec3 dinerN = transformNormalByInverseViewMatrix( normal, viewMatrix ); float dinerS = dinerShade( vDiner, dinerN );
  #if defined( DINER_MAP )
    vec3 dinerA = texture2D( uMapL, vDinerUv ).rgb, dinerB = texture2D( uMapD, vDinerUv ).rgb; vec3 dinerE = uMax * ( dinerA * dinerA * uLamps + dinerB * dinerB * uDay );
  #elif defined( DINER_CORNERS )
    vec3 dinerE = uMax * ( vDinerL * vDinerL * uLamps + vDinerD * vDinerD * uDay );
  #else
    vec3 dinerE = textureLod( envMap, envMapRotation * dinerN, ENVMAP_MAX_LOD ).rgb * envMapIntensity;
  #endif
  dinerE *= dinerS; irradiance = PI * dinerE;
  #if defined( DINER_MAP ) || defined( DINER_CORNERS )
    float dinerO = clamp( sqrt( ( dinerE.r + dinerE.g + dinerE.b ) / ( 3.0 * uMean ) ), .10, 1.0 );
  #else
    float dinerO = dinerS;
  #endif
  radiance = dinerMirror( geometryViewDir, geometryNormal, material.roughness ) * dinerO;
`;
let begin;
/** Makes a normal material use the light that was baked. kind: 'map' (walls and floor), 'corners' (furniture) or 'free' (things that move). */
function indoors(m, kind, maps, shared) {
  begin ??= sunOnly(); m.defines = { ...m.defines, ...(kind === 'map' ? { DINER_MAP: '' } : kind === 'corners' ? { DINER_CORNERS: '' } : {}) };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, maps ?? {}, m.userData.uniforms ?? {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vDiner;\n#ifdef DINER_MAP\nattribute vec2 spot; varying vec2 vDinerUv;\n#endif\n#ifdef DINER_CORNERS\nattribute vec3 lampsAt, dayAt; varying vec3 vDinerL, vDinerD;\n#endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>\nvDiner = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;\n#ifdef DINER_MAP\nvDinerUv = spot;\n#endif\n#ifdef DINER_CORNERS\nvDinerL = lampsAt; vDinerD = dayAt;\n#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + PARS).replace('#include <lights_fragment_begin>', begin).replace('#include <lights_fragment_maps>', LIGHT);
    if (kind === 'map') glows(s); m.userData.more?.(s);
  };
  m.customProgramCacheKey = () => MIDDLE + kind + (m.userData.key ?? ''); return m;
}

/** Something bitten or drunk: what lies past the bite is left out. cuts: spheres in the thing's own frame, x, y, z, radius. */
export function edible(m) {
  m.side = THREE.DoubleSide; m.userData.key = 'eaten'; m.userData.uniforms = { uCuts: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0)) } };
  m.userData.more = (s) => {
    s.vertexShader = s.vertexShader.replace('varying vec3 vDiner;', 'varying vec3 vDiner; varying vec3 vOwn;').replace('#include <project_vertex>', '#include <project_vertex>\nvOwn = transformed;');
    s.fragmentShader = s.fragmentShader.replace('varying vec3 vDiner;', 'varying vec3 vDiner; varying vec3 vOwn; uniform vec4 uCuts[ 6 ];').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfor ( int i = 0; i < 6; i ++ ) { float w = uCuts[ i ].w * ( 1.0 + .06 * sin( vOwn.x * 900.0 + vOwn.y * 700.0 ) * sin( vOwn.z * 800.0 ) ); if ( distance( vOwn, uCuts[ i ].xyz ) < w ) discard; }');
  }; return m;
}

async function picture(bytes) {
  const blob = new Blob([bytes], { type: 'image/jpeg' });
  for (let n = 0; n < 4; n++) try { return await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { await new Promise((r) => setTimeout(r, 250)); }
  // the other way in, for a computer whose disk is almost full
  let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); const im = new Image(); im.src = 'data:image/jpeg;base64,' + btoa(s); await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.translate(0, c.height); g.scale(1, -1); g.drawImage(im, 0, 0); return c;
}

/** A building whose light was baked in Blender. box: the room in its own frame, [x, y, z] from and to. */
export class Baked {
  constructor(renderer, { asset, name, at, turn, box }) {
    this.renderer = renderer; this.asset = asset; this.turned = .25 + turn / (2 * Math.PI); this.shared = sharing(); this.root = new THREE.Group(); this.root.name = name; this.root.position.set(...at); this.root.rotation.y = turn; this.stand = new THREE.Group(); this.stand.rotation.x = -Math.PI / 2; this.root.add(this.stand); this.root.updateMatrixWorld(true); this.nodes = {}; this.parts = [];
    const b = new THREE.Box3().setFromPoints(box.map((p) => this.root.localToWorld(new THREE.Vector3(...p)))); this.shared.uBoxA.value.copy(b.min); this.shared.uBoxB.value.copy(b.max);
  }
  /** What a part of the building is: 'map' (walls and floor), 'corners' (furniture), 'free' (moves), 'glow' or 'outside'. */
  kind(d) { return d.map ? 'map' : d.lamps ? 'corners' : d.name === 'out' ? 'outside' : ['lit', 'juke'].includes(d.name) ? 'glow' : 'free'; }
  /** How bright a glowing surface is drawn. */
  power_(name) { return { globe: 2.6, shade: 5, neonred: 3.4, neonaqua: 2.6, printglow: 1.15, heat: 3 }[name] ?? 1.8; }
  load() { return this.loading ??= this.read().catch((e) => { this.loading = null; throw e; }); }
  async read() {                                                       // the panorama is turned like the building
    const bytes = await window.jadeAsset(this.asset), n = new DataView(bytes.buffer, bytes.byteOffset).getUint32(4, true), head = this.head = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + n))), from = 8 + n;
    const cut = ([o, l]) => bytes.subarray(from + o, from + o + l), whole = ([o, l]) => bytes.slice(from + o, from + o + l).buffer;
    const names = Object.keys(head.images), T = this.pictures = {}; let next = 0;
    await Promise.all([0, 1, 2, 3].map(async () => { while (next < names.length) { const name = names[next++], im = await picture(cut(head.images[name])), t = T[name] = new THREE.Texture(im); t.flipY = false; t.needsUpdate = true; if (name.startsWith('room_')) t.generateMipmaps = false, t.minFilter = THREE.LinearFilter; else { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; } if (/_color$|^prints$/.test(name)) t.colorSpace = THREE.SRGBColorSpace; } }));
    this.shared.uMax.value = head.lmax; this.stand.localToWorld(this.shared.uEye.value.set(...head.eye));
    this.rooms = ['pano_lamps', 'pano_day'].map((k) => { const [w, h, at] = head[k], a = new Uint16Array(whole(at)), b = new Uint16Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + (x + Math.round(w * this.turned)) % w) * 3, j = (y * w + x) * 4; b[j] = a[i]; b[j + 1] = a[i + 1]; b[j + 2] = a[i + 2]; b[j + 3] = 15360; } const t = new THREE.DataTexture(b, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t; });
    for (const d of head.nodes) { this.node(d, whole); await new Promise((r) => setTimeout(r)); }
    this.mirror(1, 1); this.ready = true; for (const m of this.parts) m.envMap = this.env; this.shine(); this.see(false); sortOut(this.root);
  }
  node(d, whole) {
    const q = new Uint16Array(whole(d.pos)), n = d.count, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = d.min[k] + q[i * 4 + k] / 65535 * d.size[k];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(whole(d.nor)), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(whole(d.uv)), 2)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(whole(d.index)), 1));
    if (d.map) g.setAttribute('spot', new THREE.BufferAttribute(new Uint16Array(whole(d.map)), 2, true)); if (d.lamps) { g.setAttribute('lampsAt', new THREE.BufferAttribute(new Uint8Array(whole(d.lamps)), 4, true)); g.setAttribute('dayAt', new THREE.BufferAttribute(new Uint8Array(whole(d.day)), 4, true)); }
    g.computeBoundingSphere(); const kind = this.kind(d);
    d.groups.forEach(([, start, count], i) => g.addGroup(start, count, i)); const o = new THREE.Mesh(g, d.groups.map(([name]) => this.material(name, kind, d.name))); o.name = 'Diner ' + d.name; o.position.set(...d.at); o.receiveShadow = kind !== 'glow'; this.nodes[d.name] = o; if (!d.name.startsWith('food_')) this.stand.add(o);
  }
  material(name, kind, node = '') {
    const M = this.head.mats[name], T = this.pictures, key = [name, kind, kind === 'glow' ? node : ''].join(); if ((this.made ??= {})[key]) return this.made[key]; const c = new THREE.Color(...M.color), t = M.tex, map = T[t + '_color'] ?? (t === 'prints' ? T.prints : null); let m;
    if (kind === 'glow') { const g = M.glow ?? [...M.color, 1]; m = new THREE.MeshBasicMaterial({ map: t === 'prints' ? T.prints : null }); m.userData.glow = new THREE.Color(g[0], g[1], g[2]).multiplyScalar(this.power_(name)); m.userData.name = name; m.userData.node = node; (this.glows ??= []).push(m); }
    else if (M.alpha < 1) { m = new THREE.MeshStandardMaterial({ color: 0x050606, roughness: .04, metalness: 0, transparent: true, opacity: name === 'glass' ? .05 : .10, depthWrite: false, forceSinglePass: true, side: name === 'glass' ? THREE.DoubleSide : THREE.FrontSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); indoors(m, 'free', null, this.shared); m.userData.key = 'clear'; this.parts.push(m); }
    else {
      const rough = t === 'brushed' ? null : T[t + '_rough'];           // steel is wiped clean: no smudges
      m = new THREE.MeshStandardMaterial({ color: c, map, roughness: rough ? 1 : M.rough, metalness: rough ? 1 : M.metal, roughnessMap: rough ?? null, metalnessMap: rough ?? null, normalMap: T[t + '_relief'] ?? null }); m.normalScale.setScalar({ enamel: .22, panel: .25, brushed: .12 }[t] ?? 1);
      if (kind !== 'outside') { indoors(m, kind, kind === 'map' ? { uMapL: { value: T.room_lamps }, uMapD: { value: T.room_day } } : null, this.shared); this.parts.push(m); }
    }
    m.name = 'diner ' + name; if (this.env && this.parts.includes(m)) m.envMap = this.env; return this.made[key] = m;
  }
  /** One of these for a single thing, to be changed on its own. */
  fresh(name) { const key = [name, 'free', ''].join(), was = this.made[key]; delete this.made[key]; const m = this.material(name, 'free'); this.parts.pop(); this.made[key] = was; return m; }
  skins(root) { const s = new Set(); root.traverse((o) => { for (const m of [o.material].flat()) if (m) s.add(m); }); return s; }
  /** What shiny things and people in here mirror: the room by lamplight and by day, in one picture. */
  mirror(lamps, day) {
    const r = this.renderer; this.screen ??= (() => { const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { a: { value: this.rooms[0] }, b: { value: this.rooms[1] }, k: { value: new THREE.Vector3() }, l: { value: new THREE.Vector3() } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4( position.xy, 0., 1. ); }', fragmentShader: 'varying vec2 u; uniform sampler2D a, b; uniform vec3 k, l; void main(){ gl_FragColor = vec4( texture2D( a, u ).rgb * k + texture2D( b, u ).rgb * l, 1. ); }' }), s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); const t = new THREE.WebGLRenderTarget(1024, 512, { type: THREE.HalfFloatType, depthBuffer: false }); t.texture.mapping = THREE.EquirectangularReflectionMapping; t.texture.wrapS = THREE.RepeatWrapping; return { m, s, t, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), gen: new THREE.PMREMGenerator(r) }; })();
    const { m, s, t, cam, gen } = this.screen, was = r.getRenderTarget(), tone = r.toneMapping; m.uniforms.k.value.copy(lamps); m.uniforms.l.value.copy(day); r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(t); r.render(s, cam); r.setRenderTarget(was); this.done = gen.fromEquirectangular(t.texture, this.done); r.toneMapping = tone; this.env = this.done.texture;
  }
  /** Everything here that a person mirrors and is lit by. */
  dress(root, on, keep) {
    root?.traverse((o) => { if (!o.isMesh) return; for (const m of [o.material].flat()) { if (!m.isMeshStandardMaterial || keep?.has(m)) continue; if (on && m.envMap !== this.env) { m.userData.own ??= [m.envMap, m.envMapIntensity]; m.envMap = this.env; m.envMapIntensity = 1.15; } else if (!on && m.userData.own) { [m.envMap, m.envMapIntensity] = m.userData.own; delete m.userData.own; } } });
  }
}

export class Diner extends Baked {
  constructor(renderer) {
    super(renderer, { asset: 'diner', name: 'Diner', at: [SPOT.x, SPOT.floor, SPOT.z], turn: Math.PI / 2, box: [[-HALF.x, 0, -HALF.z], [HALF.x, 2.75, HALF.z]] });
    this.lamps = true; this.power = 1; this.near = 0; this.open = 0; this.time = 0; this.playing = 0;
  }
  /** Sets the strength of the lamps and of the daylight. With the lamps off at night: the moon, and a little from the jukebox and the signs. */
  shine(night = this.night ?? 0) {
    this.night = night; const { shared } = this, p = this.power, lamps = shared.uLamps.value.set(1.10, 1.46, 2.25).multiplyScalar(p).add(new THREE.Vector3(.030, .020, .022).multiplyScalar(night * (1 - p))), moon = mix(5, 1, p), day = shared.uDay.value.set(mix(1, .020 * moon, night), mix(1, .028 * moon, night), mix(1, .050 * moon, night)); if (!this.ready) return; const key = [p.toFixed(2), night.toFixed(2)].join(); if (key === this.lit) return; this.lit = key; this.mirror(lamps, day);
    for (const m of this.parts) if (m.name === 'diner glass') m.envMapIntensity = mix(.38, 1, night);       // by day you look through the windows, at night they mirror the room
    shared.uMean.value = .02 + .11 * p + .05 * (1 - night); for (const m of this.glows) if (m.userData.node !== 'juke') { const on = /neon|globe|shade|heat|print/.test(m.userData.name) ? mix(m.userData.name === 'globe' ? mix(.10, .012, night) : m.userData.name === 'shade' ? mix(.03, .004, night) : .03, 1, p) : 1; m.color.copy(m.userData.glow).multiplyScalar(on); }
  }
  /** From inside you see the room in the window panes, from outside the sky. */
  see(inside) {
    if (!this.ready || this.inside === inside) return; this.inside = inside; const N = this.nodes; this.skin ??= { door: [N.door.material, N.door.material.map((m) => { const c = m.clone(); c.onBeforeCompile = () => {}; c.customProgramCacheKey = () => 'plain'; c.defines = { STANDARD: '' }; c.envMap = null; return c; })], panes: [N.panes.material, this.clear(N.panes)], doorglass: [N.doorglass.material, this.clear(N.doorglass)] };
    for (const [n, [a, b]] of Object.entries(this.skin)) N[n].material = inside ? a : b;
  }
  clear(o) { return o.material.map((m) => { if (m.name !== 'diner glass') return m; const c = m.clone(); c.onBeforeCompile = () => {}; c.customProgramCacheKey = () => 'plain'; c.defines = { STANDARD: '' }; c.envMap = null; return c; }); }
  /** people: [root, bones by name] of everybody who may be close. eye: the camera. */
  update(dt, { night, camera, people, playing, open }) {
    if (!this.ready || !this.root.visible) return; this.time += dt; const N = this.nodes, t = this.time, k = (r) => 1 - Math.exp(-dt * r), far = Math.hypot(camera.position.x - SPOT.x, camera.position.z - SPOT.z);
    this.power += ((this.lamps ? 1 : 0) - this.power) * k(14); if (Math.abs(this.power - (this.lamps ? 1 : 0)) < .004) this.power = this.lamps ? 1 : 0; this.shine(night);
    const p = toLocal(camera.position); this.see(Math.abs(p.x) < HALF.x + .05 && Math.abs(p.z) < HALF.z + .10 && p.y < 3);
    N.static.visible = far < 55; N.static.castShadow = N.room.castShadow = N.out.castShadow = far < 40; for (const n of ['fan0', 'fan1', 'hour', 'minute', 'second', 'record', 'juke']) N[n].visible = far < 45;
    this.open += (open - this.open) * k(open > this.open ? 5 : 3.2); N.door.rotation.z = N.doorglass.rotation.z = 1.62 * this.open;
    N.fan0.rotation.z = t * 4.1; N.fan1.rotation.z = 1 - t * 3.9; const d = new Date(), s = d.getSeconds() + d.getMilliseconds() / 1000, tick = Math.floor(s) + Math.min(1, (s % 1) * 9), m = d.getMinutes() + s / 60, h = d.getHours() % 12 + m / 60; N.second.rotation.x = -tick / 60 * 2 * Math.PI; N.minute.rotation.x = -m / 60 * 2 * Math.PI; N.hour.rotation.x = -h / 12 * 2 * Math.PI;
    this.playing += ((playing ? 1 : 0) - this.playing) * k(2.4); N.record.rotation.z -= dt * 4.71 * this.playing; for (const g of this.glows) if (g.userData.node === 'juke') { const i = { bubble: 0, plasticlit: 2.1, greenlit: 4.2, printglow: 0 }[g.userData.name], beat = g.userData.name === 'printglow' ? 1 : 1 + this.playing * .42 * Math.sin(t * 2.6 + i); g.color.copy(g.userData.glow).multiplyScalar(beat * mix(.55, 1, Math.max(this.power, this.playing))); }
    const B = this.shared.uBlobs.value; let i = 0; for (const who of people) for (const [name, r, up] of [['hips', .17, 0], ['chest', .16, .04], ['leftFoot', .085, 0], ['rightFoot', .085, 0], ['leftLowerLeg', .08, 0], ['rightLowerLeg', .08, 0]]) { if (i >= BLOBS) break; const b = who(name); if (!b) continue; b.getWorldPosition(at); B[i++].set(at.x, at.y + up, at.z, r); } while (i < BLOBS) B[i++].w = 0;
  }
}
const at = new THREE.Vector3();
