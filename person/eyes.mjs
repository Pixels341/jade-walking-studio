// Real eyes: an eyeball with iris, a clear cornea in front of it, and lids that close over it.
// Lids are a fine ring of skin between the opening and an oval on the face; blinking slides the skin down over the ball.
import {clamp,smooth,mix,gauss,noise,random,V3} from './fields.mjs';
const Q=192,RINGS=24;
/** e: numbers of one person (metres), s: +1 for the person's left eye, -1 for the right. zb: height map of the face without the eye. */
export function eye(e,mid,s,zb){
 const cx=mid+s*e.dx,cy=e.y,xi=cx-s*e.inn,xo=cx+s*e.out,R=e.R,Rt=R+.0015,C=[cx,cy+(e.lift??-.0002),zb.at(cx,cy)+e.protrude-Rt];
 const X=t=>mix(xi,xo,t),B=t=>cy+mix(e.yi,e.yo,t),T=x=>clamp((x-xi)/(xo-xi)),pinch=t=>1-.42*gauss(t/.11);
 const up=t=>B(t)+e.hu*Math.pow(Math.max(0,Math.sin(Math.PI*Math.pow(t,.90))),.74)*pinch(t),low=t=>B(t)-e.hl*Math.pow(Math.max(0,Math.sin(Math.PI*Math.pow(t,1.14))),.82)*pinch(t);
 const ex=(xi+xo)/2,ey=B(.5)+.0012,ax=Math.abs(xo-xi)/2+.0052,ay=y=>y>ey?.0122:.0108,oval=(x,y)=>Math.hypot((x-ex)/ax,(y-ey)/ay(y)); // 1 on the oval
 const dome=(x,y)=>{const d=Math.hypot(x-C[0],y-C[1]),m=Rt*.93;return d<m?C[2]+Math.sqrt(Rt*Rt-d*d):C[2]+Math.sqrt(Rt*Rt-m*m)-(d-m)*2.6},ball=(x,y,r=R)=>{const d2=(x-C[0])**2+(y-C[1])**2;return d2<r*r*.93?C[2]+Math.sqrt(r*r-d2):null};
 const smax=(a,b,k)=>{const h=clamp(.5+.5*(a-b)/k);return mix(b,a,h)+k*h*(1-h)};
 const fold=t=>.0052*Math.pow(Math.max(0,Math.sin(Math.PI*mix(.10,.93,t))),.55);  // how far the crease lies above the opening
 const surf=(x,y)=>{const t=T(x),q=oval(x,y),z=smax(zb.at(x,y),dome(x,y),.0014),k=(y-up(t)-fold(t))/.0008,w=smooth((t-.04)/.2)*smooth((1.02-t)/.15);return mix(z-.0007*gauss(k)*w+.0004*gauss((y-up(t)-fold(t)-.0018)/.0012)*w,zb.at(x,y),smooth((q-.86)/.14))};
 const close=t=>mix(low(t),up(t),.11);
 // ---- ring of skin
 const P=[],D=[],I=[],ang=[];for(let q=0;q<Q;q++){const h=q/Q*2,upper=h<1,f=upper?h:2-h,t=(1-Math.cos(Math.PI*f))/2,c=[X(t),upper?up(t):low(t)],dy=close(t)-c[1],E=[ex-s*ax*1.15*Math.cos(Math.PI*f),ey+(upper?1:-1)*(upper?.0122:.0108)*1.15*Math.sin(Math.PI*f)];ang.push({t,upper,c,dy,E});
  for(let r=0;r<=RINGS;r++){const a=Math.pow(r/RINGS,1.3),x=mix(c[0],E[0],a),y=mix(c[1],E[1],a),y2=y+dy*Math.pow(1-a,1.15),sink=.00014*smooth((a-.90)/.1);const z=surf(x,y)-sink,z2=surf(x,y2)-sink;P.push([x,y,z]);D.push([0,y2-y,z2-z])}}
 const at=(q,r)=>((q+Q)%Q)*(RINGS+1)+r,flip=s>0;for(let q=0;q<Q;q++)for(let r=0;r<RINGS;r++){const a=at(q,r),b=at(q+1,r),c=at(q+1,r+1),d=at(q,r+1);I.push(...(flip?[a,b,c,a,c,d]:[a,c,b,a,d,c]))}
 // ---- the wet edge of the lids
 const rim={P:[],D:[],C:[],I:[]},K=5,edge=(q,close)=>{const {t,upper,c,dy}=ang[q],y0=c[1]+(close?dy:0),sg=upper?-1:1,o=[],room=Math.abs(up(t)-low(t))*(close?.05:.40);for(let k=0;k<K;k++){const ins=Math.min(room,[0,.00022,.00042,.00060,.00080][k]),x=c[0],y=y0+sg*ins,z0=surf(c[0],y0),b=ball(x,y),deep=[0,.00012,.00050,.0011,.0030][k];let z=z0-deep;if(b!==null&&k===K-1)z=Math.min(z0-.0005,b+.00003);else if(k===K-1)z=z0-.0042;o.push([x,y,z])}return o};
 const tone=[[188,132,120],[199,142,132],[188,116,110],[158,84,80],[96,44,42]];for(let q=0;q<Q;q++){const a=edge(q,false),b=edge(q,true);for(let k=0;k<K;k++){rim.P.push(a[k]);rim.D.push(V3.sub(b[k],a[k]));const u=ang[q].upper,l=k<3&&u?.74:.88;rim.C.push(tone[k].map(v=>v*l))}}
 for(let q=0;q<Q;q++)for(let k=0;k<K-1;k++){const a=q*K+k,b=((q+1)%Q)*K+k;rim.I.push(...(flip?[a,b+1,b,a,a+1,b+1]:[a,b,b+1,a,b+1,a+1]))}
 // ---- the small pink corner towards the nose
 {const o=rim.P.length,c=[X(.045),B(.045)+.0001,surf(X(.045),B(.045))-.0022],n=14,m=9;for(let j=0;j<=m;j++)for(let i=0;i<n;i++){const a=i/n*6.2832,b=j/m*Math.PI;rim.P.push([c[0]+.0024*Math.sin(b)*Math.cos(a),c[1]+.0016*Math.sin(b)*Math.sin(a),c[2]+.0013*Math.cos(b)]);rim.D.push([0,-.0004,-.0012]);rim.C.push([172,98,92])}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=o+j*n+i,b=o+j*n+(i+1)%n;rim.I.push(a,a+n,b+n,a,b+n,b)}}
 // ---- shade the lids throw on the ball
 const shade={P:[],D:[],C:[],I:[]},A=[[.0000,.62,.40],[.0011,.34,.16],[.0026,.12,.04],[.0046,0,0]];const soft=(q,k,cl)=>{const {t,upper,c,dy}=ang[q],h=Math.abs(up(t)-low(t))*(cl?.04:.46),y=c[1]+(cl?dy:0)+(upper?-1:1)*Math.min(h*(k?k/3:0),A[k][0]),b=ball(c[0],y);return [c[0],y,(b??surf(c[0],c[1])-.0040)+.00010]};
 for(let q=0;q<Q;q++)for(let k=0;k<4;k++){const a=soft(q,k,false),b=soft(q,k,true),{upper,t}=ang[q],corner=1+.7*(1-smooth(Math.min(t,1-t)/.16));shade.P.push(a);shade.D.push(V3.sub(b,a));shade.C.push([58,24,20,255*Math.min(.85,A[k][upper?1:2]*corner)])}
 for(let q=0;q<Q;q++)for(let k=0;k<3;k++){const a=q*4+k,b=((q+1)%Q)*4+k;shade.I.push(...(flip?[a,b+1,b,a,a+1,b+1]:[a,b,b+1,a,b+1,a+1]))}
 // ---- lashes: thin tapering blades, [points while open], [points while closed]
 const rnd=random(s>0?71:72),lashes=[],LU=e.lash??.0064;for(const [n,upper] of [[96,true],[52,false]])for(let k=0;k<n;k++){const t=clamp(mix(.07,.985,(k+rnd()*.8)/n)),y=upper?up(t):low(t),yc=close(t),L=(upper?LU*mix(.62,1.08,Math.pow(Math.sin(Math.PI*clamp(t*.86+.07)),.6)):.0036*mix(.7,1,t))*mix(.8,1.12,rnd()),fan=s*(mix(-.34,.62,t)+.20*(rnd()-.5)),cl=(rnd()-.5)*.14,cu=mix(.50,.78,rnd());
   const line=(yy,open)=>{const z=surf(X(t),yy)-.0002,o=[];for(let i=0;i<6;i++){const f=i/5,fw=L*(f-.16*f*f)*.92,h=upper?(open?-.20*f+cu*f*f:-.62*f+.34*f*f):-.62*f+.18*f*f;o.push([X(t)+L*(fan*f*(.6+.4*f)+cl*f*f),yy+L*h+(upper?-.0001:.0001),z+fw])}return o};lashes.push({open:line(y,true),shut:line(yc,false),w:(upper?.000085:.000060)*mix(.8,1.2,rnd())})}
 return {xi,xo,B,C,P,D,I,ang,rim,shade,lashes,oval,up,low,T,fold,surf,R,ball,s,ex,ey,cx,cy}}
/** The eyeball looking straight ahead (+z), its picture and the clear front. */
export function globe(R){const ti=Math.asin(.0059/R),N=72,rho=t=>Math.pow(t/1.75,.60)*.5,ball={P:[],N:[],T:[],I:[]},iris={P:[],N:[],T:[],I:[]},cornea={P:[],N:[],I:[]};
 const ring=(m,t,z,rad,n,uv=true)=>{for(let i=0;i<N;i++){const a=i/N*6.28319,c=Math.cos(a),s=Math.sin(a);m.P.push([rad*c,rad*s,z]);m.N.push(V3.norm([n[0]*c,n[0]*s,n[1]]));if(uv){const r=rho(t);m.T.push([.5+r*c,.5-r*s])}}},strip=(m,rows)=>{for(let j=0;j<rows-1;j++)for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N;m.I.push(a,a+N,b+N,a,b+N,b)}};
 const M=26;for(let j=0;j<M;j++){const t=ti+(1.72-ti)*Math.pow(j/(M-1),1.15);ring(ball,t,R*Math.cos(t),R*Math.sin(t),[Math.sin(t),Math.cos(t)])}strip(ball,M);
 const zi=R*Math.cos(ti);for(let j=0;j<12;j++){const f=j/11,t=Math.max(1e-4,ti*f);ring(iris,t,zi-.00055*(1-f*f)-(f<.3?.0002:0),R*Math.sin(ti)*Math.sin(t)/Math.sin(ti),[-.10*f,1])}strip(iris,12);
 const rc=.0076,lim=Math.asin(.00615/rc),zc=R*Math.cos(Math.asin(.00615/R))-rc*Math.cos(lim)-.00004;for(let j=0;j<14;j++){const t=Math.max(1e-4,lim*j/13);ring(cornea,t,zc+rc*Math.cos(t),rc*Math.sin(t),[Math.sin(t),Math.cos(t)],false)}
 const j0=14;for(let j=0;j<16;j++){const t0=Math.asin(.00615/R),t=t0+(1.5-t0)*(j+1)/16;ring(cornea,t,(R+.00006)*Math.cos(t),(R+.00006)*Math.sin(t),[Math.sin(t),Math.cos(t)],false)}strip(cornea,j0+16);return {ball,iris,cornea,rho,ti}}
export function eyePicture(g,R,col,W=1024){const px=new Uint8Array(W*W*3),pupil=.00205;for(let y=0;y<W;y++)for(let x=0;x<W;x++){const X=(x+.5)/W-.5,Y=(y+.5)/W-.5,r=Math.hypot(X,Y),a=Math.atan2(Y,X),t=1.75*Math.pow(r/.5,1/.60),q=R*Math.sin(Math.min(t,1.57))*1000; // distance from the middle in mm
   const ca=Math.cos(a),sa=Math.sin(a),n=(f,k,s)=>noise(ca*f+31,sa*f+17,s)*.5+noise(ca*f*2.1+5,sa*f*2.1+k*r*40,s+1)*.5;
   // white of the eye, warmer towards the corners, with fine veins
   const v1=1-Math.min(1,Math.abs(noise(X*26+3*noise(X*9,Y*9,3),Y*26+3*noise(X*9,Y*9,4),5))*9),v2=1-Math.min(1,Math.abs(noise(X*52+2*noise(X*15,Y*15,6),Y*52,7))*8),far=smooth((q-6.6)/5.5);
   let c=[mix(222,206,far),mix(217,188,far),mix(211,178,far)].map((v,i)=>v+2*noise(X*60,Y*60,9)-[8,34,34][i]*far*(.75*Math.max(0,v1)**2+.5*Math.max(0,v2)**2));
   // iris
   const f=clamp((q-pupil*1000)/(5.9-pupil*1000)),fib=.55*n(13,.6,21)+.45*n(27,.9,31),cr=gauss((f-.32-.05*n(7,0,41))/.10),lim=smooth((f-.70)/.30);
   let ir=[0,1,2].map(i=>mix(mix(col.inner[i],col.base[i],smooth((f-.10)/.34)),col.edge[i],lim*.85)*(1+.34*fib*(1-.4*lim)+.16*cr)*(1-.55*gauss(f/.07))*(1-.20*Math.max(0,-n(9,.2,51))));
   const wi=smooth((6.12-q)/.42);c=c.map((v,i)=>mix(v*(1-.18*gauss((q-6.3)/.7)),ir[i],wi));const wp=smooth((pupil*1000+.10-q)/.16);c=c.map(v=>mix(v,5,wp));const o=3*(y*W+x);for(let k=0;k<3;k++)px[o+k]=clamp(Math.round(c[k]),0,255)}return {w:W,h:W,ch:3,px}}
