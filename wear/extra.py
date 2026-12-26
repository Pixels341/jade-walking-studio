# What no scan has: shirt collars, socks, and skin between a collar and the skin that is there.
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from dress import *
lin = lambda h: np.where((c := np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])) <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def grid(R, closed=True):
    """R: rows of rings (m, n, 3) -> points and triangles."""
    m, n, _ = R.shape; P = R.reshape(-1, 3); a = np.arange(m - 1)[:, None] * n + np.arange(n if closed else n - 1); b = np.arange(m - 1)[:, None] * n + (np.arange(n if closed else n - 1) + 1) % n; a, b = a.ravel(), b.ravel(); return P, np.concatenate([np.stack([a, b, a + n], 1), np.stack([b, b + n, a + n], 1)])
def neckring(b, q, n=96):
    """The edge of the neck opening of a shirt, as a calm ring that starts at the back."""
    I = q['I'][(q['I'] < q['outer']).all(1)]; best = max((r for r in rims(I) if q['P'][r][:, 1].mean() > BODY[b.p]['y'][6] and abs(q['P'][r][:, 0].mean()) < .03), key=len); R = q['P'][best]; c = R.mean(0); a = np.arctan2(R[:, 0] - c[0], R[:, 2] - c[2]); o = np.argsort(a); a, R = a[o], R[o]; t = -math.pi + (np.arange(n) + .5) / n * 2 * math.pi; f = np.stack([np.interp(t, np.concatenate([a - 2 * math.pi, a, a + 2 * math.pi]), np.tile(R[:, k], 3)) for k in range(3)], 1); w = np.exp(-np.arange(-5, 6) ** 2 / 8); w /= w.sum(); return t, sum(w[k + 5] * np.roll(f, k, 0) for k in range(-5, 6)), c
def surface(P, I):
    from mathutils.bvhtree import BVHTree
    return BVHTree.FromPolygons(P.tolist(), I.tolist())
def shoulder(tree, p, up=.10):
    """The height of the cloth below a point."""
    from mathutils import Vector
    h = tree.ray_cast(Vector((p[0], p[1] + up, p[2])), Vector((0, -1, 0)), .4); return h[0][1] if h[0] else None
def collar(b, q, kind, tall=1.):
    t, R, c = neckring(b, q); n = len(t); out = np.stack([np.sin(t), np.zeros(n), np.cos(t)], 1); ax = np.array([c[0], 0, c[2]]); rad = np.hypot(R[:, 0] - c[0], R[:, 2] - c[2]); dirs = np.stack([(R[:, 0] - c[0]) / rad, np.zeros(n), (R[:, 2] - c[2]) / rad], 1); tree = surface(q['P'], q['I'][(q['I'] < q['outer']).all(1)]); up = np.array([0, 1., 0]); front = np.cos(t); gap = np.abs(t)
    if kind == 'stand':
        h = .034 * tall / .45 * .45 * (1 - .22 * step((front - .6) / .4)); rows = [R + dirs * .001 - up * .006, R + up * .004 + dirs * .0015, R - dirs * (.002 + .10 * h[:, None]) + up * h[:, None] * .6, R - dirs * (.004 + .16 * h[:, None]) + up * h[:, None], R - dirs * (.0075 + .16 * h[:, None]) + up * h[:, None], R - dirs * (.0075 + .10 * h[:, None]) + up * h[:, None] * .5, R - dirs * .006 - up * .010]; P, I = grid(np.stack(rows)); return P, I, np.tile((R[:, 1])[None], (len(rows), 1)).ravel()
    # a turned-down collar: up at the neck, over, and down on the shoulders, with two points in front
    keepc = gap > .075; idx = np.where(keepc)[0]; order = np.concatenate([idx[t[idx] > 0], idx[t[idx] < 0]]); T, Rk, Dk = t[order], R[order], dirs[order]; s = step((np.cos(T) - .15) / .85); h = (.026 - .013 * s)[:, None]; fall = (.036 + .022 * s ** 2)[:, None]; wide = (.030 + .012 * s ** 1.5)[:, None]; side = np.stack([np.cos(T), 0 * T, -np.sin(T)], 1) * np.sign(T)[:, None]; tip = (np.exp(-((np.abs(T) - .075) / .22) ** 2))[:, None]
    base = [Rk - Dk * .002 - up * .012, Rk - Dk * .0035 + up * h * .5, Rk - Dk * .0035 + up * h * .95, Rk + Dk * .000 + up * h * 1.12, Rk + Dk * .0045 + up * h * 1.0]; end = Rk + Dk * wide + up * (h - fall) + side * tip * .010; rows = base + [base[-1] + (end - base[-1]) * f + Dk * .004 * math.sin(math.pi * f) for f in (.2, .4, .6, .8, 1.)]; G3 = np.stack(rows)
    for i in range(5, len(rows)):
        for j in range(len(T)):
            y = shoulder(tree, G3[i, j]); 
            if y is not None and G3[i, j, 1] < y + .0055: G3[i, j, 1] = y + .0055
        for _ in range(2): G3[i, 1:-1, 1] = (G3[i, :-2, 1] + 2 * G3[i, 1:-1, 1] + G3[i, 2:, 1]) / 4
    N = np.zeros_like(G3); outer = G3; inner = G3[5:][::-1] - np.array([0, .0022, 0]); G4 = np.concatenate([outer, inner]); P, I = grid(G4, False); return P, I, None
def band(b, q):
    """The knitted band around the neck of a T-shirt: from inside over the edge and a finger's breadth down on the cloth."""
    from mathutils import Vector
    t, R, c = neckring(b, q); g = np.exp(-np.arange(-4, 5) ** 2 / 6); g /= g.sum(); calm = lambda v: sum(g[k + 4] * np.roll(v, k, 0) for k in range(-4, 5)); R = calm(R); dirs = R - c; dirs[:, 1] = 0; dirs /= np.linalg.norm(dirs, axis=1)[:, None]; up = np.array([0, 1., 0]); tree = surface(q['P'], q['I'][(q['I'] < q['outer']).all(1)])
    def on(X):
        H = [tree.find_nearest(Vector(x)) for x in X]; L, N = np.array([h[0] for h in H]), np.array([h[1] for h in H]); return L, calm(N * np.where((N * (dirs + up * .6)).sum(1) < 0, -1, 1)[:, None])
    far, _ = on(R + (dirs * .6 - up * .8) * .030); way = calm(far - R); way /= np.linalg.norm(way, axis=1)[:, None]; rows = [R - dirs * .0050 - up * .013, R - dirs * .0048 - up * .003, R - dirs * .0036 + up * .0022, R - dirs * .0008 + up * .0040]
    for s, h in ((.004, .0034), (.009, .0030), (.0135, .0026), (.0155, .0008), (.0160, -.0020)): L, N = on(R + way * s); rows.append(calm(L + N * h))
    # the edge as it was goes: the band covers it
    k = KDTree(len(R)); [k.insert(x, i) for i, x in enumerate(R)]; k.balance(); r = np.hypot(R[:, 0] - c[0], R[:, 2] - c[2]); near = np.where((np.abs(q['P'] - c) < [.12, .10, .12]).all(1))[0]; bad = np.zeros(len(q['P']), bool); T = (q['I'] < q['outer']).all(1); N = normals(q['P'], q['I'][T]); down = np.zeros(len(bad))
    for v in near: x = q['P'][v]; _, i, d = k.find(x); bad[v] = d < .0085 or (np.hypot(x[0] - c[0], x[2] - c[2]) < r[i] + .0015 and abs(x[1] - R[i, 1]) < .035); down[v] = .0045 * step((.0165 - d) / .004) if v < q['outer'] else 0
    q['P'] = q['P'] - N * down[:, None]; f = ~bad[q['I']].all(1); q['I'] = q['I'][f]; q['uv'] = q['uv'][f]; P, I = grid(np.stack(rows)); return P, I, len(rows)
class Front:
    """The upper body seen from its middle: every place of it, a little above the cloth."""
    def __init__(s, b, q):
        s.t, s.R, s.c = neckring(b, q); s.tree = surface(q['P'], q['I'][(q['I'] < q['outer']).all(1)]); s.low = float(s.R[np.abs(s.t) < .2][:, 1].mean()); s.back = float(s.R[np.abs(s.t) > 2.9][:, 1].mean()); s.O = np.array([0, s.low - .075, s.c[2] - .005]); s.size = {'robin': .95, 'jade': 1.0, 'pixels': 1.02, 'd': 1.1}[b.p]
    def lay(s, X, lift):
        """X: roughly where, any shape. On the cloth, lifted by so much."""
        from mathutils import Vector
        sh = X.shape; X = X.reshape(-1, 3); D = X - s.O; far = np.linalg.norm(D, axis=1); D = D / far[:, None]; r = np.empty(len(X))
        for i, d in enumerate(D): h = s.tree.ray_cast(Vector(s.O + d * .42), Vector(-d), .42); r[i] = .42 - h[3] if h[0] else far[i]
        return (s.O + D * (r + np.broadcast_to(lift, sh[:-1]).ravel())[:, None]).reshape(sh)
    def side(s, x, y, back=False): return np.array([x, y, s.c[2] + (-.16 if back else .16)])
def calm_grid(G, n=3, ends=True):
    for _ in range(n): Z = G.copy(); Z[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4; H = Z.copy(); H[:, 1:-1] = (Z[:, :-2] + 2 * Z[:, 1:-1] + Z[:, 2:]) / 4; G = H
    return G
def outwards(P, I, O):
    N = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); return I[:, [0, 2, 1]] if (N * (P[I].mean(1) - O)).sum() < 0 else I
def patch(G, O, thick=.0016):
    """A piece of cloth (m, n, 3) with an upper and a lower side."""
    m, n, _ = G.shape; D = G - O; D /= np.linalg.norm(D, axis=-1, keepdims=True); L = G - D * thick; P, I = grid(G, False); I = outwards(P, I, O); P2, I2 = P.copy(), I[:, [0, 2, 1]] + len(P); k = np.arange(m * n).reshape(m, n); rim = np.concatenate([k[0], k[1:, -1], k[-1, -2::-1], k[-2:0, 0]]); a, b_ = rim, np.roll(rim, -1); E = np.concatenate([np.stack([a, b_, a + m * n], 1), np.stack([b_, b_ + m * n, a + m * n], 1)]); E = np.concatenate([E, E[:, [0, 2, 1]]]); return np.concatenate([P, L.reshape(-1, 3)]), np.concatenate([I, I2, E])
def blob(c, size, m=14, n=24):
    """A small rounded thing: a knot."""
    v = np.linspace(-1, 1, m)[:, None] * math.pi / 2; a = np.arange(n)[None] / n * 2 * math.pi; S = lambda x, p: np.sign(x) * np.abs(x) ** p; G = np.stack([S(np.cos(v), .6) * S(np.cos(a), .7) * size[0], np.sin(v) * np.ones_like(a) * size[1], S(np.cos(v), .6) * S(np.sin(a), .8) * size[2]], -1) + c; P, I = grid(G); return P, outwards(P, I, c)
def ribbon(f, way, wide, lift, n=30, m=17, cut=.0, folds=1.5, phase=0.):
    """A band of soft cloth along a path of (x, y) in front of the body."""
    t = np.linspace(0, 1, n); path = np.stack([np.interp(t, np.linspace(0, 1, len(way)), [q[i] for q in way]) for i in (0, 1)], 1); d = np.gradient(path, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; o = np.stack([d[:, 1], -d[:, 0]], 1) * -1; w = np.interp(t, np.linspace(0, 1, len(wide)), wide); u = np.linspace(-1, 1, m); X = path[:, None] + o[:, None] * (u[None] * w[:, None] / 2)[..., None]; X = X + (d[:, None] * (u[None] * cut * step((t - .6) / .4)[:, None])[..., None]); wave = .5 + .5 * np.cos(u[None] * math.pi * folds + phase + t[:, None] * .8); G = f.lay(np.stack([X[..., 0], X[..., 1], np.full(X.shape[:2], f.c[2] + .16)], -1), lift + .0050 * wave * np.minimum(1, t[:, None] * 5 + .25)); return calm_grid(G, 2), wave
def scarf(b, q, col, f=None, knot=.088, long_=.150):
    """The scarf below a sailor collar: a knot and two ends."""
    f = f or Front(b, q); z = f.size; y = f.low - knot * z; out = []; c = lin(col)
    for k in (1, -1): G, w = ribbon(f, [(k * .003, y + .004), (k * .016 * z, y - .05 * z), (k * .034 * z, y - long_ * z)], [.016 * z, .036 * z, .054 * z], .0050, cut=-k * .016, phase=k * .7); P, I = patch(G, f.O); out.append((P, I, np.concatenate([np.repeat(((.62 + .42 * w.ravel()))[:, None], 3, 1) * c, np.tile(c * .55, (w.size, 1))])))
    p = f.lay(f.side(0, y)[None], .010)[0]; P, I = blob(p, (.0135 * z, .0145 * z, .0085)); out.append((P, I, c * (.80 + .25 * np.cos((P[:, 0] - p[0]) * 420))[:, None])); return out
def bow(b, q, col, f=None):
    f = f or Front(b, q); z = f.size; y = f.low - .012 * z; c = lin(col); p = f.lay(f.side(0, y)[None], .0125)[0]; out = []; n = 28
    for k in (1, -1):
        u = np.linspace(0, 1, 26)[:, None]; a = np.arange(n)[None] / n * 2 * math.pi; high = (.0055 + .0150 * np.sin(math.pi * np.clip(u, 0, 1) ** .8 * .82)) * z; deep = .0035 + .0075 * np.sin(math.pi * u ** .9); end = np.sqrt(np.clip(1 - np.maximum(0, (u - .86) / .14) ** 2, 0, 1)) * .96 + .04; G = np.stack([k * (.004 + .050 * z * u) * np.ones_like(a), np.cos(a) * high * end - .006 * u ** 2, np.sin(a) * deep * end - .010 * u ** 2], -1) + p; P, I = grid(G); fold = .5 + .5 * np.cos(np.cos(a) * 5 + u * 2); out.append((P, outwards(P, I, p + [k * .027 * z, 0, -.004]), c * ((.66 + .40 * fold * np.clip(u * 3 + .2, 0, 1)) * np.ones_like(a)).ravel()[:, None]))
        G, w = ribbon(f, [(k * .003, y - .002), (k * .013 * z, y - .030 * z), (k * .024 * z, y - .070 * z)], [.012 * z, .017 * z, .020 * z], .0060, n=20, m=9, cut=k * .006, phase=k); P, I = patch(G, f.O); out.append((P, I, np.concatenate([np.repeat(((.66 + .36 * w.ravel()))[:, None], 3, 1) * c, np.tile(c * .55, (w.size, 1))])))
    P, I = blob(p, (.0072 * z, .0085 * z, .0078)); out.append((P, I, c * (.84 + .16 * np.cos((P[:, 0] - p[0]) * 700))[:, None])); return out
def sailor(b, q, col, stripe, f=None):
    """The collar of a sailor blouse: a square flap on the back, over the shoulders, and to a point on the chest."""
    f = f or Front(b, q); z = f.size; cz = f.c[2]; ring = lambda a: np.array([np.interp(a, f.t, f.R[:, i], period=2 * math.pi) for i in range(3)]) + np.array([math.sin(a), 0, math.cos(a)]) * .002; yb, yv = f.back - .150 * z, f.low - .088 * z; wide = .118 * z; top = f.back - .005; M = 58; half = []
    A = [(math.pi, (0, yb, cz - .16)), (2.36, (wide, yb, cz - .15)), (1.75, (wide * 1.04, top - .030, cz - .035)), (1.10, (wide * .93, f.low - .004, cz + .085)), (.62, (wide * .55, f.low - .052 * z, cz + .13)), (None, (.0100, yv - .012 * z, cz + .16))]; N = [30, 26, 22, 18, 26]; ins, outs = [], []
    for j in range(5):
        (a0, o0), (a1, o1) = A[j], A[j + 1]; t = np.linspace(0, 1, N[j], endpoint=j == 4)
        for x in t: outs.append(np.array(o0) * (1 - x) + np.array(o1) * x); ins.append(ring(a0 + (a1 - a0) * x) if a1 is not None else ring(a0) * (1 - x) + np.array([.0008, yv + .004, cz + .15]) * x)
    ins, outs = np.array(ins), np.array(outs); w = np.linspace(0, 1, M)[:, None, None]; X = ins[None] * (1 - w) + outs[None] * w; lift = (.0062 + .0024 * np.sin(math.pi * np.linspace(0, 1, M)))[:, None] * np.ones(len(ins)); G = f.lay(X, lift); keep_ = G[0].copy(); G = calm_grid(G, 6); G[0] = keep_ * .5 + G[0] * .5; G[:, 0, 0] = 0
    out = []; c, s_ = lin(col), lin(stripe)
    for k in (1, -1):
        H = G * [k, 1, 1]; edge = H[-1]; dense_ = np.concatenate([edge[i] + (edge[i + 1] - edge[i]) * np.linspace(0, 1, 6, endpoint=False)[:, None] for i in range(len(edge) - 1)] + [edge[-1:]]); T = KDTree(len(dense_)); [T.insert(x, i) for i, x in enumerate(dense_)]; T.balance(); d = np.array([T.find(x)[2] for x in H.reshape(-1, 3)]); C = np.tile(c, (len(d), 1)); 
        for a in (.0095, .0160): C = np.where((np.abs(d - a) < .0019)[:, None], s_, C)
        P, I = patch(H, f.O); out.append((P, I, np.concatenate([C, np.tile(c * .7, (len(C), 1))])))
    return out
def sock(b, Q, cols):
    """A knitted tube from inside the shoe to inside the trouser leg."""
    out = []; low = next(Q[g] for g in LEGS if g in Q); shoe = next(Q[g] for g in SHOES if g in Q); S = soles(b)
    for s in SIDES:
        k = 1 if s == 'Left' else -1; m = (low['P'][:, 0] * k > .02) & (low['P'][:, 1] < .30); L = low['P'][m]; hem = np.percentile(L[:, 1], 2); ring = L[(L[:, 1] > hem) & (L[:, 1] < hem + .03)]; top = (ring.max(0) + ring.min(0)) / 2; r1 = np.percentile(np.hypot(ring[:, 0] - top[0], ring[:, 2] - top[2]), 20); sh = shoe['P'][shoe['P'][:, 0] * k > 0]; e = sh[sh[:, 1] > np.percentile(sh[:, 1], 88)]; c = np.array([(e[:, 0].max() + e[:, 0].min()) / 2, 0, (e[:, 2].max() + e[:, 2].min()) / 2]); y1 = e[:, 1].max(); rows = []; n = 40; a = np.arange(n) / n * 2 * math.pi; rim = e[e[:, 1] > y1 - .03]; c = ankle(b, s) * [1, 0, 1]; ra = np.arctan2(rim[:, 0] - c[0], rim[:, 2] - c[2]); rr = np.hypot(rim[:, 0] - c[0], rim[:, 2] - c[2]); lim = np.array([min([x for x, z in zip(rr, np.abs((ra - q + math.pi) % (2 * math.pi) - math.pi)) if z < .35], default=.05) for q in (a + math.pi) % (2 * math.pi) - math.pi]) - .006; lim = np.clip((np.roll(lim, 1) + lim + np.roll(lim, -1)) / 3, .012, .044); H = np.linspace(y1 - .045, hem + .055, 14)
        for i, y in enumerate(H): f = step((y - (y1 - .02)) / max(.02, hem + .02 - y1 + .02)); q = c * (1 - f) + top * f; r = (lim + (min(r1 - .007, .043) - lim) * f) * (1 + .010 * np.cos(i * 2.6)); rows.append(np.stack([q[0] + np.sin(a) * r, np.full(n, y), q[2] + np.cos(a) * r], 1))
        P, I = grid(np.stack(rows)); C = np.tile(lin(cols[0]), (len(P), 1)); y = P[:, 1]; mid = (hem + y1) / 2 + .004; band = (np.abs(np.abs(y - mid) - .0045) < .0035); C[band] = lin(cols[1]); out.append((P, I, C))
    return out
def same_cloth(q, donor_P, u, v):
    """Places in the picture of the shirt for a flat piece of the same cloth: from the middle of the back. u, v in meters."""
    T = q['I'][(q['I'] < q['outer']).all(1)]; m = donor_P[T].mean(1); k = (np.abs(m[:, 0]) < .13) & (m[:, 1] > 1.22) & (m[:, 1] < 1.46) & (m[:, 2] < -.05); X = donor_P[T[k]].reshape(-1, 3); Y = q['uv'][(q['I'] < q['outer']).all(1)][k].reshape(-1, 2); A = np.stack([np.ones(len(X)), X[:, 0], X[:, 1]], 1); M = np.linalg.lstsq(A, Y, rcond=None)[0]; r = np.linalg.norm(A @ M - Y, axis=1); ok = r < np.percentile(r, 70); M = np.linalg.lstsq(A[ok], Y[ok], rcond=None)[0]
    f = (u + .11) % .44; f = np.where(f > .22, .44 - f, f) - .11; return np.stack([np.ones(len(u)), f, 1.34 + np.clip(v, -.10, .10)], 1) @ M
def throat(b, k, top, flare=.052):
    """Skin that goes on below the neck, where their own clothes had covered it. k: which of their own points stay. It ends just inside the neckline of the piece on top."""
    if b.p == 'jade': return nape(b, top, flare)
    y0 = NECK[b.p]; skin = k & (np.hypot(b.P[:, 0], b.P[:, 2] - b.at['Neck'][2]) < .12) & (b.C @ np.array([.3, .55, .15]) > .35); n = 72; T = -math.pi + (np.arange(n) + .5) / n * 2 * math.pi; H = y0 + np.arange(0, 16) * .005; cz = float(np.median(b.P[skin & (b.P[:, 1] > y0) & (b.P[:, 1] < y0 + .05)][:, 2])); R, C = np.zeros((len(H), n)), np.zeros((len(H), n, 3)); a = np.arctan2(b.P[:, 0], b.P[:, 2] - cz); r = np.hypot(b.P[:, 0], b.P[:, 2] - cz); i = ((a + math.pi) / (2 * math.pi) * n).astype(int) % n; j = np.floor((b.P[:, 1] - y0) / .005).astype(int)
    for h in range(len(H)):
        for t in range(n): m = skin & (i == t) & (j == h); R[h, t] = np.median(r[m]) if m.sum() > 1 else 0; C[h, t] = np.median(b.C[m], 0) if m.sum() > 1 else 0
    ok = R > 0; bad = np.where(scar(b))[0]; from_ = np.zeros(n, int); np.maximum.at(from_, i[bad], np.clip(j[bad] + 1, 0, len(H) - 1)); from_ = np.maximum.reduce([np.roll(from_, q) for q in (-1, 0, 1)]); low = np.array([next((h for h in range(from_[t], len(H)) if ok[h, t]), -1) for t in range(n)]); good = np.where(low >= 0)[0]; ring = lambda f: np.interp(np.arange(n), good, [f(low[t], t) for t in good], period=n); g = np.exp(-np.arange(-6, 7) ** 2 / 12); g /= g.sum(); calm = lambda v: sum(g[q + 6] * np.roll(v, q, 0) for q in range(-6, 7)); r0 = calm(ring(lambda h, t: R[h, t])); y1 = calm(ring(lambda h, t: H[h] + .0025)); col = np.stack([calm(ring(lambda h, t: C[h, t, q])) for q in range(3)], 1); rows, tone = [], []
    bright = skin & (b.P[:, 1] < y0 + .06); L = b.C[bright] @ np.array([.3, .55, .15]); col = col * .3 + .7 * np.median(b.C[bright][L > np.percentile(L, 45)], 0)
    from mathutils import Vector
    tree = surface(top['P'], top['I'][(top['I'] < top['outer']).all(1)]); D = np.stack([np.sin(T), 0 * T, np.cos(T)], 1)
    def wall(t, y, far=.16): h = tree.ray_cast(Vector((0, y, cz)), Vector(D[t]), far); return h[3] if h[0] else None
    edge, wide = np.zeros(n), np.zeros(n)   # where the neckline runs, seen from the middle of the neck
    for t in range(n):
        y = y1[t] + .03
        while y > y1[t] - .12 and wall(t, y) is None: y -= .002
        edge[t] = y; hit = wall(t, y - .003); wide[t] = hit if hit is not None else .10
    least = lambda v: np.minimum.reduce([np.roll(v, q) for q in (-2, -1, 0, 1, 2)]); low_edge = least(edge); edge = calm(edge); wide = calm(least(wide)); end = calm(np.minimum(low_edge, y1)) - .022; mouth = np.minimum(wide - .0105, r0 + flare)
    def there(d):   # how wide their own neck is a little higher up
        h = np.clip(np.floor((y1 + d - y0) / .005).astype(int), 0, len(H) - 1); v = np.array([next((R[k, t] for k in (h[t], h[t] - 1, h[t] + 1) if 0 <= k < len(H) and ok[k, t]), 0) for t in range(n)]); return calm(least(np.where(v > 0, np.minimum(v, r0), r0)))
    if flare < .01:   # inside a hood the lining makes room for the neck
        Q = top['P']; m = (Q[:, 1] > y1.min() - .075) & (Q[:, 1] < y1.max() + .05) & (np.hypot(Q[:, 0], Q[:, 2] - cz) < .12); X = Q[m]; a2 = np.arctan2(X[:, 0], X[:, 2] - cz); r2 = np.hypot(X[:, 0], X[:, 2] - cz); want = np.interp(a2, T, r0, period=2 * math.pi) + .0045; f = step((X[:, 1] - y1.min() + .075) / .02); g2 = 1 + (np.maximum(1, want / np.maximum(r2, .02)) - 1) * f; top['P'] = Q.copy(); top['P'][m] = np.stack([X[:, 0] * g2, X[:, 1], cz + (X[:, 2] - cz) * g2], 1)
    light = {'d': 1.26, 'pixels': 1.24}.get(b.p, 1.); col = np.clip(np.clip(col, 0, 1) ** 2.2 * light, 0, 1); follow = [0, 0, 0]
    for d, inside in ((.022, .0050), (.012, .0030), (.004, .0016)): r = np.minimum(there(d), r0) - inside; rows.append(np.stack([np.sin(T) * r, y1 + d, cz + np.cos(T) * r], 1)); tone.append(col)
    for w in np.linspace(.06, 1, 10):
        y = y1 + (end - y1) * w; q = np.clip((y1 - y) / np.maximum(y1 - edge, .012), 0, 1); r = r0 - .0012 + (mouth - r0 + .0012) * q ** 1.3
        for t in range(n):
            hit = wall(t, y[t])
            if hit is not None: r[t] = min(r[t], hit - .0105)
        
        r = calm(least(least(r))) if flare > .01 else r0 - .0012; rows.append(np.stack([np.sin(T) * r, y, cz + np.cos(T) * r], 1)); tone.append(col * (1 - .06 * w)); follow.append(float(step(w / .8)))
    P, I = grid(np.stack(rows)); return P, I[:, [0, 2, 1]] if (np.cross(P[I[0, 1]] - P[I[0, 0]], P[I[0, 2]] - P[I[0, 0]]) @ (P[I[0, 0]] - [0, P[I[0, 0], 1], cz])) < 0 else I, np.concatenate(tone), np.repeat(follow, n), (T, r0, cz)
def nape(b, top, flare=.052):
    """Jade came in a high collar with nothing below: a whole neck, from inside the head down to just inside the neckline."""
    from mathutils import Vector
    from sew import tone, noise3
    m = (b.P[:, 1] > 1.632) & (b.P[:, 1] < 1.655) & (b.P[:, 2] < -.055) & (np.abs(b.P[:, 0]) < .1) & (warm(b.C) > .08) & (lum(b.C) > .35); X = b.P[m][:, [0, 2]]; M = np.linalg.lstsq(np.concatenate([2 * X, np.ones((len(X), 1))], 1), (X ** 2).sum(1), rcond=None)[0]; mid = M[:2]; R0 = math.sqrt(M[2] + (mid ** 2).sum()); print('NAPE', mid.round(4), round(R0, 4), m.sum()); R0 = float(np.clip(R0, .050, .062))
    n = 72; T = -math.pi + (np.arange(n) + .5) / n * 2 * math.pi; D = np.stack([np.sin(T), 0 * T, np.cos(T)], 1); low = np.array([b.at['Neck'][0], b.at['Neck'][2] - .004]); y1 = 1.640; tree = surface(top['P'], top['I'][(top['I'] < top['outer']).all(1)]); calm = lambda v: sum(math.exp(-q * q / 8) * np.roll(v, q, 0) for q in range(-5, 6)) / sum(math.exp(-q * q / 8) for q in range(-5, 6)); least = lambda v: np.minimum.reduce([np.roll(v, q) for q in (-2, -1, 0, 1, 2)]); centre = lambda y: low + (mid - low) * step((y - 1.505) / .135)
    # where their own skin ends, and how far out it is there: the new neck begins just below it
    own = np.where((b.P[:, 1] > 1.600) & (b.P[:, 1] < 1.668) & (warm(b.C) > .06) & (lum(b.C) > .33) & (np.hypot(b.P[:, 0] - mid[0], b.P[:, 2] - mid[1]) < .085) & (np.hypot(b.P[:, 0] - mid[0], b.P[:, 2] - mid[1]) > .034))[0]; X3 = b.P[own]; oa = np.arctan2(X3[:, 0] - mid[0], X3[:, 2] - mid[1]); orr = np.hypot(X3[:, 0] - mid[0], X3[:, 2] - mid[1]); near_ = [np.abs(np.angle(np.exp(1j * (oa - q)))) < .11 for q in T]; back = np.cos(T) < .35; ro = np.array([np.percentile(orr[k], 12) if k.sum() > 4 else R0 for k in near_]); ro = np.where(back, np.minimum(ro, R0 + .004), R0); ro = calm(least(ro)) - .0016
    def wall(t, y, far=.16): c = centre(y); h = tree.ray_cast(Vector((c[0], y, c[1])), Vector(D[t]), far); return h[3] if h[0] else None
    edge, wide = np.zeros(n), np.zeros(n)
    for t in range(n):
        y = y1 + .01
        while y > y1 - .19 and wall(t, y) is None: y -= .002
        edge[t] = y; hit = wall(t, y - .003); wide[t] = hit if hit is not None else .10
    lowest = least(edge); edge = calm(edge); wide = calm(least(wide)); end = calm(lowest) - .022; mouth = np.minimum(wide - .0105, R0 + flare); front = np.clip(np.cos(T), 0, 1); rows, tint, follow = [], [], []; base = tone(b) * [.97, 1.03, .96]; shape = lambda y: (R0 - .0022) * (1 - .10 * np.exp(-((y - 1.585) / .035) ** 2)) * (1 + .10 * front ** 2 - .05 * np.abs(np.sin(T)) ** 2) + .0030 * np.exp(-((y - 1.590) / .012) ** 2) * np.exp(-(T / .22) ** 2)
    for d in (.030, .018, .006): y = np.full(n, y1 + d); c = centre(y1 + d); r = np.where(back, np.minimum(shape(y), ro), shape(y)); r = calm(r) - .004 * (d > .02) - .012 * front * (d > .01); rows.append(np.stack([c[0] + D[:, 0] * r, y, c[1] + D[:, 2] * r], 1)); follow.append(0.); tint.append(1.)
    for w in np.linspace(.03, 1, 18):
        y = y1 + (end - y1) * w; r0 = shape(y); r0 = np.where(back, np.minimum(r0, ro + .20 * np.maximum(0, 1.606 - y)), r0); r0 = calm(r0); q = np.clip((y1 - .045 - y) / np.maximum(y1 - .045 - edge, .012), 0, 1); r = r0 + (np.maximum(mouth, r0) - r0) * q ** 1.6 if flare > .01 else r0; c = np.stack([centre(v) for v in y])
        for t in range(n):
            h = tree.ray_cast(Vector((c[t, 0], y[t], c[t, 1])), Vector(D[t]), .16)
            if h[0]: r[t] = min(r[t], h[3] - .0105)
        r = calm(least(r)); bone = .0035 * np.exp(-((np.abs(T) - .42) / .16) ** 2) * step((w - .55) / .3); r = r + bone * (r + bone < mouth); rows.append(np.stack([c[:, 0] + D[:, 0] * r, y, c[:, 1] + D[:, 2] * r], 1)); tint.append(1 - .05 * w); follow.append(float(step((w - .15) / .8)))
    P, I = grid(np.stack(rows)); f = np.cross(P[I[0, 1]] - P[I[0, 0]], P[I[0, 2]] - P[I[0, 0]]) @ (P[I[0, 0]] - [mid[0], P[I[0, 0], 1], mid[1]]); C = np.tile(base, (len(P), 1)) * np.repeat(tint, n)[:, None] * (1 + .08 * (noise3(P, 45, 8) - .5))[:, None]; return P, I[:, [0, 2, 1]] if f < 0 else I, np.clip(C, 0, 1), np.repeat(follow, n), (T, np.full(n, R0), mid[1])
def sew(top, P, I, m, donor, ridge, low):
    """Rows of rings become part of the shirt, in its own cloth."""
    rows = P.reshape(m, -1, 3); w = rows.shape[1]; F = I[(I >= 5 * w).all(1) & (I < 7 * w).all(1)]; N = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); out = P[F].mean(1) - P.mean(0); out[:, 1] = 0; out /= np.linalg.norm(out, axis=1)[:, None]; out[:, 1] = .6
    if (N * out).sum() < 0: I = I[:, [0, 2, 1]]
    along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(rows[ridge], axis=0), axis=1))]); across = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(rows[:, w // 2], axis=0), axis=1))]); uv = same_cloth(top, donor, np.tile(along - along[-1] / 2, m), np.repeat(across - low, w)); n0 = len(top['P']); near = KDTree(len(top['P'])); [near.insert(x, i) for i, x in enumerate(top['P'])]; near.balance(); top['own'] = np.concatenate([top['own'], top['own'][[near.find(x)[1] for x in P]]]); top['P'] = np.concatenate([top['P'], P]); top['I'] = np.concatenate([top['I'], I + n0]); top['uv'] = np.concatenate([top['uv'], uv[I]])
def more(b, Q, s, folder=None):
    """Adds the collar to the shirt itself; gives back what has colours of its own."""
    out = []; g = next((g for g in ('vest', 'tee') if g in Q), None); top = Q.get(g)
    if b.p != 'jade' or b.neck: P, I, C, f, ring = throat(b, keep(b, chest=high(b, Q, s)) if b.p != 'jade' else None, Q.get('hoodie') or top or Q['sleeve'], .006 if 'hoodie' in Q else .052); out.append(dict(name='skin', P=P, I=I, C=C, rough=.62, along=f))
    kind = (s.get('collar') or [''])[0]; tie = s.get('tie')
    if top and s.get('rolled'): import carry; out += [dict(name='collar', P=P, I=I, C=np.clip(C, 0, 1), rough=.9) for P, I, C in carry.cuffs(b, top, s['rolled'])]
    if top and s.get('bag'): import carry; out += carry.bag(b, top, Front(b, top), Q.get('skirt'), s['bag'])
    if top and (kind == 'sailor' or tie):
        f = Front(b, top)
        for P, I, C in sailor(b, top, s['collar'][1], s['collar'][2], f) if kind == 'sailor' else []: out.append(dict(name='collar', P=P, I=I, C=np.clip(C, 0, 1), rough=.86))
        for P, I, C in (__import__('carry').necktie(b, top, tie[1:], f, Q['skirt']['info']['y1'] + .012) if tie and tie[0] == 'necktie' else {'scarf': scarf, 'bow': bow}[tie[0]](b, top, tie[1], f) if tie else []): out.append(dict(name='tie', P=P, I=I, C=np.clip(C, 0, 1), rough=.86))
    if kind and kind != 'sailor' and top:
        k = s['collar']; P, I, _ = collar(b, top, k[0])
        if k[0] == 'stand' and (b.p != 'jade' or b.neck):   # it goes around the neck, not through it
            T, r0, cz = ring; W = P.reshape(7, -1, 3); a = np.arctan2(W[0, :, 0], W[0, :, 2] - cz); r = np.hypot(W[..., 0], W[..., 2] - cz)[2:].min(0); more_ = np.maximum(0, np.interp(a, T, r0, period=2 * math.pi) + .003 - r); g = np.exp(-np.arange(-4, 5) ** 2 / 8); g /= g.sum(); more_ = np.maximum(more_, sum(g[q + 4] * np.roll(more_, q) for q in range(-4, 5))); P = (W + np.stack([np.sin(a), 0 * a, np.cos(a)], 1) * more_[:, None]).reshape(-1, 3)
        if k[1].startswith('#'):
            w_ = len(P) // (7 if k[0] == 'stand' else 15); F = I[(I >= (4 if k[0] == 'stand' else 5) * w_).all(1) & (I < (6 if k[0] == 'stand' else 7) * w_).all(1)]; N = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); o_ = P[F].mean(1) - P.mean(0); o_[:, 1] = .3 * np.linalg.norm(o_[:, [0, 2]], axis=1); I = I[:, [0, 2, 1]] if (N * o_).sum() < 0 else I
            out.append(dict(name='collar', P=P, I=I, C=np.tile(lin(k[1]), (len(P), 1)), rough=k[2] if len(k) > 2 else .9))
        else:
            sew(top, P, I, 15, baked(folder, g)['P'], 4, .04)
    elif top: P, I, m = band(b, top); sew(top, P, I, m, baked(folder, g)['P'], 3, .02)
    if s.get('socks') and 'jeans' not in Q and any(g in Q and 'short' not in Q[g] for g in LEGS):
        for i, (P, I, C) in enumerate(sock(b, Q, s['socks'])): out.append(dict(name='sock', P=P, I=I, C=C, rough=.95))
    return out
