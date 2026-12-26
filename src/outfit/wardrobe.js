// Who wears which outfit: kept for every person, put on them, and sent to the other player.
import { outfitOf } from './list.js';
import { Outfit } from './wear.js';

const KEY = 'jade-outfit';
/** What arrives from outside is only taken if this person has such an outfit. */
export const readOutfit = (person, id) => (typeof person === 'string' && typeof id === 'string' && outfitOf(person, id) ? id : '');
export function lastOutfit(person) { try { return readOutfit(person, JSON.parse(localStorage.getItem(KEY) ?? '{}')[person]); } catch { return ''; } }
export function rememberOutfit(person, id) { try { const all = JSON.parse(localStorage.getItem(KEY) ?? '{}'); all[person] = readOutfit(person, id); localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage is off */ } }
/** body: your own avatar, or the second body of the other player (drive/remote.js). */
export const outfitterOf = (body) => body.outfit ??= new Outfit({ scene: body.vrm?.scene ?? body.scene, person: body.person, bones: body.raw, near: body.near, get fabric() { return body.fabric; }, get manager() { return body.vrm?.springBoneManager ?? body.manager; }, dirt: () => body.dirt });
export const wornBy = (body) => body?.outfit?.id ?? '';
/** Puts an outfit on. settle(thing) gets something ready to be drawn before it is seen. */
export async function attire(body, id, settle = null) { if (!body?.person || !body.outfit && !id) return; await outfitterOf(body).wear(id, settle); if (body.vrm) body.hairs = undefined; }
