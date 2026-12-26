const mcp=[5,9,13,17];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(lo,hi,v)=>{const t=clamp((v-lo)/(hi-lo),0,1);return t*t*(3-2*t);};
/** Strongly-visible camera-facing palms may use a modest screen-position correction.
 * Preserve raw world Z, wrist anchor, and ordinary side-view behavior. */
export function fitVisibleHand(screen,world,w,h) {
  if(screen?.length!==21||world?.length!==21||!(w>0&&h>0))return null;
  if(screen.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<.008||p.x>.992||p.y<.008||p.y>.992)
    ||world.some(p=>![p.x,p.y,p.z].every(Number.isFinite))) return null;
  const D=screen.map(p=>[p.x-screen[0].x,(p.y-screen[0].y)*h/w]);
  const W=world.map(p=>[p.x-world[0].x,p.y-world[0].y,p.z-world[0].z]);
  const len=([x,y])=>Math.hypot(x,y);
  const along=D[9],across=[D[5][0]-D[17][0],D[5][1]-D[17][1]];
  const lp=len(along),wp=len(across);
  if(lp<.023||wp<.019||wp/lp<.36||wp/lp>1.9)return null;
  const area=Math.abs(along[0]*across[1]-along[1]*across[0])/(lp*wp);
  const depth=mcp.reduce((s,i)=>s+Math.abs(W[i][2]),0)*.25;
  const size=mcp.reduce((s,i)=>s+Math.hypot(...W[i]),0)*.25;
  if(size<.035||size>.19||area<.53||depth/size>.63)return null;
  const scales=mcp.map(i=>len(W[i])/Math.max(.001,len(D[i]))).sort((a,b)=>a-b);
  const scale=(scales[1]+scales[2])*.5;
  if(!(scale>.10&&scale<6)||scales[3]>2.25*scales[0])return null;
  const expected=across.map(v=>v*scale), old=[W[5][0]-W[17][0],W[5][1]-W[17][1]];
  if(len(old)>.012&&(expected[0]*old[0]+expected[1]*old[1])/(len(expected)*len(old))<.35)return null;
  const strength=.67*smooth(.53,.85,area)*(1-smooth(.22,.63,depth/size));
  if(strength<.06)return null;
  return world.map((p,i)=>{
    const zFactor=1-smooth(.33,.8,Math.abs(W[i][2])/Math.max(.015,Math.hypot(...W[i])));
    let dx=D[i][0]*scale-W[i][0],dy=D[i][1]*scale-W[i][1];
    const cap=size*.44, length=Math.hypot(dx,dy);
    if(length>cap){dx*=cap/length;dy*=cap/length;}
    return {x:p.x+dx*strength*zFactor,y:p.y+dy*strength*zFactor,z:p.z};
  });
}
