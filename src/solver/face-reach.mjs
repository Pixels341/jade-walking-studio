
import * as THREE from 'three';
import {clamp} from '../math.js';
const ok=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const idx=[0,5,9,13,17];
const avg=(a,b)=>({x:(a.x+b.x)*.5,y:(a.y+b.y)*.5});

/** Same-camera-frame hand/face offset; pose contributes depth only in its
 * own world coordinates. Different detector Z origins cannot be subtracted. */
export function measureFaceReach(face,hand,pose,rawSide,mirror,aspect=1.333){
  const h=hand?.landmarks, P=pose?.landmarks, W=pose?.world, F=face?.landmarks;
  if(!h||!idx.every(i=>ok(h[i]))||!(aspect>.4&&aspect<3))return null;
  let center,width,height,confidence=1;
  if(F&&[10,152,234,454].every(i=>ok(F[i]))){
    const middle=avg(F[234],F[454]),v=avg(F[10],F[152]);
    center={x:middle.x*.6+v.x*.4,y:middle.y*.35+v.y*.65};
    width=Math.hypot((F[234].x-F[454].x)*aspect,F[234].y-F[454].y);
    height=Math.hypot((F[10].x-F[152].x)*aspect,F[10].y-F[152].y);
  }else if(P&&[0,7,8].every(i=>ok(P[i])&&(P[i].visibility??0)>.52)){
    center=avg(P[7],P[8]);center.x=center.x*.52+P[0].x*.48;
    center.y=center.y*.5+P[0].y*.5;
    width=Math.hypot((P[7].x-P[8].x)*aspect,P[7].y-P[8].y)*.96;
    height=width*1.33;confidence=.61;
  }else return null;
  if(!(width>.025&&width<.55&&height>width*.68&&height<width*2.1))return null;
  const palm=idx.reduce((p,i)=>({x:p.x+h[i].x/idx.length,y:p.y+h[i].y/idx.length}),{x:0,y:0});
  const size=Math.max(Math.hypot((h[5].x-h[17].x)*aspect,h[5].y-h[17].y),Math.hypot((h[0].x-h[9].x)*aspect,h[0].y-h[9].y));
  if(size<width*.12||size>width*1.72)return null;
  const radius=Math.hypot((palm.x-center.x)*aspect/width,(palm.y-center.y)/height);
  let strength=(1-ease((radius-.40)/.38))*confidence;
  if(strength<.03)return null;
  const wi=rawSide==='left'?15:16;
  const goodDepth= P&&W&&[wi,0].every(i=>ok(P[i])&&Number.isFinite(W[i]?.z)&&(P[i].visibility??0)>.48);
  let z=.11;
  if(goodDepth){
    const worldFront=W[0].z-W[wi].z;
    const match=Math.hypot((P[wi].x-h[0].x)*aspect,P[wi].y-h[0].y);
    // Contradictory depth is only trusted when pose and hand agree on which wrist.
    if(match < Math.max(size*.75,width*.28)){
      if(worldFront<-.14||worldFront>.55)return null;
      if(worldFront<-.03)strength*=1-ease((-worldFront-.03)/.11);
      z=clamp(.055+worldFront,.055,.28);
    }else strength*=.85;
  }else strength*=.80;
  if(strength<.03)return null;
  return {
    x:(h[0].x-center.x)*aspect/width*(mirror?-1:1),
    y:(center.y-h[0].y)/height,
    depth:z,
    confidence:strength,
  };
}

export class FaceReachBlend{
  constructor(){this.amount=0;this.coords=new THREE.Vector3();this.valid=false;}
  step(cue,dt){
    const exp=rate=>1-Math.exp(-clamp(dt,0,.095)*rate);
    if(cue){
      const next=new THREE.Vector3(cue.x,cue.y,cue.depth);
      if(!this.valid||this.amount<.015)this.coords.copy(next);
      else this.coords.lerp(next,exp(22));
      this.valid=true;
    }
    this.amount+=((cue?cue.confidence:0)-this.amount)*exp(cue?14:12);
    if(this.amount<.003){this.amount=0;this.valid=false;}
    return this.amount;
  }
}

/** Predict the normalized joint point from rest offsets and this frame's
 * parent world deltas. Common hips translation cancels in head/arm placement. */
function position(avatar,name,D,inherit){
  const bones=avatar.bones;
  const n=bones?.get(name);
  if(!n||!n.restWorldPos)return null;
  const up=n.parent?bones.get(n.parent):null;
  if(!up)return n.restWorldPos.clone();
  return position(avatar,up.name,D,inherit)?.add(n.restWorldPos.clone().sub(up.restWorldPos).applyQuaternion(inherit(up.name)));
}

/** Solve fixed-length upper arm/forearm toward the visible webcam location. */
export function solveReachLinks(shoulder,goal,elbowHint,lenA,lenB){
  const axis=goal.clone().sub(shoulder), distance=axis.length();
  if(!(distance>.015&&distance<lenA+lenB+.16))return null;
  const reach=clamp(distance,Math.abs(lenA-lenB)+.012,lenA+lenB-.014);
  axis.divideScalar(distance);
  const pole=elbowHint.clone().sub(shoulder).projectOnPlane(axis);
  if(pole.lengthSq()<.00045)pole.set(0,-1,0).projectOnPlane(axis);
  if(pole.lengthSq()<.00045)pole.set(0,0,-1).projectOnPlane(axis);
  if(pole.lengthSq()<.0001)return null;
  pole.normalize();
  const along=(lenA*lenA+reach*reach-lenB*lenB)/(2*reach);
  const away=Math.sqrt(Math.max(0,lenA*lenA-along*along));
  const elbow=shoulder.clone().addScaledVector(axis,along).addScaledVector(pole,away);
  const wrist=shoulder.clone().addScaledVector(axis,reach);
  return {elbow,wrist,u:elbow.clone().sub(shoulder).normalize(),f:wrist.clone().sub(elbow).normalize()};
}

const ID=new THREE.Quaternion();
export function retargetFaceArm(avatar,side,D,coords,amount,cameraCorr,u,f){
  if(amount<=0)return null;
  const bones=avatar.bones;
  const inherit=n=>D[n]??(bones.get(n)?.parent?inherit(bones.get(n).parent):ID);
  if(!bones?.has('head'))return null;
  const sh=position(avatar,side+'UpperArm',D,inherit),head=position(avatar,'head',D,inherit);
  const a=avatar.restPos(side+'UpperArm'),b=avatar.restPos(side+'LowerArm'),c=avatar.restPos(side+'Hand');
  if(!sh||!head||!a||!b||!c)return null;
  const lenA=a.distanceTo(b),lenB=b.distanceTo(c),h=clamp(avatar.height||1.7,1,2.25);
  if(!(lenA>.10&&lenA<.5&&lenB>.10&&lenB<.5))return null;
  // The stock rig's head bone is at the base of the head, not the center of the face.
  const pos=head.add(new THREE.Vector3(0,h*.037,h*.050).applyQuaternion(inherit('head')));
  const local=new THREE.Vector3(clamp(coords.x,-1.3,1.3)*h*.093,clamp(coords.y,-1.30,1.30)*h*.126,coords.z);
  if(cameraCorr)local.applyQuaternion(cameraCorr);
  const elbow=sh.clone().addScaledVector(u,lenA), original=elbow.clone().addScaledVector(f,lenB);
  const target=original.clone().lerp(pos.add(local),Math.min(.97,amount));
  return solveReachLinks(sh,target,elbow,lenA,lenB);
}
