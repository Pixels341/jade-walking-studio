# blender -b -P wear/cut.py -- garment out-folder : takes one garment off the person who wears it. Out: a light mesh (.npz) with its folds as a picture.
import sys, os, time; sys.path.insert(0, os.path.dirname(__file__)); from body import *
from mathutils.kdtree import KDTree
lum = lambda C: C @ np.array([.3, .55, .15])
warm = lambda C: C[:, 0] - C[:, 2]
def limb(b, w): return (b.W * np.array([any(x in n for x in w) for n in b.names])[b.J]).sum(1)
ARM = ('Arm', 'Hand'); LEG = ('UpLeg', 'Leg ', 'LeftLeg', 'RightLeg', 'Foot', 'Toe')
def parts(b, *names): return np.isin(b.K, [i for i, q in enumerate(b.info['parts']) if any(q['name'].endswith(n) for n in names)])
# which points belong to it; how many triangles; where a pair of scissors goes: rounds the edges
def tee(b):
    m = parts(b, 'D body') & (lum(b.C) < .22) & (warm(b.C) < .10); a = limb(b, ARM); y = b.P[:, 1]; return m & ((y > 1.1365) | (a > .5))
def along(b, x):
    """How far down the arm: 0 shoulder, 1 elbow, 2 wrist."""
    out = np.full(len(b.P), -9.)
    for s in ('Left', 'Right'):
        a, c, d = b.at[s + 'Arm'], b.at[s + 'ForeArm'], b.at[s + 'Hand']; m = b.P[:, 0] * (1 if s == 'Left' else -1) > 0; t = (b.P - a) @ (c - a) / ((c - a) @ (c - a)); u = (b.P - c) @ (d - c) / ((d - c) @ (d - c)); out[m] = np.where(t < 1, t, 1 + np.maximum(u, 0))[m]
    return out
def vest(b): return tee(b) & ((limb(b, ARM) < .5) | (along(b, 0) < .40))
def sleeve(b): return hood(b) & (limb(b, ARM) > .5) & (along(b, 0) > .20)
def bare(b): return parts(b, 'D body', 'D skin') & (limb(b, ('Arm', 'Hand')) > .4) & ((lum(b.C) >= .22) | (warm(b.C) >= .10)) & (limb(b, ('Hand',)) < .85) & (b.P[:, 1] < 1.44)
def slim(b): y = b.P[:, 1]; return parts(b, 'D body') & (limb(b, ARM) < .4) & (y < 1.1375) & (y > .128) & (warm(b.C) < .14)
def dshoe(b): return parts(b, 'D body') & (b.P[:, 1] < .134) & (warm(b.C) < .14)
HEM = [.886, .886, .886, .886, .885, .885, .883, .882, .880, .877, .874, .871, .866, .863, .861, .860, .859, .858, .859, .858, .859, .861, .863, .866, .870, .874, .878, .880, .882, .883, .884, .885, .886, .885, .886, .886]   # the lower edge of the hoodie, all around from the back
def hood(b): a = np.arctan2(b.P[:, 0], b.P[:, 2]); h = np.interp((a + math.pi) / (2 * math.pi) * 36 - .5, np.arange(36), HEM); arm = limb(b, ARM); return parts(b, 'Pixels body', 'Pixels body under the chin', 'Pixels skin') & ((b.P[:, 1] > h + .0015) | (arm > .6)) & (warm(b.C) < .10) & (lum(b.C) < .5) & (limb(b, ('Hand',)) < .97)
def jeans(b): return parts(b, 'Pixels body') & (limb(b, ARM) < .4) & (b.P[:, 1] < .895) & (b.P[:, 1] > .083)
def sneak(b): return parts(b, 'Pixels body') & (b.P[:, 1] < .15)
def rjean(b): return parts(b, 'Robin body') & (limb(b, ARM) < .4) & (b.P[:, 1] < 1.0) & (b.P[:, 1] > .066) & (b.C[:, 2] > b.C[:, 0] + .05)
def cargo(b): return parts(b, '/') & (limb(b, ARM) < .4) & (b.P[:, 1] < 1.215) & (b.P[:, 1] > .19) & (warm(b.C) < .10)
def boots(b): return parts(b, '/') & (b.P[:, 1] < .222)
G = {'vest': ('d', vest, 28000), 'sleeve': ('pixels', sleeve, 24000), 'tee': ('d', tee, 30000), 'bare': ('d', bare, 14000), 'slim': ('d', slim, 30000), 'dshoe': ('d', dshoe, 12000), 'hoodie': ('pixels', hood, 44000), 'jeans': ('pixels', jeans, 30000), 'sneak': ('pixels', sneak, 14000), 'rjean': ('robin', rjean, 30000), 'cargo': ('jade', cargo, 60000), 'boots': ('jade', boots, 26000)}
def weld(P, I, tol=2e-5):
    k = np.round(P / tol).astype('i8'); _, first, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); I = inv[I]; ok = (I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2]); I = I[ok]; s = np.sort(I, 1); _, u = np.unique(s, axis=0, return_index=True); return first, I[np.sort(u)]
def pieces(n, I):
    lab = np.arange(n)
    while True:
        m = lab[I].min(1); new = lab.copy(); 
        for k in range(3): np.minimum.at(new, I[:, k], m)
        new = new[new]
        if (new == lab).all(): return lab
        lab = new
def compact(I, *A): used = np.unique(I); to = np.full(used.max() + 1, -1); to[used] = np.arange(len(used)); return (to[I],) + tuple(a[used] for a in A)
def edges(I): e = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); s = np.sort(e, 1); u, inv, n = np.unique(s, axis=0, return_inverse=True, return_counts=True); return e, inv.ravel(), n
def rims(I):
    """The open edges as rings, each in the order of its triangles."""
    e, inv, n = edges(I); b = e[n[inv] == 1]; nxt = {}; 
    for a, c in b: nxt.setdefault(int(a), []).append(int(c))
    out = []
    while nxt:
        a = next(iter(nxt)); ring = [a]; 
        while True:
            l = nxt.get(ring[-1]); 
            if not l: break
            c = l.pop(); 
            if not l: del nxt[ring[-1]]
            if c == ring[0]: break
            ring.append(c)
        out.append(ring)
    return out
def normals(P, I):
    f = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); N = np.zeros_like(P)
    for k in range(3): np.add.at(N, I[:, k], f)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
def soften(P, I, much, rounds, fixed=None):
    e, inv, n = edges(I); u = np.unique(np.sort(e, 1), axis=0); 
    for _ in range(rounds):
        S = np.zeros_like(P); c = np.zeros(len(P)); np.add.at(S, u[:, 0], P[u[:, 1]]); np.add.at(S, u[:, 1], P[u[:, 0]]); np.add.at(c, u[:, 0], 1); np.add.at(c, u[:, 1], 1); P = P + (S / np.maximum(c, 1)[:, None] - P) * much[:, None]
    return P
def holes(P, I, most):
    """Closes small tears."""
    more = []; Q = [P]; n = len(P)
    for r in rims(I):
        L = np.linalg.norm(P[r] - P[np.roll(r, -1)], axis=1).sum()
        if len(r) < 3 or L > most: continue
        Q.append(P[r].mean(0)[None]); more += [(r[(i + 1) % len(r)], r[i], n) for i in range(len(r))]; n += 1
    return (np.concatenate(Q), np.concatenate([I, np.array(more, 'i8')])) if more else (P, I)
def panels(P, I, own, name):
    """Where the arms (or the hands) touched the clothes the scan has nothing: a panel of cloth is stretched over each such opening."""
    done = np.zeros(len(P)); n = len(P); Q, O, J = [P], [own], [I]
    for r in rims(I):
        r = np.array(r); q = P[r]; L = np.linalg.norm(q - np.roll(q, -1, 0), axis=1).sum(); flat = np.ptp(q[:, 0]) < .036 and abs(q[:, 0].mean()) > .10 and L < .75 and q[:, 1].mean() > .5
        if len(r) < 3 or not (L < .17 or flat): continue
        m = len(r); rows = max(1, int(np.linalg.norm(q - q.mean(0), axis=1).mean() / .007)); f = np.arange(1, rows + 1) / (rows + 1); c = q.mean(0); X = np.concatenate([(q + (c - q) * t) for t in f] + [c[None]]); S = [r] + [n + i * m + np.arange(m) for i in range(rows)]; mid = n + rows * m; T = []
        for a, b in zip(S, S[1:]): a1, b1 = np.roll(a, -1), np.roll(b, -1); T += [np.stack([a1, a, b], 1), np.stack([a1, b, b1], 1)]
        T.append(np.stack([np.roll(S[-1], -1), S[-1], np.full(m, mid)], 1)); Q.append(X); O += [own[r]] * rows + [own[r[:1]]]; J.append(np.concatenate(T)); n += len(X)
    if n == len(P): return P, I, own, done
    Q, J, O = np.concatenate(Q), np.concatenate(J), np.concatenate(O); patch = np.concatenate([done, np.ones(n - len(P))]); f = patch.copy(); e = np.unique(np.sort(edges(J)[0], 1), axis=0)
    for _ in range(3): g = f.copy(); np.maximum.at(g, e[:, 0], f[e[:, 1]] * .6); np.maximum.at(g, e[:, 1], f[e[:, 0]] * .6); f = g
    return soften(Q, J, .55 * f, 60), J, O, patch
def trim(P, I, far=.030, rounds=60):
    """The scissors: long open edges become calm curves; what is nearby comes along."""
    P = P.copy(); R = [r for r in rims(I) if np.linalg.norm(P[r] - P[np.roll(r, -1)], axis=1).sum() > .12]; move = np.zeros_like(P); at = []
    for r in R:
        q = P[r]; step = np.linalg.norm(q - np.roll(q, -1, 0), axis=1); L = step.sum(); n = max(48, int(L / .003)); s = np.concatenate([[0], np.cumsum(step)]); t = np.arange(n) / n * L; c = np.stack([np.interp(t, s, np.append(q[:, k], q[0, k])) for k in range(3)], 1)
        w = np.exp(-np.arange(-60, 61) ** 2 / (2 * (.012 / (L / n)) ** 2)); w /= w.sum(); m = len(w) // 2; c2 = np.stack([np.convolve(np.concatenate([np.tile(c[:, k], 5)]), w, 'same')[2 * n:3 * n] for k in range(3)], 1)
        # every point of the edge goes to the nearest place on the calm curve
        for i in r: d = np.linalg.norm(c2 - P[i], axis=1); move[i] = c2[d.argmin()] - P[i]
        at += list(r)
    if not at: return P
    k = KDTree(len(at)); [k.insert(P[i], j) for j, i in enumerate(at)]; k.balance(); lo, hi = P[at].min(0) - far, P[at].max(0) + far
    for i in np.where(((P > lo) & (P < hi)).all(1))[0]:
        hit = k.find_n(P[i], 6); d = hit[0][2]
        if d < far: w = np.array([1 / (h[2] + .001) for h in hit]); P[i] = P[i] + sum(w[j] * move[at[h[1]]] for j, h in enumerate(hit)) / w.sum() * (1 - d / far) ** 2
    return P
def lining(P, I, own, least=.12):
    """Hems have a thickness and an inside: two more rings behind every open edge."""
    N = normals(P, I); C = np.zeros_like(P); c = np.zeros(len(P)); mid = P[I].mean(1)
    for k in range(3): np.add.at(C, I[:, k], mid); np.add.at(c, I[:, k], 1)
    Q, O, J, n = [P], [own], [I], len(P)
    for r in rims(I):
        if np.linalg.norm(P[r] - P[np.roll(r, -1)], axis=1).sum() < least: continue
        r = np.array(r); m = len(r); k = np.arange(m); q = np.roll(k, -1); t = np.roll(P[r], -1, 0) - np.roll(P[r], 1, 0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9); d = C[r] / c[r][:, None] - P[r]; d -= (d * t).sum(1, keepdims=True) * t; d -= (d * N[r]).sum(1, keepdims=True) * N[r]; d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9); w = lambda v: sum(np.roll(v, j, 0) for j in range(-3, 4)) / 7; d, nn = w(d), w(N[r])
        rings = [r, n + k, n + m + k, n + 2 * m + k]; Q += [P[r] - nn * .0012 - d * .0010, P[r] - nn * .0032 + d * .0012, P[r] - nn * .0045 + d * .022]; O += [own[r]] * 3; n += 3 * m
        for a, b in zip(rings, rings[1:]): J += [np.stack([a[q], a[k], b[k]], 1), np.stack([a[q], b[k], b[q]], 1)]
    return np.concatenate(Q), np.concatenate(J), np.concatenate(O)
def light(P, I, tris):
    me = mesh('h', P, I); o = bpy.data.objects.new('h', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / len(I)); m.use_collapse_triangulate = True; bpy.context.view_layer.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); g = e.to_mesh(); Q = np.empty(len(g.vertices) * 3, 'f4'); g.vertices.foreach_get('co', Q); J = np.empty(len(g.polygons) * 3, 'i4'); g.polygons.foreach_get('vertices', J); e.to_mesh_clear(); bpy.data.objects.remove(o); Q = Q.reshape(-1, 3); return np.stack([Q[:, 0], Q[:, 2], -Q[:, 1]], 1).astype('f8'), J.reshape(-1, 3).astype('i8')
if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--') + 1:]; t0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); out = A[1]; os.makedirs(out, exist_ok=True)
    for name in A[0].split(','):
        p, pick, tris = G[name]; b = Body(p); m = pick(b); face = np.where(m[b.I].all(1))[0]; I = b.I[face]; first, I = weld(b.P, I); I, first = compact(I, first); P = b.P[first]; lab = pieces(len(P), I); ids, n = np.unique(lab[I[:, 0]], return_counts=True); big = ids[n > max(400, .004 * len(I))]; I = I[np.isin(lab[I[:, 0]], big)]; I, first = compact(I, first); P = b.P[first]
        P, I = holes(P, I, .17); r0 = [round(float(np.linalg.norm(P[r] - P[np.roll(r, -1)], axis=1).sum()), 2) for r in rims(I)]; P = trim(P, I); Q, J = light(P, I, tris); J, Q = compact(J, Q)
        near = KDTree(len(first)); [near.insert(b.P[f], i) for i, f in enumerate(first)]; near.balance(); M = normals(Q, J); own = np.array([first[min(near.find_n(q, 12), key=lambda h: h[2] + .02 * (1 - float(b.N[first[h[1]]] @ M[i])))[1]] for i, q in enumerate(Q)]); Q, J, own, patch = panels(Q, J, own, name) if name in ('tee', 'vest', 'hoodie', 'sleeve', 'cargo', 'boots', 'slim', 'dshoe') else (Q, J, own, np.zeros(len(Q))); outer = len(Q); Q, J, own = lining(Q, J, own); np.savez_compressed(f'{out}/{name}.npz', P=Q, I=J, own=own, face=face, outer=outer, patch=np.concatenate([patch, np.zeros(len(Q) - outer)]))
        print('CUT', name, 'high', len(I), 'light', len(J), 'points', len(Q), 'pieces', len(big), 'edges', sorted(r0)[-8:], '%.0fs' % (time.time() - t0))
