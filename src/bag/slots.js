// The arithmetic of the bag: rows of slots that hold [thing, how many] or nothing. No pictures and no page in here, so it can be tested by itself.
const fine = (s) => Array.isArray(s) && typeof s[0] === 'string' && /^[a-z0-9][a-z0-9_.-]{0,39}$/i.test(s[0]) && Number.isFinite(s[1]) && s[1] >= 1;
/** Slots as they were remembered; everything that makes no sense is left out. */
export const readSlots = (list, size) => { const out = (Array.isArray(list) ? list.slice(0, 200) : []).map((s) => (fine(s) ? [s[0], Math.trunc(Math.min(s[1], 1e9))] : null)); while (out.length < size) out.push(null); return out; };
/** How much of everything is in there: { id: n }. */
export function sums(...lists) { const n = {}; for (const l of lists) for (const s of l) if (s) n[s[0]] = (n[s[0]] ?? 0) + s[1]; return n; }
/** Puts n of something in: onto what is there already, then into empty slots. Gives back what did not fit; with grow, new slots are added instead. */
export function put(list, id, n, most, grow = false) {
  for (const s of list) if (n > 0 && s && s[0] === id && s[1] < most) { const k = Math.min(n, most - s[1]); s[1] += k; n -= k; } for (let i = 0; i < list.length && n > 0; i++) if (!list[i]) { const k = Math.min(n, most); list[i] = [id, k]; n -= k; }
  while (grow && n > 0) { const k = Math.min(n, most); list.push([id, k]); n -= k; } return n;
}
/** Takes n out, from the last slots first. Gives back how many were missing. */
export function take(list, id, n) { for (let i = list.length - 1; i >= 0 && n > 0; i--) { const s = list[i]; if (!s || s[0] !== id) continue; const k = Math.min(n, s[1]); s[1] -= k; n -= k; if (!s[1]) list[i] = null; } return n; }
/** What is held is laid onto slot i: into it, onto the same thing, or in exchange for what is there. Gives back what is held afterwards. one: only a single piece. */
export function lay(list, i, held, most, one = false) {
  const s = list[i], n = one ? 1 : held[1]; if (!s) { list[i] = [held[0], Math.min(n, most)]; const left = held[1] - list[i][1]; return left ? [held[0], left] : null; }
  if (s[0] === held[0]) { const k = Math.min(n, Math.max(0, most - s[1])); if (k || one) { s[1] += k; return held[1] - k ? [held[0], held[1] - k] : null; } } if (one) return held; list[i] = held; return s;
}
/** Makes the slots agree with what the game says you carry. */
export function agree(list, want, mostOf) { const have = sums(list); for (const id of new Set([...Object.keys(have), ...Object.keys(want)])) { const d = (want[id] ?? 0) - (have[id] ?? 0); if (d > 0) put(list, id, d, mostOf(id), true); else if (d < 0) take(list, id, -d); } }

/** What is in the bag when the game starts. o: what was remembered of the bag, or nothing the first time. items: the counts the game remembered; they are filled in here. first: what everybody begins with. arms: what of it are weapons.
    Until version 3.7 the counts were not remembered before something was used, and the next start emptied the bag. Bags from then get their things back once (v tells old from new). */
export function unpacked(o, items, first, arms, size, room) {
  const old = o && typeof o === 'object' ? o : null, slots = readSlots(old?.slots, size), stores = {}; for (const [k, l] of Object.entries(old?.stores ?? {}).slice(0, 60)) if (/^[\w-]{1,40}$/.test(k)) stores[k] = readSlots(l, room);
  if (old && !old.v && !Object.keys(items).length) Object.assign(items, sums(slots)); const all = { ...sums(...Object.values(stores)), ...items };
  if (!old || (!old.v && !arms.some((id) => all[id] > 0))) for (const [id, n] of first) items[id] = Math.max(items[id] ?? 0, n); return { slots, stores };
}
