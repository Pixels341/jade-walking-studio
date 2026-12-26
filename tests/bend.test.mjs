import assert from 'node:assert/strict';
import * as T from 'three';
import {measuredWaistBend, WaistBend} from '../src/solver/waist-bend.mjs';
import {legScreenBasis,fitVisibleLeg} from '../src/tracking/leg-project.mjs';
const u=new T.Vector3(0,1,0), id=new T.Quaternion(), deg=Math.PI/180;
const norm=Array.from({length:33},()=>new T.Vector3(0,.4,0)); norm[23].set(.13,0,0);norm[24].set(-.13,0,0);
norm[25].set(.13,-.41,.08);norm[27].set(.13,-.82,.12);
const make=(pitch,yaw)=>{
 const w=norm.map(p=>p.clone()); w[11].set(.19,.46*Math.cos(pitch),.46*Math.sin(pitch)); w[12].copy(w[11]); w[12].x=-.19;
 w.forEach(p=>p.applyAxisAngle(u,yaw));
 return {pose:{world:w,img:w.map(p=>p.clone().set(.5+p.x*.4,.5-p.y*.53333,0)),vis:Float32Array.from(w.map(()=>.98)),seen:1,hasImage:true},imageSize:{w:640,h:480},bodyCorr:id};
};
for(const yaw of [0,90,180])for(const p of [45,65]){
 const st=make(p*deg,yaw*deg), q=new T.Quaternion().setFromAxisAngle(u,yaw*deg);
 const read=measuredWaistBend(st,{measured:true,hipPair:true,shoulderPair:true,observedYaw:q},1);
 assert(Math.abs(read.pitch-p*deg)<.001);
 const motion=new WaistBend();for(let i=0;i<100;i++)motion.step(read,1+i/60,1/60,true);
 assert(motion.hip>p*deg*.33 && motion.hip<.65);
 for(let i=0;i<90;i++)motion.step(null,2.7+i/60,1/60,true);
 assert(motion.hip<.01);
}
const st=make(0,0), {pose:p}=st; p.img[25].x+=.065;p.img[25].y-=.06;p.img[27].x+=.14;p.img[27].y-=.105;
const basis=legScreenBasis(st), pure=p.world[25].clone().sub(p.world[23]);
const adjusted=fitVisibleLeg(basis,23,25,pure);
assert(adjusted.x>.18&&adjusted.z>0&&Math.abs(adjusted.length()-1)<1e-6);
p.vis[25]=.12;assert(fitVisibleLeg(basis,23,25,pure).distanceTo(pure.clone().normalize())<.001);
console.log('Eight depth/heading and leg-visibility checks passed.');
