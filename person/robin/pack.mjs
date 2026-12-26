// node pack.mjs id file.vrm : writes app/assets/id.js
import {readFileSync,writeFileSync,rmSync} from 'node:fs';const [,,id,f]=process.argv;rmSync('app/assets/'+id+'.js',{force:true});writeFileSync('app/assets/'+id+'.js',"window.jadeData('"+id+"','"+readFileSync(f).toString('base64')+"');\n");
