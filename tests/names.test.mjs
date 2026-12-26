// A class must not keep something under the name of one of its own methods: the method would be gone (that is how "stay" once was a house and stopped being a way to stop walking).
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import test from 'node:test'; import { fileURLToPath } from 'node:url';
const src = fileURLToPath(new URL('../src', import.meta.url)), files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : [])), WORDS = new Set(['constructor', 'if', 'for', 'while', 'switch', 'catch']);
export function clashes(code) {
  const out = []; for (const c of code.split(/^(?:export )?(?:default )?class /m).slice(1)) { const methods = new Set([...c.matchAll(/^  (?:static |async |\*)*([a-zA-Z_]\w*)\([^\n]*\) \{/gm)].map((m) => m[1]).filter((n) => !WORDS.has(n))), kept = new Map([...c.matchAll(/this\.([a-zA-Z_]\w*) (?:\?\?|\|\|)?= (?!=)([^\n;]{0,60})/g)].map((m) => [m[1], m[2]])); for (const n of methods) if (kept.has(n) && !kept.get(n).startsWith(`this.${n}.bind(`)) out.push(`${c.match(/^\w+/)[0]}.${n}`); } return out;
}
test('names: the search finds a method that is overwritten', () => { assert.deepEqual(clashes('class A {\n  stay() { return 1; }\n  go() { this.stay = new B(); }\n}'), ['A.stay']); assert.deepEqual(clashes('class A {\n  size() { return 1; }\n  go() { this.size = this.size.bind(this); if (this.size === 2) return; }\n}'), []); });
test('names: no class overwrites one of its methods', () => { const l = files(src).flatMap((f) => clashes(fs.readFileSync(f, 'utf8')).map((n) => `${path.relative(src, f)}: ${n}`)); assert.deepEqual(l, []); });
test('start: the world does not take away the place player two was given on joining', () => { const s = fs.readFileSync(path.join(src, 'drive', 'drive.js'), 'utf8'), build = s.slice(s.indexOf('  async build() {'), s.indexOf('  async build() {') + 9000); assert.ok(build.includes('this.startAt ??= START')); assert.ok(!/this\.startAt = START;/.test(build.slice(0, build.indexOf('this.startAt ??= START')))); });

test('nothing that the hall calls on a game is a value in one of the games', () => {
  const dir = new URL('../src/venue/', import.meta.url), read = (f) => fs.readFileSync(new URL(f, dir), 'utf8'), games = fs.readdirSync(new URL('arcade/', dir)).filter((f) => f.endsWith('.js')), called = new Set();
  for (const s of [read('venues.js'), read('arcade/arcade.js'), read('arcade/service.js')]) for (const m of s.matchAll(/\b(?:mine|theirs|g|w|to)\??\.([a-z]\w*)(?:\?\.)?\(/gi)) called.add(m[1]);
  assert.ok(called.has('drawn') && called.has('update')); for (const f of games) { const s = read('arcade/' + f); if (!/ extends Game /.test(s)) continue; for (const n of called) assert.doesNotMatch(s, new RegExp(`\\bthis\\.${n}\\s*(?:\\?\\?=|=(?!=))`), `${f} keeps a value under the name ${n}, which the hall calls`); }
});
