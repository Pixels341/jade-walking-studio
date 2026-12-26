// The landscape packs of the app: the pictures as they are, the models squeezed. Used by build.mjs; alone: node land/pack.mjs assets-folder
import {readFileSync,writeFileSync,rmSync} from 'node:fs';import {gzipSync} from 'node:zlib';import {join,dirname} from 'node:path';import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url));
export const LAND=['tex','nature','now','town','cars','race','racers','home','homein','salon','arcade','station'];
export function packLand(to,ids=LAND){for(const id of ids){let d=readFileSync(join(here,id+'.bin'));if(id!=='tex')d=gzipSync(d,{level:9});const f=join(to,`land${id}.js`);rmSync(f,{force:true});writeFileSync(f,`window.jadeData('land${id}','${d.toString('base64')}');\n`);console.log('land'+id,d.length)}}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])packLand(process.argv[2],process.argv.length>3?process.argv.slice(3):LAND);
