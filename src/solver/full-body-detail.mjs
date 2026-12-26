import * as T from 'three';
import {clamp,approach} from '../math.js';
const V=(p)=>p?.isVector3&&p.toArray().every(Number.isFinite);
const SIDES=['left','right'];
const native={left:[25,27,29,31],right:[26,28,30,32]};
const hip={left:23,right:24};
const other=s=>s==='left'?'right':'left';

function detect(pose,side,from,now,held){
 const {world:w,vis:v,img}=pose, k=native[from], h=hip[side];
 const on=(i)=>!pose.hasImage||!!pose.secondary?.[i]||img[i]&&img[i].x>.012&&img[i].x<.988&&img[i].y>.012&&img[i].y<.988;
 if(now-pose.seen>.24||now<pose.seen-.03||!on(k[0])||!on(k[1])||
   ![w[h],w[k[0]],w[k[1]]].every(V)||v[h]<.26||v[k[0]]<(held?.32:.43)||v[k[1]]<(held?.28:.40))return null;
 const thigh=w[h].distanceTo(w[k[0]]), shin=w[k[0]].distanceTo(w[k[1]]);
 if(!(thigh>.11&&thigh<.77&&shin>.11&&shin<.77&&thigh/shin>.45&&thigh/shin<2.23))return null;
 // Foot position is optional. Offscreen, occluded, or implausible toes/heels
 // never override a usable thigh/ankle chain with a guessed direction.
 const len=V(w[k[2]])&&V(w[k[3]])?w[k[2]].distanceTo(w[k[3]]):0;
 const foot=on(k[2])&&on(k[3])&&v[k[2]]>.57&&v[k[3]]>.57&&len>.06&&len<.33&&
   w[k[2]].distanceTo(w[k[1]])<.18&&w[k[3]].distanceTo(w[k[1]])<.32;
 const f=foot?w[k[3]].clone().sub(w[k[2]]):null;
 return {knee:w[k[0]],ankle:w[k[1]],foot:f,hipIndex:h,kneeIndex:k[0],ankleIndex:k[1],thighLength:thigh,shinLength:shin,confidence:Math.min(v[h],v[k[0]],v[k[1]])};
}
function local(c,pose,yaw){
 if(!c||!V(pose.world[23])||!V(pose.world[24]))return null;
 const origin=pose.world[23].clone().lerp(pose.world[24],.5), unyaw=yaw.clone().invert();
 return [c.knee,c.ankle].map(p=>p.clone().sub(origin).applyQuaternion(unyaw));
}
function jump(a,b){return a[0].distanceTo(b[0])*.68+a[1].distanceTo(b[1])*.32;}

export class RearLegEvidence{
 constructor(){
   this.held={left:false,right:false};this.last={left:null,right:null};
   this.swap=false;this.pending=0;this.lastSeen=-Infinity;this.lastYaw=null;this.lastMode=false;this.fresh={left:false,right:false};
 }
 frame(pose,heading,now){
  const rear=heading.rear||Math.abs(heading.turn.y)>.64;
  if(!rear&&this.lastMode){this.swap=false;this.pending=0;this.last={left:null,right:null};}
  this.lastMode=rear;
  const fresh=pose.seen>this.lastSeen+1e-6;
  const hAge=now-pose.seen;
  if(hAge>.30){this.last={left:null,right:null};this.held={left:false,right:false};this.pending=0;}
  const normal=Object.fromEntries(SIDES.map(s=>[s,detect(pose,s,s,now,this.held[s])]));
  const swapped=rear?Object.fromEntries(SIDES.map(s=>[s,detect(pose,s,other(s),now,this.held[s])])):null;
  let ambiguous=false;
  if(rear&&fresh){
    const previous=now-this.lastSeen<.28&&this.lastYaw&&heading.observedYaw.angleTo(this.lastYaw)<.65;
    const scores=[normal,swapped].map(src=>SIDES.reduce((cost,s)=>{
      const candidate=src?.[s], point=local(candidate,pose,heading.observedYaw), last=this.last[s];
      if(!point||!last||candidate.confidence<.58)return Infinity;
      return cost+jump(point,last);
    },0));
    const same=scores[this.swap?1:0], alternative=scores[this.swap?0:1];
    if(previous&&Number.isFinite(same)&&Number.isFinite(alternative)&&same-alternative>.21&&alternative<.24){
      this.pending++;
      if(this.pending>=2){this.swap=!this.swap;this.pending=0;}else ambiguous=true;
    }else this.pending=0;
  }
  if(!fresh&&this.pending===1)ambiguous=true;
  const active=this.swap&&rear?swapped:normal;
  if(fresh){
    this.lastSeen=pose.seen;this.lastYaw=heading.observedYaw.clone();
    if(!ambiguous){
      for(const side of SIDES){
        const point=local(active[side],pose,heading.observedYaw);
        this.held[side]=!!point;
        if(point)this.last[side]=point;
      }
    }
  }
  const out=ambiguous?{left:null,right:null}:active;
  this.fresh={left:!!out.left,right:!!out.right};
  return out;
 }
}

export class LegPoseHold {
 constructor(){this.q=null;this.last=-Infinity;this.w=0;this.foot=0;}
 select(q,observed,now,dt,enabled){
  if(enabled&&observed){this.q=q;this.last=now;}
  const hold=enabled&&now-this.last<.14;
  this.w=approach(this.w,hold?1:0,hold?9.2:7,dt);
  if(this.w<.003){this.w=0;this.q=null;}
  return this.q;
 }
}

export function lumbarDistribution(D,Dh,Dc,spine,detail){
 const w=spine.length===3?[.4,.75,1]:spine.length===2?[.5,1]:[1];
 if(!detail||spine.length<2){spine.forEach((b,i)=>D[b]=Dh.clone().slerp(Dc,w[i]));return;}
 const relative=Dh.clone().invert().multiply(Dc), e=new T.Euler().setFromQuaternion(relative,'YXZ');
 for(let i=0;i<spine.length;i++){
   if(i===spine.length-1){D[spine[i]]=Dc.clone();continue;}
   const stages=spine.length===3?[[.64,.31,.53],[.86,.68,.82]]:[[.72,.43,.62]];
   const [pitch,yaw,roll]=stages[i];
   const a=new T.Euler(clamp(e.x*pitch,-.57,.57),clamp(e.y*yaw,-.47,.47),clamp(e.z*roll,-.5,.5),'YXZ');
   D[spine[i]]=Dh.clone().multiply(new T.Quaternion().setFromEuler(a));
 }
}


function swaySample(track,now){
 const p=track.pose,w=p?.world,v=p?.vis;
 if(!p||now-p.seen>.20||now<p.seen-.025||![11,12,23,24,27,28].every(i=>(v[i]??0)>.55&&V(w[i])))return null;
 const hips=w[23].clone().lerp(w[24],.5), feet=w[27].clone().lerp(w[28],.5), chest=w[11].clone().lerp(w[12],.5);
 const x=w[23].clone().sub(w[24]).setY(0), width=x.length(), base=w[27].distanceTo(w[28]), length=hips.y-feet.y;
 const a=w[27].clone().sub(w[28]);
 if(!(width>.12&&width<.60&&base>.10&&base<.74&&length>.32&&length<1.16)||Math.abs(a.y)>.045)return null;
 x.divideScalar(width);
 return {feet:hips.clone().sub(feet).dot(x),torso:hips.clone().sub(chest).dot(x),seen:p.seen,confidence:clamp((Math.min(v[11],v[12],v[23],v[24],v[27],v[28])-.55)/.33,0,1)};
}
const swayRef=(r)=>r&&[r.feet,r.torso].every(x=>Number.isFinite(x)&&Math.abs(x)<.22);

export function capturePelvicSway(track,now){
 const r=swaySample(track,now);
 return r&&r.confidence>.50&&swayRef(r)?{feet:r.feet,torso:r.torso}:null;
}

export class PelvicSway {
 constructor(){this.ref=undefined;this.base=null;this.first=-Infinity;this.last=-Infinity;this.current=0;this.good=-Infinity;this.target=0;}
 step(track,heading,now,dt,enabled,calibrated){
  if(this.ref!==calibrated){this.ref=calibrated;this.base=swayRef(calibrated)?calibrated:null;this.first=-Infinity;this.last=-Infinity;this.good=-Infinity;this.target=0;}
  const cue=enabled?swaySample(track,now):null, explicit=swayRef(calibrated);
  if(cue){
    if(this.base===null){this.base={feet:cue.feet,torso:cue.torso};this.first=cue.seen;this.last=cue.seen;}
    if(!explicit&&cue.seen>this.last&&cue.seen-this.first<.24){
      this.last=cue.seen;this.base.feet+=(cue.feet-this.base.feet)*.23;this.base.torso+=(cue.torso-this.base.torso)*.23;
    }
    if(explicit||cue.seen-this.first>=.24){
      const feet=cue.feet-this.base.feet, torso=cue.torso-this.base.torso;
      // Both anchors must agree; a moving foot or a shoulder-only lean
      // can move one ratio without a genuine independent pelvis shift.
      const measured=feet*torso>0?Math.sign(feet)*Math.min(Math.abs(feet),Math.abs(torso)):0;
      this.target=clamp(Math.sign(measured)*Math.max(0,Math.abs(measured)-.017)*.90,-.105,.105)*cue.confidence;
      this.good=now;
    }
  }
  const fresh=enabled&&now-this.good<.17;
  this.current=approach(this.current,fresh?this.target:0,fresh?10:7,dt);
  return new T.Vector3(this.current,0,0).applyQuaternion(heading.turn);
 }
}