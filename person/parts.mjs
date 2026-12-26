// Stage 2a: hair strands (hair.cjs) and which part every triangle belongs to: skin of the head, other skin, cloth, glasses.
import {createRequire} from 'node:module';const need=createRequire(import.meta.url);
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export const HAIR={d:{shift:[0,.087,0],stiff:[2.1,1.5,1.4],base:[.0205,.0168,.0157],strands:13500,wave:1,low:1.555,back:-.030,dark:62,ior:1.62,rough:.40},pixels:{shift:[0,-.061,0],stiff:[2.1,1.5,1.4],base:[.0325,.0226,.0184],strands:13500,wave:2.1,low:1.535,back:-.050,dark:78,cloth:1.62,glasses:[1.693,.062],ior:1.60,rough:.42}};
/** Runs fn(offset, position) for every picture point of the given triangles. */
export function texels(S,tex,tris,fn){const W=tex.w,H=tex.h,{P,T,I}=S;for(const t of tris){const a=I[3*t],b=I[3*t+1],c=I[3*t+2],q=[a,b,c].map(i=>[T[2*i]*W,T[2*i+1]*H]),D=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[2][0]-q[0][0])*(q[1][1]-q[0][1]);if(!D)continue;
  for(let y=Math.max(0,Math.floor(Math.min(q[0][1],q[1][1],q[2][1])));y<=Math.min(H-1,Math.max(q[0][1],q[1][1],q[2][1]));y++)for(let x=Math.max(0,Math.floor(Math.min(q[0][0],q[1][0],q[2][0])));x<=Math.min(W-1,Math.max(q[0][0],q[1][0],q[2][0]));x++){const r=((x+.5-q[0][0])*(q[2][1]-q[0][1])-(y+.5-q[0][1])*(q[2][0]-q[0][0]))/D,s=((q[1][0]-q[0][0])*(y+.5-q[0][1])-(q[1][1]-q[0][1])*(x+.5-q[0][0]))/D;if(r<-.35||s<-.35||r+s>1.35)continue;const w=1-r-s;fn((y*W+x)*tex.ch,[0,1,2].map(e=>w*P[3*a+e]+r*P[3*b+e]+s*P[3*c+e]),t)}}}
export function parts(S,tex,say){
 const isD=S.who==='d',{P,N,T,J,W,I,weld,nw,TN,bone,jpos,jpar}=S,nv=P.length/3,nt=I.length/3,H=HAIR[S.who],SH=H.shift,id=n=>bone.indexOf(n);
 const lum=o=>tex.px[o]*.3+tex.px[o+1]*.6+tex.px[o+2]*.1;
 // ---- D's forehead has a smear of the old painted hair next to the parting: skin again
 if(isD){const tr=[];for(let t=0;t<nt;t++){const i=I[3*t];if(P[3*i+1]>1.7655&&P[3*i+1]<1.82&&P[3*i+2]>.055&&Math.abs(P[3*i]-.012)<.045)tr.push(t)}const px=[];texels(S,tex,tr,(o,p)=>px.push([o,p]));let g=[0,0,0],c=0;for(const [o] of px)if(lum(o)>150){c++;for(let e=0;e<3;e++)g[e]+=tex.px[o+e]}g=g.map(v=>v/c);
  for(const [o,p] of px){const l=lum(o),a=smooth((165-l)/25)*smooth((l-58)/14)*smooth((p[1]-1.7655)/.003);if(a>.01)for(let e=0;e<3;e++)tex.px[o+e]=Math.round(tex.px[o+e]*(1-a)+g[e]*a)}}
 // ---- hair
 const fine=new Float32Array(3*nw);for(let t=0;t<nt;t++)for(let e=0;e<3;e++){const w=weld[I[3*t+e]];for(let k=0;k<3;k++)fine[3*w+k]+=TN[3*t+k]}
 const isHead=t=>[0,1,2].every(e=>{const i=I[3*t+e];return P[3*i+1]>H.low+SH[1]-.012&&Math.abs(P[3*i])<.17&&P[3*i+2]<.17}),head=[],rest=[];for(let t=0;t<nt;t++)(isHead(t)?head:rest).push(t);
 const use=new Map(),ids=[];const loc=i=>{let k=use.get(i);if(k===undefined){use.set(i,k=ids.length);ids.push(i)}return k},HI=new Uint32Array(head.length*3);head.forEach((t,q)=>{for(let e=0;e<3;e++)HI[3*q+e]=loc(I[3*t+e])});const n=ids.length,HP=new Float32Array(3*n),HN=new Float32Array(3*n),HT=new Float32Array(2*n),HF=new Float32Array(3*n);
 ids.forEach((i,k)=>{const f=[0,1,2].map(e=>fine[3*weld[i]+e]),l=Math.hypot(...f)||1;for(let e=0;e<3;e++){HP[3*k+e]=P[3*i+e]-SH[e];HN[3*k+e]=N[3*i+e];HF[3*k+e]=f[e]/l}HT[2*k]=T[2*i];HT[2*k+1]=T[2*i+1]});
 const jw=jpos.map(p=>[1,0,0,0,0,1,0,0,0,0,1,0,p[0]-SH[0],p[1]-SH[1],p[2]-SH[2],1]),M={P:HP,NO:HN,UV:HT,N:n,fine:HF,tris:{main:HI},albedo:tex.px,size:tex.w,jid:{Head:id('Head')},joints:bone.map((_,i)=>i),newJoints:[],hair:H,jw,S:1,opt:{extra:[]},rings:2,jpos:b=>jpos[id(b)].map((v,e)=>v-SH[e]),soft:4};
 const r=need('./hair.cjs')(M);say('hair',JSON.stringify(r));const hair=M.opt.extra[0];for(const p of hair.prims)for(let i=0;i<p.P.length;i+=3)for(let k=0;k<3;k++)p.P[i+k]+=SH[k];
 // what is left of the head, as triangles of the body again
 const main=[...rest.flatMap(t=>[I[3*t],I[3*t+1],I[3*t+2]]),...Array.from(M.tris.main,k=>ids[k])];
 M.newJoints.forEach((j,k)=>j.node=1+bone.length+k);const g={extensions:{}};M.finish(g);return {main:Uint32Array.from(main),hair,newJoints:M.newJoints,spring:g.extensions.VRMC_springBone,SH}}
