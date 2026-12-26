// Small helpers to read a glb and its PNG pictures as plain arrays, and to write a glb.
import fs from 'node:fs';import zlib from 'node:zlib';
const CT={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},SZ={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
export function read(file){const b=fs.readFileSync(file),n=b.readUInt32LE(12),g=JSON.parse(b.toString('utf8',20,20+n)),bin=b.subarray(28+n);
 const view=i=>{const v=g.bufferViews[i];return bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)};
 const get=i=>{const a=g.accessors[i],v=view(a.bufferView),C=CT[a.componentType],k=a.count*SZ[a.type],o=a.byteOffset||0;return new C(v.buffer.slice(v.byteOffset+o,v.byteOffset+o+k*C.BYTES_PER_ELEMENT))};return {g,view,get}}
export function png(buf){let p=8,w,h,type,parts=[];while(p<buf.length){const n=buf.readUInt32BE(p),t=buf.toString('latin1',p+4,p+8),d=buf.subarray(p+8,p+8+n);if(t==='IHDR'){w=d.readUInt32BE(0);h=d.readUInt32BE(4);if(d[8]!==8||d[12])throw Error('png kind');type=d[9]}else if(t==='IDAT')parts.push(d);p+=12+n}
 const ch={0:1,2:3,4:2,6:4}[type],raw=zlib.inflateSync(Buffer.concat(parts),{maxOutputLength:2**31}),row=w*ch,out=new Uint8Array(row*h);
 for(let y=0;y<h;y++){const f=raw[y*(row+1)],s=y*(row+1)+1,o=y*row,u=o-row;if(f===0)out.set(raw.subarray(s,s+row),o);else for(let x=0;x<row;x++){const a=x>=ch?out[o+x-ch]:0,b=y?out[u+x]:0,c=x>=ch&&y?out[u+x-ch]:0;let q=0;if(f===1)q=a;else if(f===2)q=b;else if(f===3)q=(a+b)>>1;else{const e=a+b-c,i=Math.abs(e-a),j=Math.abs(e-b),k=Math.abs(e-c);q=i<=j&&i<=k?a:j<=k?b:c}out[o+x]=raw[s+x]+q}}
 return {w,h,ch,px:out}}
/** Half the size, averaged. */
export function half({w,h,ch,px}){const W=w>>1,H=h>>1,o=new Uint8Array(W*H*ch);for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let c=0;c<ch;c++){const i=(2*y*w+2*x)*ch+c;o[(y*W+x)*ch+c]=(px[i]+px[i+ch]+px[i+w*ch]+px[i+w*ch+ch]+2)>>2}return {w:W,h:H,ch,px:o}}
const T=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0}),crc=b=>{let c=~0;for(const x of b)c=T[(c^x)&255]^(c>>>8);return ~c>>>0};
export function encode({w,h,ch,px},level=3){const chunk=(t,d)=>{const b=Buffer.alloc(12+d.length);b.writeUInt32BE(d.length);b.write(t,4,'latin1');Buffer.from(d.buffer,d.byteOffset,d.length).copy(b,8);b.writeUInt32BE(zlib.crc32?zlib.crc32(b.subarray(4,8+d.length)):crc(b.subarray(4,8+d.length)),8+d.length);return b};
 const ih=Buffer.alloc(13);ih.writeUInt32BE(w);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]={1:0,3:2,4:6}[ch];const row=w*ch,raw=Buffer.alloc((row+1)*h);for(let y=0;y<h;y++){raw[y*(row+1)]=1;const o=y*row,s=y*(row+1)+1;for(let x=0;x<row;x++)raw[s+x]=px[o+x]-(x>=ch?px[o+x-ch]:0)}
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',zlib.deflateSync(raw,{level})),chunk('IEND',Buffer.alloc(0))])}
