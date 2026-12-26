import * as THREE from 'three';

// Use the actual deform joints, not webcam landmarks or the abstract IK targets.
export function rigTopology(root) {
  const found = new Set(), meshes = [];
  root?.traverse((obj) => {
    if (obj.isMesh) meshes.push(obj);
    if (obj.isSkinnedMesh) obj.skeleton?.bones.forEach((bone) => found.add(bone));
  });
  if (!found.size) root?.traverse((obj) => { if (obj.isBone) found.add(obj); });
  const bones = [...found], indices = new Map(bones.map((bone, i) => [bone, i]));
  const edges = [], roots = [];
  bones.forEach((bone, i) => {
    let parent = bone.parent;
    while (parent && !indices.has(parent)) parent = parent.parent;
    if (parent) edges.push([indices.get(parent), i]);
    else roots.push(i);
  });
  return { bones, edges, roots, meshes };
}

const JOINT = new THREE.Color('#b5f3fa');
const SPINE = new THREE.Color('#46def2');
const LEFT = new THREE.Color('#65f5aa');
const RIGHT = new THREE.Color('#caa0ff');
const GOLD = new THREE.Color('#ffd285');
const V = new THREE.Vector3();
function colorFor(bone) {
  const name = (bone.name || '').split(':').at(-1).toLowerCase();
  if (name.startsWith('left') || /(^|[_.-])l([_.-]|$)/.test(name)) return LEFT;
  if (name.startsWith('right') || /(^|[_.-])r([_.-]|$)/.test(name)) return RIGHT;
  return SPINE;
}
function buffer(count) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3)
    .setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  return geo;
}

export class RigOverlay {
  constructor(scene, dpr = 1) {
    this.scene = scene;
    this.dpr = dpr;
    this.group = new THREE.Group();
    this.group.name = 'Jade Rig X-Ray';
    this.group.visible = false;
    scene.add(this.group);
    this.source = null;
    this.topology = rigTopology(null);
    this.meshVisibility = new Map();
    this.enabled = false;
    this.skeletonOnly = false;
  }

  setSource(root) {
    this.showMesh(true);
    this.group.traverse((object) => {
      object.geometry?.dispose();
      object.material?.dispose();
    });
    this.group.clear();
    this.source = root;
    this.topology = rigTopology(root);
    const { bones, edges, roots } = this.topology;
    this.group.visible = false;
    if (!bones.length) return;

    const lines = buffer(edges.length * 2);
    const colors = lines.attributes.color;
    const points = buffer(bones.length), joints = points.attributes.color;
    const sizes = new Float32Array(bones.length);
    const rootsSet = new Set(roots);
    const keyJoint = /(?:Hips|Head|Foot|Hand)$/i;
    bones.forEach((bone, index) => {
      const rootBone = rootsSet.has(index);
      const c = rootBone ? GOLD : JOINT.clone().lerp(colorFor(bone), 0.45);
      joints.setXYZ(index, c.r, c.g, c.b);
      sizes[index] = (rootBone ? 11 : keyJoint.test(bone.name) ? 8 : 5.8) * this.dpr;
    });
    edges.forEach(([parent, child], index) => {
      const c = colorFor(bones[child]);
      colors.setXYZ(index * 2, c.r, c.g, c.b);
      colors.setXYZ(index * 2 + 1, c.r, c.g, c.b);
    });
    points.setAttribute('pointSize', new THREE.BufferAttribute(sizes, 1));
    this.lines = new THREE.LineSegments(lines, new THREE.LineBasicMaterial({
      vertexColors: true, depthTest: false, depthWrite: false, transparent: true,
      opacity: 0.93, toneMapped: false,
    }));
    this.joints = new THREE.Points(points, new THREE.ShaderMaterial({
      vertexColors: true, depthTest: false, depthWrite: false, transparent: true, toneMapped: false,
      vertexShader: [
        'attribute float pointSize;',
        'varying vec3 vJoint;',
        'void main() {',
        '  vJoint = color;',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '  gl_PointSize = pointSize;',
        '}',
      ].join('\n'),
      fragmentShader: [
        'varying vec3 vJoint;',
        'void main() {',
        '  float edge = length(gl_PointCoord - vec2(0.5));',
        '  float a = 1.0 - smoothstep(0.40, 0.5, edge);',
        '  vec3 c = mix(vJoint, vec3(0.012,0.024,0.037), smoothstep(0.27,0.41,edge));',
        '  gl_FragColor = vec4(c, a);',
        '  #include <colorspace_fragment>',
        '}',
      ].join('\n'),
    }));
    this.lines.renderOrder = 30;
    this.joints.renderOrder = 31;
    this.lines.frustumCulled = this.joints.frustumCulled = false;
    this.group.add(this.lines, this.joints);
    this.setVisible(this.enabled, this.skeletonOnly);
  }

  showMesh(show) {
    if (show) {
      for (const [mesh, visible] of this.meshVisibility) mesh.visible = visible;
      this.meshVisibility.clear();
    } else if (!this.meshVisibility.size) {
      for (const mesh of this.topology.meshes) {
        this.meshVisibility.set(mesh, mesh.visible);
        mesh.visible = false;
      }
    }
  }

  setVisible(enabled, skeletonOnly) {
    this.enabled = !!enabled || !!skeletonOnly;
    this.skeletonOnly = !!skeletonOnly;
    this.group.visible = this.enabled && this.topology.bones.length > 0;
    this.showMesh(!(this.group.visible && this.skeletonOnly));
  }

  update() {
    if (!this.group.visible) return;
    this.source.updateWorldMatrix(true, true);
    const { bones, edges } = this.topology;
    const joints = this.joints.geometry.attributes.position;
    const lines = this.lines.geometry.attributes.position;
    bones.forEach((bone, i) => {
      V.setFromMatrixPosition(bone.matrixWorld);
      joints.setXYZ(i, V.x, V.y, V.z);
    });
    edges.forEach(([p, k], i) => {
      lines.setXYZ(i * 2, joints.getX(p), joints.getY(p), joints.getZ(p));
      lines.setXYZ(i * 2 + 1, joints.getX(k), joints.getY(k), joints.getZ(k));
    });
    joints.needsUpdate = lines.needsUpdate = true;
  }
}
