// Turns the running motion that came with D (person/gait.json, 64 poses of one cycle) into src/rungait.js:
// one cycle that starts when the left foot lands, the same for both sides, smoothed, 32 samples per channel.
import {readFileSync,writeFileSync} from 'node:fs';import {Quaternion as Q,Vector3 as V} from 'three';
const g=JSON.parse(readFileSync(new URL('gait.json',import.meta.url))),F=g.Running,N=F.length,LAND=18.5,rest=g.rest,d=(a,b)=>new V(...rest[a]).distanceTo(new V(...rest[b])),L=d('leftUpperLeg','leftLowerLeg')+d('leftLowerLeg','leftFoot');
const wrap=i=>((i%N)+N)%N,lerp=(f,i)=>{const a=Math.floor(i),t=i-a,x=f(wrap(a)),y=f(wrap(a+1));return x.map((v,k)=>v+(y[k]-v)*t)},vec=q=>{let [x,y,z,w]=q;if(w<0)[x,y,z,w]=[-x,-y,-z,-w];const s=Math.hypot(x,y,z),a=2*Math.atan2(s,w);return s<1e-7?[0,0,0]:[x/s*a,y/s*a,z/s*a]};
const other=n=>n.replace('left','right'),pitch=([x,y,z,w])=>Math.atan2(-2*(y*z-w*x),1-2*(x*x+y*y));
const ch={};const add=(name,f,g)=>{ch[name]=Array.from({length:N},(_,k)=>{const i=LAND+k,a=lerp(f,i),b=lerp(g,i+N/2);return a.map((v,j)=>(v+b[j])/2)})};
for(const b of ['hips','spine','chest','upperChest','neck','head'])add(b,i=>vec(F[i][b].q),i=>{const [x,y,z]=vec(F[i][b].q);return [x,-y,-z]});
for(const b of ['leftShoulder','leftUpperArm','leftLowerArm','leftHand'])add(b.slice(4),i=>vec(F[i][b].q),i=>{const [x,y,z]=vec(F[i][other(b)].q);return [x,-y,-z]});
// pitch of the foot, unwrapped so that it never jumps
const P={};for(const s of ['left','right']){let last=null;P[s]=F.map(f=>{let p=pitch(f[s+'Foot'].q);if(last!==null)while(p-last>Math.PI)p-=2*Math.PI;last=p;return p})}
const leg=s=>i=>{const f=F[i],h=f[s+'UpperLeg'].p,a=f[s+'Foot'].p,m=s==='left'?1:-1;return [(a[2]-h[2])/L,(a[1]-h[1])/L,P[s][i],m*(a[0]-f.hips.p[0])/L]};add('Leg',leg('left'),leg('right'));
const mz=F.reduce((a,f)=>a+f.hips.p[2],0)/N;add('Body',i=>{const p=F[i].hips.p;return [p[0]/L,(p[1]-rest.hips[1])/L,(p[2]-mz)/L]},i=>{const p=F[i].hips.p;return [-p[0]/L,(p[1]-rest.hips[1])/L,(p[2]-mz)/L]});
// keep the first few harmonics: drops capture noise, keeps every real motion
const out={},H={Leg:9,default:6};for(const [n,rows] of Object.entries(ch)){const w=rows[0].length;out[n]=Array.from({length:32},()=>Array(w).fill(0));for(let j=0;j<w;j++)for(let h=0;h<=(H[n]??H.default);h++){let a=0,b=0;rows.forEach((r,i)=>{const p=2*Math.PI*h*i/N;a+=r[j]*Math.cos(p);b+=r[j]*Math.sin(p)});a*=(h?2:1)/N;b*=2/N;for(let k=0;k<32;k++){const p=2*Math.PI*h*k/32;out[n][k][j]+=a*Math.cos(p)+b*Math.sin(p)}}}
const dir=(a,b)=>new V(...rest[b]).sub(new V(...rest[a])).normalize().toArray().map(v=>+v.toFixed(4));
const text=`// One cycle of a natural run, measured from the running motion of the model D (see person/fit.mjs). Starts when the left foot lands.\n// Rotation vectors are turns away from the rest pose. Lengths are in leg lengths. Leg: ankle ahead of and above the hip joint, pitch of the foot, distance from the middle.\nexport const SAMPLES = 32;\nexport const RUN = {\n${Object.entries(out).map(([n,r])=>`  ${n}: [${r.map(v=>'['+v.map(x=>+x.toFixed(4)).join(', ')+']').join(', ')}],`).join('\n')}\n};\n/** Which way the measured body's arms point at rest, on the left. */\nexport const REST = { UpperArm: ${JSON.stringify(dir('leftUpperArm','leftLowerArm'))}, LowerArm: ${JSON.stringify(dir('leftLowerArm','leftHand'))} };\n`;
writeFileSync(new URL('../src/rungait.js',import.meta.url),text);
const show=(n,j,s=1)=>console.log(n.padEnd(12),j,out[n].filter((_,k)=>k%2===0).map(r=>(r[j]*s).toFixed(s>1?0:2)).join(' '));show('Leg',0);show('Leg',1);show('Leg',2,57.3);show('Leg',3);show('Body',0);show('Body',1);show('Body',2);for(const n of ['hips','spine','chest','upperChest','neck','head','Shoulder','UpperArm','LowerArm','Hand'])for(let j=0;j<3;j++)show(n,j,57.3);
