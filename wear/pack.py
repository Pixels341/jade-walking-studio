# Whole outfits as the app reads them (src/outfit/outfit.js). blender -b -P wear/pack.py -- baked-folder outfits.json out-folder person[,person] outfit,...|all painted-cloth-folder
import sys, os, json, time; sys.path.insert(0, os.path.dirname(__file__)); from dress import *
from extra import more
from sew import SIZE
LEATHER = ('flame', 'bolt', 'flamepants', 'boltpants', 'hide', 'brownboot', 'blackboot', 'tanboot', 'silver', 'cherry', 'court', 'neon', 'blush', 'navyshoe', 'midnight', 'chunkwhite', 'volt', 'biker', 'arcade', 'wine', 'emerald')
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
def mesh_of(F, b, P, I, J, W, uv=None, C=None, grid=False, D=None, shown=None, **k):
    """grid: J are places of the grid a skirt hangs on, not joints. D: how far every point is from where it would be if nothing else was worn. shown: how many of the triangles are drawn; the others are only needed with other clothes."""
    N = normals(P, I)
    if uv is not None: v, U, I2 = corners(P, I, uv)
    else: v, U, I2 = np.arange(len(P)), None, I
    o, I2 = order(I2, len(v)); v = v[o]; lo, hi = P.min(0), P.max(0); s = (hi - lo) / 65535; used, inv = np.unique(J[v], return_inverse=True) if not grid else ([], J[v]); q = dict(n=len(v), lo=[round(float(x), 6) for x in lo], step=[float(x) for x in s], joints=[b.info['joints'][int(j)]['name'] for j in used]); q['position'] = F.add(np.round((P[v] - lo) / s).astype('u2')); q['normal'] = F.add(np.round(N[v] * 127).astype('i1')); q['joint'] = F.add(inv.reshape(J[v].shape).astype('u1')); q['weight'] = F.add(W[v].astype('u1')); ix = I2.astype('u2' if len(v) < 65536 else 'u4'); shown = len(ix) if shown is None else shown; q['index'] = F.add(ix[:shown].ravel()); q['wide'] = len(v) >= 65536
    if shown < len(ix): q['rest'] = F.add(ix[shown:].ravel())
    if D is not None and len(m_ := np.flatnonzero(np.abs(D[v]).max(1) > 1e-4)): q['loose'] = dict(at=F.add(m_.astype('u4')), by=F.add(np.round(np.clip(D[v][m_], -.65, .65) / 2e-5).astype('i2').ravel()))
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
def four(D):
    o = np.argsort(-D, 1)[:, :4]; w = np.take_along_axis(D, o, 1); w = np.where(w < .004, 0, w); w /= w.sum(1, keepdims=True); i = np.round(w * 255).astype(int); i[:, 0] += 255 - i.sum(1); return np.where(i > 0, o, 0), i
def hung(F, b, q, design, top, base, picture):
    """A skirt: it hangs on a grid of places that src/outfit/drape.js moves. Its cloth is painted here, because every one is cut differently."""
    from sew import hanger
    from sheet import Sheet
    from designs import DESIGNS
    from paint import save
    if not (os.path.exists(picture) and os.environ.get('KEEP')): save(DESIGNS[design][1](Sheet(b, q)), picture, 84)
    H, J, W = hanger(b, q, q['info'], top); JJ, WW = four(H['W']); used, inv = np.unique(JJ, return_inverse=True); o = q['info']['o']; m = mesh_of(F, b, q['P'] + base, q['I'], J, W, q['uv'], cloth=design, relief='skirt', scale=round(q['scale'], 4), name='skirt', picture=F.add(np.fromfile(picture, 'u1')), hide=.92 if design.split('-')[0] in LEATHER else 0, grid=True)
    a_, r1, _ = q['info']['band']; m['band'] = dict(a=[round(float(x), 4) for x in a_], r=[round(float(x), 5) for x in r1], y=round(float(q['info']['y1'] + base[1]), 5)); m['grid'] = dict(rows=H['rows'], cols=H['cols'], at=F.add((H['P'] + base).astype('f4').ravel()), wide=F.add(H['wide'].astype('f4').ravel()), joints=[b.info['joints'][int(j)]['name'] for j in used], joint=F.add(inv.reshape(JJ.shape).astype('u1')), weight=F.add(WW.astype('u1')), kind=o['kind'], hold=o.get('hold', {'drape': .035, 'pleat': .10, 'kilt': .14, 'pencil': .55, 'aline': .20}[o['kind']]), leg=round(SIZE[b.p], 3), boot=.066 if q['info']['boot'] and o['kind'] == 'drape' else None, names={n: b.info['joints'][b.names.index(n)]['name'] for n in ('Hips', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot')}); return m
if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--') + 1:]; folder, spec, out = A[:3]; O = json.load(open(spec, encoding='utf8')); os.makedirs(out, exist_ok=True); bodies = {}; t0 = time.time()
    for p in A[3].split(','):
        bodies[p] = b = bodies[p] if hasattr(bodies.get(p), 'C') else Body(p, True)
        for id, s in O[p].items():
            if A[4] != 'all' and id not in A[4].split(','): continue
            if not s['wear']: continue   # their own clothes, dyed in the app
            b.neck = p == 'jade' and s.get('neck', True); b.__dict__.pop('kept', None); F = File(); loose = []; Q = outfit(b, s['wear'], folder, bodies, loose); extra = more(b, Q, s, folder); M = []; base = [0, -b.lift, 0]; all_P, all_J, all_W = [], [], []
            for g, q in sorted(Q.items(), key=lambda x: (x[0] != 'sleeve') + 2 * (x[0] == 'skirt')):
                if g == 'skirt': M.append(hung(F, b, q, s['cloth'][g], next(Q[t] for t in TOPS if t in Q), base, f"{A[5]}/{p}-{id}-skirt.webp"))
                if g == 'skirt':
                    if s.get('tied'):   # it hangs on the same grid as the skirt
                        from carry import tied
                        from sew import hanger
                        e = tied(b, q, s['tied']); _, J, W = hanger(b, e, q['info'], next(Q[t] for t in TOPS if t in Q)); M.append(mesh_of(F, b, e['P'] + base, e['I'], J, W, None, e['C'], grid=True, on='skirt', name='tied', rough=.97))
                    continue
                P = q['P']; J, W = mixw(len(b.names), *weights(b, q, P), soft(b, P, q['I'], .85 if g in ('vest', 'tee') else .65) if g in TOPS else None); 
                if 'join' in q: k, to = q['join']; k = np.concatenate([k, np.zeros(len(P) - len(k))]); to = np.concatenate([to, np.zeros(len(P) - len(to), int)]); s2 = Q['sleeve']; J, W = mixw(len(b.names), np.concatenate([J, s2['J'][to]], 1), np.concatenate([W * (1 - k)[:, None], s2['W'][to] * k[:, None]], 1) / 255.)
                q['J'], q['W'] = J, W; all_P.append(P); all_J.append(J); all_W.append(W); I, uv = q['I'], q['uv']; shown = len(I); gone = q.get('gone', []); I, uv = (np.concatenate([x, *(g_[i] for g_ in gone)]) for i, x in enumerate((I, uv))); D = q.get('D'); D = None if D is None else np.concatenate([D, np.zeros((len(P) - len(D), 3))]); M.append(mesh_of(F, b, P + base, I, J, W, uv, D=D, shown=shown, cloth=s['cloth'][g], relief=g, scale=round(q['scale'], 4), name=g, picture=F.add(np.fromfile(f"{A[5]}/{s['cloth'][g]}.webp", 'u1')), hide=.92 if s['cloth'][g].split('-')[0] in LEATHER else 0))
            for e in [e for e in extra if e['name'] == 'skin']: w = nearest(b.P[::3], e['P']) * 3; w2 = nearest(np.concatenate(all_P), e['P']); f = e['along'][:, None]; J, W = mixw(len(b.names), np.concatenate([b.J[w], np.concatenate(all_J)[w2]], 1), np.concatenate([b.W[w] * (1 - f), np.concatenate(all_W)[w2] / 255. * f], 1)); M.append(mesh_of(F, b, e['P'] + base, e['I'], J, W, None, e['C'], name='skin', rough=.62))
            for e in loose:
                J, W = mixw(len(b.names), *weights(b, e, e['P'])) if 'W' not in e else four(e['W']); M.append(mesh_of(F, b, e['P'] + base, e['I'], J, W, None, e['C'], name=e['name'], rough=e['rough'], **({'skin': 1} if e.get('skin') else {})))
            bags = [e for e in extra if e['name'] == 'bag']; extra = [e for e in extra if e['name'] not in ('skin', 'bag')]
            if bags:   # the bag itself does not bend, its handles do
                P, C, fix = (np.concatenate([e[k] for e in bags]) for k in ('P', 'C', 'fixed')); n = np.cumsum([0] + [len(e['P']) for e in bags]); I = np.concatenate([e['I'] + n[i] for i, e in enumerate(bags)]); X, J0, W0 = np.concatenate(all_P), np.concatenate(all_J), np.concatenate(all_W); w = nearest(X, P); w[fix >= 1] = i1 = nearest(X, bags[0]['pin'][None])[0]; J, W = mixw(len(b.names), np.concatenate([J0[w], np.tile(J0[i1], (len(P), 1))], 1), np.concatenate([W0[w] * (1 - fix)[:, None], W0[i1][None] * fix[:, None]], 1) / 255.); M.append(mesh_of(F, b, P + base, I, J, W, None, C, name='bag', rough=.62, bag=1))
            for name in dict.fromkeys(e['name'] for e in extra):
                here = [e for e in extra if e['name'] == name]
                P = np.concatenate([e['P'] for e in here]); n = np.cumsum([0] + [len(e['P']) for e in here]); I = np.concatenate([e['I'] + n[i] for i, e in enumerate(here)]); C = np.concatenate([e['C'] for e in here]); w = nearest(np.concatenate(all_P), P); M.append(mesh_of(F, b, P + base, I, np.concatenate(all_J)[w], np.concatenate(all_W)[w], None, C, name=name, rough=here[0].get('rough', .9)))
            k = keep(b, arms=-.9 if s.get('bare') else .90, chest=high(b, Q, s), top=Q); A_ = Around(b); head = dict(person=p, id=id, fit=dict(y=[round(float(y), 5) for y in A_.y - b.lift], c=[round(float(c), 5) for c in A_.c], arms=[b.info['joints'][i]['name'] for i, n in enumerate(b.names) if any(k in n for k in ('Arm', 'Hand')) and 'Shoulder' not in n]), meshes=M, body=stays(F, b, k)); h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * ((4 - len(h) % 4) % 4)
            open(f'{out}/{p}-{id}.bin', 'wb').write(np.array([len(h)], 'u4').tobytes() + h + b''.join(F.b)); print('PACK', p, id, os.path.getsize(f'{out}/{p}-{id}.bin') // 1024, 'KB', sum(m['index'][1] for m in M) // 3, 'triangles', '%.0fs' % (time.time() - t0))
