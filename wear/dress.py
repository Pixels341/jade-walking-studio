# Puts whole outfits together: fits every piece, lays them over each other, adds collars and socks, and says what stays of the person below.
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from body import *
from cut import *
from fit import *
from skin import keep, scar, high, NECK
step = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
SHOES = ('dshoe', 'sneak', 'boots'); TOPS = ('tee', 'vest', 'hoodie'); LEGS = ('slim', 'jeans', 'cargo')
BAKED = {}
def baked(folder, g):
    if g not in BAKED: d = np.load(f'{folder}/{g}.npz'); BAKED[g] = {k: d[k] for k in ('P', 'I', 'ownv', 'uv', 'outer', 'scale')}
    return BAKED[g]
def hang(P, drop, T, top=.165, hem=1.137):
    """The same shirt, cut longer: below the ribs it reaches farther down and is as wide as the body is there."""
    y = P[:, 1]; s = step((hem + top - y) / top); Y = y - drop * s; g = lambda k, h: np.interp(h, T['y'], T[k]) / 100; k = np.where(s > 0, (np.maximum(g('w', Y), g('w', y)) + .010) / (g('w', y) + .004), 1); f = np.where(s > 0, (np.maximum(g('f', Y), g('f', y)) + .012) / (g('f', y) + .004), 1); b = np.where(s > 0, (np.maximum(g('b', Y), g('b', y)) + .012) / (g('b', y) + .004), 1); k, f, b = (1 + (x - 1) * step(s * 1.6) for x in (k, f, b)); return np.stack([P[:, 0] * k, Y, P[:, 2] * np.where(P[:, 2] > 0, f, b)], 1)
class Around:
    """How far something reaches out around the trunk, for every direction and height."""
    N = 96; DY = .01
    def __init__(s, b): s.y = np.array(BODY[b.p]['y']); s.c = (np.array(BODY[b.p]['f']) - np.array(BODY[b.p]['b'])) / 200
    def polar(s, P): z = P[:, 2] - np.interp(P[:, 1], s.y, s.c); return np.arctan2(P[:, 0], z), np.hypot(P[:, 0], z)
    def bins(s, P, y0): a, r = s.polar(P); return ((a + math.pi) / (2 * math.pi) * s.N).astype(int) % s.N, ((P[:, 1] - y0) / s.DY).astype(int), r
def over(b, top, low, gap=.006, most=.035):
    """The upper piece lies over the lower one."""
    A = Around(b); y0 = top[:, 1].min() - .02; n = int(.40 / A.DY); far = np.zeros((A.N, n)); i, j, r = A.bins(low, y0); m = (j >= 0) & (j < n) & (np.abs(low[:, 0]) < .27); np.maximum.at(far, (i[m], j[m]), r[m]); near = np.full((A.N, n), 9.); i2, j2, r2 = A.bins(top, y0); m2 = (j2 >= 0) & (j2 < n); np.minimum.at(near, (i2[m2], j2[m2]), r2[m2])
    far = np.maximum(far, np.maximum(np.roll(far, 1, 0), np.roll(far, -1, 0))); up, dn = np.zeros_like(far), np.zeros_like(far); up[:, 1:] = far[:, :-1]; dn[:, :-1] = far[:, 1:]; far = np.maximum(far, np.maximum(up, dn))
    d = np.where((near < 5) & (far > 0), np.clip(far + gap - near, 0, most), 0); 
    for _ in range(3): d = np.maximum(d, (np.roll(d, 1, 0) + d + np.roll(d, -1, 0)) / 3)
    for k in range(1, n): d[:, k] = np.maximum(d[:, k], d[:, k - 1] * .90)
    for k in range(n - 2, -1, -1): d[:, k] = np.maximum(d[:, k], d[:, k + 1] * .8)
    w = np.exp(-np.arange(-4, 5) ** 2 / 6); w /= w.sum(); d = sum(w[q + 4] * np.roll(d, q, 0) for q in range(-4, 5)); a, r = A.polar(top); u = (a + math.pi) / (2 * math.pi) * A.N - .5; v = np.clip((top[:, 1] - y0) / A.DY - .5, 0, n - 1.001); i0 = np.floor(u).astype(int); fu = u - i0; j0 = v.astype(int); fv = v - j0; g = lambda i, j: d[i % A.N, j]; e = (g(i0, j0) * (1 - fu) + g(i0 + 1, j0) * fu) * (1 - fv) + (g(i0, j0 + 1) * (1 - fu) + g(i0 + 1, j0 + 1) * fu) * fv; e = np.where(top[:, 1] < y0 + n * A.DY, e, 0); c = np.interp(top[:, 1], A.y, A.c); k = 1 + e / np.maximum(r, .02); return np.stack([top[:, 0] * k, top[:, 1], c + (top[:, 2] - c) * k], 1)
def hemline(b, P, I, trunk):
    """The height of the lower edge around the body."""
    A = Around(b); a, r = A.polar(P); i = ((a + math.pi) / (2 * math.pi) * A.N).astype(int) % A.N; h = np.full(A.N, 9.); m = trunk & (P[:, 1] < BODY[b.p]['y'][4]); np.minimum.at(h, i[m], P[m, 1]); h = np.where(h > 5, np.median(h[h < 5]), h); return A, np.stack([np.roll(h, k) for k in range(-3, 4)]).mean(0)
def hems(g, d):
    """The rings of points at the open edges, and which inner points belong to them (cut.py lining)."""
    if 'rings' not in d:
        I = d['I'][(d['I'] < d['outer']).all(1)]; d['rings'] = [np.array(r) for r in rims(I) if np.linalg.norm(d['P'][r] - d['P'][np.roll(r, -1)], axis=1).sum() >= .12]; assert int(d['outer']) + 3 * sum(map(len, d['rings'])) == len(d['P']), g
    return d['rings']
def finish(q, d, soft=6, reach=.022):
    """Calm edges, and the inside of the hems made anew for the cloth as it lies now."""
    n = q['outer']; P = q['P']; I = d['I'][(d['I'] < n).all(1)]; R = hems(q['name'], d); near = KDTree(sum(map(len, R))); D = []; c = 0
    for r in R:
        m = min(soft * 3, len(r) // 2 - 1); w = np.exp(-np.arange(-m, m + 1) ** 2 / (2 * soft ** 2)); w /= w.sum(); s = sum(w[k + m] * np.roll(P[r], k, 0) for k in range(-m, m + 1)); D.append(s - P[r])
        for p in P[r]: near.insert(p, c); c += 1
    near.balance(); D = np.concatenate(D); O = P[:n]; hit = [near.find(p) for p in O]; j = np.array([h[1] for h in hit]); f = step(1 - np.array([h[2] for h in hit]) / reach); O = O + D[j] * f[:, None]; out = [O]; at = np.repeat(np.arange(len(R)), [len(r) for r in R])[j]; dist = np.array([h[2] for h in hit])
    for i, r in enumerate(R):   # into the piece: where the cloth near this edge lies; out of it: away from the middle of the opening
        ring = O[r]; m = (at == i) & (dist > .012) & (dist < .06); c = ring.mean(0); A = np.linalg.svd(ring - c)[2][2]; A *= np.sign((O[m].mean(0) - c) @ A) if m.any() else 1; t = np.roll(ring, -2, 0) - np.roll(ring, 2, 0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9); nn = ring - c; nn = nn - (nn @ A)[:, None] * A; nn -= (nn * t).sum(1, keepdims=True) * t; nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); w = lambda v: sum(np.roll(v, k, 0) for k in range(-6, 7)) / 13; nn = w(nn); out += [ring - nn * .0014 - A * .0004, ring - nn * .0034 + A * .0016, ring - nn * .0050 + A * .022]
    q['P'] = np.concatenate(out); return q
def piece(b, g, folder, opt, bodies):
    d = baked(folder, g); p = G[g][0]; a = bodies.get(p) or bodies.setdefault(p, Body(p, False)); P, I, own = d['P'].copy(), d['I'], d['ownv']; b2 = b
    if g in SHOES: out = shoes_at(P, a, b, opt)
    else:
        if g in ('tee', 'vest'): ta, _ = tables(p, p); P = hang(P, opt.get('drop', .065), ta)
        out = place(P, d['P'], I, own, a, b, g, opt)
    return dict(P=out, I=I.copy(), own=own, a=a, uv=d['uv'], name=g, outer=int(d['outer']), scale=float(d['scale']))
def shoes_at(P, a, b, opt):
    if a.p == b.p: return P
    A, B = soles(a), soles(b); Q = P.copy()
    for s in SIDES: m = P[:, 0] * (1 if s == 'Left' else -1) > 0; c, v, L, w, y = A[s]; c2, v2, L2, w2, y2 = B[s]; k = L2 / L * opt.get('size', 1); q = P[m][:, [0, 2]] - c; f, r = q @ v * k, q @ np.array([v[1], -v[0]]) * k; h = c2[None] + f[:, None] * v2 + r[:, None] * np.array([v2[1], -v2[0]]); Q[m] = np.stack([h[:, 0], (P[m][:, 1] - y) * k + y2, h[:, 1]], 1)
    return Q
EASE = {'hoodie': .020, 'sleeve': .012, 'jeans': .010, 'cargo': .016}
def place(P, rest, I, own, a, b, g, opt):
    e = opt.get('ease', EASE.get(g, .004)); S = shares(a, own, rest, I)
    if a.p == b.p and not opt.get('wide'): out = P.copy()
    else:
        A, B = BODY[a.p], BODY[b.p]; ta, tb = tables(a.p, b.p); wide = opt.get('wide', 1); out = trunk(P, ta, tb, e) * S[:, :1]
        for s in SIDES:
            X = [a.at[s + 'Arm'], a.at[s + 'ForeArm'], a.at[s + 'Hand']]; Y = [b.at[s + 'Arm'], b.at[s + 'ForeArm'], b.at[s + 'Hand']]; r, q = A['arm'], np.array(B['arm']) * wide; f = lambda n: S[:, [NAMES.index(s + n)]]
            out = out + rod(P, X[0], X[1], Y[0], Y[1], r[:2], q[:2], e) * f('Upper') + rod(P, X[1], X[2], Y[1], Y[2], r[2:], q[2:], e) * (f('Fore') + f('Hand'))
            X = [a.at[s + 'UpLeg'], a.at[s + 'Leg'], ankle(a, s)]; Y = [b.at[s + 'UpLeg'], b.at[s + 'Leg'], ankle(b, s)]; r, q = A['leg'], np.array(B['leg']) * wide; out = out + rod(P, X[0], X[1], Y[0], Y[1], [r[0], r[2]], [q[0], q[2]], e) * f('Thigh') + rod(P, X[1], X[2], Y[1], Y[2], [r[3], r[4]], [q[3], q[4]], e) * f('Shin')
        out = out / S.sum(1, keepdims=True)
    if g == 'sleeve':   # thinner at the top, where it disappears in the shirt
        for s in SIDES: u, v = b.at[s + 'Arm'], b.at[s + 'ForeArm']; m = out[:, 0] * (1 if s == 'Left' else -1) > 0; L = v - u; t = (out[m] - u) @ L / (L @ L); c = u + t[:, None] * L; tp = opt.get('top', .90 if opt.get('set') else .80); k = tp + (opt.get('low', .95 if opt.get('set') else .92) - tp) * step((t - .30) / .55); q = out[m]; n = t < 1.15; q[n] = c[n] + (q[n] - c[n]) * k[n][:, None]; end = t >= 1.15; k2 = opt.get('low', .92); w = b.at[s + 'Hand'] - v; t2 = (q[end] - v) @ w / (w @ w); c2 = v + t2[:, None] * w; q[end] = c2 + (q[end] - c2) * k2; out[m] = q
    if g in ('tee', 'vest') and a.p != b.p:   # shoulders less mighty than the ones this shirt was made for
        for s in SIDES: u, v = b.at[s + 'Arm'], b.at[s + 'ForeArm']; L = v - u; m = out[:, 0] * (1 if s == 'Left' else -1) > .05; q = out[m]; t = (q - u) @ L / (L @ L); c = u + np.maximum(t, 0)[:, None] * L; w = step((S[m, NAMES.index(s + 'Upper')] + S[m, NAMES.index(s + 'Fore')] - .25) / .5); out[m] = c + (q - c) * (1 - .12 * w)[:, None]
    if b.p in ('robin', 'pixels') and g in ('sleeve', 'hoodie'):   # long enough for the wrists
        for s in SIDES: v, w = b.at[s + 'ForeArm'], b.at[s + 'Hand']; L = w - v; m = (out[:, 0] * (1 if s == 'Left' else -1) > .1) & (S[:, NAMES.index(s + 'Fore')] + S[:, NAMES.index(s + 'Hand')] > .3); t = (out[m] - v) @ L / (L @ L); out[m] += ((.026 if b.p == 'robin' else .012) * step((t - .1) / .8))[:, None] * L / np.linalg.norm(L)
    if b.p == 'robin' and g in ('tee', 'vest'):   # arms held farther out: the shoulders stay round
        x = np.abs(out[:, 0]); out[:, 1] -= .030 * np.exp(-((x - .185) / .050) ** 2) * step((out[:, 1] - 1.30) / .08)
    return out
def set_in(b, shirt, sleeve, folder, gap=.0030):
    """The short arms of the shirt narrow down onto the long sleeves: one seam, no step. Remembers which points went along with the sleeve, and how much."""
    P, S = shirt['P'], sleeve['P']; d = baked(folder, shirt['name']); sh = shares(shirt['a'], shirt['own'], d['P'], d['I'], 4); mix = np.zeros(len(P)); to = np.zeros(len(P), int); ends = S.copy(); NA, DT = 40, .02
    for s in SIDES:
        k = 1 if s == 'Left' else -1; u, v = b.at[s + 'Arm'], b.at[s + 'ForeArm']; L = v - u; n = np.linalg.norm(L); e = L / n; x = np.cross(e, [0, 0, 1.]); x /= np.linalg.norm(x); y = np.cross(e, x)
        def polar(Q): q = Q - u; t = q @ e / n; q = q - (q @ e)[:, None] * e; return t, np.arctan2(q @ y, q @ x), np.linalg.norm(q, axis=1)
        si = np.where((S[:, 0] * k > .05))[0]; si = si[si < sleeve['outer']]; t, a, r = polar(S[si]); m = (t > -.2) & (t < 1.1); si, t, a, r = si[m], t[m], a[m], r[m]; i = ((a + math.pi) / (2 * math.pi) * NA).astype(int) % NA; j = ((t + .2) / DT).astype(int); R = np.zeros((NA, 66)); np.maximum.at(R, (i, j), r)
        for _ in range(4): R = np.where(R > 0, R, np.maximum(np.maximum(np.roll(R, 1, 0), np.roll(R, -1, 0)), np.maximum(np.roll(R, 1, 1), np.roll(R, -1, 1))))
        for _ in range(2): R = (np.roll(R, 1, 0) + 2 * R + np.roll(R, -1, 0)) / 4; R[:, 1:-1] = (R[:, :-2] + 2 * R[:, 1:-1] + R[:, 2:]) / 4
        st = np.where((P[:, 0] * k > .05))[0]; t, a, r = polar(P[st]); m = (t > -.05) & (r < .13); st, t, a, r = st[m], t[m], a[m], r[m]; f = (a + math.pi) / (2 * math.pi) * NA; i = f.astype(int) % NA; edge = np.full(NA, -9.); np.maximum.at(edge, i, t); edge = np.where(edge < 0, np.median(edge[edge > 0]), edge); edge = np.stack([np.roll(edge, q) for q in range(-3, 4)]).mean(0); w = step((t - (edge[i] - .26)) / .21) * step((sum(sh[st, NAMES.index(s + q)] for q in ('Upper', 'Fore', 'Hand')) - .45) / .35); jj = np.clip((t + .2) / DT - .5, 0, 64.99); j0 = jj.astype(int); fj = jj - j0; g = f - .5; i0 = np.floor(g).astype(int); fi = g - i0; C = lambda p, q: R[p % NA, q]; want = (C(i0, j0) * (1 - fi) + C(i0 + 1, j0) * fi) * (1 - fj) + (C(i0, j0 + 1) * (1 - fi) + C(i0 + 1, j0 + 1) * fi) * fj; want = np.where(st >= shirt['outer'], want - .003, want + gap); q = P[st] - u; ax = (q @ e)[:, None] * e; rad = q - ax; P[st] = u + ax + rad * (1 + w * (want / np.maximum(r, 1e-4) - 1))[:, None]; mix[st] = w
        z = KDTree(len(si)); [z.insert(S[q], c) for c, q in enumerate(si)]; z.balance(); go = st[w > .02]; to[go] = [si[z.find(P[q])[1]] for q in go]
        # the upper end of the long sleeve stays well inside the short one
        sj = np.where(S[:, 0] * k > .05)[0]; t, a, r = polar(S[sj]); m = t < 1.; sj, t, a = sj[m], t[m], a[m]; e2 = np.minimum(edge, np.median(edge) + .015)[((a + math.pi) / (2 * math.pi) * NA).astype(int) % NA] - .055; q = S[sj] - u; ax = (q @ e)[:, None] * e; ends[sj] = ax + u + (q - ax) * (1 - .34 * step((e2 - t) / .07))[:, None]
    sleeve['P'] = ends; shirt['join'] = (mix, to); shirt['P'] = P
def drop_faces(q, f): q.setdefault('gone', []).append((q['I'][~f], q['uv'][~f])); q['I'] = q['I'][f]; q['uv'] = q['uv'][f]
def outfit(b, spec, folder, bodies, loose=None):
    """spec: { garment: options }. Out: the pieces in place, and which points of the person stay."""
    Q = {g: piece(b, g, folder, o, bodies) for g, o in spec.items() if g in G}; low = next((Q[g] for g in LEGS if g in Q), None); top = next((Q[g] for g in TOPS if g in Q), None); o = spec.get('skirt'); loose_top = top['P'].copy() if top else None
    if o:   # the skirt is made around the piece on top, which goes into its band (or, a hoodie, lies over it)
        import sew; st = shares(top['a'], top['own'], baked(folder, top['name'])['P'], baked(folder, top['name'])['I'], 6); st = sum(st[:, NAMES.index(s + q)] for s in SIDES for q in ('Upper', 'Fore', 'Hand')) < .3; Z, info = sew.skirt(b, Q, dict(o, hips=1) if top['name'] == 'hoodie' else o, folder, bodies); q = dict(P=Z[0], I=Z[1], uv=Z[2], around=Z[3], along=Z[4], part=Z[5], name='skirt', a=b, own=np.zeros(len(Z[0]), int), outer=len(Z[0]), scale=1 / max(.5, info['cu'][-1].max() - info['cu'][-1].min()) * 2 * .992, info=info); q['band'] = np.arange(len(Z[0])) >= info['m'] * info['n'] + 4 * info['n']; Q['skirt'] = q
        if top['name'] != 'hoodie': sew.tuck(b, top, st, info)
        else: A, h = hemline(b, top['P'], top['I'], st); a, _ = A.polar(q['P']); up = q['P'][:, 1] - h[((a + math.pi) / (2 * math.pi) * A.N).astype(int) % A.N]; top['P'][st] = over(b, top['P'][st], q['P'][up < .05]); drop_faces(q, (up[q['I']] < .035).any(1))
    if top and low:
        st = shares(top['a'], top['own'], baked(folder, top['name'])['P'], baked(folder, top['name'])['I'], 6); st = sum(st[:, NAMES.index(s + q)] for s in SIDES for q in ('Upper', 'Fore', 'Hand')) < .3; A, h = hemline(b, top['P'], top['I'], st); a, _ = A.polar(low['P']); hh = h[((a + math.pi) / (2 * math.pi) * A.N).astype(int) % A.N]; sl = shares(low['a'], low['own'], baked(folder, low['name'])['P'], baked(folder, low['name'])['I'], 2); up = low['P'][:, 1] - hh
        visible = low['P'][up < .05]; P = over(b, top['P'][st], visible if len(visible) else low['P']); top['P'][st] = P; f = (up[low['I']] < .035).any(1); drop_faces(low, f)
    if top: top['T'] = loose_top - top['P']   # how it would hang by itself: the app lays it over other things (src/outfit/fit.js)
    if 'vest' in Q and spec.get('sleeve', {}).get('set'): set_in(b, Q['vest'], Q['sleeve'], folder)
    for g, q in Q.items():
        if g == 'skirt': continue
        raw = finish(dict(q, P=q['P'] + q['T']), baked(folder, g))['P'] if 'T' in q and np.abs(q['T']).max() > 1e-5 else None; finish(q, baked(folder, g))
        if raw is not None: q['D'] = raw - q['P']
    if low is not None and spec[low['name']].get('cut'): import sew; sew.shorten(b, low, spec[low['name']]['cut'], spec[low['name']].get('wide_at', .010))
    if loose is not None and any(g in spec for g in ('legs', 'shoes', 'arms')): import sew; loose += sew.sewn(b, Q, spec, folder, bodies)
    boot = next((Q[g] for g in SHOES if g in Q), None)
    was = [(q, q['P'].copy()) for q in (boot, low) if q is not None and 'short' not in q]
    if boot is not None and low is not None and 'short' not in low:   # the trousers lie around the shoe; what they cover of it is not needed
        for s in SIDES:
            k = 1 if s == 'Left' else -1; w = np.where((low['P'][:, 0] * k > .02) & (low['P'][:, 1] < .30))[0]; hem = np.percentile(low['P'][w][:, 1], 1.5); m = boot['P'][:, 0] * k > 0; c = ankle(b, s); top = boot['P'][m]; top = top[(top[:, 1] > hem - .03) & (top[:, 1] < hem + .05)]
            if len(top) > 20:
                NA = 48; c = np.array([(top[:, 0].max() + top[:, 0].min()) / 2, 0, (np.percentile(top[:, 2], 3) + min(np.percentile(top[:, 2], 97), np.percentile(top[:, 2], 3) + .13)) / 2]); pol = lambda Z: (np.arctan2(Z[:, 0] - c[0], Z[:, 2] - c[2]), np.hypot(Z[:, 0] - c[0], Z[:, 2] - c[2])); a, r = pol(top); far = np.zeros(NA); np.maximum.at(far, ((a + math.pi) / (2 * math.pi) * NA).astype(int) % NA, r); far = np.maximum(far, np.maximum(np.roll(far, 1), np.roll(far, -1))); far = (np.roll(far, 1) + 2 * far + np.roll(far, -1)) / 4 + .0065; Z = low['P'][w]; a, r = pol(Z); inner = w >= low['outer']; near = np.full(NA, 9.); ib = ((a + math.pi) / (2 * math.pi) * NA).astype(int) % NA; lowest = (Z[:, 1] < hem + .06) & ~inner; np.minimum.at(near, ib[lowest], r[lowest]); near = np.where(near > 5, np.median(near[near < 5]), near); e = np.clip(far - near, 0, .058); e = np.maximum(e, (np.roll(e, 1) + np.roll(e, -1)) / 2); e = (np.roll(e, 1) + 2 * e + np.roll(e, -1)) / 4; g = np.interp(a, np.linspace(-math.pi, math.pi, NA, endpoint=False) + math.pi / NA, e, period=2 * math.pi) * step(1 - (Z[:, 1] - hem - .05) / .08); f = 1 + g / np.maximum(r, .02); low['P'][w] = np.stack([c[0] + (Z[:, 0] - c[0]) * f, Z[:, 1], c[2] + (Z[:, 2] - c[2]) * f], 1)
                # what is left of the shaft inside the trouser leg stays inside
                Z = low['P'][w]; a, r = pol(Z); near = np.full(NA, 9.); ib = ((a + math.pi) / (2 * math.pi) * NA).astype(int) % NA; o = (Z[:, 1] < hem + .06) & (Z[:, 1] > hem - .02) & ~inner; np.minimum.at(near, ib[o], r[o]); near = np.where(near > 5, np.median(near[near < 5]), near); near = np.minimum(near, np.minimum(np.roll(near, 1), np.roll(near, -1))) - .006; near = np.maximum(near, .046); X = boot['P'][m]; a, r = pol(X); lim = np.interp(a, np.linspace(-math.pi, math.pi, NA, endpoint=False) + math.pi / NA, near, period=2 * math.pi); g = step((X[:, 1] - hem + .022) / .020); f = 1 + (np.minimum(1, lim / np.maximum(r, .01)) - 1) * g; boot['P'][m] = np.stack([c[0] + (X[:, 0] - c[0]) * f, X[:, 1], c[2] + (X[:, 2] - c[2]) * f], 1)
            f = ~((boot['P'][boot['I']][:, :, 1] > hem + .030).all(1) & m[boot['I']].all(1)); drop_faces(boot, f)
        for q, P in was: q['D'] = P - q['P']
    if low is not None and 'short' in low: low.pop('gone', None)
    return Q
