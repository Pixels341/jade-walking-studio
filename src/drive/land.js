// The models of the outdoors (made in Blender, land/*.py): reads them, gives them their surfaces, and shows each one near, middle or far.
import * as THREE from 'three';
import { glows } from './glow.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Shared by everything that moves in the wind or fades with the distance. */
export const AIR = { uTime: { value: 0 }, uEye: { value: new THREE.Vector3() }, uWind: { value: 1 } };

// ---------------------------------------------------------------- sunlight: shadows of the whole landscape on top of the sharp ones close by
{
  const C = THREE.ShaderChunk, from = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]', at = C.lights_fragment_begin.indexOf(from), end = C.lights_fragment_begin.indexOf('\n', at);
  if (at < 0) console.error('three.js changed: sunlight'); else C.lights_fragment_begin = C.lights_fragment_begin.slice(0, end) + `
		#if UNROLLED_LOOP_INDEX == 0 && NUM_DIR_LIGHT_SHADOWS > 1
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowIntensity, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] ) : 1.0;
		#endif` + C.lights_fragment_begin.slice(end);
}

// ---------------------------------------------------------------- reading
const packs = new Map(), models = {}, bytes = {}, made = new Map(); export const SIGNS = [], /** what else stands in a file: heads.landhome.bulbs */ heads = {};
/** One file with models and pictures. */
export function loadPack(id) {
  if (!packs.has(id)) { const job = window.jadeAsset(id).then(open).then(read).then((h) => (heads[id] = h)); job.catch(() => packs.delete(id)); packs.set(id, job); } return packs.get(id);
}
/** The files are packed small. */
const open = async (b) => (b[0] === 0x1f && b[1] === 0x8b ? new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : b);
function read(b) {
  const n = new DataView(b.buffer, b.byteOffset).getUint32(4, true), head = JSON.parse(new TextDecoder().decode(b.subarray(8, 8 + n))), from = 8 + n, cut = ([o, l]) => b.slice(from + o, from + o + l);
  for (const [k, v] of Object.entries(head.pictures)) bytes[k] = cut(v); const signs = head.signs.map((s) => { let i = SIGNS.indexOf(s); if (i < 0) i = SIGNS.push(s) - 1; return i; });
  for (const [k, lods] of Object.entries(head.models)) models[k] = lods.map((l) => ({ lo: l.lo, hi: l.hi, parts: l.parts, cut, signs })); return head;
}
function geometry(l, p) {
  if (p.geometry) return p.geometry; const q = new Uint16Array(l.cut(p.p).buffer), n = p.n, a = new Float32Array(n * 3), u = new Float32Array(l.cut(p.u).buffer); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) a[i * 3 + k] = l.lo[k] + q[i * 4 + k] / 65535 * (l.hi[k] - l.lo[k]);
  const g = new THREE.BufferGeometry(), index = new Uint32Array(l.cut(p.f).buffer); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(l.cut(p.nr).buffer), 4, true)); g.setAttribute('tone', new THREE.BufferAttribute(new Uint8Array(l.cut(p.c).buffer), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); if (p.x) { const e = new Uint16Array(n); for (let i = 0; i < n; i++) e[i] = q[i * 4 + 3]; g.setAttribute('warm', new THREE.BufferAttribute(e, 1, true)); } if (p.l) g.setAttribute('neon', new THREE.BufferAttribute(new Uint16Array(l.cut(p.l).buffer), 4, true)); g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(index) : index, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return p.geometry = g;
}
const bare = (m) => m.replace(/[+*!]$/, ''), ending = (m) => /[+*!]$/.exec(m)?.[0] ?? '';
/** Every surface that needs no glass, light, leaf or print of its own. They all are one single material: a house is drawn in one go and not in twelve, and the program does not have to change in between. At every corner stands which of them it is. */
const KINDS = ['wood', 'shingle', 'paint', 'concrete', 'plaster', 'brick', 'brickred', 'rust', 'metal', 'panel', 'paving', 'bark', 'bark_pine', 'bark_birch', 'rock', 'thatch', 'gravel', 'soil', 'asphalt', 'arccarpet', 'arclane', 'arcvinyl', 'arcsteel', 'arctile', 'plain', 'plaincloth', 'dark', 'cloth', 'gloss', 'chrome', 'coat', 'rubber', 'solar', 'room', 'glow', ...[20, 35, 50, 65, 80, 95].flatMap((r) => [0, 40, 90].map((m) => `r${r}m${m}`)), 'leaf', 'petal'], KIND = new Map(KINDS.map((k, i) => [k, i]));
/** Whether this surface can be a part of the one for all, and which it is. */
export const kindOf = (mat) => KIND.get(bare(mat)) ?? -1;
/** The name of the surface at a place that a ray has met, if the thing is made of the one for all. */
export const madeOf = (hit) => { const m = hit.object.geometry?.attributes.made; return m && hit.face ? KINDS[m.getX(hit.face.a)] : null; };
/** Lists of corners by surface, as a mason lays them, with everything that can be one put together: { p, n, u, c, made }. */
export function together(lists) {
  const out = {}, all = { p: [], n: [], u: [], c: [], made: [] }, put = (L, from, to, step, turn) => { const list = turn ? [0, 2, 1] : null; for (let i = 0; i < L.p.length / 3; i++) { const j = list ? i - i % 3 + list[i % 3] : i; for (let k = 0; k < step; k++) to.push((turn && from === L.n ? -1 : 1) * from[j * step + k]); } };
  for (const [mat, L] of Object.entries(lists)) { const kind = kindOf(mat); if (!L.p.length) continue; if (kind < 0) { out[mat] = L; continue; } layer(kind); for (let side = 0; side < (thin(kind) ? 2 : 1); side++) { put(L, L.p, all.p, 3, side); put(L, L.n, all.n, 3, side); put(L, L.u, all.u, 2, side); put(L, L.c, all.c, 4, side); for (let i = 0; i < L.p.length / 3; i++) all.made.push(kind); } }
  if (all.p.length) out.all = all; return out;
}
const thin = (k) => k === KIND.get('cloth') || k === KIND.get('plaincloth');
const LEAFY = new Set([KIND.get('leaf'), KIND.get('petal')]);
/** Parts of a model as one shape: first what is solid, then leaves, so that a line can stop looking before them. Cloth can be seen from both sides, so it gets a back. thinned: the leaves are those of a tree at the far end of a field. */
function unite(l, list, thinned) {
  const raw = list.map((p) => { const kind = kindOf(p.mat), leafy = LEAFY.has(kind); if (leafy && thinned) { const g = sparse(l, p), a = g.attributes; return { kind, leafy, n: a.position.count, at: a.position.array, nr: a.normal.array, c: a.tone.array, u: a.uv.array, f: g.index.array, w: a.neon?.array, q: null, x: a.warm?.array }; } const q = new Uint16Array(l.cut(p.p).buffer); return { kind, leafy, n: p.n, q, nr: new Int8Array(l.cut(p.nr).buffer), c: new Uint8Array(l.cut(p.c).buffer), u: new Float32Array(l.cut(p.u).buffer), f: new Uint32Array(l.cut(p.f).buffer), w: p.l ? new Uint16Array(l.cut(p.l).buffer) : null, x: p.x ? q : null }; }).sort((a, b) => a.leafy - b.leafy);
  let n = 0, m = 0; for (const p of raw) { const two = thin(p.kind) ? 2 : 1; n += p.n * two; m += p.f.length * two; } const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), tone = new Uint8Array(n * 4), uv = new Float32Array(n * 2), made = new Uint8Array(n), warm = raw.some((p) => p.x) ? new Uint16Array(n) : null, neon = raw.some((p) => p.w) ? new Uint16Array(n * 4) : null, index = n < 65536 ? new Uint16Array(m) : new Uint32Array(m); let at = 0, to = 0, solid = 0;
  for (const p of raw) {
    const { kind, q } = p; layer(kind);
    for (let side = 0; side < (thin(kind) ? 2 : 1); side++) {
      if (q) for (let i = 0; i < p.n; i++) for (let k = 0; k < 3; k++) pos[(at + i) * 3 + k] = l.lo[k] + q[i * 4 + k] / 65535 * (l.hi[k] - l.lo[k]); else pos.set(p.at.subarray(0, p.n * 3), at * 3);
      for (let i = 0; i < p.n; i++) for (let k = 0; k < 3; k++) nor[(at + i) * 4 + k] = side ? -p.nr[i * 4 + k] : p.nr[i * 4 + k];
      tone.set(p.c.subarray(0, p.n * 4), at * 4); uv.set(p.u.subarray(0, p.n * 2), at * 2); made.fill(kind, at, at + p.n); if (p.x) for (let i = 0; i < p.n; i++) warm[at + i] = q ? q[i * 4 + 3] : p.x[i]; if (p.w) neon.set(p.w.subarray(0, p.n * 4), at * 4);
      for (let i = 0; i < p.f.length; i += 3) { index[to++] = at + p.f[i]; index[to++] = at + p.f[i + (side ? 2 : 1)]; index[to++] = at + p.f[i + (side ? 1 : 2)]; } at += p.n;
    } if (!p.leafy) solid = to;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('tone', new THREE.BufferAttribute(tone, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('made', new THREE.BufferAttribute(made, 1)); if (warm) g.setAttribute('warm', new THREE.BufferAttribute(warm, 1, true)); if (neon) g.setAttribute('neon', new THREE.BufferAttribute(neon, 4, true)); g.setIndex(new THREE.BufferAttribute(index, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); g.userData.solid = solid; return g;
}
/** A line only meets what is solid, and only from the front. */
export function solidRay(ray, out) { const { geometry: g, material: m } = this, { start, count } = g.drawRange, side = m.side; if (!g.userData.solid) return; g.setDrawRange(0, g.userData.solid); m.side = THREE.FrontSide; try { (this.isInstancedMesh ? THREE.InstancedMesh : THREE.Mesh).prototype.raycast.call(this, ray, out); } finally { g.setDrawRange(start, count); m.side = side; } }
/** The parts of a model, all that can be one united. apart: what has to stay by itself, because each thing has a colour of its own there; thinned: the far version of a tree, without its trunk if that is thin; tint: leaves have a colour of their own for each thing. */
function parts(l, apart = null, thinned = null) {
  const key = 'one' + (apart ?? '') + (thinned ?? ''); if (l[key]) return l[key]; const out = [], some = new Map(), late = []; for (const p of l.parts) { const kind = kindOf(p.mat); if (kind < 0 || apart?.includes(p.mat)) { out.push(p); continue; } if (thinned === 'bare' && /^bark/.test(p.mat)) continue; if (p.mat === 'glow') { late.push(p); continue; } const k = ending(p.mat) + (p.x ? 'x' : '') + (p.l ? 'l' : ''); if (!some.has(k)) some.set(k, []); some.get(k).push(p); }
  if (late.length) { if (!some.size) some.set('', []); [...some.values()][0].push(...late); }
  for (const list of some.values()) out.push({ mat: (list.some((p) => LEAFY.has(kindOf(p.mat))) ? 'green' : 'all') + ending(list[0].mat), n: 0, geometry: unite(l, list, !!thinned) }); return l[key] = out;
}
/** A tree at the far end of a field: every third twig, but larger. */
function sparse(l, p) {
  if (p.sparse) return p.sparse; const g = geometry(l, p); if (p.mat !== 'leaf') return p.sparse = g; const ix = g.index.array, a = g.attributes.position, root = new Int32Array(a.count).map((_, i) => i), top = (i) => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; }; for (let i = 0; i < ix.length; i += 3) { const x = top(ix[i]); root[top(ix[i + 1])] = x; root[top(ix[i + 2])] = top(x); }
  const twigs = new Map(); for (let i = 0; i < ix.length; i += 3) { const x = top(ix[i]); if (!twigs.has(x)) twigs.set(x, []); twigs.get(x).push(ix[i], ix[i + 1], ix[i + 2]); } const every = 3, grow = 1.62, q = g.clone(), b = q.attributes.position, idx = []; let n = 0; for (const t of twigs.values()) { if (n++ % every) continue; const own = new Set(t), m = [0, 0, 0]; for (const i of own) { m[0] += a.getX(i); m[1] += a.getY(i); m[2] += a.getZ(i); } for (const i of own) b.setXYZ(i, m[0] / own.size + (a.getX(i) - m[0] / own.size) * grow, m[1] / own.size + (a.getY(i) - m[1] / own.size) * grow, m[2] / own.size + (a.getZ(i) - m[2] / own.size) * grow); idx.push(...t); }
  q.setIndex(idx); return p.sparse = q;
}
export const has = (id) => !!models[id];
export const names = () => Object.keys(models);
/** Size of a model: [lowest, highest] corner. */
export const size = (id) => [models[id][0].lo, models[id][0].hi];
async function decode(b) {
  const blob = new Blob([b], { type: 'image/webp' }); for (let n = 0; n < 3; n++) try { return await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { await new Promise((r) => setTimeout(r, 200)); }
  let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); const im = new Image(); im.src = 'data:image/webp;base64,' + btoa(s); await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.translate(0, c.height); g.scale(1, -1); g.drawImage(im, 0, 0); return c;
}
const pics = {}, waiting = [];
/** A picture by name; it appears a moment later. */
export function picture(name) {
  if (pics[name]) return pics[name]; const flat = /_(n|a)$/.test(name), c = document.createElement('canvas'); c.width = c.height = 2; const g = c.getContext('2d'); g.fillStyle = name.endsWith('_n') ? '#8080ff' : name.endsWith('_a') ? '#000' : '#888'; g.fillRect(0, 0, 2, 2);
  const t = pics[name] = new THREE.Texture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (!flat) t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.needsUpdate = true; const b = bytes[name]; if (b) waiting.push(decode(b).then((im) => { t.dispose(); t.image = im; t.needsUpdate = true; delete bytes[name]; }).catch((e) => console.error('picture', name, e))); else console.error('no picture', name); return t;
}
/** Several pictures of the same size in one: the graphics card can only read sixteen at a time. */
const stacks = {};
function stack(names) {
  const key = names.join(), n = names.length; if (stacks[key]) return stacks[key]; const flat = /_(n|a)$/.test(names[0]), first = new Uint8Array(n * 4); for (let i = 0; i < n; i++) first.set(flat ? [128, 128, 255, 255] : [120, 120, 110, 255], i * 4);
  const t = stacks[key] = new THREE.DataArrayTexture(first, 1, 1, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; if (!flat) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; const all = names.map(picture);
  waiting.push(Promise.all([...waiting]).then(() => {
    const size = all[0].image.width, data = new Uint8Array(size * size * 4 * n), c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true }); all.forEach((p, i) => { g.drawImage(p.image, 0, 0, size, size); data.set(g.getImageData(0, 0, size, size).data, i * size * size * 4); });
    t.dispose(); t.image = { data, width: size, height: size, depth: n }; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  })); return t;
}
export const settled = () => Promise.all(waiting);
/** The pictures of the one surface for all, one behind the other. Each is fetched when the first model needs it, and handed to the graphics card one at a time. */
const LAYERS = ['wood', 'paint', 'concrete', 'plaster', 'brick', 'brickred', 'rust', 'metal', 'panel', 'paving', 'bark', 'bark_pine', 'bark_birch', 'rock', 'thatch', 'gravel', 'soil', 'asphalt', 'arccarpet', 'arclane', 'arcvinyl', 'arcsteel', 'arctile'], layerOf = (kind) => LAYERS.indexOf(KINDS[kind] === 'shingle' ? 'wood' : KINDS[kind]), asked = new Set(), arrived = [], ready = new Set(), ALL = {};
function pile(flat) { const t = new THREE.DataArrayTexture(null, 1024, 1024, LAYERS.length); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; if (!flat) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.source.dataReady = false; t.needsUpdate = true; return t; }
ALL.pC = { value: pile(false) }; ALL.pN = { value: pile(true) }; ALL.uRoom = { value: 0 }; ALL.uShine = { value: .82 };
function layer(kind) {
  const i = layerOf(kind); if (i < 0 || asked.has(i)) return; asked.add(i); for (const [end, to] of [['', ALL.pC], ['_n', ALL.pN]]) { const name = LAYERS[i] + end, have = pics[name], b = bytes[name]; if (!have && !b) { console.error('no picture', name); continue; }
    waiting.push((have ? Promise.all([...waiting]).then(() => have.image) : decode(b)).then((im) => { arrived.push({ im, to: to.value, i, own: !have }); }).catch((e) => console.error('picture', name, e))); }
}
/** Hands over at most n pictures. Gives how many are still waiting. */
export function handOver(renderer, n = 1) {
  while (n-- > 0 && arrived.length) { const { im, to, i, own } = arrived.shift(), t = new THREE.Texture(im), more = arrived.some((a) => a.to === to); if (!ready.has(to)) { ready.add(to); renderer.initTexture(to); } to.generateMipmaps = !more; if (im.width !== 1024) console.error('size of picture', LAYERS[i], im.width); renderer.copyTextureToTexture(t, to, null, new THREE.Vector3(0, 0, i)); to.generateMipmaps = true; t.dispose(); if (own) im.close?.(); } return arrived.length;
}

// ---------------------------------------------------------------- surfaces
/** Where the ground is cut open for the mud: a picture with one part for each hole, and the place of each. */
export const HOLE = { hC: { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) }, hB: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4(1e6, 1e6, 1, 1)) } }; HOLE.hC.value.needsUpdate = true;
export const NOISE = `float lh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float ln2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lh(i),lh(i+vec2(1,0)),f.x),mix(lh(i+vec2(0,1)),lh(i+vec2(1,1)),f.x),f.y);}`;
/** The brick house: how brightly its lamps shine. Its models also store at every corner how much lamplight falls there. */
export const HOME = { uGlow: { value: .5 } };
/** The arcade: the same with coloured light, day and night. */
export const NEON = { uNeon: { value: .8 } };
/** What shines inside the arcade mirrors the hall and not the sky: two pictures of everything around, one from between the tables and one from over the lanes (land/arcade.py), and where the hall stands. */
const none = new THREE.CubeTexture([0, 1, 2, 3, 4, 5].map(() => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; })); none.needsUpdate = true; export const HALL = { hallA: { value: none }, hallB: { value: none }, hallAt: { value: V() }, eyeA: { value: V(5.75, 1.55, -12.9) }, eyeB: { value: V(-7.7, 1.35, -14) }, uNeon: NEON.uNeon };
/** Lets a surface mirror the hall. s: the program that is being made. */
export function mirrorsHall(s) {
  Object.assign(s.uniforms, HALL); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHall; uniform vec3 hallAt;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 hw = vec4( transformed, 1. );\n#ifdef USE_INSTANCING\nhw = instanceMatrix * hw;\n#endif\nhw = modelMatrix * hw; vHall = vec3( hallAt.z - hw.z, hw.y - hallAt.y, hw.x - hallAt.x ); }');
  const C = THREE.ShaderChunk, from = 'getIBLRadiance( geometryViewDir, geometryNormal, material.roughness )'; if (!C.lights_fragment_maps.includes(from)) console.error('three.js changed: reflections');
  s.fragmentShader = s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', `#include <envmap_physical_pars_fragment>
    varying vec3 vHall; uniform samplerCube hallA, hallB; uniform vec3 eyeA, eyeB;${s.fragmentShader.includes('uniform float uNeon') ? '' : ' uniform float uNeon;'}
    #if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
    vec3 hallShine( const in vec3 viewDir, const in vec3 n, const in float rough ) {
      vec3 r = reflect( - viewDir, n ); r = transformDirectionByInverseViewMatrix( normalize( mix( r, n, pow4( rough ) ) ), viewMatrix ); vec3 d = vec3( - r.z, r.y, r.x ) + vec3( 1e-5 ), lo = vec3( -11.8, .14, -29.8 ), hi = vec3( 11.8, 4.2, -.2 ), p = clamp( vHall, lo + .01, hi - .01 ), t = max( ( lo - p ) / d, ( hi - p ) / d ), q = p + d * min( t.x, min( t.y, t.z ) ); float k = smoothstep( -4.8, -2.4, vHall.x ), l = roughnessToMip( rough );
      vec3 c = vec3( 0. ); if ( k > 0. ) c += k * textureLod( hallA, q - eyeA, l ).rgb; if ( k < 1. ) c += ( 1. - k ) * textureLod( hallB, q - eyeB, l ).rgb; return c * ( 8. * uNeon ) * envMapIntensity;
    }
    #endif`).replace('#include <lights_fragment_maps>', C.lights_fragment_maps.replace(from, 'hallShine( geometryViewDir, geometryNormal, material.roughness )'));
}
/** The same for a surface that was made somewhere else. */
export function indoors(m) { const was = m.onBeforeCompile, key = m.customProgramCacheKey?.() ?? ''; m.onBeforeCompile = function (s, r) { was?.call(this, s, r); mirrorsHall(s); }; m.customProgramCacheKey = () => key + 'hall'; return m; }
/** Makes the two pictures ready. */
export async function hallPictures(renderer, at) {
  HALL.hallAt.value.copy(at); const pm = new THREE.PMREMGenerator(renderer); for (const [k, name] of [['hallA', 'archall0'], ['hallB', 'archall1']]) {
    const b = bytes[name]; if (!b) { console.error('no picture', name); continue; } const im = await decode(b), c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data, out = new Uint16Array(d.length), one = THREE.DataUtils.toHalfFloat(1), of = new Uint16Array(256).map((_, i) => THREE.DataUtils.toHalfFloat((i / 255) ** 3)); const row = c.width * 4; for (let y = 0; y < c.height; y++) for (let x = 0, i = y * row, o = (c.height - 1 - y) * row; x < row; x += 4, i += 4, o += 4) { out[o] = of[d[i]]; out[o + 1] = of[d[i + 1]]; out[o + 2] = of[d[i + 2]]; out[o + 3] = one; }
    const t = new THREE.DataTexture(out, c.width, c.height, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; HALL[k].value = pm.fromEquirectangular(t).texture; t.dispose();
  } pm.dispose();
}
/** Colours and soft light stored at the corners, wind, and light shining through leaves. home: with lamplight, petal: a leaf in any colour. */
function dress(m, { sway = 0, leaf = false, blade = false, fade = 0, ground = false, home = false, neon = false, hall = false, petal = false } = {}, lift = null) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, AIR, m.userData.uniforms ?? {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 tone; varying vec4 vTone; uniform float uTime, uWind; uniform vec3 uEye;`).replace('#include <begin_vertex>', `vec3 transformed = position; vTone = vec4( tone.rgb * tone.rgb, tone.a );
      #ifdef USE_INSTANCING
      ${sway || leaf || blade || fade ? 'vec3 rootAt = instanceMatrix[ 3 ].xyz; float ph = dot( rootAt.xz, vec2( .37, .23 ) );' : ''}
      ${fade ? `float shrink = 1. - smoothstep( ${(fade * .72).toFixed(1)}, ${fade.toFixed(1)}, distance( rootAt.xz, uEye.xz ) ); transformed *= ${blade ? 'vec3( 1., shrink, 1. )' : 'shrink'};` : ''}
      ${sway ? `float bend = ${sway.toFixed(5)} * position.y * position.y * uWind; transformed.x += bend * ( sin( uTime * .9 + ph ) + .4 * sin( uTime * 2.3 + ph * 3. ) ); transformed.z += bend * .7 * cos( uTime * .7 + ph * 1.7 );` : ''}
      ${leaf ? 'transformed += ( .012 + .010 * sin( uTime * .5 + ph ) ) * uWind * vec3( sin( uTime * 3.1 + position.x * 4. + position.y * 3. ), .7 * sin( uTime * 3.9 + position.z * 5. ), cos( uTime * 3.4 + position.y * 4. + position.z * 2. ) ) * smoothstep( .0, .35, position.y );' : ''}
      ${blade ? 'float gust = sin( uTime * 1.6 + rootAt.x * .35 + rootAt.z * .21 ) + .5 * sin( uTime * 4.3 + position.x * 7. + rootAt.z ); transformed.xz += vec2( .22, .12 ) * gust * position.y * position.y * 4. * uWind;' : ''}
      #endif`);
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vTone;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= ' + (lift ? `mix( vec3( dot( vTone.rgb, vec3( .3, .55, .15 ) ) ), vTone.rgb, .86 ) * vec3( ${lift.map((v) => v.toFixed(3)).join()} )` : 'vTone.rgb') + ';').replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse *= vTone.a; reflectedLight.indirectSpecular *= vTone.a; reflectedLight.directDiffuse *= mix( ${leaf || blade ? '.30' : '.72'}, 1., vTone.a );`);
    if (leaf || blade) f = f.replace(/float faceDirection = [^;]+;/, 'float faceDirection = 1.0;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      { float through = pow( saturate( dot( geometryViewDir, - directionalLights[ 0 ].direction ) ), 4. ) * .55 + .22 * saturate( - dot( normal, directionalLights[ 0 ].direction ) + .25 ); reflectedLight.directDiffuse += material.diffuseColor * vec3( 1.05, 1.15, .40 ) * directionalLights[ 0 ].color * RECIPROCAL_PI * through * vTone.a * .8; }
      #endif
      reflectedLight.directSpecular *= .30; reflectedLight.indirectSpecular *= .30;`);
    if (home) {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float warm; varying float vWarm;').replace('vec3 transformed = position;', 'vec3 transformed = position; vWarm = warm;');
      f = f.replace('#include <common>', '#include <common>\nvarying float vWarm; uniform float uGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3( 1., .58, .21 ) * ( vWarm * vWarm * 8. * uGlow );');
      if (petal) f = f.replace('diffuseColor.rgb *= vTone.rgb;', 'diffuseColor.rgb = vTone.rgb * clamp( .30 + 2.6 * dot( diffuseColor.rgb, vec3( .3, .55, .15 ) ), 0., 1.25 );');
    }
    if (neon) {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 neon; varying vec3 vNeon;').replace('vec3 transformed = position;', 'vec3 transformed = position; vNeon = neon.rgb;');
      f = f.replace('#include <common>', '#include <common>\nvarying vec3 vNeon; uniform float uNeon;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vNeon * vNeon * ( 8. * uNeon );');
    }
    if (m.alphaMap) f = f.replace('#include <alphamap_fragment>', 'vec2 au = vAlphaMapUv * 2048., ax = dFdx( au ), ay = dFdy( au ); diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g * ( 1. + .30 * max( 0., .5 * log2( max( dot( ax, ax ), dot( ay, ay ) ) ) ) );');
    s.fragmentShader = f; void ground; if (blade) glows(s); m.userData.more?.(s);
  if (home) Object.assign(s.uniforms, HOME); if (neon) Object.assign(s.uniforms, NEON); if (hall) mirrorsHall(s); }; const key = ['land', sway, leaf, blade, fade, lift, home, neon, hall, petal, m.userData.key ?? ''].join(); m.customProgramCacheKey = () => key; return m;
}
const LOOK = { wood: [.86, 0, .8], paint: [.58, 0, .6], concrete: [.92, 0, .8], plaster: [.95, 0, .7], brick: [.92, 0, 1], brickred: [.90, 0, 1], metal: [.40, .62, .5], rust: [.85, .15, .9], panel: [.42, .25, .8], paving: [.92, 0, .9], bark: [.95, 0, 1.1], bark_pine: [.95, 0, 1.1], bark_birch: [.85, 0, .7], rock: [.94, 0, 1.1], thatch: [1, 0, 1], gravel: [1, 0, 1], soil: [1, 0, 1], asphalt: [.9, 0, 1], arccarpet: [.95, 0, .6], arclane: [.22, 0, .07], arcvinyl: [.40, 0, .55], arcsteel: [.34, .85, .35], arctile: [.16, 0, .5] };
/** The colour at a corner is the colour you see: how light the picture itself is gets taken out again. */
const LIFT = { wood: [1.75, 1.92, 2.25], paint: [1.27, 1.29, 1.36], concrete: [2.05, 2.14, 2.4], plaster: [1.39, 1.45, 1.64], brick: [2.3, 3.6, 4.6], brickred: [4.14, 10.49, 13.04], metal: [1.45, 1.42, 1.4], panel: [1.3, 1.26, 1.2], paving: [2.5, 2.7, 3.1], thatch: [3.1, 3.9, 7.5], rock: [2.6, 2.75, 3.2], rust: [1.7, 2.1, 2.6] };
/** Roughness, metal, how strong the relief is and which picture, for each kind; and its colour, and how: 0 as painted, 1 over a picture, 2 a lit room. */
const BARE = { plain: [.84, 0], plaincloth: [.84, 0], dark: [1, 0], cloth: [.95, 0], gloss: [.22, .1], chrome: [.10, 1], coat: [.24, .40], rubber: [.85, 0], solar: [.08, .4], room: [.95, 0], glow: [1, 0], leaf: [.62, 0], petal: [.62, 0] }; for (const k of KINDS) { const q = /^r(\d+)m(\d+)$/.exec(k); if (q) BARE[k] = [q[1] / 100, q[2] / 100]; }
const tables = () => { const v = (a) => `vec4( ${a.map((x) => (+x).toFixed(4)).join(', ')} )`, D = new THREE.Color('#171513'), W = new THREE.Color('#6d665c'), look = KINDS.map((k) => { const n = k === 'shingle' ? 'wood' : k, [r, m, q] = BARE[k] ? [...BARE[k], 0] : LOOK[n]; return v([r, m, q, layerOf(KIND.get(k))]); }), lift = KINDS.map((k) => { const n = k === 'shingle' ? 'wood' : k; return v(k === 'dark' ? [D.r, D.g, D.b, 0] : k === 'room' ? [W.r, W.g, W.b, 2] : k === 'glow' ? [1, 1, 1, 3] : k === 'leaf' ? [1, 1, 1, 4] : k === 'petal' ? [1, 1, 1, 5] : LIFT[n] ? [...LIFT[n], 1] : [1, 1, 1, 0]); }); return `const vec4 LOOKS[ ${KINDS.length} ] = vec4[ ${KINDS.length} ]( ${look.join(', ')} );\nconst vec4 LIFTS[ ${KINDS.length} ] = vec4[ ${KINDS.length} ]( ${lift.join(', ')} );`; };
let flatNormal = null;
/** The one surface for all. green: with leaves on it. */
function forAll(o, green = false) {
  flatNormal ??= Object.assign(new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1), { needsUpdate: true }); const m = dress(green ? new THREE.MeshStandardMaterial({ map: picture('leaves'), alphaMap: picture('leaves_a'), normalMap: picture('leaves_n'), alphaTest: .38, alphaToCoverage: true, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ normalMap: flatNormal }), o), was = m.onBeforeCompile, key = m.customProgramCacheKey(), G = new THREE.Color('#ffcf8f'); m.customProgramCacheKey = () => key + (green ? 'green' : 'all'); if (green) m.normalScale.setScalar(.7);
  m.onBeforeCompile = function (s, r) {
    was.call(this, s, r); Object.assign(s.uniforms, ALL); const swap = (k, a, b) => { if (!s[k].includes(a)) console.error('three.js changed: the one surface', a); s[k] = s[k].replace(a, () => b); };
    if (green) {   // leaves move, are lit from both sides and let the sun through; everything else on the same thing does not
      swap('vertexShader', '#include <morphtarget_vertex>', '#ifdef USE_INSTANCING_COLOR\nif ( vLift.w < 3.5 ) vColor = vec4( 1. );\n#endif\n#ifdef USE_INSTANCING\nif ( vLift.w > 3.5 ) { float lp = dot( instanceMatrix[ 3 ].xz, vec2( .37, .23 ) ); transformed += ( .012 + .010 * sin( uTime * .5 + lp ) ) * uWind * vec3( sin( uTime * 3.1 + position.x * 4. + position.y * 3. ), .7 * sin( uTime * 3.9 + position.z * 5. ), cos( uTime * 3.4 + position.y * 4. + position.z * 2. ) ) * smoothstep( .0, .35, position.y ); }\n#endif\n#include <morphtarget_vertex>');
      swap('fragmentShader', '#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nbool isLeaf = vLift.w > 3.5; if ( ! isLeaf && ! gl_FrontFacing ) discard;'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/float faceDirection = [^;]+;/, 'float faceDirection = 1.0;'));
      s.fragmentShader = s.fragmentShader.replace(/diffuseColor\.a \*= texture2D\( alphaMap, vAlphaMapUv \)\.g \* ([^;]+);/, 'diffuseColor.a *= isLeaf ? texture2D( alphaMap, vAlphaMapUv ).g * $1 : 1.;');
      swap('fragmentShader', 'mix( .72, 1., vTone.a )', 'mix( isLeaf ? .30 : .72, 1., vTone.a )');
      swap('fragmentShader', '#include <lights_fragment_end>', `#include <lights_fragment_end>
      if ( isLeaf ) {
      #if NUM_DIR_LIGHTS > 0
      { float through = pow( saturate( dot( geometryViewDir, - directionalLights[ 0 ].direction ) ), 4. ) * .55 + .22 * saturate( - dot( normal, directionalLights[ 0 ].direction ) + .25 ); reflectedLight.directDiffuse += material.diffuseColor * vec3( 1.05, 1.15, .40 ) * directionalLights[ 0 ].color * RECIPROCAL_PI * through * vTone.a * .8; }
      #endif
      reflectedLight.directSpecular *= .30; reflectedLight.indirectSpecular *= .30; }`);
      swap('fragmentShader', 'vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( vLift.w == 4. ? diffuse : vec3( 1. ), opacity );');
    }
    swap('vertexShader', '#include <common>', '#include <common>\nattribute float made; flat varying vec4 vLook, vLift;\n' + tables()); swap('vertexShader', 'vec3 transformed = position;', 'vec3 transformed = position; { int k = int( made + .5 ); vLook = LOOKS[ k ]; vLift = LIFTS[ k ]; }');
    swap('fragmentShader', '#include <common>', '#include <common>\nflat varying vec4 vLook, vLift; uniform mediump sampler2DArray pC, pN; uniform float uRoom, uShine;');
    swap('fragmentShader', '#include <map_fragment>', 'vec4 pic = texture( pC, vec3( vNormalMapUv, max( vLook.w, 0. ) ) ); if ( vLook.w > -.5 ) diffuseColor.rgb *= pic.rgb;' + (green ? ' vec4 twig = texture2D( map, vMapUv ); if ( isLeaf ) diffuseColor.rgb *= twig.rgb;' : ''));
    swap('fragmentShader', 'diffuseColor.rgb *= vTone.rgb;', 'diffuseColor.rgb *= ( vLift.w == 1. ? mix( vec3( dot( vTone.rgb, vec3( .3, .55, .15 ) ) ), vTone.rgb, .86 ) : vTone.rgb ) * vLift.rgb;' + (green ? ' if ( vLift.w == 5. ) diffuseColor.rgb = vTone.rgb * clamp( .30 + 2.6 * dot( twig.rgb, vec3( .3, .55, .15 ) ), 0., 1.25 );' : ''));
    swap('fragmentShader', '#include <roughnessmap_fragment>', 'float roughnessFactor = vLook.x;'); swap('fragmentShader', '#include <metalnessmap_fragment>', 'float metalnessFactor = vLook.y;');
    swap('fragmentShader', '#include <normal_fragment_maps>', '{ vec3 b = texture( pN, vec3( vNormalMapUv, max( vLook.w, 0. ) ) ).xyz * 2. - 1.; b.xy *= vLook.z; if ( vLook.w > -.5 ) normal = normalize( tbn * b );' + (green ? ' if ( isLeaf ) { vec3 t = texture2D( normalMap, vNormalMapUv ).xyz * 2. - 1.; t.xy *= normalScale; normal = normalize( tbn * t ); }' : '') + ' }');
    swap('fragmentShader', '#include <tonemapping_fragment>', 'if ( vLift.w == 3. ) gl_FragColor.rgb = vTone.rgb * uShine; else {\n#include <tonemapping_fragment>\n}');
    swap('fragmentShader', '#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nif ( vLift.w == 2. ) totalEmissiveRadiance += vec3( ${[G.r, G.g, G.b].map((x) => x.toFixed(4)).join()} ) * uRoom;`);
  }; return m;
}
/** Everything directly in this group that has nothing but a colour becomes one mesh, made of the one surface for all. What moves by itself stays. */
export function asOne(root) {
  const list = root.children.filter((o) => o.isMesh && !o.userData.moves && !o.children.length && o.material.isMeshStandardMaterial && !o.material.map && !o.material.normalMap && !o.material.transparent); if (list.length < 2) return null; const P = [], N = [], U = [], T = [], K = [], p = V(), nm = new THREE.Matrix3(), used = new Set();
  for (const o of list) { o.updateMatrix(); nm.getNormalMatrix(o.matrix); const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, a = g.attributes, m = o.material, near = (v, l) => l.reduce((x, y) => (Math.abs(y - v) < Math.abs(x - v) ? y : x)), kind = KIND.get(`r${near(m.roughness * 100, [20, 35, 50, 65, 80, 95])}m${near(m.metalness * 100, [0, 40, 90])}`), c = [m.color.r, m.color.g, m.color.b].map(Math.sqrt); for (let i = 0; i < a.position.count; i++) { p.fromBufferAttribute(a.position, i).applyMatrix4(o.matrix); P.push(p.x, p.y, p.z); p.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); N.push(p.x, p.y, p.z); U.push(0, 0); T.push(...c, 1); K.push(kind); } used.add(o.geometry); o.removeFromParent(); }
  for (const g of used) g.dispose(); const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['tone', T, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.setAttribute('made', new THREE.BufferAttribute(new Uint8Array(K), 1)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, surface('all', ONE)); m.name = root.name; m.castShadow = list.some((o) => o.castShadow); m.receiveShadow = true; root.add(m); return m;
}
/** For things that stand alone: a surface that is shared by single things and by crowds would have to be set up anew at every change between them. */
export const ONE = { one: true };
/** The surface with this name. Trees sway a little: sway. */
export function surface(name, o = {}) {
  if (name.endsWith('+')) { name = name.slice(0, -1); o = { ...o, home: true }; } else if (/[*!]$/.test(name)) { o = { ...o, neon: true, ...(name.endsWith('!') ? { hall: true } : {}) }; name = name.slice(0, -1); }
  const key = name + JSON.stringify(o); if (made.has(key)) return made.get(key); let m; const S = (p) => new THREE.MeshStandardMaterial(p);
  if (name === 'all' || name === 'green') m = forAll(o, name === 'green');
  else if (name === 'leaf' || name === 'petal') { m = S({ map: picture('leaves'), alphaMap: picture('leaves_a'), normalMap: picture('leaves_n'), alphaTest: .38, alphaToCoverage: true, side: THREE.DoubleSide, roughness: .62, envMapIntensity: .8 }); m.normalScale.setScalar(.7); dress(m, { leaf: true, petal: name === 'petal', ...o }); }
  else if (name === 'blade') m = dress(S({ side: THREE.DoubleSide, roughness: .72, envMapIntensity: .7 }), { blade: true, ...o });
  else if (name === 'glass') { m = S({ color: '#0a0f12', roughness: .04, metalness: 0, transparent: true, opacity: .26, depthWrite: false, envMapIntensity: 1.7 });
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float ga = clamp( diffuseColor.a + dot( totalSpecular, vec3( .33 ) ) * .85, 0., .96 ); outgoingLight /= ga; diffuseColor.a = ga;\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'landglass'; }
  else if (name === 'room') { m = dress(S({ color: '#6d665c', roughness: .95, emissive: '#ffcf8f', emissiveIntensity: 0, envMapIntensity: .5 }), o); }
  else if (name === 'plain' || name === 'plaincloth') m = dress(S({ roughness: .84, envMapIntensity: .75, side: name === 'plain' ? THREE.FrontSide : THREE.DoubleSide }), o);
  /** the lamplight on the lawn round the house, on top of whatever grows there */
  else if (name === 'lawn') { m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: HOME, vertexShader: 'attribute float warm; varying float vWarm; varying vec3 vAt; void main() { vWarm = warm; vec4 p = vec4( position, 1. );\n#ifdef USE_INSTANCING\np = instanceMatrix * p;\n#endif\nvAt = position; gl_Position = projectionMatrix * modelViewMatrix * p; }', fragmentShader: `varying float vWarm; varying vec3 vAt; uniform float uGlow; ${NOISE} void main() { float v = vWarm * vWarm * 8. * max( 0., uGlow - .5 ) * ( .75 + .5 * ln2( vAt.xz * 9. ) ); gl_FragColor = vec4( vec3( .17, .125, .030 ) * v, 1. );\n#include <colorspace_fragment>\n}` }); }
  /** the thin golden curtains of the brick house: closed and shining from outside, almost clear from inside */
  else if (name === 'sheer') { m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uGlow: HOME.uGlow }, vertexShader: 'varying vec2 vAt; void main() { vAt = uv; vec4 p = vec4( position, 1. );\n#ifdef USE_INSTANCING\np = instanceMatrix * p;\n#endif\ngl_Position = projectionMatrix * modelViewMatrix * p; }', fragmentShader: 'varying vec2 vAt; uniform float uGlow; void main() { float f = .5 + .5 * sin( vAt.x * 61. + 2. * sin( vAt.x * 17. ) ), mid = 1. - .45 * length( ( vAt - vec2( .5, .42 ) ) * vec2( .9, 1.2 ) ); bool out_ = gl_FrontFacing; vec3 c = ( out_ ? mix( vec3( 1., .40, .018 ), vec3( 1., .52, .05 ), f ) : vec3( 1., .66, .20 ) ) * mid * ( out_ ? .86 + .10 * uGlow : .30 + .25 * uGlow ); gl_FragColor = vec4( c, out_ ? .74 + .10 * uGlow + .06 * f : .07 + .06 * f );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }); }
  else if (name === 'dark') m = dress(S({ color: '#171513', roughness: 1, envMapIntensity: .2 }), o);
  else if (name === 'cloth') m = dress(S({ side: THREE.DoubleSide, roughness: .95 }), o);
  else if (name === 'gloss') m = dress(S({ roughness: .22, metalness: .1, envMapIntensity: 1.1 }), o);
  else if (name === 'chrome') m = dress(S({ roughness: .10, metalness: 1, envMapIntensity: 1.1 }), o);
  else if (name === 'coat') m = dress(S({ roughness: .24, metalness: .40, envMapIntensity: 1.1 }), o);
  else if (name === 'rubber') m = dress(S({ roughness: .85 }), o);
  else if (name === 'solar') m = dress(S({ roughness: .08, metalness: .4, envMapIntensity: 1.2 }), o);
  else if (name === 'print') m = dress(S({ map: picture('arcprint'), roughness: .34 }), o);
  else if (name === 'sign') m = dress(S({ map: signs(), roughness: .6 }), o);
  else if (name === 'signlit' || name === 'glow' || name === 'printlit') { m = new THREE.MeshBasicMaterial({ map: name === 'glow' ? null : name === 'printlit' ? picture('arcprint') : signs(), toneMapped: false }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tone; varying vec4 vTone;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTone = tone * tone;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vTone;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vTone.rgb;'); }; m.customProgramCacheKey = () => 'landglow'; }
  else { const n = name === 'shingle' ? 'wood' : name, [r, k, q] = LOOK[n] ?? [.8, 0, 1]; m = S({ map: picture(n), normalMap: picture(n + '_n'), roughness: r, metalness: k }); m.normalScale.setScalar(q); dress(m, o, LIFT[n]); }
  m.name = o.home ? name + '+' : o.hall ? name + '!' : o.neon ? name + '*' : name; if (m.name === 'leaf' || m.name === 'green') m.color.setRGB(...leafy); if (name === 'blade') m.color.setRGB(...bladey); made.set(key, m); return m;
}
/** Green in one year, golden or blue in another. */
export function tintLeaves(leaf, blade) { leafy = leaf; bladey = blade; for (const m of made.values()) if (m.name === 'leaf' || m.name === 'green') m.color.setRGB(...leaf); else if (m.name === 'blade') m.color.setRGB(...blade); }
let leafy = [1, 1, 1], bladey = [1, 1, 1];
/** Night for everything that shines by itself. n: 0 by day, 1 by night. */
export function lights(n) { HOME.uGlow.value = .50 + .62 * n; ALL.uRoom.value = .07 + n * .9; ALL.uShine.value = .82 + .5 * n; for (const [k, m] of made) { if (m.name === 'room') m.emissiveIntensity = .07 + n * .9; if (m.name === 'signlit' || m.name === 'glow') m.color.setScalar(.82 + .5 * n); if (m.name === 'printlit') m.color.setScalar(.70 + .22 * n); void k; } }

/** Paints the signs: name -> drawing. Each sign gets one row of a tall picture. */
let board = null; const ROW = 160, BOARD = 10240; export const PAINTED = {
  SALOON: ['SALOON', '#6e2a1c', '#f0dca8'], HOTEL: ['HOTEL', '#e8dcc0', '#3a2a1c'], 'GENERAL STORE': ['GENERAL STORE', '#2e4a3a', '#f0e2b8'], BANK: ['BANK', '#d9c9a0', '#2a2018'], BLACKSMITH: ['BLACKSMITH', '#4a3828', '#f0dca8'], STABLE: ['STABLE', '#7a5a38', '#fff0cc'], SHERIFF: ['SHERIFF', '#e6d8b4', '#7a1f16'], BARBER: ['BARBER', '#f2ead6', '#1f3a66'], TELEGRAPH: ['TELEGRAPH', '#33404a', '#f2e8c8'], 'ASSAY OFFICE': ['ASSAY OFFICE', '#c9b48a', '#2c2016'],
  DINER: ['DINER', '#a81c26', '#ffe9c4', '900 118px system-ui, sans-serif', false], GAS: ['GAS', '#1f4f8f', '#ffffff', '900 116px system-ui, sans-serif'], 'DRIVE-IN  TONIGHT': ['DRIVE-IN  TONIGHT 8 PM', '#1e2f4f', '#ffe27a', '700 78px Georgia, serif'], 'ICE COLD SODA 5¢': ['ICE COLD SODA 5¢', '#b3202c', '#fff4dc', 'italic 700 94px Georgia, serif'], 'ICE COLD SODA': ['ICE COLD SODA', '#8f3a3c', '#e9dcc4', 'italic 700 98px Georgia, serif'], 'MOTEL  VACANCY': ['MOTEL  VACANCY', '#174a46', '#ffd98a'], 'MOTEL  COLOR TV': ['MOTEL  COLOR TV', '#2c3a4a', '#ffd98a'], 'SEE THE LAKE': ['SEE THE LAKE', '#e9dcb4', '#2c5a5f'], HARDWARE: ['HARDWARE', '#5a3a20', '#ffe08a'], 'VIDEO RENTAL': ['VIDEO RENTAL', '#2a2a54', '#ffe08a', '800 92px system-ui, sans-serif'], 'LAKE CITY FM 98.6': ['LAKE CITY FM 98.6', '#f0e2c0', '#8a2f3a', '900 92px system-ui, sans-serif'],
  LUBRICATION: ['LUBRICATION', '#2459a8', '#ffffff', '800 100px system-ui, sans-serif', false], 'BRAKES  OIL  TIRES': ['BRAKES   OIL   TIRES', '#59708c', '#f1efe6', '800 92px system-ui, sans-serif', false], PHONE: ['PHONE', '#2f5f8f', '#ffffff', '800 112px system-ui, sans-serif', false], OPEN: ['OPEN', '#f4f0e4', '#b3202c', '900 122px system-ui, sans-serif'], 'REGULAR 27.9': ['REGULAR 27.9', '#f4f0e4', '#b3202c', '800 100px system-ui, sans-serif'], UNLEADED: ['UNLEADED', '#e4e0d4', '#3c4248', '800 104px system-ui, sans-serif'],
  'JADE RACEWAY': ['JADE  RACEWAY', '#1e2a4a', '#ffffff', 'italic 900 118px system-ui, sans-serif', false], 'SEE YOU NEXT LAP': ['SEE YOU NEXT LAP', '#1e2a4a', '#ff8fc0', 'italic 900 104px system-ui, sans-serif', false], POST: ['MARSHAL', '#e07a1f', '#ffffff', '900 120px system-ui, sans-serif', false],
  'LAKESIDE TIRES': ['LAKESIDE TIRES', '#14161a', '#ffd21f', 'italic 900 108px system-ui, sans-serif', false], 'HERON FUEL': ['HERON  FUEL', '#0f5b8a', '#ffffff', '900 116px system-ui, sans-serif', false], 'RADIO PINK 98.6': ['RADIO PINK 98.6', '#d8447f', '#ffffff', '900 104px system-ui, sans-serif', false], 'DINER  OPEN 24 H': ['DINER · OPEN 24 H', '#a81c26', '#ffe9c4', '900 96px system-ui, sans-serif', false],
  50: ['50', '#f4f4ef', '#15171a', '900 150px system-ui, sans-serif', false], 100: ['100', '#f4f4ef', '#15171a', '900 150px system-ui, sans-serif', false], 150: ['150', '#f4f4ef', '#15171a', '900 150px system-ui, sans-serif', false],
  'HARBOR ST': ['HARBOR  STREET', '#123f3c', '#f3eeda', '900 118px system-ui, sans-serif', false], TICKETS: ['TICKETS', '#d9a521', '#17201f', '900 118px system-ui, sans-serif', false], 'TICKETS  EXIT': ['‹ TICKETS   EXIT', '#17201f', '#f0c23c', '800 100px system-ui, sans-serif', false], EXIT: ['EXIT', '#1d6b3c', '#ffffff', '900 118px system-ui, sans-serif', false], INFORMATION: ['INFORMATION', '#17201f', '#f3eeda', '800 100px system-ui, sans-serif', false], 'WAY OUT': ['WAY OUT ›', '#17201f', '#f0c23c', '800 100px system-ui, sans-serif', false], 'PLATFORM 1': ['PLATFORM 1', '#17201f', '#f3eeda', '800 100px system-ui, sans-serif', false], DANGER: ['DANGER · HIGH VOLTAGE', '#e8bb1d', '#17130a', '900 80px system-ui, sans-serif'], WORKSHOP: ['WORKSHOP', '#33424a', '#eef2f0', '800 100px system-ui, sans-serif', false], 'PUMP ROOM': ['PUMP ROOM', '#33424a', '#eef2f0', '800 100px system-ui, sans-serif', false], 'CONTROL ROOM': ['CONTROL ROOM', '#33424a', '#eef2f0', '800 92px system-ui, sans-serif', false], LINES: ['LINES  A · C · 4', '#f3eeda', '#123f3c', '800 100px system-ui, sans-serif', false], 'S.04': ['S.04', '#e6e2d2', '#24302f', '800 100px system-ui, sans-serif', false], 'S.05': ['S.05', '#e6e2d2', '#24302f', '800 100px system-ui, sans-serif', false], 'S.12': ['S.12', '#e6e2d2', '#24302f', '800 100px system-ui, sans-serif', false], 'MIND THE GAP': ['STAND BACK FROM THE EDGE', '#f0c23c', '#17130a', '900 68px system-ui, sans-serif', false], 'NIGHT LINE': ['THE NIGHT LINE', '#1c1f45', '#ffd6ea', 'italic 700 96px Georgia, serif'], 'VISIT THE LAKE': ['VISIT THE LAKE', '#2b6c78', '#fff3d2', 'italic 700 96px Georgia, serif'], 'FRESH CUTS': ['FRESH CUTS', '#9d2b32', '#fff3e0', '900 108px system-ui, sans-serif'], 'NEON ALLEY': ['NEON ALLEY', '#240f36', '#6ff0ff', 'italic 900 112px system-ui, sans-serif', false],
  'CHARGE 100% IN 4 MIN': ['CHARGE 100% IN 4 MIN', '#0e2230', '#6ff0ff', '600 78px system-ui, sans-serif', false],
};
function signs() { if (!board) { const c = document.createElement('canvas'); c.width = 1024; c.height = BOARD; board = new THREE.CanvasTexture(c); board.colorSpace = THREE.SRGBColorSpace; board.anisotropy = 8; board.flipY = false; } return board; }
for (const n of ['LAP', '1  20', '2  7', '3  41', '4  88', '5  12', '6  3', '7  55']) PAINTED[n] = [n, '#101216', n === 'LAP' ? '#ff8fc0' : '#ffd21f', '900 128px ui-monospace, Consolas, monospace', false];
export function paintSigns() {
  const t = signs(), g = t.image.getContext('2d'); SIGNS.forEach((name, i) => { const [text, back, ink, font = '700 92px Georgia, serif', edge = true] = PAINTED[name] ?? [name, '#e6d8b4', '#33271a']; g.save(); g.translate(0, i * ROW); g.beginPath(); g.rect(0, 0, 1024, ROW); g.clip(); g.fillStyle = back; g.fillRect(0, 0, 1024, ROW); if (edge) { g.strokeStyle = ink; g.lineWidth = 6; g.strokeRect(10, 10, 1004, ROW - 20); } g.fillStyle = ink; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 512, ROW / 2 + 5, 950);
    for (let k = 0; k < 160; k++) { const a = Math.sin(k * 91.7 + i * 13) * 43758.5, x = (a - Math.floor(a)) * 1024, b = Math.sin(k * 37.1 + i * 7) * 24634.6, y = (b - Math.floor(b)) * ROW; g.fillStyle = k % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)'; g.fillRect(x, y, 30 + (k % 7) * 14, 1.5); } g.restore(); }); t.needsUpdate = true;
}
const signRow = (i, v) => (i * ROW + (1 - v) * ROW) / BOARD;

// ---------------------------------------------------------------- many of the same
/** How far each kind is shown in full, in the middle version, and at all. */
const TINTED = ['blade', 'rock', 'panel', 'coat', 'glow'];
const REACH = { tree: [44, 130, 1e9, 300], bush: [22, 70, 260], small: [16, 45, 130], stone: [24, 80, 420], house: [55, 1e9, 1e9], thing: [30, 90, 320] };
const ball = new THREE.Sphere(), frustum = new THREE.Frustum(), rear = new THREE.Frustum(), P = new THREE.Matrix4(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = V(0, 1, 0), S = V(), T = V(), E = new THREE.Euler();
export class Scatter {
  constructor(root) { this.root = root; this.sets = []; this.all = new Set(); this.eye = V(1e9); this.quality = 1; this.kept = null; this.n = 0; }
  /** items: { x, y, z, a: turn, s: size, sy, rx, rz, on, tint }. reach: one of REACH. */
  add(id, items, { reach = 'thing', sway = 0, fade = 0, root = this.root, shadow = true, name = id, solid = true, afar = false } = {}) {
    if (!items.length || !models[id]) { if (!models[id]) console.error('no model', id); return null; } const set = { id, items, reach: Array.isArray(reach) ? reach : REACH[reach], root, shadow, house: afar || reach === 'house', lods: [], name, dirty: true, on: true }, tinted = items.some((i) => i.tint || i.glow);
    const far = set.reach[3] ? [...models[id], models[id].at(-1)] : models[id], last = models[id].length; set.lods = far.map((l, k) => parts(l, tinted ? TINTED : null, k < last ? null : /oak|birch/.test(id) ? 'full' : 'bare').map((p) => {
      const g = k < last || p.geometry ? geometry(l, p) : sparse(l, p), mat = p.mat, own = tinted && (TINTED.includes(mat) || /^green/.test(mat)), m = new THREE.InstancedMesh(/^sign/.test(mat) ? rows(g, l) : g, surface(mat, ['glass', 'sheer'].includes(mat) ? {} : { ...(sway ? { sway } : {}), ...(fade ? { fade } : {}), ...(own ? { tint: true } : {}) }), items.length); m.name = name; m.count = 0; m.frustumCulled = m.matrixAutoUpdate = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.receiveShadow = true; m.castShadow = false; if (mat === 'glass' || mat === 'sheer') m.renderOrder = 2; if (mat === 'lawn+') m.renderOrder = 1; if (own) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(items.length * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); }
      const deep = k > 1 && !afar; if (/^(leaf|petal|blade)/.test(mat) || deep || !solid) m.raycast = () => {}; else if (/^green/.test(mat)) m.raycast = solidRay; m.boundingSphere = new THREE.Sphere(V(), 1e6); m.userData = { part: mat, set }; root.add(m); return m;
    })); const b = models[id][0], r = Math.hypot(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]) / 2, c = V((b.hi[0] + b.lo[0]) / 2, (b.hi[1] + b.lo[1]) / 2, (b.hi[2] + b.lo[2]) / 2); set.r = r; set.c = c; for (const i of items) this.settle(set, i); this.blocks(set); this.sets.push(set); return set;
  }
  /** Many things over a wide country: sorted into squares, so that those behind you are left out together. */
  blocks(set) { const all = new Map(); if (set.items.length < 250) { set.blocks = [{ items: set.items, r: 0 }]; return; } for (const i of set.items) { const k = Math.floor(i.x / 140) + ':' + Math.floor(i.z / 140); if (!all.has(k)) all.set(k, { items: [] }); all.get(k).items.push(i); } set.blocks = [...all.values()]; for (const b of set.blocks) { const n = b.items.length; b.p = V(); for (const i of b.items) b.p.add(i.c); b.p.divideScalar(n); b.r = Math.max(...b.items.map((i) => i.c.distanceTo(b.p) + i.r)) + 6; } }
  /** Works out where an item stands, after it was changed. */
  settle(set, i) { i.on ??= true; const s = (i.s ?? 1) * (i.k ?? 1), sy = s * (i.sy ?? 1); E.set(i.rx ?? 0, i.a ?? 0, i.rz ?? 0, 'YXZ'); (i.m ??= new THREE.Matrix4()).compose(T.set(i.x, i.y, i.z), Q.setFromEuler(E), S.set(s, sy, s)); (i.c ??= V()).copy(set.c).applyMatrix4(i.m); i.r = set.r * Math.max(s, sy); set.dirty = set.fresh = true; }
  redo(set) { for (const i of set.items) this.settle(set, i); }
  drop(set) { for (const l of set.lods) for (const m of l) { m.removeFromParent(); m.dispose(); } this.sets = this.sets.filter((s) => s !== set); }
  /** Whether what was chosen for the last picture will do for this one too: the choice reaches a little past the edges of the picture. */
  keeps(camera) {
    const m = camera.matrixWorld.elements, k = this.kept, fov = camera.fov ?? 50, wide = camera.aspect ?? 1; if (k && k.camera === camera && ++k.age < 40 && k.fov === fov && k.wide === wide && k.quality === this.quality && k.only === this.only && k.back === this.back && Math.hypot(m[12] - k.x, m[13] - k.y, m[14] - k.z) < .9 && m[8] * k.bx + m[9] * k.by + m[10] * k.bz > .9991 && m[4] * k.ux + m[5] * k.uy + m[6] * k.uz > .9985) return true;
    this.kept = { camera, age: 0, fov, wide, quality: this.quality, only: this.only, back: this.back, x: m[12], y: m[13], z: m[14], bx: m[8], by: m[9], bz: m[10], ux: m[4], uy: m[5], uz: m[6] }; return false;
  }
  /** Chooses which version of everything to draw. all: a middle { p, r } around which everything is needed, for shadows. With this.back, the camera of a mirror, the trees and houses it sees are chosen along with the rest, in a simple version. */
  tick(camera, all = null) {
    let keep = false; if (all) this.kept = null; else { camera.updateMatrixWorld(); keep = this.keeps(camera); P.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(P); this.eye.setFromMatrixPosition(camera.matrixWorld); } const B = all || keep ? null : this.back; if (B) { B.updateWorldMatrix(true, false); rear.setFromProjectionMatrix(P.multiplyMatrices(B.projectionMatrix, B.matrixWorldInverse)); } const e = this.eye, narrow = all ? 1 : Math.max(1, .70 / Math.tan((camera.fov ?? 50) * Math.PI / 360));
    for (const set of this.sets) {
      const shown = set.on && (!this.only || set.root === this.only) && seen(set.root) && !(all && !set.shadow); if (keep && !set.dirty && set.shown === shown) continue; set.shown = shown; set.dirty = false; if (all) set.dirty = true; const behind = B && (set.house || [REACH.tree, REACH.bush].includes(set.reach)); let mark = 7; const L = set.lods, n = L.map(() => 0); if (shown) for (const block of set.blocks) { if (block.r) { const d = Math.hypot(block.p.x - (all ? all.p.x : e.x), block.p.z - (all ? all.p.z : e.z)); if (all ? d > all.r + block.r : d > block.r + Math.min(1500, set.reach[2] * narrow * this.quality)) continue; if (!all) { ball.center.copy(block.p); ball.radius = block.r + 1 + d * .05; if (!frustum.intersectsSphere(ball) && !(behind && rear.intersectsSphere(ball))) continue; } } for (const i of block.items) {
        if (!i.on) continue; let k; if (all) { if (Math.hypot(i.c.x - all.p.x, i.c.z - all.p.z) > all.r + i.r) continue; k = Math.min(L.length - 1, i.r > 1.2 || L.length < 2 ? 1 : 0); if (set.reach[2] < 1e8 && i.r < 1.5 && Math.hypot(i.c.x - all.p.x, i.c.z - all.p.z) > 45) continue; if (set.house) k = 0; }
        else { let d = (Math.hypot(i.c.x - e.x, i.c.y - e.y, i.c.z - e.z) - i.r * .5) / narrow / this.quality; if (d > set.reach[2]) continue; ball.center.copy(i.c); ball.radius = i.r + 1 + d * .05; if (!frustum.intersectsSphere(ball)) { if (!behind || !rear.intersectsSphere(ball)) continue; d *= narrow * this.quality / .75; if (d > set.reach[2]) continue; } k = d < set.reach[0] ? 0 : d < set.reach[1] ? 1 : d < (set.reach[3] ?? 1e9) ? 2 : 3; k = Math.min(k, L.length - 1); }
        const at = n[k]++; mark = Math.imul(mark, 31) + (i.no ??= ++this.n) * 4 + k | 0; for (const m of L[k]) { i.m.toArray(m.instanceMatrix.array, at * 16); const t = m.userData.part === 'glow' ? i.glow : i.tint; if (m.instanceColor && t) t.toArray(m.instanceColor.array, at * 3); }
      } }
      const same = set.mark === mark && !all && !set.fresh; set.mark = mark; set.fresh = false; L.forEach((l, k) => { for (const m of l) { m.count = n[k]; m.visible = n[k] > 0; if (n[k] && !same) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n[k] * 16); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) { m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, n[k] * 3); m.instanceColor.needsUpdate = true; } } } });
    }
  }
}
const seen = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
function rows(g, l) { if (g.userData.rows) return g; const u = g.attributes.uv; for (let k = 0; k < u.count; k++) { const v = u.getY(k), row = Math.floor(v); u.setY(k, signRow(l.signs[row], (v - row - .02) / .96)); } g.userData.rows = true; return g; }
/** One model by itself, for things that move: a group in the full version. */
export function single(id, lod = 0) { const l = models[id][Math.min(lod, models[id].length - 1)], o = new THREE.Group(); o.name = id; for (const p of parts(l)) { const g = geometry(l, p), m = new THREE.Mesh(/^sign/.test(p.mat) ? rows(g, l) : g, surface(p.mat, ONE)); m.castShadow = p.mat !== 'glass' && p.mat !== 'sheer'; m.receiveShadow = true; m.name = p.mat; o.add(m); } return o; }
/** All parts of a model as [surface, geometry, name]; with apart: as few as possible, only these stay by themselves; for merging or for lots of moving copies. */
export const pieces = (id, lod = 0, apart = null) => { const l = models[id][Math.min(lod, models[id].length - 1)]; return (apart ? parts(l, apart) : l.parts).map((p) => [surface(p.mat), geometry(l, p), p.mat]); };

// ---------------------------------------------------------------- grass and small plants around you
/** cell: width of a square in metres, reach: how far they are shown, fill(i, j, put): what grows in a square: put(id, matrix, colour). */
export class Carpet {
  constructor(root, { cell, reach, ids, fill, near = 0, thin = 1, room = 1, solid = false, name = 'Grass' }) {
    this.cell = cell; this.reach = reach; this.fill = fill; this.cells = new Map(); this.at = null; this.near = near; this.meshes = {}; const n = Math.ceil(Math.PI * (reach / cell + 1.5) ** 2 * room);
    for (const id of ids) { const l = models[id][0], make = (g, mat, count) => { const m = new THREE.InstancedMesh(g, mat, count); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3); m.frustumCulled = false; m.count = 0; m.name = name; m.receiveShadow = true; m.raycast = () => {}; root.add(m); return m; };
      this.meshes[id] = { a: l.parts.map((p) => make(geometry(l, p), surface(p.mat, { fade: reach }), near ? Math.ceil(Math.PI * (near / cell + 2) ** 2) : n)), b: near ? l.parts.map((p) => { const g = geometry(l, p), h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); const c = Math.floor(g.index.count * thin / 15) * 15; h.setIndex(new THREE.BufferAttribute(g.index.array.slice(0, c), 1)); return make(h, surface(p.mat, { fade: reach }), n); }) : null, na: 0, nb: 0 }; }
  }
  set visible(v) { this.hidden = !v; for (const m of Object.values(this.meshes)) for (const o of [...m.a, ...(m.b ?? [])]) o.visible = v && o.count > 0; }
  /** Forgets everything, for another time or after something was built. */
  clear() { this.cells.clear(); this.at = null; }
  /** high: how far the eye is above the ground. What is out of reach from up there is left out. */
  tick(eye, high = 0) {
    if (this.hidden) return; const far = Math.sqrt(Math.max(0, this.reach ** 2 - Math.max(0, high - 4) ** 2)); if (far < this.cell) { if (this.far0 !== 0) { this.far0 = 0; this.at = null; for (const m of Object.values(this.meshes)) for (const o of [...m.a, ...(m.b ?? [])]) o.count = 0; } return; } if (Math.abs(far - (this.far0 ?? this.reach)) > this.reach * .06 || (far === this.reach && this.far0 !== far)) { this.far0 = far; this.at = null; } const reach = this.far0 ??= far, c = this.cell, ci = Math.round(eye.x / c), cj = Math.round(eye.z / c); if (this.at && Math.hypot(this.at[0] - ci, this.at[1] - cj) * c < Math.max(c, this.reach * .045)) return; this.at = [ci, cj]; const R = Math.ceil(reach / c); for (const m of Object.values(this.meshes)) m.na = m.nb = 0;
    if (this.cells.size > 14000) this.cells.clear(); const col = new THREE.Color();
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = Math.hypot(i, j) * c; if (d > reach + c) continue; const key = (ci + i) * 65536 + cj + j; let L = this.cells.get(key); if (!L) { L = []; this.fill((ci + i) * c, (cj + j) * c, (id, m, tint) => { const e = [...m.elements]; L.push([id, e, tint.r, tint.g, tint.b]); }); this.cells.set(key, L); }
      for (const [id, e, r, g, b] of L) { const m = this.meshes[id], close = !m.b || d < this.near, list = close ? m.a : m.b, n = close ? m.na++ : m.nb++; for (const o of list) { if (n >= o.instanceMatrix.count) continue; o.instanceMatrix.array.set(e, n * 16); col.setRGB(r, g, b).toArray(o.instanceColor.array, n * 3); } } }
    for (const m of Object.values(this.meshes)) for (const [list, n] of [[m.a, m.na], [m.b ?? [], m.nb]]) for (const o of list) { o.count = Math.min(n, o.instanceMatrix.count); o.visible = o.count > 0; for (const [a, w] of [[o.instanceMatrix, 16], [o.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, o.count * w); a.needsUpdate = true; } }
  }
}

// ---------------------------------------------------------------- ground
const TILES = `uniform mediump sampler2DArray tC, tN; varying vec4 vMix; varying vec3 vWorld; ${NOISE}\n#define layer( t, i, u ) texture( t, vec3( u, i ) )\n`;
/** Grass, earth, rock and sand, blended by what is stored at the corners (mixes). */
export function groundMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: .7, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 }), T = ['grass', 'soil', 'rock', 'sand'], u = { tC: { value: stack(T) }, tN: { value: stack(T.map((x) => x + '_n')) } }; m.name = 'ground';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, AIR, HOLE); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 mixes; attribute vec3 tint; varying vec4 vMix; varying vec3 vWorld, vTint;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMix = mixes; vTint = tint; vWorld = ( modelMatrix * vec4( position, 1. ) ).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint; uniform sampler2D hC; uniform vec4 hB[ 6 ];\n' + TILES).replace('#include <map_fragment>', `for ( int i = 0; i < 6; i ++ ) { vec2 h = ( vWorld.xz - hB[ i ].xy ) * hB[ i ].zw; if ( h.x > .01 && h.x < .99 && h.y > .01 && h.y < .99 && textureLod( hC, vec2( ( h.x + float( i ) ) / 6., h.y ), 0. ).r > .6 ) discard; }
      vec2 w = vec2( vWorld.x, - vWorld.z ), w2 = vec2( w.x * .8 - w.y * .6, w.x * .6 + w.y * .8 );
      float n1 = ln2( w * .9 ), n2 = ln2( w * .23 + 7. ), n3 = ln2( w * .047 + 3. ), far = smoothstep( 12., 90., length( vViewPosition ) );
      vec3 cG = mix( layer( tC, 0., w * .5 ).rgb, layer( tC, 0., w2 * .115 ).rgb, .25 + .55 * far ), cS = mix( layer( tC, 1., w * .5 ).rgb, layer( tC, 1., w2 * .13 ).rgb, .2 + .5 * far ), cR = mix( layer( tC, 2., w * .30 ).rgb, layer( tC, 2., w2 * .071 ).rgb, .35 + .4 * far ), cD = mix( layer( tC, 3., w * .5 ).rgb, layer( tC, 3., w2 * .15 ).rgb, .25 + .4 * far );
      vec4 k = max( vMix + ( vec4( n1, 1. - n1, n2, 1. - n2 ) - .5 ) * .55 * step( .02, vMix ) + ( vec4( dot( cG, vec3( .5 ) ), dot( cS, vec3( .8 ) ), dot( cR, vec3( .7 ) ), dot( cD, vec3( .4 ) ) ) - .25 ) * .5 * step( .02, vMix ), 0. ); k = k * k * k; k /= max( dot( k, vec4( 1. ) ), 1e-4 );
      cG *= 1.45 * mix( vec3( .82, .90, .78 ), vec3( 1.22, 1.10, .92 ), n3 * .65 + n2 * .35 );
      diffuseColor.rgb *= ( cG * k.x + cS * vec3( .98, 1.06, 1.10 ) * k.y + cR * 1.35 * k.z + cD * 1.05 * k.w ) * vTint * ( .86 + .28 * n2 );`)
      .replace('#include <normal_fragment_maps>', `{ vec3 a = layer( tN, 0., w * .5 ).xyz * k.x + layer( tN, 1., w * .5 ).xyz * k.y + ( layer( tN, 2., w * .30 ).xyz + layer( tN, 2., w2 * .071 ).xyz ) * .5 * k.z + layer( tN, 3., w * .5 ).xyz * k.w; a = a * 2. - 1.; vec3 up = inverseTransformDirection( normal, viewMatrix ); up = normalize( up + vec3( a.x, 0., - a.y ) * 1.1 ); normal = normalize( ( viewMatrix * vec4( up, 0. ) ).xyz ); }`);
    glows(s);
  }; m.customProgramCacheKey = () => 'landground'; return m;
}
/** Fine grain on top of a painted road or yard, from one of the tiles. size: metres. */
export function grain(m, tile, size = 2, much = .8, bumps = 1) {
  const t = picture(tile), n = picture(tile + '_n'), mean = { asphalt: .0245, concrete: .47, soil: .06, gravel: .15, panel: .76, grass: .08, paving: .35 }[tile] ?? .2, was = m.onBeforeCompile; m.userData.grain = true;
  m.onBeforeCompile = (s, r) => { was?.call(m, s, r); Object.assign(s.uniforms, { gT: { value: t }, gN: { value: n } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorld;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWorld = ( modelMatrix * vec4( position, 1. ) ).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWorld; uniform sampler2D gT, gN; ${NOISE}`).replace('#include <map_fragment>', `#include <map_fragment>\nvec2 gw = vec2( vWorld.x, - vWorld.z ) / ${size.toFixed(2)}, gv = vec2( gw.x * .8 - gw.y * .6, gw.x * .6 + gw.y * .8 ) * .27; float gm = ln2( gw * .11 ); vec3 gc = mix( texture2D( gT, gw ).rgb, texture2D( gT, gv ).rgb, .3 ); diffuseColor.rgb *= mix( vec3( 1. ), clamp( gc / ${mean.toFixed(3)}, .25, 2.4 ), ${much.toFixed(2)} ) * ( .84 + .32 * gm );`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ vec3 a = texture2D( gN, gw ).xyz * 2. - 1.; vec3 up = inverseTransformDirection( normal, viewMatrix ); up = normalize( up + vec3( a.x, 0., - a.y ) * ${bumps.toFixed(2)} ); normal = normalize( ( viewMatrix * vec4( up, 0. ) ).xyz ); }`); };
  const fine = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { fine.call(m, s, r); glows(s); };
  m.customProgramCacheKey = () => ['grain', tile, size, much, bumps].join(); return m;
}

// ---------------------------------------------------------------- shadows of everything that stands still
/** One big picture from the sun, taken again when you have gone some way. */
export class Shade {
  constructor(size = 4096, reach = 95) { this.size = size; this.reach = reach; this.at = null; this.light = null; }
  /** light: a sun without any light of its own, only there for its shadow. */
  take(renderer, root, land, light, sun, eye, hide) {
    if (!light.shadow.map || light.shadow.map.width !== this.size) { light.shadow.map?.dispose(); const rt = new THREE.WebGLRenderTarget(this.size, this.size); rt.depthTexture = new THREE.DepthTexture(this.size, this.size, THREE.UnsignedIntType); rt.depthTexture.format = THREE.DepthFormat; rt.depthTexture.compareFunction = THREE.LessEqualCompare; rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.LinearFilter; light.shadow.map = rt; light.shadow.mapSize.set(this.size, this.size); this.at = null; }
    if (this.at && Math.hypot(this.at.x - eye.x, this.at.z - eye.z) < this.reach * .20 && !this.stale) return false; this.stale = false; const c = light.shadow.camera, R = this.reach, step = 2 * R / this.size; this.at = V(Math.round(eye.x / 4) * 4, eye.y, Math.round(eye.z / 4) * 4); void step;
    if (c.right !== R) { c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 420; c.updateProjectionMatrix(); } light.target.position.copy(this.at); light.position.copy(this.at).addScaledVector(sun, 220); light.updateMatrixWorld(true); light.target.updateMatrixWorld(true); light.shadow.updateMatrices(light, c);
    const was = [], put = []; for (const o of hide) if (o && o.visible) { was.push(o); o.visible = false; } land.tick(null, { p: this.at, r: R * 1.05 });
    root.traverseVisible((o) => { if (o.isPoints || o.isLine || o.isSprite) { was.push(o); return; } if (!o.isMesh || !o.material) return; const m = [o.material].flat()[0]; if (m.transparent && !m.alphaTest || m.isShaderMaterial || m.blending === THREE.AdditiveBlending || FLAT.has(o.name)) { put.push([o, o.material]); o.material = NONE; return; } put.push([o, o.material]); o.material = m.alphaMap ? CUT(m) : PLAIN; });
    for (const o of was) o.visible = false; const old = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(light.shadow.map); renderer.clear(); renderer.render(root, c); renderer.setRenderTarget(old); renderer.shadowMap.autoUpdate = auto;
    for (const [o, m] of put) o.material = m; for (const o of was) o.visible = true; return true;
  }
}
const FLAT = new Set(['Sky', 'Hills', 'Grass', 'Small plants', 'Road', 'Shoulder', 'Car park', 'Lake', 'Tree shade', 'Flying cars', 'Train', 'Wind turbines', 'Wires']);
const PLAIN = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, fog: false }), NONE = new THREE.MeshBasicMaterial({ visible: false }), cuts = new Map();
const CUT = (m) => {
  if (!cuts.has(m)) { const c = new THREE.MeshBasicMaterial({ alphaMap: m.alphaMap, alphaTest: .4, side: THREE.DoubleSide, colorWrite: false, fog: false }); cuts.set(m, c); if (/^green/.test(m.name)) { c.customProgramCacheKey = () => 'greencut'; c.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float made; flat varying float vLeaf;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvLeaf = step( ${KIND.get('leaf') - .5}, made );`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nflat varying float vLeaf;').replace('#include <alphamap_fragment>', 'if ( vLeaf > .5 ) diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;'); }; } } return cuts.get(m);
};
