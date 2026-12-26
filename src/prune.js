import * as THREE from 'three';

const PLAIN = THREE.Object3D.prototype.updateMatrixWorld;
/** Works out where a part is and all that hangs on it. A hidden part is passed over with everything in it, and put right as soon as it is shown again. */
function walk(o, force) {
  const { visible } = o; if (!visible && o._put !== undefined) { o._put = false; return; } if (o._put !== true) force = true; o._put = visible;
  if (o.updateMatrixWorld !== PLAIN) { o.updateMatrixWorld(force); return; } parts(o, force);
}
function parts(o, force) {
  if (o.matrixAutoUpdate) o.updateMatrix(); if (o.matrixWorldNeedsUpdate || force) { if (o.matrixWorldAutoUpdate === true) { if (o.parent === null) o.matrixWorld.copy(o.matrix); else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); } o.matrixWorldNeedsUpdate = false; force = true; }
  const { children } = o; for (let i = 0, n = children.length; i < n; i++) walk(children[i], force);
}
/** Hidden groups with many parts: three.js works out where every part is even when nothing of it is drawn. This leaves them out until they are shown again, and so it is with every hidden thing in them.
 *  fixed: the group itself stays where it is for good. Otherwise three.js would put all its parts together anew for every picture, only because they might have moved along. */
export function prune(o, { fixed = false } = {}) {
  if (!o) return o; if (fixed && o.matrixAutoUpdate) { o.updateMatrix(); o.matrixAutoUpdate = false; } if (o.userData.pruned) return o; o.userData.pruned = true; const own = o.updateMatrixWorld === PLAIN ? parts : o.updateMatrixWorld; let was = false;
  o.updateMatrixWorld = function (force) { if (!this.visible) { was = false; return; } const all = force || !was; was = true; if (own === parts) parts(this, all); else own.call(this, all); }; return o;
}
/** The same for something whose own place is asked for even while it is hidden, like a car: only the hidden things in it are left out. */
export function lean(o) { if (o.updateMatrixWorld === PLAIN) o.updateMatrixWorld = function (force) { parts(this, force === true); }; return o; }
