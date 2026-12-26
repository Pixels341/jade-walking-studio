export function trackingProfile(s) {
  const wide = s.wideShot || s.bodyMode === 'full';
  if (wide) return {
    poseModel: s.poseModel === 'heavy' ? 'heavy' : 'full',
    resolution: s.resolution === '1920x1080' ? s.resolution : '1280x720',
  };
  // the body has a worker of its own, so the exact model is as quick as the small one, as long as the graphics card does the work
  return s.fastResponse ? { poseModel:s.gpu===false?'lite':s.poseModel==='lite'?'lite':'full', resolution:s.resolution } :
    { poseModel:s.poseModel, resolution:s.resolution };
}

export function faceCrop(lm,w,h) {
  if (!w || !h) return null;
  const valid = (i) => {
    const p=lm[i];
    return p && Number.isFinite(p.x) && Number.isFinite(p.y)
      && p.x>=0 && p.x<=1 && p.y>=0 && p.y<=1 && (p.visibility??0)>=.26;
  };
  const anchors = [0,2,5,7,8,9,10].filter(valid);
  if (anchors.length < 3 || ![0,2,5].some(valid)) return null;
  const dist = (a,b) => valid(a)&&valid(b) ? Math.hypot((lm[a].x-lm[b].x)*w,(lm[a].y-lm[b].y)*h):0;
  const head=Math.max(dist(7,8),dist(11,12)*.38,dist(2,5)*1.9,dist(9,10)*2.2);
  if (head>w*.12) return null;
  let sx=0,sy=0,n=0;
  for(const i of anchors){const weight=(i===0?2:1)*lm[i].visibility; sx+=lm[i].x*weight; sy+=lm[i].y*weight; n+=weight;}
  const side=Math.min(Math.max(head*3.35,72),w,h);
  const clamp=(v,max)=>Math.max(0,Math.min(max,v));
  return {x:clamp(sx/n*w-side*.5,w-side),y:clamp(sy/n*h-side*.5,h-side),size:side};
}

/**
 * Someone who stands back has hands too small for the hand model to find in the whole picture. Then it gets one square around each wrist, side by
 * side, that go along with the wrists. null: the hands are large enough, or it is not known where they are.
 */
export function handCrops(lm, w, h) {
  if (!lm || !w || !h) return null;
  const seen = (i, min = .3) => lm[i] && Number.isFinite(lm[i].x) && Number.isFinite(lm[i].y) && (lm[i].visibility ?? 0) >= min;
  if (![11, 12].every((i) => seen(i, .5))) return null;
  const px = (a, b) => Math.hypot((a.x - b.x) * w, (a.y - b.y) * h), mid = (a, b) => ({ x: (lm[a].x + lm[b].x) / 2, y: (lm[a].y + lm[b].y) / 2 });
  const metre = Math.max(px(lm[11], lm[12]) / .36, seen(23) && seen(24) ? px(mid(11, 12), mid(23, 24)) / .50 : 0), size = Math.max(64, metre * .50);
  if (size > Math.min(w, h) * .66) return null;
  const crops = [[15, 13, 17, 19], [16, 14, 18, 20]].map(([wrist, elbow, little, index]) => {
    if (!seen(wrist)) return null;
    const c = seen(little) && seen(index) ? mid(little, index) : { x: lm[wrist].x + (lm[wrist].x - lm[elbow].x) * .3, y: lm[wrist].y + (lm[wrist].y - lm[elbow].y) * .3 }, x = (lm[wrist].x + c.x) / 2 * w, y = (lm[wrist].y + c.y) / 2 * h;
    return x < -size * .2 || y < -size * .2 || x > w + size * .2 || y > h + size * .2 ? null : { x: x - size / 2, y: y - size / 2, size };
  });
  return crops.some(Boolean) ? crops : null;
}
/** The squares stay where they are until a hand really moves: a square that trembles along would make the fingers tremble. */
export function heldCrops(now, before) {
  return now?.map((c, i) => { const b = before?.[i]; return c && b && Math.abs(c.size / b.size - 1) < .14 && Math.hypot(c.x + c.size / 2 - b.x - b.size / 2, c.y + c.size / 2 - b.y - b.size / 2) < b.size * .09 ? b : c; }) ?? null;
}
/** Whether a hand sits at one of the wrists and has the size of a hand. Without a body in view there is nothing to compare it with. */
export function plausibleHand(hand, lm, w, h) {
  if (!lm || !((lm[11]?.visibility ?? 0) > .5 && (lm[12]?.visibility ?? 0) > .5)) return true;
  const px = (a, b) => Math.hypot((a.x - b.x) * w, (a.y - b.y) * h), metre = px(lm[11], lm[12]) / .36, wrists = [15, 16].filter((i) => (lm[i]?.visibility ?? 0) > .4);
  if (metre < 60 || !wrists.length) return true;
  const [a, b] = [hand.landmarks[0], hand.landmarks[9]], long = px(a, b) / metre;
  // nearer to the camera a hand looks larger, and seen from the front it looks shorter
  return long < .30 && Math.min(...wrists.map((i) => px(a, lm[i]))) < metre * Math.max(.22, long * 2);
}
/** Turns what was found in the two squares (each tile wide, gap apart) back into places in the whole picture; a hand seen in both squares counts once. */
export function fromCrops(hands, crops, tile, gap, w, h) {
  const wide = 2 * tile + gap, out = [];
  for (const hand of hands) {
    const c = [0, 5, 17].reduce((s, i) => s + hand.landmarks[i].x / 3, 0) * wide, k = c > tile + gap / 2 ? 1 : 0, crop = crops[k]; if (!crop) continue;
    const f = crop.size / tile, x0 = k * (tile + gap), landmarks = hand.landmarks.map((l) => ({ ...l, x: (crop.x + (l.x * wide - x0) * f) / w, y: (crop.y + l.y * tile * f) / h, z: l.z * wide * f / w }));
    const off = Math.abs(c - x0 - tile / 2) / tile, twin = out.findIndex((o) => Math.hypot((o.landmarks[9].x - landmarks[9].x) * w, (o.landmarks[9].y - landmarks[9].y) * h) < crop.size * .10);
    if (twin < 0) out.push({ ...hand, landmarks, off }); else if (off < out[twin].off) out[twin] = { ...hand, landmarks, off };
  }
  return out.map(({ off, ...hand }) => hand);
}
