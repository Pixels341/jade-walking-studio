import * as THREE from 'three';
const TAU = Math.PI*2;
export const shortest = a => Math.atan2(Math.sin(a),Math.cos(a));
const usable = (a,b) => [a?.x,a?.y,a?.z,b?.x,b?.y,b?.z].every(Number.isFinite);
const max = (v,a,b) => Math.min(b,Math.max(a,v));
export const yawQuat = a => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),a%TAU);

function pair(world,vis,a,b, min){
  const x=world[a],y=world[b],confidence=Math.min(vis[a]??0,vis[b]??0);
  if(confidence<min||!usable(x,y))return null;
  const dx=x.x-y.x,dy=x.y-y.y,dz=x.z-y.z, h=Math.hypot(dx,dz);
  if(h<.11||h>.78||Math.abs(dy)>h*.9)return null;
  return {yaw:Math.atan2(-dz,dx),confidence};
}

/** Record an unwrapped heading from anatomical left/right landmarks. No angle is
 * inferred from face presence, and no new heading is generated without evidence. */
export class BodyHeading {
  constructor(){this.yaw=0;this.target=0;this.valid=false;this.ever=false;this.lastGood=-Infinity;this.ambiguous=null;this.rear=false;}
  update(world,vis,body,now,dt){
    this.valid=false;
    const hips=body?pair(world,vis,23,24,.41):null;
    const chest=body?pair(world,vis,11,12,.46):null;
    let sample=null;
    if(hips&&chest) {
      const d=shortest(chest.yaw-hips.yaw);
      // A visible side is allowed to lead a turn; contradictory front/back
      // observations may be a pose labeling flip and must not decide heading.
      if(Math.abs(d)<1.35)sample=hips.yaw+d*(.4*chest.confidence/(.6*hips.confidence+.4*chest.confidence));
      else if(hips.confidence>chest.confidence+.24)sample=hips.yaw;
      else if(chest.confidence>hips.confidence+.24)sample=chest.yaw;
    } else sample=(hips??chest)?.yaw??null;
    if(sample!==null) {
      const delta=shortest(sample-this.target);
      if(this.ever&&Math.abs(delta)>1.24) {
        if(this.ambiguous===null || Math.abs(shortest(sample-this.ambiguous.yaw))>.36)
          this.ambiguous={yaw:sample,when:now};
        if(now-this.ambiguous.when>=.12)this.valid=true;
      } else this.valid=true;
      if(this.valid) {
        this.target+=delta;this.ever=true;this.lastGood=now;this.ambiguous=null;
      }
    } else this.ambiguous=null;
    if(this.ever) {
      const step=max(dt,0,.1),distance=this.target-this.yaw;
      this.yaw+=max(distance*(-Math.expm1(-step*12)),-step*10,step*10);
      const front=Math.cos(this.yaw);
      this.rear=this.rear ? front<-.05 : front<-.32;
    }
    return {turn:yawQuat(this.yaw),observedYaw:yawQuat(this.target),hipPair:hips,shoulderPair:chest,
      rear:this.rear, measured:this.valid, ever:this.ever};
  }
}

