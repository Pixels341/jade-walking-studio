import * as THREE from 'three';
import { RigOverlay } from './rig-overlay.js';
import { StreamingRoom } from './streaming-room.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Swift, once, tiny } from './swift.js';
import { Coarse } from './coarse.js';
import { Umbras } from './drive/umbra.js';
import { Coaches } from './drive/coach.js';
import { handOver } from './drive/land.js';
import { Photo } from './photo/photo.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const FLOOR_Y = -0.003; // sole plane in BodySolver is y=0
const FLOOR_RADIUS = 10;

function studioFloor() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      base: { value: new THREE.Color('#5b6065') },
      edge: { value: new THREE.Color('#45494e') },
    },
    transparent: true,
    vertexShader: `
      varying vec2 vGround;
      void main() {
        vGround = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 base;
      uniform vec3 edge;
      varying vec2 vGround;
      void main() {
        float r = length(vGround);
        vec3 c = mix(base, edge, smoothstep(0.3, 7.0, r));
        vec2 p = vGround * 2.0;
        vec2 uv = abs(fract(p + 0.5) - 0.5);
        vec2 width = max(fwidth(p), vec2(0.003));
        vec2 line = (1.0 - smoothstep(vec2(0.0), width * 1.15, uv))
          * (1.0 - smoothstep(vec2(0.065), vec2(0.32), width));
        c *= 1.0 - 0.15 * max(line.x, line.y) * (1.0 - smoothstep(2.5, 7.0, r));
        gl_FragColor = vec4(c, 1.0 - smoothstep(6.0, 10.0, r));
        #include <colorspace_fragment>
      }
    `,
    toneMapped: false,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(FLOOR_RADIUS * 2, FLOOR_RADIUS * 2), mat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR_Y;
  floor.renderOrder = 0;
  return floor;
}

const SOLID_BACKGROUNDS = {
  green: '#00b140',
  blue: '#0047bb',
  magenta: '#ff00ff',
};

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.debug.checkShaderErrors = !!window.__checkShaders; // asking about errors makes the page wait for the graphics card
    this.swift = new Swift(this.renderer); this.coarse = new Coarse(this.renderer, (a) => new THREE.BufferAttribute(a, 1));
    this.umbras = new Umbras();
    this.photo = new Photo(this.renderer);

    this.scene = new THREE.Scene(); this.scene.matrixAutoUpdate = false;   // it never moves, and so nothing in it has to be put together anew only because of it
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.05, 100);
    this.camera.position.set(0, 1.4, 2.2);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.12;
    this.controls.screenSpacePanning = true;
    this.controls.target.set(0, 1.3, 0);
    this.controls.update();

    this.keyLight = new THREE.DirectionalLight(0xffffff, Math.PI);
    this.keyLight.position.set(0.6, 1.4, 1.6);
    this.fillLight = new THREE.HemisphereLight(0xffffff, 0x404050, 0.5);
    this.rimLight = new THREE.DirectionalLight(0xdce7ff, 0);
    this.rimLight.position.set(0.5, 2.2, -1.7);
    this.scene.add(this.keyLight, this.fillLight, this.rimLight);
    this.studioMap = null;

    this.floor = studioFloor();
    this.shadowFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(FLOOR_RADIUS * 2, FLOOR_RADIUS * 2),
      new THREE.ShadowMaterial({ color: 0x15191f, opacity: 0.28, depthWrite: false }),
    );
    this.shadowFloor.rotation.x = -Math.PI / 2;
    this.shadowFloor.position.y = FLOOR_Y + 0.001;
    this.shadowFloor.receiveShadow = true;
    this.shadowFloor.renderOrder = 1;
    this.scene.add(this.floor, this.shadowFloor, this.keyLight.target);
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    Object.assign(this.keyLight.shadow.camera, {
      left: -1.9, right: 1.9, top: 1.9, bottom: -1.9, near: 0.1, far: 10,
    });
    this.keyLight.shadow.camera.updateProjectionMatrix();
    this.keyLight.shadow.normalBias = 0.013;
    this.keyLight.shadow.bias = -0.00012;
    this.keyLight.shadow.radius = 2.3;
    this.shadowAnchor = new THREE.Vector3();
    this.keyLightOffset = new THREE.Vector3();

    this.avatarRoot = new THREE.Group();
    this.scene.add(this.avatarRoot);
    this.rigOverlay = new RigOverlay(this.scene, this.renderer.getPixelRatio());
    this.streamingRoom = new StreamingRoom(this.scene);
    this.captureOffset = new THREE.Vector3();
    this.followRoomCenter = new THREE.Vector3();
    this.targetRoomCenter = new THREE.Vector3();
    this.roomCameraShift = new THREE.Vector3();

    this._resize = this._resize.bind(this);
    new ResizeObserver(this._resize).observe(canvas.parentElement);
    this._resize();
  }

  _resize() {
    const el = this.canvas.parentElement;
    const w = el.clientWidth || window.innerWidth;
    const h = el.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const inset = this._inset;
    this._inset = -1;
    if (inset !== undefined) this.setSideInset(inset);
  }

  /** How many dots high the picture is drawn, which can be fewer than the screen has. */
  get tall() { return Math.round(this.renderer.domElement.height * this.photo.share); }

  applySettings(s) {
    const body = document.body;
    body.classList.remove('bg-dark', 'bg-light', 'bg-solid');
    const inRoom = s.background === 'room';
    const enteredRoom = inRoom && !this.streamingRoom.root.visible;
    this.streamingRoom.setVisible(inRoom);
    if (inRoom) {
      this.scene.background = new THREE.Color('#1d2233');
      body.classList.add('bg-dark');
    } else if (s.background === 'dark' || s.background === 'light') {
      this.scene.background = null;
      body.classList.add(`bg-${s.background}`);
    } else {
      const color = s.background === 'custom' ? s.customColor : SOLID_BACKGROUNDS[s.background];
      this.scene.background = new THREE.Color(color);
      body.classList.add('bg-solid');
    }
    if (s.studioLighting && !this.studioMap) {
      const room = new RoomEnvironment();
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.studioMap = pmrem.fromScene(room, 0.06);
      room.dispose();
      pmrem.dispose();
    }
    if (this.studio !== !!s.studioLighting) {
      this.studio = !!s.studioLighting;
      this.scene.environment = this.studio ? this.studioMap.texture : null;
      this.renderer.toneMapping = this.studio ? THREE.NeutralToneMapping : THREE.NoToneMapping;
      this.renderer.toneMappingExposure = 1.0;
      this.keyLight.position.set(this.studio ? 1.7 : 0.6, this.studio ? 2.6 : 1.4, this.studio ? 2.4 : 1.6);
    }
    this.scene.environmentIntensity = this.studio ? 0.36 * s.lightIntensity : 1;
    this.keyLight.intensity = (this.studio ? 2.3 : Math.PI) * s.lightIntensity;
    this.fillLight.intensity = (this.studio ? 0.31 : 0.5) * s.lightIntensity;
    this.rimLight.intensity = (this.studio ? 1.05 : 0) * s.lightIntensity;
    // Any flat key/custom background is a clean capture mode, with no floor or cast shadow.
    const showGround = !!s.showFloor && (s.background === 'dark' || s.background === 'light');
    this.floor.visible = showGround;
    this.shadowFloor.visible = showGround || (inRoom && s.showFloor);
    this.rigOverlay.setVisible(s.showSkeleton, s.skeletonOnly);
    this.renderer.shadowMap.enabled = this.keyLight.castShadow = this.shadowFloor.visible;
    const palette = s.background === 'light' ? ['#a9afb3', '#818b91'] : ['#62696e', '#41464b'];
    this.floor.material.uniforms.base.value.set(palette[0]);
    this.floor.material.uniforms.edge.value.set(palette[1]);
    this.keyLightOffset.set(this.studio ? 1.7 : 1.35, this.studio ? 2.7 : 2.35, this.studio ? 2.4 : 1.8);
    if (this.camera.fov !== s.fov && !this.outdoor) {
      this.camera.fov = s.fov;
      this.camera.updateProjectionMatrix();
    }
    if (this.outdoor) {
      this.applyOutdoor();
      return;
    }
    if (enteredRoom && this.avatar) this.frame('full', this.avatar);
    if (!inRoom && this.followRoomCenter.lengthSq()) this.updateRoomCamera();
  }

  /** Swaps the room or studio for the outdoors. `place` supplies the world, camera and sun; null goes back. */
  setOutdoor(place) {
    const was = this.outdoor;
    this.outdoor = place;
    // the second light only lends its shadow: the one of the whole landscape
    this.rimLight.castShadow = !!place;
    Object.assign(this.rimLight.shadow, { autoUpdate: false, needsUpdate: false, bias: -0.0007, normalBias: 0.07, radius: 1.5 });
    const cam = this.camera, shadow = this.keyLight.shadow;
    const far = place ? 9 : 1.9, size = place ? 2048 : 1024;
    Object.assign(shadow.camera, { left: -far, right: far, top: far, bottom: -far, near: place ? 1 : 0.1, far: place ? 60 : 10 });
    shadow.camera.updateProjectionMatrix();
    if (shadow.mapSize.x !== size) {
      shadow.mapSize.set(size, size);
      shadow.map?.dispose();
      shadow.map = null;
    }
    shadow.normalBias = place ? 0.022 : 0.013;
    shadow.bias = place ? -0.0004 : -0.00012;
    cam.near = place ? 0.09 : 0.05;
    cam.far = place ? 1500 : 100;
    cam.updateProjectionMatrix();
    if (place) this.applyOutdoor();
    else if (was) {
      Object.assign(this.controls, { enabled: true, minDistance: 0, maxDistance: Infinity, maxPolarAngle: Math.PI });
      cam.up.set(0, 1, 0);
      this.scene.fog = null;
      this.studio = undefined;
      this.keyLight.color.set(0xffffff);
      this.fillLight.color.set(0xffffff);
      this.fillLight.groundColor.set(0x404050);
    }
  }

  applyOutdoor() {
    const { world } = this.outdoor;
    this.streamingRoom.setVisible(false);
    this.floor.visible = this.shadowFloor.visible = false;
    this.scene.background = null;
    this.scene.fog = world.fog;
    this.scene.environment = world.environment;
    this.scene.environmentIntensity = 0.82;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.keyLight.color.setRGB(1, 0.94, 0.84);
    this.keyLight.intensity = 3.3;
    this.fillLight.color.setRGB(0.75, 0.87, 1);
    this.fillLight.groundColor.setRGB(0.32, 0.34, 0.2);
    this.fillLight.intensity = 0.35;
    this.rimLight.intensity = 0;
    this.rimLight.color.set(0xffffff);
    this.renderer.shadowMap.enabled = this.keyLight.castShadow = true;
    this.keyLightOffset.copy(this.outdoor.sun).multiplyScalar(30);
    world.daylight(this, this.outdoor.night);
  }

  /**
   * Points the camera at the avatar. kind: 'face' | 'bust' | 'full'.
   * `avatar` supplies head height and total height.
   */
  frame(kind, avatar) {
    if (!this.hasFramed && this.streamingRoom.root.visible) kind = 'full';
    this.hasFramed = true;
    this.shot = kind;
    this.followRoomCenter.set(0, 0, 0);
    this.lastRoomCameraAt = null;
    const headY = avatar?.headHeight ?? 1.4;
    const height = avatar?.height ?? 1.6;
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const fit = (size) => size / 2 / Math.tan(fovRad / 2);
    let target;
    let dist;
    if (kind === 'face') {
      target = new THREE.Vector3(0, headY + 0.02, 0);
      dist = fit(0.45);
    } else if (kind === 'full') {
      target = new THREE.Vector3(0, height * 0.52, 0);
      dist = fit(height * (this.streamingRoom.root.visible ? 1.31 : 1.25));
    } else {
      target = new THREE.Vector3(0, headY - 0.18, 0);
      dist = fit(0.95);
    }
    // keep the avatar centred in the part of the window the panel doesn't cover
    this.followRoomCenter.copy(this.avatarRoot.position);
    target.add(this.followRoomCenter);
    this.controls.target.copy(target);
    this.camera.position.set(target.x, target.y + dist * (this.streamingRoom.root.visible && kind === 'full' ? 0.08 : 0.04), target.z + dist);
    this.controls.update();
  }

  /** Shifts the picture left so the avatar stays centred beside the settings panel. */
  setSideInset(px) {
    if (px === this._inset) return;
    this._inset = px;
    const { width, height } = this.renderer.domElement;
    if (px > 0 && width > px * 2) {
      const dpr = this.renderer.getPixelRatio();
      this.camera.setViewOffset(width, height, (px * dpr) / 2, 0, width, height);
    } else {
      this.camera.clearViewOffset();
    }
  }

  setAvatar(avatar) {
    this.avatar = avatar;
    this.rigOverlay.setSource(avatar?.vrm.scene);
    this.casts(avatar);
  }
  /** Which parts of somebody throw a shadow. */
  casts(avatar) {
    avatar.vrm.scene.traverse((object) => {
      if (object.isMesh && !object.userData.hairdo) object.castShadow = !/oral|mouth|eyelid|nails|teeth|tongue|lash/i.test(object.name + ' ' + (object.material?.name ?? ''));
    });
  }

  updateRoomCamera() {
    const follow = !!this.avatar;
    const hips = this.avatar?.bones.get('hips')?.node;
    if (!follow || !hips) this.targetRoomCenter.set(0, 0, 0);
    else {
      this.targetRoomCenter.copy(this.avatarRoot.position).add(this.captureOffset);
      this.targetRoomCenter.y = 0;
      if (this.shot === 'full' && this.streamingRoom.root.visible) this.targetRoomCenter.x *= 0.84;
      else this.targetRoomCenter.copy(this.avatarRoot.position);
    }
    const now = performance.now();
    const dt = this.lastRoomCameraAt === null ? 0.0167 : Math.min((now - this.lastRoomCameraAt) / 1000, .08);
    this.lastRoomCameraAt = now;
    this.roomCameraShift.copy(this.targetRoomCenter).sub(this.followRoomCenter);
    this.roomCameraShift.multiplyScalar(follow ? 1 - Math.exp(-dt * 9.5) : 1);
    this.followRoomCenter.add(this.roomCameraShift);
    this.camera.position.add(this.roomCameraShift);
    this.controls.target.add(this.roomCameraShift);
  }

  /** Has the graphics card get everything in root ready in the background, a few things at a time. hold: nothing is drawn until then, because a picture would wait
      for all of it at once and the page would not answer. gently: while the game goes on, so only a few at a time. The first time after an update this can take half a minute or more; tell(share) hears how far it is. */
  async compiled(root = this.scene, hold = false, tell = null, gently = false) {
    const first = root !== this.scene; this.urgent = (this.urgent ?? 0) + (first ? 1 : 0); try { await this.compiling(root, hold, tell, gently, first); } finally { if (first) this.urgent--; }
  }
  /** How many of the programs for these things the graphics card has not finished. of: null for everything that has been asked for. */
  unready(of) { const r = this.renderer, no = (p) => (p.isReady() ? 0 : 1); const all = r.info.programs; if (!of) return all.reduce((n, p) => n + no(p), 0); let n = 0; for (const o of of) for (const m of [o.material].flat()) if (m) for (const p of r.properties.get(m).programs?.values() ?? []) if (!p.isReady() && all.includes(p)) n++; return n; }
  /** first: one particular thing that somebody waits for (a person, a car, a hairstyle, an outfit). It only waits for its own, and what goes on in the background stands back meanwhile. */
  async compiling(root, hold, tell, gently, first) {
    this.held = (this.held ?? 0) + (hold ? 1 : 0); const r = this.renderer, all = [], end = performance.now() + 150000, rest = () => new Promise((n) => setTimeout(n, 5)); let t = performance.now();
    // only so many at the same time: with all of them in the queue even asking whether one is ready would wait for seconds
    const most = gently ? 3 : Math.max(6, Math.min(16, navigator.hardwareConcurrency || 8)), mine = [], open = () => this.unready(first ? mine : null), room = async (n) => { while (((this.urgent && !first && !hold) || open() > n || (first && n && this.unready(null) > 14)) && performance.now() < end) { await rest(); t = performance.now(); } if (performance.now() - t > 10) { await rest(); t = performance.now(); } };
    const bare = Object.create(this.scene, { fog: { value: null }, environment: { value: null }, background: { value: null } });   // shadows are drawn without the haze
    const start = (list, target) => { mine.push(...list); const was = r.getRenderTarget(); if (target) r.setRenderTarget(target); try { r.compile({ traverse: (f) => list.forEach(f), traverseVisible() {} }, this.camera, target ? bare : this.scene); } finally { if (target) r.setRenderTarget(was); } };
    try {
      root.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material) { all.push(o); for (const m of [o.material].flat()) once(m); } }); const shade = this.shades(all), total = all.length + shade.length;
      for (let i = 0; i < all.length; i += 4) { start(all.slice(i, i + 4)); await room(most - 1); tell?.(i / total); }
      for (let i = 0; i < shade.length; i += 2) { start(shade.slice(i, i + 2), this.little ??= new THREE.WebGLRenderTarget(4, 4)); await room(most - 1); tell?.((all.length + i) / total); }
      await room(0); while (handOver(r)) if (performance.now() - t > 8) { await rest(); t = performance.now(); } for (const x of this.pictures(all)) { r.initTexture(x); if (performance.now() - t > 8) { await rest(); t = performance.now(); } }
    } catch (e) { console.warn(e); } finally { if (hold) this.held--; } const more = this.twice(root, gently, first); if (gently) await more;
  }
  /** The same for something that is only ever drawn into a picture of its own, by itself. Gives the scene it is in. */
  async alone(thing) {
    const hold = new THREE.Scene(), r = this.renderer, was = r.getRenderTarget(); hold.add(thing); let ready; r.setRenderTarget(this.little ??= new THREE.WebGLRenderTarget(4, 4)); try { ready = r.compileAsync(hold, this.camera); } finally { r.setRenderTarget(was); }
    await Promise.race([ready, new Promise((n) => setTimeout(n, 60000))]).catch((e) => console.warn(e)); return hold;
  }
  /** The pictures on these things that the graphics card does not have yet. Sent one by one, they do not hold everything up. */
  pictures(all) {
    const sent = this.sent ??= new WeakMap(), out = new Set(); for (const o of all) for (const m of [o.material].flat()) if (m) for (const k in m) { const x = m[k]; if (x?.isTexture && !x.isRenderTargetTexture && !x.isVideoTexture && x.mapping !== THREE.CubeUVReflectionMapping && x.version > 0 && x.image && sent.get(x) !== x.version) { sent.set(x, x.version); out.add(x); } } return out;
  }
  /** What throws a shadow is drawn once more for the light, with a plain material of its own. One stand-in for each kind of thing (see getDepthMaterial in three). */
  shades(all) {
    const kinds = this.kinds ??= new Map(), out = []; for (const o of all) { if (!o.castShadow || !o.isMesh) continue; for (const m of [o.material].flat()) {
      if (!m) continue; const own = o.customDepthMaterial, side = m.shadowSide ?? [THREE.BackSide, THREE.FrontSide, THREE.DoubleSide][m.side], g = o.geometry, key = own ? own.uuid : [side, m.map ? m.map.channel : '-', m.alphaMap ? 1 : 0, m.alphaTest > 0 || m.alphaToCoverage ? 1 : 0, o.isSkinnedMesh ? 1 : 0, o.isInstancedMesh ? 1 : 0, o.instanceColor ? 1 : 0, o.isBatchedMesh ? 1 : 0, Object.keys(g?.morphAttributes ?? {}).map((k) => k + g.morphAttributes[k].length).join(), g?.attributes.color ? 1 : 0, m.wireframe ? 1 : 0].join('|');
      let d = kinds.get(key); if (d?.lights === this.lamps()) continue; if (!d) { d = { m: own ?? new THREE.MeshDepthMaterial() }; if (!own) Object.assign(d.m, { side, map: m.map, alphaMap: m.alphaMap, alphaTest: m.alphaToCoverage ? .5 : m.alphaTest, wireframe: m.wireframe }); kinds.set(key, d); } d.lights = this.lamps(); out.push(Object.create(o, { material: { value: d.m } }));
    } } return out;
  }
  /** How many lamps there are: everything has to be got ready anew when that changes. */
  lamps() { let n = 0; this.scene.traverseVisible((o) => { if (o.isLight) n += o.castShadow ? 100 : 1; }); return n; }
  /** Pictures inside the picture (this.also: the polished floor of the paint shop) need the same things in another form. In the background, a few in every picture. */
  async twice(root, gently = false, first = false) {
    if (!this.also?.length) return; const r = this.renderer, turn = this.turn = (this.turn ?? 0) + (root === this.scene ? 1 : 0), seen = new Set(), all = [];
    for (const part of root === this.scene ? root.children.filter((o) => o.visible) : [root]) part.traverse((o) => { if (!(o.isMesh || o.isSprite || o.isPoints || o.isLine)) return; const m = [o.material].flat(); if (m.every((x) => !x || seen.has(x))) return; m.forEach((x) => seen.add(x)); all.push(o); });
    const step = gently ? 2 : 5, end = performance.now() + 120000, open = () => this.unready(first ? all : null); for (const target of this.also) for (let i = 0; i < all.length; i += step) {
      do await new Promise((n) => setTimeout(n, 30)); while (((this.urgent && !first) || open() > (gently ? 1 : 5)) && performance.now() < end); if (root === this.scene && turn !== this.turn) return; const some = all.slice(i, i + step).filter((o) => o.material), was = r.getRenderTarget(); r.setRenderTarget(target); try { r.compile({ traverse: (f) => some.forEach(f), traverseVisible() {} }, this.camera, this.scene); } catch (e) { console.warn(e); } finally { r.setRenderTarget(was); }
    }
  }

  /** What the realistic picture has to know about the light. Null where it stays as it is: in front of a plain or see-through background, which others cut out. */
  lightNow() {
    const L = this.light ??= { sun: new THREE.Vector3(), color: new THREE.Color(), air: new THREE.Color(), fog: 0, high: 0, out: 0, moon: 0 }, key = this.keyLight; if (this.outdoor) return this.outdoor.light(L);
    if (!this.streamingRoom.root.visible || !this.studio) return null; L.sun.copy(this.keyLightOffset); L.color.copy(key.color).multiplyScalar(key.intensity); L.out = L.moon = 0; return L;
  }

  render(dt = 0.0167) {
    if (this.held > 0) return;
    if (this.outdoor) {
      this.outdoor.camera(dt);
      if (this.controls.enabled) this.controls.update();
      this.shadowAnchor.copy(this.outdoor.focus());
      const span = this.outdoor.span ?? 9, step = 2 * span / 2048, sun = this.keyLight.shadow.camera;
      if (sun.right !== span) { sun.left = sun.bottom = -span; sun.right = sun.top = span; sun.updateProjectionMatrix(); }
      for (const k of ['x', 'y', 'z']) this.shadowAnchor[k] = Math.round(this.shadowAnchor[k] / step) * step;
      this.keyLight.target.position.copy(this.shadowAnchor);
      this.keyLight.position.copy(this.shadowAnchor).add(this.keyLightOffset);
      this.outdoor.mirrors();
      this.camera.updateMatrixWorld();
      this.outdoor.before();
    } else {
      this.updateRoomCamera();
      if (!this.over?.camera(dt)) this.controls.update();
    }
    if (this.shadowFloor.visible) {
      const hips = this.avatar?.bones.get('hips')?.node;
      if (hips) hips.getWorldPosition(this.shadowAnchor);
      else this.shadowAnchor.set(0, 0, 0);
      // Snap in light-map texels so following across the stage doesn't jitter at rest.
      const step = 3.8 / 1024;
      this.shadowAnchor.x = Math.round(this.shadowAnchor.x / step) * step;
      this.shadowAnchor.y = 0.72;
      this.shadowAnchor.z = Math.round(this.shadowAnchor.z / step) * step;
      this.keyLight.target.position.copy(this.shadowAnchor);
      this.keyLight.position.copy(this.shadowAnchor).add(this.keyLightOffset);
    }
    // on a fast screen the shadows are drawn for every second picture: nobody sees them lag by a hundredth of a second
    { const { shadow } = this.keyLight; this.shadeAge = (this.shadeAge ?? 1) + dt; shadow.autoUpdate = !dt || this.shadeAge >= 1 / 80; if (shadow.autoUpdate) this.shadeAge = 0; }
    if (this.outdoor && (this.outside = (this.outside ?? 0) + dt) > 12) this.coarse.look(this.camera.position, 2 / (this.camera.projectionMatrix.elements[5] * this.tall)); else this.coarse.look(null, 0);
    this.rigOverlay.update();
    if (this.outdoor) { handOver(this.renderer); this.umbras.tick(this.scene); (this.coaches ??= new Coaches((o) => this.compiled(o))).tick(this.scene); tiny.at.setFromMatrixPosition(this.camera.matrixWorld); tiny.k = .0032 / this.camera.projectionMatrix.elements[5]; }
    const light = this.photo.can() && this.lightNow(); if (light) this.photo.draw(this.scene, this.camera, dt, light); else this.renderer.render(this.scene, this.camera);
    tiny.k = 0;
    this.swift.after(this.scene);
    this.outdoor?.rear();
  }
}
