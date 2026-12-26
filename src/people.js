// The people you can be. Each comes with the app and is loaded once, the first time somebody needs that body.
import { Avatar, loadVRM } from './avatar.js';
import { sighted } from './eyes.js';
import { cuttable } from './hair/cut.js';
import { calmly } from './calm.js';
import { Fabric } from './outfit/fabric.js';

// mouth: where the lips meet, up and forward from the joint of the head
export const PEOPLE = [
  { id: 'jade', name: 'Jade', file: 'Jade-Unarmed-1.7.vrm', mouth: [-.044, .089] },
  { id: 'd', name: 'D', file: 'D-1.4.vrm', mouth: [.030, .136] },
  { id: 'pixels', name: 'Pixels', file: 'Pixels-1.3.vrm', mouth: [.047, .131] },
  { id: 'robin', name: 'Robin', file: 'Robin-1.0.vrm', mouth: [.027, .118] },
];
const KEY = 'jade-person', made = new Map();
export const personById = (id) => PEOPLE.find((p) => p.id === id);
/** What to call the person on screen. A model of your own goes by its own name. */
export const nameOf = (avatar) => personById(avatar?.person)?.name ?? (avatar?.title?.startsWith('Jade') ? 'Jade' : avatar?.title ?? 'Jade');
export const whose = (name) => name + (/s$/i.test(name) ? "'" : "'s");
export function lastPerson() { try { return personById(localStorage.getItem(KEY)) ?? PEOPLE[0]; } catch { return PEOPLE[0]; } }
export function rememberPerson(id) { try { localStorage.setItem(KEY, id); } catch { /* storage is off */ } }

/** The clothes somebody came in move with them too. */
function clothed(avatar) {
  try { const meshes = []; avatar.vrm.scene.traverse((o) => { if (o.isMesh) meshes.push(o); }); avatar.fabric = new Fabric({ scene: avatar.vrm.scene, joints: avatar.joints, get manager() { return avatar.vrm.springBoneManager; } }); calmly(avatar.fabric.own(avatar.fabric.weave(meshes)), 6, 6).catch((e) => console.error(e)); } catch (e) { console.error(e); } return avatar;
}
export function loadPerson(id) {
  if (!made.has(id)) {
    const p = personById(id), job = window.jadeAsset(id).then((bytes) => loadVRM(bytes.buffer)).then((vrm) => sighted(cuttable(Object.assign(new Avatar(vrm, p.file), { person: id })))).then(clothed);
    job.catch(() => made.delete(id)); made.set(id, job);
  }
  return made.get(id);
}
