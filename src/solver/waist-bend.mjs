import {approach,clamp} from '../math.js';
const ANGLES=[11,12,23,24], START=.32;
const sane=x=>x?.isVector3&&x.toArray().every(Number.isFinite);
const soft=(x)=>{const p=clamp(x,0,1);return p*p*(3-2*p);};

/** Single-camera hinge inferred from visible shoulder/hip centers, not head,
 * ankles or brightness. Move the torso vector into anatomical heading, so a
 * rear-facing bend is treated the same way without reversing the knee solver. */
export function measuredWaistBend(track,heading,now){
  const p=track?.pose;
  if(!p||!heading?.measured||!heading.hipPair||!heading.shoulderPair||now-p.seen>.22||now<p.seen-.024)return null;
  const w=p.world,v=p.vis;
  if(!ANGLES.every(i=>(v[i]??0)>.51&&sane(w[i])))return null;
  if(p.hasImage&&ANGLES.some(i=>!p.secondary?.[i]&&(!p.img[i]||p.img[i].x<.012||p.img[i].x>.988||p.img[i].y<.012||p.img[i].y>.988)))return null;
  const hips=w[23].clone().lerp(w[24],.5), chest=w[11].clone().lerp(w[12],.5);
  const local=chest.sub(hips).applyQuaternion(heading.observedYaw.clone().invert()), length=local.length();
  if(!(length>.22&&length<.80)||local.y<.075||Math.abs(local.x)>length*.68)return null;
  const pitch=clamp(Math.atan2(local.z,local.y),-.7,1.35);
  const confidence=clamp((Math.min(...ANGLES.map(i=>v[i]))-.50)/.29,0,1);
  return {pitch,confidence};
}

export class WaistBend{
  constructor(){this.hip=0;this.chestMix=0;this.hipTarget=0;this.mixTarget=0;this.last=-Infinity;}
  step(sample,now,dt,enabled){
    if(enabled&&sample){
      this.last=now;
      // Modest flex stays in the lower back. Deeper true hip hinges share
      // more forward pitch at the pelvis without changing global leg aim.
      this.hipTarget=clamp((sample.pitch-START)*.72,0,.60)*sample.confidence;
      this.mixTarget=soft((sample.pitch-START)/.42)*sample.confidence;
    }
    const hold=enabled&&now-this.last<.16;
    this.hip=approach(this.hip,hold?this.hipTarget:0,hold?12:8,clamp(dt,0,.095));
    this.chestMix=approach(this.chestMix,hold?this.mixTarget:0,hold?12:8,clamp(dt,0,.095));
    return this;
  }
}
