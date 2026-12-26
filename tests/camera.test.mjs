import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CameraTracker} from '../src/tracking/camera.js';
class Video {
 load(){} pause(){} removeAttribute(){} requestVideoFrameCallback(){} async play(){}
}
globalThis.HTMLVideoElement=Video;
globalThis.document={createElement:()=>new Video()};
const calls=[];
const media={getUserMedia(o){calls.push(o);return Promise.resolve(makeStream())}};
Object.defineProperty(navigator,'mediaDevices',{value:media});
function makeStream(){
 const track={stop(){this.stopped=true},addEventListener(type,cb){this[type]=cb}};
 return {getTracks:()=>[track],getVideoTracks:()=>[track],track};
}
test('Video opens independently, stops on disconnect and never requests audio',async()=>{
 let error='';
 const c=new CameraTracker({onError:e=>{error=e}});
 try{
  await c.startCamera('webcam','640x480');
  const s=c.stream;
  assert.equal(c.active,true);assert.equal(c.ready,false);
  assert.equal(calls[0].audio,false);assert.deepEqual(calls[0].video.deviceId,{exact:'webcam'});
  s.track.ended();assert.ok(error.includes('disconnected'));assert.equal(c.active,false);assert.ok(s.track.stopped);
 }finally{c.stop()}
});
test('Cancellation stops a late arriving camera stream',async()=>{
 const c=new CameraTracker({});const s=makeStream();
 media.getUserMedia=async()=>s;
 const started=c.startCamera('','1280x720');c.stop();await started;
 assert.equal(c.active,false);assert.equal(c.stream,null);assert.ok(s.track.stopped);
});
test('Worker error before ready triggers a fresh CPU attempt',async()=>{
 globalThis.window={jadeTrackingAssets:async()=>({wasm:{js:'test',bin:[]}})};
 const attempts=[];
 globalThis.Worker=class{
  terminate(){}
  postMessage(msg){attempts.push(msg.gpu);queueMicrotask(()=>msg.gpu?this.onerror({message:'test GPU failure'}):this.onmessage({data:{type:'ready',delegates:['CPU']}}))}
 };
 const c=new CameraTracker({});
 await c.init({gpu:true,enable:{face:true},poseModel:'full'});
 assert.ok(c.ready);assert.deepEqual(attempts,[true,false]);assert.deepEqual(c.delegates,['CPU']);
});
test('Body and hands have their own worker, always get the newest picture, and every part counts at once',async()=>{
 const workers=[];
 globalThis.Worker=class{
  constructor(){this.sent=[];workers.push(this)}
  terminate(){}
  postMessage(msg){if(msg.type==='init')queueMicrotask(()=>this.onmessage({data:{type:'ready',delegates:['GPU']}}));else this.sent.push(msg)}
 };
 globalThis.createImageBitmap=async()=>({close(){}});
 const seen=[],c=new CameraTracker({onResult:r=>seen.push(r)});
 await c.init({gpu:true,enable:{pose:true,face:true,hands:true},poseModel:'full'});
 assert.equal(workers.length,2);
 Object.assign(c.video,{readyState:4,videoWidth:640,currentTime:0});c._startSource=null;c.stream=null;c.running=true;
 const tick=()=>new Promise(r=>setTimeout(r,2)),[body,hands]=workers;
 c._picture({});await tick();assert.equal(body.sent.length,1);assert.equal(hands.sent.length,1);
 c._picture({});c._picture({});await tick();assert.equal(body.sent.length,1);                    // still busy with the first
 const f=body.sent[0],pose={landmarks:[{x:.5,y:.5,z:0,visibility:1}],world:[]};
 body.onmessage({data:{type:'part',part:'pose',value:pose,frameId:f.frameId,capturedAt:f.at,width:640,height:480}});
 assert.equal(seen.at(-1).pose,pose);assert.equal(seen.at(-1).handsSampled,false);
 body.onmessage({data:{type:'result',frameId:f.frameId,capturedAt:f.at,result:{hands:[],handsSampled:false,width:640,height:480}}});await tick();
 assert.equal(body.sent.length,2);assert.equal(c._lanes[0].shot,3);                               // the newest one, not the second
 const h=hands.sent[0];hands.onmessage({data:{type:'result',frameId:h.frameId,capturedAt:h.at,result:{hands:[{label:'Left'}],handsSampled:true,width:640,height:480}}});await tick();
 assert.equal(seen.at(-1).hands.length,1);assert.equal(seen.at(-1).associationPose,pose);assert.equal(hands.sent.length,2);
 c.stop();
});
