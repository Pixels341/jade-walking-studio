// Mixing: a top from one outfit, trousers or a skirt from another, shoes, a tie or a bag from a third. A mix is written as one word, so it is kept and sent like any outfit.
import { Axis, below, hemline, into, loose, onArms, onto, over, shod, trim, tuck, under } from './fit.js';

/** What one can choose on its own, in this order. */
export const SLOTS = { top: 'Tops', low: 'Bottoms', feet: 'Shoes and socks', tie: 'Tie or scarf', bag: 'Bag' }, NAMES = Object.keys(SLOTS), MIX = /^mix:([a-z0-9]{1,12}),([a-z0-9]{1,12}),([a-z0-9]{1,12}),([a-z0-9]{1,12}|-),([a-z0-9]{1,12}|-)$/;
const PLACE = { tee: 'top', vest: 'top', hoodie: 'top', sleeve: 'top', collar: 'top', skin: 'top', arm: 'top', arms: 'top', slim: 'low', jeans: 'low', cargo: 'low', skirt: 'low', tied: 'low', under: 'low', boots: 'feet', sneak: 'feet', dshoe: 'feet', shoes: 'feet', sock: 'feet', legs: 'feet', tie: 'tie', bag: 'bag' }, TOPS = ['vest', 'tee', 'hoodie'], LOWS = ['slim', 'jeans', 'cargo', 'skirt'], SCANNED = ['boots', 'sneak', 'dshoe'];
/** What is all from one outfit is that outfit. */
export function mixId(list, m) { const o = list.find((x) => x.id === m.top); return o && m.low === o.id && m.feet === o.id && (m.tie || '') === (o.tie ? o.id : '') && (m.bag || '') === (o.bag ? o.id : '') ? o.id : mixed(m); }
export const mixed = (m) => `mix:${NAMES.map((n) => m[n] || '-').join(',')}`;
/** list: the outfits of this person. Null if it is not a mix of things they have. */
export function readMix(list, id) { const f = typeof id === 'string' && MIX.exec(id); if (!f) return null; const m = Object.fromEntries(NAMES.map((n, i) => [n, f[i + 1] === '-' ? '' : f[i + 1]])); return NAMES.every((n) => !m[n] || offers(list, n).some((o) => o.id === m[n])) ? m : null; }
/** Which outfits have something for this place. Clothes that were scanned with the person cannot be taken apart. */
export const offers = (list, slot) => list.filter((o) => o.id && !o.dye && (slot === 'tie' ? o.tie : slot === 'bag' ? o.bag : true));
/** The first mix one starts from: the outfit that is worn, or the first that can be taken apart. */
export function startMix(list, id) { const m = readMix(list, id); if (m) return m; const o = offers(list, 'top').find((x) => x.id === id) ?? offers(list, 'top')[0]; return { top: o.id, low: o.id, feet: o.id, tie: o.tie ? o.id : '', bag: o.bag ? o.id : '' }; }

const has = (made, names) => made.parts.find((p) => names.includes(p.name)), kin = (made, slot) => made.parts.filter((p) => PLACE[p.name] === slot);
/** Puts the pieces together. of: { top: made, low: made … } as unpack.js gives them. Yields { part, position?, index? }: numbers of its own where a piece had to be fitted. */
export function* compose(m, of) {
  const A = new Axis(of.top.fit), out = [], put = (part, position, index) => { if (!index || index.length) out.push({ part, position, index }); }, top = has(of.top, TOPS), low = has(of.low, LOWS), shoe = has(of.feet, SCANNED), bare = !!has(of.low, ['legs']), legs = has(of.feet, ['legs']), same = (a, b) => m[a] === m[b];
  // the lower half and the shoes
  let L = null, S = null, hems = null; if (!bare && low.name !== 'skirt') { if (!same('low', 'feet')) { L = trim(loose(low), ground(low.attributes.position.array), kin(of.feet, 'feet').map((p) => p.attributes.position.array)); if (shoe) { S = loose(shoe); const r = shod(L, S, ground(S.P)); S.I = r.I; hems = r.hems; } else { const own = has(of.feet, ['shoes']); hems = shod(L, { P: Float32Array.from(own.attributes.position.array), I: own.index.array }, ground(own.attributes.position.array)).hems; } } } else if (!legs && shoe) S = loose(shoe); yield;
  for (const p of kin(of.feet, 'feet')) {
    if (p === shoe) { put(p, S?.P, S?.I); continue; } if (hems && legs && (p.name === 'legs' || p.name === 'sock')) { const P = p.attributes.position.array; put(p, null, below(P, p.index.array, hems)); continue; } if (p.name === 'sock' && bare && !legs) continue; put(p);
  } yield;
  if (bare && !legs) { const l = kin(of.low, 'feet').filter((p) => p.name === 'legs' || p.name === 'sock'), q = l.map(loose), I = S ? into(q, S) : q.map((x) => x.I); l.forEach((p, i) => put(p, q[i].P, I[i])); } yield;
  // the top over it, or into its band
  const arm = onArms(top, of.top.fit.arms); let T = null, lowI = L?.I; if (!same('top', 'low')) {
    T = loose(top); const hem = hemline(T.P, arm, A), mid = [...hem].sort((a, b) => a - b)[48], Q = L ?? (low.name === 'skirt' ? { P: low.attributes.position.array, I: low.index.array } : loose(low)); if (low.name === 'jeans' && top.name !== 'hoodie') raise(Q.P, Math.max(...hem.filter((y) => y < 8)) + .05); yield;
    if (low.band && top.name !== 'hoodie' && low.band.y > mid + .015) T.I = tuck(T.P, T.I, arm, low.band, A);
    else { const near = [], P = Q.P; for (let i = 0; i < P.length; i += 3) if (P[i + 1] < mid + .09 && P[i + 1] > mid - .05) near.push(P[i], P[i + 1], P[i + 2]); over(T.P, arm, near, A); lowI = under(P, Q.I, hem, A); if (!L && low.name !== 'skirt') L = Q; }
  } yield;
  for (const p of kin(of.low, 'low')) put(p, p === low ? L?.P : undefined, p === low ? lowI : undefined);
  for (const p of kin(of.top, 'top')) put(p, p === top ? T?.P : undefined, p === top ? T?.I : undefined); yield;
  // what lies on the shirt
  for (const slot of ['tie', 'bag']) if (of[slot]) for (const p of kin(of[slot], slot)) { if (same(slot, 'top')) { put(p); continue; } const own = has(of[slot], TOPS), P = Float32Array.from(p.attributes.position.array), to = T?.P ?? top.attributes.position.array; let y0 = 9; for (let i = 0; i < arm.length; i++) if (!arm[i]) y0 = Math.min(y0, to[3 * i + 1]); onto(P, { P: own.attributes.position.array, arm: onArms(own, of[slot].fit.arms) }, { P: to, arm, low: y0 }, A); put(p, P); yield; }
  return out;
}
/** Low jeans, cut for a long hoodie, reach up under the edge of a shorter top. */
export function raise(P, to) { let top = -9; for (let i = 1; i < P.length; i += 3) top = Math.max(top, P[i]); const by = to - top, from = top - .16; if (by > 0) for (let i = 1; i < P.length; i += 3) if (P[i] > from) P[i] += by * ((P[i] - from) / .16) ** 1.5; return P; }
const ground = (P) => { let y = 9; for (let i = 1; i < P.length; i += 3) y = Math.min(y, P[i]); return y; };
