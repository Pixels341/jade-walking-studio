/** Hidden groups with many parts: three.js works out where every part is even when nothing of it is drawn. This leaves them out until they are shown again. */
export function prune(o) {
  if (!o || o.userData.pruned) return o; o.userData.pruned = true; const all = o.updateMatrixWorld; let was = false;
  o.updateMatrixWorld = function (force) { if (!this.visible) { was = false; return; } all.call(this, force || !was); was = true; }; return o;
}
