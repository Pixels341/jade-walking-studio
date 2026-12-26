// The realistic picture: what a camera and the air do to what is really there. The game draws as always, only not straight onto the screen, and then: soft shade where things meet,
// small shadows, glow, haze towards the sun, rays, an eye that gets used to the light, and the colors of film. Because the game's own materials stay exactly as they are, switching it
// on or off needs nothing to be made ready again.
import * as THREE from 'three';
import * as G from './glsl.js';
import { Fit } from './fit.js';

const KEY = 'jade-photo';
export const LEVELS = [['off', 'Off'], ['light', 'Light'], ['full', 'Full']];
/** What can be switched one by one: name, text, what it does. */
export const PARTS = [
  ['shade', 'Soft shadows in corners', 'where things touch, under cars, in folds of clothes'],
  ['glow', 'Glow around bright lights', 'lamps, neon and reflections of the sun'],
  ['air', 'Haze and sun rays', 'hills fade into the distance, light falls through the trees'],
  ['film', 'Film colors', 'softer highlights, deeper shadows, eyes that get used to the light'],
  ['blur', 'Blurry background in film scenes', 'bowling replays and the paint shop'],
  ['grain', 'Film grain', 'a trace of it, like on real film'],
  ['fit', 'Keep it smooth', 'on very large screens, draws with fewer dots while the graphics card cannot keep up'],
];
/** What somebody chose, from what was kept. Anything unknown becomes what is normal. */
export function readChoice(text) {
  let v = null; try { v = JSON.parse(text); } catch { /* not ours */ } const parts = {}; for (const [k] of PARTS) parts[k] = v?.parts?.[k] !== false; return { level: LEVELS.some(([k]) => k === v?.level) ? v.level : 'full', parts };
}

/** How bright something was before "neutral" tone mapping made it fit the screen (the same as back() in glsl.js, without the exposure), and the way there. */
export function back([r, g, b]) {
  let c = [r, g, b]; const top = Math.max(...c); if (top > .76) { const n = Math.min(top, .98715), peak = .0576 / (1 - n) + .52, k = 1 - 1 / (.15 * (peak - n) + 1); c = c.map((x) => Math.max((Math.min(x, n) - n * k) / (1 - k), 0) * peak / n); }
  const low = Math.min(...c), more = low < .04 ? Math.sqrt(Math.max(low, 0) / 6.25) - low : .04; return c.map((x) => x + more);
}
export function there(c) {
  const x = Math.min(...c), off = x < .08 ? x - 6.25 * x * x : .04; c = c.map((v) => v - off); const peak = Math.max(...c); if (peak < .76) return c; const n = 1 - .0576 / (peak - .52), g = 1 - 1 / (.15 * (peak - n) + 1); return c.map((v) => v * n / peak * (1 - g) + n * g);
}

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), V2 = () => new THREE.Vector2();
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), SIZES = 6;

export class Photo {
  constructor(renderer) {
    this.renderer = renderer; this.look = LOOK; this.sky = { value: 0 }; Object.assign(this, readChoice((() => { try { return localStorage.getItem(KEY); } catch { return null; } })())); this.size = V2(); this.ready = false; this.time = 0; this.fresh = true; this.focus = null; this.open = 0; this.sharp = .3; this.inside = 0; this.fit = new Fit(); this.k = 1;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.sheet = new THREE.Mesh(g); this.sheet.frustumCulled = false; this.sheet.matrixAutoUpdate = false;
  }
  get on() { return this.level !== 'off'; }
  keep() { try { localStorage.setItem(KEY, JSON.stringify({ level: this.level, parts: this.parts })); } catch { /* storage is off */ } this.changed?.(); }
  set(level) { this.level = level; this.keep(); }
  part(k, on) { this.parts[k] = on; this.keep(); }

  /** How large the picture is really drawn, as a part of the full height. */
  get share() { return this.on && this.ready && this.parts.fit ? this.k : 1; }
  /** After every picture, see fit.js. */
  pace(gap, work, height) { if (!this.on || !this.ready || !this.parts.fit) return; if (this.fit.tick(gap, work, height)) this.k = this.fit.k; }

  /** The programs, asked for once and made in the background. Until they are there the picture is drawn as always. */
  prepare() {
    if (this.programs) return; const r = this.renderer, u = (o) => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value }])), eye = this.eye = new THREE.Vector4(), range = this.range = V2();
    const make = (fragmentShader, uniforms) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: G.VERTEX, fragmentShader, uniforms: u(uniforms), depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
    this.sun = V(); this.gain = { value: 1 }; const p = this.programs = {
      depth: make(G.DEPTH, { depth: null, range, every: 2 }), shade: make(G.SHADE, { far: null, px: V2(), eye, sun: V(), reach: .8, scale: 1, touch: 1, turns: 3 }), smooth: make(G.SMOOTH, { map: null, way: V2() }),
      down: make(G.DOWN, { map: null, px: V2(), first: 0 }), up: make(G.UP, { map: null, fine: null, px: V2(), part: .5 }), eye: make(G.EYE, { map: null, was: null, k: 1 }), rays: make(G.RAYS, { far: null, map: null, at: V2(), shape: 1, first: 1 }), blur: make(G.BLUR, { map: null, far: null, px: V2(), focus: 5, open: 0, most: 14, sharp: .3 }),
      film: make(G.FILM, { map: null, depth: null, shade: null, glow: null, adapt: null, rays: null, soft: null, px: V2(), half2: V2(), range, eye, turn: new THREE.Matrix3(), sun: V(), sunlight: V(), air: V(), fog: new THREE.Vector4(), dark: 1.2, touch: .5, shaded: 1, bloom: .06, bright: 1, ray: 0, blurred: 0, crisp: 1, grain: .03, rim: .5, time: 0, warmth: 0, film: 1, large: 0, tone: new THREE.Vector4(1.2, 1.2, .15, .03) }),
    };
    for (const k of ['down', 'blur', 'film']) p[k].uniforms.gain = this.gain;
    const all = new THREE.Group(); for (const m of Object.values(p)) all.add(new THREE.Mesh(this.sheet.geometry, m)); const wait = r.compileAsync(all, cam); wait.then(() => { this.ready = true; }, (e) => console.warn(e));
  }
  /** Something to draw into. kind: 'R32F' and so on. */
  target(w, h, format, type, kind, filter = THREE.LinearFilter) { const t = new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { format, type, internalFormat: kind, minFilter: filter, magFilter: filter, depthBuffer: false, generateMipmaps: false }); this.all.push(t); return t; }
  build(w, h, every) {
    for (const t of this.all ?? []) { t.depthTexture?.dispose(); t.dispose(); } this.all = []; this.size.set(w, h); this.every = every; this.fresh = true; const small = [Math.ceil(w / every), Math.ceil(h / every)], half = [Math.ceil(w / 2), Math.ceil(h / 2)], H = THREE.HalfFloatType, soft = (a, b) => this.target(a, b, THREE.RGBAFormat, H, 'RGBA16F');
    // drawn like the screen itself (see likeScreen in swift.js), but with four times finer steps: how bright the very bright things were is in the last few of them
    const full = this.full = new THREE.WebGLRenderTarget(w, h, { samples: 4, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); full.isXRRenderTarget = true; Object.assign(full.texture, { colorSpace: THREE.SRGBColorSpace, internalFormat: 'RGB10_A2', type: 'UNSIGNED_INT_2_10_10_10_REV' });
    full.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.all.push(full);
    this.far = this.target(...small, THREE.RedFormat, THREE.FloatType, 'R32F', THREE.NearestFilter); this.shades = [0, 1].map(() => this.target(...small, THREE.RGBAFormat, H, 'RGBA16F', THREE.NearestFilter));
    this.steps = []; this.rise = []; let [a, b] = half; for (let i = 0; i < SIZES && (b > 4 || i < 2); i++) { this.steps.push(soft(a, b)); if (i < SIZES - 1) this.rise.push(soft(a, b)); a = Math.ceil(a / 2); b = Math.ceil(b / 2); } while (this.rise.length >= this.steps.length) this.rise.pop().dispose(); /* a small window has fewer steps */
    this.eyes = [0, 1].map(() => this.target(1, 1, THREE.RedFormat, THREE.FloatType, 'R32F', THREE.NearestFilter)); this.beams = [0, 1].map(() => soft(Math.ceil(w / 4), Math.ceil(h / 4))); this.softly = null; this.half = small;
  }
  dispose() { for (const t of this.all ?? []) { t.depthTexture?.dispose(); t.dispose(); } this.all = null; this.size.set(0, 0); }

  /** One step: this program over the whole of that target. */
  go(name, target, values) { const m = this.programs[name], u = m.uniforms; for (const k in values) { const v = values[k], o = u[k].value; if (Array.isArray(v)) o.set(...v); else u[k].value = v; } this.sheet.material = m; this.renderer.setRenderTarget(target); this.renderer.render(this.sheet, cam); }

  /** Can this picture be made real? Not a clean green background, and not before everything is ready. */
  can() { this.sky.value = this.on && this.parts.film ? 1 : 0; if (!this.on) { if (this.all && this.idle++ > 600) this.dispose(); return false; } this.idle = 0; this.prepare(); return this.ready; }

  /**
   * Draws the scene and everything after it. light: { sun: direction to it, color: how strong, air: color of the haze, fog: its density, high: camera above the ground of the valley, out: 1 outdoors 0 inside, moon: 0 by day 1 by night }
   */
  draw(scene, camera, dt, light) {
    const r = this.renderer, { full: strong, parts } = { full: this.level === 'full', parts: this.parts }, was = { clear: r.autoClear, info: r.info.autoReset }; r.getDrawingBufferSize(size); const large = this.share < 1; if (large) size.set(Math.round(size.x * this.share), Math.round(size.y * this.share)); { const every = strong ? 2 : 4; if (!this.all || size.x !== this.size.x || size.y !== this.size.y || every !== this.every) this.build(size.x, size.y, every); }
    r.setRenderTarget(this.full); r.render(scene, camera); this.time += dt; r.autoClear = false; r.info.autoReset = false;
    const e = camera.projectionMatrix.elements, [w, h] = this.half, px = [1 / w, 1 / h], view = camera.matrixWorldInverse, map = this.full.texture, depth = this.full.depthTexture, S = this.sun.copy(light.sun).normalize(), near = dirTo.copy(S).transformDirection(view), day = 1 - light.moon;
    this.eye.set(1 / e[0], 1 / e[5], e[8], e[9]); this.range.set(camera.near, camera.far); this.gain.value = r.toneMappingExposure; const out = light.out;
    this.go('depth', this.far, { depth, every: this.every }); const far = this.far.texture;
    if (parts.shade) {
      this.go('shade', this.shades[0], { far, px, sun: [near.x, near.y, near.z], reach: out > .5 ? .85 : .55, scale: h * e[5] / 2, touch: out * day, turns: strong ? 3 : 2 });
      this.go('smooth', this.shades[1], { map: this.shades[0].texture, way: [1 / w, 0] }); this.go('smooth', this.shades[0], { map: this.shades[1].texture, way: [0, 1 / h] });
    }
    { let from = map, a = 1 / size.x, b = 1 / size.y; for (let i = 0; i < this.steps.length; i++) { const t = this.steps[i]; this.go('down', t, { map: from, px: [a, b], first: i ? 0 : 1 }); from = t.texture; a = 1 / t.width; b = 1 / t.height; }
      this.eyes.reverse(); this.go('eye', this.eyes[0], { map: this.steps.at(-2).texture, was: this.eyes[1].texture, k: this.fresh ? 1 : 1 - Math.exp(-dt * 1.6) }); this.fresh = false;
      if (parts.glow) for (let i = this.rise.length - 1; i >= 0; i--) { const s = this.steps[i + 1]; this.go('up', this.rise[i], { map: i === this.rise.length - 1 ? s.texture : this.rise[i + 1].texture, fine: this.steps[i].texture, px: [1 / s.width, 1 / s.height], part: .62 }); } }
    // where the sun is in the picture, also a little beside it
    let ray = 0; if (parts.air && strong && near.z < -.05) { const x = near.x / -near.z * e[0] - e[8], y = near.y / -near.z * e[5] - e[9], over = Math.max(Math.abs(x), Math.abs(y)); ray = Math.max(0, Math.min(1, (1.9 - over) / .8)) * (1 - light.moon * .8); if (ray > 0) for (const i of [0, 1]) this.go('rays', this.beams[i], { far, map: this.beams[1 - i].texture, at: [x * .5 + .5, y * .5 + .5], shape: size.x / size.y, first: 1 - i }); }
    const soft = parts.blur && strong && this.focus && this.open > .02; if (soft) { this.softly ??= this.target(w, h, THREE.RGBAFormat, THREE.HalfFloatType, 'RGBA16F'); const most = h / 1080 * 13; this.go('blur', this.softly, { map, far, px, focus: this.focus, open: most * this.open, most, sharp: this.sharp }); }
    const { haze, beam, ...look } = parts.film ? this.look : PLAIN, moon = light.moon; if (parts.film && moon > 0) { look.tone = [look.tone[0] - .42 * moon, look.tone[1] - .1 * moon, look.tone[2], look.tone[3]]; look.bright *= 1 - .22 * moon; } this.go('film', null, { ...look, map, depth, shade: this.shades[0].texture, glow: this.rise[0].texture, adapt: this.eyes[0].texture, rays: this.beams[1].texture, soft: soft ? this.softly.texture : this.rise[0].texture, half2: px, sun: [S.x, S.y, S.z], sunlight: [light.color.r, light.color.g, light.color.b], air: [light.air.r, light.air.g, light.air.b],
      fog: [light.fog * haze, light.high, parts.air ? out : 0, 1.6], shaded: parts.shade ? 1 : 0, touch: .5 * out * day, bloom: parts.glow ? (strong ? .05 : .045) : 0, ray: ray * beam, crisp: strong ? look.crisp : 0, blurred: soft ? 1 : 0, grain: parts.grain ? .035 : 0, time: this.time, large: large ? 1 : 0 });
    this.programs.film.uniforms.turn.value.setFromMatrix4(camera.matrixWorld); r.setRenderTarget(null); r.autoClear = was.clear; r.info.autoReset = was.info;
  }
}
const size = V2(), dirTo = V(); export const LOOK = { film: 1, bright: 2.6, rim: .22, warmth: .3, crisp: 1, haze: .06, beam: .035, tone: [1.80, 1.40, .15, .016] }, PLAIN = { film: 0, bright: 1, rim: 0, warmth: 0, crisp: .5, haze: .075, beam: .06, tone: [1, 1, 0, .04] };
