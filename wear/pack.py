# Whole outfits as the app reads them (src/outfit/outfit.js). blender -b -P wear/pack.py -- baked-folder outfits.json out-folder person[,person] outfit,...|all painted-cloth-folder
import sys, os, json, time; sys.path.insert(0, os.path.dirname(__file__)); from dress import *
from extra import more
LEATHER = ('flame', 'bolt', 'flamepants', 'boltpants', 'hide', 'brownboot', 'blackboot', 'tanboot', 'silver', 'cherry', 'court', 'neon', 'blush', 'navyshoe', 'midnight', 'chunkwhite', 'volt')
class File:
    def __init__(s): s.b = []; s.at = 0
    def add(s, a): r = a.tobytes(); o = s.at; s.b.append(r); s.at += len(r); p = (4 - s.at % 4) % 4; s.b.append(bytes(p)); s.at += p; return [o, int(a.size)]
def weights(b, q, P):
    """Joint numbers of this person and how much each pulls, four for every point."""
    a = q['a']; to = np.array([b.names.index(n) if n in b.names else b.names.index((n[:n.index('Old')] + 'Hand') if 'Old' in n else 'Head') for n in a.names]); J, W = to[a.J[q['own']]], a.W[q['own']].astype('f8'); return J, W
def mixw(n, J, W, extra=None):
    D = np.zeros((len(J), n)); np.add.at(D, (np.arange(len(J))[:, None], J), W)
    if extra is not None: j, w = extra; D *= 1 - w.sum(1, keepdims=True); np.add.at(D, (np.arange(len(J))[:, None], np.broadcast_to(j, w.shape)), w)
    o = np.argsort(-D, 1)[:, :4]; w = np.take_along_axis(D, o, 1); w = np.where(w < .004, 0, w); w /= w.sum(1, keepdims=True); i = np.round(w * 255).astype(int); i[:, 0] += 255 - i.sum(1); return np.where(i > 0, o, 0), i
def nearest(P, X):
    k = KDTree(len(P)); [k.insert(p, i) for i, p in enumerate(P)]; k.balance(); return np.array([k.find(x)[1] for x in X])
def soft(b, P, I, much):
    """Where cloth lies over a soft chest it goes along with it."""
    if 'Soft Left' not in b.names: return None
    j = np.array([b.names.index('Soft Left'), b.names.index('Soft Right')]); s = np.stack([(b.W * (b.J == k)).sum(1) for k in j], 1); m = s.sum(1) > .01; lo, hi = b.P[m].min(0) - .05, b.P[m].max(0) + .05; near = np.where(((P > lo) & (P < hi)).all(1) & (P[:, 2] > 0))[0]; box = np.where(((b.P > lo - .02) & (b.P < hi + .02)).all(1))[0][::2]; w = np.zeros((len(P), 2)); w[near] = s[box[nearest(b.P[box], P[near])]]; w = smooth(w, P, I, 10); return j, np.clip(w * much, 0, .9)
def corners(P, I, uv):
    """Points that lie on the edge of a piece of cloth are there once for every piece."""
    k = np.round(uv.reshape(-1, 2) * 65535).astype('i8'); key = (I.ravel().astype('i8') << 34) | (k[:, 0] << 17) | k[:, 1]; _, f, inv = np.unique(key, return_index=True, return_inverse=True); return I.ravel()[f], np.clip(k[f], 0, 65535), inv.ravel().reshape(-1, 3)
def order(I, n):
    """Points in the order they are used, so that they load fast."""
    f = np.full(n, -1); u, first = np.unique(I.ravel(), return_index=True); o = u[np.argsort(first)]; f[o] = np.arange(len(o)); return o, f[I]
def mesh_of(F, b, P, I, J, W, uv=None, C=None, **k):
    N = normals(P, I)
    if uv is not None: v, U, I2 = corners(P, I, uv)
    else: v, U, I2 = np.arange(len(P)), None, I
    o, I2 = order(I2, len(v)); v = v[o]; lo, hi = P.min(0), P.max(0); s = (hi - lo) / 65535; used, inv = np.unique(J[v], return_inverse=True); q = dict(n=len(v), lo=[round(float(x), 6) for x in lo], step=[float(x) for x in s], joints=[b.info['joints'][int(j)]['name'] for j in used]); q['position'] = F.add(np.round((P[v] - lo) / s).astype('u2')); q['normal'] = F.add(np.round(N[v] * 127).astype('i1')); q['joint'] = F.add(inv.reshape(J[v].shape).astype('u1')); q['weight'] = F.add(W[v].astype('u1')); q['index'] = F.add(I2.astype('u2' if len(v) < 65536 else 'u4').ravel()); q['wide'] = len(v) >= 65536
    if U is not None: q['uv'] = F.add(U[o].astype('u2'))
    if C is not None: q['color'] = F.add(np.round(255 * np.clip(C[v], 0, 1) ** .5).astype('u1'))
    q.update(k); return q
def stays(F, b, k):
    """For every part of the person that is changed: nothing (hidden) or runs of triangles that are still drawn."""
    out = []; keepf = k[b.I].all(1); at = 0
    for p in b.info['parts']:
        n = p['tris']; f = keepf[at:at + n]; at += n
        if f.all(): out.append(dict(mat=p['name'].split('/')[1], n=n, all=1)); continue
        d = np.flatnonzero(np.diff(np.concatenate([[0], f.view('i1'), [0]]))); r = d.reshape(-1, 2); out.append(dict(mat=p['name'].split('/')[1], n=n, runs=F.add(np.stack([r[:, 0], r[:, 1] - r[:, 0]], 1).astype('u4').ravel())))
    return out
if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--') + 1:]; folder, spec, out = A[:3]; O = json.load(open(spec, encoding='utf8')); os.makedirs(out, exist_ok=True); bodies = {}; t0 = time.time()
    for p in A[3].split(','):
        bodies[p] = b = bodies[p] if hasattr(bodies.get(p), 'C') else Body(p, True)
        for id, s in O[p].items():
            if A[4] != 'all' and id not in A[4].split(','): continue
            if not s['wear']: continue   # their own clothes, dyed in the app
            F = File(); Q = outfit(b, s['wear'], folder, bodies); extra = more(b, Q, s, folder); M = []; base = [0, -b.lift, 0]; all_P, all_J, all_W = [], [], []
            for g, q in sorted(Q.items(), key=lambda x: x[0] != 'sleeve'):
                P = q['P']; J, W = mixw(len(b.names), *weights(b, q, P), soft(b, P, q['I'], .85 if g in ('vest', 'tee') else .65) if g in TOPS else None); 
                if 'join' in q: k, to = q['join']; k = np.concatenate([k, np.zeros(len(P) - len(k))]); to = np.concatenate([to, np.zeros(len(P) - len(to), int)]); s2 = Q['sleeve']; J, W = mixw(len(b.names), np.concatenate([J, s2['J'][to]], 1), np.concatenate([W * (1 - k)[:, None], s2['W'][to] * k[:, None]], 1) / 255.)
                q['J'], q['W'] = J, W; all_P.append(P); all_J.append(J); all_W.append(W); I, uv = q['I'], q['uv']; M.append(mesh_of(F, b, P + base, I, J, W, uv, cloth=s['cloth'][g], relief=g, scale=round(q['scale'], 4), name=g, picture=F.add(np.fromfile(f"{A[5]}/{s['cloth'][g]}.webp", 'u1')), hide=.92 if s['cloth'][g].split('-')[0] in LEATHER else 0))
            for e in [e for e in extra if e['name'] == 'skin']: w = nearest(b.P[::3], e['P']) * 3; w2 = nearest(np.concatenate(all_P), e['P']); f = e['along'][:, None]; J, W = mixw(len(b.names), np.concatenate([b.J[w], np.concatenate(all_J)[w2]], 1), np.concatenate([b.W[w] * (1 - f), np.concatenate(all_W)[w2] / 255. * f], 1)); M.append(mesh_of(F, b, e['P'] + base, e['I'], J, W, None, e['C'], name='skin', rough=.62))
            extra = [e for e in extra if e['name'] != 'skin']
            if extra:
                P = np.concatenate([e['P'] for e in extra]); n = np.cumsum([0] + [len(e['P']) for e in extra]); I = np.concatenate([e['I'] + n[i] for i, e in enumerate(extra)]); C = np.concatenate([e['C'] for e in extra]); w = nearest(np.concatenate(all_P), P); M.append(mesh_of(F, b, P + base, I, np.concatenate(all_J)[w], np.concatenate(all_W)[w], None, C, name='extra', rough=extra[0].get('rough', .9)))
            k = keep(b, arms=-.9 if s.get('bare') else .90, chest=high(b, Q, s), top=Q); head = dict(person=p, id=id, meshes=M, body=stays(F, b, k)); h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * ((4 - len(h) % 4) % 4)
            open(f'{out}/{p}-{id}.bin', 'wb').write(np.array([len(h)], 'u4').tobytes() + h + b''.join(F.b)); print('PACK', p, id, os.path.getsize(f'{out}/{p}-{id}.bin') // 1024, 'KB', sum(m['index'][1] for m in M) // 3, 'triangles', '%.0fs' % (time.time() - t0))
