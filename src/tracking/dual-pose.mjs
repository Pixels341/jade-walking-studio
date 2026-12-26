
import * as T from 'three';
const CORE=[11,12,23,24], CHECK=[11,12,13,14,23,24,25,26,27,28], BODY=Array.from({length:22},(_,i)=>i+11);
const RECENT_MS=370, MAX_GAP=105, CALIB_WINDOW=1150;
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a));
const avg=(a,b)=>a.clone().lerp(b,.5);
const v=(p)=>p&&[p.x,p.y,p.z].every(Number.isFinite)?new T.Vector3(p.x,p.y,p.z):null;
const confidence=(p,i)=>clamp(p?.landmarks?.[i]?.visibility??p?.world?.[i]?.visibility??0,0,1);
const position=(p,i)=>v(p?.world?.[i]);
const candidate=(p,i,min)=>confidence(p,i)>=min?position(p,i):null;
const median=(x)=>{const a=[...x].sort((p,q)=>p-q);return (a[(a.length-1)>>1]+a[a.length>>1])*.5;};
const sample=(raw,receivedMs)=>{
 if(!raw?.pose?.world||!raw.pose.landmarks)return null;
 const stamp=raw.capturedAt??raw.ts??receivedMs;
 if(!Number.isFinite(stamp)||!Number.isFinite(receivedMs)||stamp>receivedMs+24||receivedMs-stamp>1000)return null;
 return {raw,stamp,receivedMs};
};

function frame(p){
 const xyz=CORE.map(i=>candidate(p,i,.65));if(!xyz.every(Boolean))return null;
 const [sl,sr,hl,hr]=xyz, hip=avg(hl,hr), sh=avg(sl,sr);
 const u=sh.clone().sub(hip),across=hl.clone().sub(hr),shoulders=sl.clone().sub(sr);
 const lengths=[u.length(),across.length(),shoulders.length()];
 if(!(lengths[0]>.20&&lengths[0]<.82&&lengths[1]>.10&&lengths[1]<.55&&lengths[2]>.15&&lengths[2]<.69))return null;
 const x=across.normalize();
 if(x.dot(shoulders.normalize())<.60)return null;
 const y=u.projectOnPlane(x).normalize();
 if(y.lengthSq()<.92)return null;
 const z=new T.Vector3().crossVectors(x,y).normalize();
 const orientation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
 return {hip,orientation,lengths};
}

/** Calibrate a rigid rotation and modest global scale from aligned anatomical
 * axes of the same person. Pose model's world coordinates are body-centered;
 * this is not metric camera-extrinsics calibration or 3D triangulation. */
export function pairedPoseAlignment(primary,secondary){
 const p=primary?.pose,s=secondary?.pose, a=frame(p),b=frame(s);
 if(!a||!b)return null;
 const q=a.orientation.clone().multiply(b.orientation.clone().invert());
 const ratios=a.lengths.map((x,i)=>x/b.lengths[i]);
 const scale=median(ratios);
 if(scale<.69||scale>1.43||ratios.some(x=>Math.abs(Math.log(x/scale))>.29))return null;
 const t=a.hip.clone().sub(b.hip.clone().applyQuaternion(q).multiplyScalar(scale));
 const errors=CHECK.map(i=>{
  const g=candidate(p,i,.67),h=candidate(s,i,.67);
  return g&&h? g.distanceTo(h.applyQuaternion(q).multiplyScalar(scale).add(t)):null;
 }).filter(x=>x!==null);
 if(errors.length<6||median(errors)>.085||errors.filter(x=>x>.19).length>errors.length*.29)return null;
 return {q,scale,t,error:median(errors)};
}

export class DualPoseFusion{
 constructor(){this.clear();}
 clear(){this.primary=[];this.secondary=[];this.calibration=null;this.lastCount=0;}
 clearCalibration(){this.calibration=null;this.lastCount=0;}
 _record(list,raw,received){
   const m=sample(raw,received);if(!m)return null;
   const last=list.at(-1);if(last&&m.stamp<=last.stamp+.2)return last.stamp===m.stamp?last:null;
   list.push(m);while(list.length>26||list[0].stamp<m.stamp-1900)list.shift();
   return m;
 }
 updatePrimary(raw,receivedMs){return this._record(this.primary,raw,receivedMs);}
 updateSecondary(raw,receivedMs){return this._record(this.secondary,raw,receivedMs);}
 calibratePair(primary,secondary){
   const alignment=pairedPoseAlignment(primary,secondary);if(!alignment)return {ok:false,reason:'Both cameras need a stable view of the same shoulders, hips and legs.'};
   this.calibration=alignment;
   return {ok:true,frames:1,error:alignment.error};
 }
 calibrate(nowMs){
   if(!Number.isFinite(nowMs))nowMs=Math.max(this.primary.at(-1)?.receivedMs??0,this.secondary.at(-1)?.receivedMs??0);
   const used=new Set(), fits=[];
   for(const a of [...this.primary].reverse()){
     if(nowMs-a.receivedMs>CALIB_WINDOW)break;
     let b=null,gap=MAX_GAP;
     for(const s of this.secondary){
       const d=Math.abs(s.stamp-a.stamp);
       if(!used.has(s)&&nowMs-s.receivedMs<=CALIB_WINDOW&&d<gap){gap=d;b=s;}
     }
     if(!b)continue;
     used.add(b);
     const k=pairedPoseAlignment(a.raw,b.raw);
     if(k)fits.push(k);
   }
   if(fits.length<3)return {ok:false,reason:'Need three recent paired poses. Stand still with shoulders, hips, knees, and ankles visible to both cameras, then try again.'};
   const best=fits.reduce((a,b)=>fits.reduce((s,x)=>s+x.q.angleTo(a.q),0)<=fits.reduce((s,x)=>s+x.q.angleTo(b.q),0)?a:b);
   const cluster=fits.filter(a=>a.q.angleTo(best.q)<.25&&Math.abs(Math.log(a.scale/best.scale))<.13);
   if(cluster.length<3||cluster.length<fits.length*.66)return {ok:false,reason:'Camera angles didn’t agree. Stay still where both cameras can see the same pose and retry.'};
   const scale=median(cluster.map(x=>x.scale));
   this.calibration={q:best.q.clone(),scale,t:new T.Vector3(...[0,1,2].map(i=>median(cluster.map(x=>x.t.getComponent(i))))),error:median(cluster.map(x=>x.error))};
   return {ok:true,frames:cluster.length,error:this.calibration.error};
 }
 fuse(primary,receivedMs){
   this.lastCount=0;
   const one=sample(primary,receivedMs);
   if(!one||!this.calibration||receivedMs-one.stamp>RECENT_MS)return primary;
   let two=null,best=MAX_GAP;
   for(const c of this.secondary){
     const delta=Math.abs(c.stamp-one.stamp);
     if(delta<best&&receivedMs-c.stamp<=RECENT_MS&&c.receivedMs<=receivedMs+1){two=c;best=delta;}
   }
   if(!two)return primary;
   const a=primary.pose,b=two.raw.pose,{q,scale,t}=this.calibration;
   const mapPoint=x=>x.applyQuaternion(q).multiplyScalar(scale).add(t);
   // Two shared anchors minimum. Reject different people, shifted cameras,
   // or widely divergent angle estimates rather than trusting stale alignment.
   const common=CORE.map(i=>{
     const p=candidate(a,i,.67),s=candidate(b,i,.67);
     return p&&s?p.sub(mapPoint(s)):null;
   }).filter(Boolean);
   if(common.length<2)return primary;
   const offset=new T.Vector3(...[0,1,2].map(i=>median(common.map(x=>x.getComponent(i)))));
   if(offset.length()>.19||common.some(x=>x.distanceTo(offset)>.16))return primary;
   const world=[...a.world],landmarks=[...a.landmarks],secondary=new Array(33).fill(false);
   for(const i of BODY){
     const c1=confidence(a,i),c2=confidence(b,i), src=position(b,i);
     if(c1>.57||c2<.72||c2-c1<.20||!src||!landmarks[i])continue;
     const aligned=mapPoint(src).add(offset);
     if(aligned.length()>2.1)continue;
     const cur=position(a,i), w=cur?clamp((.59-c1)/.31,0,1):1;
     if(w<.18)continue;
     const merged=w>=.98||!cur?aligned:cur.lerp(aligned,w);
     const visibility=Math.max(c1, Math.min(.91,c2*.91));
     world[i]={...world[i],x:merged.x,y:merged.y,z:merged.z,visibility};
     landmarks[i]={...landmarks[i],visibility};
     secondary[i]=true;this.lastCount++;
   }
   return this.lastCount?{...primary,primaryPose:a,pose:{...a,world,landmarks,secondary}}:primary;
 }
}
