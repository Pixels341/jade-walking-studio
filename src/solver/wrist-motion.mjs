import * as THREE from 'three';
import { alignQuat, axisAngle, clamp, palmNormal, signedAngle, swingQuat } from '../math.js';

const MCP=[5,9,13,17];

/** Wrist-to-knuckle grip axis and palm plane, independent of finger tip curl. */
export function detailedPalm(points,side) {
  const wr=points?.[0];
  if(!wr||!MCP.every(i=>points[i]&&[points[i].x,points[i].y,points[i].z].every(Number.isFinite))) return null;
  const to=MCP.map(i=>points[i].clone().sub(wr));
  const reach=to.reduce((v,d)=>v.add(d),new THREE.Vector3()).multiplyScalar(.25);
  const breadth=to[0].distanceTo(to[3]);
  const near=reach.length();
  const area=to[0].clone().cross(to[3]).length();
  if(!(near>.015&&near<.23&&breadth>.009&&breadth<.18&&area/(near*breadth)>.15)) return null;
  const normal=palmNormal(side,to[0],to[3]).projectOnPlane(reach.clone().normalize()).normalize();
  if(!(normal.lengthSq()>.9))return null;
  // Anchor lateral direction to the middle MCP so asymmetric knuckle spacing
  // does not bias a straight wrist; the centroid only stabilizes that anchor.
  const axis=to[1].clone().lerp(reach,.2).normalize();
  return {direction:axis,normal:normal.projectOnPlane(axis).normalize()};
}

/** What the wrist and the forearm would have to do for this hand: roll of the forearm, bend towards the palm, tilt to the side. Not limited. */
export function wristAngles(rest,f,elbowRotation,direction,normal){
  const base=rest.palm0.clone().applyQuaternion(elbowRotation).projectOnPlane(f).normalize(),d=direction.clone().normalize();
  const flat=normal.clone().projectOnPlane(d).normalize().applyQuaternion(swingQuat(d,f)).projectOnPlane(f).normalize();
  const roll=signedAngle(base,flat,f),p=base.applyQuaternion(axisAngle(f,roll)),side=new THREE.Vector3().crossVectors(f,p).normalize();
  const depth=d.dot(f),up=d.dot(p);
  return {roll,bend:Math.atan2(up,Math.max(.025,depth)),tilt:Math.atan2(d.dot(side),Math.hypot(depth,up))};
}

/** Split wrist hinge bend, radial deviation and roll rather than clipping one combined quaternion. */
export function solveWrist(rest, forearm, elbowRotation, direction, measuredNormal, trust, most = null) {
  trust=clamp(trust,0,1);
  const f=forearm.clone().normalize();
  if(!(f.lengthSq()>.9))return {lower:elbowRotation,hand:elbowRotation.clone()};
  const d=direction.clone().normalize();
  const usable=d.lengthSq()>.9&&f.dot(d)>-.5;
  const wanted=usable?d:f;
  const base=rest.palm0.clone().applyQuaternion(elbowRotation).projectOnPlane(f).normalize();
  const plane=measuredNormal.clone().projectOnPlane(wanted).normalize();
  // Undo the hinge motion first. Otherwise its pitch gets mistaken for twist.
  const unbent=plane.applyQuaternion(swingQuat(wanted,f)).projectOnPlane(f).normalize();
  const roll=base.lengthSq()>.9&&unbent.lengthSq()>.9
    ?clamp(signedAngle(base,unbent,f)*trust,-(most?.roll??1.75),most?.roll??1.75):0;
  const p=base.clone().applyQuaternion(axisAngle(f,roll));
  if(!(p.lengthSq()>.9))return {lower:elbowRotation,hand:elbowRotation.clone()};
  const side=new THREE.Vector3().crossVectors(f,p).normalize();
  const forward=Math.max(.025,wanted.dot(f));
  // A clearly measured palm viewed front-on can be almost perpendicular to
  // the user's forearm. A conservative range still applies to coarse guesses.
  const measured = clamp((trust-.55)/.4,0,1);
  const depth=wanted.dot(f), hingeHeight=wanted.dot(p), lateral=wanted.dot(side);
  const bend=clamp(Math.atan2(hingeHeight,Math.max(.025,depth))*trust,-(most?.back??1.30+.235*measured),most?.bend??1.20+.335*measured);
  const deviation=clamp(Math.atan2(lateral,Math.hypot(depth,hingeHeight))*trust,-(most?.tilt??.52),most?.tilt??.52);
  const h=f.clone().multiplyScalar(Math.cos(bend)*Math.cos(deviation))
    .addScaledVector(p,Math.sin(bend)*Math.cos(deviation)).addScaledVector(side,Math.sin(deviation)).normalize();
  const n=p.applyQuaternion(swingQuat(f,h)).normalize();
  const lower=elbowRotation.clone().premultiply(axisAngle(f,roll*.76));
  return {lower,hand:alignQuat(rest.hand0,rest.palm0,h,n)};
}

