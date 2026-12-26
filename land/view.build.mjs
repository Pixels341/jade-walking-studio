// node land/view.build.mjs folder pack=file.bin… : builds the viewing page. Run from the JadeWalk folder.
import {gzipSync} from 'node:zlib';import {join,resolve} from 'node:path';import {createRequire} from 'node:module';import {writeFileSync,readFileSync,mkdirSync,rmSync} from 'node:fs';
const {build}=createRequire(join(process.env.USERPROFILE,'Desktop','Jade VTuber','Jade Streaming Room Tracker','package.json'))('vite'),out=resolve(process.argv[2]);mkdirSync(join(out,'assets'),{recursive:true});
const put=(f,d)=>{rmSync(f,{force:true});writeFileSync(f,d)};
const t=await build({logLevel:'warn',configFile:false,publicDir:false,build:{target:'es2022',write:false,lib:{entry:resolve('land/view.js'),formats:['iife'],name:'LandView'},rollupOptions:{output:{codeSplitting:false}}}});
put(join(out,'view.js'),(t[0]??t).output.find(i=>i.type==='chunk').code);put(join(out,'assets','loader.js'),readFileSync('loader.js'));const ids=[];
for(const a of process.argv.slice(3)){const [id,f]=a.split('=');ids.push(id);if(f)put(join(out,'assets',id+'.js'),`window.jadeData('${id}','${(f.includes('tex.bin')?readFileSync(f):gzipSync(readFileSync(f),{level:6})).toString('base64')}');\n`)}
put(join(out,'index.html'),`<!doctype html><meta charset="utf-8"><body><script>window.PACKS=${JSON.stringify(ids)}</script><script src="./assets/loader.js"></script><script src="./view.js"></script></body>`);console.log('view built',ids.join());
