import { prune } from './prune.js';
import * as THREE from 'three';

export const WALK_SPACE = Object.freeze({minX:-2.75,maxX:2.75,minZ:-1.75,maxZ:3.5,floorY:-0.004});
const FLOOR = WALK_SPACE.floorY;
const B = -4.25;
const solid = (color, roughness=0.82, metalness=0.03) => new THREE.MeshStandardMaterial({color,roughness,metalness});
const lit = (color) => new THREE.MeshBasicMaterial({color, toneMapped:false});
const rng = (n) => { let t=n|0; return () => {t=(1664525*t+1013904223)|0; return (t>>>0)/4294967296;}; };
function tex(w,h,draw) {
  const c=document.createElement('canvas'); c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t;
}
function floorTexture() {
  const random=rng(24519);
  const t=tex(1024,1024,(g,w,h)=>{
    g.fillStyle='#3b343b';g.fillRect(0,0,w,h);
    for (let j=0;j<10;j++) {
      const y=j*102.4;
      for(let i=-1;i<4;i++){
        const x=i*340 + (j*117 % 340);
        const v=48+Math.round(random()*15);
        g.fillStyle='rgb('+ (v+11)+','+(v+4)+','+v+')';g.fillRect(x+1,y+1,339,100);
        for(let k=0;k<60;k++){
          const yy=y+random()*101, xx=x+random()*315, len=8+random()*78;
          g.strokeStyle=random()>0.45?'rgba(231,192,159,.04)':'rgba(20,12,22,.09)';
          g.beginPath();g.moveTo(xx,yy);g.lineTo(Math.min(x+338,xx+len),yy+(random()-.5)*1.2);g.stroke();
        }
        g.fillStyle='rgba(230,200,177,.09)';g.fillRect(x+2,y+2,335,1);
      }
    }
  });
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3.7);return t;
}
function screenTexture(mode) {
  return tex(640,360,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,w,h);grad.addColorStop(0,'#10192d');grad.addColorStop(1,'#211633');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    g.fillStyle='#263550';g.fillRect(0,0,w,44);g.fillStyle='#aabbed';g.font='600 18px Segoe UI';g.fillText(mode==='dash'?'STREAM DESK':'PIXELS / HOLDING',24,29);
    if(mode==='dash'){
      g.fillStyle='#17243d';g.fillRect(24,66,430,194);g.fillRect(477,66,137,194);
      for(let y=92;y<253;y+=27){g.strokeStyle='#273552';g.beginPath();g.moveTo(36,y);g.lineTo(440,y);g.stroke();}
      const pts=[11,28,27,45,57,37,43,51,78,54,81,76,94,92,110,87,103,111,106,121];
      g.beginPath();pts.forEach((v,i)=>i?g.lineTo(39+i*21,238-v):g.moveTo(39,238-v));
      g.lineWidth=4;g.strokeStyle='#8d77fd';g.stroke();
      for(let i=0;i<7;i++){g.fillStyle=i%2?'#5c6f98':'#34496e';g.fillRect(492,84+i*24,38+i%3*17,9);}
      for(let i=0;i<5;i++){g.fillStyle=i===0?'#664ce1':'#273959';g.fillRect(24+i*119,286,104,44);}
    } else {
      g.save();g.translate(w/2,h/2+17);g.rotate(-0.12);
      for(let s=0;s<6;s++){g.strokeStyle='rgba(132,107,246,'+(0.15+s*.09)+')';g.lineWidth=3;g.strokeRect(-222+s*25,-110+s*16,444-s*50,220-s*32);}
      g.fillStyle='#c6b6ff';g.font='bold 54px Segoe UI';g.textAlign='center';g.fillText('P // 341',0,19);g.restore();
    }
  });
}
function signTexture() {
  return tex(1080,300,(g,w,h)=>{
    g.fillStyle='#1c2036';g.fillRect(0,0,w,h);
    const line=g.createLinearGradient(0,0,w,0);line.addColorStop(0,'#7564ed');line.addColorStop(1,'#5089f7');
    g.fillStyle=line;g.fillRect(0,0,w,10);
    g.fillStyle='#a8b6ee';g.font='600 28px Segoe UI';g.fillText('S T R E A M   R O O M',63,86);
    g.fillStyle='#f0efff';g.font='bold 76px Segoe UI';g.fillText('PIXELSSTREAM341',62,191);
    g.fillStyle='#a792ff';g.fillRect(64,224,278,6);
    [0,1,2,3,4].forEach(i=>{g.fillStyle=['#8469fa','#6866ed','#5a7ee4','#486dc4','#354c8a'][i];g.fillRect(906+i*24,222,13,13);});
  });
}
export class StreamingRoom {
  constructor(parent) {
    this.root=prune(new THREE.Group());this.root.name='PixelsStream341 3D Room';
    this.root.userData.clearSpace={...WALK_SPACE};
    this.root.visible=false;
    const structure=new THREE.Group();structure.name='Walkable walls, floor and ceiling';this.root.add(structure);
    const set=new THREE.Group();set.name='Streaming Furniture';this.root.add(set);
    const accent=new THREE.Group();accent.name='Studio lighting';this.root.add(accent);
    const wall=solid('#252b3f'), side=solid('#283047'), recess=solid('#1d2133');
    const seam=solid('#44475a'), desk=solid('#49404b',0.68), mat=solid('#212332',0.78), metal=solid('#323744',0.44,0.68);
    const felt=solid('#393d52',0.98), feltDark=solid('#303549',0.97), trim=solid('#696b81');
    const lineB=lit('#638ff0'), lineV=lit('#8869ee'), white=lit('#eee1cd'), slate=solid('#323a53');
    const cache=new Map();
    const box=(p,n,w,h,d,x,y,z,m,rot=0)=>{
      const key=w+','+h+','+d;
      if(!cache.has(key))cache.set(key,new THREE.BoxGeometry(w,h,d));
      const o=new THREE.Mesh(cache.get(key),m);o.name=n;o.position.set(x,y,z);o.rotation.y=rot;p.add(o);return o;
    };
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(9.52,14.75),new THREE.MeshStandardMaterial({
      color:'#ded6e2',map:floorTexture(),roughness:0.84,metalness:0.01,
    }));
    floor.name='Smoked oak walkable floor';floor.rotation.x=-Math.PI/2;
    floor.position.set(0,FLOOR,3.05);structure.add(floor);
    box(structure,'Acoustic back wall',9.5,3.45,.14,0,1.72,B,wall);
    box(structure,'Left wall',.14,3.45,13,-4.73,1.72,1.95,side);
    box(structure,'Right wall',.14,3.45,13,4.73,1.72,1.95,side);
    box(structure,'Ceiling',9.5,.10,13,0,3.48,1.95,recess);
    box(structure,'Wall baseboard',9.42,.16,.055,0,.08,B+.095,trim);
    box(structure,'Light coving',9.35,.10,.16,0,3.26,B+.12,seam);
    box(accent,'Ceiling blue-violet light channel',9.22,.022,.04,0,3.21,B+.20,lineV);
    [-1,1].forEach(sideSign=>{
      const x=sideSign*4.65;
      const base=box(structure,'Side baseboard',.045,.16,12.5,x,.08,2.12,trim);
      base.userData.decoration=true;
      box(accent,'Side LED channel',.028,.024,10.8,x,3.21,1.36,lineB);
    });
    box(structure,'Feature wall inset',5.90,2.85,.055,-.18,1.68,B+.10,recess);
    const panels=[
      [-3.9,2.39],[ -3.10,2.39],[-2.30,2.39],
      [-3.9,1.58],[ -3.10,1.58],[-2.30,1.58],
      [2.83,2.35],[3.63,2.35],[2.83,1.54],[3.63,1.54],
    ];
    panels.forEach(([x,y],i)=>{
      box(structure,'Acoustic panel',.72,.72,.09,x,y,B+.143,i%3===1?feltDark:felt);
      for(let j=0;j<7;j++){
        box(structure,'Panel fluting',.034,.65,.014,x-.29+j*.096,y,B+.195,j%2?feltDark:slate);
      }
    });
    const signMat=new THREE.MeshBasicMaterial({map:signTexture(),toneMapped:false});
    box(accent,'Channel sign case',2.66,.80,.12,.21,2.56,B+.14,metal);
    box(accent,'PixelsStream341 channel display',2.55,.71,.026,.21,2.56,B+.215,signMat);
    box(accent,'Left accent strip',.035,2.2,.025,-4.25,1.78,B+.127,lineB);
    box(accent,'Right accent strip',.035,2.2,.025,4.18,1.78,B+.127,lineV);
    const deskTop=box(set,'Streaming desk top',2.85,.09,.81,2.29,.87,-2.77,desk);
    deskTop.castShadow=true;
    box(set,'Desktop edge bevel strip',2.87,.022,.040,2.29,.909,-2.351,trim);
    [1.01,3.57].forEach(x=>{
      box(set,'Desk leg',.095,.80,.54,x,.423,-2.76,metal).castShadow=true;
      box(set,'Steel foot',.16,.04,.70,x,.018,-2.76,mat);
    });
    box(set,'Underside blue lighting',2.64,.02,.025,2.29,.81,-2.37,lineB);
    const screenMats=['dash','visual'].map(mode=>new THREE.MeshBasicMaterial({map:screenTexture(mode),toneMapped:false}));
    function monitor(x,z,angle,material) {
      const mount=new THREE.Group();mount.position.set(x,0,z);mount.rotation.y=angle;set.add(mount);
      box(mount,'Monitor stand',.11,.32,.12,0,1.06,0,metal);
      box(mount,'Monitor foot',.47,.04,.34,0,.94,.04,mat);
      box(mount,'Monitor body',1.01,.61,.10,0,1.43,0,mat).castShadow=true;
      box(mount,'Glowing display glass',.95,.545,.014,0,1.442,.057,material);
      box(mount,'Monitor indicator',.018,.009,.010,.44,1.158,.059,lineV);
    }
    monitor(1.77,-2.91,.02,screenMats[0]);monitor(2.86,-2.9,-.13,screenMats[1]);
    box(set,'Keyboard pad',.99,.015,.31,2.12,.928,-2.55,mat);
    box(set,'Mechanical keyboard frame',.66,.031,.23,1.998,.952,-2.55,metal);
    for(let r=0;r<4;r++)for(let c=0;c<12;c++){
      box(set,'Keycap',.043,.014,.042,1.73+c*.048,.976,-2.638+r*.049,(c+r)%11===0?lineV:slate);
    }
    box(set,'Mouse',.10,.034,.16,2.51,.953,-2.53,metal);
    box(set,'Recording interface',.33,.058,.22,2.88,.953,-2.48,mat);
    for(let j=0;j<7;j++) box(set,'Audio interface meter',.023,.008,.032,2.77+j*.034,.986,-2.45,j<5?lineB:lineV);
    // Articulated-looking microphone arm and capsule.
    const rod=(n,a,b,r,m,p=set)=>{
      const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b);
      const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,av.distanceTo(bv),10),m);
      o.name=n;o.position.copy(av).add(bv).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),bv.sub(av).normalize());p.add(o);return o;
    };
    rod('Microphone lower boom',[.99,.9,-2.49],[1.02,1.47,-2.55],.033,metal);
    rod('Microphone upper boom',[1.02,1.47,-2.55],[1.48,1.49,-2.36],.028,metal);
    rod('Broadcast microphone',[1.48,1.48,-2.36],[1.65,1.43,-2.33],.069,mat);
    rod('Microphone grille',[1.64,1.43,-2.33],[1.72,1.409,-2.31],.065,trim);
    const towerX=3.41, towerZ=-2.76;
    box(set,'PC case',.45,.64,.55,towerX,1.24,towerZ,mat).castShadow=true;
    box(set,'PC case tinted door',.393,.58,.012,towerX,1.24,towerZ+.281,slate);
    for(const y of [1.10,1.31,1.50]) {
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.070,.010,8,32),lineV);
      ring.name='PC RGB fan ring';ring.position.set(towerX,y,towerZ+.294);set.add(ring);
      const hub=new THREE.Mesh(new THREE.CircleGeometry(.052,18),metal);
      hub.name='PC fan hub';hub.position.set(towerX,y,towerZ+.29);set.add(hub);
    }
    const chair=new THREE.Group();chair.name='Streaming chair';chair.position.set(2.94,0,-2.32);chair.rotation.y=.20;set.add(chair);
    box(chair,'Padded chair seat',.59,.13,.52,0,.52,0,mat);
    box(chair,'Chair arm bracket',.24,.41,.08,0,.31,.02,metal);
    box(chair,'Fabric mesh chair back',.54,.67,.11,0,.91,.271,feltDark).castShadow=true;
    box(chair,'Chair back upholstery',.43,.58,.015,0,.91,.331,felt);
    for(const x of [-.35,.35]){
      box(chair,'Chair armrest',.100,.08,.35,x,.69,0,mat);
      box(chair,'Chair armrest leg',.055,.17,.08,x,.585,.06,metal);
    }
    for(let i=0;i<5;i++){
      const t=i/5*Math.PI*2;
      rod('Caster arm',[0,.12,0],[.32*Math.cos(t),.065,.32*Math.sin(t)],.027,metal,chair);
      const caster=new THREE.Mesh(new THREE.SphereGeometry(.045,10,8),mat);
      caster.position.set(.32*Math.cos(t),.045,.32*Math.sin(t));chair.add(caster);
    }
    box(set,'Left cabinet',1.36,.61,.59,-3.08,.31,-2.91,slate).castShadow=true;
    box(set,'Left cabinet shelf top',1.43,.06,.64,-3.08,.65,-2.91,desk);
    for(const xx of [-3.41,-2.75]) {
      box(set,'Cabinet drawer',.62,.23,.018,xx,.33,-2.604,feltDark);
      box(set,'Drawer pull',.18,.025,.045,xx,.34,-2.57,trim);
    }
    const plant=new THREE.Group();plant.name='Potted floor plant';plant.position.set(-3.85,0,-2.08);set.add(plant);
    const pot=new THREE.Mesh(new THREE.CylinderGeometry(.235,.17,.39,24),solid('#726780',.91));
    pot.position.y=.195;pot.castShadow=true;plant.add(pot);
    const soil=new THREE.Mesh(new THREE.CylinderGeometry(.221,.221,.02,20),solid('#2c292b'));
    soil.position.y=.383;plant.add(soil);
    const plantRand=rng(41176);
    const leafGeo=new THREE.SphereGeometry(1,12,8);
    const leafColors=['#57765d','#6d9475','#476557'].map(color=>solid(color,.78));
    for(let i=0;i<13;i++){
      const a=plantRand()*Math.PI*2,d=.17+plantRand()*.28,y=.60+plantRand()*.70;
      const x=Math.cos(a)*d,z=Math.sin(a)*d;
      rod('Plant stalk',[0,.38,0],[x,y,z],.009,leafColors[i%3],plant);
      const leaf=new THREE.Mesh(leafGeo,leafColors[i%3]);leaf.name='Plant leaf';
      leaf.position.set(x*1.11,y,z*1.11);leaf.scale.set(.079,.21,.047);
      leaf.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(x,.34,z).normalize());plant.add(leaf);
    }
    // Low-cost static colored light. Jade's main key remains in Stage.
    const lightL=new THREE.PointLight(0x6e83ff,15,6,2);lightL.position.set(-2.7,2.85,-2.95);accent.add(lightL);
    const lightR=new THREE.PointLight(0xaa67ff,12,6,2);lightR.position.set(3.4,2.64,-2.88);accent.add(lightR);
    box(accent,'Practical light above desk',1.48,.043,.11,2.31,2.98,-2.52,white);
    parent.add(this.root);
  }
  setVisible(visible){this.root.visible=!!visible;}
}
