// D's, Pixels' and Robin's skin, cloth, eyes and glasses: fine detail that the pictures cannot hold, soft light on skin,
// a faint fuzz on cloth, and clear corneas and lenses that only add their reflections.
import * as THREE from 'three';

const TILE = 512;

/** One picture that repeats without a seam: skin pores in red/green, knitted cloth in blue/alpha (both as slopes). */
function detailPicture() {
  const n = TILE, skin = new Float32Array(n * n), cloth = new Float32Array(n * n);
  let seed = 7;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // skin: small cells with creases between them
  const G = 44, px = [], py = [];
  for (let i = 0; i < G * G; i++) { px.push(rnd()); py.push(rnd()); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = x / n * G, Y = y / n * G, cx = Math.floor(X), cy = Math.floor(Y);
    let a = 9, b = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const gx = (cx + i + G) % G, gy = (cy + j + G) % G, k = gy * G + gx;
      const d = Math.hypot(cx + i + px[k] - X, cy + j + py[k] - Y);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    skin[y * n + x] = Math.min(1, (b - a) * 2.2);
    // jersey: rows of small V loops
    const W = 22, H = 30, u = x / n * W, v = y / n * H, fu = u - Math.floor(u) - .5, side = Math.abs(fu);
    const w = v + side * 1.3, loop = Math.cos((w - Math.floor(w) - .5) * Math.PI);
    cloth[y * n + x] = loop * (.35 + .65 * Math.cos((side - .25) * Math.PI * 1.9)) + rnd() * .12;
  }
  const out = new Uint8Array(n * n * 4), out2 = new Uint8Array(n * n * 4);
  // the knit itself and soft wear, for the colour of cloth
  const wear = new Float32Array(n * n), grid = {};
  for (const [c, w] of [[4, .5], [9, .3], [21, .2]]) {
    const v = grid[c] = Array.from({ length: c * c }, rnd), e = (t) => t * t * (3 - 2 * t);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const X = x / n * c, Y = y / n * c, i = Math.floor(X), j = Math.floor(Y), a = e(X - i), b = e(Y - j), q = (k, l) => v[((j + l) % c) * c + (i + k) % c];
      wear[y * n + x] += w * ((q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b);
    }
  }
  for (let i = 0; i < n * n; i++) { out2[4 * i] = Math.max(0, Math.min(255, 128 + cloth[i] * 100)); out2[4 * i + 1] = wear[i] * 255; out2[4 * i + 3] = 255; }
  const slope = (f, s, off) => {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = f[y * n + (x + 1) % n] - f[y * n + (x + n - 1) % n], dy = f[((y + 1) % n) * n + x] - f[((y + n - 1) % n) * n + x];
      const o = 4 * (y * n + x) + off;
      out[o] = Math.max(0, Math.min(255, 127.5 - dx * s * 127)); out[o + 1] = Math.max(0, Math.min(255, 127.5 + dy * s * 127));
    }
  };
  slope(skin, 1.1, 0); slope(cloth, .9, 2);
  // both lie in one texture: a graphics card gives every material only sixteen of them
  const both = new Uint8Array(8 * n * n); both.set(out); both.set(out2, 4 * n * n); const t = new THREE.DataArrayTexture(both, n, n, 2);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
let detail = null;

const FINE = 'uniform highp sampler2DArray lookFine;\n#define lookTile( u ) texture( lookFine, vec3( u, 0. ) )\n#define lookKnit( u ) texture( lookFine, vec3( u, 1. ) )\n', HEAD = `
${FINE} uniform vec4 lookScale;
float lookSkin = 0.; float lookCloth = 0.;
vec3 lookSoft( const in float d, const in float nl ) {
  vec3 w = vec3( .30, .13, .08 ), s = saturate( ( vec3( d ) + w ) / ( 1. + w ) );
  return mix( vec3( nl ), s * mix( s, vec3( 1. ), .55 ), lookSkin );
}
`;

/**
 * From afar the graphics card reads a smaller copy of a picture, in which neighbouring pieces run together: light flecks along the seams of dark
 * clothes. Every point of these models knows the colour of its own piece (_ref, made by person/armpit.mjs); the farther away, the closer the picture keeps to it.
 */
export function ownColour(s) {
  const put = (kind, a, b) => { if (!s[kind].includes(a)) throw new Error('shader: ' + a); s[kind] = s[kind].replace(a, a + b); };
  put('vertexShader', '#include <common>', '\nattribute vec4 _ref; varying vec4 vRef;'); put('vertexShader', '#include <begin_vertex>', '\nvRef = _ref;'); put('fragmentShader', '#include <common>', '\nvarying vec4 vRef;');
  put('fragmentShader', '#include <map_fragment>', `
#ifdef USE_MAP
  { vec2 px = fwidth( vMapUv ) * vec2( textureSize( map, 0 ) ); float far = smoothstep( 1.2, 3.4, log2( max( px.x, px.y ) + 1e-4 ) ) * step( vRef.a, .5 );   // without this colour a is 1
    vec3 ref = pow( vRef.rgb, vec3( 2.2 ) ), room = mix( vec3( 1. ), ref * .45 + .006, far ); diffuseColor.rgb = clamp( diffuseColor.rgb, ref - room, ref + room ); }
#endif`);
}

/**
 * @param kind 'body' (skin and cloth in one picture), 'skin' (head and neck) or 'face' (own fine picture)
 * @param byPoint what the points say decides which side is seen, not the way a triangle is wound: tiny folded triangles along a seam would be black specks
 */
function dress(m, kind, tiles, byPoint = false) {
  detail ??= detailPicture();
  const uniforms = { lookFine: { value: detail }, lookScale: { value: new THREE.Vector4(...tiles) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms); if (kind === 'body') ownColour(s);
    const swap = (a, b) => { if (!s.fragmentShader.includes(a)) throw new Error('shader: ' + a); s.fragmentShader = s.fragmentShader.replace(a, b); };
    if (byPoint) swap('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/float faceDirection = [^;]+;/, 'float faceDirection = dot( normalize( vNormal ), normalize( vViewPosition ) ) < - .2 ? - 1. : 1.;'));
    swap('#include <lights_physical_pars_fragment>', HEAD + THREE.ShaderChunk.lights_physical_pars_fragment
      .replace('reflectedLight.directDiffuse += irradiance *', 'reflectedLight.directDiffuse += lookSoft( dot( geometryNormal, directLight.direction ), dotNL ) * directLight.color *'));
    swap('#include <color_fragment>', `#include <color_fragment>
      { vec3 c = sqrt( diffuseColor.rgb ); lookSkin = ${kind === 'body' ? 'smoothstep( .06, .16, c.r - c.b ) * smoothstep( .30, .48, c.r )' : '1.'}; lookCloth = 1. - lookSkin; }
      ${kind === 'body' ? 'diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.15 + vec3( .0085, .0086, .0092 ), lookCloth ); diffuseColor.rgb *= 1. + lookCloth * ( ( lookKnit( vMapUv * lookScale.y ).r - .5 ) * 1.1 + ( lookKnit( vMapUv * 9. ).g - .5 ) * .8 );' : ''}`);
    if (kind !== 'face') {
      swap('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', `mapN.xy *= normalScale;
        mapN.xy += ( lookTile( vNormalMapUv * lookScale.x ).rg - .5 ) * lookScale.z * lookSkin;
        mapN.xy += ( lookTile( vNormalMapUv * lookScale.y ).ba - .5 ) * lookScale.w * lookCloth;`));
      if (kind === 'body') swap('#include <opaque_fragment>', `{ bool front = ${byPoint ? 'faceDirection > 0.' : 'gl_FrontFacing'}; float rim = front ? pow( 1. - saturate( abs( dot( normal, normalize( vViewPosition ) ) ) ), 2.4 ) : 0.; if ( ! front ) outgoingLight *= .5;   // the inside of a fold lies in shade
        // cloth pulled out of shape between two limbs: the surface no longer faces where its points say; that is always a hollow, so it lies in shade too
        float fits = ${byPoint ? '1.' : 'mix( 1., smoothstep( .10, .62, dot( normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ), nonPerturbedNormal ) ), lookCloth )'}; rim *= fits; outgoingLight *= mix( .22, 1., fits );
        outgoingLight += ( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse ) * rim * 1.6 * lookCloth; }
        #include <opaque_fragment>`);
    }
  };
  m.customProgramCacheKey = () => 'look-' + kind + byPoint;
}

/**
 * The cloth of an outfit (outfit/wear.js). The picture holds the colour, and in its alpha how rough it is there.
 * @param pic null for pieces without a picture, or { tile: how often the weave repeats across the picture, hide: 0 cloth to 1 leather, without weave and fuzz }
 */
export function cloth(m, pic) {
  detail ??= detailPicture(); const uniforms = { lookFine: { value: detail }, lookWeave: { value: new THREE.Vector2(pic?.tile ?? 1, 1 - (pic?.hide ?? 0)) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms); const swap = (a, b) => { if (!s.fragmentShader.includes(a)) throw new Error('shader: ' + a); s.fragmentShader = s.fragmentShader.replace(a, b); };
    swap('#include <lights_physical_pars_fragment>', FINE + 'uniform vec2 lookWeave;\n' + THREE.ShaderChunk.lights_physical_pars_fragment);
    if (pic) { swap('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= 1. + lookWeave.y * ( ( lookKnit( vMapUv * lookWeave.x ).r - .5 ) * .62 + ( lookKnit( vMapUv * 7. ).g - .5 ) * .28 );'); swap('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor *= sampledDiffuseColor.a;');
      swap('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale; mapN.xy += ( lookTile( vNormalMapUv * lookWeave.x ).ba - .5 ) * .70 * lookWeave.y;')); }
    swap('#include <opaque_fragment>', `{ float rim = gl_FrontFacing ? pow( 1. - saturate( abs( dot( normal, normalize( vViewPosition ) ) ) ), 2.4 ) : 0.; if ( ! gl_FrontFacing ) outgoingLight *= .5;   // the inside lies in shade
        outgoingLight += ( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse ) * rim * 1.3 * lookWeave.y; }
        #include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'look-cloth' + !!pic; return m;
}

/** Skin without a picture of its own. */
export function soft(m) { dress(m, 'face', [80, 160, 0, 0]); return m; }

/** Thin dark strands in the sun: single glints smaller than a pixel would sparkle white, so highlights are kept within bounds. */
export function strands(m) {
  m.onBeforeCompile = (s) => {
    const at = '#include <lights_fragment_end>';
    if (!s.fragmentShader.includes(at)) throw new Error('shader: ' + at);
    s.fragmentShader = s.fragmentShader.replace(at, at + `
    { vec3 top = ( diffuseColor.rgb * 2.2 + .035 ) * mix( 1., .45, smoothstep( 1.2, 4., length( vViewPosition ) ) );
      reflectedLight.directSpecular = reflectedLight.directSpecular / ( 1. + reflectedLight.directSpecular / top ); }`);
  };
  m.customProgramCacheKey = () => 'look-strands';
}

/** Applies all of it to the materials of a person made by person/finish.mjs (known by their names). */
export function look(materials) {
  for (const m of materials) {
    const name = m.name;
    if (/ cornea$|^Glasses lens$/.test(name)) {
      m.blending = THREE.AdditiveBlending; m.transparent = true; m.depthWrite = false; m.color.set(0);
      m.opacity = name === 'Glasses lens' ? .3 : .9; m.userData.clear = true;
    } else if (/ lid shade$/.test(name)) { m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.envMapIntensity = 0; }
    else if (/^(D|Pixels|Robin) hair strands$/.test(name)) strands(m);
    else if (/ face$/.test(name)) dress(m, 'face', [80, 160, 0, 0]);
    else if (/ skin$/.test(name)) dress(m, 'skin', [80, 160, .26, 0], /^Robin/.test(name));
    else if (/^(D|Pixels|Robin) body$/.test(name) && materials.size > 6) dress(m, 'body', [80, 72, .30, .95], /^Robin/.test(name));
  }
}
