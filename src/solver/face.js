import { approach, clamp, clamp01, lerp, remap01 } from '../math.js';

// The 52 ARKit blendshape names (as used by MediaPipe and "Perfect Sync" avatars).
export const ARKIT_NAMES = [
  'browDownLeft', 'browDownRight', 'browInnerUp', 'browOuterUpLeft', 'browOuterUpRight',
  'cheekPuff', 'cheekSquintLeft', 'cheekSquintRight',
  'eyeBlinkLeft', 'eyeBlinkRight', 'eyeLookDownLeft', 'eyeLookDownRight', 'eyeLookInLeft', 'eyeLookInRight',
  'eyeLookOutLeft', 'eyeLookOutRight', 'eyeLookUpLeft', 'eyeLookUpRight', 'eyeSquintLeft', 'eyeSquintRight',
  'eyeWideLeft', 'eyeWideRight',
  'jawForward', 'jawLeft', 'jawOpen', 'jawRight',
  'mouthClose', 'mouthDimpleLeft', 'mouthDimpleRight', 'mouthFrownLeft', 'mouthFrownRight', 'mouthFunnel',
  'mouthLeft', 'mouthLowerDownLeft', 'mouthLowerDownRight', 'mouthPressLeft', 'mouthPressRight', 'mouthPucker',
  'mouthRight', 'mouthRollLower', 'mouthRollUpper', 'mouthShrugLower', 'mouthShrugUpper', 'mouthSmileLeft',
  'mouthSmileRight', 'mouthStretchLeft', 'mouthStretchRight', 'mouthUpperUpLeft', 'mouthUpperUpRight',
  'noseSneerLeft', 'noseSneerRight', 'tongueOut',
];

export const EMOTIONS = ['happy', 'angry', 'sad', 'relaxed', 'surprised'];

const avg = (a = 0, b = 0) => (a + b) / 2;

export class FaceSolver {
  constructor() {
    this.emotion = null;
    this.emotionWeight = Object.fromEntries(EMOTIONS.map((e) => [e, 0]));
    this.nextBlink = 2.4;
    this.glance = 0;
    this.smileAt=1.2;
    this.smileStart=-8;
    this.smileAmount=.35;
    this.jaw=0;
    this.pressure=0;
    this.blinkT = -1;
  }

  /** Hotkey expression. Pressing the active one again (or 'neutral') clears it. */
  setEmotion(name) {
    this.emotion = !name || name === 'neutral' || this.emotion === name ? null : name;
    return this.emotion;
  }

  /**
   * @returns {{ values: Map<string, number>, look: { yaw: number, pitch: number }, perfectSync: boolean }}
   */
  solve(track, avatar, s, now, dt, stance = null) {
    const values = new Map();
    const add = (name, v) => {
      if (!avatar.hasExpression(name)) return;
      values.set(name, Math.max(values.get(name) ?? 0, clamp01(v)));
    };

    for (const e of EMOTIONS) {
      this.emotionWeight[e] = approach(this.emotionWeight[e], this.emotion === e ? 1 : 0, 12, dt);
    }
    const emo = { ...this.emotionWeight };

    const look = { yaw: 0, pitch: 0 };
    const faceOn = s.trackFace && !track.bodyFacingAway && track.active(track.face, now);
    const usePerfectSync = !!(s.perfectSync && avatar.perfectSync);

    if (faceOn) {
      const b = track.face.blend;
      const lo = lerp(0.45, 0.15, s.blinkSensitivity);
      let bl = remap01(b.eyeBlinkLeft ?? 0, lo, lo + 0.3);
      let br = remap01(b.eyeBlinkRight ?? 0, lo, lo + 0.3);
      if (s.linkEyes) bl = br = avg(bl, br);
      const gain = lerp(0.6, 2, s.mouthSensitivity);

      if (s.autoEmotions) {
        const smile = remap01(avg(b.mouthSmileLeft, b.mouthSmileRight), 0.35, 0.8);
        const surprised = Math.min(remap01(b.browInnerUp ?? 0, 0.35, 0.75), remap01(avg(b.eyeWideLeft, b.eyeWideRight), 0.1, 0.4));
        const angry = remap01(avg(b.browDownLeft, b.browDownRight), 0.3, 0.7) * (1 - smile);
        const sad = remap01(avg(b.mouthFrownLeft, b.mouthFrownRight), 0.15, 0.5) * (1 - smile);
        emo.happy = Math.max(emo.happy, smile * 0.9);
        emo.surprised = Math.max(emo.surprised, surprised * 0.9);
        emo.angry = Math.max(emo.angry, angry * 0.8);
        emo.sad = Math.max(emo.sad, sad * 0.8);
      }

      if (usePerfectSync) {
        for (const [ark, expr] of Object.entries(avatar.perfectSync)) {
          let v = b[ark] ?? 0;
          if (ark === 'eyeBlinkLeft') v = bl;
          else if (ark === 'eyeBlinkRight') v = br;
          else if (ark.startsWith('mouth') || ark.startsWith('jaw')) v *= gain;
          values.set(expr, clamp01(v));
        }
      } else {
        if (avatar.hasExpression('blinkLeft') && avatar.hasExpression('blinkRight')) {
          add('blinkLeft', bl);
          add('blinkRight', br);
        } else {
          add('blink', avg(bl, br));
        }

        // Mouth shapes -> the five VRM vowels.
        // Fast openings and a compliant close reduce flicker at the lip line.
        const input=remap01((b.jawOpen ?? 0)*gain,.028,.55);
        this.jaw=approach(this.jaw,input,input>this.jaw?42:34,dt);
        const jaw=this.jaw;
        const funnel = remap01((b.mouthFunnel ?? 0) * gain, 0.05, 0.5);
        const pucker = remap01((b.mouthPucker ?? 0) * gain, 0.12, 0.65);
        const smile = remap01(avg(b.mouthSmileLeft, b.mouthSmileRight) * gain, 0.1, 0.6);
        const stretch = remap01(avg(b.mouthStretchLeft, b.mouthStretchRight) * gain, 0.03, 0.3);
        const pressure=clamp01(Math.max(b.mouthClose??0,avg(b.mouthPressLeft,b.mouthPressRight)*.68));
        this.pressure=approach(this.pressure,pressure,32,dt);
        const open=clamp01(jaw-this.pressure*.84);
        if (stance?.jade && !this.emotion) add('happy',smile*(.88-.32*open));
        const v = {
          aa: open * (1 - Math.max(funnel, pucker) * 0.8),
          oh: funnel * clamp01(open * 1.5 + 0.15),
          ou: pucker * (1 - funnel * 0.6) * 0.9,
          ee: Math.max(stretch, smile * 0.5) * clamp01(open * 2) * 0.8,
          ih: Math.max(stretch, smile) * (1 - open) * 0.45,
        };
        const strongest = Math.max(...EMOTIONS.filter(e=>e!=='happy'||!stance?.jade).map(e=>emo[e]));
        const total = v.aa + v.oh + v.ou + v.ee + v.ih;
        const scale = (total > 1 ? 1 / total : 1) * (1 - strongest * 0.4);
        for (const [k, val] of Object.entries(v)) add(k, val * scale);
      }

      if (s.eyeGaze) {
        const h = avg(b.eyeLookOutLeft, b.eyeLookInRight) - avg(b.eyeLookInLeft, b.eyeLookOutRight);
        const vert = avg(b.eyeLookUpLeft, b.eyeLookUpRight) - avg(b.eyeLookDownLeft, b.eyeLookDownRight);
        // three-vrm: positive yaw looks to the avatar's left, positive pitch looks down
        look.yaw = clamp(h * 1.6, -1, 1) * 25;
        look.pitch = -clamp(vert * 1.6, -1, 1) * 18;
      }
    } else {
      this.jaw=0;
      this.pressure=0;
      // Relaxed lips follow the breath, never a simulated speech loop.
      if (stance?.jade) {
        const t=stance.t, effort=stance.effort, phase=stance.breathPhase;
        if (t>=this.smileAt || t<this.smileStart) {
          this.smileStart=t;
          this.smileAmount=.27+.17*Math.random();
          this.smileAt=t+6+Math.random()*6;
        }
        const duration=t-this.smileStart;
        const soft=x=>{x=clamp01(x);return x*x*(3-2*x)};
        const smile=this.smileAmount*soft(duration/.92)*soft((3.55-duration)/1.55);
        const air=soft((.75+Math.sin(phase-1.04))/1.75);
        const exhale=soft((Math.sin(phase-1.30)+.3)/1.3);
        const openness=(.026*air+.021*effort+.111*effort*air)*(1-.4*smile);
        if(!this.emotion) {
          add('happy',(.053+smile+.024*Math.sin(t*1.14))*(1-.62*effort));
          add('aa',openness);
          add('ih',.012*(1-air)+.022*smile);
          add('oh',(.006+.026*effort)*exhale);
        }
        if(stance.glance!==this.glance){
          this.glance=stance.glance;
          if(this.nextBlink<1.65)this.nextBlink=.035;
        }
      }
      this.nextBlink -= dt;
      if (this.nextBlink <= 0) {
        this.blinkT = 0;
        this.nextBlink = 2 + Math.random() * 4;
      }
      if (this.blinkT >= 0) {
        this.blinkT += dt;
        const x = this.blinkT;
        const strength = Math.min(1, x/.067, Math.max(0,(.224-x)/.128));
        if (x >= .224) this.blinkT = -1;
        else if (avatar.hasExpression('blinkLeft') && avatar.hasExpression('blinkRight')) {
          add('blinkLeft', strength);
          add('blinkRight', strength);
        } else add('blink', strength);
      }
    }

    for (const e of EMOTIONS) if (emo[e] > 0.001) add(e, emo[e]);
    return { values, look, perfectSync: usePerfectSync };
  }
}
