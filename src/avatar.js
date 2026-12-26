import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { sturdy } from './sturdy.js';
import { look, ownColour } from './look.js';
import { keepOut } from './hull.js';
import { fitPose, restLimbs } from './anatomy.mjs';
import { Limbs } from './limbs.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { IDENTITY, damp } from './math.js';
import { ARKIT_NAMES } from './solver/face.js';

const SIDES = ['left', 'right'];
const FINGER_BONES = [
  'ThumbMetacarpal', 'ThumbProximal', 'ThumbDistal',
  'IndexProximal', 'IndexIntermediate', 'IndexDistal',
  'MiddleProximal', 'MiddleIntermediate', 'MiddleDistal',
  'RingProximal', 'RingIntermediate', 'RingDistal',
  'LittleProximal', 'LittleIntermediate', 'LittleDistal',
];
export const POSED_BONES = [
  'hips', 'spine', 'chest', 'upperChest', 'neck', 'head',
  ...SIDES.flatMap((s) => [
    `${s}Shoulder`, `${s}UpperArm`, `${s}LowerArm`, `${s}Hand`,
    `${s}UpperLeg`, `${s}LowerLeg`, `${s}Foot`, `${s}Toes`,
    ...FINGER_BONES.map((f) => `${s}${f}`),
  ]),
];

export async function loadVRM(buffer) {
  const loader = sturdy(new GLTFLoader());
  loader.register((parser) => new VRMLoaderPlugin(parser));
  const gltf = await loader.parseAsync(buffer, '');
  const vrm = gltf.userData.vrm;
  if (!vrm) throw new Error('This file is not a VRM model (no VRM data found).');
  if (!vrm.humanoid) throw new Error('This VRM has no humanoid skeleton.');
  VRMUtils.removeUnnecessaryVertices(gltf.scene);
  VRMUtils.combineSkeletons(gltf.scene);
  VRMUtils.rotateVRM0(vrm);
  // Jade's own clothes: the inside of a sleeve, collar or cuff is in shade, never lit like the outside.
  const materials = new Set();
  vrm.scene.traverse((o) => { for (const m of [].concat(o.material ?? [])) materials.add(m); });
  if ([...materials].some((m) => m.name === 'Jade sleeve cloth')) for (const m of materials) if (!m.name.startsWith('Jade') && m.side === THREE.DoubleSide && m.isMeshStandardMaterial) {
    m.onBeforeCompile = (shader) => { if (m.map) ownColour(shader); shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', 'if (!gl_FrontFacing) outgoingLight *= .5;\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = () => 'jade-inside' + !!m.map;
  }
  look(materials); vrm.hull = await keepOut(gltf, vrm);
  vrm.scene.traverse((o) => {
    o.frustumCulled = false;
  });
  const limbs = vrm.limbs = Limbs.of(vrm);
  // seen from the side, a picture is read from a smaller copy in which neighbouring pieces run together: light flecks along the seams of the clothes
  vrm.scene.traverse((o) => { for (const m of o.material ? [].concat(o.material) : []) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) if (m[k] && m[k].anisotropy < 8) { m[k].anisotropy = 8; m[k].needsUpdate = true; } });
  if (limbs) { const update = vrm.update; vrm.update = function (dt) { update.call(this, dt); limbs.update(); }; }
  return vrm;
}

/**
 * Wraps a loaded VRM: collects its rest pose and applies solved poses.
 *
 * Poses arrive as world-space "deltas" per bone: the rotation that takes the
 * bone from its T-pose orientation to the tracked orientation, in a frame
 * where the avatar faces +Z. Working this way keeps the solver independent of
 * VRM 0.x / 1.0 bone-axis conventions.
 */
/** The space a person takes up, from a few thousand points of every part: all points of all strands of hair would take seconds. Each part also learns its own size, which three.js would otherwise work out the slow way. */
function sized(scene) {
  const all = new THREE.Box3(), p = new THREE.Vector3(); scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    const a = o.isMesh && o.geometry.attributes.position; if (!a) return; const box = new THREE.Box3(), step = Math.max(1, Math.floor(a.count / 4000)); for (let i = 0; i < a.count; i += step) box.expandByPoint(o.getVertexPosition(i, p));
    if (o.isSkinnedMesh) { o.boundingBox = box.clone().expandByScalar(.03); o.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); o.boundingSphere.radius += .05; } all.union(box.applyMatrix4(o.matrixWorld));
  }); return all;
}

export class Avatar {
  constructor(vrm, name) {
    this.vrm = vrm;
    this.name = name;
    this.version = vrm.meta?.metaVersion === '0' ? 'VRM 0.x' : 'VRM 1.0';
    this.title = vrm.meta?.name || vrm.meta?.title || name;

    const humanoid = vrm.humanoid;
    humanoid.resetNormalizedPose();
    vrm.scene.updateMatrixWorld(true);

    // Make sure the model faces +Z (towards the default camera).
    const l = humanoid.getNormalizedBoneNode('leftUpperArm');
    const r = humanoid.getNormalizedBoneNode('rightUpperArm');
    if (l && r && l.getWorldPosition(new THREE.Vector3()).x < r.getWorldPosition(new THREE.Vector3()).x) {
      vrm.scene.rotation.y += Math.PI;
      vrm.scene.updateMatrixWorld(true);
    }

    const hipsNode = humanoid.getNormalizedBoneNode('hips');
    this.restRot = hipsNode.getWorldQuaternion(new THREE.Quaternion()); // world rotation of every normalized bone at rest
    this.restRotInv = this.restRot.clone().invert();

    // where the joints of the model itself are while it stands as it was modelled: a hairstyle is put on there (hair/wear.js)
    this.raw = {}; this.rest = {}; for (const n of ['head', 'neck', 'upperChest', 'chest', 'spine', 'hips', 'leftUpperArm', 'rightUpperArm', 'leftLowerArm', 'rightLowerArm', 'leftHand', 'rightHand']) { const b = humanoid.getRawBoneNode(n); if (b) { this.raw[n] = b; this.rest[n] = b.matrixWorld.clone(); } }
    this.joints = Object.fromEntries(Object.keys(humanoid.humanBones).map((n) => [n, humanoid.getRawBoneNode(n)]).filter(([, b]) => b));   // all of them, for the cloth (outfit/fabric.js)
    // Collect bones, rest positions and the humanoid parent of each bone.
    this.bones = new Map();
    const nodeToName = new Map();
    for (const name of POSED_BONES) {
      const node = humanoid.getNormalizedBoneNode(name);
      if (!node) continue;
      nodeToName.set(node, name);
      this.bones.set(name, {
        name,
        node,
        parent: null,
        depth: 0,
        restLocalPos: node.position.clone(),
        restWorldPos: node.getWorldPosition(new THREE.Vector3()),
        target: new THREE.Quaternion(),
        world: new THREE.Quaternion(),
      });
    }
    for (const bone of this.bones.values()) {
      let p = bone.node.parent;
      let depth = 0;
      while (p) {
        depth++;
        if (nodeToName.has(p) && !bone.parent) bone.parent = nodeToName.get(p);
        p = p.parent;
      }
      bone.depth = depth;
    }
    this.order = [...this.bones.values()].sort((a, b) => a.depth - b.depth);

    this.hipsOffset = new THREE.Vector3();
    this.hipsTargetOffset = new THREE.Vector3();

    const head = this.restPos('head');
    this.headHeight = head ? head.y : 1.4;
    const box = sized(vrm.scene);
    this.height = Math.max(0.5, box.max.y - Math.min(0, box.min.y));

    // Expressions
    const em = vrm.expressionManager;
    this.expressionNames = new Set(em ? em.expressions.map((e) => e.expressionName) : []);
    this.exprCurrent = new Map();
    this.exprTarget = new Map();
    this.perfectSync = this._findPerfectSync();
  }

  has(name) {
    return this.bones.has(name);
  }

  /** Rest (T-pose) world position of a bone, or null. Do not mutate. */
  restPos(name) {
    return this.bones.get(name)?.restWorldPos ?? null;
  }

  hasExpression(name) {
    return this.expressionNames.has(name);
  }

  _findPerfectSync() {
    const byKey = new Map();
    for (const n of this.expressionNames) byKey.set(n.toLowerCase().replace(/[^a-z]/g, ''), n);
    const map = {};
    let count = 0;
    for (const ark of ARKIT_NAMES) {
      const hit = byKey.get(ark.toLowerCase());
      if (hit) {
        map[ark] = hit;
        count++;
      }
    }
    return count >= 20 ? map : null;
  }

  /**
   * Sets the pose targets.
   * @param {Record<string, THREE.Quaternion>} deltas world-space rotation deltas per bone
   * @param {THREE.Vector3} hipsOffset world-space translation of the hips
   */
  setPose(deltas, hipsOffset) {
    fitPose(this.limbRest ??= restLimbs(this), deltas);
    const tmp = new THREE.Quaternion();
    for (const bone of this.order) {
      const parentWorld = bone.parent ? this.bones.get(bone.parent).world : IDENTITY;
      bone.world.copy(deltas[bone.name] ?? parentWorld);
      // local = R⁻¹ · D_parent⁻¹ · D_bone · R   (R = rest world rotation)
      tmp.copy(parentWorld).invert().multiply(bone.world);
      bone.target.copy(this.restRotInv).multiply(tmp).multiply(this.restRot);
    }
    if (hipsOffset) this.hipsTargetOffset.copy(hipsOffset);
  }

  setExpressions(values) {
    this.exprTarget = values;
  }

  resetPose() {
    for (const bone of this.order) {
      bone.target.identity();
      bone.world.identity();
      bone.node.quaternion.identity();
    }
    this.hipsTargetOffset.set(0, 0, 0);
    this.hipsOffset.set(0, 0, 0);
  }

  /** Eases bones and expressions toward their targets and updates the VRM. */
  update(dt, responsiveness, look) {
    const a = damp(responsiveness, dt);
    for (const bone of this.order) bone.node.quaternion.slerp(bone.target, a);

    const hips = this.bones.get('hips');
    if (hips) {
      this.hipsOffset.lerp(this.hipsTargetOffset, damp(responsiveness * 0.7, dt));
      const local = this.hipsOffset.clone().applyQuaternion(this.restRotInv);
      hips.node.position.copy(hips.restLocalPos).add(local);
    }

    const em = this.vrm.expressionManager;
    if (em) {
      const ea = damp(30, dt);
      for (const name of this.expressionNames) {
        const target = this.exprTarget.get?.(name) ?? 0;
        const cur = this.exprCurrent.get(name) ?? 0;
        const next = cur + (target - cur) * ea;
        if (next !== cur || target !== 0) {
          this.exprCurrent.set(name, next);
          em.setValue(name, next);
        }
      }
    }

    if (this.vrm.lookAt && look) {
      this.vrm.lookAt.target = null;
      this.vrm.lookAt.yaw += (look.yaw - this.vrm.lookAt.yaw) * damp(25, dt);
      this.vrm.lookAt.pitch += (look.pitch - this.vrm.lookAt.pitch) * damp(25, dt);
    }

    this.vrm.update(dt);
  }

  dispose() {
    this.vrm.scene.removeFromParent();
    VRMUtils.deepDispose(this.vrm.scene);
  }
}
