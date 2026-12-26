// node person/pictures.mjs model.glb out   Decodes the three pictures of a source model once and keeps them raw, for body.mjs and finish.mjs.
import fs from 'node:fs';import {read,png} from './glb.mjs';
const [,,f,out]=process.argv,{g,view}=read(f);const meta=[];for(const [i,n] of [[0,'normal'],[1,'color'],[2,'rough']]){const p=png(view(g.images[i].bufferView));fs.writeFileSync(out+'-'+n+'.raw',p.px);meta.push([n,p.w,p.h,p.ch])}fs.writeFileSync(out+'.json',JSON.stringify(meta));console.log(meta);
