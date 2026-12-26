import * as T from 'three';
import {clamp} from '../math.js';
const ID=new T.Quaternion();
const ok=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>.01&&p.y>.01&&p.x<.99&&p.y<.99;
const vec=p=>p?.isVector3&&p.toArray().every(Number.isFinite);
const mid=(a,b)=>a.clone().lerp(b,.5);

export function legScreenBasis(track){
 const P=track?.pose,w=P?.world,img=P?.img,vis=P?.vis;
 const aspect=track.imageSize?.w/track.imageSize?.h;
 if(!P?.hasImage||!w||!img||!vis||!(aspect>.45&&aspect<3.1))return null;
 const cc=track.bodyCorr??ID, inv=cc.clone().invert(), votes=[];
 const good=i=>!P.secondary?.[i]&&ok(img[i])&&vec(w[i])&&vis[i]>.55;
 const hit=(a,b,aw,bw)=>{
  const image=Math.hypot(a.x-b.x,(a.y-b.y)/aspect);
  const cam=aw.clone().sub(bw).applyQuaternion(inv), metric=Math.hypot(cam.x,cam.y);
  if(image>.055&&image<.8&&metric>.085&&metric<.80){
    const v=metric/image;if(v>.28&&v<5.8)votes.push(v);
  }
 };
 if([11,12].every(good))hit(img[11],img[12],w[11],w[12]);
 if([23,24].every(good))hit(img[23],img[24],w[23],w[24]);
 if([11,12,23,24].every(good))hit(mid(img[11],img[12]),mid(img[23],img[24]),mid(w[11],w[12]),mid(w[23],w[24]));
 votes.sort((a,b)=>a-b);
 const scale=votes.length?(votes.length===2?(votes[0]+votes[1])*.5:votes[votes.length>>1]):null;
 return {cc,inv,aspect,img,vis,scale,secondary:P.secondary};
}

/** Projected knee/ankle positions correct XY; the original 3D model supplies
 * only relative depth. Fixed rig lengths stay fixed. Low confidence or near-
 * overlapping screen dots leave the conservative world estimate alone. */
export function fitVisibleLeg(basis,fromIndex,toIndex,worldVector){
 const fallback=worldVector.clone().normalize();
 if(!basis||!vec(worldVector))return fallback;
 const {img,vis,aspect,inv,cc,scale,secondary}=basis, a=img[fromIndex],b=img[toIndex];
 if(secondary?.[fromIndex]||secondary?.[toIndex])return fallback;
 const conf=Math.min(vis[fromIndex]??0,vis[toIndex]??0);
 if(!(conf>.52)||!ok(a)||!ok(b))return fallback;
 const cam=worldVector.clone().applyQuaternion(inv);
 const measure=new T.Vector3(b.x-a.x,(a.y-b.y)/aspect,0), screenLen=measure.length(), worldLen=cam.length();
 if(!(screenLen>.022&&screenLen<.48&&worldLen>.11&&worldLen<.77))return fallback;
 const projected=Math.hypot(cam.x,cam.y);
 const metric=scale?clamp(screenLen*scale,worldLen*.15,worldLen*1.18):projected;
 if(metric<.04)return fallback;
 measure.multiplyScalar(metric/screenLen);
 measure.z=cam.z;
 const goal=measure.applyQuaternion(cc).normalize();
 const gain=clamp((conf-.5)/.27,0,1)*(scale?.83:.59);
 return fallback.lerp(goal,gain).normalize();
}
