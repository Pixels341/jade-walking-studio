// Prepares a release for the client: node client/release.mjs --game <built folder> --exe <client> --version 4.0 --out <folder> [--before manifest.json] [--news text]
// Every file is packed once and named after what is in it. Files that an earlier release already has are not packed again: the list points to them there.
import { createHash } from 'node:crypto';
import { copyFileSync, createReadStream, createWriteStream, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { createGzip } from 'node:zlib';

const hash = async (file) => { const h = createHash('sha256'); for await (const b of createReadStream(file, { highWaterMark: 1 << 20 })) h.update(b); return h.digest('hex'); };
/** The files of the game as players get them: the page of this version, not the old names, and nothing that somebody made at home. */
export function gameFiles(root, version) {
  const page = `Jade-Walking-Studio-${version}.html`, L = [{ path: 'Jade-Walking-Studio.html', from: existsSync(join(root, page)) ? page : 'Jade-Walking-Studio.html' }], walk = (d) => { for (const e of readdirSync(join(root, d), { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) walk(p); else if (e.isFile() && !/\.(tmp|bak|old)$/i.test(e.name)) L.push({ path: p, from: p }); } };
  for (const f of ['Readme.txt', 'Licenses.txt', 'GAME_API.md']) if (existsSync(join(root, f))) L.push({ path: f, from: f }); walk('assets'); return L;
}
export async function prepare({ game, exe, version, out, before = null, news = '', scripts = null }) {
  if (!/^\d+(\.\d+){1,2}$/.test(version)) throw Error('A version looks like 4.0'); const tag = `v${version}`, old = new Map(), fresh = new Set(); mkdirSync(out, { recursive: true }); for (const f of before?.files ?? []) old.set(f.sha256, f);
  const list = gameFiles(game, version).map((f) => ({ ...f, file: join(game, f.from) })); if (scripts) for (const n of readdirSync(scripts)) list.push({ path: `scripts/${n}`, file: join(scripts, n), once: true });
  const files = new Array(list.length); let next = 0; const work = async () => { while (next < list.length) { const i = next++, f = list[i], sha256 = await hash(f.file), size = statSync(f.file).size, was = old.get(sha256), name = `${sha256.slice(0, 24)}.gz`, to = join(out, name); let at = was?.at, packed = was?.packed; if (!at) { if (!fresh.has(sha256)) { fresh.add(sha256); if (!existsSync(to)) { await pipeline(createReadStream(f.file, { highWaterMark: 1 << 20 }), createGzip({ level: 6 }), createWriteStream(to + '.tmp')); renameSync(to + '.tmp', to); } } at = `${tag}/${name}`; } files[i] = { path: f.path, sha256, size, at, packed, ...(f.once && { once: true }) }; } };
  await Promise.all([1, 2, 3, 4].map(work)); for (const f of files) f.packed ??= statSync(join(out, f.at.split('/')[1])).size; files.sort((a, b) => (a.path < b.path ? -1 : 1));
  const sha = await hash(exe), client = before?.client?.sha256 === sha ? before.client : { sha256: sha, size: statSync(exe).size, at: `${tag}/JadeWalkingStudio.exe` }; copyFileSync(exe, join(out, 'JadeWalkingStudio.exe'));
  const manifest = { version, start: 'Jade-Walking-Studio.html', news, client, files }; writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest)); const all = files.reduce((s, f) => s + f.packed, 0), up = [...fresh].reduce((s, h) => s + statSync(join(out, h.slice(0, 24) + '.gz')).size, 0); return { manifest, uploads: [...[...fresh].map((h) => h.slice(0, 24) + '.gz'), 'JadeWalkingStudio.exe', 'manifest.json'], download: all, upload: up };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const o = {}; for (let i = 2; i < process.argv.length; i += 2) o[process.argv[i].replace(/^--/, '')] = process.argv[i + 1]; const r = await prepare({ ...o, before: o.before && existsSync(o.before) ? JSON.parse(readFileSync(o.before, 'utf8')) : null });
  console.log(`version ${r.manifest.version}: ${r.manifest.files.length} files, ${(r.download / 1e6).toFixed(0)} MB for a new player, ${r.uploads.length} files to upload, ${(r.upload / 1e6).toFixed(0)} MB`);
}
