import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3 as V,Quaternion as Q} from 'three';
import {Walk} from '../src/walk.js';
import {WALK_SPACE} from '../src/streaming-room.js';
const root=new Group(), w=new Walk(root);
const hip=new V(0,.94,0), knee=new V(0,.52,.012), foot=new V(0,.08,0);
w.prepare({restPos:n=>n.endsWith('Foot')?foot:n.endsWith('LowerLeg')?knee:hip});
function step(n=1, live=false,yaw=0){
 let body;
 for(let i=0;i<n;i++){
  const d={hips:new Q()};
  for (const s of ['left','right']) for(const b of ['UpperArm','LowerArm','UpperLeg','LowerLeg','Foot']) d[s+b]=new Q();
  body={deltas:d,offset:new V()};
  w.tick(1/60,yaw,live,body,{body:live});
  assert.ok(Object.values(d).every(q=>Math.abs(q.length()-1)<1e-5));
 }
 return body;
}
test('No automatic travel, even after extended idle',()=>{w.reset();step(500);assert.equal(root.position.length(),0)});
test('Forward motion and diagonal speed, independent of key style',()=>{
 w.reset();w.held.add('KeyW');step(48);const start=root.position.clone();step(20);const speed=start.distanceTo(root.position);assert.ok(root.position.z<-.5 && speed>.30);
 w.reset();w.held.add('ArrowUp');w.held.add('ArrowRight');step(48);const diag=root.position.clone();step(20);assert.ok(Math.abs(diag.distanceTo(root.position)-speed)<.001);assert.ok(root.position.x>0);
});
test('Room bounds, key release and centering',()=>{
 w.reset();w.held.add('KeyD');w.held.add('KeyS');step(600);assert.ok(root.position.z<WALK_SPACE.maxZ && root.position.x<WALK_SPACE.maxX);
 const p=root.position.clone();w.held.clear();step(50);assert.equal(root.position.distanceTo(p),0);assert.equal(w.weight,0);w.reset();assert.equal(root.position.length(),0);
});
test('Camera preserves upper body and resumes legs at rest',()=>{
 w.reset();w.held.add('KeyS');const d=step(17,true).deltas;
 assert.ok(d.leftUpperArm.equals(new Q()) && d.rightUpperArm.equals(new Q()));
 assert.ok(d.leftLowerLeg.angleTo(d.rightLowerLeg)>.025); assert.equal(root.rotation.y,0);
 w.held.clear();const finish=step(30,true);assert.ok(finish.deltas.leftLowerLeg.equals(new Q()));
});
test('Stance foot stays near ground and swing foot rises',()=>{
 w.reset();w.held.add('KeyS');step(17);let lift=0;
 for(let i=0;i<80;i++){
  const {deltas:d,offset}=step();
  const heights=['left','right'].map((s,index)=>{
   const ankle=hip.y+offset.y+knee.clone().sub(hip).applyQuaternion(d[s+'UpperLeg']).y+foot.clone().sub(knee).applyQuaternion(d[s+'LowerLeg']).y;
   const leg=w.legs[index];
   lift=Math.max(lift,ankle-foot.y);
   return ankle+Math.min(...[-leg.heel,leg.toe].map(z=>new V(0,-foot.y,z).applyQuaternion(d[s+'Foot']).y));
  });
  assert.ok(Math.abs(Math.min(...heights))<.008);
  assert.ok(Math.min(...heights)>-.003);
 }
 assert.ok(lift>.07);
});
test('Opposed keys cancel and orbits change travel direction',()=>{
 w.reset();w.held.add('KeyA');w.held.add('KeyD');step(20);assert.equal(root.position.length(),0);
 w.held.delete('KeyA');step(60,false,Math.PI/2);assert.ok(root.position.z<-.4);
});
test('A sprint outdoors is about 11 mph with feet that do not slide, and slower indoors',()=>{
 const run=space=>{w.reset();w.space=space;w.held.add('KeyS');w.held.add('ShiftLeft');step(space?90:45);const from=root.position.clone(),n=space?120:20;let prev=[null,null],slip=0,low=9;
  for(let i=0;i<n;i++){const {deltas:d,offset}=step();['left','right'].forEach((s,k)=>{const ankle=hip.clone().add(offset).add(knee.clone().sub(hip).applyQuaternion(d[s+'UpperLeg'])).add(foot.clone().sub(knee).applyQuaternion(d[s+'LowerLeg']));const [toe,heel]=[w.legs[k].toe,-w.legs[k].heel].map(z=>ankle.clone().add(new V(0,-foot.y,z).applyQuaternion(d[s+'Foot']))),front=toe.y<heel.y,q=front?toe:heel;low=Math.min(low,q.y);const on=q.y<.012,z=q.z+root.position.z;if(on&&prev[k]?.front===front)slip+=Math.abs(z-prev[k].z);prev[k]=on?{z,front}:null})}
  return {speed:root.position.distanceTo(from)/n*60,slip:slip/n*60,low}};
 const out=run({minX:-900,maxX:900,minZ:-900,maxZ:900}),room=run(undefined);w.space=undefined;w.reset();
 assert.ok(out.speed>4.8&&out.speed<5.4,'outdoors '+out.speed);assert.ok(out.slip<.03,'slides '+out.slip);assert.ok(out.low>-.004,'into the ground '+out.low);assert.ok(room.speed>3.2&&room.speed<4,'room '+room.speed);
});
test('On her way to a far car she runs, and walks when it is near',()=>{
 w.reset();w.space={minX:-900,maxX:900,minZ:-900,maxZ:900};const pace=(hurry,n)=>{w.auto=new V(0,0,1);w.hurry=hurry;step(n);const z=root.position.z;step(30);return (root.position.z-z)*2};
 const far=pace(1,90),near=pace(0,60);w.auto=null;w.hurry=0;w.space=undefined;w.reset();assert.ok(far>4.5,'far '+far);assert.ok(near>.9&&near<1.4,'near '+near);
});
