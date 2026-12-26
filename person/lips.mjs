// D's mouth. The model has about a dozen large triangles there and a smeared picture, so this cuts that piece out
// and puts in a finely shaped one with both lips, painted on clean skin. a: to D's left, b: up, h: forward, in mm.
import {Vector3 as V,Vector2,ShapeUtils} from 'three';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t,gauss=x=>Math.exp(-x*x);
const CA=.5,CB=-1,RA=40,RB=18,HALF=23,A0=-44,B0=-23,WA=88,WB=44; // hole, half width of the mouth, picture area
const hole=Array.from({length:36},(_,i)=>{const t=i/36*2*Math.PI;return [CA+RA*Math.cos(t),CB+RB*Math.sin(t)]});
/** How far inside the hole, in mm (roughly). */
const inside=(a,b)=>{const x=(a-CA)/RA,y=(b-CB)/RB,r=Math.hypot(x,y);return r<1e-6?RB:(1-r)*Math.hypot(a-CA,b-CB)/r};
// value noise
const rnd=(x,y,s)=>{let h=Math.imul(x*374761393+y*668265263+s*974634777|0,1274126177);h^=h>>>15;h=Math.imul(h,2246822519);return ((h^h>>>13)>>>0)/2**32};
const noise=(x,y,s)=>{const X=Math.floor(x),Y=Math.floor(y),u=smooth(x-X),v=smooth(y-Y);return mix(mix(rnd(X,Y,s),rnd(X+1,Y,s),u),mix(rnd(X,Y+1,s),rnd(X+1,Y+1,s),u),v)*2-1};

// ---- the shape of the mouth
const n=a=>(a-CA)/HALF,line=a=>{const x=Math.abs(n(a));return 2.75-.75*gauss((a-CA)/3.4)+.28*gauss((Math.abs(a-CA)-8)/4.5)-.85*x*x+(x>1?.85*(x*x-1):0)};
const top=a=>{const x=clamp(Math.abs(n(a))),d=Math.abs(a-CA);return 5.5*Math.pow(1-Math.pow(x,1.6),.95)-.80*gauss(d/3.0)+.20*gauss((d-5.5)/2.6)},low=a=>{const x=clamp(Math.abs(n(a)));return 7.6*Math.pow(1-Math.pow(x,2.0),.88)};
/** Lips standing out from the face. */
function relief(a,b){const x=Math.abs(n(a)),d=b-line(a),T=top(a),B=low(a),w=smooth((1.06-x)/.42);let h=0;
  if(d>=0){const t=d/Math.max(T,.8);h=t<1?1.5*Math.pow(Math.sin(Math.PI*clamp(.16+.84*t*.92)),.8)*w*(1-.35*t):0;h+=.25*gauss((t-1)/.2)*w}
  else{const t=-d/Math.max(B,.8);h=t<1.15?3.3*Math.pow(Math.max(0,Math.sin(Math.PI*clamp(.10+.90*t/1.15))),.85)*w:0}
  h-=2.4*gauss(d/.75)*smooth((1.10-x)/.25);                       // the parting
  h-=.9*gauss((Math.abs(a-CA)-HALF-.5)/2.6)*gauss(d/2.8);        // the corners tuck in
  h-=.45*gauss((a-CA)/2.3)*smooth((d-T-.4)/2)*smooth((16-d)/5);  // the groove under the nose
  return h}
function lipColor(a,b,skin){const x=Math.abs(n(a)),d=b-line(a),T=top(a),B=low(a),up=d>=0,E=up?T:B,t=Math.abs(d)/Math.max(E,.5);
  const soft=up?1.0:1.5,edge=smooth((E+soft-Math.abs(d))/(2*soft))*smooth((1.03-x)/.13);let c=skin.slice();
  // skin next to the lips: a pale rim above, a little shade below
  const rim=up?.018*gauss((d-T-1.1)/1.0):-.075*gauss((-d-B-2.2)/2.4);c=c.map(v=>v*(1+rim*smooth((1.05-x)/.3)));
  const base=up?[179,118,111]:[193,131,124],deep=up?[150,92,86]:[168,104,97];
  const wave=a*1.55+.9*noise(a*.35,b*.12,5),fold=.5*noise(wave,b*.16,1)+.5*noise(wave*2.1,b*.22,2);
  const lip=base.map((v,i)=>mix(deep[i],v,smooth(t*1.5))*(1+.050*fold*smooth(t*3)*smooth((1.15-t)*3)+.018*noise(a*3,b*3,3)));
  if(!up)for(let i=0;i<3;i++)lip[i]*=1+.055*gauss((t-.45)/.28)*gauss((a-CA)/12);
  c=c.map((v,i)=>mix(v,mix(v*.55+lip[i]*.45,lip[i],smooth(edge*1.3)),edge));
  // the parting, thinner towards the corners
  const w=mix(.30,.52,smooth((1-x)*2.2)),k=gauss(d/w)*smooth((1.09-x)/.10)*.90,near=gauss(d/1.7)*smooth((1.07-x)/.2)*.22;
  c=c.map((v,i)=>mix(v*(1-near*[.8,1,1][i]),[92,48,45][i],k));
  const tuck=gauss((Math.abs(a-CA)-HALF-.2)/1.5)*gauss(d/1.5)*.24;return {c:c.map((v,i)=>v*(1-tuck*[.75,1,1][i])),lip:edge}}

export function lips(M,tex,normal,f,c){
  const {P,N,UV,J,W,I}=M,at=(A,s,i)=>Array.from({length:s},(_,k)=>A[s*i+k]),abh=i=>{const q=new V(P[3*i],P[3*i+1],P[3*i+2]).sub(c);return [q.dot(f.u)*1000,q.dot(f.v)*1000,q.dot(f.w)*1000]};
  // ---- cut the hole: every front triangle keeps only the pieces outside it
  const verts=[],key=new Map(),out=[],front=[];const old=i=>({p:at(P,3,i),n:at(N,3,i),t:at(UV,2,i),j:at(J,4,i),w:at(W,4,i),q:abh(i)});
  const between=(x,y,t)=>{const m=(a,b)=>a.map((v,k)=>mix(v,b[k],t)),w=new Map();x.j.forEach((j,k)=>w.set(j,(w.get(j)??0)+x.w[k]*(1-t)));y.j.forEach((j,k)=>w.set(j,(w.get(j)??0)+y.w[k]*t));const l=[...w].sort((a,b)=>b[1]-a[1]).slice(0,4);while(l.length<4)l.push([0,0]);const s=l.reduce((a,e)=>a+e[1],0);return {p:m(x.p,y.p),n:m(x.n,y.n),t:m(x.t,y.t),j:l.map(e=>e[0]),w:l.map(e=>e[1]/s),q:m(x.q,y.q)}};
  const mixBary=(T,a,b,c)=>{const s=b+c;return s<1e-9?between(T[0],T[1],0):between(T[0],between(T[1],T[2],c/s),s)};
  const extra=[];const keep=[];
  for(let k=0;k<I.length;k+=3){const ids=[I[k],I[k+1],I[k+2]],t=ids.map(old);const near=t.every(v=>v.q[2]>30)&&Math.max(...t.map(v=>v.q[0]))>CA-RA&&Math.min(...t.map(v=>v.q[0]))<CA+RA&&Math.max(...t.map(v=>v.q[1]))>CB-RB&&Math.min(...t.map(v=>v.q[1]))<CB+RB;
    if(near||t.every(v=>v.q[2]>25&&Math.abs(v.q[0])<90&&Math.abs(v.q[1])<50))front.push(t);
    if(!near){keep.push(...ids);continue}
    // The outline of the hole meets each edge of a triangle in the same points on both sides, so nothing can come apart.
    const area=(t[1].q[0]-t[0].q[0])*(t[2].q[1]-t[0].q[1])-(t[1].q[1]-t[0].q[1])*(t[2].q[0]-t[0].q[0]),T=area<0?[t[0],t[2],t[1]]:t,runs=[];let any=false;
    const ring=[];for(let e=0;e<3;e++){const a=T[e],b=T[(e+1)%3];let t0=0,t1=1,e0=-1,e1=-1;for(let k=0;k<hole.length&&t0<=t1;k++){const A=hole[k],B=hole[(k+1)%hole.length],s=v=>(B[0]-A[0])*(v.q[1]-A[1])-(B[1]-A[1])*(v.q[0]-A[0]),x=s(a),y=s(b);if(x<0&&y<0){t0=2;break}if(x<0){const u=x/(x-y);if(u>t0){t0=u;e0=k}}else if(y<0){const u=x/(x-y);if(u<t1){t1=u;e1=k}}}
      if(!(t0<t1)){ring.push({v:a});continue}any=true;if(e0>=0)ring.push({v:a},{v:between(a,b,t0),go:'in',k:e0});else ring.push({v:a,inn:true});if(e1>=0)ring.push({v:between(a,b,t1),go:'out',k:e1})}
    if(!any){keep.push(...ids);continue}
    const n=ring.length;for(let s=0;s<n;s++){if(ring[s].go!=='out')continue;const piece=[ring[s].v];let m=(s+1)%n;while(!ring[m].go){piece.push(ring[m].v);m=(m+1)%n}if(ring[m].go!=='in')throw Error('outline');piece.push(ring[m].v);
      // back along the outline of the hole
      const D=(T[1].q[0]-T[0].q[0])*(T[2].q[1]-T[0].q[1])-(T[2].q[0]-T[0].q[0])*(T[1].q[1]-T[0].q[1]),spot=([a,b])=>{const r=((a-T[0].q[0])*(T[2].q[1]-T[0].q[1])-(b-T[0].q[1])*(T[2].q[0]-T[0].q[0]))/D,y=((T[1].q[0]-T[0].q[0])*(b-T[0].q[1])-(T[1].q[1]-T[0].q[1])*(a-T[0].q[0]))/D;return mixBary(T,1-r-y,r,y)};
      for(let k=ring[m].k;k!==ring[s].k;k=(k+hole.length-1)%hole.length)piece.push(spot(hole[k]));
      const flat=piece.map(v=>new Vector2(v.q[0],v.q[1]));for(const f of ShapeUtils.triangulateShape(flat,[]))extra.push(...(area<0?[f[0],f[2],f[1]]:f).map(x=>piece[x]))}}
  // ---- what is there now, seen from the front: height, colour and lighting direction
  const S=12,w=WA*S,h=WB*S,Z=new Float32Array(w*h).fill(-1),C=new Float32Array(w*h*3),L=new Float32Array(w*h*3),who=new Int32Array(w*h).fill(-1);
  const pick=(t,u,v,k)=>{const x=clamp(u*t.w-.5,0,t.w-1.001),y=clamp(v*t.h-.5,0,t.h-1.001),X=Math.floor(x),Y=Math.floor(y),i=(Y*t.w+X)*t.ch+k,a=x-X,b=y-Y;return mix(mix(t.px[i],t.px[i+t.ch],a),mix(t.px[i+t.w*t.ch],t.px[i+t.w*t.ch+t.ch],a),b)};
  for(const [ti,t] of front.entries()){const p=t.map(v=>[(v.q[0]-A0)*S,(B0+WB-v.q[1])*S,v.q[2]]),D=(p[1][0]-p[0][0])*(p[2][1]-p[0][1])-(p[2][0]-p[0][0])*(p[1][1]-p[0][1]);if(!D)continue;
    const e1=new V(...t[1].p).sub(new V(...t[0].p)),e2=new V(...t[2].p).sub(new V(...t[0].p)),du1=t[1].t[0]-t[0].t[0],dv1=t[1].t[1]-t[0].t[1],du2=t[2].t[0]-t[0].t[0],dv2=t[2].t[1]-t[0].t[1];
    for(let y=Math.max(0,Math.ceil(Math.min(p[0][1],p[1][1],p[2][1])));y<=Math.min(h-1,Math.max(p[0][1],p[1][1],p[2][1]));y++)for(let x=Math.max(0,Math.ceil(Math.min(p[0][0],p[1][0],p[2][0])));x<=Math.min(w-1,Math.max(p[0][0],p[1][0],p[2][0]));x++){
      const r=((x-p[0][0])*(p[2][1]-p[0][1])-(y-p[0][1])*(p[2][0]-p[0][0]))/D,s=((p[1][0]-p[0][0])*(y-p[0][1])-(p[1][1]-p[0][1])*(x-p[0][0]))/D,q=1-r-s;if(q<-1e-6||r<-1e-6||s<-1e-6)continue;const z=q*p[0][2]+r*p[1][2]+s*p[2][2],o=y*w+x;if(z<Z[o])continue;Z[o]=z;who[o]=ti;
      const b=[q,r,s],lerp3=(g,k)=>b[0]*t[0][g][k]+b[1]*t[1][g][k]+b[2]*t[2][g][k],u=lerp3('t',0),v=lerp3('t',1);for(let k=0;k<3;k++)C[3*o+k]=pick(tex,u,v,k);
      const nn=new V(lerp3('n',0),lerp3('n',1),lerp3('n',2)).normalize(),x1=new V().crossVectors(e2,nn),x0=new V().crossVectors(nn,e1),T=x1.clone().multiplyScalar(du1).addScaledVector(x0,du2),B=x1.multiplyScalar(dv1).addScaledVector(x0,dv2),m=1/Math.sqrt(Math.max(T.lengthSq(),B.lengthSq(),1e-30)),flip=du1*dv2-dv1*du2<0?-1:1;
      const g=[0,1,2].map(k=>pick(normal,u,v,k)/127.5-1),l=nn.clone().multiplyScalar(g[2]).addScaledVector(T,g[0]*m).addScaledVector(B,-g[1]*m).normalize();void flip;L[3*o]=l.dot(f.u);L[3*o+1]=l.dot(f.v);L[3*o+2]=l.dot(f.w)}}
  // ---- clean skin and a calm surface below the lips, filled in from the rim
  const G=2,gw=WA*G+1,gh=WB*G+1,fill=(src,ch,gap,sunk=false)=>{const o=new Float32Array(gw*gh*ch),free=new Uint8Array(gw*gh);for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const a=A0+x/G,b=B0+WB-y/G;free[y*gw+x]=inside(a,b)>gap&&(!sunk||((a-CA)/33)**2+((b+3.5)/11.5)**2<1)?1:0;let n=0;for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){const X=clamp(Math.round(x*S/G+i),0,w-1),Y=clamp(Math.round(y*S/G+j),0,h-1),q=Y*w+X;if(Z[q]<0)continue;n++;for(let k=0;k<ch;k++)o[(y*gw+x)*ch+k]+=src[q*ch+k]}for(let k=0;k<ch;k++)o[(y*gw+x)*ch+k]/=n||1}
    for(let it=0;it<2500;it++)for(let y=1;y<gh-1;y++)for(let x=1;x<gw-1;x++){const q=y*gw+x;if(!free[q])continue;for(let k=0;k<ch;k++){const e=q*ch+k,m=(o[e-ch]+o[e+ch]+o[e-gw*ch]+o[e+gw*ch])/4;o[e]+=(m-o[e])*1.85}}
    return (a,b,k=0)=>{const x=clamp((a-A0)*G,0,gw-1.001),y=clamp((B0+WB-b)*G,0,gh-1.001),X=Math.floor(x),Y=Math.floor(y),i=(Y*gw+X)*ch+k;return mix(mix(o[i],o[i+ch],x-X),mix(o[i+gw*ch],o[i+gw*ch+ch],x-X),y-Y)}};
  const skin=fill(C,3,1.2),plane=fill(Z,1,.8,true),old2=(a,b)=>{const X=clamp(Math.round((a-A0)*S),0,w-1),Y=clamp(Math.round((B0+WB-b)*S),0,h-1);return Z[Y*w+X]};
  // a light smoothing takes the corners off the large triangles
  const ring=Array.from({length:12},(_,i)=>[Math.cos(i*.5236),Math.sin(i*.5236)]),calm=(a,b)=>{let s=plane(a,b)*2,n=2;for(const [r,w] of [[1.6,1],[3.2,.6]])for(const [x,y] of ring){s+=w*plane(a+x*r,b+y*r);n+=w}return s/n};
  const height=(a,b)=>{const i=inside(a,b),o=old2(a,b);if(i<=0)return o;const x=(a-CA)/27,y=(b+.5)/9;return mix(o,calm(a,b)+2.0*Math.exp(-x*x*1.3-y*y)+relief(a,b),smooth(i/3.2))};
  // ---- pictures of the new piece
  const color=new Uint8Array(w*h*3),nrm=new Uint8Array(w*h*3),mr=new Uint8Array(w*h*3),H=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)H[y*w+x]=height(A0+x/S,B0+WB-y/S);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const o=y*w+x,a=A0+x/S,b=B0+WB-y/S,i=inside(a,b),t=smooth((i-.3)/2.6);let rough=193,lip=0;
    if(t>0){const grain=.010*noise(a*2.6,b*2.6,7)+.012*noise(a*.8,b*.8,8)+.006*noise(a*6,b*6,9),s=[0,1,2].map(k=>skin(a,b,k)*(1+grain)),r=lipColor(a,b,s);lip=r.lip;for(let k=0;k<3;k++)color[3*o+k]=clamp(Math.round(mix(C[3*o+k],r.c[k],t)),0,255)}else for(let k=0;k<3;k++)color[3*o+k]=Math.round(C[3*o+k]);
    mr[3*o]=255;mr[3*o+1]=rough-Math.round(62*lip*t);mr[3*o+2]=0;
    const e=3,g=(X,Y)=>H[clamp(Y,0,h-1)*w+clamp(X,0,w-1)],fine=lip*.05*noise(a*2.1,b*.35,4),gx=(g(x+e,y)-g(x-e,y))/(2*e/S)+fine*2,gy=(g(x,y-e)-g(x,y+e))/(2*e/S),l=new V(-gx,-gy,1).normalize(),q=smooth((i-.4)/4);
    const d=new V(mix(L[3*o],l.x,q),mix(L[3*o+1],l.y,q),mix(L[3*o+2],l.z,q)).normalize();if(Z[o]<0)d.set(0,0,1);nrm[3*o]=Math.round((d.x+1)*127.5);nrm[3*o+1]=Math.round((d.y+1)*127.5);nrm[3*o+2]=Math.round((d.z+1)*127.5)}
  // ---- the piece itself: a fine grid whose rim lies just behind the skin around the hole
  const st=.8,pv=[],id=new Map(),pi=[];const vert=(i,j)=>{const k=i+','+j;if(!id.has(k)){const a=CA+i*st,b=CB+j*st,z=height(a,b)-(inside(a,b)<.15?.10:0),q=c.clone().addScaledVector(f.u,a/1000).addScaledVector(f.v,b/1000).addScaledVector(f.w,z/1000);id.set(k,pv.length);const t=front[who[clamp(Math.round((B0+WB-b)*S),0,h-1)*w+clamp(Math.round((a-A0)*S),0,w-1)]];let e=null;if(t){const D=(t[1].q[0]-t[0].q[0])*(t[2].q[1]-t[0].q[1])-(t[2].q[0]-t[0].q[0])*(t[1].q[1]-t[0].q[1]),r=clamp(((a-t[0].q[0])*(t[2].q[1]-t[0].q[1])-(b-t[0].q[1])*(t[2].q[0]-t[0].q[0]))/D),y=clamp(((t[1].q[0]-t[0].q[0])*(b-t[0].q[1])-(t[1].q[1]-t[0].q[1])*(a-t[0].q[0]))/D);e=between(between(t[0],t[1],r+y>1e-9?r/Math.max(r+y,1):0),t[2],r+y>1e-9?y/Math.max(r+y,1):0)}pv.push({p:q.toArray(),n:f.w.toArray(),t:[(a-A0)/WA,(B0+WB-b)/WB],j:e?.j??[0,0,0,0],w:e?.w??[1,0,0,0]})}return id.get(k)};
  const ni=Math.ceil(RA/st)+1,nj=Math.ceil(RB/st)+1;for(let j=-nj;j<nj;j++)for(let i=-ni;i<ni;i++){const q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]];if(q.some(([x,y])=>inside(CA+x*st,CB+y*st)>-.05)&&q.every(([x,y])=>old2(CA+x*st,CB+y*st)>0)){const v=q.map(([x,y])=>vert(x,y));pi.push(v[0],v[1],v[2],v[0],v[2],v[3])}}
  return {keep,extra,patch:{verts:pv,index:pi,tangent:[...f.u.toArray(),1]},pictures:{color:{w,h,ch:3,px:color},normal:{w,h,ch:3,px:nrm},mr:{w,h,ch:3,px:mr}},cut:front.length};
}
