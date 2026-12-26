// The run: a measured human running motion fitted to this body, with feet that hold the ground.
import {Quaternion as Q,Vector3 as V} from 'three';
import {RUN,REST,SAMPLES} from './rungait.js';

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1),turn=(axis,a)=>new Q().setFromAxisAngle(axis,a),TAU=2*Math.PI;
// The measured run: stride in leg lengths, share of the cycle a foot is down, pitch of a foot that lies flat.
const STRIDE=3.8,DOWN=.245,FLAT=.20;
const MEAN=Object.fromEntries(Object.entries(RUN).map(([n,r])=>[n,r[0].map((_,j)=>r.reduce((a,v)=>a+v[j],0)/r.length)]));
/** A channel at any point of the cycle, passing smoothly through the samples. */
function at(name,t){
  const r=RUN[name],x=((t%1)+1)%1*SAMPLES,i=Math.floor(x),u=x-i,g=k=>r[(i+k+SAMPLES)%SAMPLES],[a,b,c,d]=[g(-1),g(0),g(1),g(2)];
  return b.map((v,j)=>v+.5*u*(c[j]-a[j]+u*(2*a[j]-5*v+4*c[j]-d[j]+u*(3*(v-c[j])+d[j]-a[j]))));
}
const spin=v=>{const a=Math.hypot(...v);return a<1e-6?new Q():new Q().setFromAxisAngle(new V(...v).divideScalar(a),a)};
const mirror=([x,y,z])=>[x,-y,-z];

export class RunGait {
  prepare(avatar,walk){
    this.walk=walk;this.fix={};
    // The measured arms hang a little differently from this body's. This turns one rest pose into the other.
    for(const [i,side] of ['left','right'].entries())for(const [b,next] of [['UpperArm','LowerArm'],['LowerArm','Hand']]){
      const a=avatar.restPos(side+b),c=avatar.restPos(side+next),to=new V(...REST[b]);if(i)to.x*=-1;
      this.fix[side+b]=a&&c&&c.distanceTo(a)>1e-4?new Q().setFromUnitVectors(c.clone().sub(a).normalize(),to):new Q();
    }
  }
  /** s: 0 for an easy run, 1 for a sprint. cycle: how far one full cycle carries her. */
  begin(phase,s,cycle){
    const L=this.walk.length;this.phase=phase;this.cycle=cycle;this.k=cycle/(STRIDE*L);this.duty=mix(.36,DOWN,smooth(s));this.power=mix(.62,1,clamp((this.k-.5)/.45));
  }
  /** The measured moment that belongs to a moment of this cycle, for one leg and for the whole body. Slower runs keep each foot down longer. */
  legTime(t){const d=this.duty;return t<d?t/d*DOWN:DOWN+(t-d)/(1-d)*(1-DOWN)}
  bodyTime(t){t=((t%1)+1)%1;const h=t<.5?0:.5,u=t-h,d=this.duty;return h+(u<d?u/d*DOWN:DOWN+(u-d)/(.5-d)*(.5-DOWN))}
  /** Hips: where they are and how they are turned. */
  hips(t,lean=0,bank=0){
    const L=this.walk.length,b=this.bodyTime(t),[x,y,z]=at('Body',b),v=at('hips',b),m=MEAN.hips,p=mix(.75,1,this.power);
    return {move:new V(x*L*p,(MEAN.Body[1]+(y-MEAN.Body[1])*p-.018)*L,z*L*p),turn:turn(Z,bank*.45).multiply(turn(X,lean*.4)).multiply(spin(v.map((a,j)=>(m[j]+(a-m[j])*p)*(j?1:.8))))};
  }
  joint(i,rig){return this.walk.legs[i].hipOffset.clone().applyQuaternion(rig.turn).add(this.walk.hips).add(rig.move)}
  /** Foot on the ground, t from 0 to duty: rolls over its toes and does not move over the ground. */
  down(i,t){
    const L=this.walk.length,leg=this.walk.legs[i],pitch=this.pitch(t),pivot=pitch>0?leg.toe:-leg.heel;
    return {ankle:new V((i?-1:1)*L*.052,leg.height*Math.cos(pitch)+pivot*Math.sin(pitch),leg.centerZ+L*(.10+.165*this.k)-this.cycle*t+pivot*(1-Math.cos(pitch))+leg.height*Math.sin(pitch)),pitch};
  }
  pitch(t){
    const p=at('Leg',this.legTime(t))[2]-FLAT;if(t<this.duty)return t<this.duty*.5?p*smooth((t/this.duty-.25)*4)+Math.min(0,p)*(1-smooth(t/this.duty*6)):p;
    const u=(t-this.duty)/(1-this.duty);return p*(1-(1-this.power)*Math.sin(Math.PI*u)*.8);
  }
  /** Leg through the air, relative to the hip joint, as measured. Slower runs swing it less high. */
  air(i,t){
    const L=this.walk.length,[z,y,,x]=at('Leg',this.legTime(t)),low=-.93;return new V((i?-1:1)*(x*.72)*L-this.walk.legs[i].hipOffset.x,(low+(y-low)*mix(.55,1,this.power))*L,(z>.24?.24+(z-.24)*.55:z)*this.k*L);
  }
  /** Ankle relative to the hip joint, and the pitch of foot and toes. */
  leg(i,rig,lean,bank){
    const t=(this.phase+i*.5)%1,d=this.duty,hip=this.joint(i,rig),pitch=this.pitch(t);
    if(t<d){const f=this.down(i,t);return {t,goal:f.ankle.sub(hip),pitch,toes:pitch*.22,u:0}}
    // The path in the air starts and ends where the foot leaves and meets the ground, and at the same speed.
    const u=(t-d)/(1-d),e=.004,floor=when=>this.down(i,when).ankle.sub(this.joint(i,this.hips(when-i*.5+1,lean,bank))),goal=this.air(i,t);
    const up=floor(d),upSpeed=up.clone().sub(floor(d-e)).divideScalar(e),lift=this.air(i,d),liftSpeed=this.air(i,d+e).sub(lift).divideScalar(e);
    const land=floor(0),landSpeed=floor(e).sub(land).divideScalar(e),drop=this.air(i,1-1e-6),dropSpeed=drop.clone().sub(this.air(i,1-e)).divideScalar(e),v=1-u,a=Math.max(0,1-u/.55),b=Math.max(0,1-v/.6);
    goal.addScaledVector(up.sub(lift),1-smooth(u/.55)).addScaledVector(upSpeed.sub(liftSpeed),u*(1-d)*a*a);
    goal.addScaledVector(land.sub(drop),1-smooth(v/.6)).addScaledVector(landSpeed.sub(dropSpeed),-v*(1-d)*b*b);
    return {t,goal,pitch,toes:pitch*mix(.22,1,smooth(u/.4)),u};
  }
  /** Turns of spine, head and arms away from the rest pose. */
  upper(lean,bank,life=0){
    const b=this.bodyTime(this.phase),p=mix(.7,1,this.power),out={},tilt=turn(Z,bank).multiply(turn(X,lean));
    for(const [n,share] of [['spine',.6],['chest',1],['upperChest',1.05]]){const m=MEAN[n];out[n]=tilt.clone().multiply(spin(at(n,b).map((v,j)=>(j?0:m[0]*mix(.8,1,this.power))+(v-(j?0:m[0]))*p*(j===1?1.15:1))));if(share<1)out[n]=new Q().slerp(tilt,share-1).multiply(out[n])}
    // The head stays level and quiet while the shoulders turn below it.
    const h=at('head',b),q=at('neck',b);out.neck=turn(Z,bank*.5).multiply(spin([q[0]*.8+lean*.4,q[1]*.45,q[2]*.6]));out.head=turn(Z,bank*.15).multiply(spin([h[0]*.55+.03,h[1]*.5,h[2]*.6]));
    for(const [i,side] of ['left','right'].entries()){
      const t=b+i*.5,get=n=>{const v=at(n,t);return i?mirror(v):v},mean=n=>i?mirror(MEAN[n]):MEAN[n],gain=p*(.80+.05*Math.sin(life*1.3+i*2)),arm=(n,drop)=>{const m=mean(n);return spin(get(n).map((v,j)=>m[j]*(j?.75:1)+(v-m[j])*gain*(j?.8:1)-(j?0:drop)))};
      const s=get('Shoulder'),m=mean('Shoulder');out[side+'Shoulder']=out.upperChest.clone().multiply(spin(s.map((v,j)=>(v-m[j])*.45*p)));
      out[side+'UpperArm']=arm('UpperArm',.24).multiply(this.fix[side+'UpperArm']);out[side+'LowerArm']=arm('LowerArm',.30).multiply(this.fix[side+'LowerArm']);
      out[side+'Hand']=turn(X,-.05-.10*Math.sin(TAU*t+.6)).multiply(out[side+'LowerArm']);
    }
    return out;
  }
}
