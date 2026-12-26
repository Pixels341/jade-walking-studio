// Finds the five fingers of a hand that has only one joint, and gives each three joints.
// Fingers are the places furthest from the wrist, walking over the skin; each one ends where it meets the next.
import {Vector3 as V} from 'three';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export function fingers(verts,tris,hand,joint,forward){
  const key=v=>v.p.map(x=>Math.round(x*4e4)).join(),id=new Map(),pts=[],of=new Map();verts.forEach((v,i)=>{let w=0;v.j.forEach((j,k)=>{if(j===hand)w+=v.w[k]});if(w<.5)return;const k=key(v);if(!id.has(k)){id.set(k,pts.length);pts.push(new V(...v.p))}of.set(i,id.get(k))});
  const adj=pts.map(()=>new Map());for(let k=0;k<tris.length;k+=3)for(let e=0;e<3;e++){const a=of.get(tris[k+e]),b=of.get(tris[k+(e+1)%3]);if(a==null||b==null||a===b)continue;const d=pts[a].distanceTo(pts[b]);adj[a].set(b,d);adj[b].set(a,d)}
  // walking distance from the wrist
  const D=new Float64Array(pts.length).fill(1e9),heap=[],push=(d,i)=>{let k=heap.push([d,i])-1;while(k){const p=k-1>>1;if(heap[p][0]<=heap[k][0])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p}},pop=()=>{const t=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let k=0;for(;;){let c=2*k+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[k][0]<=heap[c][0])break;[heap[k],heap[c]]=[heap[c],heap[k]];k=c}}return t};
  pts.forEach((p,i)=>{const t=p.clone().sub(joint).dot(forward);if(t<.012){D[i]=0;push(0,i)}});while(heap.length){const [d,i]=pop();if(d>D[i])continue;for(const [j,l] of adj[i])if(d+l<D[j]){D[j]=d+l;push(d+l,j)}}
  const order=[...pts.keys()].filter(i=>D[i]<1e8).sort((a,b)=>D[b]-D[a]),up=new Int32Array(pts.length).fill(-1),find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},born=new Map(),all=[];
  for(const i of order){up[i]=i;const near=[...new Set([...adj[i].keys()].filter(j=>up[j]>=0&&j!==i).map(find))];if(!near.length){born.set(i,{tip:i,top:D[i],set:[i]});continue}near.sort((a,b)=>born.get(b).top-born.get(a).top);const keep=near[0];up[i]=keep;born.get(keep).set.push(i);for(const o of near.slice(1)){const f=born.get(o);all.push({tip:f.tip,top:f.top,web:D[i],set:f.set.slice()});const m=born.get(keep);if(m.top-D[i]>.012&&!m.done&&f.top-D[i]>.012){m.done=true;all.push({tip:m.tip,top:m.top,web:D[i],set:m.set.slice(0,-1)})}up[o]=keep;m.set.push(...f.set)}}
  let five=all.sort((a,b)=>(b.top-b.web)-(a.top-a.web)).slice(0,5);if(five.length<5)return null;
  if(five[4].top-five[4].web<.015){
    // the fingers are modelled closed, side by side: the ends are still there, so each finger is the strip of the hand behind its end
    five=all.filter(f=>f.top>.1).sort((a,b)=>a.web-b.web).slice(0,5);if(five.length<5)return null;const split=Math.max(five[0].web,five[1].web),th=five[0].top<five[1].top?five[0]:five[1],rest=five.filter(f=>f!==th),tip=f=>pts[f.tip];
    const e=rest.flatMap(a=>rest.map(b=>[a,b])).sort((x,y)=>tip(y[0]).distanceTo(tip(y[1]))-tip(x[0]).distanceTo(tip(x[1])))[0],ax=tip(e[0]).clone().sub(tip(e[1]));ax.addScaledVector(forward,-ax.dot(forward)).normalize();const u=f=>tip(f).dot(ax),mine=new Set(th.set);
    for(const f of rest){f.web=f.top*.56;f.set=[]}pts.forEach((p,i)=>{if(D[i]>1e8||mine.has(i))return;const f=rest.reduce((a,b)=>Math.abs(p.dot(ax)-u(a))<Math.abs(p.dot(ax)-u(b))?a:b);if(D[i]>f.web)f.set.push(i)});five=[th,...rest];
    five.forEach(f=>f.fused=f!==th);
  }
  for(const f of five){const l=f.len=f.top-f.web,at=(lo,hi)=>{const c=new V();let n=0;for(const i of f.set){const s=(D[i]-f.web)/l;if(s>=lo&&s<hi){c.add(pts[i]);n++}}if(n&&f.fused){const lo3=new V(9,9,9),hi3=new V(-9,-9,-9);for(const i of f.set){const s=(D[i]-f.web)/l;if(s>=lo&&s<hi){lo3.min(pts[i]);hi3.max(pts[i])}}return n<3?null:lo3.add(hi3).multiplyScalar(.5)}return n?c.divideScalar(n):null};f.at=s=>{for(let w=.06;w<.5;w+=.05){const c=at(s-w,s+w);if(c)return c}};f.base=f.at(.05);f.end=pts[f.tip]}
  // the thumb starts closest to the wrist; the others go by their distance from it
  five.sort((a,b)=>a.web-b.web);const t0=five.map(f=>f.base.clone().sub(joint).dot(forward)),thumb=five.find(f=>f.fused===false)??five[t0.indexOf(Math.min(...t0))],rest=five.filter(f=>f!==thumb).sort((a,b)=>a.base.distanceTo(thumb.base)-b.base.distanceTo(thumb.base));
  const out=[];for(const [n,f] of [['Thumb',thumb],['Index',rest[0]],['Middle',rest[1]],['Ring',rest[2]],['Little',rest[3]]]){const dir=f.at(.30).sub(f.base).normalize(),th=n==='Thumb';f.j=th?[joint.clone().lerp(f.base,.42),f.base.clone().addScaledVector(dir,-.05*f.len),f.at(.50)]:[f.base.clone().addScaledVector(dir,-.33*f.len),f.at(.29),f.at(.64)];f.name=n;f.cut=th?[.0,.50]:[.29,.64];f.dir=dir;out.push(f)}
  // weights: soft over each joint, and from the palm into the first one
  const own=new Map();for(const f of out)for(const i of f.set)own.set(i,{f,s:(D[i]-f.web)/f.len});
  const weights=i=>{const p=pts[i],o=own.get(i),w=[];if(o){const {f,s}=o,a=smooth((s-f.cut[0]+.10)/.20),b=smooth((s-f.cut[1]+.09)/.18);if(f.name==='Thumb')w.push([f,0,1-a],[f,1,a-a*b],[f,2,a*b]);else w.push([f,0,1-a],[f,1,a-a*b],[f,2,a*b]);const g=f.name==='Thumb'?1:smooth((s+.36)/.36);return {w:w.map(([f,k,x])=>[f,k,x*g]),hand:1-g}}
    let sum=0;for(const f of out){const a=f.j[0],b=f.base,d=b.clone().sub(a),l=d.length(),q=p.clone().sub(a),x=q.dot(d)/(l*l),off=q.addScaledVector(d,-clamp(x)).length(),th=f.name==='Thumb',g=smooth(x*(th?1.1:1))*smooth((th?.024:.013)-off>0?((th?.024:.013)-off)/.008:0);if(g>.01){w.push([f,0,g]);sum+=g}}
    if(sum>1)for(const e of w)e[2]/=sum;return {w,hand:Math.max(0,1-sum)}};
  return {list:out,of,weights};
}
