import test from 'node:test';
import assert from 'node:assert/strict';
import {Group, Vector3 as V, Quaternion as Q} from 'three';
import {FaceSolver} from '../src/solver/face.js';
import {DEFAULTS} from '../src/settings.js';
import {Walk} from '../src/walk.js';
const avatar={title:'Jade',hasExpression:()=>true,restPos:n=>new V(0,n.endsWith('Foot')?.08:n.endsWith('LowerLeg')?.52:.94,0)};
test('Run blends, chest counters hips, tracking takes over, no drift after stopping',()=>{
 const root=new Group(),w=new Walk(root);w.prepare(avatar);
 function step(live=false){
  const d={};
  for(const name of ['hips','spine','neck','head','chest','upperChest','leftFoot','rightFoot','leftUpperLeg','rightUpperLeg','leftLowerLeg','rightLowerLeg'])d[name]=new Q();
  w.tick(1/60,0,live,{deltas:d,offset:new V()},{face:live,body:live});
  for(const q of Object.values(d))assert.ok(Math.abs(q.length()-1)<1e-6);
  return d;
 }
 w.held.add('ShiftLeft');for(let i=0;i<60;i++)step();
 assert.equal(root.position.length(),0);
 w.held.add('KeyS');let twist=0,air=0;
 for(let i=0;i<65;i++){
  const d=step();
  if(i>25){
   twist=Math.max(twist,d.hips.angleTo(d.upperChest));
   if(w.contacts.every(c=>c.t>.38))air++;
  }
 }
 assert.equal(w.run,1);assert.ok(air>0 && twist>.27 && root.position.z>1.45);
 const d=step(true);for(const k of ['chest','head','neck'])assert.ok(d[k].equals(new Q()));
 w.held.clear();for(let i=0;i<60;i++)step();
 const p=root.position.clone();for(let i=0;i<120;i++)step();
 assert.equal(w.run,0);assert.equal(w.weight,0);assert.ok(p.equals(root.position));
});
test('Breath, effort, smile, and live facial data control jaw and cheeks',()=>{
 const face=new FaceSolver(),track={face:{blend:{}},active:()=>false};
 const solve=(t,effort=0,breathPhase=2.61)=>face.solve(track,avatar,{...DEFAULTS,trackFace:true},t,1/60,{jade:true,t,effort,breathPhase,glance:0}).values;
 const base=solve(.1);
 assert.ok(base.get('aa')>solve(.2,0,5.75).get('aa'));
 assert.ok(solve(.4,1).get('aa')>base.get('aa'));
 solve(1.3);assert.ok(solve(2.5).get('happy')>.27);
 track.active=()=>true;const neutral=solve(2.6);
 assert.equal(neutral.get('aa'),0);assert.equal(neutral.get('happy'),0);
 track.face.blend={jawOpen:.58,mouthSmileLeft:.9,mouthSmileRight:.9};
 const live=solve(2.7);assert.ok(live.get('aa')>.1 && live.get('happy')>.4);
});
