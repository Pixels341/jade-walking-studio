// Independent calibrated translation. Leg IK remains responsible only for floor contact.
const bounded=(n,a,b)=>Math.min(b,Math.max(a,n));
const dims=(track)=>[track.imageSize?.w,track.imageSize?.h];
const VE=0.58;
function usable(track,i) {
  const p=track.pose?.img?.[i],v=track.pose?.vis?.[i];
  return v>=VE && p && Number.isFinite(p.x) && Number.isFinite(p.y)
    && p.x>.015 && p.x<.985 && p.y>.015 && p.y<.985;
}
const avg=(a,b)=>a.map((n,i)=>(n+b[i])/2);
function readScale(track,kind) {
  const [w,h]=dims(track), im=track.pose?.img;
  if (!(w>0 && h>0 && usable(track,11) && usable(track,12))) return null;
  // World coordinates from the raw camera, not the calibrated body orientation.
  const world=track.raw?.pose?.world;
  const ip=i=>[im[i].x,im[i].y];
  const wp=i=> {const v=world?.[i];return v&&[v.x,v.y,v.z].every(Number.isFinite)?[v.x,v.y,v.z]:null;};
  let a=ip(11), b=ip(12), aw=wp(11), bw=wp(12);
  const centerX=(a[0]+b[0])/2;
  if(kind==='torso') {
    if(!(usable(track,23)&&usable(track,24))) return null;
    a=avg(a,b); b=avg(ip(23),ip(24));
    const lw=wp(23),rw=wp(24);
    aw=aw&&bw?avg(aw,bw):null; bw=lw&&rw?avg(lw,rw):null;
  }
  const span=Math.hypot(a[0]-b[0],(a[1]-b[1])*h/w);
  if (!(span>.025 && span<.9)) return null;
  let projected=1;
  if (aw&&bw) {
    const [x,y,z]=aw.map((n,i)=>n-bw[i]);const length=Math.hypot(x,y,z);
    if(length>.075) {
      projected=Math.hypot(x,y)/length;
      if(projected<.60) return null;
    }
  }
  const scale=span/projected;
  return {scale,centerX};
}
export function captureRoomReference(track,now) {
  if(!track.active(track.pose,now)) return null;
  const shoulders=readScale(track,'shoulders'),torso=readScale(track,'torso');
  const [w,h]=dims(track);
  return shoulders?{version:1,x:shoulders.centerX,shoulder:shoulders.scale,
    torso:torso?.scale??null,aspect:w/h,mirror:!!track._mirror}:null;
}
const softGap=(n,g)=>Math.sign(n)*Math.max(0,Math.abs(n)-g);
export class RoomMotion {
  constructor(){this.reset();}
  reset(){this.x=0;this.z=0;this.lastGood=-Infinity;this.reference=null;}
  step(track, settings, now, dt) {
    const ref=settings.calibration?.room;
    const [w,h]=dims(track);
    if(!settings.moveInSpace || !settings.trackBody || ref?.version!==1 ||
      !(ref.shoulder>.025 && Number.isFinite(ref.x)) || ref.mirror!==!!track._mirror ||
      !(Math.abs(ref.aspect-(w/h))<.03)){
      this.reset();return this;
    }
    // A new calibration establishes a fresh origin and drops old motion state.
    if (this.reference!==ref) {this.reset(); this.reference=ref;}
    let wanted=null;
    if(track.active(track.pose,now)){
      const sh=readScale(track,'shoulders'), torso=readScale(track,'torso');
      if(sh) {
        const shoulderRatio=ref.shoulder/sh.scale;
        let ratio=shoulderRatio;
        if(ref.torso>.025&&torso) {
          const torsoRatio=ref.torso/torso.scale;
          // If a lean, occlusion or turn distorts one measure, favor the torso in
          // a frontal shot and constrain its influence to avoid abrupt jumps.
          const disagreement=Math.abs(torsoRatio-shoulderRatio);
          if(disagreement<.22) ratio=.62*torsoRatio+.38*shoulderRatio;
          else ratio=torsoRatio;
        }
        const neutralMeters=bounded(.39/(2*Math.tan(Math.PI/6)*ref.shoulder),.55,5);
        const currentMeters=neutralMeters*bounded(ratio,.45,2.35);
        // Moving nearer is +Z toward the tracker's default +Z camera.
        wanted={x:bounded(softGap((sh.centerX-ref.x)*currentMeters*1.15,.035),-1.65,1.65),
           z:bounded(softGap(neutralMeters-currentMeters,.045),-.1-1.35,.65)};
        this.lastGood=now;
      }
    }
    // Brief occlusion holds position; longer loss returns smoothly to neutral.
    if(!wanted && now-this.lastGood<.32) return this;
    wanted??={x:0,z:0};
    const fps=bounded(dt||0,0,.1), alpha=-Math.expm1(-fps/(now-this.lastGood>.32?.45:.17));
    this.x+=(wanted.x-this.x)*alpha;this.z+=(wanted.z-this.z)*alpha;
    return this;
  }
}

