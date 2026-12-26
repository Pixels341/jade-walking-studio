// Makes a coarse body fine, and turns what its relief picture only pretends into real shape.
// Every triangle is split until its sides are short enough, bulged between its corners (Phong tessellation), and then all points move
// a little so that the surface faces the way the relief picture says (Nehab et al. 2005: normals for the small shapes, the old positions for the big ones).
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a)||1e-12;return [a[0]/l,a[1]/l,a[2]/l]};
export function weldOf(verts,q=1e5){const m=new Map(),of=new Int32Array(verts.length);let n=0;verts.forEach((v,i)=>{const k=Math.round(v.p[0]*q)+'_'+Math.round(v.p[1]*q)+'_'+Math.round(v.p[2]*q);let w=m.get(k);if(w===undefined)m.set(k,w=n++);of[i]=w});return {of,n}}
export function sampler(T){return (u,v)=>{const x=u*T.w-.5,y=v*T.h-.5,x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,X=i=>Math.min(T.w-1,Math.max(0,i)),Y=i=>Math.min(T.h-1,Math.max(0,i)),a=(Y(y0)*T.w+X(x0))*T.ch,b=(Y(y0)*T.w+X(x0+1))*T.ch,c=(Y(y0+1)*T.w+X(x0))*T.ch,d=(Y(y0+1)*T.w+X(x0+1))*T.ch,p=T.px,g=k=>(p[a+k]*(1-fx)+p[b+k]*fx)*(1-fy)+(p[c+k]*(1-fx)+p[d+k]*fx)*fy;return [g(0),g(1),g(2)]}}
/** size(p) = wanted side length at a place, in metres. wave = largest shape taken from the relief, in metres. */
export function refine(verts,main,relief,{size,wave=.06,alpha=.8,iterations=140,keep=null,say=()=>{}}){
 const nv0=verts.length,W0=weldOf(verts),wn=Array.from({length:W0.n},()=>[0,0,0]);verts.forEach((v,i)=>{for(let k=0;k<3;k++)wn[W0.of[i]][k]+=v.n[k]});wn.forEach((n,i)=>wn[i]=norm(n));
 const out=[],src=[],cache=new Map(),tex=sampler(relief);
 const mid=(a,b)=>{const k=a<b?a*4194304+b:b*4194304+a;let i=cache.get(k);if(i!==undefined)return i;const x=verts[a],y=verts[b],m=(p,q)=>p.map((v,e)=>(v+q[e])/2),w=new Map();x.j.forEach((j,e)=>x.w[e]&&w.set(j,(w.get(j)??0)+x.w[e]/2));y.j.forEach((j,e)=>y.w[e]&&w.set(j,(w.get(j)??0)+y.w[e]/2));const l=[...w].sort((p,q)=>q[1]-p[1]).slice(0,4);while(l.length<4)l.push([0,0]);const s=l.reduce((p,e)=>p+e[1],0);
  i=verts.push({p:m(x.p,y.p),n:m(x.n,y.n),t:m(x.t,y.t),j:l.map(e=>e[0]),w:l.map(e=>e[1]/s)})-1;cache.set(k,i);return i};
 const long=(a,b)=>{const p=verts[a].p,q=verts[b].p;return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])>size([(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2])};
 // positions stay flat while splitting (so both sides of an edge decide alike); the place inside the old triangle is remembered
 const bary=new Map(),phong=new Map();
 for(let k=0;k<main.length;k+=3){const T=[main[k],main[k+1],main[k+2]],B=new Map([[T[0],[1,0,0]],[T[1],[0,1,0]],[T[2],[0,0,1]]]),st=[T],bm=(a,b)=>{const i=mid(a,b);if(!B.has(i)){const x=B.get(a),y=B.get(b);B.set(i,[(x[0]+y[0])/2,(x[1]+y[1])/2,(x[2]+y[2])/2])}return i};
  while(st.length){const [a,b,c]=st.pop(),e=[long(a,b),long(b,c),long(c,a)],n=e[0]+e[1]+e[2];if(!n){out.push(a,b,c);src.push(k);continue}const ab=e[0]&&bm(a,b),bc=e[1]&&bm(b,c),ca=e[2]&&bm(c,a),L=(x,y)=>{const p=verts[x].p,q=verts[y].p;return (p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2};
   if(n===3)st.push([a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]);else if(n===2){const quad=(x,y,z,w,tip)=>{st.push(tip);L(x,z)<L(y,w)?st.push([x,y,z],[x,z,w]):st.push([x,y,w],[y,z,w])};if(!e[0])quad(a,b,bc,ca,[ca,bc,c]);else if(!e[1])quad(b,c,ca,ab,[ab,ca,a]);else quad(c,a,ab,bc,[bc,ab,b])}
   else if(e[0])st.push([a,ab,c],[ab,b,c]);else if(e[1])st.push([b,bc,a],[bc,c,a]);else st.push([c,ca,b],[ca,a,b])}
  // bulge between the corners
  const P=T.map(i=>verts[i].p),N=T.map(i=>wn[W0.of[i]]);for(const [i,b] of B){if(i<nv0||phong.has(i))continue;const p=verts[i].p,q=[0,0,0];for(let e=0;e<3;e++){const d=dot(sub(p,P[e]),N[e]);for(let j=0;j<3;j++)q[j]+=b[e]*(p[j]-d*N[e][j])}phong.set(i,q.map((v,j)=>p[j]*(1-alpha)+v*alpha))}}
 const {of,n:nw}=weldOf(verts);const X0=new Float64Array(nw*3),cn=new Float32Array(nw);verts.forEach((v,i)=>{const p=phong.get(i)??v.p,w=of[i];cn[w]++;for(let k=0;k<3;k++)X0[3*w+k]+=p[k];v.n=norm(v.n)});for(let w=0;w<nw;w++)for(let k=0;k<3;k++)X0[3*w+k]/=cn[w];
 say('split into',out.length/3,'triangles,',nw,'points');
 // which way each small triangle should face
 const nt=out.length/3,TN=new Float32Array(nt*3),fr=new Map(),frame=k=>{let f=fr.get(k);if(f)return f;const [a,b,c]=[0,1,2].map(e=>verts[main[k+e]]),e1=sub(b.p,a.p),e2=sub(c.p,a.p),x1=b.t[0]-a.t[0],y1=b.t[1]-a.t[1],x2=c.t[0]-a.t[0],y2=c.t[1]-a.t[1],d=x1*y2-x2*y1||1e-14;f=[norm(e1.map((v,i)=>(v*y2-e2[i]*y1)/d)),norm(e2.map((v,i)=>(v*x1-e1[i]*x2)/d))];fr.set(k,f);return f};
 const face=(i,n,g,b)=>{};void face;
 const SP=[[1/3,1/3,1/3],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6],[.44,.44,.12],[.12,.44,.44],[.44,.12,.44]];
 for(let t=0;t<nt;t++){const [a,b,c]=[out[3*t],out[3*t+1],out[3*t+2]].map(i=>verts[i]),[g,bt]=frame(src[t]),s=[0,0,0];for(const w of SP){const n=norm([0,1,2].map(e=>w[0]*a.n[e]+w[1]*b.n[e]+w[2]*c.n[e])),m=tex(w[0]*a.t[0]+w[1]*b.t[0]+w[2]*c.t[0],w[0]*a.t[1]+w[1]*b.t[1]+w[2]*c.t[1]).map(v=>v/127.5-1),d=dot(g,n),T=norm([g[0]-d*n[0],g[1]-d*n[1],g[2]-d*n[2]]);let B=cross(n,T);if(dot(B,bt)>0)B=B.map(v=>-v);const r=norm([0,1,2].map(e=>T[e]*m[0]+B[e]*m[1]+n[e]*m[2]));for(let e=0;e<3;e++)s[e]+=r[e]}TN.set(norm(s),3*t)}
 // the old triangles say which side is out
 {let flip=0;for(let t=0;t<nt;t++){const [a,b,c]=[0,1,2].map(e=>of[out[3*t+e]]),p=i=>[X0[3*i],X0[3*i+1],X0[3*i+2]],n=cross(sub(p(b),p(a)),sub(p(c),p(a)));if(dot(n,[TN[3*t],TN[3*t+1],TN[3*t+2]])<0)flip++}say('triangles facing against the relief',(100*flip/nt).toFixed(1)+'%')}
 const h2=new Float32Array(nw),hc=new Float32Array(nw);for(let t=0;t<nt;t++)for(let e=0;e<3;e++){const a=of[out[3*t+e]],b=of[out[3*t+(e+1)%3]],l=(X0[3*a]-X0[3*b])**2+(X0[3*a+1]-X0[3*b+1])**2+(X0[3*a+2]-X0[3*b+2])**2;h2[a]+=l;h2[b]+=l;hc[a]++;hc[b]++}
 const lam=new Float32Array(nw),fixed=new Uint8Array(nw);for(let w=0;w<nw;w++){lam[w]=hc[w]?hc[w]*(6.283/wave)**2*h2[w]/hc[w]:1}
 if(keep)verts.forEach((v,i)=>{if(keep(v))fixed[of[i]]=1});
 // near-degenerate edges must not dominate: every edge counts the same, small tangential stiffness keeps the net in order
 const mu=.02,E=new Int32Array(nt*3*2);for(let t=0;t<nt;t++)for(let e=0;e<3;e++){E[6*t+2*e]=of[out[3*t+e]];E[6*t+2*e+1]=of[out[3*t+(e+1)%3]]}
 const mul=(x,y)=>{for(let w=0;w<nw;w++)for(let k=0;k<3;k++)y[3*w+k]=lam[w]*x[3*w+k];for(let t=0;t<nt;t++){const n0=TN[3*t],n1=TN[3*t+1],n2=TN[3*t+2];for(let e=0;e<3;e++){const a=3*E[6*t+2*e],b=3*E[6*t+2*e+1],d0=x[a]-x[b],d1=x[a+1]-x[b+1],d2=x[a+2]-x[b+2],s=d0*n0+d1*n1+d2*n2,r0=s*n0+mu*d0,r1=s*n1+mu*d1,r2=s*n2+mu*d2;y[a]+=r0;y[a+1]+=r1;y[a+2]+=r2;y[b]-=r0;y[b+1]-=r1;y[b+2]-=r2}}for(let w=0;w<nw;w++)if(fixed[w])y[3*w]=y[3*w+1]=y[3*w+2]=0};
 // solve for the movement d: A d = -(normal part of A) x0
 const N=nw*3,d=new Float64Array(N),r=new Float64Array(N),p=new Float64Array(N),q=new Float64Array(N);for(let t=0;t<nt;t++){const n0=TN[3*t],n1=TN[3*t+1],n2=TN[3*t+2];for(let e=0;e<3;e++){const a=3*E[6*t+2*e],b=3*E[6*t+2*e+1],s=(X0[a]-X0[b])*n0+(X0[a+1]-X0[b+1])*n1+(X0[a+2]-X0[b+2])*n2;r[a]-=s*n0;r[a+1]-=s*n1;r[a+2]-=s*n2;r[b]+=s*n0;r[b+1]+=s*n1;r[b+2]+=s*n2}}for(let w=0;w<nw;w++)if(fixed[w])r[3*w]=r[3*w+1]=r[3*w+2]=0;
 p.set(r);let rr=0;for(let i=0;i<N;i++)rr+=r[i]*r[i];const r0=rr;let it=0;for(;it<iterations&&rr>r0*1e-7;it++){mul(p,q);let pq=0;for(let i=0;i<N;i++)pq+=p[i]*q[i];const al=rr/pq;let rn=0;for(let i=0;i<N;i++){d[i]+=al*p[i];r[i]-=al*q[i];rn+=r[i]*r[i]}const be=rn/rr;rr=rn;for(let i=0;i<N;i++)p[i]=r[i]+be*p[i]}
 let mx=0,me=0;for(let w=0;w<nw;w++){const l=Math.hypot(d[3*w],d[3*w+1],d[3*w+2]);me+=l;mx=Math.max(mx,l)}say('shape from the relief:',it,'rounds, points moved',(me/nw*1000).toFixed(2),'mm on average,',(mx*1000).toFixed(1),'mm at most');
 verts.forEach((v,i)=>{const w=of[i];v.p=[X0[3*w]+d[3*w],X0[3*w+1]+d[3*w+1],X0[3*w+2]+d[3*w+2]]});return {main:out,of,n:nw,TN}}
