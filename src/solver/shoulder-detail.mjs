import * as THREE from 'three';
import {approach,clamp,swingQuat} from '../math.js';
const SIDES=['left','right'], ID=new THREE.Quaternion();
const mid=(a,b)=>a.clone().lerp(b,.5);
const UP=new THREE.Vector3(0,1,0);
const valid=(p)=>p?.isVector3&&p.toArray().every(Number.isFinite);

// Relative skeleton frame strips camera/body translation, body heading and
// most torso lean before shoulder measurements. Seated fallback uses ears.
export function shoulderSample(track,now){
  const p=track?.pose,w=p?.world,v=p?.vis;
  if(!w||!v||now-p.seen>.20||now<p.seen-.03)return null;
  const visible=(a,b,n)=>v[a]>n&&v[b]>n&&valid(w[a])&&valid(w[b]);
  if(!visible(11,12,.54))return null;
  const hasHip=visible(23,24,.53),hasEars=visible(7,8,.62);
  if(!(hasHip||hasEars))return null;
  const i=hasHip?23:7,j=i+1;
  const across=w[i].clone().sub(w[j]), span=across.length();
  if(!(span>(hasHip?.13:.075)&&span<(hasHip?.55:.36)))return null;
  across.divideScalar(span);
  const origin=mid(w[i],w[j]), sh=mid(w[11],w[12]), gap=sh.distanceTo(origin);
  if(!(gap>(hasHip?.20:.085)&&gap<(hasHip?.8:.45)))return null;
  const upper=hasHip&&hasEars?mid(w[7],w[8]).lerp(sh,.13):sh;
  const ownUp=(hasHip?upper.clone().sub(origin):UP.clone()).projectOnPlane(across);
  if(ownUp.lengthSq()<.01)return null;
  ownUp.normalize();
  const front=new THREE.Vector3().crossVectors(across,ownUp).normalize();
  const scale=span*(hasHip?1:1.65);
  const confidence=clamp((Math.min(v[11],v[12],v[i],v[j])-.52)/.32,0,1)*(hasHip?1:.62);
  const read=n=>{const s=w[n].clone().sub(origin);return [s.dot(ownUp)/scale,s.dot(front)/scale];};
  return {mode:hasHip?'hips':'ears',left:read(11),right:read(12),confidence,seen:p.seen};
}

const validRef=(x)=>x&&SIDES.every(s=>Array.isArray(x[s])&&x[s].length===2&&x[s].every(Number.isFinite));
const dead=(x,d)=>Math.sign(x)*Math.max(0,Math.abs(x)-d);
export function shoulderCalibration(track,now){
  const s=shoulderSample(track,now);
  return s&&s.confidence>.45?{mode:s.mode,left:s.left,right:s.right}:null;
}

export class ShoulderDetail {
  constructor(){this.auto={};this.current={left:[0,0],right:[0,0]};this.calibration=undefined;}
  solve(avatar,Dtop,sample,enabled,calibration,dt){
    if(this.calibration!==calibration){this.auto={};this.calibration=calibration;}
    let ref=null;
    if(enabled&&sample){
      if(calibration?.mode===sample.mode&&validRef(calibration))ref=calibration;
      else{
        let a=this.auto[sample.mode];
        if(!a){
          a=this.auto[sample.mode]={first:sample.seen,last:sample.seen,frames:1,left:[...sample.left],right:[...sample.right]};
        }
        if(sample.seen>a.last&&sample.seen-a.first<=.32){
          a.last=sample.seen;a.frames++;
          for(const s of SIDES)for(let i=0;i<2;i++)a[s][i]+=(sample[s][i]-a[s][i])*.20;
        }
        if(sample.seen-a.first>.26&&a.frames>=3)ref=a;
        else if(sample.seen-a.first>.40){a.frames=3;ref=a;}
      }
    }
    const result={};
    for(const side of SIDES){
      const y=ref?clamp(dead(sample[side][0]-ref[side][0],.026)*1.74,-.20,.34)*sample.confidence:0;
      const z=ref?clamp(dead(sample[side][1]-ref[side][1],.033)*1.28,-.20,.29)*sample.confidence:0;
      const c=this.current[side];
      c[0]=approach(c[0],y,ref?10.5:8,dt);c[1]=approach(c[1],z,ref?10.5:8,dt);
      const shoulder=side+'Shoulder',arm=side+'UpperArm';
      if(!avatar.has(shoulder)||!avatar.has(arm))continue;
      const a=avatar.restPos(shoulder), b=avatar.restPos(arm);
      if(!valid(a)||!valid(b)||a.distanceToSquared(b)<.00016)continue;
      const source=b.clone().sub(a).normalize(), goal=source.clone().add(new THREE.Vector3(0,c[0],c[1])).normalize();
      const q=swingQuat(source,goal,ID.clone());
      result[shoulder]=Dtop.clone().multiply(q);
    }
    return result;
  }
}