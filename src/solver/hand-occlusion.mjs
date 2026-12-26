import * as THREE from 'three';
import { approach, clamp, slerpQ } from '../math.js';

export class HandVisibility {
  constructor(){ this.ready=false; this.weight=0;this.seen=false;this.since=-Infinity;this.lastGood=-Infinity; }
  window(period,misses) {
    return (misses??0)>=2 ? .14 : period ? clamp(period*1.7+.03,.16,.36) : .22;
  }
  update(valid, timestamp, now, dt, period, misses) {
    const hold=this.window(period,misses);
    // Render ticks must not turn an old/occluded detection into a fresh frame.
    if(valid && Number.isFinite(timestamp) && timestamp<=now+.025 && now-timestamp<=hold) {
      if(!this.seen || this.lastGood<timestamp-hold) this.since=timestamp;
      this.seen=true;this.lastGood=Math.max(timestamp,this.lastGood);
      // Accept a stable first observation, but require a brief run when a lost hand comes back.
      if(this.ready || timestamp-this.since>=.07 || now===timestamp && this.weight===0 && !this.hasSeen) this.ready=true;
      this.hasSeen=true;
    }
    if(now-this.lastGood>hold) { this.ready=false; this.seen=false; }
    this.weight=approach(this.weight,this.ready?1:0,this.ready?8:5.5,dt);
    return this.weight;
  }
}

// Conservative torso-volume check; allows a hand to reach across IN FRONT of chest.
// A heuristic safety bias, not mesh or clothing collision detection.
export function torsoRisk(world,vis,elbow,wrist) {
  if([11,12,23,24].some(i=>!(vis[i]>.55)||!world[i])) return 0;
  const center=world[11].clone().add(world[12]).multiplyScalar(.5);
  const hip=world[23].clone().add(world[24]).multiplyScalar(.5);
  const across=world[11].clone().sub(world[12]),up=center.clone().sub(hip),width=across.length(),length=up.length();
  if(!(width>.16 && length>.18))return 0;
  up.normalize();across.projectOnPlane(up).normalize();
  const depth=new THREE.Vector3().crossVectors(across,up).normalize();
  let risk=0;
  for(let i=1;i<=5;i++){
    const v=elbow.clone().lerp(wrist,i/5).sub(hip), y=v.dot(up);
    if(y<.055 || y>length*.86)continue;
    const radius=Math.hypot(v.dot(across)/(width*.42),v.dot(depth)/(width*.30));
    risk=Math.max(risk,clamp((1.05-radius)/.45,0,1));
  }
  return risk;
}

export function safeUpper(side,world,landmarks,top,idleDirection) {
  const sgn=side==='left'?1:-1;
  const seen=world[landmarks.elbow].clone().sub(world[landmarks.shoulder]);
  if(seen.lengthSq()<.001)return idleDirection.clone();
  seen.normalize().applyQuaternion(top.clone().invert());
  // Keep the missing hand's upper-arm target outside the body's side, not marching across it.
  seen.x=sgn*Math.max(.14,seen.x*sgn); seen.y=Math.min(-.16,seen.y);
  return seen.normalize().applyQuaternion(top).lerp(idleDirection,.3).normalize();
}
export const blendArms=(a,b,w)=>Object.fromEntries(['upper','lower','hand'].map(k=>[k,slerpQ(a[k],b[k],w)]));

/** Reconstruct a plausible forearm when the dedicated detector sees its wrist
 * but the pose solver's own wrist is unreliable (for example at the mouth). */
export function wristFromImage(track,L,image) {
  const pose=track.pose, elbow=pose?.img?.[L.elbow],w=track.imageSize?.w,h=track.imageSize?.h;
  if(!image||!elbow||!(w>0&&h>0)||[image.x,image.y,elbow.x,elbow.y].some(x=>!Number.isFinite(x)))return null;
  const P=pose.world,I=pose.img;
  const width=I[11].distanceTo(I[12]), world=P[11].distanceTo(P[12]);
  if(!(width>.065 && world>.17))return null;
  const upper=P[L.elbow].distanceTo(P[L.shoulder]);
  if(!(upper>.12&&upper<.55))return null;
  const length=clamp(upper*.88,.19,.36), mx=world/width;
  const d=new THREE.Vector3((image.x-elbow.x)*mx,(elbow.y-image.y)*mx*h/w,0);
  const planar=d.length(); if(planar>length*.97)d.multiplyScalar(length*.97/planar);
  const z=Math.sqrt(Math.max(0,length*length-d.lengthSq()));
  // Facing the webcam, a near-face reach should stay in front rather than cross the chest.
  d.z=z; if(track.bodyCorr)d.applyQuaternion(track.bodyCorr);
  return P[L.elbow].clone().add(d);
}

