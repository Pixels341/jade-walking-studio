// node person/joints.mjs in.vrm out.vrm   Adds the in-between joints that keep arms and legs round, for Jade, D and Pixels alike.
// Shoulder, elbow, wrist, hip and knee each get a joint that turns half-way, so nothing collapses in the bend. Upper arm and forearm get a
// chain that shares out the twist, the way the two bones of a real forearm do. The app moves them exactly (src/limbs.js); in other programs
// the constraints written here make them follow their neighbours.
import fs from 'node:fs';import {pathToFileURL} from 'node:url';
const CT={5121:Uint8Array,5123:Uint16Array,5126:Float32Array},clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
export const CHAIN={upper:['swing','twist 1','twist 2'],fore:['swing','twist 1','twist 2','twist 3']};
export function joints(file,out){
 const b=fs.readFileSync(file),n=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+n)),bin=Buffer.from(b.subarray(28+n)),tail=[bin];let off=bin.length;
 const H=j.extensions.VRMC_vrm.humanoid.humanBones,skin=j.skins[0],parent=[];j.nodes.forEach((x,i)=>x.children?.forEach(c=>parent[c]=i));
 const ibm=j.accessors[skin.inverseBindMatrices],iv=j.bufferViews[ibm.bufferView],IB=[...new Float32Array(bin.buffer.slice(bin.byteOffset+(iv.byteOffset??0)+(ibm.byteOffset??0)).slice(0,ibm.count*64))];
 const slot=node=>skin.joints.indexOf(node);
 // where a joint sits in the model as its points are stored: the origin, taken back through its inverse bind matrix
 const at=node=>{const m=IB.slice(16*slot(node),16*slot(node)+16),[a,b,c]=[0,1,2].map(i=>[m[i],m[4+i],m[8+i]]),t=[-m[12],-m[13],-m[14]],X=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],bc=X(b,c),ca=X(c,a),ab=X(a,b),det=a[0]*bc[0]+a[1]*bc[1]+a[2]*bc[2];return [0,1,2].map(k=>(t[0]*bc[k]+t[1]*ca[k]+t[2]*ab[k])/det)};
 // a new joint sits exactly where the one it follows sits, with the same axes
 const add=(name,par,_,source,weight)=>{const old=j.nodes.findIndex(x=>x.name===name);if(old>=0)return slot(old);if(parent[source]!==par)throw Error(name+': other parent');const s=j.nodes[source],n={name};for(const k of ['matrix','translation','rotation','scale'])if(s[k])n[k]=[...s[k]];n.extensions={VRMC_node_constraint:{specVersion:'1.0',constraint:{rotation:{source,weight}}}};const k=j.nodes.push(n)-1;parent[k]=par;(j.nodes[par].children??=[]).push(k);skin.joints.push(k);IB.push(...IB.slice(16*slot(source),16*slot(source)+16));return skin.joints.length-1};
 const human=k=>H[k]?.node,limb=[];
 for(const [s,S] of [['left','Left'],['right','Right']]){
  const sh=human(s+'Shoulder'),U=human(s+'UpperArm'),L=human(s+'LowerArm'),A=human(s+'Hand'),pU=at(U),pL=at(L),pH=at(A),pre='Arm '+S+' ';
  const kids=new Set();const walk=i=>{kids.add(slot(i));j.nodes[i].children?.forEach(walk)};walk(A);
  const oldHalf=j.nodes.findIndex(x=>x.name===`Jade ${S} shoulder half`);
  const nrm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)},u0=nrm(pL.map((v,k)=>v-pU[k])),f0=nrm(pH.map((v,k)=>v-pL[k])),eb=nrm(u0.map((v,k)=>v+f0[k]));const e={side:s,U:slot(U),L:slot(L),hand:kids,H:slot(A),pU,pL,pH,f0,eb,half:oldHalf>=0?slot(oldHalf):add(pre+'shoulder half',sh,pU,U,.5),had:oldHalf>=0,
   up:CHAIN.upper.map(n=>add(pre+'upper '+n,sh,pU,U,1)),elbow:add(pre+'elbow half',U,pL,L,.5),fore:CHAIN.fore.map(n=>add(pre+'fore '+n,U,pL,L,1)),wrist:add(pre+'wrist half',L,pH,A,.5)};
  if(oldHalf>=0)j.nodes[oldHalf].name=pre+'shoulder half';limb.push(e);
  const hip=human('hips'),T=human(s+'UpperLeg'),K=human(s+'LowerLeg'),F=human(s+'Foot'),oh=j.nodes.findIndex(x=>x.name===`Jade ${S} hip half`),low=new Set();const w2=i=>{low.add(slot(i));j.nodes[i].children?.forEach(w2)};w2(K);
  limb.push({leg:true,U:slot(T),low,pT:at(T),pK:at(K),half:oh>=0?slot(oh):add('Leg '+S+' hip half',hip,at(T),T,.5),had:oh>=0,elbow:add('Leg '+S+' knee half',T,at(K),K,.5)});void F}
 // ---- the points
 // where the legs part: the upright plane that reaches highest between them without touching cloth, and how high that is. Below it cloth and
 // skin belong to their own leg alone; otherwise the inside of a thigh stays hanging, or follows the other leg, when one is lifted.
 const legs=limb.filter(e=>e.leg);let mid=(legs[0].pT[0]+legs[1].pT[0])/2,part=-1e9;
 if(!legs[0].had){const top=legs[0].pT[1]+.05,floor=mix(legs[0].pK[1],top,.35),near=[],m0=mid;for(const p of j.meshes.flatMap(m=>m.primitives)){if(p.attributes.JOINTS_0===undefined)continue;const view=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView];return [(v.byteOffset??0)+(a.byteOffset??0),a]},[po]=view(p.attributes.POSITION),[io,ia]=view(p.indices),B=ia.componentType===5125?4:2,id=k=>B===4?bin.readUInt32LE(io+4*k):bin.readUInt16LE(io+2*k);
   for(let k=0;k<ia.count;k+=3)for(let e=0;e<3;e++){const c=po+12*id(k+e),d=po+12*id(k+(e+1)%3),x0=bin.readFloatLE(c),x1=bin.readFloatLE(d),y0=bin.readFloatLE(c+4),y1=bin.readFloatLE(d+4);if(Math.min(y0,y1)>floor&&Math.max(y0,y1)<top&&x0<x1&&x1>m0-.02&&x0<m0+.02)near.push([x0,x1,y0,y1])}}
  for(let x=m0-.02;x<=m0+.02;x+=.0005){let y=1e9;for(const [x0,x1,y0,y1] of near)if(x0<=x&&x1>x)y=Math.min(y,y0+(y1-y0)*(x-x0)/(x1-x0));if(y<1e8&&y>part+1e-4){part=y;mid=x}}}
 const own=(x,y)=>{const s=t=>{t=clamp(t);return t*t*(3-2*t)};return s((part+.03-y)/.05)*Math.max(s(Math.abs(x-mid)/.03),s((part+.004-y)/.02))};
 const done=new Set();let count=0,cut=0,worst=0;
 for(const m of j.meshes)for(const p of m.primitives){const ja=p.attributes.JOINTS_0,wa=p.attributes.WEIGHTS_0;if(ja===undefined||done.has(ja+'_'+wa))continue;done.add(ja+'_'+wa);
  const acc=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView];if(v.byteStride&&v.byteStride!==4*CT[a.componentType].BYTES_PER_ELEMENT&&a.type==='VEC4')throw Error('stride');return {o:(v.byteOffset??0)+(a.byteOffset??0),a}};
  const J=acc(ja),W=acc(wa),P=acc(p.attributes.POSITION),jb=J.a.componentType===5121?1:2,fl=W.a.componentType===5126,N=J.a.count,rj=(i,k)=>jb===1?bin[J.o+4*i+k]:bin.readUInt16LE(J.o+8*i+2*k),rw=(i,k)=>fl?bin.readFloatLE(W.o+16*i+4*k):bin[W.o+4*i+k]/(W.a.componentType===5121?255:65535);
  if(!fl&&W.a.componentType!==5121)throw Error('weight kind');
  for(let i=0;i<N;i++){const w=new Map();for(let k=0;k<4;k++){const v=rw(i,k);if(v>0)w.set(rj(i,k),(w.get(rj(i,k))??0)+v)}
   if(!legs[0].had){const x=bin.readFloatLE(P.o+12*i),y=bin.readFloatLE(P.o+12*i+4),e=legs.find(e=>(e.pT[0]-mid)*(x-mid)>0);if(e&&y<part+.03){let sum=0;for(const [q,v] of w)if(q===e.U||e.low.has(q))sum+=v;const g=own(x,y);if(sum<g&&legs.some(l=>w.has(l.U))){for(const [q,v] of [...w])if(!(q===e.U||e.low.has(q)))w.set(q,v*(1-g)/(1-sum));w.set(e.U,(w.get(e.U)??0)+g-sum)}}}
   let hit=false;for(const e of limb){let u=w.get(e.U)??0,l=0,h=0;if(e.leg){for(const [q,v] of w)if(e.low.has(q))l+=v}else{l=w.get(e.L)??0;for(const [q,v] of w)if(e.hand.has(q))h+=v}
    const arm=u+l+h;if(arm<=0)continue;hit=true;
    // shoulder or hip: body, half, limb
    let k=1;if(!e.had&&arm<.9995){const a=Math.max(0,2*arm-1),c=Math.max(0,1-2*arm),half=1-a-c,rest=1-arm;for(const [q,v] of w)if(!(q===e.U||(e.leg?e.low.has(q):q===e.L||e.hand.has(q))))w.set(q,v*c/rest);w.set(e.half,(w.get(e.half)??0)+half);k=a/arm}
    if(!e.leg){ // elbow and wrist: a smooth change along the arm, the same for every layer of skin and cloth
     const q3=[0,1,2].map(q=>bin.readFloatLE(P.o+12*i+4*q)),sm=x=>{x=clamp(x);return x*x*(3-2*x)},dl=e.eb.reduce((a,v,q)=>a+v*(q3[q]-e.pL[q]),0),dh=e.f0.reduce((a,v,q)=>a+v*(q3[q]-e.pH[q]),0),lo=sm((dl+.046)/.092),hd=sm((dh+.030)/.050),t=u+l+h,h2=t*lo*hd;if(h2>0&&h<=0){w.set(e.H,1e-9);h=1e-9}if(h>0){const f=h2/h;for(const [z,v] of [...w])if(e.hand.has(z))w.set(z,v*f)}l=t*lo*(1-hd);u=t*(1-lo);h=h2;w.delete(e.L);if(l>0)w.set(e.L,l)}
    u*=k;l*=k;h*=k;w.delete(e.U);const own=u+l+h;if(own<=0){for(const q of [...w.keys()])if(e.leg?e.low.has(q):q===e.L||e.hand.has(q))w.delete(q);continue}
    // elbow or knee: a half-way joint between the two bones
    const s=(l+h)/own,U=own*Math.max(0,1-2*s),E=own*(1-Math.abs(2*s-1)),D=own*Math.max(0,2*s-1);if(E>0)w.set(e.elbow,E);
    if(e.leg){for(const [q,v] of [...w])if(e.low.has(q))w.set(q,v*k*D/(l||1));if(U)w.set(e.U,U);continue}
    const p3=[0,1,2].map(q=>bin.readFloatLE(P.o+12*i+4*q)),along=(a,b)=>{const d=b.map((v,q)=>v-a[q]);return p3.reduce((t,v,q)=>t+(v-a[q])*d[q],0)/d.reduce((t,v)=>t+v*v,0)};
    if(U>0){const f=clamp((along(e.pU,e.pL)-.14)/.72)*3,c=[...e.up,e.U],x=Math.min(2,Math.floor(f));w.set(c[x],(w.get(c[x])??0)+U*(1-f+x));w.set(c[x+1],(w.get(c[x+1])??0)+U*(f-x))}
    if(l+h>0){const q=h/(l+h),F=D*Math.max(0,1-2*q),R=D*(1-Math.abs(2*q-1)),G=D*Math.max(0,2*q-1);w.delete(e.L);if(R>0)w.set(e.wrist,R);for(const [z,v] of [...w])if(e.hand.has(z))w.set(z,h>0?v*k*G/h:0);
     if(F>0){const f=clamp((along(e.pL,e.pH)-.10)/.80)*3,c=e.fore,x=Math.min(2,Math.floor(f));w.set(c[x],(w.get(c[x])??0)+F*(1-f+x));w.set(c[x+1],(w.get(c[x+1])??0)+F*(f-x))}}}
   if(!hit)continue;count++;const l=[...w].filter(q=>q[1]>1e-5).sort((x,y)=>y[1]-x[1]);if(l.length>4){cut++;worst=Math.max(worst,l.slice(4).reduce((a,q)=>a+q[1],0))}l.length=Math.min(4,l.length);while(l.length<4)l.push([0,0]);const s=l.reduce((a,q)=>a+q[1],0);
   if(fl)l.forEach(([q,v],k)=>bin.writeFloatLE(v/s,W.o+16*i+4*k));else{const v=l.map(q=>Math.round(q[1]/s*255));v[0]+=255-v.reduce((a,c)=>a+c,0);v.forEach((c,k)=>bin[W.o+4*i+k]=c)}
   l.forEach(([q],k)=>jb===1?bin[J.o+4*i+k]=q:bin.writeUInt16LE(q,J.o+8*i+2*k))}}
 if(skin.joints.length>255)throw Error('too many joints');
 const more=Buffer.from(new Float32Array(IB).buffer);j.bufferViews.push({buffer:0,byteOffset:off,byteLength:more.length});j.accessors.push({bufferView:j.bufferViews.length-1,componentType:5126,count:IB.length/16,type:'MAT4'});skin.inverseBindMatrices=j.accessors.length-1;tail.push(more);off+=more.length;for(const s of j.skins.slice(1))if(s.joints.length!==skin.joints.length)throw Error('second skin');
 j.extensionsUsed=[...new Set([...j.extensionsUsed??[],'VRMC_node_constraint'])];j.buffers=[{byteLength:off}];const js=Buffer.from(JSON.stringify(j)),pd=Buffer.alloc((js.length+3)&~3,32);js.copy(pd);const h=Buffer.alloc(20),t=Buffer.alloc(8);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+pd.length+off,8);h.writeUInt32LE(pd.length,12);h.writeUInt32LE(0x4e4f534a,16);t.writeUInt32LE(off);t.writeUInt32LE(0x4e4942,4);fs.writeFileSync(out,Buffer.concat([h,pd,t,...tail]));
 return {legsPart:[+mid.toFixed(4),+part.toFixed(3)],points:count,cut,worst:+worst.toFixed(3),joints:skin.joints.length}}
if(import.meta.url===pathToFileURL(process.argv[1]??'').href){const t=Date.now();console.log(process.argv[3],JSON.stringify(joints(process.argv[2],process.argv[3])),((Date.now()-t)/1000).toFixed(1)+'s')}
