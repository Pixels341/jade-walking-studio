// The face as an unrolled map (angle around the head, height -> distance from the axis): clean skin colour, lips, brows, beard, pores.
import {clamp,smooth,mix,gauss,noise,cell,random,V3,Field} from './fields.mjs';
export const R0=.085,PW=3072,PH=2560,PIX=.2975/3072,S0=-.14875;
export const FACE={
 d:{ax:-.0145,az:0,y0:1.628,mid:-.0141,eye:{dx:.0334,y:1.7545,inn:.0152,out:.0150,R:.0125,hu:.0054,hl:.0040,yi:-.0024,yo:.0008,protrude:.0004,lash:.0060},iris:{base:[78,98,114],inner:[118,110,88],edge:[24,32,42]},mouth:[-.0135,1.6862,.0255],lips:{hu:.0068,hl:.0088,tint:[.84,.665,.68]},
  brow:[[.0125,.0112],[.024,.0148],[.038,.0166],[.0515,.0108]],browW:.0060,browN:620,browC:[.048,.034,.027],nose:1.7102,cheek:[.044,1.722],pores:.8,keep:.45},
 pixels:{ax:-.0018,az:0,y0:1.478,mid:-.0018,eye:{dx:.0366,y:1.6003,inn:.0166,out:.0156,R:.0125,hu:.0052,hl:.0043,yi:-.0022,yo:.0004,protrude:.0002,lash:.0066},iris:{base:[76,100,88],inner:[120,108,70],edge:[26,36,32]},mouth:[-.0018,1.5262,.0275],lips:{hu:.0078,hl:.0092,tint:[.85,.70,.70]},
  brow:[[.0145,.0195],[.027,.0232],[.043,.0246],[.0585,.0172]],browW:.0082,browN:900,browC:[.060,.040,.029],nose:1.5553,cheek:[.048,1.568],pores:1,keep:.5},
 robin:{ax:0,az:0,y0:1.455,mid:.0003,eye:{dx:.0325,y:1.5957,inn:.0126,out:.0126,R:.0122,hu:.0054,hl:.0043,yi:-.0007,yo:.0008,protrude:.0002,lash:.0068,lift:.0008},iris:{base:[96,102,102],inner:[122,116,98],edge:[38,42,46]},mouth:[.0018,1.5287,.0243],lips:{hu:.0098,hl:.0099,tint:[.85,.70,.70]},
  brow:[[.0125,.0128],[.0235,.0168],[.0385,.0186],[.0525,.0126]],browW:.0060,browN:640,browC:[.105,.068,.048],nose:1.5535,cheek:[.046,1.562],pores:.55,keep:1}};
/** Unrolled coordinates of every point: s, y, distance. */
export const unroll=(P,F)=>{const n=P.length/3,Q=new Float32Array(3*n);for(let i=0;i<n;i++){const x=P[3*i]-F.ax,z=P[3*i+2]-F.az;Q[3*i]=Math.atan2(x,z)*R0;Q[3*i+1]=P[3*i+1];Q[3*i+2]=Math.hypot(x,z)}return Q};
/** Nearest-to-the-viewer triangles of a map. */
export function raster(F,Q,I,use){const n=F.w*F.h,z=new Float32Array(n).fill(-9),tri=new Int32Array(n).fill(-1),R=new Float32Array(n),T=new Float32Array(n);for(let t=0;t<I.length/3;t++){if(use&&!use(t))continue;const a=I[3*t],b=I[3*t+1],c=I[3*t+2],ax=(Q[3*a]-F.x0)/F.st,ay=(Q[3*a+1]-F.y0)/F.st,bx=(Q[3*b]-F.x0)/F.st,by=(Q[3*b+1]-F.y0)/F.st,cx=(Q[3*c]-F.x0)/F.st,cy=(Q[3*c+1]-F.y0)/F.st,D=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(D<=1e-6||Math.abs(bx-ax)>200||Math.abs(cx-ax)>200)continue;
  const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(F.w-1,Math.max(ax,bx,cx)),y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(F.h-1,Math.max(ay,by,cy));for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const r=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/D,s=((bx-ax)*(y-ay)-(by-ay)*(x-ax))/D;if(r<0||s<0||r+s>1)continue;const d=Q[3*a+2]*(1-r-s)+Q[3*b+2]*r+Q[3*c+2]*s,o=y*F.w+x;if(d>z[o]){z[o]=d;tri[o]=t;R[o]=r;T[o]=s}}}
 return {z,tri,r:R,s:T}}
/** distance in points to the nearest point where bad() holds, up to max */
export function away(w,h,bad,max){const d=new Uint8Array(w*h).fill(max),q=[];for(let i=0;i<w*h;i++)if(bad(i)){d[i]=0;q.push(i)}for(let k=0;k<q.length;k++){const i=q[k],x=i%w,e=d[i]+1;if(e>=max)continue;for(const j of [x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<w*h&&d[j]>e){d[j]=e;q.push(j)}}return d}
/** Position and outward normal on the face for a point seen from the front. */
export const onFace=(F,rho)=>{const at=(s,y)=>{const r=rho.at(s,y),a=s/R0;return [F.ax+r*Math.sin(a),y,F.az+r*Math.cos(a)]},sOf=(x,y)=>{let a=0;for(let i=0;i<8;i++)a=Math.asin(clamp((x-F.ax)/rho.at(a*R0,y),-.98,.98));return a*R0};
 const nor=(s,y,e=.0012)=>V3.norm(V3.cross(V3.sub(at(s+e,y),at(s-e,y)),V3.sub(at(s,y+e),at(s,y-e))));return {at,sOf,nor}};
/** the line between the lips, found as the sharpest inward fold */
export function mouthLine(F,rho){const [mx,my,hw]=F.mouth,on=onFace(F,rho),pts=[];for(let k=-20;k<=20;k++){const x=mx+hw*k/20*1.02,s=on.sOf(x,my);let best=0,by=my;for(let y=my-.006;y<=my+.006;y+=.0002){const e=.0016,c=rho.at(s,y+e)+rho.at(s,y-e)-2*rho.at(s,y);if(c>best){best=c;by=y}}pts.push([k/20,by,best])}
 // smooth even+odd curve of 4th degree through the found places
 const m=5,A=Array.from({length:m},()=>new Float64Array(m+1));for(const [t,y,w] of pts){const p=[1,t,t*t,t**3,t**4];for(let i=0;i<m;i++){for(let j=0;j<m;j++)A[i][j]+=w*w*p[i]*p[j];A[i][m]+=w*w*p[i]*(y-my)}}for(let i=0;i<m;i++)A[i][i]+=A[0][0]*1e-3;for(let i=0;i<m;i++){for(let j=i+1;j<m;j++){const f=A[j][i]/A[i][i];for(let k=i;k<=m;k++)A[j][k]-=f*A[i][k]}}const c=Array(m);for(let i=m-1;i>=0;i--){c[i]=A[i][m];for(let j=i+1;j<m;j++)c[i]-=A[i][j]*c[j];c[i]/=A[i][i]}
 const line=t=>{const q=clamp(t,-1,1);return my+c[0]+c[1]*q+c[2]*q*q+c[3]*q**3+c[4]*q**4};for(const i of [2,3,4])c[i]*=.65;return {line,pts,c}}
/** how far inside the lips a point is: up>0 upper lip 0..1 from the line to the edge, <0 lower lip; big = outside */
export const lipsAt=(F,line)=>(x,y)=>{const [mx,,hw]=F.mouth,t=(x-mx)/hw,a=Math.abs(t),d=y-line(t);if(a>=1.05)return 9;const e=Math.sqrt(Math.max(0,1-Math.min(1,a)**2.0));const u=F.lips.hu*(Math.pow(Math.max(0,1-a**1.7),.9)*(1-.20*gauss(t/.11))*(1+.10*gauss((a-.24)/.16)))+1e-5,l=F.lips.hl*Math.pow(e,1.25)*(1+.05*gauss(t/.4))+1e-5;return d>=0?d/u:d/l};
/** Paints the three pictures of the face. */
export function paint(F,isD,{rho,detail,tone,dens,shade,lip,line,eyes,seed,photo=null}){
 const W=PW,H=PH,C=new Uint8Array(W*H*3),O=new Uint8Array(W*H*3),h=new Float32Array(W*H),hs=1000; // h in mm
 const r1=rho.copy().half().half(),cavA=rho.copy();cavA.blur(18);const cavB=r1.copy();cavB.blur(30);void hs;
 const fast=(f)=>{const {w,ch,d,x0,y0,st}=f;return (s,y,k)=>{const X=clamp((s-x0)/st,0,w-1.001),Y=clamp((y-y0)/st,0,f.h-1.001),i=X|0,j=Y|0,u=X-i,v=Y-j,o=(j*w+i)*ch+k,e=w*ch;return (d[o]*(1-u)+d[o+ch]*u)*(1-v)+(d[o+e]*(1-u)+d[o+e+ch]*u)*v}},fr=fast(rho),fa=fast(cavA),fb=fast(cavB),ft=fast(tone),fd=fast(detail),fD=dens&&fast(dens),fs=fast(shade),[mx,my,hw]=F.mouth;
 for(let j=0;j<H;j++){const y=F.y0+(H-.5-j)*PIX;for(let i=0;i<W;i++){const s=S0+(i+.5)*PIX,r=fr(s,y,0),x=F.ax+r*Math.sin(s/R0),X=s*1000,Y=y*1000,o=j*W+i;
   const T=[ft(s,y,0),ft(s,y,1),ft(s,y,2)],cav=(fa(s,y,0)-r)*1000,big=(fb(s,y,0)-r)*1000;
   const nose=gauss((x-mx)/.017)*gauss((y-F.nose-.006)/.013),chk=gauss((Math.abs(x-F.mid)-F.cheek[0])/.018)*gauss((y-F.cheek[1])/.017),chin=gauss((x-mx)/.02)*gauss((y-my+.028)/.013),fore=smooth((y-F.eye.y-.018)/.012);
   // --- colour: even tone, soft redness, blotches, a little of the photographed detail
   const n1=noise(X*.11,Y*.11,seed),n2=noise(X*.34,Y*.34,seed+1),n3=noise(X*1.1,Y*1.1,seed+2),n4=noise(X*2.6,Y*2.6,seed+3),red=.55*nose+.45*chk+.30*chin+.30*n1+.35*n2+.22*n3,lum=1.6*n2+2.0*n3+1.7*n4;
   let c=[T[0]+lum+2.0*red,T[1]+lum-5.6*red,T[2]+lum*1.05-4.8*red];const dk=F.keep*(1-smooth((Math.abs(s)-.10)/.02));for(let k=0;k<3;k++)c[k]+=fd(s,y,k)*dk;
   // pores
   const p1=cell(X/.62,Y/.62,seed+5),pr=(.35+.95*nose+.55*chk+.25*chin+.20*fore)*F.pores*(.5+.8*p1[2]),pore=gauss(p1[0]/.30)*pr,p2=cell(X/.36+9,Y/.36,seed+6),pd=1-3.5*pore/100;c=c.map((v,k)=>v*(pd-[.018,.034,.034][k]*pore));
   let ht=-.030*pore-.010*gauss(p2[0]/.4)+.008*n4+.012*n3*fore; // mm
   ht+=.006*(1-Math.min(1,Math.abs(noise(X*.9+Y*.35,Y*1.5,seed+8))*5))*-1;let ro=.53-.10*nose-.05*fore-.03*chin+.035*n2+.03*n3+.08*pore;
   // freckles and small marks
   const f1=cell(X/7.5,Y/7.5,seed+9);if(f1[2]>.80){const a=gauss(f1[0]*7.5/(.32+.5*(f1[2]-.8)))*(f1[2]>.988?.5:.15);c=c.map((v,k)=>v*(1-a*[.30,.46,.52][k]))}
   // shade in folds, taken from the real shape
   const sh=clamp(cav/1.2)*.16+clamp(big/8)*.07;c=c.map((v,k)=>v*(1-sh*[.72,1.05,1.05][k]));let ao=1-clamp(cav/1.0)*.5-clamp(big/8)*.35;
   // beard: grey-brown skin below the hairs
   if(fD){const b=clamp(fD(s,y,0));c=[mix(c[0],c[0]*.66,b*.85),mix(c[1],c[1]*.66,b*.85),mix(c[2],c[2]*.68,b*.85)];ro=mix(ro,.62,b);ht+=b*.02*n4}
   else{const b=.10*smooth((my+.018-y)/.012)*smooth((y-my+.055)/.02)*(1-smooth((Math.abs(s)-.07)/.03))+.10*gauss((y-my-.012)/.006)*gauss((x-mx)/.022);c=[c[0]*(1-.30*b),c[1]*(1-.18*b),c[2]*(1-.12*b)]}
   {const b=clamp(fs(s,y,0));c=[c[0]*(1-.46*b),c[1]*(1-.56*b),c[2]*(1-.58*b)]}
   // lips
   const L=lip(x,y),aL=Math.abs(L);if(aL<1.6){const wob=.05*noise(X*.5,Y*.5,seed+11),a=smooth((1.10+wob-aL)/.24),t=(x-mx)/hw,ln=1-Math.min(1,Math.abs(noise(X*1.25+.5*noise(Y*.6,X*.3,3),Y*.16,seed+12))*2.6),l2=noise(X*3.1,Y*.5,seed+13),k=F.lips.tint.map((q,e)=>T[e]*q*(1+.05*n2+.05*l2-.07*ln+(L<0?.07*gauss((aL-.45)/.3):-.05)));
     if(photo)for(let e=0;e<3;e++)k[e]=mix(photo.at(s,y,e),k[e],.16);
     c=c.map((v,e)=>mix(v,k[e],a*.94));ro=mix(ro,.36+.05*n3,a);ht=mix(ht,-.050*ln*ln+.022*l2+.012*n4,a);const edge=gauss((aL-1.12)/.10);ht+=.05*edge;c=c.map(v=>v*(1+.022*edge));
     const d=(y-line(clamp((x-mx)/hw,-1,1)))*1000,m=gauss(d/(.55+.35*noise(X*.2,1,7)))*smooth((1.04-Math.abs(t))/.10);c=c.map((v,e)=>v*(1-m*[.60,.78,.78][e]));ao*=1-.75*m}
   // around the eyes
   for(const e of eyes){const ex=x-e.cx,ey=y-e.cy;if(Math.abs(ex)<.034&&Math.abs(ey)<.026){const t=e.T(x),u=e.up(t),l=e.low(t),d=y>e.B(t)?y-u:l-y,upr=y>e.B(t),tr=(x-e.xi)/(e.xo-e.xi),inX=smooth((tr+.13)/.13)*smooth((1.13-tr)/.13),near=gauss(Math.max(0,d)/.0016)*inX;
      const lid=upr?smooth((e.fold(t)+.0006-d)/.0012)*inX:0,cr=gauss((y-u-e.fold(t))/.00062)*inX*smooth((t-.02)/.2),bag=gauss((ey+.0125)/.0055)*gauss(ex/.016);
      c=[c[0]*(1-.05*lid-.14*near-.26*cr-.055*bag),c[1]*(1-.10*lid-.27*near-.36*cr-.075*bag),c[2]*(1-.08*lid-.25*near-.34*cr-.045*bag)];if(upr&&d<.0011)c=c.map((v,k)=>v*(1-[.38,.46,.46][k]*gauss(Math.max(0,d)/.0005)*inX*smooth((t-.06)/.2)));ro=mix(ro,.42,lid*.6);
      const wr=gauss((ey+.009)/.008)*gauss(ex/.018)*.5+smooth((ex*e.s-.017)/.004)*gauss(ey/.011)*smooth((.031-ex*e.s)/.008);if(wr>.02){const ang=ex*e.s>.014?ey*1000*1.05+.10*(ex*e.s*1000-15)*Math.sign(ey):ey*1000*1.2-.018*(ex*1000)**2;const w=1-Math.min(1,Math.abs(noise(ex*220,ang,seed+15))*3.4);ht-=.030*w*w*wr;c=c.map(v=>v*(1-.022*w*w*wr))}ao*=1-.35*cr}}
   for(let k=0;k<3;k++)C[3*o+k]=clamp(Math.round(c[k]),0,255);O[3*o]=Math.round(255*clamp(ao,.12,1));O[3*o+1]=Math.round(255*clamp(ro,.05,1));O[3*o+2]=0;h[o]=ht;0}}
 const N=new Uint8Array(W*H*3),mm=PIX*1000*1.12;for(let j=0;j<H;j++)for(let i=0;i<W;i++){const o=j*W+i,a=h[j*W+Math.min(W-1,i+1)]-h[j*W+Math.max(0,i-1)],b=h[Math.min(H-1,j+1)*W+i]-h[Math.max(0,j-1)*W+i],x=-a/(2*mm),y=b/(2*mm),l=1/Math.sqrt(x*x+y*y+1);N[3*o]=Math.round(127.5+127.5*x*l);N[3*o+1]=Math.round(127.5+127.5*y*l);N[3*o+2]=Math.round(127.5+127.5*l)}
 return {color:{w:W,h:H,ch:3,px:C},orm:{w:W,h:H,ch:3,px:O},relief:{w:W,h:H,ch:3,px:N}}}
/** Thin tapering hairs that grow from the skin. list: {p,n,d,L,w,c,bend} */
export function hairs(list,K=4){const nv=list.length*K*2,o={P:new Float32Array(3*nv),NO:new Float32Array(3*nv),TAN:new Float32Array(4*nv),C:new Uint8Array(4*nv),I:new Uint32Array(list.length*(K-1)*6)};let v=0,q=0;for(const h of list){const side=V3.norm(V3.cross(h.n,h.d));for(let k=0;k<K;k++){const f=k/(K-1),lift=h.up*f*(1-.45*f),p=h.pts?h.pts(f):V3.add(V3.add(V3.add(h.p,h.d,h.L*f),h.n,h.L*lift),side,h.L*h.bend*f*f),w=h.w*(f<.4?1:1-.86*(f-.4)/.6);const nn=V3.norm(V3.add(h.n,h.d,-.25*f));
   for(const e of [-1,1]){for(let i=0;i<3;i++){o.P[3*v+i]=p[i]+side[i]*w*e;o.NO[3*v+i]=0;o.C[4*v+i]=clamp(Math.round(255*h.c[i]*(.72+.4*f)),0,255)}const N=V3.norm(V3.add(nn,side,.55*e));for(let i=0;i<3;i++)o.NO[3*v+i]=N[i];const tg=V3.norm(V3.add(h.d,N,-V3.dot(h.d,N)));o.TAN.set([...tg,1],4*v);o.C[4*v+3]=255;v++}
   if(k){const b=v-4;o.I.set([b,b+1,b+2,b+1,b+3,b+2],q);q+=6}}}return o}
/** Eyebrow hairs along a drawn curve. */
export function brows(F,on,seed){const r=random(seed),out=[],B=F.brow,cat=(t,k)=>{const n=B.length-1,x=clamp(t,0,.9999)*n,i=Math.floor(x),u=x-i,g=j=>B[clamp(j,0,n)][k];return .5*((2*g(i))+(g(i+1)-g(i-1))*u+(2*g(i-1)-5*g(i)+4*g(i+1)-g(i+2))*u*u+(3*g(i)-g(i-1)-3*g(i+1)+g(i+2))*u**3)};
 const wid=t=>F.browW*(t<.12?mix(.62,.95,t/.12):t<.55?1:mix(1,.22,smooth((t-.55)/.45)));
 for(const s of [-1,1])for(let k=0;k<F.browN;k++){const t=Math.pow(r(),1.0);if(t<.16&&r()>.30+.70*t/.16)continue;const a=(r()+r()-1)*.52,edge=Math.abs(a)/.52,x=F.mid+s*cat(t,0),y=F.eye.y+cat(t,1)+a*wid(t),e=.01,dx=cat(t+e,0)-cat(t-e,0),dy=cat(t+e,1)-cat(t-e,1),l=Math.hypot(dx,dy)||1,along=Math.atan2(dy/l,dx/l);
  // inner hairs stand up, then they lie down along the brow; upper ones lean down, lower ones lean up
  const ang=mix(1.25,along,smooth(t/.38))+(a<0?.42:-.40)*edge*smooth(t/.15)+(r()-.5)*.36,d2=[s*Math.cos(ang),Math.sin(ang)],S=on.sOf(x,y),p=on.at(S,y),n=on.nor(S,y,.002);let d=[d2[0],d2[1],0];d=V3.norm(V3.add(d,n,-V3.dot(d,n)));const L=mix(.0062,.0082,r())*(t<.1?.8:t>.8?.72:1);out.push({p:V3.add(p,n,-.0002),n,d,L,w:.000062*mix(.75,1.25,r()),c:F.browC.map(v=>v*mix(.7,1.5,r())),bend:(r()-.5)*.25+(a<0?-.10:.10)*s,up:mix(.06,.18,r())})}return out}
export {V3};
