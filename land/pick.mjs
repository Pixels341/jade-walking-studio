// node pick.mjs in.bin out.bin regexp : a model file with only the models whose name fits
import {readFileSync,writeFileSync} from 'node:fs';const [,,from,to,want]=process.argv,R=new RegExp(want);
const b=readFileSync(from),n=b.readUInt32LE(4),h=JSON.parse(b.subarray(8,8+n)),d=b.subarray(8+n),out=[];let at=0;
const put=(q)=>{const pad=-at&3;if(pad){out.push(Buffer.alloc(pad));at+=pad}out.push(d.subarray(q[0],q[0]+q[1]));q[0]=at;at+=q[1]};
for(const k of Object.keys(h.models)){if(!R.test(k)){delete h.models[k];continue}for(const l of h.models[k])for(const p of l.parts)for(const a of ['p','nr','c','u','f'])put(p[a])}
let j=Buffer.from(JSON.stringify(h));j=Buffer.concat([j,Buffer.alloc(-j.length&3,32)]);const e=Buffer.alloc(8);e.write('LAND');e.writeUInt32LE(j.length,4);writeFileSync(to,Buffer.concat([e,j,...out]));console.log(to.split(/[\\/]/).pop(),Object.keys(h.models).length,'models',(at/1e6).toFixed(1),'MB');
