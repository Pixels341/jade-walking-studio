// node wear/relief.mjs folder-with-the-pictures out.bin : the relief pictures of all garments in one file (src/outfit/unpack.js reads it)
import fs from 'node:fs';
const [dir, out] = process.argv.slice(2), head = {}, parts = []; let at = 0;
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('-n.webp')).sort()) { const b = fs.readFileSync(`${dir}/${f}`), pad = (4 - (b.length % 4)) % 4; head[f.slice(0, -7)] = [at, b.length]; parts.push(b, Buffer.alloc(pad)); at += b.length + pad; }
let h = Buffer.from(JSON.stringify(head)); h = Buffer.concat([h, Buffer.alloc((4 - (h.length % 4)) % 4, ' ')]); const n = Buffer.alloc(4); n.writeUInt32LE(h.length); fs.writeFileSync(out, Buffer.concat([n, h, ...parts])); console.log(Object.keys(head).join(' '), at);
