import * as THREE from 'three';
import { BodyHeading } from './body-heading.mjs';
import { HandVisibility, torsoRisk, safeUpper, blendArms, wristFromImage } from './hand-occlusion.mjs';
import { detailedPalm, solveWrist } from './wrist-motion.mjs';
import { FaceReachBlend, retargetFaceArm } from './face-reach.mjs';
import { ShoulderDetail, shoulderSample, shoulderCalibration } from './shoulder-detail.mjs';
import { RearLegEvidence, LegPoseHold, PelvicSway, capturePelvicSway, lumbarDistribution } from './full-body-detail.mjs';
import { WaistBend, measuredWaistBend } from './waist-bend.mjs';
import { IKGuide, FootPlant, solveTwoBone, modelJoint, retargetByPoints } from './limb-ik.mjs';
import { Collars, hingeTrust, palmRoll, restLimbs } from '../anatomy.mjs';
import { legScreenBasis, fitVisibleLeg } from '../tracking/leg-project.mjs';
import { captureRoomReference, RoomMotion } from './room-motion.mjs';
import {
  FORWARD, IDENTITY, RIGHT, UP,
  alignQuat, approach, axisAngle, clamp, dir, limitAngle, midpoint, palmNormal, signedAngle, slerpQ, swingQuat, vec,
} from '../math.js';

const SIDES = ['left', 'right'];

// MediaPipe pose indices for each avatar side (TrackingState already swapped them for mirror mode).
const LM = {
  left: { shoulder: 11, elbow: 13, wrist: 15, pinky: 17, index: 19, hip: 23, knee: 25, ankle: 27, heel: 29, toe: 31, ear: 7 },
  right: { shoulder: 12, elbow: 14, wrist: 16, pinky: 18, index: 20, hip: 24, knee: 26, ankle: 28, heel: 30, toe: 32, ear: 8 },
};

// Finger bones and the hand-landmark chain that drives them.
const FINGERS = [
  { bones: ['ThumbMetacarpal', 'ThumbProximal', 'ThumbDistal'], lm: [1, 2, 3, 4], thumb: true, relax: [0, 0, 0] },
  { bones: ['IndexProximal', 'IndexIntermediate', 'IndexDistal'], lm: [5, 6, 7, 8], relax: [0.15, 0.2, 0.15] },
  { bones: ['MiddleProximal', 'MiddleIntermediate', 'MiddleDistal'], lm: [9, 10, 11, 12], relax: [0.2, 0.25, 0.15] },
  { bones: ['RingProximal', 'RingIntermediate', 'RingDistal'], lm: [13, 14, 15, 16], relax: [0.25, 0.3, 0.2] },
  { bones: ['LittleProximal', 'LittleIntermediate', 'LittleDistal'], lm: [17, 18, 19, 20], relax: [0.3, 0.35, 0.2] },
];

// Nose direction relative to the ears for a neutral head (nose sits a little lower than the ears).
const HEAD_FWD_REST = vec(0, -0.3, 1).normalize();
const BACKWARD = vec(0, 0, -1);

/**
 * Turns tracked landmarks into per-bone world-space rotation deltas.
 * Every bone is aimed at its tracked direction, with a second vector
 * (elbow/knee hinge, palm normal…) fixing the twist around the bone.
 */
export class BodySolver {
  constructor() {
    this.avatar = null;
    this.reset();
  }

  reset() {
    this.room = new RoomMotion();
    this.heading = new BodyHeading();
    this.full = false;
    this.fullTimer = 0;
    this.wideLegOn = { left: false, right: false };
    this.w = { body: 0, head: 0, legs: 0 };
    this.armOn = { left: false, right: false };
    this.armW = { left: 0, right: 0 };
    this.handW = { left: 0, right: 0 };
    this.handVisibility = { left: new HandVisibility(), right: new HandVisibility() };
    this.lastArm = { left: null, right: null };
    this.lastArmStamp = { left: -Infinity, right: -Infinity };
    this.lastHandPoints = { left: null, right: null };
    this.lastPalm = { left: null, right: null };
    this.faceReach = { left: new FaceReachBlend(), right: new FaceReachBlend() };
    this.shoulderDetail = new ShoulderDetail();
    this.collars = new Collars();
    this.legEvidence = new RearLegEvidence();
    this.pelvicSway = new PelvicSway();
    this.waistBend = new WaistBend();
    this.armIK={left:new IKGuide(),right:new IKGuide()};
    this.legIK={left:new IKGuide(),right:new IKGuide()};
    this.plantIK={left:new FootPlant(),right:new FootPlant()};
    this.ikStatus={leftHand:false,rightHand:false,leftLeg:false,rightLeg:false,leftPlant:false,rightPlant:false};
    this.legPose = {left:new LegPoseHold(),right:new LegPoseHold()};
    this.pelvicTilt = new THREE.Quaternion();
    this.lastPelvicTilt = new THREE.Quaternion();
    this.lastPelvicAt=-Infinity;
    this.legW = { left: 0, right: 0 };
    this.headTarget = new THREE.Quaternion();
    this.status = { body: false, face: false, left: false, right: false, legs: false, full: false };
  }

  /** Reads the avatar's rest pose once per model. */
  prepare(avatar) {
    this.avatar = avatar;
    this.reset();
    const A = avatar;
    const P = (n) => A.restPos(n);
    const d = (a, b) => (P(a) && P(b) ? dir(P(a), P(b)) : null);
    const R = {};
    R.hipsSide = d('rightUpperLeg', 'leftUpperLeg') ?? RIGHT.clone();
    R.shoulderSide = d('rightUpperArm', 'leftUpperArm') ?? RIGHT.clone();
    R.spine = ['spine', 'chest', 'upperChest'].filter((b) => A.has(b));
    R.top = R.spine.at(-1) ?? 'hips';
    R.arm = {};
    R.limbs = restLimbs(A);
    R.leg = {};
    R.fingers = {};

    for (const side of SIDES) {
      const n = (b) => `${side}${b}`;
      const sgn = side === 'left' ? 1 : -1;

      // ---- arm ----
      const a0U = d(n('UpperArm'), n('LowerArm')) ?? vec(sgn, 0, 0);
      const a0L = d(n('LowerArm'), n('Hand')) ?? a0U.clone();
      // Elbow hinge in T-pose: the forearm folds forward.
      const n0 = new THREE.Vector3().crossVectors(a0U, FORWARD).normalize();
      const hand = P(n('Hand'));
      const idx = P(n('IndexProximal')) ?? P(n('MiddleProximal'));
      const lit = P(n('LittleProximal')) ?? P(n('RingProximal'));
      const mid = P(n('MiddleProximal')) ?? P(n('RingProximal')) ?? P(n('IndexProximal'));
      const hand0 = hand && mid ? dir(hand, mid) : a0L.clone();
      let palm0 = vec(0, -1, 0);
      if (hand && idx && lit && idx.distanceToSquared(lit) > 1e-8) {
        palm0 = palmNormal(side, idx.clone().sub(hand), lit.clone().sub(hand));
      }
      palm0.projectOnPlane(hand0);
      palm0 = palm0.lengthSq() > 1e-6 ? palm0.normalize() : vec(0, -1, 0);
      R.arm[side] = { a0U, a0L, n0, hand0, palm0 };

      // ---- fingers ----
      R.fingers[side] = FINGERS.map((f) => {
        const names = f.bones.map(n);
        if (!A.has(names[0])) return null;
        const dirs = [];
        for (let i = 0; i < 3; i++) {
          let v = null;
          if (i < 2 && A.has(names[i]) && A.has(names[i + 1])) v = d(names[i], names[i + 1]);
          if (!v && i > 0) v = dirs[i - 1].clone();
          if (!v) v = hand0.clone();
          dirs.push(v);
        }
        let curl0 = new THREE.Vector3().crossVectors(dirs[0], palm0);
        curl0 = curl0.lengthSq() > 1e-8 ? curl0.normalize() : vec(0, 0, sgn);
        return { ...f, names, dirs, curl0 };
      });

      // ---- leg ----
      const t0 = d(n('UpperLeg'), n('LowerLeg')) ?? vec(0, -1, 0);
      const s0 = d(n('LowerLeg'), n('Foot')) ?? t0.clone();
      // Knee hinge: the shin folds backwards.
      const k0 = new THREE.Vector3().crossVectors(t0, BACKWARD).normalize();
      const foot = P(n('Foot'));
      const toes = P(n('Toes'));
      let f0 = toes && foot ? toes.clone().sub(foot).setY(0) : FORWARD.clone();
      if (f0.lengthSq() < 1e-6) f0 = FORWARD.clone();
      f0.normalize();
      const footLen = toes && foot ? clamp(toes.distanceTo(foot) * 1.5, 0.1, 0.3) : 0.16;
      R.leg[side] = {
        t0, s0, k0, f0,
        heel0: foot ? vec(foot.x, 0, foot.z - 0.03) : null,
        toe0: foot ? vec(foot.x + f0.x * footLen, 0, foot.z + f0.z * footLen) : null,
      };
    }
    this.R = R;
  }

  /**
   * @returns {{ deltas: Record<string, THREE.Quaternion>, offset: THREE.Vector3 }}
   */
  solve(track, s, now, dt) {
    const A = this.avatar;
    const R = this.R;
    if (!A) return null;
    const D = {};
    // Landmark arrays always hold the last known values, so limbs can blend
    // smoothly back to idle after the person leaves the frame.
    const W = track.pose.world;
    const vis = track.pose.vis;
    const bodyOn = s.trackBody && track.active(track.pose, now);
    const heading=this.heading.update(W,vis,bodyOn,now,dt);
    track.bodyFacingAway=heading.rear;
    const faceOn = s.trackFace && !heading.rear && track.active(track.face, now);
    const legEvidence=bodyOn?this.legEvidence.frame(track.pose,heading,now):{left:null,right:null};

    // ---------- upper body vs full body ----------
    const wide = s.wideShot === true;
    for (const side of SIDES) {
      const L = LM[side];
      const onScreen = (i) => {
        const p = track.pose.img[i];
        return !!track.pose.secondary?.[i] || p && p.x > .012 && p.x < .988 && p.y > .012 && p.y < .988;
      };
      const usable = bodyOn && onScreen(L.knee) && onScreen(L.ankle)
        && vis[L.hip] > .23 && vis[L.knee] > (this.wideLegOn[side] ? .28 : .44)
        && vis[L.ankle] > (this.wideLegOn[side] ? .25 : .4);
      this.wideLegOn[side] = !!usable;
    }
    const legsSeen=wide?!!(legEvidence.left||legEvidence.right):!!(legEvidence.left&&legEvidence.right);
    if (s.bodyMode === 'full') this.full = true;
    else if (s.bodyMode === 'upper') this.full = false;
    else {
      this.fullTimer = clamp(this.fullTimer + (legsSeen ? dt : -dt), -0.6, 0.6);
      if (this.fullTimer > 0.3) this.full = true;
      else if (this.fullTimer < -0.3) this.full = false;
    }
    const full = this.full && s.trackLegs && bodyOn;
    this.w.body = approach(this.w.body, bodyOn ? 1 : 0, s.fastResponse?10:6, dt);
    this.w.legs = approach(this.w.legs, full ? 1 : 0, s.fastResponse?9:6, dt);

    // ---------- head target ----------
    let headWanted = 0;
    if (faceOn) {
      this.headTarget.copy(track.face.quat);
      headWanted = 1;
    } else if (bodyOn && !heading.rear && vis[7] > 0.5 && vis[8] > 0.5 && vis[0] > 0.5) {
      const earMid = midpoint(W[7], W[8]);
      alignQuat(RIGHT, HEAD_FWD_REST, W[7].clone().sub(W[8]), W[0].clone().sub(earMid), this.headTarget);
      headWanted = 0.8;
    }
    this.w.head = approach(this.w.head, headWanted, s.fastResponse?12:6, dt);

    // ---------- hips & torso ----------
    // Heading is independent of leg mode. Limit only RELATIVE torso twist,
    // never the avatar's orientation around the physical floor.
    const localHip = new THREE.Quaternion(), localChest = new THREE.Quaternion();
    const undoHeading=heading.observedYaw.clone().invert();
    const bendOn=bodyOn&&s.trackWaistBend!==false;
    const hinge=this.waistBend.step(bendOn?measuredWaistBend(track,heading,now):null,now,dt,bendOn);
    if (bodyOn && heading.measured) {
      const midHip = midpoint(W[23], W[24]), midSh=midpoint(W[11], W[12]);
      const torsoUp=heading.hipPair&&heading.shoulderPair
        ?midSh.clone().sub(midHip).normalize():UP.clone();
      if(heading.hipPair) {
        const side=W[23].clone().sub(W[24]).applyQuaternion(undoHeading);
        // The hip line provides its own roll and rotation; shoulder lean does not tilt the pelvis.
        const up=s.trackPelvisDetail===false?torsoUp.clone().applyQuaternion(undoHeading):UP;
        alignQuat(R.hipsSide,UP,side,up,localHip);
        limitAngle(localHip,IDENTITY,.6);
      }
      if(heading.shoulderPair) {
        const priorLean = full ? 1 : clamp(0.35 + Math.min(vis[23],vis[24]) * 0.5, 0.35, 0.8);
        const lean=priorLean+(1-priorLean)*hinge.chestMix;
        const up=UP.clone().lerp(torsoUp,lean).normalize().applyQuaternion(undoHeading);
        alignQuat(R.shoulderSide, UP, W[11].clone().sub(W[12]).applyQuaternion(undoHeading),up,localChest);
      } else localChest.copy(localHip);
    }
    const pelvisDetail=s.trackPelvisDetail!==false;
    if(pelvisDetail&&bodyOn&&heading.measured&&heading.hipPair){
      this.lastPelvicTilt.copy(localHip);
      this.lastPelvicAt=now;
    }
    const evidence=pelvisDetail&&bodyOn&&now-this.lastPelvicAt<.18;
    const pelvicGoal=evidence?this.lastPelvicTilt:IDENTITY;
    this.pelvicTilt.slerp(pelvicGoal,1-Math.exp(-Math.min(dt,.10)*(evidence?12:7)));
    const hipTilt=pelvisDetail?this.pelvicTilt.clone():slerpQ(IDENTITY,localHip,this.w.legs);
    const chestTilt=slerpQ(IDENTITY,localChest,this.w.body);
    if (this.w.body < 0.999) {
      // Keep the last known turn while someone is genuinely out of view;
      // only the small local lean resolves back to a neutral idle.
      const breathe = axisAngle(RIGHT, Math.sin(now * 2.1) * 0.012);
      chestTilt.slerp(breathe,1-this.w.body);
    }
    const bendTilt=hipTilt.clone().multiply(axisAngle(RIGHT,hinge.hip));
    limitAngle(chestTilt,bendTilt,1.2);
    const DhipsSupport=heading.turn.clone().multiply(hipTilt);
    const Dh=heading.turn.clone().multiply(bendTilt);
    const Dc=heading.turn.clone().multiply(chestTilt);

    D.hips = Dh;
    lumbarDistribution(D,Dh,Dc,R.spine,pelvisDetail);
    const Dtop = D[R.top] ?? Dh;
    const shouldersOn=s.trackShoulders!==false&&bodyOn;
    const shoulderInput=shouldersOn?shoulderSample(track,now):null;
    Object.assign(D,this.shoulderDetail.solve(A,Dtop,shoulderInput,shouldersOn,s.calibration?.shoulders,dt));

    // ---------- neck & head ----------
    const Dhead = slerpQ(Dtop, this.headTarget, heading.rear ? 0 : this.w.head);
    limitAngle(Dhead, Dtop, 1.3);
    if (A.has('neck')) D.neck = slerpQ(Dtop, Dhead, 0.4);
    D.head = Dhead;

    const useIK=s.trackIK!==false&&bodyOn;
    this.ikStatus={leftHand:false,rightHand:false,leftLeg:false,rightLeg:false,leftPlant:false,rightPlant:false};
    // ---------- arms, hands, fingers ----------
    for (const side of SIDES) {
      const L = LM[side];
      const sgn = side === 'left' ? 1 : -1;
      // relaxed pose: arms hanging at the sides, palms facing the legs
      const uI = vec(sgn * 0.3, -1, 0.02).normalize().applyQuaternion(Dtop);
      const fI = vec(sgn * 0.12, -1, 0.3).normalize().applyQuaternion(Dtop);
      const palmI = vec(-sgn, 0, 0.2).normalize().applyQuaternion(Dtop);
      const idle = A.title?.startsWith('Jade') ? {
        upper:Dtop.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.055,0,sgn*.085))),
        lower:Dtop.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-.13,0,-sgn*.025))),
        hand:Dtop.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-.064,-sgn*.05,0))),
      } : this._solveArm(side, uI, fI, fI, palmI, 1);

      const hand = track.hands[side];
      const gate = this.handVisibility[side];
      const usageWindow = gate.window(hand.period,hand.misses);
      const candidate = s.trackHands && bodyOn && now-hand.seen<=usageWindow && (hand.misses??0)<2 ? detailedPalm(hand.world, side) : null;
      const elbowVis = bodyOn ? Math.min(vis[L.shoulder],vis[L.elbow]) : 0;
      const inFrame = (i) => {
        const p = track.pose.img[i];
        return !track.pose.hasImage || !!track.pose.secondary?.[i] || !!p && p.x>.008 && p.x<.992 && p.y>.008 && p.y<.992;
      };
      const threshold = this.armOn[side] ? .32 : .47;
      const elbowVisible = elbowVis>threshold && inFrame(L.elbow);
      const poseWrist = elbowVisible && inFrame(L.wrist) && vis[L.wrist]>threshold;
      const measured = candidate && elbowVisible && (!poseWrist || vis[L.wrist]<.58)
        ? wristFromImage(track,L,hand.image) : null;
      const wrist = poseWrist
        ? measured ? W[L.wrist].clone().lerp(measured,clamp((.58-vis[L.wrist])/.30,0,1)) : W[L.wrist]
        : measured;
      const hw = gate.update(!!candidate && elbowVisible && !!wrist,hand.seen,now,dt,hand.period,hand.misses);
      this.handW[side] = hw;
      if(candidate && gate.ready && elbowVisible && wrist && hand.seen>this.lastArmStamp[side]) {
        this.lastPalm[side] = candidate;
        this.lastHandPoints[side] = hand.world.map(v=>v.clone());
        this.lastArmStamp[side] = hand.seen;
      }

      // Trust a visible elbow a little even when both sources lose the wrist.
      const follow = clamp((elbowVis-.45)*.9,0,.42);
      const upper = follow>.001 ? safeUpper(side,W,L,Dtop,uI) : uI;
      const relaxed = blendArms(idle,this._solveArm(side,upper,fI,fI,palmI,1),follow);
      const u = dir(W[L.shoulder],W[L.elbow]);
      const f = wrist ? dir(W[L.elbow],wrist) : null;
      const observed = elbowVisible && !!f && f.lengthSq()>.9 && u.lengthSq()>.9;
      // the collarbone goes along with the arm, before anything is aimed from the shoulder joint
      if(A.has(side+'Shoulder')) {
        const w=approach(this.armW[side], observed ? 1 : 0, observed ? (s.fastResponse?20:8) : 5.5, dt);
        const along=R.arm[side].a0U.clone().applyQuaternion(relaxed.upper).lerp(observed?u:R.arm[side].a0U.clone().applyQuaternion((this.lastArm[side]??relaxed).upper),w).normalize();
        this.collars.step(R.limbs,D,Dtop,side,along,dt);
      }
      const reach = this.faceReach[side];
      const cue = !heading.rear && observed && candidate && gate.ready && now-hand.seen<.16 && (hand.misses??0)<2 ? hand.faceCue : null;
      reach.step(cue,dt);
      this.armOn[side] = observed;
      this.armW[side] = approach(this.armW[side], observed ? 1 : 0, observed ? (s.fastResponse?20:8) : 5.5, dt);

      if(observed) {
        // Forearm direction updates from every current pose frame, independently
        // of the fine hand detector. Fine palm data drives twist/fingers only.
        const r = R.arm[side];
        const mid = midpoint(W[L.index],W[L.pinky]).sub(W[L.wrist]);
        const coarsePalm = palmNormal(side,W[L.index].clone().sub(W[L.wrist]),W[L.pinky].clone().sub(W[L.wrist]));
        const coarse = poseWrist && Math.min(vis[L.index],vis[L.pinky])>.51 && mid.lengthSq()>.001 && coarsePalm.lengthSq()>.9;
        const direction = coarse ? mid.normalize() : f.clone();
        const normal = coarse ? coarsePalm : r.palm0.clone().applyQuaternion(swingQuat(r.a0L,f)).projectOnPlane(f).normalize();
        const detail = this.lastPalm[side];
        if(detail && hw>.001) {
          if(normal.dot(detail.normal)<-.25 && hw>.35)normal.negate();
          direction.lerp(detail.direction,hw).normalize();
          normal.lerp(detail.normal,hw).normalize();
        }
        const orientationTrust = (coarse ? .46 : 0)*(1-hw)+hw;
        const risk = torsoRisk(W,vis,W[L.elbow],wrist);
        const matched = risk<.55 ? retargetFaceArm(A,side,D,reach.coords,reach.amount*(1-risk),track.bodyCorr,u,f) : null;
        let general=null;
        if(useIK&&!matched&&risk<.46&&poseWrist&&(vis[L.wrist]>.52||candidate)){
          const root=modelJoint(A,side+'UpperArm',D);
          const a=A.restPos(side+'UpperArm'),b=A.restPos(side+'LowerArm'),c=A.restPos(side+'Hand');
          if(root&&a&&b&&c){
            const upper=a.distanceTo(b),lower=b.distanceTo(c);
            const requested=retargetByPoints({root,u,f,upper,lower,observedUpper:W[L.shoulder].distanceTo(W[L.elbow]),observedLower:W[L.elbow].distanceTo(wrist)});
            if(requested)general=solveTwoBone({root,upper,lower,guide:this.armIK[side],dt,...requested});
          }
        }
        this.ikStatus[side+'Hand']=!!(general||matched);
        const aimed=matched??general;
        this.lastArm[side] = blendArms(this._solveArm(side,aimed?.u??u,aimed?.f??f,direction,normal,orientationTrust),relaxed,risk*.9);
      }
      const arm = this.lastArm[side] ? blendArms(relaxed,this.lastArm[side],this.armW[side]) : relaxed;
      D[`${side}UpperArm`] = arm.upper;
      D[`${side}LowerArm`] = arm.lower;
      D[`${side}Hand`] = arm.hand;
      this._solveFingers(side, arm.hand, hw > .001 ? this.lastHandPoints[side] : null, hw, D);
    }

    // ---------- legs ----------
    const room = this.room.step(track,s,now,dt);
    const sway=this.pelvicSway.step(track,heading,now,dt,pelvisDetail&&bodyOn,s.calibration?.pelvicSway);
    const originXZ=new THREE.Vector3(room.x+sway.x,0,room.z+sway.z);
    const screenBasis=full&&s.matchVisibleLegs!==false?legScreenBasis(track):null;
    for (const side of SIDES) {
      const r = R.leg[side], L = LM[side], sample=full?legEvidence[side]:null, hold=this.legPose[side];
      let tracked=null;
      if(sample){
        let t=fitVisibleLeg(screenBasis,sample.hipIndex,sample.kneeIndex,sample.knee.clone().sub(W[L.hip]));
        let sh=fitVisibleLeg(screenBasis,sample.kneeIndex,sample.ankleIndex,sample.ankle.clone().sub(sample.knee));
        const opposite=legEvidence[side==='left'?'right':'left'],plant=this.plantIK[side];
        let planted=null;
        if(useIK&&sample.confidence>.48){
          const root=modelJoint(A,side+'UpperLeg',D);
          const a=A.restPos(side+'UpperLeg'),b=A.restPos(side+'LowerLeg'),c=A.restPos(side+'Foot');
          if(root&&a&&b&&c){
            const upper=a.distanceTo(b),lower=b.distanceTo(c);
            const request=retargetByPoints({root,u:t,f:sh,upper,lower,observedUpper:sample.thighLength,observedLower:sample.shinLength});
            if(request){
              const canPlant=!!(opposite&&sample.confidence>.62&&opposite.confidence>.60
                &&sample.ankle.y-opposite.ankle.y<.045&&Math.abs(sample.ankle.y-opposite.ankle.y)<.22);
              const ankle=track.pose.hasImage&&!track.pose.secondary?.[sample.ankleIndex]?track.pose.img[sample.ankleIndex]:null;
              const im=track.imageSize, observed=ankle?.x>.01&&ankle.x<.99&&ankle.y>.01&&ankle.y<.99&&im.w>0
                ? new THREE.Vector3(ankle.x,0,ankle.y*im.h/im.w) : null;
              const target=plant.step(request.target,{canPlant,origin:originXZ,observed,seen:track.pose.seen,now,dt});
              planted=solveTwoBone({root,target,pole:request.pole,upper,lower,guide:this.legIK[side],dt});
              if(planted){t=planted.u;sh=planted.f;}
            }
          }
        }
        if(!planted)plant.step(null,{origin:originXZ,now,dt});
        this.ikStatus[side+'Leg']=!!planted;
        this.ikStatus[side+'Plant']=!!(plant.active&&planted);
        const restT=r.t0.clone().applyQuaternion(DhipsSupport);
        // Retain an anatomical knee plane through a full turn even when the
        // thigh and shin are nearly collinear. Never use an occluded toe.
        const anatomical=r.k0.clone().applyQuaternion(DhipsSupport).applyQuaternion(swingQuat(restT,t));
        const n = new THREE.Vector3().crossVectors(t,sh).addScaledVector(anatomical,.24);
        const trustFoot=sample.foot?1:0;
        hold.foot=approach(hold.foot,trustFoot,trustFoot?10:7,dt);
        if(sample.foot){n.addScaledVector(new THREE.Vector3().crossVectors(t,sample.foot.clone().negate()),.5*hold.foot);}
        const tU = alignQuat(r.t0,r.k0,t,n),tL=alignQuat(r.s0,r.k0,sh,n);
        let tF=DhipsSupport.clone();
        if(sample.foot){
          const wanted=alignQuat(r.f0,UP,sample.foot,UP);
          limitAngle(wanted,tL,.9);
          tF.slerp(wanted,hold.foot);
        }
        tracked={tU,tL,tF};
      } else {
        hold.foot=approach(hold.foot,0,7,dt);
        this.plantIK[side].step(null,{origin:originXZ,now,dt});
      }
      const q=hold.select(tracked,!!tracked,now,dt,full||this.full&&s.trackLegs);
      this.legW[side]=hold.w;
      D[side+'UpperLeg']=q?DhipsSupport.clone().slerp(q.tU,hold.w):DhipsSupport.clone();
      D[side+'LowerLeg']=q?DhipsSupport.clone().slerp(q.tL,hold.w):DhipsSupport.clone();
      D[side+'Foot']=q?DhipsSupport.clone().slerp(q.tF,hold.w):DhipsSupport.clone();
    }

    // ---------- hips position: keep feet on the floor, follow sideways movement ----------
    const offset = new THREE.Vector3();
    const legW = Math.max(this.legW.left, this.legW.right);
    if (legW > 0.001 && bodyOn) {
      const lowest = Math.min(this._contactY('left', D), this._contactY('right', D));
      offset.y = -lowest * legW;
    }
    offset.x = originXZ.x;
    offset.z = originXZ.z;

    this.status = {
      body: bodyOn,
      face: faceOn,
      left: this.handW.left > 0.5,
      right: this.handW.right > 0.5,
      legs: legW > 0.5,
      full,
    };
    return { deltas: D, offset };
  }

  _solveArm(side, u, f, hdir, palm, handTrust) {
    const r = this.R.arm[side];
    const swing = r.n0.clone().applyQuaternion(swingQuat(r.a0U, u));
    const cross = new THREE.Vector3().crossVectors(u,f);
    // Looking down the length of either arm leaves a near-zero elbow plane.
    // Ignore its changing sign until a real bend provides a stable hinge.
    const sin = cross.length();
    const k = hingeTrust(sin);
    const n = cross.normalize().multiplyScalar(k).addScaledVector(swing,1-k);
    if (n.lengthSq() < 1e-8) n.copy(swing);
    // A straight arm turns its palm from the shoulder as well, a bent one only from the forearm.
    if (k<.999 && handTrust>.01) {
      const roll = palmRoll(r, side, f, alignQuat(r.a0L, r.n0, f, n), hdir, palm)*clamp(handTrust,0,1);
      n.applyQuaternion(axisAngle(u, clamp(roll*.5*(1-k),-1.6,1.6)));
    }
    const upper = alignQuat(r.a0U, r.n0, u, n);
    const elbowRotation = alignQuat(r.a0L, r.n0, f, n);
    const wrist = solveWrist(r, f, elbowRotation, hdir, palm, handTrust);
    return { upper, ...wrist };
  }

  _solveFingers(side, Dhand, H, weight, D) {
    const palmW = this.R.arm[side].palm0.clone().applyQuaternion(Dhand);
    for (const f of this.R.fingers[side]) {
      if (!f) continue;
      let Dp = Dhand;
      for (let i = 0; i < 3; i++) {
        const name = f.names[i];
        if (!this.avatar.has(name)) break;
        const rest = f.dirs[i].clone().applyQuaternion(Dp);
        const axis = f.curl0.clone().applyQuaternion(Dp);
        const relaxed = f.thumb ? Dp.clone() : axisAngle(axis, f.relax[i]).multiply(Dp);
        let out = relaxed;
        if (H && weight > 0.001) {
          const target = dir(H[f.lm[i]], H[f.lm[i + 1]]);
          let q;
          if (f.thumb) {
            q = swingQuat(rest, target);
            limitAngle(q, IDENTITY, 1.2);
          } else {
            if (i===0) {
              // Solve MCP yaw (fan) in the palm plane first. Bend then operates
              // around the newly spread finger's axis, not the old hinge axis.
              const limit = f.names[0].includes('Middle') ? .52 : .88;
              const yaw=clamp(signedAngle(rest,target,palmW),-limit,limit);
              const fan=axisAngle(palmW,yaw);
              const spreadRest=rest.clone().applyQuaternion(fan);
              const hinge=axis.clone().applyQuaternion(fan);
              const bend=clamp(signedAngle(spreadRest,target,hinge),-.34,1.65);
              q=axisAngle(hinge,bend).multiply(fan);
            } else {
              const curl=clamp(signedAngle(rest,target,axis),-.25,1.9);
              q=axisAngle(axis,curl);
            }
          }
          out = slerpQ(relaxed, q.multiply(Dp), weight);
        }
        D[name] = out;
        Dp = out;
      }
    }
  }

  /** Lowest point (heel or toe) of one foot, given the solved rotations, with the hips at rest height. */
  _contactY(side, D) {
    const A = this.avatar;
    const r = this.R.leg[side];
    const hips = A.restPos('hips');
    const ul = A.restPos(`${side}UpperLeg`);
    const ll = A.restPos(`${side}LowerLeg`);
    const ft = A.restPos(`${side}Foot`);
    if (!hips || !ul || !ll || !ft || !r.heel0) return 0;
    const pUL = hips.clone().add(ul.clone().sub(hips).applyQuaternion(D.hips));
    const pLL = pUL.clone().add(ll.clone().sub(ul).applyQuaternion(D[`${side}UpperLeg`]));
    const pF = pLL.clone().add(ft.clone().sub(ll).applyQuaternion(D[`${side}LowerLeg`]));
    const Df = D[`${side}Foot`];
    const heel = pF.clone().add(r.heel0.clone().sub(ft).applyQuaternion(Df));
    const toe = pF.clone().add(r.toe0.clone().sub(ft).applyQuaternion(Df));
    return Math.min(heel.y, toe.y);
  }

  /** Builds a calibration from the current pose: "this is me standing/sitting straight facing the screen". */
  calibrate(track, now, previous) {
    const calib = { headCorr: previous?.headCorr ?? null, bodyCorr: previous?.bodyCorr ?? null, refX: previous?.refX ?? null, room: captureRoomReference(track, now) };
    const parts = [];
    if (track.active(track.face, now)) {
      calib.headCorr = track.face.rawQuat.clone().invert().toArray();
      parts.push('head');
    }
    if (track.active(track.pose, now)) {
      const W = track.pose.world;
      const vis = track.pose.vis;
      const side = W[11].clone().sub(W[12]);
      const hipsVisible = Math.min(vis[23], vis[24]) > 0.5;
      const up = hipsVisible ? midpoint(W[11], W[12]).sub(midpoint(W[23], W[24])).normalize() : UP.clone();
      const fwd = new THREE.Vector3().crossVectors(side, up).normalize();
      const fix = swingQuat(fwd, FORWARD);
      const prev = new THREE.Quaternion();
      if (previous?.bodyCorr) prev.fromArray(previous.bodyCorr);
      calib.bodyCorr = fix.multiply(prev).toArray();
      parts.push('body');
      calib.shoulders = shoulderCalibration(track,now) ?? previous?.shoulders ?? null;
      calib.pelvicSway = capturePelvicSway(track,now) ?? previous?.pelvicSway ?? null;
      if(calib.shoulders) parts.push('shoulders');
      if (calib.room) parts.push('position');
    }
    return { calib, parts };
  }
}

