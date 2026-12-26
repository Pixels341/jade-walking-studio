// Car colours: what each car is painted, remembered on this computer and told to the other player.
import { CARS } from './cars.js';

/** The colours offered in the Drive panel. Anything else comes from the colour picker. */
export const COLORS = [['White', '#e9e9e4'], ['Silver', '#8f959c'], ['Black', '#0a0b0d'], ['Red', '#a80d14'], ['Orange', '#d64a08'], ['Yellow', '#e3ab04'], ['Green', '#0c5c33'], ['Blue', '#0f3fa6'], ['Purple', '#4d1d93'], ['Pink', '#e0689a']];
const KEY = 'jade-drive-paint', isHex = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);

/** car id -> '#rrggbb' or 'original'. A car that is missing has never been given a colour. */
export function loadPaints(text) {
  const out = {}; try { const o = JSON.parse(text ?? localStorage.getItem(KEY) ?? '{}'); for (const c of CARS) if (o && (o[c.id] === 'original' || isHex(o[c.id]))) out[c.id] = o[c.id].toLowerCase(); } catch { /* nothing stored, or storage is off */ }
  return out;
}
/** Stores one car's colour and leaves the others as they are, so two windows do not undo each other's choice. */
export function savePaint(id, c) { try { localStorage.setItem(KEY, JSON.stringify({ ...loadPaints(), [id]: c })); } catch { /* storage is off */ } }
/** The other player's colours, one per car. They come from another computer, so anything odd is refused. */
export function readCoats(c) { return Array.isArray(c) && c.length === CARS.length && c.every((v) => v === null || isHex(v)) ? c.slice() : null; }
export const colorName = (c) => (!c || c === 'original' ? 'Original' : COLORS.find((x) => x[1] === c)?.[0] ?? 'Your own color');
