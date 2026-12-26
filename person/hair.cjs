// Grows D's hair strand by strand, the way Jade's was made (v15/hair.cjs). Works in Jade's head position; d.mjs moves the result to D.
const {smooth,clamp,lerp,sub,add,dot,cross,norm}=require('../v15/glb.cjs');
let STRANDS=9800;const LOCKS=430,K=16;
let seed=20151;const rnd=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const gauss=()=>Math.sqrt(-2*Math.log(1-rnd()))*Math.cos(6.2832*rnd());
let PART=[[.049,1.752,.079],[.043,1.782,.058],[.039,1.800,.032],[.034,1.809,.004],[.030,1.811,-.026],[.026,1.806,-.052]];
module.exports=function(M){
 STRANDS=M.hair.strands;const RG=M.rings??1; // how many times finer than 4 mm the net is
 const WAVE=M.hair.wave;
 const {P,NO,UV}=M,T=M.tris.main,Alb=M.albedo,head=M.jid.Head;const C=[0,1.695,-.024];
 // --- 1. which vertices are hair
 const N=M.N,near=i=>P[3*i+1]>M.hair.low&&Math.abs(P[3*i])<.16&&P[3*i+2]>-.2&&P[3*i+2]<.16;
 const col=i=>{const S=M.size,u=Math.min(S-1,Math.max(0,UV[2*i]*S|0)),v=Math.min(S-1,Math.max(0,UV[2*i+1]*S|0)),o=3*(v*S+u);return [Alb[o],Alb[o+1],Alb[o+2]]};
 const glasses=i=>M.hair.glasses&&P[3*i+1]<M.hair.glasses[0]&&P[3*i+2]>M.hair.glasses[1];
 const weld=new Int32Array(N).fill(-1),wm=new Map(),wp=[];for(let i=0;i<N;i++)if(near(i)){const k=Math.round(P[3*i]*2e5)+'_'+Math.round(P[3*i+1]*2e5)+'_'+Math.round(P[3*i+2]*2e5);let w=wm.get(k);if(w===undefined){wm.set(k,w=wp.length);wp.push(i)}weld[i]=w}
 const nw=wp.length,sum=new Float32Array(nw),cn=new Float32Array(nw);for(let i=0;i<N;i++)if(weld[i]>=0){const c=col(i),y=P[3*i+1];const pink=c[0]*.3+c[1]*.6+c[2]*.1<M.hair.dark&&!(M.hair.cloth&&c[2]>c[0]-1&&y<M.hair.cloth)&&!glasses(i);sum[weld[i]]+=pink?1:0;cn[weld[i]]++}
 const tr=[];for(let k=0;k<T.length;k+=3)if(weld[T[k]]>=0&&weld[T[k+1]]>=0&&weld[T[k+2]]>=0)tr.push(k);
 const deg=new Int32Array(nw+1);for(const k of tr)for(let e=0;e<3;e++)deg[weld[T[k+e]]+1]+=2;for(let i=0;i<nw;i++)deg[i+1]+=deg[i];const adj=new Int32Array(deg[nw]),fill=deg.slice(0,nw);for(const k of tr)for(let e=0;e<3;e++){const a=weld[T[k+e]];adj[fill[a]++]=weld[T[k+(e+1)%3]];adj[fill[a]++]=weld[T[k+(e+2)%3]]}
 let lab=new Float32Array(nw);for(let i=0;i<nw;i++)lab[i]=sum[i]/cn[i];
 const blur=(v,n)=>{for(let r=0;r<n;r++){const o=new Float32Array(nw);for(let i=0;i<nw;i++){let s=v[i],c=1;for(let k=deg[i];k<deg[i+1];k++){s+=v[adj[k]];c++}o[i]=s/c}v=o}return v};
 lab=blur(lab,M.soft??2);const hair=new Uint8Array(nw);
 {let best=-1,by=0;for(let i=0;i<nw;i++)if(lab[i]>.6&&P[3*wp[i]+1]>by){by=P[3*wp[i]+1];best=i}const st=[best];hair[best]=1;while(st.length){const i=st.pop();for(let k=deg[i];k<deg[i+1];k++){const j=adj[k];if(!hair[j]&&lab[j]>.5){hair[j]=1;st.push(j)}}}}
 // islands cut off from the face by hair are lock ends too
 const islands=()=>{const id=new Int32Array(nw).fill(-1),all=[];for(let i=0;i<nw;i++){if(hair[i]||id[i]>=0||deg[i+1]===deg[i])continue;const c=[i];id[i]=all.length;let touch=0;for(let a=0;a<c.length;a++)for(let k=deg[c[a]];k<deg[c[a]+1];k++){const j=adj[k];if(hair[j])touch++;else if(id[j]<0){id[j]=all.length;c.push(j)}}all.push({c,touch})}let n=0;for(const q of all)if(q.touch&&q.c.length<4000*RG*RG){n+=q.c.length;for(const i of q.c)hair[i]=1}return n};
 let isl=islands();
 for(let r=0;r<2;r++){const f=blur(Float32Array.from(hair),2*RG);for(let i=0;i<nw;i++)hair[i]=f[i]>.5?1:0}
 isl+=islands();for(let i=0;i<nw;i++)if(glasses(wp[i]))hair[i]=0;
 // --- 2. fields on a 3 mm grid: smooth outer surface, flow direction, skin surface
 const h=.003,O=[-.174,1.482,-.206],G=[117,128,126],NG=G[0]*G[1]*G[2],at=(x,y,z)=>x+G[0]*(y+G[1]*z);
 const splat=(list,rad,sig,ch,fn)=>{const F=new Float32Array(NG*ch),v=new Float64Array(ch),R=Math.ceil(rad/h);for(const i of list){const p=wp[i],q=[0,1,2].map(e=>(P[3*p+e]-O[e])/h);if(!fn(i,v))continue;const b=q.map(Math.round);
   for(let z=Math.max(0,b[2]-R);z<=Math.min(G[2]-1,b[2]+R);z++)for(let y=Math.max(0,b[1]-R);y<=Math.min(G[1]-1,b[1]+R);y++)for(let x=Math.max(0,b[0]-R);x<=Math.min(G[0]-1,b[0]+R);x++){const d=((x-q[0])**2+(y-q[1])**2+(z-q[2])**2)*h*h;if(d>rad*rad)continue;const w=Math.exp(-d/(2*sig*sig)),o=ch*at(x,y,z);for(let c=0;c<ch;c++)F[o+c]+=w*v[c]}}return F};
 const nrm=new Float32Array(nw*3);for(const k of tr){const a=T[k],b=T[k+1],c=T[k+2],p=i=>[P[3*i],P[3*i+1],P[3*i+2]];const n=cross(sub(p(b),p(a)),sub(p(c),p(a)));for(const v of [a,b,c]){const w=weld[v];nrm[3*w]+=n[0];nrm[3*w+1]+=n[1];nrm[3*w+2]+=n[2]}}
 const area=new Float32Array(nw);{let d=0;for(let i=0;i<nw;i++){const p=wp[i];d+=nrm[3*i]*NO[3*p]+nrm[3*i+1]*NO[3*p+1]+nrm[3*i+2]*NO[3*p+2]}const s=d<0?-1:1;for(let i=0;i<nw;i++){const l=Math.hypot(nrm[3*i],nrm[3*i+1],nrm[3*i+2])||1e-12;area[i]=l;for(let e=0;e<3;e++)nrm[3*i+e]*=s/l}}
 const outer=[],skin=[];for(let i=0;i<nw;i++){const p=wp[i],r=norm([P[3*p]-C[0],(P[3*p+1]-C[1])*.55,P[3*p+2]-C[2]]),f=r[0]*nrm[3*i]+r[1]*nrm[3*i+1]+r[2]*nrm[3*i+2];if(hair[i]){if(f>.15)outer.push(i)}else if(P[3*p+1]<1.80&&f>-.3)skin.push(i)}
 const surf=(list,rad,sig)=>splat(list,rad,sig,5,(i,v)=>{const p=wp[i],a=area[i]*1e6;v[0]=a;v[1]=nrm[3*i]*a;v[2]=nrm[3*i+1]*a;v[3]=nrm[3*i+2]*a;v[4]=(P[3*p]*nrm[3*i]+P[3*p+1]*nrm[3*i+1]+P[3*p+2]*nrm[3*i+2])*a;return true});
 const Fh=surf(outer,.0125,.0050),Fs=surf(skin,.0095,.0036);
 const tri=(F,ch,p,out)=>{const q=[0,1,2].map(e=>Math.max(0,Math.min(G[e]-1.001,(p[e]-O[e])/h))),b=q.map(Math.floor),f=q.map((v,e)=>v-b[e]);out.fill(0);for(let k=0;k<8;k++){const x=k&1,y=k>>1&1,z=k>>2;const w=(x?f[0]:1-f[0])*(y?f[1]:1-f[1])*(z?f[2]:1-f[2]);if(!w)continue;const o=ch*at(b[0]+x,b[1]+y,b[2]+z);for(let c=0;c<ch;c++)out[c]+=w*F[o+c]}return out};
 const tmp=new Float64Array(5);const plane=(F,p)=>{tri(F,5,p,tmp);if(tmp[0]<1e-4)return null;const l=Math.hypot(tmp[1],tmp[2],tmp[3])||1e-9;return {w:tmp[0],n:[tmp[1]/l,tmp[2]/l,tmp[3]/l],d:(p[0]*tmp[1]+p[1]*tmp[2]+p[2]*tmp[3]-tmp[4])/l}};
 // the parting is the deepest groove along the top of the head
 {const pts=[];let px=.046;const top=[];for(let i=0;i<nw;i++){const p=wp[i];if(hair[i]&&P[3*p+1]>1.735&&P[3*p]>-.01&&P[3*p]<.08)top.push(p)}
  for(let z=.086;z>M.hair.back;z-=.004){let bs=9,bp=null;for(const p of top){if(Math.abs(P[3*p+2]-z)>.0025)continue;const q=[P[3*p],P[3*p+1],P[3*p+2]],f=plane(Fh,q);if(!f||f.n[1]<.25)continue;const c=f.d+.22*Math.abs(q[0]-px);if(c<bs){bs=c;bp=q}}if(bp){pts.push(bp);px=lerp(px,bp[0],.6)}}
  for(let r=0;r<6;r++){const c=pts.map(q=>q.slice());for(let i=1;i<pts.length-1;i++)pts[i]=[0,1,2].map(e=>c[i][e]*.5+(c[i-1][e]+c[i+1][e])*.25)}
  PART=pts.map(p=>{for(let r=0;r<4;r++){const f=plane(Fh,p);if(f)p=add(p,f.n,-f.d)}return p}).filter(p=>plane(Fh,p));M.part=PART.filter((_,i)=>i%5===0).map(p=>p.map(v=>+v.toFixed(3)))}
 // flow: strands run along the ridges, i.e. where the normal changes least
 let Q=splat(outer,.0125,.0050,6,(i,v)=>{const p=wp[i],s=plane(Fh,[P[3*p],P[3*p+1],P[3*p+2]]);if(!s)return false;const n=[M.fine[3*p],M.fine[3*p+1],M.fine[3*p+2]],k=dot(n,s.n),d=add(n,s.n,-k),a=area[i]*1e6;v[0]=d[0]*d[0]*a;v[1]=d[1]*d[1]*a;v[2]=d[2]*d[2]*a;v[3]=d[0]*d[1]*a;v[4]=d[0]*d[2]*a;v[5]=d[1]*d[2]*a;return true});
 const seg=(p)=>{let b=null,bd=9;for(let i=1;i<PART.length;i++){const a=PART[i-1],d=sub(PART[i],a),t=clamp(dot(sub(p,a),d)/dot(d,d)),q=add(a,d,t),l=Math.hypot(...sub(p,q));if(l<bd){bd=l;b=q}}return [b,bd]};
 const PD=new Float32Array(NG).fill(1),pdAt=p=>PD[at(Math.max(0,Math.min(G[0]-1,Math.round((p[0]-O[0])/h))),Math.max(0,Math.min(G[1]-1,Math.round((p[1]-O[1])/h))),Math.max(0,Math.min(G[2]-1,Math.round((p[2]-O[2])/h))))];const D=new Float32Array(NG*3),on=[];let coh=0;
 for(let z=0;z<G[2];z++)for(let y=0;y<G[1];y++)for(let x=0;x<G[0];x++){const o=at(x,y,z);if(Fh[5*o]<.02)continue;const p=[O[0]+x*h,O[1]+y*h,O[2]+z*h],n=norm([Fh[5*o+1],Fh[5*o+2],Fh[5*o+3]]);
  const tan=v=>norm(add(v,n,-dot(v,n))),[pp,pd]=seg(p);PD[o]=pd;const away=tan(sub(p,pp)),down=tan([0,-1,0]),m=smooth((pd-.015)/.10);let ref=norm([0,1,2].map(e=>away[e]*(1-.75*m)+down[e]*.75*m));
  const u=ref,v=cross(n,u),q=6*o,X=(a,b)=>a[0]*b[0]*Q[q]+a[1]*b[1]*Q[q+1]+a[2]*b[2]*Q[q+2]+(a[0]*b[1]+a[1]*b[0])*Q[q+3]+(a[0]*b[2]+a[2]*b[0])*Q[q+4]+(a[1]*b[2]+a[2]*b[1])*Q[q+5];
  const uu=X(u,u),vv=X(v,v),uv=X(u,v),th=.5*Math.atan2(-2*uv,vv-uu),c=Math.sqrt((vv-uu)**2+4*uv*uv)/(uu+vv+1e-9);let a=Math.max(-1.25,Math.min(1.25,th));const g=smooth((c-.08)/.35)*smooth((pd-.006)/.02);coh+=c;
  const dir=norm(add([u[0]*Math.cos(a),u[1]*Math.cos(a),u[2]*Math.cos(a)],v,Math.sin(a)));for(let e=0;e<3;e++)D[3*o+e]=dir[e]*g+ref[e]*(1-g)*.6;on.push(o)}
 {const st=[1,-1,G[0],-G[0],G[0]*G[1],-G[0]*G[1]];for(let r=0;r<5;r++){const s=D.slice();for(const o of on){let a=0,b=0,c=0;for(const k of st){const q=3*(o+k);if(q>=0&&q<s.length){a+=s[q];b+=s[q+1];c+=s[q+2]}}D[3*o]=s[3*o]*.5+a/6*.5;D[3*o+1]=s[3*o+1]*.5+b/6*.5;D[3*o+2]=s[3*o+2]*.5+c/6*.5}}}
 const t3=new Float64Array(3),flow=p=>{tri(D,3,p,t3);const d=norm([t3[0],t3[1],t3[2]]);if(pdAt(p)>.052)return d;const [q,pd]=seg(p);if(pd>.045)return d;const f=plane(Fh,p);if(!f)return d;let a=sub(p,q);a=norm(add(a,f.n,-dot(a,f.n)));const k=smooth((pd-.005)/.038);return norm(add([d[0]*k,d[1]*k,d[2]*k],a,1-k))};
 // ease the sculpt's deep groove so the parting does not notch the outline
 const ease=p=>{const c=pdAt(p);if(c>.06)return 0;const d=seg(p)[1];return .0062*Math.exp(-((d/.021)**2))*(1-.40*Math.exp(-((d/.0045)**2)))};
 // --- 3. trace one strand through a seed: back to its root, on to its end
 const FULL=.24*(()=>{const a=[];for(let k=0;k<400;k++){const p=wp[outer[rnd()*outer.length|0]];a.push(plane(Fh,[P[3*p],P[3*p+1],P[3*p+2]]).w)}return a.sort((x,y)=>x-y)[200]})();
 const step=.004;const march=(p,sg,max,off)=>{const r=[];let d0=null;for(let s=0;s<max;s+=step){let d=flow(p);d=d.map(v=>v*sg);if(d0){if(dot(d,d0)<.2)break;d=norm(add(d,d0,.6))}const q=add(p,d,step),f=plane(Fh,q);if(!f||f.w<FULL)break;const e=add(q,f.n,off-f.d);d0=d;p=e;r.push(p);if(sg<0&&pdAt(p)<.009&&seg(p)[1]<.0035)break}return r};
 const trace=(p,ext)=>{const f=plane(Fh,p);if(!f)return null;p=add(p,f.n,-f.d);const up=march(p,-1,.30,0).reverse(),dn=march(p,1,.30,0),line=[...up,p,...dn];if(line.length<7)return null;
  // free end: carry on past the sculpt, easing down and in towards the head
  let a=line.at(-1),d=norm(sub(a,line.at(-4)));for(let s=0;s<ext;s+=step){const inw=norm([C[0]-a[0],0,C[2]-a[2]]);d=norm(add(add(d,[0,-1,0],.10),inw,a[2]>.05?.0:.035));a=add(a,d,step);const k=plane(Fs,a);if(k&&k.w>.3&&k.d<.0022)a=add(a,k.n,.0022-k.d);line.push(a)}
  for(let r=0;r<4;r++){const c=line.slice();for(let i=1;i<line.length-1;i++)line[i]=[0,1,2].map(e=>c[i][e]*.5+(c[i-1][e]+c[i+1][e])*.25)}
  return line};
 const cum=l=>{const s=[0];for(let i=1;i<l.length;i++)s.push(s[i-1]+Math.hypot(...sub(l[i],l[i-1])));return s};
 const sample=(l,s,x)=>{let i=1;while(i<l.length-1&&s[i]<x)i++;const t=clamp((x-s[i-1])/(s[i]-s[i-1]||1));return add(l[i-1],sub(l[i],l[i-1]),t)};
 const ca=new Float64Array(outer.length);{let s=0;outer.forEach((v,i)=>{ca[i]=s+=area[v]})}const pick=()=>{const x=rnd()*ca.at(-1);let a=0,b=ca.length-1;while(a<b){const m=a+b>>1;ca[m]<x?a=m+1:b=m}const p=wp[outer[a]];return [P[3*p],P[3*p+1],P[3*p+2]]};
 const extend=p=>p[2]>.045?lerp(.001,.005,rnd()):p[2]>-.01?lerp(.001,.008,rnd()):lerp(.002,.014,rnd()**1.4);
 // locks: evenly spread guide strands
 const locks=[];{const cand=[];for(let k=0;k<LOCKS*6;k++)cand.push(pick());const dist=new Float32Array(cand.length).fill(9);let c=0;for(let n=0;n<LOCKS;n++){const l=trace(cand[c],extend(cand[c]));if(l){const s=cum(l);locks.push({l,s,L:s.at(-1),h:gauss()*.0008,tone:gauss()*.085,ph:rnd()*6.28,wl:lerp(.075,.13,rnd())/Math.sqrt(WAVE),amp:lerp(.0008,.0026,rnd())*WAVE,pull:lerp(.22,.58,rnd()),key:[.6,.8,.95].map(f=>sample(l,s,s.at(-1)*f))})}let bd=-1,b=0;const p=cand[c];for(let i=0;i<cand.length;i++){const d=(cand[i][0]-p[0])**2+(cand[i][1]-p[1])**2+(cand[i][2]-p[2])**2;if(d<dist[i])dist[i]=d;if(dist[i]>bd){bd=dist[i];b=i}}c=b}}
 // --- 4. strands
 const along=()=>{const i=3+Math.floor(rnd()*(PART.length-3)),d=norm(sub(PART[i],PART[i-1])),f=plane(Fh,PART[i]);return add(add(PART[i-1],sub(PART[i],PART[i-1]),rnd()),cross(f.n,d),(rnd()<.5?-1:1)*lerp(.0012,.005,rnd()))};
 const strands=[];let guard=0;
 while(strands.length<STRANDS&&guard++<STRANDS*2){const seam=strands.length<1100,p0=seam?along():pick(),fly=!seam&&rnd()<.022;const l=trace(p0,extend(p0)*(fly?1.4:1));if(!l)continue;const s=cum(l),L=s.at(-1);if(L<.028)continue;
  let g=null,bd=1;const m=sample(l,s,L*.75);for(const q of locks){for(const e of q.key){const d=(e[0]-m[0])**2+(e[1]-m[1])**2+(e[2]-m[2])**2;if(d<bd){bd=d;g=q}}}
  strands.push({l,s,L,g,seam,gd:Math.sqrt(bd),fly,layer:rnd(),ph:rnd()*6.28,ph2:rnd()*6.28,wl:lerp(.035,.09,rnd()),amp:(fly?.0022:.0006)*lerp(.4,1.4,rnd()),fillr:rnd()<.42,tw:gauss()*.30,w:lerp(.00034,.00078,rnd()**1.3)*(fly?.7:1),tone:gauss(),hue:gauss()})}
 // --- 5. swinging chains for the free ends
 const az=p=>Math.atan2(p[0],p[2]+.03),NCH=20,chains=Array.from({length:NCH},()=>({n:0,p:[[0,0,0],[0,0,0],[0,0,0]]})),SW=[.074,.036,0];
 for(const q of strands){if(q.L<.10||q.fly)continue;const e=q.l.at(-1),k=((az(e)/6.28319*NCH)%NCH+NCH)%NCH,c=chains[Math.round(k)%NCH];c.n++;SW.forEach((d,i)=>{const a=sample(q.l,q.s,q.L-d);for(let j=0;j<3;j++)c.p[i][j]+=a[j]})}
 const live=chains.map((c,i)=>({...c,i,a:i/NCH*6.28319})).filter(c=>c.n>12);for(const c of live)c.p=c.p.map(q=>q.map(v=>v/c.n));
 const S=M.S,mat=p=>[S,0,0,0,0,S,0,0,0,0,S,0,...p,1];M.newJoints=M.newJoints||[];const headNode=M.joints[head];const J0=M.joints.length+M.newJoints.length;
 live.forEach((c,k)=>{const b=M.newJoints.length;['A','B','End'].forEach((n,i)=>M.newJoints.push({name:`Hair ${k+1} ${n}`,world:mat(c.p[i]),...(i?{parentIndex:b+i-1}:{parentNode:headNode})}));c.j=J0+3*k});
 const swing=(end,rest,amount=1)=>{ // -> joints, weights for a point `rest` metres above its strand end
  const a=(az(end)+6.28319)%6.28319;let lo=null,hi=null,dl=9,dh=9;for(const c of live){const f=((a-c.a)%6.28319+6.28319)%6.28319,b=6.28319-f;if(f<dl){dl=f;lo=c}if(b<dh){dh=b;hi=c}}if(dl===0){hi=lo;dh=1}const k=smooth(dl/(dl+dh||1));
  // a strand that ends far away from its chain stays with the head: it would be thrown about like the end of a stick
  const far=Math.hypot(...[0,1,2].map(e=>end[e]-lerp(lo.p[2][e],hi.p[2][e],k)));amount*=1-smooth((far-.026)/.034);const wa=smooth((.088-rest)/.052)*amount,wb=smooth((.044-rest)/.044)*wa,A=wa-wb;
  const e=[[head,1-wa],[lo.j,A*(1-k)],[lo.j+1,wb*(1-k)],[hi.j,A*k],[hi.j+1,wb*k]].sort((x,y)=>y[1]-x[1]).slice(0,4);return [e.map(x=>x[1]>0?x[0]:0),e.map(x=>Math.max(0,x[1]))]};
 // --- 6. ribbons
 const nv=strands.length*K*2,o={P:new Float32Array(nv*3),NO:new Float32Array(nv*3),TAN:new Float32Array(nv*4),C:new Uint8Array(nv*4),J:new Uint8Array(nv*4),W:new Uint8Array(nv*4),I:new Uint32Array(strands.length*(K-1)*12),keepWinding:true};let vi=0,ii=0;
 const BASE=M.hair.base;
 for(const q of strands){const pts=[],ns=[];const g=q.g,lift=q.fly?lerp(.002,.0045,q.layer):q.fillr?lerp(-.0018,.0004,q.layer):lerp(-.0010,.0021,q.layer**.8);
  for(let k=0;k<K;k++){const t=k/(K-1),x=q.L*(t*.88+.12*t*t*(3-2*t)),p=sample(q.l,q.s,x),f=plane(Fh,p);const n=f&&f.w>FULL*.12?f.n:(ns.at(-1)?.n0||norm(sub(p,C)));const n0=k&&ns.at(-1)?norm(add(n,ns.at(-1).n0,.35)):n;
   const d=norm(sub(sample(q.l,q.s,Math.min(q.L,x+.006)),sample(q.l,q.s,Math.max(0,x-.006)))),side=norm(cross(n0,d));let a=p,b=0,nn=n0;
   if(g){let bi=0,bb=9;for(let i=0;i<g.l.length;i+=1){const e=g.l[i],dd=(e[0]-p[0])**2+(e[1]-p[1])**2+(e[2]-p[2])**2;if(dd<bb){bb=dd;bi=i}}const e=g.l[bi],v=sub(e,p),sd=dot(v,side),r=.0085;const tip=smooth((t-.30)/.70),room=1-smooth((Math.abs(sd)-.012)/.012);
     a=add(a,side,sd*g.pull*tip*room*(q.fly?.25:q.fillr?.12:1));b=1-clamp(Math.abs(sd)/r)**2;nn=norm(add(n0,side,-Math.max(-1,Math.min(1,sd/r))*.42*room*smooth(t/.25)));a=add(a,side,Math.sin(g.ph+(q.L-x)/g.wl*6.283)*g.amp*smooth(t/.4))}
   a=add(a,side,Math.sin(q.ph+x/q.wl*6.283)*q.amp*smooth(t/.2));
   let up=lift*smooth(t/.12)-(q.seam?.0008:.0022)*(1-smooth(t/.10))+(g?g.h*smooth(t/.3)+b*.0014*smooth(t/.35):0)+Math.sin(q.ph2+x/q.wl*4.4)*q.amp*.6*smooth(t/.2);up+=ease(p);if(q.fly)up+=.0035*smooth((t-.4)/.6)*Math.abs(Math.sin(q.ph2));
   a=add(a,n0,up);const sk=plane(Fs,a);if(sk&&sk.w>.6&&sk.d<.0012&&t>.4)a=add(a,sk.n,Math.min(.004,.0012-sk.d));pts.push(a);ns.push({n0,nn,t,x})}
  const end=q.l.at(-1),deep=clamp((lift+.0016)/.0037);
  for(let k=0;k<K;k++){const a=pts[k],{n0,nn,t,x}=ns[k],d=norm(sub(pts[Math.min(K-1,k+1)],pts[Math.max(0,k-1)]));let side=norm(cross(nn,d));const up=norm(cross(d,side));const ct=Math.cos(q.tw),st=Math.sin(q.tw);side=add([side[0]*ct,side[1]*ct,side[2]*ct],up,st);const w=q.w*(.55+.45*smooth(t/.15))*(1-.88*smooth((t-.62)/.38));
   const rootShade=lerp(.50,1,smooth((x-.002)/.055)),v=(rootShade*lerp(.68,1.07,deep)*(1+.12*q.tone+(g?g.tone:0))*lerp(1,1.12,smooth((t-.5)/.5)));const lin=[BASE[0]*v*(1+.02*q.hue),BASE[1]*v*(1-.03*q.hue+.10*smooth((t-.55)/.45)),BASE[2]*v*(1+.03*q.hue)];
   const [jj,ww]=swing(end,q.L-x);const wt=ww.reduce((a,b)=>a+b),wb=ww.map(v=>Math.round(v/wt*255));wb[0]+=255-wb.reduce((a,b)=>a+b);
   for(const s of [-1,1]){for(let e=0;e<3;e++)o.P[3*vi+e]=a[e]+side[e]*w*s;const nr=norm(add(up,side,s*.62));for(let e=0;e<3;e++){o.NO[3*vi+e]=nr[e]}const tg=norm(add(d,nr,-dot(d,nr)));o.TAN.set([...tg,1],4*vi);for(let e=0;e<3;e++)o.C[4*vi+e]=Math.max(0,Math.min(255,Math.round(255*lin[e])));o.C[4*vi+3]=255;for(let e=0;e<4;e++){o.J[4*vi+e]=jj[e];o.W[4*vi+e]=wb[e]}vi++}
   if(k){const b=vi-4;o.I.set([b,b+1,b+2,b+1,b+3,b+2,b,b+2,b+1,b+1,b+2,b+3],ii);ii+=12}}}
 const cov=new Float32Array(NG);for(let i=0;i<vi;i+=2){const q=[0,1,2].map(e=>Math.round((o.P[3*i+e]-O[e])/h));if(q.every((v,e)=>v>1&&v<G[e]-2))for(let z=-1;z<2;z++)for(let y=-1;y<2;y++)for(let x=-1;x<2;x++)cov[at(q[0]+x,q[1]+y,q[2]+z)]+=1}
 // --- 7. dark under-layer from the old sculpt, drawn in a little so it never pokes through
 const keep=[],sh=[],gone=[];const c1=new Float64Array(1),bare=w=>{const p=wp[w];if(P[3*p+1]>1.648||hair[w]<1)return false;return tri(cov,1,[P[3*p],P[3*p+1],P[3*p+2]],c1)[0]<7&&loose[w]};
 // only trim locks that hang clear of the skin
 const loose=new Uint8Array(nw);{const q=[];const dst=new Int32Array(nw).fill(99);for(let i=0;i<nw;i++)if(!hair[i]&&deg[i+1]>deg[i]){dst[i]=0;q.push(i)}for(let a=0;a<q.length;a++){const i=q[a];if(dst[i]>=5*RG)continue;for(let k=deg[i];k<deg[i+1];k++){const j=adj[k];if(dst[j]>dst[i]+1){dst[j]=dst[i]+1;q.push(j)}}}for(let i=0;i<nw;i++)loose[i]=dst[i]>=5*RG?1:0}for(let k=0;k<T.length;k+=3){const a=weld[T[k]],b=weld[T[k+1]],c=weld[T[k+2]];(a>=0&&b>=0&&c>=0&&hair[a]+hair[b]+hair[c]>=2?(bare(a)&&bare(b)&&bare(c)?gone:sh):keep).push(T[k],T[k+1],T[k+2])}
 M.tris.main=Uint32Array.from(keep);
 const edge=new Float32Array(nw).fill(1);{const inS=new Uint8Array(nw),inK=new Uint8Array(nw);for(const v of sh)inS[weld[v]]=1;for(const v of keep)if(weld[v]>=0)inK[weld[v]]=1;const dst=new Int32Array(nw).fill(99),q=[];for(let i=0;i<nw;i++)if(inS[i]&&inK[i]){dst[i]=0;q.push(i)}for(let a=0;a<q.length;a++){const i=q[a];if(dst[i]>=14*RG)continue;for(let k=deg[i];k<deg[i+1];k++){const j=adj[k];if(dst[j]>dst[i]+1&&inS[j]){dst[j]=dst[i]+1;q.push(j)}}}for(let i=0;i<nw;i++)edge[i]=smooth(dst[i]/(11*RG))}
 const mp=new Map(),ids=[],I=new Uint32Array(sh.length);sh.forEach((v,k)=>{const w=weld[v];if(!mp.has(w)){mp.set(w,ids.length);ids.push(w)}I[k]=mp.get(w)});const n=ids.length,b={P:new Float32Array(n*3),NO:new Float32Array(n*3),C:new Uint8Array(n*4),J:new Uint8Array(n*4),W:new Float32Array(n*4),I,keepWinding:true};
 ids.forEach((w,i)=>{const p=wp[w];let a=[P[3*p],P[3*p+1],P[3*p+2]];let f=plane(Fh,a);
  // a thin solid curl is laid down onto the smooth surface; the strands draw the curls
  if(!f||f.w<FULL*.4||f.d>.0035){let q=a;for(let s=0;s<30;s++){q=add(q,norm(sub(C,q)),.0015);const k=plane(Fh,q);if(k&&k.w>FULL*.6&&k.d<.0015){a=q;f=k;break}}}
  const e=edge[w],nr=[nrm[3*w],nrm[3*w+1],nrm[3*w+2]];
  let end=a,rest=.2;if(f&&f.w>FULL*.5){let q=a,s=0;for(;s<.1;s+=.005){const u=add(q,flow(q),.005),k=plane(Fh,u);if(!k||k.w<FULL)break;q=add(u,k.n,-k.d)}end=q;rest=s+.006;}else rest=.012;
  if(f&&f.w>FULL*.4){const flat=f.d>0?f.d:Math.max(-.004,f.d)*.75;a=add(a,f.n,(-flat-.0030)*lerp(f.d>.002?.55:.25,1,e)+ease(a)*.7)}else a=add(a,nr,-.0012*e);
  const s=f?norm(add(nr,f.n,1.2)):nr;b.P.set(a,3*i);b.NO.set(s,3*i);const pd=seg(a)[1],v=lerp(.50,.70,smooth((pd-.004)/.03))*lerp(1.4,1,e);const sc=.22*(1-smooth((pd-.0016)/.0035));const c=[0,1,2].map(k=>lerp(BASE[k]*v,[.42,.25,.21][k],sc*.3));for(let k=0;k<3;k++)b.C[4*i+k]=Math.round(255*c[k]);b.C[4*i+3]=255;const [jj,ww]=swing(end,rest,e);b.J.set(jj,4*i);b.W.set(ww,4*i)});
 M.opt.extra.push({name:'D hair',materials:[
   {def:{name:'D hair strands',doubleSided:false,extensions:{KHR_materials_anisotropy:{anisotropyStrength:.78,anisotropyRotation:0},KHR_materials_ior:{ior:M.hair.ior??1.46}},pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:M.hair.rough??.46}},aniso:true},
   {def:{name:'D hair under-layer',doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:.82}}}],prims:[{mat:0,...o},{mat:1,...b}]});
 let rad=9; // --- 8. spring settings
 const prev=M.finish;M.finish=g=>{prev?.(g);const node=k=>M.newJoints[k].node,first=M.newJoints.length-3*live.length;const inv=M.jpos('Head');const cen=[0,1.690,-.030];for(const c of live)for(const p of c.p)rad=Math.min(rad,Math.hypot(...sub(p,cen)));rad=Math.min(.085,rad-.013);
  const hm=M.jw[head],R=[hm.slice(0,3),hm.slice(4,7),hm.slice(8,11)],dv=sub(cen,inv),s2=dot(R[0],R[0]);const off=R.map(r=>dot(r,dv)/s2),dv2=sub([-.004,1.672,.004],inv),off2=R.map(r=>dot(r,dv2)/s2);
  g.extensionsUsed=[...new Set([...(g.extensionsUsed||[]),'VRMC_springBone'])];g.extensions.VRMC_springBone={specVersion:'1.0',colliders:[{node:headNode,shape:{sphere:{offset:off,radius:rad/S}}},{node:headNode,shape:{sphere:{offset:off2,radius:.066/S}}}],colliderGroups:[{name:'Head',colliders:[0]},{name:'Face',colliders:[1]}],
   springs:live.map((c,k)=>({name:'Hair '+(k+1),joints:[0,1,2].map(i=>({node:node(first+3*k+i),hitRadius:.008,stiffness:(M.hair.stiff??[1.15,.80,.80])[i],gravityPower:0,gravityDir:[0,-1,0],dragForce:.26})),colliderGroups:c.p.every(p=>Math.hypot(p[0]+.004,p[1]-1.672,p[2]-.004)>.066+.0095)?[0,1]:[0]}))}};
 return {part:M.part,islands:isl,hairVerts:hair.reduce((a,b)=>a+b),outer:outer.length,coherence:+(coh/on.length).toFixed(2),locks:locks.length,strands:strands.length,len:+(strands.reduce((a,q)=>a+q.L,0)/strands.length).toFixed(3),chains:live.map(c=>c.n),shell:sh.length/3,trimmed:gone.length/3,headRadius:+rad.toFixed(3),verts:nv,tris:ii/6};
};
