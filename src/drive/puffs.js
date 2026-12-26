// Soft clouds of smoke: exhaust from the tailpipes, smoke from sliding tyres, dust off the road.
import * as THREE from 'three';

export class Puffs {
  constructor(count = 150) {
    this.n = count; this.next = 0; this.list = Array.from({ length: count }, () => ({ age: 1, life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), s0: 0, s1: 0, a: 0, c: 0 }));
    const g = new THREE.BufferGeometry(); this.pos = new THREE.BufferAttribute(new Float32Array(count * 3), 3); this.look = new THREE.BufferAttribute(new Float32Array(count * 3), 3); g.setAttribute('position', this.pos); g.setAttribute('look', this.look);
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { scale: { value: 800 }, light: { value: 1 } },
      vertexShader: 'attribute vec3 look;varying vec2 k;uniform float scale;void main(){vec4 m=modelViewMatrix*vec4(position,1.);k=look.yz;gl_Position=projectionMatrix*m;gl_PointSize=look.y>0.?min(look.x*scale/max(.2,-m.z),900.):0.;}',
      fragmentShader: `varying vec2 k;uniform float light;void main(){vec2 u=gl_PointCoord*2.-1.;float r=dot(u,u);if(r>1.)discard;float e=(1.-r)*(1.-r);vec3 c=mix(vec3(.80,.82,.85),vec3(.52,.45,.34),k.y)*light;gl_FragColor=vec4(c,k.x*e);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    })); this.points.frustumCulled = false; this.points.renderOrder = 5; this.points.name = 'Smoke';
  }
  add(p, v, life, s0, s1, a, dust = 0) { const o = this.list[this.next]; this.next = (this.next + 1) % this.n; o.p.copy(p); o.v.copy(v); Object.assign(o, { age: 0, life, s0, s1, a, c: dust }); }
  update(dt, camera, height, light) {
    const u = this.points.material.uniforms; u.scale.value = height / (2 * Math.tan(camera.fov * Math.PI / 360)); u.light.value = light;
    this.list.forEach((o, i) => { o.age += dt; const t = o.life ? o.age / o.life : 1; if (t >= 1) { this.look.setXYZ(i, 0, 0, 0); return; } o.v.multiplyScalar(Math.exp(-dt * 2.4)); o.v.y += dt * .35; o.p.addScaledVector(o.v, dt); this.pos.setXYZ(i, o.p.x, o.p.y, o.p.z); this.look.setXYZ(i, o.s0 + (o.s1 - o.s0) * Math.sqrt(t), o.a * Math.min(1, t * 9) * (1 - t) ** 1.4, o.c); });
    this.pos.needsUpdate = this.look.needsUpdate = true;
  }
}
