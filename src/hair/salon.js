// Who wears which hairstyle: kept for every person, put on them, and sent to the other player.
import { headless } from '../eyes.js';
import { Hairdo } from './wear.js';
import { SHADES, STYLES, styleById } from './styles.js';

const KEY = 'jade-hair', NONE = { style: '', color: '' };
/** What arrives from outside is only taken if it is a style and a colour that exist. */
export const readHair = (h) => ({ style: styleById(h?.style) ? h.style : '', color: SHADES.some(([, c]) => c === h?.color) ? h.color : '' });
export const sameHair = (a, b) => a.style === b.style && a.color === b.color;
export const ALL = [{ id: '', name: 'Own hair' }, ...STYLES.map(({ id, name }) => ({ id, name }))];
export function lastHair(person) { try { return readHair(JSON.parse(localStorage.getItem(KEY) ?? '{}')[person]); } catch { return { ...NONE }; } }
export function rememberHair(person, hair) { try { const all = JSON.parse(localStorage.getItem(KEY) ?? '{}'); all[person] = readHair(hair); localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage is off */ } }

/** What a hairstyle needs to know of a body: your own avatar, or the second body of the other player (drive/remote.js). */
export const hairdoOf = (body) => body.hairdo ??= new Hairdo({ scene: body.vrm?.scene ?? body.scene, person: body.person, bones: body.raw, rest: body.rest, manager: body.vrm?.springBoneManager ?? body.manager, dirt: () => body.dirt });
export const hairOf = (body) => ({ style: body?.hairdo?.style ?? '', color: body?.hairdo?.color ?? '' });
/** Puts a hairstyle on. settle(thing) gets something ready to be drawn before it is seen. */
export async function dress(body, hair, settle = null) {
  if (!body?.person || !body.hairdo && !hair.style && !hair.color) return; await hairdoOf(body).wear(hair.style, hair.color, settle);
  if (body.vrm) { body.hairs = undefined; if (body.near?.value) headless(body, true); }
}
