// Small numeric tools for the face: noise, height and colour maps seen from the front, and filling of gaps in them.
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t,gauss=x=>Math.exp(-x*x);
export const V3={add:(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1e-12;return [a[0]/l,a[1]/l,a[2]/l]},len:a=>Math.hypot(a[0],a[1],a[2])};
export function random(seed){return()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rnd=(x,y,s)=>{let h=Math.imul(x*374761393+y*668265263+s*974634777|0,1274126177);h^=h>>>15;h=Math.imul(h,2246822519);return ((h^h>>>13)>>>0)/2**32};
export const noise=(x,y,s)=>{const X=Math.floor(x),Y=Math.floor(y),u=smooth(x-X),v=smooth(y-Y);return mix(mix(rnd(X,Y,s),rnd(X+1,Y,s),u),mix(rnd(X,Y+1,s),rnd(X+1,Y+1,s),u),v)*2-1};
/** distance to the nearest and second nearest of scattered points, one per cell */
export const cell=(x,y,s)=>{const X=Math.floor(x),Y=Math.floor(y);let a=9,b=9,id=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const dx=X+i+rnd(X+i,Y+j,s)-x,dy=Y+j+rnd(X+i,Y+j,s+7)-y,d=dx*dx+dy*dy;if(d<a){b=a;a=d;id=rnd(X+i,Y+j,s+13)}else if(d<b)b=d}return [Math.sqrt(a),Math.sqrt(b),id]};
/** A map over x,y in metres with ch values per point; NaN = nothing known. */
export class Field{
 constructor(x0,y0,w,h,st,ch=1){Object.assign(this,{x0,y0,w,h,st,ch});this.d=new Float32Array(w*h*ch).fill(NaN)}
 static around(x,y,W,H,st,ch){return new Field(x-W/2,y-H/2,Math.round(W/st)+1,Math.round(H/st)+1,st,ch)}
 xy(i){return [this.x0+(i%this.w)*this.st,this.y0+Math.floor(i/this.w)*this.st]}
 at(x,y,k=0){const X=clamp((x-this.x0)/this.st,0,this.w-1.001),Y=clamp((y-this.y0)/this.st,0,this.h-1.001),i=Math.floor(X),j=Math.floor(Y),u=X-i,v=Y-j,o=(j*this.w+i)*this.ch+k,d=this.d,e=this.w*this.ch,A=d[o],B=d[o+this.ch],C=d[o+e],D=d[o+e+this.ch];let s=0,w=0;for(const [q,t] of [[A,(1-u)*(1-v)],[B,u*(1-v)],[C,(1-u)*v],[D,u*v]])if(q===q){s+=q*t;w+=t}return w>1e-6?s/w:NaN}
 copy(){const f=new Field(this.x0,this.y0,this.w,this.h,this.st,this.ch);f.d.set(this.d);return f}
 half(){const f=new Field(this.x0+this.st/2,this.y0+this.st/2,this.w>>1,this.h>>1,this.st*2,this.ch);for(let y=0;y<f.h;y++)for(let x=0;x<f.w;x++)for(let k=0;k<this.ch;k++){let s=0,n=0;for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]]){const v=this.d[((2*y+j)*this.w+2*x+i)*this.ch+k];if(v===v){s+=v;n++}}if(n)f.d[(y*f.w+x)*f.ch+k]=s/n}return f}
 /** Fills every unknown point so that it runs smoothly into what is known. bend: also continues slopes (for shapes). */
 fill({bend=false,rounds=60}={}){const F=this,{w,h,ch,d}=F,un=[];for(let i=0;i<w*h;i++)if(!(d[i*ch]===d[i*ch]))un.push(i);if(!un.length)return F;
  if(w>12&&h>12){const c=F.half().fill({bend,rounds:bend?rounds*2:rounds});for(const i of un){const [x,y]=F.xy(i);for(let k=0;k<ch;k++)d[i*ch+k]=c.at(x,y,k)}}else{let s=new Float64Array(ch),n=0;for(let i=0;i<w*h;i++)if(d[i*ch]===d[i*ch]){n++;for(let k=0;k<ch;k++)s[k]+=d[i*ch+k]}for(const i of un)for(let k=0;k<ch;k++)d[i*ch+k]=n?s[k]/n:0}
  const c=(i,x,y,k)=>d[(clamp(y,0,h-1)*w+clamp(x,0,w-1))*ch+k];
  for(let r=0;r<rounds;r++)for(let q=0;q<un.length;q++){const i=un[r&1?un.length-1-q:q],x=i%w,y=(i-x)/w;for(let k=0;k<ch;k++){const o=i*ch+k;if(bend){const a=c(0,x-1,y,k)+c(0,x+1,y,k)+c(0,x,y-1,k)+c(0,x,y+1,k),b=c(0,x-1,y-1,k)+c(0,x+1,y-1,k)+c(0,x-1,y+1,k)+c(0,x+1,y+1,k),e=c(0,x-2,y,k)+c(0,x+2,y,k)+c(0,x,y-2,k)+c(0,x,y+2,k);d[o]=(8*a-2*b-e)/20}else{const m=(c(0,x-1,y,k)+c(0,x+1,y,k)+c(0,x,y-1,k)+c(0,x,y+1,k))/4;d[o]+=(m-d[o])*1.6}}}
  return F}
 blur(n){const {w,h,ch}=this;let d=this.d;for(let r=0;r<n;r++){const o=new Float32Array(d.length);for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let k=0;k<ch;k++){let s=0,c=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const X=x+i,Y=y+j;if(X<0||Y<0||X>=w||Y>=h)continue;const v=d[(Y*w+X)*ch+k],q=(i?1:2)*(j?1:2);if(v===v){s+=v*q;c+=q}}o[(y*w+x)*ch+k]=c?s/c:NaN}d=o}this.d=d;return this}
}
/** All front-facing hits of the triangles under every point of a map, the nearest first: [z, triangle, r, s]. */
export function layers(F,P,I,use=null){const hit=new Map(),n=I.length/3;for(let t=0;t<n;t++){if(use&&!use(t))continue;const q=[0,1,2].map(e=>{const i=I[3*t+e];return [(P[3*i]-F.x0)/F.st,(P[3*i+1]-F.y0)/F.st,P[3*i+2]]}),D=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[2][0]-q[0][0])*(q[1][1]-q[0][1]);if(D<=1e-9)continue;const x0=Math.max(0,Math.ceil(Math.min(q[0][0],q[1][0],q[2][0]))),x1=Math.min(F.w-1,Math.max(q[0][0],q[1][0],q[2][0])),y0=Math.max(0,Math.ceil(Math.min(q[0][1],q[1][1],q[2][1]))),y1=Math.min(F.h-1,Math.max(q[0][1],q[1][1],q[2][1]));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const r=((x-q[0][0])*(q[2][1]-q[0][1])-(y-q[0][1])*(q[2][0]-q[0][0]))/D,s=((q[1][0]-q[0][0])*(y-q[0][1])-(q[1][1]-q[0][1])*(x-q[0][0]))/D;if(r<0||s<0||r+s>1)continue;const o=y*F.w+x,z=q[0][2]*(1-r-s)+q[1][2]*r+q[2][2]*s;let l=hit.get(o);if(!l)hit.set(o,l=[]);l.push([z,t,r,s])}}
 for(const l of hit.values())l.sort((a,b)=>b[0]-a[0]);return hit}
/** Joined pieces of a set of triangles over shared points. -> number of the piece per triangle, and their sizes */
export function pieces(I,of,n){const p=Int32Array.from({length:n},(_,i)=>i),f=i=>{while(p[i]!==i)i=p[i]=p[p[i]];return i};for(let k=0;k<I.length;k+=3){const a=f(of[I[k]]);for(const e of [1,2]){const b=f(of[I[k+e]]);if(a!==b)p[b]=a}}const id=new Int32Array(I.length/3),size=new Map();for(let t=0;t<id.length;t++){const r=f(of[I[3*t]]);id[t]=r;size.set(r,(size.get(r)??0)+1)}return {id,size}}
/** Point normals from the shape alone. */
export function normals(P,I,n,rounds=0){let N=new Float32Array(3*n);for(let k=0;k<I.length;k+=3){const [a,b,c]=[I[k],I[k+1],I[k+2]],e=[0,1,2].map(j=>P[3*b+j]-P[3*a+j]),f=[0,1,2].map(j=>P[3*c+j]-P[3*a+j]),m=V3.cross(e,f);for(const v of [a,b,c])for(let j=0;j<3;j++)N[3*v+j]+=m[j]}
 const unit=()=>{for(let i=0;i<n;i++){const l=Math.hypot(N[3*i],N[3*i+1],N[3*i+2])||1;for(let j=0;j<3;j++)N[3*i+j]/=l}};unit();for(let r=0;r<rounds;r++){const S=N.slice();for(let k=0;k<I.length;k+=3)for(let e=0;e<3;e++){const a=I[k+e],b=I[k+(e+1)%3];for(let j=0;j<3;j++){S[3*a+j]+=N[3*b+j]*.5;S[3*b+j]+=N[3*a+j]*.5}}N=S;unit()}return N}
