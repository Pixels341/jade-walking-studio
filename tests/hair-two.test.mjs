// Every hairstyle on two of the four people: it grows, and it stays outside the head.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import test from 'node:test';
import { unpackHeads } from '../src/hair/heads.js'; import { grow, Scalp } from '../src/hair/grow.js'; import { STYLES, styleById } from '../src/hair/styles.js';

const heads = unpackHeads(new Uint8Array(fs.readFileSync(new URL('../hair/hair.bin', import.meta.url)))), people = ['pixels', 'robin'];
const make = (p, id, seed = 11) => { const S = new Scalp(heads[p], { x: 0, y: 0, z: 0 }, null), it = grow(S, Object.create(styleById(id)), seed); let r; do r = it.next(); while (!r.done); return { S, d: r.value }; };
for (const p of people) test(`hair: every style grows on ${p}, outside the head`, () => {
  for (const { id } of STYLES) {
    const { S, d } = make(p, id), P = d.position; let n = 0, inside = 0, worst = 0; assert.ok(P.length > 3000, `${id}: ${P.length}`); for (let i = 0; i < P.length; i += 6) { assert.ok(Number.isFinite(P[i] + P[i + 1] + P[i + 2]), `${p} ${id}: not a number`); const w = S.net.of(S.net.into([P[i], P[i + 1], P[i + 2]])); if (w[1] >= 140) continue; n++; const o = w[2] - S.r(w[0], w[1]); if (o < -.004) inside++; worst = Math.min(worst, o); }
    assert.ok(inside / Math.max(1, n) < .04, `${p} ${id}: ${(inside / n * 100).toFixed(1)}% inside the head, deepest ${(worst * 1000).toFixed(1)} mm`); assert.ok(worst > -.05, `${p} ${id}: ${worst}`); } });
