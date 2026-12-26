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
def sew(top, P, I, m, donor, ridge, low):
    """Rows of rings become part of the shirt, in its own cloth."""
    rows = P.reshape(m, -1, 3); w = rows.shape[1]; F = I[(I >= 5 * w).all(1) & (I < 7 * w).all(1)]; N = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); out = P[F].mean(1) - P.mean(0); out[:, 1] = 0; out /= np.linalg.norm(out, axis=1)[:, None]; out[:, 1] = .6
    if (N * out).sum() < 0: I = I[:, [0, 2, 1]]
    along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(rows[ridge], axis=0), axis=1))]); across = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(rows[:, w // 2], axis=0), axis=1))]); uv = same_cloth(top, donor, np.tile(along - along[-1] / 2, m), np.repeat(across - low, w)); n0 = len(top['P']); near = KDTree(len(top['P'])); [near.insert(x, i) for i, x in enumerate(top['P'])]; near.balance(); top['own'] = np.concatenate([top['own'], top['own'][[near.find(x)[1] for x in P]]]); top['P'] = np.concatenate([top['P'], P]); top['I'] = np.concatenate([top['I'], I + n0]); top['uv'] = np.concatenate([top['uv'], uv[I]])
def more(b, Q, s, folder=None):
    """Adds the collar to the shirt itself; gives back what has colours of its own."""
    out = []; g = next((g for g in ('vest', 'tee') if g in Q), None); top = Q.get(g)
    if b.p != 'jade': P, I, C, f, ring = throat(b, keep(b, chest=high(b, Q, s)), Q.get('hoodie') or top or Q['sleeve'], .006 if 'hoodie' in Q else .052); out.append(dict(name='skin', P=P, I=I, C=C, rough=.62, along=f))
    if s.get('collar') and top:
        k = s['collar']; P, I, _ = collar(b, top, k[0])
        if k[0] == 'stand' and b.p != 'jade':   # it goes around the neck, not through it
            T, r0, cz = ring; W = P.reshape(7, -1, 3); a = np.arctan2(W[0, :, 0], W[0, :, 2] - cz); r = np.hypot(W[..., 0], W[..., 2] - cz)[2:].min(0); more_ = np.maximum(0, np.interp(a, T, r0, period=2 * math.pi) + .003 - r); g = np.exp(-np.arange(-4, 5) ** 2 / 8); g /= g.sum(); more_ = np.maximum(more_, sum(g[q + 4] * np.roll(more_, q) for q in range(-4, 5))); P = (W + np.stack([np.sin(a), 0 * a, np.cos(a)], 1) * more_[:, None]).reshape(-1, 3)
        if k[1].startswith('#'): out.append(dict(name='collar', P=P, I=I, C=np.tile(lin(k[1]), (len(P), 1)), rough=k[2] if len(k) > 2 else .9))
        else:
            sew(top, P, I, 15, baked(folder, g)['P'], 4, .04)
    elif top: P, I, m = band(b, top); sew(top, P, I, m, baked(folder, g)['P'], 3, .02)
    if s.get('socks') and 'jeans' not in Q:
        for i, (P, I, C) in enumerate(sock(b, Q, s['socks'])): out.append(dict(name=f'sock{i}', P=P, I=I, C=C, rough=.95))
    return out
