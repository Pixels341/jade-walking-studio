import {Euler,Quaternion as Q,Vector3 as V} from 'three';

const smooth=x=>{ x=Math.max(0,Math.min(1,x)); return x*x*(3-2*x); };
const rot=(x,y,z)=>new Q().setFromEuler(new Euler(x,y,z,'YXZ'));
const set=(d,key,q,amount)=>{
  if (amount<=0 || !d[key]) return;
  d[key]=d[key].clone().slerp(q,amount);
};
const add=(d,key,q,amount)=>{
  if (amount<=0 || !d[key]) return;
  d[key]=d[key].clone().premultiply(new Q().slerp(q,amount));
};
// Exact critically damped spring for a target held constant over one frame.
function follow(state,key,target,hz,dt) {
  const velocity=key+'Rate',v=state[velocity]||0;
  const e=(state[key]??target)-target, impulse=v+hz*e,decay=Math.exp(-hz*dt);
  state[velocity]=(v-hz*impulse*dt)*decay;
  return state[key]=target+(e+impulse*dt)*decay;
}
const mixed=(a,b,t)=>a+(b-a)*t;

// The body solver uses rotations in the avatar's rest frame. Each hand
// and finger receives the full wrist rotation so a wrist turn stays coherent.
export class Stance {
  constructor(avatar) {
    this.t=0;
    this.jade=!avatar.person ? !!avatar.title?.startsWith('Jade') : avatar.person==='jade';
    // The people that come with the app stand with their arms down at rest, not in a T.
    this.lowered=this.jade || !!avatar.person || (avatar.title==='D' || avatar.title==='Pixels');
    this.sway=this.swayGoal=-.32;
    this.shiftAt=3.4;
    this.lookAt=2.15;
    this.lookEnd=0;
    this.yaw=this.pitch=this.gazeX=this.gazeY=0;
    this.body=this.face=1;
    
    this.lastTurn=0;
    this.lag=this.sway;
    this.breathPhase=0;
    this.effort=0;
    this.glance=0;
    this.nodAt=4.5;
    this.nodStart=-10;
  }
  advance(dt,status,walk) {
    this.t+=dt;
    const t=this.t;
    if (t>=this.shiftAt) {
      this.swayGoal=(this.swayGoal<0?1:-1)*(.43+Math.random()*.22);
      this.shiftAt=t+3.3+Math.random()*3.6;
    }
    if (t>=this.lookAt) {
      this.glance++;
      this.gazeX=(Math.random()<.5?-1:1)*(.115+.18*Math.random());
      this.gazeY=Math.random()*.164-.057;
      this.lookEnd=t+1.0+1.2*Math.random();
      this.lookAt=this.lookEnd+2.7+Math.random()*4.0;
    }
    if(t>=this.lookEnd) this.gazeX=this.gazeY=0;
    const damp=(a,b,s)=>mixed(a,b,1-Math.exp(-dt*s));
    follow(this,"yaw",this.gazeX,8.4,dt);
    follow(this,"pitch",this.gazeY,7.2,dt);
    follow(this,'sway',this.swayGoal,3.8,dt);
    follow(this,'lag',this.sway,6.8,dt);
    if(t>this.nodAt){this.nodStart=t;this.nodAt=t+5+Math.random()*5;}
    this.effort=damp(this.effort,walk.weight*(.26+.74*walk.run),walk.weight>.25?1.75:.66);
    this.breathPhase+=dt*(1.48+1.50*this.effort+.13*Math.sin(t*.47)+.05*Math.cos(t*.27));
    // Suppress the idle layer on the very first live sample. The avatar's
    // pose filter eases into the tracked pose. Wait out short tracking gaps.
    if(status.body||status.legs) {this.body=0;this.bodyAfter=t+.3}
    else if(t>(this.bodyAfter||0)) this.body=damp(this.body,1,3.2);
    if(status.face||status.body){this.face=0;this.faceAfter=t+.26}
    else if(t>(this.faceAfter||0)) this.face=damp(this.face,1,3.4);
  }
  apply(walk,dt,body,status,legIK,forward,heading) {
    this.advance(dt,status,walk);
    const t=this.t,d=body.deltas,w=walk.weight,idle=1-w;
    const q=walk.phase*2*Math.PI;
    const b=this.body,face=this.face;
    const L=walk.length;
    const gain=walk.motion;
    const weight=this.sway+.094*Math.sin(t*1.25)+.048*Math.sin(t*2.03+.43);
    const lag=this.lag+.081*Math.sin(t*1.25-.38)+.035*Math.sin(t*2.03-.14);
    const cycle=this.breathPhase;
    const breath=Math.sin(cycle)-.13*Math.cos(2*cycle);
    const ribs=Math.sin(cycle-.21);
    const shoulder=Math.sin(cycle-.43);
    const gaze=this.yaw*(1-.66*w);
    const move=idle*b;
    const lateral=L*(.061*weight+.007*Math.sin(t*.84))*Math.sqrt(gain);
    const fore=L*(-.012+gain*(.011*Math.sin(cycle-.35)+.009*Math.sin(t*.78)));
    const pelvisYaw=gain*(-.100*weight+.029*Math.sin(t*1.02)-.014*ribs);
    const pelvisRoll=gain*(.060*weight+.010*Math.cos(t*1.81));
    const hips=rot(.014+gain*(.026*breath+.014*Math.sin(t*.85)),pelvisYaw,pelvisRoll);
    if (move>0 && walk.legs.every(Boolean)) {
      // Compute a pelvis height that leaves a slight bend in the supporting
      // knee. Targets are fixed in room space, even while the pelvis moves.
      let low=L*(.013+.015*(1-weight*weight)-.0045*breath);
      const aims=walk.legs.map((l,i)=>{
        const side=i===0?1:-1;
        const v=new V(side*.142*L,l.height,l.centerZ+side*.040*L)
          .sub(l.hipOffset.clone().applyQuaternion(hips)).sub(walk.hips);
        v.x-=lateral;v.z-=fore;
        const reach=(l.a+l.b)*.997;
        low=Math.max(low,-v.y-Math.sqrt(Math.max(.01,reach*reach-v.x*v.x-v.z*v.z)));
        return v;
      });
      set(d,'hips',hips,b);
      body.offset.y=mixed(body.offset.y,-low,b);
      body.offset.x+=lateral*move;
      body.offset.z+=fore*move;
      for(let i=0;i<2;i++) {
        const name=i?'right':'left';
        aims[i].y+=low;
        const [thigh,shin]=legIK(walk.legs[i],aims[i]);
        set(d,name+'UpperLeg',thigh,b);
        set(d,name+'LowerLeg',shin,b);
        set(d,name+'Foot',rot(0,i?-.044:.035,0),b);
        set(d,name+'Toes',rot(0,i?-.044:.035,0),b);
      }
    }
    // World rotations taper and reverse up the spine. The chest follows a
    // weight change a little later than the pelvis and leads the shoulders.
    const twist=gain*(.093*lag+.029*Math.sin(.91*t-.28)+.25*gaze);
    const pitch=.023-gain*(.047*ribs+.014*Math.sin(t*.73));
    const roll=gain*(.052*lag+.011*Math.sin(t*.7));
    const settle=.013*Math.sin(t*1.16-.12)*gain;
    add(d,'spine',rot(.018-.017*breath,.48*pelvisYaw+.13*twist,roll*.63+.26*pelvisRoll),move);
    add(d,'chest',rot(pitch*.75,.58*twist+.12*pelvisYaw,roll+settle*.5),move);
    add(d,'upperChest',rot(pitch-.009*breath,twist,roll*.69+settle),move);
    for(const [i,side] of ['left','right'].entries()){
      const sign=i?-1:1;
      const shrug=gain*(.055*shoulder+.014*Math.sin(t*1.8+i));
      add(d,side+'Shoulder',rot(pitch,twist+.012*sign*ribs,roll*.55+settle+sign*shrug),move);
    }
    follow(this,'lastTurn',Math.max(-.68,Math.min(.68,heading)),16,dt);
    if(face>0){
      const steady=this.jade ? .164 : 0;
      const since=t-this.nodStart;
      const nodPulse=since<1.1 ? .061*Math.sin(since*6.65)*Math.sin(Math.PI*since/1.1)**2:0;
      const nod=(this.pitch+.022*Math.sin(t*.94)-.015*ribs+nodPulse)*(1-.57*w);
      const gazeRoll=steady+(.035*lag-.15*gaze)*idle+.011*Math.sin(t*.86);
      const turnIn=gaze+.022*Math.sin(t*.67)*idle;
      const neckYaw=follow(this,'neckYaw',turnIn*.60+twist*.17*idle,7,dt);
      add(d,'neck',rot(.57*nod+.22*pitch*idle,neckYaw,.57*gazeRoll+.23*roll*idle),face);
      add(d,'head',rot(nod,turnIn,gazeRoll),face);
    }
    if(!b)return;
    const amount=w*(.38+.62*walk.speed);
    for(const [i,side] of ['left','right'].entries()){
      if(status[side])continue;
      const sign=i?-1:1;
      const beat=q+i*Math.PI;
      const swing=amount*forward, run=walk.run*w, sprint=(walk.sprint||0)*w;
      const support=sign*weight;
      const trail=idle*(.043*Math.sin(.93*t+i)+.016*shoulder);
      const upper=.068+idle*(.05*support+.027*breath)+swing*(.315+.31*run+.20*sprint)*Math.cos(beat-.25)+.046*run;
      const lower=-.143+trail+idle*(.083*support+.043*sign)+swing*((.36+.22*run)*Math.cos(beat-.53)-.012)-1.06*run-.24*sprint;
      const wrist=-.079+idle*(.054*Math.sin(.93*t+i-.24)+.032*support)+swing*(.34+.23*run)*Math.cos(beat-.67)-1.10*run-.24*sprint;
      const shoulderOut=(i ? .066 : .078)+.026*support*idle+.014*Math.sin(t*.93+i)*idle+.035*amount+.047*run;
      const forearmOut=(i ? -.050 : -.024)+.041*support*idle+.055*amount-.148*run+.019*Math.cos(beat-.4)*amount;
      const flex=.053*Math.sin(.94*t+i-.38)+.031*Math.sin(t*1.64+.7*i);
      if (this.lowered) {
        // Jade's authored pose already has lowered arms and curved fingers.
        // Avoid applying the generic T-pose wrist and knuckle bends twice.
        set(d,side+'UpperArm',rot(upper,.026*sign+twist*idle*.62-.11*sign*run,sign*shoulderOut),b);
        set(d,side+'LowerArm',rot(lower,-sign*(.045+.21*run)+twist*idle*.37,sign*forearmOut),b);
        const hand=rot(wrist,-sign*(.075+.19*run)+flex+amount*.055*Math.sin(beat-.75),sign*(.012+.4*flex));
        set(d,side+'Hand',hand,b);
        for (const [j,digit] of ['Thumb','Index','Middle','Ring','Little'].entries()){
          const curl=.036*Math.sin(t*.91-.17*j+i)+.025*Math.sin(t*1.7+.29*j)+amount*.064*Math.sin(beat-.87);
          const names=j===0?['Metacarpal','Proximal','Distal']:['Proximal','Intermediate','Distal'];
          for(let n=0;n<3;n++){
            const finger=hand.clone().multiply(rot(0,0,-sign*(j===0?-.4:1)*curl*(.56+.34*n)));
            set(d,side+digit+names[n],finger,b);
          }
        }
      } else {
        add(d,side+'UpperArm',rot(.5*upper,0,sign*.02),move);
        add(d,side+'LowerArm',rot(.4*lower,0,0),move);
        add(d,side+'Hand',rot(.48*wrist,flex,0),move);
      }
    }
  }
}

