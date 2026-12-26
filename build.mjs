import {join,resolve} from 'node:path';
import {createRequire} from 'node:module';
import {writeFileSync,readFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs';
import {packLand} from './land/pack.mjs';
const jade=join(process.env.USERPROFILE,'Desktop','Jade VTuber');
const orig=join(jade,'Jade Streaming Room Tracker');
const {build}=createRequire(join(orig,'package.json'))('vite');
const out=resolve('..','JadeStudio');
const packs=join(out,'assets');
mkdirSync(packs,{recursive:true});
const mp=join(orig,'public','mediapipe');
const tracker=await build({configFile:false,publicDir:false,build:{target:'es2022',write:false,
 lib:{entry:resolve('src/tracking/tracker.worker.js'),formats:['iife'],name:'JadeTracker'},
 rollupOptions:{output:{codeSplitting:false}}}});
const script=readFileSync(join(mp,'wasm','vision_wasm_internal.js'),'utf8')+
  '\nself.jadeRuntime=ModuleFactory;\n'+(tracker[0]??tracker).output.find(item=>item.type==='chunk').code;
writeFileSync(join(packs,'js.js'),"window.jadeData('js','"+Buffer.from(script).toString('base64')+"');\n");
const cars=['sedan','midship','gt','fins','shark','burgundy','fastback','muscle','hatch','pod','dirtbike','quad','copter'];
const lite=['jade-lite','d-lite','pixels-lite','robin-lite'];                     // light bodies for opponents, drivers and people to talk to
const dead=process.argv.includes('--zombies')?['d','pixels','robin']:[];                                                    // figures of the zombie mode
const outfits=readdirSync('outfits').filter((f)=>f.endsWith('.bin')).map((f)=>['outfit-'+f.slice(0,-4),resolve('outfits',f)]);   // clothes, one file for each outfit, and the relief of the garments
const sources={...Object.fromEntries(outfits),...Object.fromEntries(dead.map((c)=>['dead-'+c,resolve('squad',c+'.glb')])),guns:resolve('guns','guns.glb'),hair:resolve('hair','hair.bin'),announcer:resolve('voice','announcer.pack'),...Object.fromEntries(lite.map((c)=>[c,resolve('people',c+'.glb')])),jade:resolve('Jade-1.7.vrm'),d:resolve('D-1.4.vrm'),pixels:resolve('Pixels-1.3.vrm'),robin:resolve('Robin-1.0.vrm'),car:resolve('car','convertible.glb'),coupe:resolve('car','coupe.glb'),roadster:resolve('car','roadster.glb'),...Object.fromEntries(cars.map((c)=>[c,resolve('car',c+'.glb')])),diner:resolve('diner','diner.bin'),shop:resolve('shop','shop.bin'),wheels:resolve('car','wheels.glb'),
 bin:join(mp,'wasm','vision_wasm_internal.wasm')};
for(const id of ['face','hand','full','lite','heavy']){
  sources[id]=join(mp,'models',(id==='face'||id==='hand'?id+'_landmarker':'pose_landmarker_'+id)+'.task');
}
for(const [id,path] of Object.entries(sources)){
 const name=join(packs,id+'.js');
 if (!id.startsWith('dead-') && !id.startsWith('outfit-') && !['guns','hair','announcer',...lite,'jade','d','pixels','robin','car','coupe','roadster',...cars,'diner','shop','wheels','bin'].includes(id) && existsSync(name) && !process.argv.includes('--refresh')) continue;
 const data=readFileSync(path);
 writeFileSync(name,"window.jadeData('"+id+"','"+data.toString('base64')+"');\n");
 console.log(id,data.length);
}
packLand(packs);
const result=await build({configFile:false,base:'./',publicDir:false,worker:{format:'es'},
 build:{write:false,target:'es2022',modulePreload:false,chunkSizeWarningLimit:3500,
  rollupOptions:{output:{entryFileNames:'assets/studio.js',assetFileNames:'assets/[name][extname]'}}}});
for (const item of result.output){
 const filename=join(out,item.fileName);
 if(item.fileName==='index.html'){
   const s=item.source.toString().replace(/<script type="module"[^>]*src="\.\/assets\/studio.js"><\/script>/,'').replaceAll('crossorigin','')
    .replace('</body>','<script src="./assets/loader.js"></script><script src="./assets/studio.js"></script><script src="./scripts/list.js"></script></body>');
   if(s.includes('type="module"'))throw Error('Unexpected module');
   // pages of earlier versions use the same assets folder: they open the current version, so old shortcuts keep working
   for(const f of new Set(['Jade-Walking-Studio.html','Jade-Walking-Studio-4.0.html',...readdirSync(out).filter((n)=>/^Jade-Walking-Studio-[\d.]+\.html$/.test(n))]))writeFileSync(join(out,f),s);
 } else writeFileSync(filename,item.type==='chunk'?`(()=>{${item.code}\n})();\n`:item.source);   // in a room of its own: names of the page (top, blur, name) stay out of it
 console.log(item.fileName);
}
writeFileSync(join(packs,'loader.js'),readFileSync('loader.js'));
// The scripts folder belongs to whoever plays: a file that is already there stays as it is
mkdirSync(join(out,'scripts'),{recursive:true});for(const f of readdirSync('scripts'))if(!existsSync(join(out,'scripts',f)))writeFileSync(join(out,'scripts',f),readFileSync(join('scripts',f)));
writeFileSync(join(out,'GAME_API.md'),readFileSync('GAME_API.md'));



