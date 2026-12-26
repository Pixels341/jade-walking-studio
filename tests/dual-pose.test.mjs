
import assert from 'node:assert/strict';
import * as T from 'three';
import {DualPoseFusion,pairedPoseAlignment} from '../src/tracking/dual-pose.mjs';
const source=Array.from({length:33},()=>new T.Vector3(0,-.30,0));
for(const [i,p] of Object.entries({11:[.20,-.47,0],12:[-.20,-.47,0],13:[.32,-.29,.04],14:[-.34,-.28,-.03],15:[.37,-.12,0],16:[-.35,-.12,-.03],23:[.14,0,0],24:[-.14,0,0],25:[.14,.35,-.06],26:[-.13,.39,0],27:[.14,.72,-.06],28:[-.12,.79,0]}))source[i].fromArray(p);
const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),1.25), scale=1.11, shift=new T.Vector3(.036,-.012,.026);
const pack=(time,second=false,hidden=[],drift=0)=>{
 const world=source.map((x,i)=>{
  const d=x.clone();
  if(second)d.sub(shift).applyQuaternion(q.clone().invert()).divideScalar(scale);
  if(second&&drift&&[11,12].includes(i))d.x+=drift;
  const visibility=hidden.includes(i)?.14:.95;
  if(visibility<.2)d.set(.60,.13,.90);
  return {x:d.x,y:d.y,z:d.z,visibility};
 });
 const landmarks=world.map((w,i)=>({x:second?.21:.55,y:second?.29:.65,z:0,visibility:w.visibility}));
 return {capturedAt:time,pose:{world,landmarks},hands:[second?'other':'primary'],face:{main:!second}};
};
const raw1=pack(0),raw2=pack(0,true);
const fit=pairedPoseAlignment(raw1,raw2);assert(fit&&fit.q.angleTo(q)<.00001&&Math.abs(fit.scale-scale)<.00001);
const f=new DualPoseFusion();assert(!f.calibrate(100).ok);
for(let i=0;i<9;i++){
 f.updatePrimary(pack(100+i*35),112+i*35); 
 f.updateSecondary(pack(110+i*35,true),128+i*35);
}
assert(f.calibrate(400).ok);
const primary=pack(430,false,[25,27]),second=pack(444,true);
f.updateSecondary(second,469);
const fused=f.fuse(primary,480);
for(const j of [25,27]){
 assert(fused.pose.secondary[j]);
 assert(new T.Vector3(fused.pose.world[j].x,fused.pose.world[j].y,fused.pose.world[j].z).distanceTo(source[j])<.00001);
 assert(fused.pose.landmarks[j].x===primary.pose.landmarks[j].x&&fused.pose.landmarks[j].y===primary.pose.landmarks[j].y);
}
assert(fused.hands===primary.hands&&fused.face===primary.face&&fused.pose.world[23]===primary.pose.world[23]);
assert(f.fuse(primary,900)===primary);
assert(f.fuse(pack(579,false,[25,27]),600).pose.secondary===undefined);
f.updateSecondary(pack(700,true,[27]),722);
assert(f.fuse(pack(710,false,[27]),726).pose.secondary===undefined);
f.updateSecondary(pack(760,true,[],.47),775);
assert(f.fuse(pack(773,false,[27]),783).pose.secondary===undefined);
f.clearCalibration();
assert(f.fuse(primary,480)===primary);
console.log('9 dual-pose cases passed: calibrated rotation/scale, multiple pairs, primary XY preserved, face/hands original, stale and unpaired rejection, weak secondary blocked, mismatched alignment blocked, explicit clear.');
