// The heads of the four people as they are under their own hair (made by hair/heads.mjs): shape, colour of the skin, and where skin has to be filled in when they wear another hairstyle.
import { Net, NU, NV } from './net.js';

let all = null;
export function heads() { return all ??= window.jadeAsset('hair').then((bytes) => unpackHeads(bytes)).catch((e) => { all = null; throw e; }); }
export function unpackHeads(bytes) {
  const b = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), n = new Uint32Array(b, 0, 1)[0], J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), get = (T, [o, l]) => new T(b.slice(4 + n + o, 4 + n + o + l * T.BYTES_PER_ELEMENT)), out = {};
  for (const [id, p] of Object.entries(J.people)) { const h = out[id] = { ...p, id, net: new Net(p) }; h.r = Float32Array.from(get(Uint16Array, p.r), (v) => v / 65535 * .3); for (const k of ['col', 'al', 'hw']) h[k] = get(Uint8Array, p[k]); h.drop = Object.fromEntries(Object.entries(p.drop).map(([k, l]) => [k, get(Uint32Array, l)])); if (p.hull) h.hull = { ...p.hull, map: get(Uint8Array, p.hull.map), share: get(Uint8Array, p.hull.share) }; if (p.lining) h.lining = { at: get(Float32Array, p.lining.at), share: get(Uint8Array, p.lining.share), index: get(Uint16Array, p.lining.index), col: p.lining.col }; }
  if (J.ear) { out.ear = { at: get(Float32Array, J.ear.at), tone: get(Float32Array, J.ear.tone), index: get(Uint32Array, J.ear.index) }; } return out;
}
export { NU, NV };
