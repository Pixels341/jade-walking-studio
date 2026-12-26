// Everything you see outdoors: sky, hills, road, car park, lake, trees and things to knock over.
import { prune } from '../prune.js';
import * as THREE from 'three';
import { Splash } from './splash.js';
import { LOT, PAD, ROAD_HALF, START, WATER, clamp, fbm, mix, noise, rng, smooth } from './map.js';
import { blacktop, canvas, worn } from './canvas.js';
import { ERAS, Era, growth } from './eras.js';
import { MudView } from './mudview.js';
import { Prints } from './prints.js';
import { Spray } from './spray.js';
import { AIR, grain, groundMaterial, paintSigns, pieces } from './land.js';
import { Nature, poleLine, row } from './nature.js';
import { Country, earth } from './country.js';

export const SUN = new THREE.Vector3(.62, .66, -.42).normalize();
const HORIZON = new THREE.Color().setRGB(.60, .74, .88);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const roadTexture = () => canvas(1024, 1024, (g, w, h) => {
  const r = rng(711), m = w / (2 * ROAD_HALF); blacktop(g, w, h, r, m, { cracks: 4, tracks: [1.55, 3.45, 6.55, 8.45] });
  worn(g, r, .36 * m, 0, .13 * m, h, '#d9d7ce', .14); worn(g, r, w - .49 * m, 0, .13 * m, h, '#d9d7ce', .14); for (const y of [.10, .60]) worn(g, r, w / 2 - .07 * m, h * y, .14 * m, h * .34, '#d9a22b', .16);
});
const lotTexture = () => canvas(1536, 2048, (g, w, h) => {
  const r = rng(99), m = w / (LOT.x1 - LOT.x0), X = (x) => (x - LOT.x0) * m, Z = (z) => (z - LOT.z0) * h / (LOT.z1 - LOT.z0); blacktop(g, w, h, r, m, { cracks: 16 });
  g.strokeStyle = g.fillStyle = '#d9d7ce'; g.lineWidth = .11 * m;
  for (let z = -24; z <= 24.1; z += 3) { g.beginPath(); g.moveTo(X(-43.4), Z(z)); g.lineTo(X(-38), Z(z)); g.stroke(); }
  g.beginPath(); g.moveTo(X(-43.4), Z(-24)); g.lineTo(X(-43.4), Z(24)); g.stroke();
  for (const [x, z, a] of [[-33.5, -13, 0], [-33.5, 14, 0], [-9.2, 15, Math.PI], [-9.2, -15, Math.PI]]) { g.save(); g.translate(X(x), Z(z)); g.rotate(a); g.scale(m, m); g.beginPath(); g.moveTo(-.09, -1.6); g.lineTo(.09, -1.6); g.lineTo(.09, .4); g.lineTo(.42, .4); g.lineTo(0, 1.6); g.lineTo(-.42, .4); g.lineTo(-.09, .4); g.fill(); g.restore(); }
  for (let i = 0; i < 26; i++) { const x = X(-43 + r() * 5), y = Z(-24 + r() * 48), s = 6 + r() * 22, a = g.createRadialGradient(x, y, 0, x, y, s); a.addColorStop(0, 'rgba(14,14,18,.34)'); a.addColorStop(1, 'rgba(14,14,18,0)'); g.fillStyle = a; g.fillRect(x - s, y - s, 2 * s, 2 * s); }
}, false);
const NOISE = `float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
float ff(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*nn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}`;
/** real: 1 while the realistic picture is on; then the clouds are lit by the sun (see photo/photo.js). */
function skyDome(real) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false, uniforms: { sun: { value: SUN }, horizon: { value: HORIZON.clone() }, zenith: { value: new THREE.Vector3(.075, .215, .56) }, ring: { value: 0 }, time: { value: 0 }, night: { value: 0 }, soft: { value: 0 }, sea: { value: 0 }, real },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;gl_Position.z*=.99999;}',
    fragmentShader: `varying vec3 d;uniform vec3 sun,horizon,zenith;uniform float time,night,soft,ring,sea,real;${NOISE}
      void main(){vec3 v=normalize(d);float h=v.y,s=max(dot(v,sun),0.);
      vec3 c=mix(horizon,zenith,pow(clamp(h*1.08,0.,1.),.50));
      c+=vec3(1.,.74,.45)*(pow(s,6.)*.10+pow(s,60.)*.22);
      if(ring>0.){vec3 R=normalize(vec3(.42,.52,.74));float q=dot(v,R),w=fract(abs(q)*70.),l=.45+.55*max(dot(normalize(v-R*q),sun),0.);float band=smoothstep(.052,.047,abs(q-.02))*(.55+.45*smoothstep(.1,.3,w)*smoothstep(.95,.7,w));c=mix(c,vec3(.96,.93,1.)*l*1.25,band*.72*smoothstep(-.02,.2,h));vec3 P=normalize(vec3(-.55,.42,.72));float m=acos(clamp(dot(v,P),-1.,1.));vec3 e=v-P*dot(v,P);float t=dot(e,normalize(sun-P*dot(sun,P)));c=mix(c,mix(vec3(.62,.56,.80),vec3(1.05,.92,.90),smoothstep(-.10,.10,t))*(.86+.22*ff(v.xy*26.)),smoothstep(.121,.119,m)*.86);}
      if(h>.0&&real>.5){vec2 u=v.xz/(h+.16)*1.15+vec2(time*.004,0.),q=u*1.35+ff(u*.7)*.9;float n=ff(q)-.17*ff(q*4.3+time*.003)+.075,k=smoothstep(.47,.70,n)*smoothstep(.015,.17,h);
      if(k>.002){vec2 t=normalize(sun.xz+1e-4)*.16;float o=smoothstep(.44,.78,ff(q+t)-.09),deep=smoothstep(.50,.86,n),l=exp(-1.5*o-.9*deep);vec3 w=mix(vec3(.55,.62,.74),vec3(1.55,1.50,1.42),l)+vec3(1.4,1.2,.9)*pow(s,9.)*(1.-deep)*.8;w=mix(mix(horizon,w,.55),w,smoothstep(.02,.30,h));c=mix(c,w,k*.94);}}
      else if(h>.0){vec2 u=v.xz/(h+.16)*1.15+vec2(time*.004,0.);float n=ff(u*1.35+ff(u*.7)*.9),k=smoothstep(.50,.80,n)*smoothstep(.015,.17,h);float lit=smoothstep(.45,.95,ff(u*1.35+sun.xz*.22+3.));c=mix(c,mix(vec3(1.02,1.0,.97),vec3(.66,.72,.80),lit*.75),k*.88);}
      c+=vec3(1.,.93,.8)*smoothstep(.99955,.9998,s)*6.;
      vec2 r=normalize(v.xz);float a=.030+.115*ff(r*2.6+3.)*smoothstep(-1.2,.6,r.x),b=.008+.070*ff(r*5.2+11.),w0=sea*smoothstep(-.10,-.62,r.x);a*=1.-w0*.97;b*=1.-w0;
      c=mix(c,mix(horizon,vec3(.20,.31,.46),mix(.50,.26,sea)),smoothstep(.0022,-.0022,h-a));c=mix(c,mix(horizon,vec3(.13,.22,.22),mix(.70,.40,sea)),smoothstep(.002,-.002,h-b));c=mix(c,horizon*mix(vec3(.93,.96,.98),vec3(1.),sea*smoothstep(-.004,-.05,h)),max(w0*smoothstep(.003,-.003,h),sea*smoothstep(.004,-.030,h)));
      c=mix(c,mix(vec3(.135,.165,.075),vec3(.15,.148,.14),soft),smoothstep(-.004,-.05,h)*(1.-sea));c=mix(c,vec3(dot(c,vec3(.25,.6,.15))),soft*.62);
      if(night>.001){vec3 k=mix(vec3(.020,.030,.058),vec3(.0035,.0065,.019),pow(clamp(h*1.3,0.,1.),.5));k+=vec3(.55,.68,1.)*(pow(s,40.)*.05+pow(s,900.)*.35);k=mix(k,vec3(.9,.94,1.),smoothstep(.99972,.99980,s));
      if(h>.02){vec2 g=vec2(atan(v.x,v.z)*90.,h*110.),i=floor(g),q=fract(g)-.5;float r1=hh(i),r2=hh(i+7.7);vec2 o=(vec2(r2,hh(i+3.1))-.5)*.6;k+=vec3(.85,.92,1.)*step(.90,r1)*smoothstep(.13,.0,length(q-o))*(.25+.9*r2)*smoothstep(.02,.2,h)*(.8+.2*sin(time*2.+r1*60.));}
      k=mix(k,vec3(.008,.012,.021),smoothstep(.0022,-.0022,h-a));k=mix(k,vec3(.004,.007,.010),smoothstep(.002,-.002,h-b));if(ring>0.){float q=dot(v,normalize(vec3(.42,.52,.74)));k+=vec3(.42,.46,.62)*smoothstep(.052,.047,abs(q-.02))*.55*smoothstep(-.02,.2,h);}c=mix(c,k,night);}
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), m); dome.frustumCulled = false; dome.renderOrder = -10; dome.name = 'Sky'; return dome;
}

export class World {
  constructor(renderer, map, real = { value: 0 }) {
    this.map = map; this.renderer = renderer; this.sun = SUN; this.root = prune(new THREE.Group(), { fixed: true }); this.root.name = 'Outdoors'; this.props = [];
    this.sky = skyDome(real);
  }
  /** Everything outdoors, piece by piece: in one go the page would not answer for several seconds. */
  *steps() {
    const { map, renderer } = this, hold = this.hold; const pm = new THREE.PMREMGenerator(renderer), { soft, real } = this.sky.material.uniforms, was = real.value; soft.value = 1; real.value = 0; this.environment = pm.fromScene(hold, 0, .1, 100).texture; soft.value = 0; real.value = was; pm.dispose();
    this.root.add(this.sky); this.fog = new THREE.FogExp2(HORIZON, .00135);
    this.era = 'now'; this.eras = new Map(); this.plants = []; this.mood = ERAS.now;
    yield; paintSigns(); yield; this.soil = groundMaterial(); yield; for (const p of map.mud.always) while (!p.work(5)) yield; this.mud = new MudView(this); yield* this.mud.first(); yield; this.spray = new Spray(this.root, this.map); this.prints = new Prints(this.map, this.spray); this.splash = new Splash(this.root, this.map);
    // the valley is the same in every time; what was only built today comes after it
    map.today(false); yield; this.roads(); yield; this.water(); yield; this.trees(); yield; this.things(); map.today(true); yield; this.furniture(); yield; this.country = new Country(this, this.soil); yield* this.country.steps(); yield; this.also(); yield; const L = map.land, way = (x, z, r) => L.distance(x, z) < r || map.mud.pits.some((p) => Math.hypot(p.x - x, p.z - z) < Math.max(p.rx, p.rz) + .5);
    for (const s of this.spots) if (L.distance(s.x, s.z) < 8.8 || map.roadDistance(s.x, s.z) < 6) s.gone = true; this.inWay = this.nature.solids.filter((o) => way(o.x, o.z, 7.6));
    this.parts = this.root.children.filter((o) => ['Road', 'Shoulder', 'Car park'].includes(o.name)); yield; this.go('now', Date.now(), Date.now(), null, 0);
  }
  add(geometry, material, name, shadow = true) { const m = new THREE.Mesh(geometry, material); m.name = name; m.receiveShadow = shadow; this.root.add(m); return m; }
  /** The valley as the other times know it. */
  ground() {
    const map = this.map, N = map.N, cell = 3, pos = new Float32Array(N * N * 3), mixes = new Float32Array(N * N * 4), tint = new Float32Array(N * N * 3), idx = new Uint32Array((N - 1) * (N - 1) * 6);
    for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
      const x = map.x0 + i * cell, z = map.z0 + j * cell, y = map.high[k]; pos.set([x, y, z], k * 3); earth(map, x, z, y, map.dist[k], k, mixes, tint);
    }
    for (let j = 0, k = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i; idx.set([a, a + N, a + 1, a + 1, a + N, a + N + 1], k); k += 6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('mixes', new THREE.BufferAttribute(mixes, 4)); g.setAttribute('tint', new THREE.BufferAttribute(tint, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals(); this.hills = this.add(g, this.soil, 'Hills');
  }
  strip(offsets, heights, repeat) {
    const map = this.map, n = map.count, w = offsets.length, pos = [], uv = [], idx = [], turns = Math.max(1, Math.round(map.length / repeat)), span = offsets[w - 1] - offsets[0];
    for (let i = 0; i <= n; i++) { const p = map.road[i % n], d = map.direction(i % n); offsets.forEach((o, k) => { const x = p.x + d.z * o, z = p.z - d.x * o; pos.push(x, map.height(x, z) + heights[k], z); uv.push((o - offsets[0]) / span, i / n * turns); }); }
    for (let i = 0; i < n; i++) for (let k = 0; k < w - 1; k++) { const a = i * w + k; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { g.setIndex(idx.map((v, i) => idx[i - i % 3 + 2 - i % 3])); g.computeVertexNormals(); } return g;
  }
  roads() {
    const w = ROAD_HALF, stones = this.stones = grain(new THREE.MeshStandardMaterial({ color: '#8f8676', roughness: 1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), 'gravel', 1.3, 1, 1.2);
    const S = this.shapes = { left: this.strip([-w - 1.35, -w - .5, -w + .15], [-.10, -.02, -.012], 12), right: this.strip([w - .15, w + .5, w + 1.35], [-.012, -.02, -.10], 12), road: this.strip([-w, -w / 2, 0, w / 2, w], [0, 0, 0, 0, 0], 12) }; this.add(S.left, stones, 'Shoulder'); this.add(S.right, stones, 'Shoulder');
    this.tar = grain(new THREE.MeshStandardMaterial({ map: roadTexture(), roughness: .92, envMapIntensity: .3 }), 'asphalt', 1.6, .9, 1); this.add(S.road, this.tar, 'Road');
    const g = new THREE.PlaneGeometry(LOT.x1 - LOT.x0, LOT.z1 - LOT.z0); g.rotateX(-Math.PI / 2); g.translate((LOT.x0 + LOT.x1) / 2, -.006, (LOT.z0 + LOT.z1) / 2);
    this.shapes.lot = g; const t = lotTexture(); t.flipY = false; { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i)); }
    this.add(g, grain(new THREE.MeshStandardMaterial({ map: t, roughness: .92, envMapIntensity: .3, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }), 'asphalt', 1.6, .9, 1), 'Car park');
  }
  water() {
    const n = 128, data = new Uint8Array(n * n * 4), H = (i, j) => { let s = 0; for (const [f, a] of [[4, 1], [8, .55], [16, .3]]) s += a * Math.sin(2 * Math.PI * (f * i / n + 1.7 * Math.sin(2 * Math.PI * j / n * f / 4) / 6.28)) * Math.cos(2 * Math.PI * f * j / n + f); return s; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = V((H(i - 1, j) - H(i + 1, j)) * .5, (H(i, j - 1) - H(i, j + 1)) * .5, 1).normalize(); data.set([v.x * 127 + 128, v.y * 127 + 128, v.z * 127 + 128, 255], (j * n + i) * 4); }
    const t = this.ripple = new THREE.DataTexture(data, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16, 16); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    const g = new THREE.CircleGeometry(78, 48); g.rotateX(-Math.PI / 2); g.translate(66, WATER, 6);
    this.add(g, new THREE.MeshStandardMaterial({ color: '#1d4a55', roughness: .07, normalMap: t, normalScale: new THREE.Vector2(.16, .16), transparent: true, opacity: .93 }), 'Lake', false);
  }
  trees() {
    const map = this.map, r = rng(4242), m = new THREE.Matrix4(), q = new THREE.Quaternion(), spots = [], bushes = [];
    for (let i = 0; i < 9000 && spots.length < 620; i++) {
      const x = map.x0 + 30 + r() * 840, z = map.z0 + 30 + r() * 840, d = map.roadDistance(x, z), far = Math.hypot(x - 85, z), wood = fbm(x / 70 + 60, z / 70 + 9);
      if (d < 9.5 || map.lotDistance(x, z) < 5 || map.terrain(x, z) < WATER + .9 || wood < (d < 40 ? .44 : .47) || r() < smooth(160, 420, far) * .5) continue;
      if (spots.some((s) => Math.hypot(s.x - x, s.z - z) < 4.6)) continue;
      const slope = Math.hypot(map.terrain(x + 2, z) - map.terrain(x - 2, z), map.terrain(x, z + 2) - map.terrain(x, z - 2)) / 4; if (slope > .75) continue;
      spots.push({ x, z, y: map.terrain(x, z) - .1, kind: noise(x / 60 + 9, z / 60) > .60 || far > 270 && r() < .6 ? 3 : Math.floor(r() * 3), s: .8 + r() * .55, a: r() * 6.28 });
    }
    // a few specimen trees round the car park
    for (const [x, z] of [[-49, -18], [-50, -4], [-49.5, 11], [-48, 25], [-30, 32.5], [-4.5, 45], [-33, -33], [-17, -32.5]]) spots.push({ x, z, y: map.terrain(x, z) - .1, kind: Math.floor(r() * 3), s: 1 + r() * .3, a: r() * 6.28 });
    spots.forEach((s, i) => { s.n = i; s.solid = map.addSolid(s.x, s.z, (s.kind === 3 ? .22 : .27) * s.s, s.y + (s.kind === 3 ? 11 : 9) * s.s, (s.kind === 3 ? 1 : 2) * s.s); }); this.spots = spots; this.nature = new Nature(this); this.treeSets = this.nature.treeSet(spots, this.root);
    // soft patches of shade under far trees, where the real shadows end
    const up = V(0, 1, 0), dark = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shade = canvas(128, 128, (g) => { const a = g.createRadialGradient(64, 64, 6, 64, 64, 62); a.addColorStop(0, 'rgba(8,14,6,.66)'); a.addColorStop(.6, 'rgba(8,14,6,.42)'); a.addColorStop(1, 'rgba(8,14,6,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); }, false), pools = new THREE.InstancedMesh(dark, new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), spots.length); pools.name = 'Tree shade'; this.shade = pools.material; pools.frustumCulled = false;
    this.shade.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vAway;').replace('#include <project_vertex>', '#include <project_vertex>\nvAway = length( mvPosition.xyz );'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAway;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= smoothstep( 66., 96., vAway );'); };
    spots.forEach((s, i) => { const reach = (s.kind === 3 ? 2.6 : 4.2) * s.s, x = s.x - SUN.x / SUN.y * reach * .8, z = s.z - SUN.z / SUN.y * reach * .8, e = 1.5, nrm = V(map.terrain(x - e, z) - map.terrain(x + e, z), 2 * e, map.terrain(x, z - e) - map.terrain(x, z + e)).normalize(); q.setFromUnitVectors(up, nrm); const w = (s.kind === 3 ? 5.5 : 8) * s.s; m.compose(V(x, map.height(x, z) + .07, z), q, V(w, 1, w)); pools.setMatrixAt(i, m); }); this.root.add(pools); this.pools = pools; this.poolHome = pools.instanceMatrix.array.slice();
    for (let i = 0; i < 7000 && bushes.length < 330; i++) { const k = Math.floor(r() * map.count), p = map.road[k], d = map.direction(k), o = (r() < .5 ? -1 : 1) * (8.5 + r() * r() * 30), x = p.x + d.z * o, z = p.z - d.x * o; if (map.roadDistance(x, z) < 8.2 || map.lotDistance(x, z) < 1.4 || map.terrain(x, z) < WATER + .5 || noise(x / 16 + 4, z / 16) < .42) continue; bushes.push([x, z]); } this.bushes = this.nature.bushSet(bushes, this.root);
  }
  /** Marker posts and signs along the new roads. */
  also() { const { posts, bends } = this.country; this.props.push(this.crowd('post', posts, .06, .5, 'Country signs')); for (const s of [1, -1]) this.props.push(this.crowd(s > 0 ? 'bendR' : 'bendL', bends.filter((q) => q[3] === s), .10, .9, 'Country signs')); }
  things() {
    const map = this.map, open = (x, z) => map.land.mouths.every((m) => Math.hypot(m.x - x, m.z - z) > 13.5);
    const spots = []; for (let i = 0; i < 7; i++) spots.push([-27, -18 + i * 6, 0]); for (const [x, z] of [[-11, -22], [-13, -22.4], [-15, -22], [-19.2, 22], [-19.2, 25], [-10.8, 25]]) spots.push([x, z, .3]);
    this.props.push(this.crowd('cone', spots, .20, .30, 'Cones'));
    const posts = [], signs = []; let gap = 0;
    for (let i = 0; i < map.count; i++) {
      const p = map.road[i], d = map.direction(i), a = map.direction((i + 5) % map.count), b = map.direction((i - 5 + map.count) % map.count), bend = (b.x * a.z - b.z * a.x) / 15, side = bend < 0 ? -1 : 1;   // + : road turns towards -X side
      if (i % 16 === 0) for (const s of [-1, 1]) { const x = p.x + d.z * 5.95 * s, z = p.z - d.x * 5.95 * s; if (map.lotDistance(x, z) > 1 && open(x, z)) posts.push([x, z, Math.atan2(d.x, d.z)]); }
      gap--; if (Math.abs(bend) > .021 && gap <= 0) { gap = 8; const x = p.x + d.z * 7.4 * side, z = p.z - d.x * 7.4 * side; if (open(x, z)) signs.push([x, z, Math.atan2(-d.x, -d.z), side]); }
    }
    this.props.push(this.crowd('post', posts, .06, .5, 'Marker posts'));
    for (const s of [1, -1]) this.props.push(this.crowd(s > 0 ? 'bendR' : 'bendL', signs.filter((q) => q[3] === s), .10, .9, 'Bend signs')); this.bends = signs;
    // lamp posts in the car park
    const m = new THREE.Matrix4(), at = []; this.lampSolids = [];
    [[-37, -12, 0], [-37, 12, 0], [-22, -26, -Math.PI / 2], [-29, 26, Math.PI / 2]].forEach(([x, z, a], i) => { at.push({ x, y: 0, z, a }); this.lampSolids.push(map.addSolid(x, z, .18, 7)); }); this.lampSet = this.nature.land.add('lamp', at, { name: 'Lamp posts', reach: 'house' }); this.lamps = [];
    // their light at night: a bright face under each head and a pool on the ground
    const pool = canvas(128, 128, (g) => { const a = g.createRadialGradient(64, 64, 0, 64, 64, 63); a.addColorStop(0, 'rgba(255,226,176,.62)'); a.addColorStop(.45, 'rgba(255,214,160,.26)'); a.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); }, false), disc = new THREE.PlaneGeometry(17, 17).rotateX(-Math.PI / 2), under = new THREE.PlaneGeometry(.54, .185).rotateX(Math.PI / 2);
    this.lampPool = new THREE.MeshBasicMaterial({ map: pool, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); this.lampFace = new THREE.MeshBasicMaterial({ color: '#d8d8d0', toneMapped: false });
    this.lampPools = new THREE.InstancedMesh(disc, this.lampPool, 4); const faces = new THREE.InstancedMesh(under, this.lampFace, 4); [[-37, -12, 0], [-37, 12, 0], [-22, -26, -Math.PI / 2], [-29, 26, Math.PI / 2]].forEach(([x, z, a], i) => { const hx = x + Math.cos(a) * 1.34, hz = z - Math.sin(a) * 1.34; this.lampPools.setMatrixAt(i, m.identity().setPosition(hx, .03, hz)); faces.setMatrixAt(i, m.makeRotationY(a).setPosition(hx, 5.926, hz)); }); this.lampPools.frustumCulled = faces.frustumCulled = false; this.lampPools.visible = false; this.root.add(this.lampPools, faces); this.lamps.push(faces);
  }
  /** Benches, signs, barriers and the rest of what belongs to today's road and car park. */
  furniture() {
    const map = this.map, land = this.nature.land, put = (id, list, o = {}) => { const items = list.map(([x, z, a = 0, y = null]) => ({ x, z, a, y: y ?? map.height(x, z), s: 1 })), set = land.add(id, items, { name: o.name ?? 'Street things', ...o }); if (set) this.today.push(set); return items; }, solid = (x, z, r, top) => this.todaySolids.push(map.addSolid(x, z, r, map.height(x, z) + top)); this.today = []; this.todaySolids = [];
    const edge = [[LOT.x0, LOT.z0, LOT.x0, LOT.z1, 1], [LOT.x0, LOT.z0, LOT.x1 - 2, LOT.z0, -1], [LOT.x0, LOT.z1, PAD.x0 + 3.1, LOT.z1, 1], [PAD.x1 - 3.1, LOT.z1, LOT.x1 - 2, LOT.z1, 1]], kerbs = []; for (const [x0, z0, x1, z1, s] of edge) kerbs.push(...row(map, 'kerb', x0, z0, x1, z1, 1, { high: 0, turn: s * Math.PI / 2 })); this.kerb = land.add('kerb', kerbs, { name: 'Kerb', reach: [26, 90, 260] });
    put('stop', [-22.5, -19.5, -16.5, -13.5, -10.5, -7.5, -4.5, -1.5, 1.5, 4.5, 7.5, 10.5, 13.5, 16.5, 19.5, 22.5].map((z) => [-42.7, z, Math.PI / 2, 0])); put('manhole', [[-26, -4, .4, -.004], [-1.6, 63, .2], [1.4, -71, 1.2]]); put('drain', [[-43.4, 0, Math.PI / 2, .002], [-30, 26.4, 0, .002], [-30, -26.4, 0, .002]]);
    put('bench', [[-45.6, -8.5, Math.PI / 2], [-45.6, 6.5, Math.PI / 2], [6.6, 24, -Math.PI / 2 + .1]]).forEach((i) => solid(i.x, i.z, .55, .9)); put('bin', [[-45.7, -6.6], [-45.7, 8.4], [-24.4, 28.2]]).forEach((i) => solid(i.x, i.z, .28, 1)); put('table', [[-47.8, -14.5, .5], [-48.6, 1.2, -.3], [-47.6, 17, .2]]).forEach((i) => solid(i.x, i.z, .85, .75)); put('planter', [[-23.6, 28.4], [-6.6, 28.4], [-7.2, -27.9]]).forEach((i) => { solid(i.x - .4, i.z, .42, .6); solid(i.x + .4, i.z, .42, .6); }); put('hydrant', [[-5.9, 30.2]]).forEach((i) => solid(i.x, i.z, .2, .7)); put('parking', [[-5.4, -25.4, Math.PI / 2], [-5.4, 25.6, Math.PI / 2]]).forEach((i) => solid(i.x, i.z, .1, 2.4)); put('lakemap', [[8.4, 19, -Math.PI / 2]]).forEach((i) => { solid(i.x, i.z - .8, .12, 2); solid(i.x, i.z + .8, .12, 2); });
    put('shelter', [[7.6, -14, -Math.PI / 2]], { reach: 'house' }).forEach((i) => { for (const z of [-1.5, -.75, 0, .75, 1.5]) solid(i.x + .62, i.z + z, .16, 2.4); });
    this.greens = this.nature.bushSet([[-24, 28.4], [-23.3, 28.35], [-6.9, 28.4], [-6.2, 28.45], [-7.6, -27.9], [-6.9, -27.85]], this.root); for (const s of this.greens) { for (const i of s.items) { i.y = map.height(i.x, i.z) + .42; i.s *= .42; } land.redo(s); this.today.push(s); }
    // crash barriers on the outside of the bends beside the lake
    const rails = []; for (let i = 0; i < map.count; i++) { const p = map.road[i], d = map.direction(i); for (const s of [-1, 1]) { const o = 6.55 * s, x = p.x + d.z * o, z = p.z - d.x * o, wet = map.terrain(p.x + d.z * s * 24, p.z - d.x * s * 24) < WATER + .5; if (!wet || i % 8 / 1 >= 8 || map.lotDistance(x, z) < 4 || map.roadDistance(x, z) < 6.1) continue; if (Math.round(i * 1.5 / 4) !== Math.round((i - 1) * 1.5 / 4)) rails.push([x, z, Math.atan2(d.x, d.z) + (s > 0 ? -Math.PI / 2 : Math.PI / 2)]); } } put('barrier', rails).forEach((i) => { for (const k of [-1.3, 0, 1.3]) solid(i.x + Math.cos(i.a) * k, i.z - Math.sin(i.a) * k, .20, .8); });
    const line = poleLine(map, { id: 'pole1', off: -12.5, gap: 24 }); this.today.push(land.add('pole1', line.items, { reach: 'house', name: 'Poles' })); this.root.add(line.wires); this.wires = line.wires; for (const [x, z, r, top] of line.solids) this.todaySolids.push(map.addSolid(x, z, r, top)); for (const s of this.spots) if (line.items.some((i) => Math.hypot(i.x - s.x, i.z - s.z) < 3.2)) s.gone = true;
  }
  /** Light objects that stand still until the car knocks them over. */
  crowd(id, spots, radius, middle, name) {
    const mesh = new THREE.Group(); mesh.name = name; for (const [mat, g] of pieces(id, 0, [])) { const o = new THREE.InstancedMesh(g, mat, spots.length); o.name = name; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; mesh.add(o); } this.root.add(mesh);
    const items = spots.map(([x, z, a]) => ({ home: [x, this.map.height(x, z), z], turn: new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a) })), set = { mesh, items, radius, middle };
    this.stand(set); return set;
  }
  stand(set) { set.items.forEach((o, i) => { o.p = V(...o.home); o.v = V(); o.q = o.turn.clone(); o.w = V(); o.moving = false; o.down = false; this.place(set, o, i); }); for (const m of set.mesh.children) m.instanceMatrix.needsUpdate = true; }
  place(set, o, i) { if (o.at === undefined) o.at = i; if (o.at < 0) return; i = o.at; const c = V(0, set.middle, 0).applyQuaternion(o.q); const M = new THREE.Matrix4().compose(V(o.p.x - c.x, o.p.y + set.middle - c.y, o.p.z - c.z), o.q, V(1, 1, 1)); for (const m of set.mesh.children) m.setMatrixAt(i, M); }
  /** Only the small things near you are drawn; the country has hundreds of them. */
  sift(eye) {
    if (this.sifted && Math.hypot(this.sifted.x - eye.x, this.sifted.z - eye.z) < 12) return; this.sifted = { x: eye.x, z: eye.z };
    for (const set of this.props) { if (set.items.length < 60) continue; let n = 0; for (const o of set.items) { const near = Math.hypot(o.p.x - eye.x, o.p.z - eye.z) < 230; o.at = near ? n++ : -1; if (near) this.place(set, o, 0); } for (const m of set.mesh.children) { m.count = n; m.instanceMatrix.needsUpdate = true; } }
  }
  resetThings() { this.props.forEach((s) => this.stand(s)); }
  // ---------------------------------------------------------------- other times
  /** Builds another time ahead of the journey, so that arriving does not take a moment. */
  prepare(id) {
    if (id === 'now' || this.eras.has(id)) return this.eras.get(id); const map = this.map, wide = !!map.wide; map.today(false); if (!this.hills) { this.ground(); this.hills.visible = false; } try { return this.build(id, map); } finally { map.today(wide); }
  }
  build(id, map) {
    const e = new Era(id, map, this.shapes, this.nature.land); e.be(this.who); this.eras.set(id, e); e.root.visible = false; this.root.add(e.root);
    e.solids = e.solids.map(([x, z, r, top, , car]) => { const o = map.addSolid(x, z, r, top); o.off = true; o.car = !!car; return o; }); if (e.forest) this.forest(e); return e;
  }
  /** More trees, for a time before anybody cut them down. */
  forest(e) {
    const map = this.map, r = rng(1207), list = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), c = new THREE.Color(); for (let i = 0; i < 6000 && list.length < e.forest; i++) { const x = map.x0 + 40 + r() * 820, z = map.z0 + 40 + r() * 820, d = map.roadDistance(x, z); if (d < 8.4 || d > 170 || map.muddy(x, z) > 0 || map.mud.pits.some((p) => Math.hypot(p.x - x, p.z - z) < Math.max(p.rx, p.rz) + 3) || map.terrain(x, z) < WATER + .9 || Math.hypot(x + 33, z - 1) < 13 || map.lotDistance(x, z) < 1 && x > -22 || e.clear.some(([a, b, n]) => Math.hypot(a - x, b - z) < n + 1) || [...this.spots, ...list].some((s) => Math.hypot(s.x - x, s.z - z) < 4.4)) continue; list.push({ x, z, y: map.terrain(x, z) - .1, kind: r() < .62 ? 3 : Math.floor(r() * 3), s: 1.1 + r() * .75, a: r() * 6.28 }); }
    this.nature.treeSet(list, e.root);
    for (const s of list) { const o = map.addSolid(s.x, s.z, .26 * s.s, s.y + 8 * s.s, 1.2 * s.s); o.off = true; e.solids.push(o); }
  }
  /** Goes to another time at once: the same hills and road, everything else as it was, or will be. */
  go(id, ms, today, stage, night) {
    this.map.today(id === 'now'); const E = ERAS[id], next = this.prepare(id), now = id === 'now', show = (n) => E.show.includes(n), old = this.eras.get(this.era); if (old) { old.root.visible = false; for (const o of old.solids) o.off = true; } this.era = id; this.mood = E; this.map.shop = !!E.shop;
    if (next) { next.root.visible = true; for (const o of next.solids) o.off = false; } for (const o of this.parts) o.visible = now; this.country.show(now); if (this.hills) this.hills.visible = !now; for (const o of this.inWay) o.off = now; const U0 = this.sky.material.uniforms; U0.sea.value = now ? 1 : 0; this.kerb.on = !!E.shop && !['far', 'city'].includes(id); for (const s of this.today) s.on = now; this.wires.visible = now; for (const o of this.todaySolids) o.off = !now; for (const s of this.props) s.mesh.visible = show(s.mesh.name); const lit = show('Lamp posts') || (id === 'recent' && new Date(ms).getUTCFullYear() > 1989); for (const o of this.lamps) o.visible = lit; this.lampSet.on = lit; this.lit = lit; for (const o of this.lampSolids) o.off = !lit;
    const P = now && this.map.ramps, home = now && this.map.house, ramps = [...(P ? P.clear : []), ...(P ? this.map.tennis.clear : []), ...(home ? [home, ...this.map.sites].flatMap((h) => h.clear) : [])], plate = [...(P ? [[P.x - 12.8, P.x + 12.8, P.z - 22.3, P.z + 22.3], ...this.map.tennis.boxes] : []), ...(home ? [home, ...this.map.sites].flatMap((h) => h.boxes) : [])], pits = this.map.mud.pits.map((p) => [p.x, p.z, Math.max(p.rx, p.rz) + 2.5]); this.map.slabs = next?.slabs ?? []; this.soil.color.setRGB(...E.ground); this.nature.go(id, E, [...(next?.clear ?? []), ...ramps], [...(next?.boxes ?? []), ...plate], pits); const U = this.sky.material.uniforms; U.horizon.value.setRGB(...E.sky[0]); U.zenith.value.set(...E.sky[1]); U.ring.value = E.ring ?? 0;
    this.plant(growth(id, ms, today), E.keep, [...(next?.clear ?? []), ...ramps, ...pits]); if (stage) this.daylight(stage, night);
  }
  /** Another place is shown instead of everything here: { root }. null: back. The sky, the light and the grass stay. */
  swap(place) {
    const { nature } = this, keep = new Set([this.sky, ...[nature.blades, nature.tufts, nature.herbs].flatMap((c) => Object.values(c.meshes).flatMap((m) => [...m.a, ...(m.b ?? [])]))]), lamp = (o) => { let q = false; o.traverse((x) => { q ||= !!x.isLight; }); return q; };
    if (this.hidden) { for (const o of this.hidden) o.visible = true; this.hidden = null; } if (this.instead) this.instead.root.visible = false; this.instead = place; nature.land.only = place?.root ?? null;
    if (place) { this.hidden = this.root.children.filter((o) => o.visible && !keep.has(o) && o !== place.root && !lamp(o)); for (const o of this.hidden) { prune(o); o.visible = false; } place.root.visible = true; } for (const c of [nature.blades, nature.tufts, nature.herbs]) c.clear(); nature.shade.stale = true;
  }
  /** How big the trees are, how many stand, and where none can be because something else is there. */
  plant(grow, keep, clear) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), none = new THREE.Matrix4().makeScale(0, 0, 0), pool = this.pools.instanceMatrix, free = (x, z) => !clear.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < r * r);
    for (const s of this.spots) { s.y = this.map.terrain(s.x, s.z) - .1; s.item.y = s.y; this.poolHome[s.n * 16 + 13] = this.map.height(s.x, s.z) + .07; s.here = !(s.gone && this.era === 'now') && ((s.n * 7919) % 1000) / 1000 < keep && free(s.x, s.z); Object.assign(s.solid, { off: !s.here, r: (s.kind === 3 ? .22 : .27) * s.s * grow, top: s.y + (s.kind === 3 ? 11 : 9) * s.s * grow, crown: (s.kind === 3 ? 1 : 2) * s.s * grow }); for (let k = 0; k < 16; k++) pool.array[s.n * 16 + k] = this.poolHome[s.n * 16 + k] * (k < 12 ? (s.here ? grow : 0) : 1); } pool.needsUpdate = true;
    for (const set of this.bushes) { for (const i of set.items) { i.on = free(i.x, i.z) && !(this.map.wide && this.map.land.distance(i.x, i.z) < 7.6); i.y = this.map.terrain(i.x, i.z) - .03; } this.nature.land.redo(set); }
    for (const s of this.spots) { s.item.on = s.here; s.item.k = grow; } for (const set of this.treeSets) this.nature.land.redo(set); this.nature.shade.stale = true;
  }
  /** n: 0 by day, 1 by night. */
  /** moon: how bright the night is, 1 normally. During a battle there is a full moon, so that opponents can be seen. */
  daylight(stage, n) {
    const moon = this.moon ?? 1;
    const l = (a, b) => mix(a, b, n), c = (o, a, b) => o.setRGB(l(a[0], b[0]), l(a[1], b[1]), l(a[2], b[2])); this.sky.material.uniforms.night.value = n;
    c(stage.keyLight.color, [1, .94, .84], [.52, .66, 1]); stage.keyLight.intensity = l(3.3, .42 * moon); c(stage.fillLight.color, [.86, .92, 1], [.55, .68, 1]); c(stage.fillLight.groundColor, [.40, .39, .34], [.10, .11, .13]); stage.fillLight.intensity = l(.62, .26 * moon);
    stage.scene.environmentIntensity = l(.86, .08 * moon); stage.renderer.toneMappingExposure = l(1, 1.2); c(this.fog.color, this.mood.sky[0], [.014, .021, .038]); this.fog.density = l(this.mood.fog, .0024); this.eras.get(this.era)?.night(n); this.nature.night(n); this.country?.night(n); this.shade.opacity = l(1, .2); this.lampPool.opacity = n; this.lampPools.visible = n > .02 && this.lit !== false; c(this.lampFace.color, [.70, .70, .66], [1, .93, .80]);
  }
  /** Whose hologram stands in the future. */
  person(avatar) { this.who = avatar; for (const e of this.eras.values()) e.be(avatar); }
  update(dt, cars, time, camera) { if (!this.instead) { this.mud.update(Math.min(dt, .1), camera); this.country.update(Math.min(dt, .1), camera); this.spray.update(Math.min(dt, .05)); this.splash.update(Math.min(dt, .05)); } if (camera) this.sift(camera.position); AIR.uTime.value = time; this.sky.material.uniforms.time.value = time; this.ripple.offset.set(time * .006, time * .0035); this.eras.get(this.era)?.update(Math.min(dt, .1), camera); if (!this.instead) cars.forEach((car, i) => this.knock(i ? 0 : dt, car)); }
  knock(dt, car) {
    if (car.lift > 1.1) car = { ...car, x: 1e5, spec: car.spec, speed: 0 }; const s = Math.sin(car.yaw), c = Math.cos(car.yaw), v = car.speed;
    for (const set of this.props) {
      if (!set.mesh.visible) continue;
      let changed = false;
      set.items.forEach((o, i) => {
        const dx = o.p.x - car.x, dz = o.p.z - car.z;
        if (dx * dx + dz * dz < 12) {
          const a = dx * s + dz * c, l = dx * c - dz * s, A = car.spec.half[1] - .04 + set.radius, L = car.spec.half[0] - .03 + set.radius;
          if (Math.abs(a) < A && Math.abs(l) < L && o.p.y - this.map.height(o.p.x, o.p.z) < 1) {
            const out = L - Math.abs(l) < A - Math.abs(a), n = out ? V(Math.sign(l) * c, 0, -Math.sign(l) * s) : V(Math.sign(a) * s, 0, Math.sign(a) * c), push = Math.max(.6, (car.vx * n.x + car.vz * n.z) * 1.15);
            o.p.addScaledVector(n, out ? L - Math.abs(l) : A - Math.abs(a)); o.v.addScaledVector(n, Math.max(0, push - o.v.dot(n))).add(V(0, Math.min(4.5, .5 + v * .16), 0)); o.w.set(n.z, (Math.random() - .5) * .6, -n.x).multiplyScalar(2 + v * .55); o.moving = o.down = true;
          }
        }
        if (!o.moving || !dt) return;
        changed = true; o.v.y -= 9.8 * dt; o.p.addScaledVector(o.v, dt);
        const floor = this.map.height(o.p.x, o.p.z) - set.middle + set.radius + .02 + (set.middle - set.radius) * Math.max(0, V(0, 1, 0).applyQuaternion(o.q).y) ** 2;
        if (o.p.y < floor) { o.p.y = floor; if (o.v.y < 0) o.v.y *= -.32; const f = Math.exp(-dt * 3.4); o.v.x *= f; o.v.z *= f; o.w.multiplyScalar(f); const up = V(0, 1, 0).applyQuaternion(o.q); o.w.addScaledVector(up.clone().cross(V(up.x, 0, up.z).normalize()), dt * 9 * Math.abs(up.y)); if (o.v.lengthSq() < .02 && o.w.lengthSq() < .05 && Math.abs(up.y) < .25) o.moving = false; }
        const spin = o.w.length(); if (spin > 1e-4) o.q.premultiply(new THREE.Quaternion().setFromAxisAngle(o.w.clone().divideScalar(spin), spin * dt)).normalize();
        this.place(set, o, i);
      });
      if (changed) for (const m of set.mesh.children) m.instanceMatrix.needsUpdate = true;
    }
  }
}
export { START };
