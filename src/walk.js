import {Stance} from './stance.js';
import {RunGait} from './run.js';
import { Vector3 as V, Quaternion as Q, MathUtils } from 'three';
import { WALK_SPACE } from './streaming-room.js';
import { Jump } from './jump.js';
import { Prone } from './prone.js';
import { Sky } from './sky.js';

const { clamp } = MathUtils;
const TAU = Math.PI * 2;
const X = new V(1,0,0), Y = new V(0,1,0);
const Z=new V(0,0,1);
const smooth=x=>{x=clamp(x,0,1); return x*x*(3-2*x)};
const rotate=(d,k,q)=>{if(d[k])d[k]=d[k].clone().premultiply(q)};
const roll=[[0,-.155],[.09,0],[.395,0],[.52,.20],[.64,.51],[.72,.40],[.87,-.035],[.965,-.155],[1,-.155]];
const runningRoll=[[0,-.105],[.06,0],[.21,0],[.32,.31],[.45,.81],[.59,.68],[.75,.30],[.905,-.115],[1,-.105]];
// What a full sprint adds to the run.
const EARLY=1.6;       // how soon a quickening walk turns into the running motion
const SPRINT={stride:1.30,pace:.20,lean:.05,air:.14,back:.010,lift:.07};
function curve(t,points) {
  const i=points.findIndex(p=>p[0]>t);
  if(i<=0) return points.at(-1)[1];
  const [x,a]=points[i-1],[y,b]=points[i];
  return a+(b-a)*smooth((t-x)/(y-x));
}
const turn = (axis,a) => new Q().setFromAxisAngle(axis,a);
const sides = ['left','right'];
const keys = {
  KeyW:'up', ArrowUp:'up', KeyS:'down', ArrowDown:'down',
  KeyA:'left', ArrowLeft:'left', KeyD:'right', ArrowRight:'right'
};

// Solve in the normalized VRM rest frame. The shin and thigh both use
// absolute deltas, as required by Avatar.setPose.
function stepLeg(leg,v) {
  // Close to full stretch the knee gives a little instead of locking and snapping loose.
  const full=leg.a+leg.b, soft=full*.982, room=full*.0155, far=v.length();
  const d = clamp(far>soft ? soft+room*(1-Math.exp(-(far-soft)/room)) : far, Math.abs(leg.a-leg.b)+1e-5, full-1e-5);
  v.normalize();
  const along = (leg.a**2 - leg.b**2 + d*d)/(2*d);
  const out = Math.sqrt(Math.max(0,leg.a**2 - along**2));
  const pole = new V(0,0,1).addScaledVector(v,-v.z).normalize();
  const knee = v.clone().multiplyScalar(along).addScaledVector(pole,out);
  const shin = v.multiplyScalar(d).sub(knee);
  return [new Q().setFromUnitVectors(leg.thigh,knee.normalize()),
          new Q().setFromUnitVectors(leg.shin,shin.normalize())];
}

export class Walk {
  constructor(root) {
    this.root = root;
    this.held = new Set();
    this.motion=1;
    this.auto=null;            // a direction to walk in without keys (world space, length = pace)
    this.hurry=0;              // running to that place: 0 walks, up to 1 for a full sprint
    this.space=undefined;      // walking area, the room by default
    this.direction = new V(0,0,1);
    this.jump = new Jump(stepLeg);
    this.prone = new Prone(this);
    this.sky = new Sky(this);  // parachuting
    this.still = this.calm = false; // cannot walk; cannot run
    this.spot = 0;             // stepping on the spot while turning
    this.face = null;          // looks this way while walking any way (holding something), radians
    this.duck = false;         // crouching: Ctrl, until Ctrl again or a jump
    this.squat = false;        // crouching as long as C is held
    this.reset();
  }
  /** Low on the legs. */
  get bent() { return (this.duck||this.squat)&&!this.auto&&!this.sky.on; }
  /** A sprint, from which Ctrl dives. */
  get racing() { return !this.auto&&!this.sky.on&&(this.held.has('ShiftLeft')||this.held.has('ShiftRight'))&&this.weight>.3&&this.run>.22; }
  /** Ctrl tapped: down, or up again. True if something happens. */
  crouches() {
    if(this.sky.on||this.jump.on||this.auto)return false;
    if(this.prone.on){if(!this.prone.lying)return false;this.duck=this.prone.up();return this.duck}
    this.duck=!this.duck;return true;
  }
  /** Back onto straight legs. */
  stand() { this.duck=false; }
  reset() {
    this.duck=this.squat=false;this.ducked=this.kneel=this.crouch=0;
    this.held.clear();
    this.root.position.set(0,0,0);
    this.root.rotation.y = this.weight = this.speed = this.blend = 0;
    this.run=this.sprint=this.dash=0;
    this.jump.reset();this.prone.reset();this.sky.reset();this.low=0;
    this.pace=this.push=this.bank=this.running=0;
    this.phase=.23;
    this.contacts=[null,null];
    this.direction.set(0,0,1);
  }
  prepare(avatar) {
    this.reset();
    this.stance=new Stance(avatar);
    this.hips=avatar.restPos('hips')?.clone() || new V(0,.94,0);
    const centerZ=((avatar.restPos('leftFoot')?.z||0)+(avatar.restPos('rightFoot')?.z||0))/2;
    this.legs = sides.map(side => {
      const [a,b,c] = ['UpperLeg','LowerLeg','Foot'].map(n=>avatar.restPos(side+n));
      if (!a || !b || !c) return null;
      return {a:a.distanceTo(b), b:b.distanceTo(c), hipOffset:a.clone().sub(this.hips),
        centerZ,height:c.y,heel:.054,toe:clamp((avatar.restPos(side+'Toes')?.z??(c.z+.12))-c.z+.026,.095,.165),
        thigh:b.clone().sub(a).normalize(), shin:c.clone().sub(b).normalize()};
    });
    this.length = Math.min(...this.legs.map(l=>l ? l.a+l.b : 0.84));
    this.gait=new RunGait(); this.gait.prepare(avatar,this); this.prone.prepare(avatar);
  }
  bind(center) {
    const release = () => this.held.clear();
    window.addEventListener('keydown', e=>{
      if (e.altKey || e.metaKey || (e.ctrlKey && !this.game?.()) || e.target?.isContentEditable ||
          e.target?.matches?.('input:not([type=range]),textarea,select') || (e.target?.type==='range' && e.code.startsWith('Arrow'))) return;
      if (e.code==='ShiftLeft'||e.code==='ShiftRight') {
        this.held.add(e.code);
      } else if (keys[e.code]) {
        e.preventDefault();
        if (!e.repeat) this.held.add(e.code);
      } else if (e.code === 'KeyR' && !e.repeat) center();
    });
    window.addEventListener('keyup', e=>this.held.delete(e.code));
    window.addEventListener('blur',release);
    document.addEventListener('visibilitychange',release);
  }
  /** A jump, if she stands on the ground. */
  leap() {
    if(this.prone.on){this.prone.up();return false}
    if(this.duck||this.squat){this.duck=false;return false}
    const t=this.phase%1; return this.jump.start(smooth((this.run-.25)/.5)*this.weight, t<.5?1:0,this.load||0);
  }
  /** How far the feet are above the ground. */
  get air() { return this.jump.air; }
  tick(dt, cameraYaw, live, body, status) {
    if(this.auto||this.sky.on||this.prone.flying)this.duck=false;
    const bent=this.bent;this.ducked+=((bent?1:0)-this.ducked)*(1-Math.exp(-dt*(bent?10:8)));if(!bent&&this.ducked<.002)this.ducked=0;
    this.crouch=Math.max(this.kneel,this.ducked*(this.prone.on?0:.80));
    if(this.sky.on)return this.aloft(dt,cameraYaw,body,status);
    if(this.prone.on)return this.ground(dt,cameraYaw,live,body,status);
    const j=this.jump,flying=j.flying;j.step(dt);
    const moving=this.stride(dt,cameraYaw,live,body,status,flying);
    if(j.landed){this.contacts=[null,null];if(this.weight>.5)this.phase=j.lead?.5:0}
    j.pose(this,body.deltas,body.offset,status);
    return moving;
  }
  /** In a plane, falling, or under a parachute: somebody else moves the person. */
  aloft(dt, cameraYaw, body, status) {
    const {still,face}=this;this.still=true;this.face=null;this.stride(dt,cameraYaw,false,body,status,false);this.still=still;this.face=face;
    this.sky.step(dt);this.sky.pose(body.deltas,body.offset);return false;
  }
  /** Touches down out of the air: the knees take it up. */
  touch(run=.3) { this.sky.go(null);const j=this.jump;j.reset();Object.assign(j,{phase:'land',t:0,run,lead:0,speed:3.4,time:.7,depth:.17,landed:true}); }
  /** Diving, lying, crawling, rolling and getting up. */
  ground(dt, cameraYaw, live, body, status) {
    const {still,face,prone}=this,down=name=>Number([...this.held].some(k=>keys[k]===name)),input=new V(down('right')-down('left'),0,down('down')-down('up'));
    if(still)input.set(0,0,0);else input.normalize().applyAxisAngle(Y,cameraYaw);
    this.still=true;this.face=null;this.stride(dt,cameraYaw,false,body,status,false);this.still=still;this.face=face;
    prone.step(dt,input,this.held.has('ShiftLeft')||this.held.has('ShiftRight'),face);
    prone.pose(body.deltas,body.offset,Math.sin(this.stance?.breathPhase??0));return prone.on&&(prone.moved>.05||!prone.lying);
  }
  stride(dt, cameraYaw, live, body, status, flying) {
    const p=this.root.position, L=this.length, D=body.deltas, offset=body.offset;
    const down=name=>Number([...this.held].some(k=>keys[k]===name));
    const input=new V(down('right')-down('left'),0,down('down')-down('up'));
    if(this.auto) input.copy(this.auto); else input.normalize().applyAxisAngle(Y,cameraYaw);
    if(this.still) input.set(0,0,0);
    const {minX,maxX,minZ,maxZ}=this.space||WALK_SPACE, pad=.31;
    if ((p.x<=minX+pad+.00001 && input.x<0)||(p.x>=maxX-pad-.00001 && input.x>0)) input.x=0;
    if ((p.z<=minZ+pad+.00001 && input.z<0)||(p.z>=maxZ-pad-.00001 && input.z>0)) input.z=0;
    const pressed=input.lengthSq()>1e-6;
    const yaw=this.root.rotation.y;
    const turned=this.face!==null&&!live;      // steps any way, but keeps looking ahead
    const target=live ? 0 : turned ? this.face : pressed ? Math.atan2(input.x,input.z) : yaw;
    const diff=Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw));
    const quick=1-.45*(this.sprint||0);      // a sprint turns in an arc, a walk on the spot
    const quicker=turned?(pressed?2.2:.9):flying?.35:1;
    const rotation=clamp(diff*(1-Math.exp(-dt*9*quicker)),-dt*6.6*quick*quicker,dt*6.6*quick*quicker);
    const facing=this.root.rotation.y+=rotation;
    const steering=live||turned ? 1 : .16+.84*Math.max(0,Math.cos(diff));
    if (pressed) {
      if (!this.weight) this.direction.copy(input).normalize();
      else {
        const a=Math.atan2(this.direction.x,this.direction.z);
        const b=Math.atan2(input.x,input.z)-a;
        const h=a+Math.atan2(Math.sin(b),Math.cos(b))*(1-Math.exp(-dt*15*quick*quick));
        this.direction.set(Math.sin(h),0,Math.cos(h));
      }
    }
    const dir=this.direction.clone().applyAxisAngle(Y,-facing);
    const lateral=Math.abs(dir.x);
    const forward=dir.z;
    const bent=this.bent;                              // crouched and hurrying: a low, quick run
    const sprint=this.calm?false:this.auto?this.hurry>0:this.held.has('ShiftLeft')||this.held.has('ShiftRight');
    const wantRun=pressed&&sprint ? steering*(bent?.74:1) : 0;
    // Indoors she runs, outdoors there is space for a full sprint: longer strides, quicker steps and more time in the air.
    const dash=this.dash+=clamp((this.auto?this.hurry:this.space&&!this.indoors?1:.5)-this.dash,-dt*3,dt*3);
    this.run+=clamp(wantRun-this.run,-dt*(pressed?3.5:2.7),dt*(2.85-1.0*dash));
    const mud=this.load||0;                // mud on the body is weight: slower to get going, shorter steps, lower jumps
    const r=smooth(this.run),gain=this.motion,s=this.sprint=r*dash;
    const cycle=L*(1.38-.72*lateral*lateral-.34*Math.max(0,-forward))*(1+.415*r+SPRINT.stride*s)*(1-.07*mud)*(1-.20*this.ducked*(1-.35*r));
    // Letting go of the keys while running: she takes a few slowing steps before she stands.
    const rate=pressed ? steering*input.length() : live ? 0 : smooth((this.run-.12)*2.4);
    const push=(flying ? .22 : 1)*(1-.38*mud);             // in the air there is little to push against
    this.speed+=clamp(rate-this.speed,-dt*7.0*push,dt*4.4*push);
    const dist=dt*cycle*(.94+.44*r+SPRINT.pace*s)*this.speed*(1-(this.wade||0))*(1-.17*mud)*(1-.26*this.ducked*(1-.55*r));
    const delta=this.direction.clone().multiplyScalar(dist);
    delta.x=clamp(p.x+delta.x,minX+pad,maxX-pad)-p.x;
    delta.z=clamp(p.z+delta.z,minZ+pad,maxZ-pad)-p.z;
    p.add(delta);
    if(dt>0){
      const pace=delta.length()/dt,surge=(pace-this.pace)/dt,ease=(a,b,k)=>a+(b-a)*(1-Math.exp(-dt*k));this.pace=pace;
      this.push=ease(this.push,clamp(surge*.032,-.13,.17)*r,surge*this.push<0?9:7);
      this.bank=ease(this.bank,clamp(-rotation/dt*pace*.017,-.17,.17)*r,8);
    }
    const stepping=turned&&!pressed&&Math.abs(rotation)>dt*.5; this.spot+=clamp((turned&&!pressed&&this.speed<.2?1:0)-this.spot,-dt*6,dt*6);
    const walking=delta.lengthSq()>1e-10 || pressed || stepping;
    this.blend=clamp(this.blend+dt*(walking?4.1:-3.6),0,1);
    const w=this.weight=smooth(this.blend);
    offset.x=clamp(p.x+offset.x*(1-w),minX,maxX)-p.x;
    offset.z=clamp(p.z+offset.z*(1-w),minZ,maxZ)-p.z;
    if(w && !flying && this.legs.every(Boolean))this.phase=(this.phase+delta.length()/cycle+Math.abs(rotation)*(stepping?.26:.085)*(1-.85*r))%1;
    this.stance.apply(this,dt,body,status,stepLeg,forward,diff);
    if (!w || this.legs.some(l=>!l)) {
      this.phase=.23;
      this.contacts=[null,null];
      return walking;
    }
    const phi=this.phase*TAU;
    const swing=Math.cos(phi-.11), sway=Math.sin(phi-.16+.34*r);
    const amplitude=.35+.65*this.speed;
    // Running forward she moves like a measured runner. Anything else keeps the steps worked out below.
    const R=this.running=smooth(r*EARLY)*smooth((forward-.35)/.5),gait=this.gait;let rig=null;
    if(R>0){gait.begin(this.phase,s,cycle);rig=gait.hips(this.phase,this.push,this.bank)}
    let shift=L*Math.sqrt(gain)*amplitude*((.043-.024*r)*sway+.005*Math.sin(2*phi-.28));
    const tilt=(.056-.018*r)*sway*amplitude*gain;
    const yawHip=-(.132+.009*r)*swing*forward*amplitude*gain;
    const impact=Math.cos(2*phi-.87-r*.91);
    const hipPitch=(.032+.112*r)*this.speed*forward+(.021+.017*r)*impact*gain;
    let hipDepth=L*(.010+.012*r)*Math.sin(2*phi-.6)*amplitude*forward;
    const pelvis=turn(Y,yawHip).multiply(turn(X,hipPitch)).multiply(turn(Z,tilt));
    if(rig)pelvis.slerp(rig.turn,R);
    D.hips=D.hips.clone().slerp(pelvis,w);
    const twist=(.126+.049*r)*Math.cos(phi-.35)*forward*amplitude*gain;
    const lean=(.062+.194*r+SPRINT.lean*s)*this.speed*forward;
    const lead=this.stance.lastTurn;
    const recoil=(.018+.021*r)*Math.sin(2*phi-.77)*gain*amplitude;
    const sideLean=dir.x*amplitude*(.055+.075*r);
    const weight=w*this.stance.body;
    const torso=(bone,x,y,z)=>rotate(D,bone,turn(Y,y*weight).multiply(turn(X,x*weight)).multiply(turn(Z,z*weight)));
    if (weight>0) {
      torso('spine',.68*lean+.32*hipPitch-.35*recoil,.52*yawHip+.15*twist+.12*lead,tilt*.22-.62*sideLean);
      torso('chest',lean-recoil,.62*twist+.22*lead,-tilt*.58-sideLean);
      torso('upperChest',lean*1.07-recoil*1.24,twist+.32*lead,-tilt*.69-sideLean);
      for(let i=0;i<2;i++){
        const sign=i?-1:1;
        const shrug=sign*(.019+.010*r)*Math.sin(2*phi-.86);
        torso(sides[i]+'Shoulder',lean-recoil,twist+.32*lead-.024*sign*impact,-tilt+.85*shrug-sideLean);
      }
    }
    if(!status.body&&!status.face) {
      const h=w*this.stance.face;
      // Let the gaze lead into corners and damp the vertical landing impulse.
      const nod=(.014+.009*r)*Math.sin(2*phi-1.32);
      for(const [bone,k] of [['neck',.55],['head',1]]) {
        const gaze=(lead*(.39+.36*k)+(.055-.028*k)*Math.cos(phi-.55)*forward)*h;
        const pitch=(lean*(.64-.51*k)+nod*(1.3-.38*k))*h;
        const roll=(-tilt*(.68-.47*k)-.2*sideLean-.07*lead)*h;
        rotate(D,bone,turn(Y,gaze).multiply(turn(X,pitch)).multiply(turn(Z,roll)));
      }
    }
    const targets=[];
    let drop=L*((.021+.020*impact)*(1-r)+r*(.046+.061*impact));
    if(rig){shift=MathUtils.lerp(shift,rig.move.x,R);hipDepth=MathUtils.lerp(hipDepth,rig.move.z,R);drop=MathUtils.lerp(drop,-rig.move.y,R)}
    for (let i=0;i<2;i++){
      const side=sides[i],sign=i===0?1:-1,leg=this.legs[i];
      const t=(this.phase+i*.5)%1;
      // Running has an airborne interval instead of double support.
      const stance=.60-.22*r-SPRINT.air*s;
      const u=clamp((t-stance)/(1-stance),0,1);
      const footCenter=new V(sign*L*(.083-.026*r+.055*lateral),0,leg.centerZ);
      const stride=cycle*amplitude*(1-.9*this.spot);
      const nominal=footCenter.clone().addScaledVector(dir,stride*(.255-.117*r-SPRINT.back*s-t+smooth(u)));
      const goal=nominal.clone().applyAxisAngle(Y,facing).add(p);
      let anchor=this.contacts[i];
      if (!anchor || t<anchor.t) {
        anchor=this.contacts[i]={pos:goal.clone(),yaw:facing,t};
      }
      anchor.t=t;
      const turnDelta=Math.atan2(Math.sin(anchor.yaw-facing),Math.cos(anchor.yaw-facing));
      const lock=(1-smooth(u))*(1-smooth((Math.abs(turnDelta)-.20)/.72));
      const correction=anchor.pos.clone().sub(goal).clampLength(0,L*.10);
      const ankle=goal.addScaledVector(correction,lock).sub(p).applyAxisAngle(Y,-facing);
      // Toe pivot at push-off, raised heel in early swing, heel strike at
      // contact. The ankle follows the pivot rather than pitching into the floor.
      const pitch=forward*((1-r)*curve(t,roll)+r*curve(t,runningRoll));
      const pivotZ=pitch>0?leg.toe:-leg.heel;
      ankle.z+=pivotZ*(1-Math.cos(pitch))+leg.height*Math.sin(pitch);
      ankle.y=leg.height*Math.cos(pitch)+pivotZ*Math.sin(pitch)+L*(.058+.151*r+SPRINT.lift*s)*Math.sin(Math.PI*u)**2*(1+.69*r*Math.cos(Math.PI*u));
      ankle.x+=sign*L*.019*Math.sin(Math.PI*u)**2;
      const hip=leg.hipOffset.clone().applyQuaternion(pelvis).add(this.hips);
      hip.x+=shift; hip.z+=hipDepth;
      const goalLeg=ankle.sub(hip);
      const reach=(leg.a+leg.b)*.998;
      const needed=-goalLeg.y-Math.sqrt(Math.max(.001,reach*reach-goalLeg.x**2-goalLeg.z**2));
      if(R<.5)drop=Math.max(drop,Math.min(.115*L,needed)*(1-2*R));
      const aim={goalLeg,pitch,toes:pitch*(pitch>0 ? .27 : 1),yaw:turnDelta*lock,drop:1};
      if(rig)this.runLeg(i,aim,R,rig,facing,dir);
      targets.push(aim);
      if (!this.stance.lowered && !status.body && !status[side]) {
        const armPhase=phi-.28+i*Math.PI;
        const arc=forward*amplitude;
        const upper=(.27*Math.cos(armPhase)+.045)*arc;
        const lower=(.31*Math.cos(armPhase-.22)-.032)*arc;
        const wrist=(.30*Math.cos(armPhase-.36)-.045)*arc;
        const cuff=turn(Z,-sign*.10*w);
        for(const bone of Object.keys(D)){
          if (!bone.startsWith(side) || /Leg|Foot|Toes|Shoulder/.test(bone)) continue;
          const angle=bone.endsWith('UpperArm')?upper:bone.endsWith('LowerArm')?lower:wrist;
          rotate(D,bone,turn(X,angle*w).multiply(cuff));
        }
      }
    }
    offset.x+=shift*w; offset.z+=hipDepth*w;
    offset.y+=(-drop-offset.y)*w;
    for(let i=0;i<2;i++){
      const {goalLeg,pitch,toes,yaw}=targets[i],side=sides[i];
      goalLeg.y+=drop*targets[i].drop;
      const [thigh,shin]=stepLeg(this.legs[i],goalLeg);
      D[side+'UpperLeg'].slerp(thigh,w);
      D[side+'LowerLeg'].slerp(shin,w);
      D[side+'Foot'].slerp(turn(Y,yaw).multiply(turn(X,pitch)),w);
      D[side+'Toes']=(D[side+'Toes']||D[side+'Foot'].clone()).slerp(turn(Y,yaw).multiply(turn(X,toes)),w);
    }
    if(R>0)this.runUpper(D,R*w,status);
    return walking;
  }
  /** Blends one leg into the measured run. The landing spot stays where it is until the foot has left it. */
  runLeg(i,aim,R,rig,facing,dir) {
    const {goal,t,u,pitch,toes}=this.gait.leg(i,rig,this.push,this.bank),L=this.length,p=this.root.position;
    const heading=Math.atan2(dir.x,dir.z);if(Math.abs(heading)>1e-3)goal.applyAxisAngle(Y,heading*.9);
    const c=this.contacts[i],spot=new V(0,0,this.gait.cycle*-t).applyAxisAngle(Y,facing+heading).add(p);
    if(!c.run||t<(c.runT??0))c.run=spot.clone();c.runT=t;
    const pull=c.run.clone().sub(spot).setY(0).clampLength(0,L*.10).multiplyScalar(u?1-smooth(u*2.2):1).applyAxisAngle(Y,-facing);
    if(u<.5)goal.add(pull);
    aim.goalLeg.lerp(goal,R);aim.pitch+=(pitch-aim.pitch)*R;aim.toes+=(toes-aim.toes)*R;aim.drop=1-R;
  }
  runUpper(D,k,status) {
    const S=this.stance,pose=this.gait.upper(this.push,this.bank,S.t),jade=S.jade;
    const to=(b,a)=>{if(D[b]&&a>0)D[b]=D[b].clone().slerp(pose[b],a)};
    for(const b of ['spine','chest','upperChest'])to(b,k*S.body);
    if(!status.body&&!status.face){if(jade)pose.head.multiply(turn(Z,.164));pose.neck.premultiply(turn(Y,this.stance.yaw*.2+S.lastTurn*.25));pose.head.premultiply(turn(Y,this.stance.yaw*.35+S.lastTurn*.5));to('neck',k*S.face);to('head',k*S.face)}
    for(const side of sides) {
      if(status[side]||!S.body)continue;
      const a=k*S.body,sign=side==='left'?1:-1,old=D[side+'Hand']?.clone();to(side+'Shoulder',a);to(side+'UpperArm',a);to(side+'LowerArm',a);to(side+'Hand',a);if(!old)continue;
      // Loose fists: the fingers go along with the hand and close a little.
      old.invert();
      for(const b of Object.keys(D)){const m=/^(left|right)(Thumb|Index|Middle|Ring|Little)(Metacarpal|Proximal|Intermediate|Distal)$/.exec(b);if(!m||m[1]!==side)continue;const n=m[3]==='Distal'?2:m[3]==='Proximal'&&m[2]!=='Thumb'||m[3]==='Metacarpal'?0:1,curl=m[2]==='Thumb'?[.05,.16,.30][n]:[.42,1.02,1.42][n];
        const inHand=old.clone().multiply(D[b]);D[b]=D[side+'Hand'].clone().multiply(turn(Z,-sign*curl*a)).multiply(inHand)}
    }
  }
}

