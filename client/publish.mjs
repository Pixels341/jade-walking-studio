// Puts a finished build online: node client/publish.mjs <version> <owner/repository> [--dry]
// Everything is uploaded to a draft that nobody sees. Only when all files are there does it become the newest release, so no client ever meets half a version.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildClient } from './build.mjs';
import { prepare } from './release.mjs';

const here = dirname(fileURLToPath(import.meta.url)), [version, repository] = process.argv.slice(2), dry = process.argv.includes('--dry'), out = join(here, 'out'), game = resolve(here, '..', '..', 'JadeStudio');
if (!/^\d+(\.\d+){1,2}$/.test(version ?? '') || !/^[\w.-]+\/[\w.-]+$/.test(repository ?? '')) { console.error('node client/publish.mjs 4.0 owner/repository [--dry]'); process.exit(1); }
const gh = (...a) => execFileSync('gh', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 }), page = join(game, `Jade-Walking-Studio-${version}.html`), tag = `v${version}`;
if (!existsSync(page) || !readFileSync(page, 'utf8').includes(version)) { console.error(`Version ${version} is not built yet.`); process.exit(1); }
// the version mark is set on what is online of the source: so all of it has to be there first
if (!dry) { const git = (...a) => execFileSync('git', a, { cwd: here, encoding: 'utf8' }).trim(); git('fetch', '-q', 'origin', 'main'); if (git('status', '--porcelain') || git('rev-parse', 'HEAD') !== git('rev-parse', 'origin/main')) { console.error('Commit and push the source first.'); process.exit(1); } }
mkdirSync(out, { recursive: true });
// the same client as long as its source is the same: the compiler never makes the same file twice
const source = createHash('sha256').update(repository).update(readFileSync(join(here, 'Client.cs'))).update(existsSync(join(here, 'jade.ico')) ? readFileSync(join(here, 'jade.ico')) : '').digest('hex'), mark = join(out, 'built.txt'), exe = join(out, 'JadeWalkingStudio.exe'); if (!existsSync(exe) || !existsSync(mark) || readFileSync(mark, 'utf8') !== source) { buildClient(repository, out); writeFileSync(mark, source); }
let before = null; if (!dry) { try { before = JSON.parse(gh('release', 'download', '--repo', repository, '--pattern', 'manifest.json', '--output', '-')); } catch (e) { if (!/release not found|not found/i.test(String(e.stderr))) throw e; } }
const readme = readFileSync(join(game, 'Readme.txt'), 'utf8').replace(/\r/g, ''), news = (new RegExp(`New in ${version.replace('.', '\\.')}:?\\n([\\s\\S]*?)\\n\\n`).exec(readme)?.[1] ?? '').trim(), short = news.replace(/\n(?![-*•])/g, ' ').split('\n').slice(0, 4).map((l) => (l.length > 76 ? l.slice(0, 74).replace(/[\s,]+\S*$/, '') + ' …' : l)).join('\n');
const folder = join(out, tag); rmSync(folder, { recursive: true, force: true }); const r = await prepare({ game, exe, version, out: folder, before, news: short, scripts: resolve(here, '..', 'scripts') });
console.log(`version ${version}: ${r.manifest.files.length} files, ${(r.download / 1e6).toFixed(0)} MB for a new player, ${r.uploads.length} files to upload, ${(r.upload / 1e6).toFixed(0)} MB`); if (dry) process.exit(0);
const notes = join(out, 'notes.md'); writeFileSync(notes, `Download **JadeWalkingStudio.exe** and start it. It fetches the game and keeps it up to date by itself.\n\n${news}\n`);
gh('release', 'create', tag, '--repo', repository, '--draft', '--title', `Jade Walking Studio ${version}`, '--notes-file', notes); for (let i = 0; i < r.uploads.length; i += 8) { for (let n = 0; ; n++) { try { gh('release', 'upload', tag, '--repo', repository, '--clobber', ...r.uploads.slice(i, i + 8).map((f) => join(folder, f))); break; } catch (e) { if (n > 2) throw e; } } console.log(`${Math.min(r.uploads.length, i + 8)} of ${r.uploads.length} uploaded`); }
const there = JSON.parse(gh('release', 'view', tag, '--repo', repository, '--json', 'assets')).assets.map((a) => a.name), missing = r.uploads.filter((f) => !there.includes(f)); if (missing.length) { console.error('Not complete, the release stays a draft:', missing.join(' ')); process.exit(1); }
gh('release', 'edit', tag, '--repo', repository, '--draft=false', '--latest'); console.log(`online: https://github.com/${repository}/releases/tag/${tag}`);
