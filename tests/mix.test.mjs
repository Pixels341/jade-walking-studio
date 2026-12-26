import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import { KINDS, kindOf, known, loud, readLevels } from '../src/drive/mix.js';
test('every short sound belongs to a slider', () => {
  const src = ['src/drive/sound.js', 'src/fight/chip.js'].map((f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')).join('\n'), names = new Set([...src.matchAll(/(?:name === |case )'([a-z0-9]+)'/g)].map((m) => m[1]));
  assert.ok(names.size > 60); assert.deepEqual([...names].filter((n) => !known(n)), []); const ids = KINDS.map(([k]) => k); for (const n of names) assert.ok(ids.includes(kindOf(n)), n);
});
test('stored volumes are read safely', () => {
  const all = readLevels(null); assert.equal(Object.keys(all).length, KINDS.length); assert.ok(Object.values(all).every((v) => v === 1));
  const l = readLevels({ announcer: .3, engine: 7, tires: -2, radio: 'x', game: NaN }); assert.deepEqual([l.announcer, l.engine, l.tires, l.radio, l.game], [.3, 1, 0, 1, 1]); assert.equal(loud(0), 0); assert.equal(loud(1), 1); assert.ok(loud(.5) > .2 && loud(.5) < .5);
});
