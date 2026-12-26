import * as T from 'three';
import {approach,clamp} from '../math.js';
const ID=new T.Quaternion();
const V=p=>p?.isVector3&&p.toArray().every(Number.isFinite);
const distanceXZ=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const modelJoint=(avatar,n,deltas)=>{
  const bones=avatar?.bones;
  const node=bones?.get(n);if(!node?.restWorldPos)return null;
  const inherited=name=>deltas[name]??(bones.get(name)?.parent?inherited(bones.get(name).parent):ID);
  const at=name=>{
    const p=bones.get(name);if(!p)return null;
    if(!p.parent)return p.restWorldPos.clone();
    const parent=bones.get(p.parent);
    return at(p.parent)?.add(p.restWorldPos.clone().sub(parent.restWorldPos).applyQuaternion(inherited(parent.name)));
  };
  return at(n);
};

export class IKGuide{
 constructor(){this.pole=null;}
 reset(){this.pole=null;}
 update(axis,candidate,reachRatio,dt){
   const wanted=candidate.clone().projectOnPlane(axis);
   if(wanted.lengthSq()>.009){
     wanted.normalize();
     if(!this.pole)this.pole=wanted;
     else {
       const prior=this.pole.clone().projectOnPlane(axis);
       if(prior.lengthSq()<.009)this.pole=wanted;
       else {
         prior.normalize();
         const trust=reachRatio>.93?.42:1;
         const gain=1-Math.exp(-clamp(dt,0,.1)*18*trust);
         prior.lerp(wanted,gain);
         if(prior.lengthSq()>.008)this.pole=prior.normalize();
       }
     }
   }else if(this.pole){
     const next=this.pole.clone().projectOnPlane(axis);
     if(next.lengthSq()>.009)this.pole=next.normalize();
   }
   return this.pole?.clone().projectOnPlane(axis)??null;
 }
}

/** Analytical two-bone IK: exact link lengths, limited goal, and a bend plane
 * from the observed elbow/knee rather than from numerical cross-product noise. */
export function solveTwoBone({root,target,pole,upper,lower,guide,dt=1/60}){
 if(![root,target,pole].every(V)||![upper,lower].every(x=>x>.04&&x<.9))return null;
 const axis=target.clone().sub(root), requested=axis.length(), max=upper+lower;
 if(requested<.005||requested>max*3.2)return null;
 axis.multiplyScalar(1/requested);
 const reach=clamp(requested,Math.abs(upper-lower)+.008,max-.007);
 const observed=pole.clone().sub(root);
 let bend=guide?.update(axis,observed,reach/max,dt)??observed.clone().projectOnPlane(axis);
 if(bend.lengthSq()<1e-4)bend.set(0,-1,0).projectOnPlane(axis);
 if(bend.lengthSq()<1e-4)bend.set(0,0,1).projectOnPlane(axis);
 if(bend.lengthSq()<1e-6)return null;
 bend.normalize();
 const along=(upper**2+reach**2-lower**2)/(2*reach), gap=Math.sqrt(Math.max(0,upper**2-along**2));
 const joint=root.clone().addScaledVector(axis,along).addScaledVector(bend,gap);
 const endpoint=root.clone().addScaledVector(axis,reach);
 return {joint,endpoint,u:joint.clone().sub(root).normalize(),f:endpoint.clone().sub(joint).normalize(),limited:Math.abs(requested-reach)>1e-5};
}

/** Map user proportions to this avatar. Use the whole-chain ratio, not each
 * individual limb, so the requested wrist/ankle endpoint is primary. */
export function retargetByPoints({root,u,f,observedUpper,observedLower,upper,lower}){
 if(![root,u,f].every(V)||![observedUpper,observedLower].every(x=>x>.08&&x<.95)||![upper,lower].every(x=>x>.05&&x<.9))return null;
 const obs=observedUpper+observedLower, scale=clamp((upper+lower)/obs,.60,1.55);
 const pole=root.clone().addScaledVector(u,observedUpper*scale);
 return {pole,target:pole.clone().addScaledVector(f,observedLower*scale)};
}

/** Small, local stance correction. Requires a visibly low foot and quiet
 * world-space retarget goals for several frames. Steps release promptly;
 * without enough evidence, stabilize nothing and use direct IK instead. */
export class FootPlant {
 constructor(){this.last=null;this.when=-Infinity;this.stableSince=null;this.pin=null;this.pinObserved=null;this.amount=0;this.lastSeen=-Infinity;this.active=false;}
 step(goal,{canPlant=false,seen=-Infinity,origin,observed,now,dt}){
  const reliable=V(goal)&&V(origin)&&V(observed)&&canPlant&&now-seen<.19;
  if(reliable&&seen>this.lastSeen+1e-6){
    const p=goal.clone().add(origin), elapsed=seen-this.when, gap=this.last?distanceXZ(observed,this.last):0;
    const moving=!!this.last&&(gap>.026||elapsed<.24&&elapsed>.003&&gap/elapsed>.17);
    this.last=observed.clone();this.when=seen;this.lastSeen=seen;
    // Retarget/floor or torso changes are not evidence of motion in the person's foot.
    // Release on the observed ankle traveling, or on a badly stretched virtual anchor.
    const pixelRelease=this.pinObserved&&distanceXZ(observed,this.pinObserved)>.032;
    const stretched=this.active&&this.pin&&distanceXZ(p,this.pin)>.20;
    if(moving||pixelRelease||stretched){
      this.stableSince=null;this.active=false;this.pinObserved=null;
    }else{
      this.stableSince??=seen;
      if(!this.active&&seen-this.stableSince>.15){this.pin=p.clone();this.pinObserved=observed.clone();this.active=true;}
    }
  }
  if(!reliable){this.stableSince=null;this.active=false;if(now-this.when>.30){this.last=null;this.pin=null;this.pinObserved=null;this.when=-Infinity;}}
  this.amount=approach(this.amount,this.active?1:0,this.active?11:22,clamp(dt,0,.1));
  if(!this.active&&this.amount<.003)this.pin=null;
  if(!V(goal)||!V(origin)||!this.pin||this.amount<.003)return goal;
  const delta=this.pin.clone().sub(goal.clone().add(origin));delta.y=0;
  if(delta.length()>.145)delta.setLength(.145);
  return goal.clone().addScaledVector(delta,this.amount*.96);
 }
}