// node land/pictures.mjs out.bin : puts all surfaces of land/tex in one file, in the same form as the models.
import {readdirSync,readFileSync,writeFileSync} from 'node:fs';import {join} from 'node:path';
const dir=join(import.meta.dirname,'tex'),parts=[],pictures={};let at=0;
for(const f of readdirSync(dir).filter(f=>f.endsWith('.webp')).sort()){const b=readFileSync(join(dir,f));pictures[f.slice(0,-5)]=[at,b.length];parts.push(b);at+=b.length;const pad=-at&3;if(pad){parts.push(Buffer.alloc(pad));at+=pad}}
let j=Buffer.from(JSON.stringify({models:{},pictures,signs:[]}));j=Buffer.concat([j,Buffer.alloc(-j.length&3,32)]);const h=Buffer.alloc(8);h.write('LAND');h.writeUInt32LE(j.length,4);writeFileSync(process.argv[2],Buffer.concat([h,j,...parts]));console.log('pictures',Object.keys(pictures).length,(at/1e6).toFixed(1),'MB');
