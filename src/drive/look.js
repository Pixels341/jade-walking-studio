// What a car looks like after a visit to the shop: finish, design, wheels, extras and the pictures on it.
// Plain data. It is remembered on this computer and told to the other player, so everything that comes back in is checked.
import { CARS } from './cars.js';
import { readPlate } from './plates.js';

export const FINISHES = [['original', 'As built'], ['gloss', 'Gloss'], ['wax', 'Waxed'], ['metal', 'Metallic'], ['candy', 'Candy'], ['pearl', 'Pearl'], ['shift', 'Color shift'], ['matte', 'Matte'], ['chrome', 'Chrome'], ['carbon', 'Carbon fiber']];
/** id, name, second colour it starts with (null: it needs none) */
export const DESIGNS = [['original', 'As built', null], ['none', 'Plain', null], ['twin', 'Racing stripes', '#0a0b0d'], ['wide', 'Wide stripe', '#0a0b0d'], ['sills', 'Side stripes', '#0a0b0d'], ['twotone', 'Two-tone', '#e9e9e4'], ['flames', 'Flames', '#ff7a00'], ['scallops', 'Scallops', '#e3ab04'], ['checkers', 'Checkers', '#0a0b0d'], ['blossom', 'Cherry blossoms', '#ff9cc6'], ['bolt', 'Lightning', '#39c6ff'], ['splash', 'Paint splash', '#ff2e88'], ['tiger', 'Tiger', '#0a0b0d'], ['camo', 'Camouflage', '#5c6b3a'], ['galaxy', 'Galaxy', '#8a3cff'], ['neon', 'Neon grid', '#ff2fd0'], ['hood', 'Carbon hood', null], ['rust', 'Old and rusty', null]];
export const WHEELS = [['original', 'As built'], ['blossom', 'Blossom'], ['mesh', 'Mesh'], ['blades', 'Blades'], ['star', 'Star'], ['deep', 'Deep dish'], ['wire', 'Wire'], ['turbine', 'Turbine'], ['disc', 'Smooth disc'], ...CARS.map((c) => [c.id, c.name])];
export const RIMS = [['original', 'As built'], ['chrome', 'Chrome'], ['body', 'Color of the car'], ['#9a9da2', 'Silver'], ['#0c0d0f', 'Black'], ['#e4e4e0', 'White'], ['#b98a2e', 'Gold'], ['#7a4a26', 'Bronze'], ['#a80d14', 'Red'], ['#e0689a', 'Pink']];
export const TYRES = [['original', 'As built'], ['black', 'Black'], ['white', 'White walls'], ['thin', 'Thin white line'], ['red', 'Red line'], ['gold', 'Gold line']];
/** The light under the vehicle: how it moves and how strong it is. */
export const BEAMS = [['steady', 'Steady'], ['two', 'Two colors'], ['breathe', 'Breathing'], ['run', 'Running light'], ['rainbow', 'Rainbow']], SHINE = ['Soft', 'Medium', 'Bright'];
/** What the lamps in the doors can show, apart from your own pictures. */
export const DOORS = [['name', 'Name of the car'], ['welcome', 'Welcome'], ['wings', 'Wings'], ['blossom', 'Cherry blossom'], ['heart', 'Heart'], ['star', 'Star'], ['bolt', 'Lightning'], ['cat', 'Cat'], ['paws', 'Paw prints'], ['crown', 'Crown'], ['moon', 'Moon and stars'], ['city', 'Skyline']], WIDTHS = ['Small', 'Medium', 'Large'];
/** What the horn can sound like. */
export const HORNS = [['original', 'As built'], ['truck', 'Big truck'], ['beep', 'Small beep'], ['train', 'Train'], ['old', 'Old-time honk'], ['tune', 'Little tune'], ['duck', 'Duck'], ['bell', 'Bicycle bell']];
export const TINTS = ['Clear', 'Light', 'Dark', 'Black'], MAX = 8;
export const isHex = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c), isPicture = (s) => typeof s === 'string' && /^[0-9a-f]{16}$/.test(s);
const KEY = 'jade-drive-looks', has = (list, v) => list.some((x) => x[0] === v), num = (v, a, b, d) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d), round = (v) => Math.round(v * 1000) / 1000;

export const plain = () => ({ finish: 'original', design: 'original', ink: null, wheel: 'original', rim: 'original', tyre: 'original', glow: null, glow2: null, beam: 'steady', shine: 1, door: null, wide: 1, tint: 0, parts: {}, trim: 'black', knob: 'original', plate: null, horn: 'original', pictures: [] });
export const inkOf = (look) => look.ink ?? DESIGNS.find((d) => d[0] === look.design)?.[2] ?? '#e9e9e4';
/** The second color of the light under the vehicle, if none was chosen: well away from the first one. */
export function otherOf(look) { if (look.glow2) return look.glow2; const n = parseInt((look.glow ?? '#ff2e88').slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255], top = Math.max(...c), low = Math.min(...c), d = top - low; if (d < 40) return '#3459e6'; const [r, g, b] = c, h = (top === r ? ((g - b) / d + 6) % 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4) + 2.1, f = (k) => Math.round(255 * Math.min(1, Math.max(0, Math.abs((h + k) % 6 - 3) - 1))).toString(16).padStart(2, '0'); return '#' + f(0) + f(4) + f(2); }
/** Names of all pictures a look needs. */
export const picturesOf = (look) => [...(look?.pictures?.map((p) => p.id) ?? []), ...(isPicture(look?.door) ? [look.door] : []), ...(isPicture(look?.plate?.pic) ? [look.plate.pic] : [])];
const three = (a, m) => (Array.isArray(a) && a.length === 3 && a.every((v) => Number.isFinite(v)) ? a.map((v) => round(num(v, -m, m, 0))) : null);
/** One picture on the car. at: its middle, to: the way it looks (both in the car's own frame), turn: angle, size: its longer side in metres. */
function readPicture(p) {
  if (!p || typeof p !== 'object' || !isPicture(p.id)) return null; const at = three(p.at, 4), to = three(p.to, 1); if (!at || !to || Math.hypot(...to) < .5) return null;
  return { id: p.id, at, to, turn: round(num(p.turn, -Math.PI, Math.PI, 0)), size: round(num(p.size, .05, 3, .5)), both: !!p.both };
}
const word = (s) => typeof s === 'string' && /^[a-z][a-z0-9_-]{0,23}$/.test(s), TRIM = /^(black|carbon|body|chrome)$/;
/** What is fitted where, in a fixed order. The names are only checked for their form: scripts can bring parts of their own. */
function readParts(o) { if (!o || typeof o !== 'object' || Array.isArray(o)) return {}; return Object.fromEntries(Object.keys(o).filter((k) => word(k) && word(o[k]) && o[k] !== 'none').sort().slice(0, 24).map((k) => [k, o[k]])); }
/** A sound look made from anything: whatever is missing or odd becomes as built. Null if it is not a look at all. */
export function readLook(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null; const pick = (list, v) => (has(list, v) ? v : 'original'), hex = (c) => (isHex(c) ? c.toLowerCase() : null);
  return { finish: pick(FINISHES, o.finish), design: pick(DESIGNS, o.design), ink: hex(o.ink), wheel: pick(WHEELS, o.wheel), rim: isHex(o.rim) ? o.rim.toLowerCase() : pick(RIMS, o.rim), tyre: pick(TYRES, o.tyre), glow: hex(o.glow), glow2: hex(o.glow2), beam: has(BEAMS, o.beam) ? o.beam : 'steady', shine: Math.round(num(o.shine, 0, SHINE.length - 1, 1)), door: has(DOORS, o.door) || isPicture(o.door) ? o.door : null, wide: Math.round(num(o.wide, 0, WIDTHS.length - 1, 1)), tint: Math.round(num(o.tint, 0, TINTS.length - 1, 0)), parts: readParts(o.parts), trim: hex(o.trim) ?? (TRIM.test(o.trim) ? o.trim : 'black'), knob: hex(o.knob) ?? (o.knob === 'chrome' ? 'chrome' : 'original'), plate: readPlate(o.plate), horn: pick(HORNS, o.horn), pictures: Array.isArray(o.pictures) ? o.pictures.slice(0, MAX).map(readPicture).filter(Boolean) : [] };
}
/** car id -> look, for the cars that have been in the shop. */
export function loadLooks(text) {
  const out = {}; try { const o = JSON.parse(text ?? localStorage.getItem(KEY) ?? '{}'); for (const c of CARS) { const l = o && readLook(o[c.id]); if (l) out[c.id] = l; } } catch { /* nothing stored, or storage is off */ }
  return out;
}
/** Stores one car's look and leaves the others as they are, so two windows do not undo each other's work. */
export function saveLook(id, look) { try { localStorage.setItem(KEY, JSON.stringify({ ...loadLooks(), [id]: readLook(look) })); return true; } catch { return false; } }
export const isPlain = (l) => !l || JSON.stringify(readLook(l)) === JSON.stringify(plain());
