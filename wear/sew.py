# Clothes no scan has: skirts and dresses (their folds fall as cloth does), legs with skin, tights and socks, light shoes and boots, and shorts cut from trousers.
# Everything is made on the person who wears it. dress.py calls sewn() when an outfit asks for one of SEWN.
import sys, os, zlib; sys.path.insert(0, os.path.dirname(__file__)); from body import *
from cut import *
from fit import *
step = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
SEWN = ('skirt', 'legs', 'under', 'arms', 'shoes')
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def curve(t, T, V):
    """A gentle line through given places."""
    T, V = np.asarray(T, 'f8'), np.asarray(V, 'f8'); h = np.diff(T); d = np.diff(V) / h; m = np.empty(len(T)); m[1:-1] = np.where(d[:-1] * d[1:] > 0, 2 * d[:-1] * d[1:] / np.where(d[:-1] + d[1:] == 0, 1, d[:-1] + d[1:]), 0); m[0], m[-1] = d[0], d[-1]; t = np.clip(t, T[0], T[-1]); i = np.clip(np.searchsorted(T, t, 'right') - 1, 0, len(h) - 1); x = (t - T[i]) / h[i]; return V[i] * (1 + 2 * x) * (1 - x) ** 2 + m[i] * h[i] * x * (1 - x) ** 2 + V[i + 1] * x ** 2 * (3 - 2 * x) + m[i + 1] * h[i] * x ** 2 * (x - 1)
def rows(R, closed=True):
    """Rings (m, n, 3) -> triangles, and where every corner lies in the picture (0..1 around, 0..1 along)."""
    m, n = R.shape[:2]; c = n if closed else n - 1; i, j = np.meshgrid(np.arange(m - 1), np.arange(c), indexing='ij'); i, j = i.ravel(), j.ravel(); k = (j + 1) % n; a, b, d, e = i * n + j, i * n + k, (i + 1) * n + j, (i + 1) * n + k; I = np.concatenate([np.stack([a, d, b], 1), np.stack([b, d, e], 1)]); u0, u1, v0, v1 = j / c, (j + 1) / c, i / (m - 1), (i + 1) / (m - 1); return I, np.concatenate([np.stack([np.stack([u0, v0], 1), np.stack([u0, v1], 1), np.stack([u1, v0], 1)], 1), np.stack([np.stack([u1, v0], 1), np.stack([u0, v1], 1), np.stack([u1, v1], 1)], 1)])
def outward(P, I, uv, c):
    """All triangles look away from the middle line c(P)."""
    N = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); m = P[I].mean(1); 
    return (I[:, [0, 2, 1]], uv[:, [0, 2, 1]]) if (N * (m - c(m))).sum() < 0 else (I, uv)
def join(*Q):
    """Several pieces as one: (P, I, uv, ...further values of the points)"""
    n = np.cumsum([0] + [len(q[0]) for q in Q]); return (np.concatenate([q[0] for q in Q]), np.concatenate([q[1] + n[i] for i, q in enumerate(Q)]), np.concatenate([q[2] for q in Q])) + tuple(np.concatenate([q[k] for q in Q]) for k in range(3, len(Q[0])))
def snip(P, I, uv, f, *V):
    """Cuts cloth along the line f = 0 and keeps what is above. V: further values of the points. Gives back the piece and the points on the new edge."""
    f = np.where(np.abs(f) < 1e-7, 1e-7, f); s = f[I] > 0; k = s.sum(1); outI, outU = [I[k == 3]], [uv[k == 3]]; P = [P]; V = [[v] for v in V]; new = {}; at = len(f); E, T = [], []
    for want in (1, 2):
        q = np.where(k == want)[0]
        if not len(q): continue
        odd = np.argmax(s[q] == (want == 1), 1); r = np.stack([(odd + d) % 3 for d in range(3)], 1); t = np.take_along_axis(I[q], r, 1); u = np.take_along_axis(uv[q], r[:, :, None], 1); g = lambda x, y: f[t[:, x]] / (f[t[:, x]] - f[t[:, y]]); c = []
        for y in (1, 2):
            w = g(0, y); idx = np.empty(len(q), int)
            for i, (a, b) in enumerate(zip(t[:, 0], t[:, y])):
                key = (a, b) if a < b else (b, a)
                if key not in new: new[key] = at + len(E); E.append((a, b)); T.append(w[i])
                idx[i] = new[key]
            c.append((idx, u[:, 0] + (u[:, y] - u[:, 0]) * w[:, None]))
        (i1, u1), (i2, u2) = c
        if want == 1: outI.append(np.stack([t[:, 0], i1, i2], 1)); outU.append(np.stack([u[:, 0], u1, u2], 1))
        else: outI += [np.stack([i1, t[:, 1], t[:, 2]], 1), np.stack([i1, t[:, 2], i2], 1)]; outU += [np.stack([u1, u[:, 1], u[:, 2]], 1), np.stack([u1, u[:, 2], u2], 1)]
    edge = np.zeros(at + len(E), bool); edge[at:] = True
    if E:
        E, T = np.array(E), np.array(T)[:, None]; mid = lambda v: v[E[:, 0]] + (v[E[:, 1]] - v[E[:, 0]]) * (T if v.ndim > 1 else T[:, 0]); P.append(mid(P[0])); [v.append(mid(v[0]) if v[0].dtype.kind == 'f' else v[0][E[:, 0]]) for v in V]
    P = np.concatenate(P); I = np.concatenate(outI); uv = np.concatenate(outU); V = [np.concatenate(v) for v in V]; used = np.unique(I); to = np.full(len(P), -1); to[used] = np.arange(len(used)); return (P[used], to[I], uv, edge[used]) + tuple(v[used] for v in V)
def turned(P, I, uv, edge, *V, thick=.0016, deep=.012, calm_=3):
    """Folds the cloth inwards along the new edge, so that it has a thickness there."""
    out = [P]; tri, tuv = [I], [uv]; V = [[v] for v in V]; N = normals(P, I); at = len(P); place = np.zeros((len(P), 2)); place[I.ravel()] = uv.reshape(-1, 2); P = P.copy()
    for r in rims(I):
        r = np.array(r)
        if not edge[r].mean() > .6 or len(r) < 8: continue
        g = np.exp(-np.arange(-calm_ * 2, calm_ * 2 + 1) ** 2 / (2 * calm_ ** 2)); g /= g.sum(); ring = sum(g[k + calm_ * 2] * np.roll(P[r], k, 0) for k in range(-calm_ * 2, calm_ * 2 + 1)); P[r] = ring; n = unit(sum(np.roll(N[r], k, 0) for k in range(-3, 4))); c = ring.mean(0); near = P[(np.linalg.norm(P - c, axis=1) < np.linalg.norm(ring - c, axis=1).max() + .05)]; ax = np.linalg.svd(ring - c)[2][2]; t = unit(np.roll(ring, -2, 0) - np.roll(ring, 2, 0)); into = unit(np.cross(n, t)); body = P[np.unique(I[np.isin(I, r).any(1)])].mean(0) - c; into *= np.sign((into @ ax).mean() * (body @ ax)) or 1
        R = [ring - n * thick * .5 - into * thick * .3, ring - n * thick, ring - n * thick * 1.15 + into * deep]; L = len(r); prev = r
        for x in R: cur = np.arange(at, at + L); at += L; out.append(x); [v.append(v[0][r]) for v in V]; a, b = prev, np.roll(prev, -1); d, e = cur, np.roll(cur, -1); tri += [np.stack([a, b, d], 1), np.stack([b, e, d], 1)]; q0, q1 = place[r], np.roll(place[r], -1, 0); far = np.abs(q1 - q0).max(1) > .3; q1 = np.where(far[:, None], q0, q1); tuv += [np.stack([q0, q1, q0], 1), np.stack([q1, q1, q0], 1)]; prev = cur
    out[0] = P; return (np.concatenate(out), np.concatenate(tri), np.concatenate(tuv)) + tuple(np.concatenate(v) for v in V)

# ---- legs
LEG = dict(t=[0, .3, .6, .85, 1.0, 1.12, 1.32, 1.5, 1.7, 1.88, 2.0], front=[.082, .080, .070, .0605, .0585, .0530, .0470, .0430, .0370, .0330, .0345], back=[.088, .083, .069, .0555, .0500, .0530, .0660, .0600, .0440, .0355, .0370], outer=[.084, .079, .069, .0570, .0530, .0525, .0575, .0520, .0410, .0330, .0340], inner=[.080, .073, .063, .0555, .0540, .0530, .0560, .0500, .0400, .0325, .0335])
SIZE = {'jade': .95, 'robin': 1.0, 'd': 1.08, 'pixels': 1.02}; FOOT = {'jade': .252, 'robin': .238, 'd': .275, 'pixels': .262}
class Limb:
    """One leg with its foot, as a surface: at(t, a, off) for t from the hip (0) over the knee (1) to the ankle (2), and on around the heel to the toes (3 .. 4)."""
    def __init__(s, b, side):
        s.b, s.side = b, side; s.k = 1 if side == 'Left' else -1; s.U, s.K = b.at[side + 'UpLeg'].copy(), b.at[side + 'Leg'].copy(); s.A = ankle(b, side, .082); c, v, L, w, y = soles(b)[side]; s.v = np.array([v[0], 0, v[1]]); s.r = np.array([v[1], 0, -v[0]]) * s.k * np.sign(v[1])   # forward and outward for the foot
        s.F = FOOT[b.p]; s.z = SIZE[b.p]; s.A = np.array([s.A[0], .082, s.A[2]]); heel = c - v * (.5 * L - .012); mid = np.array([heel[0], 0, heel[1]]) + s.v * .27 * s.F; s.A[[0, 2]] = s.A[[0, 2]] * .35 + mid[[0, 2]] * .65
    def line(s, t):
        """The middle line, rounded at the knee."""
        t = np.asarray(t, 'f8'); p = lambda x: np.where((x < 1)[:, None], s.U + (s.K - s.U) * x[:, None], s.K + (s.A - s.K) * (x - 1)[:, None]); e = .16; w = np.linspace(-e, e, 9); return sum(p(np.clip(t + q, -1, 2)) for q in w) / 9 if len(t) else p(t)
    def frame(s, t):
        d = unit(s.line(np.minimum(t + .01, 2)) - s.line(t - .01)); f = np.array([0, 0, 1.]) * .55 + s.v * .45; f = f - (d @ f)[:, None] * d; f = unit(f); o = np.cross(d, f); o *= np.sign((o @ np.array([s.k, 0, 0.])).sum()); return d, f, o
    def at(s, t, a, off=0.):
        """a: 0 front, a quarter turn outwards"""
        t, a = np.broadcast_arrays(np.asarray(t, 'f8'), np.asarray(a, 'f8')); sh = t.shape; t, a = t.ravel(), a.ravel(); out = np.empty((len(t), 3)); up = t <= 2; off = np.broadcast_to(off, sh).ravel()
        if up.any(): out[up] = s.shaft(t[up], a[up], off[up])
        if (~up).any(): out[~up] = s.foot(t[~up], a[~up], off[~up])
        return out.reshape(sh + (3,))
    def shaft(s, t, a, off):
        d, f, o = s.frame(t); g = lambda k: curve(t, LEG['t'], LEG[k]) * s.z; c, q = np.cos(a), np.sin(a); x = np.where(q > 0, g('outer'), g('inner')); y = np.where(c > 0, g('front'), g('back')); B = lambda t0, w, a0, wa, h: h * np.exp(-((t - t0) / w) ** 2 - ((np.angle(np.exp(1j * (a - a0)))) / wa) ** 2)
        bump = B(.965, .055, .06, .50, .0052) - B(.99, .06, .95, .30, .0022) - B(.99, .06, -.85, .30, .0022) + B(1.13, .035, .02, .25, .0024) + B(1.55, .32, -.22, .17, .0016) + B(1.0, .10, 2.55, .22, .0030) + B(1.0, .10, -2.55, .22, .0030) - B(1.02, .10, math.pi, .35, .0030) + B(1.30, .13, 2.45, .5, .0025) + B(1.27, .12, -2.35, .5, .0035) + B(1.955, .050, 1.45, .42, .0038) + B(1.935, .050, -1.45, .42, .0040) + B(1.88, .10, math.pi, .35, .0022) - B(1.90, .08, 2.3, .30, .0020) - B(1.90, .08, -2.3, .30, .0020)
        r = 1 / np.sqrt((c / y) ** 2 + (q / x) ** 2) + bump + off; return s.line(t) + (np.cos(a) * r)[:, None] * f + (np.sin(a) * r)[:, None] * o
    # around the heel (t 2..3): planes that swing about the front of the ankle; then on to the toes (3..4)
    def foot(s, t, a, off):
        F = s.F / .25; swing = t < 3; out = np.empty((len(t), 3)); c, q = np.cos(a), np.sin(a)
        for m, turn_ in ((swing, True), (~swing, False)):
            if not m.any(): continue
            T, C, S, O = t[m], c[m], q[m], off[m]
            if turn_:
                ph = (T - 2) * 90; D = curve(ph, [0, 14, 30, 46, 66, 90], [.0745, .094, .118, .108, .083, .0755]) * F; W = curve(ph, [0, 20, 45, 90], [.0335, .0315, .0320, .0365]) * F; p = np.radians(ph); far, near = D + O, -O; mid, half = (far + near) / 2, (far - near) / 2; z = mid - half * np.sign(C) * np.abs(C) ** .9; x = (W + O) * np.sign(S) * np.abs(S) ** .85; bx, by = .0365 * F - z * np.cos(p), .082 - z * np.sin(p)
            else:
                g = (T - 3); X = curve(g, [0, .5, 1], [.0365, .112, .182]) * F; top = curve(g, [0, .25, .5, .75, .9, .97, 1], [.082, .068, .0500, .0350, .0285, .0215, .0110]) * F; W = curve(g, [0, .25, .5, .75, .9, .97, 1], [.0365, .0410, .0455, .0420, .0345, .0220, .0030]) * F; lean = curve(g, [0, .5, .8, 1], [0, -.001, -.006, -.010]) * F; low = .0065; mid, half = (top + low) / 2, (top - low) / 2 + O; x = lean + (W + O) * np.sign(S) * np.abs(S) ** .85; by = mid + half * np.sign(C) * np.abs(C) ** .9; bx = X + O * g
            by = np.maximum(by, .0065 - O); out[m] = np.array([s.A[0], 0, s.A[2]]) + bx[:, None] * s.v + x[:, None] * s.r + by[:, None] * np.array([0, 1., 0])
        return out
def settle(P, I, t, rounds=10):
    """No crease where the foot begins."""
    return soften(P, I, .6 * step((t - 1.80) / .14) * step((3.45 - t) / .4), rounds)
def tip(R): return np.concatenate([R, np.repeat(R[-1:].mean(1, keepdims=True), R.shape[1], 1) * .999 + R[-1:] * .001])
def legs(b, Q, o, colour=None):
    """Both legs from under the hem down into the shoes, or with whole feet."""
    out = []; shoe = next((Q[g] for g in ('dshoe', 'sneak', 'boots') if g in Q), None); n = 64; a = -math.pi + np.arange(n) / n * 2 * math.pi
    for i, sd in enumerate(SIDES):
        L = Limb(b, sd); t = np.concatenate([np.linspace(o.get('from', .10), .80, 16)[:-1], np.linspace(.80, 1.2, 25)[:-1], np.linspace(1.2, 1.85, 28)[:-1], np.linspace(1.85, 2, 9)])
        if shoe is None: t = np.concatenate([t[:-1], np.linspace(2, 3, 22)[:-1], np.linspace(3, 4, 26)])
        R = L.at(t[:, None], a[None]); 
        if shoe is not None: R = L_into(b, sd, shoe, R, t)
        else: R = tip(R); t = np.append(t, 4.)
        if o.get('shod'): R, t = R[t < 3.62], t[t < 3.62]
        if o.get('socks'): k_ = t < o['socks']['top'] + .09; R, t = R[k_], t[k_]
        P = R.reshape(-1, 3); I, uv = rows(R); P = settle(P, I, np.repeat(t, n)) if shoe is None else P; c = L.line(np.linspace(0, 2, 40)); I, uv = outward(P, I, uv, lambda m: c[np.abs(m[:, None, 1] - c[None, :, 1]).argmin(1)]); uv = np.stack([(i + .02 + .96 * uv[..., 0]) / 2, 1 - (.01 + .98 * uv[..., 1])], -1); T = np.repeat(t, n); out.append((P, I, uv, T, np.tile(a, len(t)), np.full(len(P), i)))
    return join(*out)
def L_into(b, sd, shoe, R, t):
    """The leg goes into the opening of the shoe."""
    k = 1 if sd == 'Left' else -1; X = shoe['P'][:shoe['outer']]; X = X[X[:, 0] * k > 0]; y1 = X[:, 1].max(); rim = X[X[:, 1] > y1 - .03]; c = ankle(b, sd) * [1, 0, 1]; lo = np.percentile(rim, 4, 0); hi = np.percentile(rim, 96, 0); c = np.array([(lo[0] + hi[0]) / 2, 0, max(lo[2] + .042, min((lo[2] + hi[2]) / 2, lo[2] + .062))]); ra = np.arctan2(rim[:, 0] - c[0], rim[:, 2] - c[2]); rr = np.hypot(rim[:, 0] - c[0], rim[:, 2] - c[2]); q = np.linspace(-math.pi, math.pi, 48, endpoint=False); lim = np.array([np.percentile(rr[np.abs(np.angle(np.exp(1j * (ra - x)))) < .35], 15) if (np.abs(np.angle(np.exp(1j * (ra - x)))) < .35).any() else .05 for x in q]); lim = (np.roll(lim, 1) + lim * 2 + np.roll(lim, -1)) / 4 - .0045; y = R[..., 1].mean(1); mid = R.mean(1); w = step((y1 + .10 - y) / .10)[:, None]; go = (c - mid) * [1, 0, 1] * w; R = R + go[:, None]; mid = mid + go; f = step((y1 + .035 - y) / .03)[:, None]; dx, dz = R[..., 0] - mid[:, None, 0], R[..., 2] - mid[:, None, 2]; r = np.hypot(dx, dz); most = np.interp(np.arctan2(dx, dz), q, lim, period=2 * math.pi); g = 1 + (np.minimum(1, most / np.maximum(r, .01)) - 1) * f; R = np.stack([mid[:, None, 0] + dx * g, R[..., 1], mid[:, None, 2] + dz * g], -1); deep = y1 - .034; R = np.stack([mid[:, None, 0] + (R[..., 0] - mid[:, None, 0]) * (n_ := 1 - .22 * step((y1 - .006 - y) / .028)[:, None]), R[..., 1], mid[:, None, 2] + (R[..., 2] - mid[:, None, 2]) * n_], -1); return R if (y > deep).all() else np.concatenate([R[y > deep], np.repeat(R[y > deep][-1:], (y <= deep).sum(), 0)])

# ---- shoes: a second skin around the foot, cut open at the top, on a sole
SHOE = {'mary': dict(off=.0030, strap=1), 'ballet': dict(off=.0026), 'tall': dict(off=.0060, to=1.22), 'chelsea': dict(off=.0050, to=1.74), 'loafer': dict(off=.0036, loafer=1)}
def footwear(b, o):
    k = SHOE[o['kind']]; off, to = k['off'], k.get('to', 0); n = 96; a = -math.pi + np.arange(n) / n * 2 * math.pi; out = []; high = .012 if to else .009
    for i, sd in enumerate(SIDES):
        L = Limb(b, sd); F = L.F / .25; t = np.concatenate([np.linspace(to, 2, int(90 * (2 - to)) + 2)[:-1] if to else np.linspace(1.9, 2, 5)[:-1], np.linspace(2, 3, 40)[:-1], np.linspace(3, 3.93, 50), np.linspace(3.94, 4, 8)]); wide = np.full(len(t), off)
        if to: wide = off + .0030 * step((2 - t) / .4) * step((t - 1.0) / .3) + .0014 * np.sin(t * 38) * np.exp(-((t - 1.93) / .12) ** 2) + (.0035 if to < 1.5 else .001) * step((1.55 - t) / .4)
        R = L.at(t[:, None], a[None], wide[:, None]); g = np.clip((t - 3.42) / .58, 0, 1); mid = R.mean(1, keepdims=True); side = ((R - mid) @ L.r)[..., None]; up_ = R[..., 1:2] - .0065; R = R - side * L.r * (.20 * step(g / .9))[:, None, None] + L.v * (.010 * F * g ** 2)[:, None, None]; R[..., 1:2] += np.maximum(up_, 0) * (.22 * np.sin(math.pi * np.clip((t - 3.45) / .55, 0, 1) ** 1.2))[:, None, None]
        R = tip(R); t = np.append(t, 4.); P = R.reshape(-1, 3); I, uv = rows(R); P = settle(P, I, np.repeat(t, n), 26 if to else 12); c = np.concatenate([L.line(np.linspace(1, 2, 30)), np.array([L.A[0], 0, L.A[2]]) + L.v * np.linspace(.02, .15, 14)[:, None] * F + [0, .03, 0]]); I, uv = outward(P, I, uv, lambda m: c[np.linalg.norm(m[:, None] - c[None], axis=-1).argmin(1)]); X = (P - [L.A[0], 0, L.A[2]]) @ L.v / F; S = (P - [L.A[0], 0, L.A[2]]) @ L.r / F; uv = np.stack([(i + .02 + .96 * uv[..., 0]) / 2, .985 - .80 * uv[..., 1]], -1); part = np.zeros(len(P))
        if k.get('loafer'):   # a tongue, and a strap across it with a slit
            N = normals(P, I); hi_ = step((P[:, 1] - .020) / .012); up = .0022 * hi_ * step((.0085 - np.abs(X - .098)) / .0022) - .0010 * hi_ * np.exp(-((np.abs(S) - .024 - .10 * np.maximum(0, .135 - X)) / .0016) ** 2) * (X > .085); P = P + N * up[:, None]; part = np.where((np.abs(X - .098) < .0022) & (np.abs(S + .001) < .011) & (P[:, 1] > .03), .3, part)
        if to: f = np.ones(len(P)); edge = np.repeat(np.arange(len(t)) == 0, n); Z = (P, I, uv, edge, part)
        else:
            H = curve(X, [-.08, -.05, .0, .05, .085, .100, .2], [.054, .051, .040, .032, .034, .075, .30]) * F; f = H - P[:, 1]
            if k.get('loafer'): f = curve(X, [-.08, -.05, .0, .045, .066, .080, .2], [.060, .056, .047, .045, .058, .100, .30]) * F - P[:, 1]
            if k.get('strap'): f = np.maximum(f, np.minimum(.0066 - np.abs(X - .056), (np.repeat(t, n) - 3.02) * .2))
            P, I, uv, edge, part = snip(P, I, uv, f, part); Z = (P, I, uv, edge, part)
        low_ = P[P[:, 1] < .034]; P, I, uv, part = turned(*Z, thick=.0022 if to else .0016, deep=.016 if to else .008, calm_=2)
        # the sole: the outline of the foot, a little wider, with a low heel
        q = low_ - [L.A[0], 0, L.A[2]]; qx, qs = q @ L.v, q @ L.r; x0, x1 = qx.min() + .0008, qx.max() - .0008; xs = x0 + (x1 - x0) * (1 - np.cos(np.linspace(0, 1, 60) * math.pi)) / 2; hi, lo = np.array([[qs[m].max(), qs[m].min()] if (m := np.abs(qx - x) < .0035).any() else [0, 0] for x in xs]).T; calm = lambda v: np.convolve(np.pad(v, 3, 'edge'), [.06, .12, .2, .24, .2, .12, .06], 'valid'); end = np.sqrt(np.clip(np.minimum(xs - x0, x1 - xs) / .012, 0, 1)); m_ = (hi + lo) / 2; hi, lo = calm(m_ + (hi - m_) * end), calm(m_ + (lo - m_) * end); e = .0012; ring = np.concatenate([np.stack([xs, hi], 1), np.stack([xs[::-1], lo[::-1]], 1)]); mid = ring.mean(0); nrm = unit(np.stack([np.roll(ring, -1, 0)[:, 1] - np.roll(ring, 1, 0)[:, 1], -(np.roll(ring, -1, 0)[:, 0] - np.roll(ring, 1, 0)[:, 0])], 1)); nrm *= np.sign((nrm * (ring - mid)).sum()); W = lambda q, y: np.array([L.A[0], 0, L.A[2]]) + q[:, :1] * L.v + q[:, 1:] * L.r + np.array([0, 1., 0]) * y
        rr = [ring + nrm * (e - .004), ring + nrm * e, ring + nrm * (e + .0008), ring + nrm * (e + .0004), ring + nrm * (e - .003), ring * .5 + mid * .5, ring * .02 + mid * .98]; yy = [high + .004, high + .0035, high, .0015, 0, .0004, .0006]; G = np.stack([W(q, y) for q, y in zip(rr, yy)]); I2, u2 = rows(G); P2 = G.reshape(-1, 3); cc = P2.mean(0) + [0, .004, 0]; I2, u2 = outward(P2, I2, u2, lambda m: np.stack([m[:, 0] * 0 + cc[0], m[:, 1] * 0 + .008, m[:, 2] * 0 + cc[2]], 1)); u2 = np.stack([(i + .02 + .96 * u2[..., 0]) / 2, .155 - .15 * u2[..., 1]], -1); out.append(join((P, I, uv, part), (P2, I2, u2, np.ones(len(P2)))))
    P, I, uv, part = join(*out); return P, I, uv, part

# ---- skirts and dresses
def hips(b, Q0, folder, bodies):
    """How far the hips reach out around the middle line, for every direction and height: read off the fitted trousers and smoothed."""
    from dress import piece, Around
    q = piece(b, 'slim', folder, {}, bodies); P = q['P'][:q['outer']]; A = Around(b); T = BODY[b.p]['y']; y0, y1 = T[0] - .06, P[:, 1].max(); H = np.arange(y0, y1 + .3, .01); a, r = A.polar(P); m = np.abs(P[:, 0]) < .26; N = 72; i = ((a + math.pi) / (2 * math.pi) * N).astype(int) % N; j = np.round((P[:, 1] - y0) / .01).astype(int); far = np.zeros((len(H), N)); ok = m & (j >= 0) & (j < len(H)); np.maximum.at(far, (j[ok], i[ok]), r[ok])
    for k in range(1, len(H)): far[k] = np.where(far[k] > 0, far[k], far[k - 1])
    for _ in range(5): far = (np.roll(far, 1, 1) + 2 * far + np.roll(far, -1, 1)) / 4; far[1:-1] = (far[:-2] + 2 * far[1:-1] + far[2:]) / 4
    return A, H, far
def shell(A, H, far, a, y):
    N = far.shape[1]; u = (a + math.pi) / (2 * math.pi) * N - .5; i = np.floor(u).astype(int); f = u - i; v = np.clip((y - H[0]) / .01, 0, len(H) - 1.001); j = v.astype(int); g = v - j; q = lambda j, i: far[j, i % N]; return (q(j, i) * (1 - f) + q(j, i + 1) * f) * (1 - g) + (q(j + 1, i) * (1 - f) + q(j + 1, i + 1) * f) * g
def waistline(b, top, y, A):
    """The outline of the trunk over the tucked-in piece at this height, without its folds."""
    P = top['P'][:top['outer']]; m = (np.abs(P[:, 1] - y) < .018) & (np.abs(P[:, 0]) < .24); a, r = A.polar(P[m]); n = 64; q = -math.pi + (np.arange(n) + .5) / n * 2 * math.pi; R = np.array([np.median(r[k]) if (k := np.abs(np.angle(np.exp(1j * (a - x)))) < .14).any() else np.nan for x in q]); R = np.interp(q, q[~np.isnan(R)], R[~np.isnan(R)], period=2 * math.pi); F = np.fft.rfft(R); F[7:] = 0; F[5:7] *= .5; return q, np.fft.irfft(F, n)
KNEE = {'jade': .545, 'robin': .492, 'd': .535, 'pixels': .505}
def one_way(x, axis, k=.6, least=.16):
    """Where a fold would turn back below its neighbour, the points share the angle: k says how much of it at once. least: the smallest step, of an even one."""
    cx, cz = axis(x[..., 1]); X, Z = x[..., 0] - cx, x[..., 2] - cz; a, r = np.arctan2(X, Z), np.hypot(X, Z); n = x.shape[1]; e = least * 2 * math.pi / n; go = np.zeros_like(a)
    for o in (0, 1):
        i = np.arange(o, n, 2); j = (i + 1) % n; d = np.angle(np.exp(1j * (a[:, j] - a[:, i]))); f = np.maximum(0, e - d) * .5 * k; a[:, i] -= f; a[:, j] += f; go[:, i] -= f; go[:, j] += f
    m = go != 0
    if m.any(): x[..., 0] = np.where(m, cx + np.sin(a) * r, x[..., 0]); x[..., 2] = np.where(m, cz + np.cos(a) * r, x[..., 2])
class Drape:
    """A sheet of cloth as a ring grid (m rows from the band to the hem, n points around) that falls over hips and legs."""
    def __init__(s, X, wide, long_, solid, axis, floor=.012, bend=2e-4, seed=1): s.x = X.copy(); s.lu, s.lv = wide, long_; s.solid = solid; s.axis = axis; s.floor = floor; s.bend = bend; s.rnd = np.random.default_rng(seed)
    def run(s, seconds=2.4, sub=8, fps=50):
        x = s.x; m, n = x.shape[:2]; h = 1 / fps / sub; v = np.zeros_like(x); w = np.ones(m); w[0] = 0; lu, lv = s.lu, s.lv; ld = np.sqrt((.5 * (lu[:-1] + lu[1:])) ** 2 + lv ** 2); even, odd = np.arange(0, n, 2), np.arange(1, n, 2); q0 = np.concatenate([np.arange(0, n, 4), np.arange(1, n, 4)]); q1 = (q0 + 2) % n; total = int(seconds * fps); g = np.exp(-np.arange(n) ** 2 / 18.) + np.exp(-(n - np.arange(n)) ** 2 / 18.); hh = h * h
        def hold(ia, ja, ib, jb, L, k, W):
            a, b = x[ia, ja], x[ib, jb]; d = b - a; l = np.sqrt((d * d).sum(-1)) + 1e-9; wa, wb = W; f = ((l - L) / (l * (wa + wb + k / hh)))[..., None] * d; x[ia, ja] = a + f * wa[..., None]; x[ib, jb] = b - f * wb[..., None]
        rows_ = np.arange(m)[:, None]; W2 = lambda a, b: (np.broadcast_to(w[a], (len(a), 1)) if w[a].ndim > 1 else w[a][:, None], w[b][:, None]); jobs = []
        W0 = (np.maximum(w, 1e-6)[:, None],) * 2
        for J in (even, odd): jobs.append((rows_, J[None], rows_, (J[None] + 1) % n, lu[:, J], 1e-8, W0))
        for o in (0, 1): a = np.arange(o, m - 1, 2)[:, None]; W = (w[a[:, 0]][:, None], w[a[:, 0] + 1][:, None]); all_ = np.arange(n)[None]; jobs.append((a, all_, a + 1, all_, lv[a[:, 0]], 1e-9, W)); jobs.append((a, all_, a + 1, (all_ + 1) % n, ld[a[:, 0]], 2e-6, W)); jobs.append((a, (all_ + 1) % n, a + 1, all_, ld[a[:, 0]], 2e-6, W))
        for c in (0, 2): J = (q0 + c) % n; jobs.append((rows_, J[None], rows_, (J[None] + 2) % n, lu[:, J] + lu[:, (J + 1) % n], s.bend, W0))
        for o in range(4): a = np.arange(o, m - 2, 4)[:, None]; jobs.append((a, all_, a + 2, all_, lv[a[:, 0]] + lv[a[:, 0] + 1], s.bend, (w[a[:, 0]][:, None], w[a[:, 0] + 2][:, None])))
        pin = x[0].copy()
        for f in range(total):
            drag = .5 if f < total * .5 else 4.
            if f < total * .4: q = s.rnd.normal(size=n); q = np.real(np.fft.ifft(np.fft.fft(q) * np.fft.fft(g))) / 3; c = x.mean(1, keepdims=True); d = x - c; d[..., 1] = 0; v += unit(d) * (q[None, :, None] * np.linspace(0, .35, m)[:, None, None])
            for _ in range(sub):
                v[1:, :, 1] -= 9.81 * h; v *= math.exp(-drag * h); old = x.copy(); x += v * h; x[0] = pin
                for j in jobs: hold(*j)
                x[0] = pin; s.solid(x); x[..., 1] = np.maximum(x[..., 1], s.floor); one_way(x, s.axis); x[0] = pin; v = (x - old) / h; l = np.sqrt((v * v).sum(-1, keepdims=True)); v *= np.minimum(1, 3.5 / np.maximum(l, 1e-6))
        for q in range(40):
            one_way(x, s.axis, 1.)
            if q % 8 == 7: s.solid(x); x[0] = pin
        s.x = x; return x
class Lean:
    """The middle between the legs at every height: somebody who stands on one leg has their feet beside their hips, not below them."""
    def __init__(s, b, A, y0):
        s.y = np.linspace(.0, y0, 64); C = []
        for sd in SIDES: l = Limb(b, sd); t = (s.y - l.U[1]) / (l.K[1] - l.U[1]); t = np.where(t < 1, t, 1 + (s.y - l.K[1]) / (l.A[1] - l.K[1])); C.append(l.line(np.clip(t, .02, 1.98)))
        m = (C[0] + C[1]) / 2; k = step((y0 - .06 - s.y) / .34); s.x = m[:, 0] * k; s.c = np.interp(s.y, A.y, A.c) * (1 - k) + m[:, 2] * k; s.A = A
        for _ in range(12): s.x[1:-1] = (s.x[:-2] + 2 * s.x[1:-1] + s.x[2:]) / 4; s.c[1:-1] = (s.c[:-2] + 2 * s.c[1:-1] + s.c[2:]) / 4
    def __call__(s, y): return np.interp(y, s.y, s.x), np.where(y > s.y[-1], np.interp(y, s.A.y, s.A.c), np.interp(y, s.y, s.c))
    def polar(s, P): x, c = s(P[:, 1]); return np.arctan2(P[:, 0] - x, P[:, 2] - c), np.hypot(P[:, 0] - x, P[:, 2] - c)
def solid(b, A, H, far, gap=.004, both=None):
    """Pushes cloth out of the hips and legs. both: heights and how far it stays out around both legs together, as over a petticoat."""
    L = [Limb(b, sd) for sd in SIDES]; z = SIZE[b.p]; seg = [(l.U, l.K, .090 * z + gap, .061 * z + gap) for l in L] + [(l.K, l.A, .062 * z + gap, .042 * z + gap) for l in L]; low = BODY[b.p]['y'][0] - .05
    def push(x):
        y = x[..., 1]; m = (y > low) & (y < H[-1])
        if m.any(): P = x[m]; a, r = A.polar(P); R = shell(A, H, far, a, P[:, 1]) + gap; R = np.where(P[:, 1] < low + .05, R * step((P[:, 1] - low) / .05), R); k = np.maximum(1, R / np.maximum(r, .01)); c = np.interp(P[:, 1], A.y, A.c); x[m] = np.stack([P[:, 0] * k, P[:, 1], c + (P[:, 2] - c) * k], 1)
        for p, q, r0, r1 in seg:
            d = q - p; X = x - p; t = np.clip((X @ d) / (d @ d), 0, 1); R = r0 + (r1 - r0) * t; e = X - t[..., None] * d; l = np.sqrt((e * e).sum(-1)); k = np.where(l < R, R / np.maximum(l, 1e-4), 1); x[:] = p + t[..., None] * d + e * k[..., None]
        if both is not None:
            ys, T, lean = both; m = x[..., 1] < ys[-1]
            if m.any(): P = x[m]; a, r = lean.polar(P); n = T.shape[1]; u = (a + math.pi) / (2 * math.pi) * n; i = np.floor(u).astype(int); f = u - i; v = np.clip((P[:, 1] - ys[0]) / (ys[1] - ys[0]), 0, len(ys) - 1.001); j = v.astype(int); g = v - j; q = lambda j, i: T[j, i % n]; R = (q(j, i) * (1 - f) + q(j, i + 1) * f) * (1 - g) + (q(j + 1, i) * (1 - f) + q(j + 1, i + 1) * f) * g; k = np.maximum(1, R / np.maximum(r, .01)); o, c = lean(P[:, 1]); x[m] = np.stack([o + (P[:, 0] - o) * k, P[:, 1], c + (P[:, 2] - c) * k], 1)
    return push
def hull(b, A, H, far, a, y, ease, lean=None, boot=None):
    """How far a tight cloth reaches out at the height y that spans hips and both legs."""
    L = [Limb(b, sd) for sd in SIDES]; mx, c = (float(v) for v in (lean(np.array(y)) if lean else (0., np.interp(y, A.y, A.c)))); by = np.array([-mx, float(np.interp(y, A.y, A.c)) - c]); q = np.linspace(-math.pi, math.pi, 96, endpoint=False); X = []
    if boot is not None: k = boot[np.abs(boot[:, 1] - y) < .025]; X.append(k[:, [0, 2]] - [mx, c])
    if y > H[0]: r = shell(A, H, far, q, np.full(96, y)); X.append(np.stack([np.sin(q) * r, np.cos(q) * r], 1) + by)
    for l in L:
        t = (y - l.U[1]) / (l.K[1] - l.U[1]); t = t if t < 1 else 1 + (y - l.K[1]) / (l.A[1] - l.K[1]); t = min(max(t, .02), 1.98); m = l.line(np.array([t]))[0]; R = l.at(np.full(64, t), np.linspace(-math.pi, math.pi, 64)); X.append(np.stack([R[:, 0] - mx, R[:, 2] - c], 1))
    if y <= H[0]: k = step(1 - (H[0] - y) / .16); r = shell(A, H, far, q, np.full(96, H[0])) * (.80 + .20 * k); X.append(np.stack([np.sin(q) * r, np.cos(q) * r], 1) + by) if k > 0 else 0
    X = np.concatenate(X); d = np.stack([np.sin(q), np.cos(q)], 1); h = (X @ d.T).max(0) + ease   # how far it reaches in every direction; from that the outline
    w = q[:, None] - q[None]; k = np.cos(w); R = np.where(k > .05, h[None] / np.maximum(k, .05), 9).min(1); R = (np.roll(R, 1) + 2 * R + np.roll(R, -1)) / 4; return np.interp(a, q, R, period=2 * math.pi)
KINDS = {'drape': {}, 'pleat': {}, 'kilt': {}, 'pencil': {}, 'aline': {}}
def skirt(b, Q, o, folder, bodies):
    """The skirt as rings from the band to the hem. Out: P, I, uv and for every point: around (0..1 from the back over the right side), along (0..1), which part (0 cloth, 1 band, 2 inside), meters across and along the cloth."""
    top = next(Q[g] for g in ('vest', 'tee', 'hoodie') if g in Q); A, H, far = hips(b, Q, folder, bodies); T = BODY[b.p]['y']; tall = {'jade': 1.76, 'robin': 1.68, 'd': 1.80, 'pixels': 1.69}[b.p]; h = o.get('band', .034); y1 = T[3] - .012 + o.get('rise', 0); y0 = y1 - h; hem = o.get('hem', .34) * tall; q, r1 = waistline(b, top, y1, A); q, r0 = waistline(b, top, y0, A); ease = o.get('ease', .001); r0, r1 = r0 + ease, r1 + ease
    if o.get('hips'): y1 = T[2] + .02; y0 = y1 - h; r0, r1 = (shell(A, H, far, q, np.full(64, y)) + .006 for y in (y0, y1))
    at = lambda R, a: np.interp(a, q, R, period=2 * math.pi); mid = lambda y: np.interp(y, A.y, A.c); kind = o['kind']; push = solid(b, A, H, far, o.get('gap', .004)); seed = zlib.crc32(f"{b.p}{kind}{o.get('hem', 0)}".encode()) % 1000; rnd = np.random.default_rng(seed); place = lambda a, r, y: np.stack([np.sin(a) * r, np.broadcast_to(y, a.shape), mid(y) + np.cos(a) * r], -1)
    if kind == 'drape':
        ys, aa = np.linspace(max(.02, hem - .04), y0 - .02, 44), -math.pi + np.arange(96) / 96 * 2 * math.pi; lean = Lean(b, A, y0); boot = Q['boots']['P'][Q['boots']['P'][:, 1] > max(.12, hem - .02)] if 'boots' in Q else None; place = lambda a, r, y: np.stack([np.sin(a) * r + lean(np.asarray(y, 'f8'))[0], np.broadcast_to(y, a.shape), lean(np.asarray(y, 'f8'))[1] + np.cos(a) * r], -1); both = np.stack([hull(b, A, H, far, aa, y, .0, lean, boot) for y in ys])
        for _ in range(4): both[1:-1] = (both[:-2] + 2 * both[1:-1] + both[2:]) / 4
        for i in range(len(ys) - 2, -1, -1): both[i] = np.maximum(both[i], both[i + 1] * .985 - .001)   # it falls from the hips, it does not follow the legs in
        push = solid(b, A, H, far, o.get('gap', .004), (ys, both + .004, lean)); n = o.get('n', 256); a = -math.pi + np.arange(n) / n * 2 * math.pi; R0 = at(r0, a); C0 = np.linalg.norm(np.diff(place(np.append(a, a[0]), np.append(R0, R0[0]), y0), axis=0), axis=1); m = int(np.clip((y0 - hem) / .0125, 24, 84)); long_ = (y0 - hem) * o.get('long', 1.02); s_ = np.linspace(0, long_, m); full, gather = o.get('full', .55), o.get('gather', 1.0); W = gather + full * 2 * math.pi * s_ / C0.sum()
        for at_, more_ in o.get('tiers', []): W = np.where(s_ / long_ >= at_, W * more_, W)
        lu = C0[None] * W[:, None]; lu[0] = C0; lv = np.full((m - 1, 1), long_ / (m - 1)); out_ = np.minimum(np.maximum.accumulate((W * C0.sum() - C0.sum()) / (2 * math.pi)), s_ * .93); dr = np.diff(out_, prepend=0); dy = np.sqrt(np.maximum(np.diff(s_, prepend=0) ** 2 - dr ** 2, 1e-8)); Y = y0 - np.cumsum(dy) + dy[0]; k = o.get('folds', 11); wave = sum(np.sin(a * (k + d) + rnd.uniform(0, 6.3)) for d in (-2, 0, 1, 3)) / 4; X = np.stack([place(a, R0 + out_[i] + wave * .03 * min(1, s_[i] / .15) * min(1, o.get('full', .55) + gather - 1 + .2), Y[i]) for i in range(m)]); X[0] = place(a, R0, y0)
        for _ in range(3): push(X); X[0] = place(a, R0, y0)
        X = Drape(X, lu, np.broadcast_to(lv, (m - 1, n)), push, lean, bend=o.get('bend', 1.5e-4), seed=seed).run(o.get('seconds', 2.2)); g = X.copy()
        for _ in range(2): g[1:-1] = (g[:-2] + 2 * g[1:-1] + g[2:]) / 4; g = (np.roll(g, 1, 1) + 2 * g + np.roll(g, -1, 1)) / 4; g[0] = X[0]
        X = g; U = np.arange(n) / n; skip = None; cu = np.cumsum(lu, 1) - lu[:, :1]; cu = cu - cu[:, n // 2:n // 2 + 1]; cv = np.repeat(s_[:, None], n, 1)
    else:
        m = int(np.clip((y0 - hem) / .015, 20, 60)); Y = np.linspace(y0, hem, m); V = np.linspace(0, 1, m); base = 180; aa = -math.pi + np.arange(base) / base * 2 * math.pi; flare = o.get('flare', .05); B = np.stack([hull(b, A, H, far, aa, y, .006) for y in Y])
        for _ in range(3 if kind != 'pencil' else 24): B[1:-1] = (B[:-2] + 2 * B[1:-1] + B[2:]) / 4
        if kind != 'pencil':
            for i in range(1, m): B[i] = np.maximum(B[i], B[i - 1] + (.0 if kind != 'aline' else (Y[i - 1] - Y[i]) * .10))   # it hangs straight down from its widest place
        B = B + flare * step(V * .9)[:, None] * V[:, None] ** .5; w = step(V / .16)[:, None]; B = at(r0, aa)[None] * (1 - w) + np.maximum(B, at(r0, aa)[None] * .98) * w; B[0] = at(r0, aa)
        for _ in range(2): B[1:-1] = (B[:-2] + 2 * B[1:-1] + B[2:]) / 4
        rad = lambda i, a: np.interp(a, aa, B[i], period=2 * math.pi)
        if kind in ('pleat', 'kilt'):
            N = o.get('n', 28); face, back = 7, 3; fr = np.concatenate([np.linspace(0, 1, face), np.linspace(1, 0, back + 1)[:-1]]); lift = fr; per = len(fr); k = np.repeat(np.arange(N), per); f = np.tile(np.concatenate([np.linspace(0, 1, face), np.linspace(1, 1, back)]), N); ret = np.tile(np.concatenate([np.zeros(face), 1 - np.linspace(1, 0, back + 1)[:-1]]), N); h_ = np.tile(lift, N); n = N * per; vary = rnd.normal(size=(N, 3)); X = np.empty((m, n, 3)); U = (k + f) / N; mask = np.ones(n)
            for i in range(m):
                v = V[i]; a = -math.pi + (k + f + .0) / N * 2 * math.pi; ov = (.42 * (1 - .75 * v)) * (1 + .15 * vary[k, 0]); am = np.clip(1.15 * (1 - np.abs(np.angle(np.exp(1j * a)) if False else 0)), 0, 1) if False else 1
                if kind == 'kilt': am = step((np.abs(a) - .80) / .10)   # the front lies flat
                deep = (.0045 + o.get('deep', .012) * v ** 1.2) * (1 + .18 * vary[k, 1]) * am; a2 = a + (ov * am * h_ * (1 - ret) + ov * am * ret * h_) / N * 2 * math.pi * .5; a2 = np.where(ret > 0, a + ov * am * h_ / N * math.pi, a2); r = rad(i, a2) + deep * h_ + v ** 1.5 * (.006 * vary[k, 2] + .007 * np.sin(3 * a + vary[0, 0]) + .005 * np.sin(5 * a + vary[1, 0])); X[i] = place(a2, r, Y[i]) + np.array([0, 1, 0]) * ((v ** 3) * .004 * np.sin(4 * a + vary[2, 0]))[:, None]
            X[0] = place(-math.pi + U * 2 * math.pi, rad(0, -math.pi + U * 2 * math.pi) + .0008 * h_, Y[0]); skip = np.zeros(n, bool); skip[face - 1::per] = True; ring = np.linalg.norm(np.diff(X[m // 3], axis=0, append=X[m // 3][:1]), axis=1); c_ = np.concatenate([[0], np.cumsum(ring)[:-1]]); cu = np.repeat((c_ - c_[np.argmin(np.abs(U - .5))])[None], m, 0); cv = np.repeat((y0 - Y)[:, None], n, 1)
        else:
            n = o.get('n', 192); a = -math.pi + np.arange(n) / n * 2 * math.pi; ph = rnd.uniform(0, 6.3, 6); wave = (np.sin(5 * a + ph[0]) + .8 * np.sin(8 * a + ph[1]) + .5 * np.sin(11 * a + ph[2])) * o.get('wave', .005); drag_ = np.zeros((m, n))
            if kind == 'pencil': drag_ = np.stack([.0016 * np.sin(Y[i] * 95 + 2.2 * np.cos(a * 2) + ph[3]) * np.exp(-((Y[i] - T[0]) / .07) ** 2) * (np.cos(a) > 0) * np.cos(a) for i in range(m)])
            X = np.stack([place(a, rad(i, a) + wave * V[i] ** 1.4 + drag_[i], Y[i]) for i in range(m)]); X[:, :, 1] += (V ** 2)[:, None] * .004 * np.sin(3 * a + ph[4]); U = np.arange(n) / n; skip = None; ring = np.linalg.norm(np.diff(X[m // 3], axis=0, append=X[m // 3][:1]), axis=1); c_ = np.concatenate([[0], np.cumsum(ring)[:-1]]); cu = (c_ - c_[n // 2])[None] * (np.linalg.norm(np.diff(X, axis=1, append=X[:, :1]), axis=2).sum(1) / ring.sum())[:, None]; cv = np.repeat((y0 - Y)[:, None], n, 1)
    # one piece: cloth, hem turned in, band
    I, _ = rows(X); c = n; keepq = np.ones(len(I), bool)
    if skip is not None: j = np.tile(np.arange(c), len(I) // c); keepq = ~skip[j]
    V = np.linspace(0, 1, m); around, along = np.tile(U, m), np.repeat(V, n); P = X.reshape(-1, 3); Z = [(P, I[keepq], np.zeros((keepq.sum(), 3, 2)), around, along, np.zeros(len(P)), cu.ravel(), cv.ravel())]
    e = X[-1]; N = normals(P, I[keepq])[-n:]; into = unit(X[-2] - X[-1]); th = o.get('thick', .0014); R = np.stack([e, e - N * th * .5 - into * .0006, e - N * th + into * .0006, e - N * th * 1.2 + into * .022]); I2, _ = rows(R); q2 = np.ones(len(I2), bool) if skip is None else ~skip[np.tile(np.arange(c), len(I2) // c)]; k2 = len(R); Z.append((R.reshape(-1, 3), I2[q2], np.zeros((q2.sum(), 3, 2)), np.tile(U, k2), np.repeat([1, 1, .997, .97], n), np.repeat([0, 0, 2, 2], n) * 1., np.tile(cu[-1], k2), np.tile(cv[-1], k2)))
    nb = 128; a = -math.pi + np.arange(nb) / nb * 2 * math.pi; up = o.get('proud', .0032); prof = [(0, -.006, .0004), (0, -.0025, up * .8), (0, .0015, up), (.25, 0, up), (.5, 0, up), (.75, 0, up), (1, -.0015, up), (1, .0008, up * .6), (1, -.002, -.0012), (1, -.024, -.0030)]; G = np.stack([place(a, at(r0, a) * (1 - f) + at(r1, a) * f + d, y0 + h * f + dy) for f, dy, d in prof]); I3, _ = rows(G); Z.append((G.reshape(-1, 3), I3, np.zeros((len(I3), 3, 2)), np.tile(np.arange(nb) / nb, len(prof)), np.repeat([f for f, _, _ in prof], nb) * 1., np.repeat([1] * 8 + [2, 2], nb) * 1., np.tile(a * at(r1, a).mean(), len(prof)), np.repeat([f * h for f, _, _ in prof], nb)))
    ax = lambda M: np.stack([M[:, 0] * 0, M[:, 1], np.interp(M[:, 1], A.y, A.c)], 1) if kind != 'drape' else np.stack([lean(M[:, 1])[0], M[:, 1], lean(M[:, 1])[1]], 1); F = []
    for i, z in enumerate(Z):
        I = z[1]; g = z[2]; M = z[0][I].mean(1); Nn = np.cross(z[0][I[:, 1]] - z[0][I[:, 0]], z[0][I[:, 2]] - z[0][I[:, 0]]); d = (Nn * (M - ax(M))).sum(1); w = z[5][I].max(1) < 2 if i else np.ones(len(I), bool)
        if d[w].sum() < 0: I = I[:, [0, 2, 1]]
        # the picture: the front half above, the back half below it; the band is a strip under each
        ar, al = z[3][I], z[4][I]; ar = np.where((ar.max(1) - ar.min(1) > .5)[:, None] & (ar < .5), ar + 1, ar); cx = ar.mean(1); front = (cx > .25) & (cx < .75); u = np.where(front[:, None], (ar - .25) * 2, np.where(cx[:, None] <= .25, ar * 2 + .5, (ar - .75) * 2)); u = .004 + .992 * np.clip(u, 0, 1); lo = np.where(front, .5, 0)[:, None]; v = lo + (.494 - .425 * al if i < 2 else .010 + .044 * al); F.append((z[0], I, np.stack([u, v], -1)) + z[3:])
    out = join(*F); info = dict(o=o, C0=C0.sum() if kind == 'drape' else 0, long=long_ if kind == 'drape' else y0 - hem, cu=cu, y0=y0, y1=y1, hem=hem, band=(a, at(r1, a), at(r0, a)), A=A, X=X, U=U, m=m, n=n, skip=skip, lean=lean if kind == 'drape' else None, boot='boots' in Q); return out, info
def tuck(b, top, st, info):
    """The piece on top goes into the band."""
    A, y1 = info['A'], info['y1']; a_, r1, _ = info['band']; P = top['P']; m = st & (P[:, 1] < y1 + .13); a, r = A.polar(P[m]); lim = np.interp(a, a_, r1, period=2 * math.pi) - .0028; up = np.maximum(0, P[m][:, 1] - y1); lim = lim + .010 * step(up / .03) + np.maximum(0, up - .010) * .75; inner = np.where(np.flatnonzero(m) >= top['outer'], .002, 0); lim = lim - inner; k = np.minimum(1, lim / np.maximum(r, .02)); c = np.interp(P[m][:, 1], A.y, A.c); P[m] = np.stack([P[m][:, 0] * k, P[m][:, 1], c + (P[m][:, 2] - c) * k], 1); f = (P[top['I']][:, :, 1] > y1 - .020).any(1) | ~st[top['I']].all(1); from dress import drop_faces; drop_faces(top, f)

# ---- what lies on the skin: legs, arms, socks, shorts under the skirt
lin = lambda h: np.where((c := np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])) <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def noise3(P, f, s=0):
    q = P * f + 100; i = np.floor(q).astype('i8'); t = q - i; t = t * t * (3 - 2 * t); out = 0; h3 = lambda i, j, k: (((((i * 374761393 + j * 668265263 + k * 2147483647 + s * 1274126177) & 0xffffffff) ^ (((i * 374761393 + j * 668265263 + k * 2147483647 + s * 1274126177) & 0xffffffff) >> 13)) * 1274126177 & 0xffffffff) >> 16 & 0xffff) / 65535.
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): out = out + h3(i[:, 0] + a, i[:, 1] + b, i[:, 2] + c) * np.where(a, t[:, 0], 1 - t[:, 0]) * np.where(b, t[:, 1], 1 - t[:, 1]) * np.where(c, t[:, 2], 1 - t[:, 2])
    return out
def tone(b):
    """The colour of this person's skin (linear): the middle of the hands, for Jade of the face, whose hands are in gloves."""
    if not hasattr(b, 'tone'):
        if not hasattr(b, 'C'): b.C = Body(b.p).C
        from cut import lum, warm
        m = ((b.P[:, 1] > 1.60) & (b.P[:, 1] < 1.72) & (limb(b, ARM) < .1) if b.p == 'jade' else limb(b, ('Hand',)) > .8) & (warm(b.C) > .08) & (lum(b.C) > .35); c = np.median(b.C[m], 0); b.tone = np.clip(c, 0, 1) ** 2.2
    return b.tone
def leg_colour(b, P, t, a, base):
    c = np.tile(base, (len(P), 1)); g = lambda t0, w: np.exp(-((t - t0) / w) ** 2); n = noise3(P, 38, 3) * .6 + noise3(P, 90, 5) * .4 - .5; warm_ = .20 * g(.98, .07) * (np.cos(a) > 0) * np.cos(a) + .12 * g(1.95, .09) + .10 * step((t - 2.0) / .3) + .06 * n; c = c * (1 + .10 * n)[:, None] * (1 - .16 * g(1.02, .10) * np.clip(-np.cos(a), 0, 1))[:, None]; return np.clip(c * (1 + warm_[:, None] * np.array([.16, -.42, -.36])), 0, 1)
def nearest_of(P, X, k=1):
    t = KDTree(len(P)); [t.insert(p, i) for i, p in enumerate(P)]; t.balance(); return np.array([t.find(x)[1] for x in X])
def dense(b, i): W = np.zeros((len(i), len(b.names))); np.add.at(W, (np.arange(len(i))[:, None], b.J[i]), b.W[i]); return W
def body_weights(b, P, sides=True):
    """How the joints pull a place near the body: from the nearest place of the same leg."""
    y = b.P[:, 1]; low = np.where((y < BODY[b.p]['y'][3] + .05) & (np.abs(b.P[:, 0]) < .40) & (limb(b, ARM) < .02))[0]; low = low[::max(1, len(low) // 60000)]; W = np.zeros((len(P), len(b.names)))
    for k in (1, -1): m = P[:, 0] * k >= 0; own = low[b.P[low][:, 0] * k > -.004]; W[m] = dense(b, own[nearest_of(b.P[own], P[m])]) if m.any() else 0
    return W
def cut_leg(b, P):
    """How far down the thigh a place is: 0 hip, 1 knee."""
    out = np.empty(len(P))
    for sd in SIDES: k = 1 if sd == 'Left' else -1; m = P[:, 0] * k >= 0; U, K = b.at[sd + 'UpLeg'], b.at[sd + 'Leg']; d = K - U; out[m] = (P[m] - U) @ d / (d @ d)
    return out
def shorten(b, q, at, wide=.010):
    """Trousers become shorts. at: where on the thigh they end, 0 hip, 1 knee"""
    n = q['outer']; F = (q['I'] < n).all(1); P = q['P']; t = cut_leg(b, P); 
    for sd in SIDES: k = 1 if sd == 'Left' else -1; m = (P[:, 0] * k >= 0); U, K = b.at[sd + 'UpLeg'], b.at[sd + 'Leg']; c = U + t[m][:, None] * (K - U); d = P[m] - c; r = np.linalg.norm(d, axis=1, keepdims=True); f = step((t[m] - .15) / (at - .10)); P[m] = c + d * (1 + wide * f[:, None] / np.maximum(r, .03))
    P2, I2, uv2, edge, own = snip(P, q['I'][F], q['uv'][F], at - t, q['own']); keep_ = q['P'][n:]; P3, I3, uv3, own3 = turned(P2, I2, uv2, edge, own, thick=.0030, deep=.030); inner = np.where((q['I'] >= n).any(1))[0]; lin_ = q['I'][inner]; up = (cut_leg(b, P)[lin_] < .1).all(1); lin_ = lin_[up]; u = np.unique(lin_); to = np.full(len(P), -1); to[u] = np.arange(len(u)) + len(P3); q.update(P=np.concatenate([P3, P[u]]), I=np.concatenate([I3, to[lin_]]), uv=np.concatenate([uv3, q['uv'][inner][up]]), own=np.concatenate([own3, q['own'][u]]), outer=len(P2), short=at); return q
def under(b, folder, bodies, colour, at=.46):
    """Plain dark shorts below every skirt."""
    from dress import piece
    q = piece(b, 'slim', folder, {'ease': .002}, bodies); n = q['outer']; F = (q['I'] < n).all(1); P = q['P'][:n]; I = q['I'][F]; P = soften(P, I, np.full(n, .6), 40); t = cut_leg(b, P); N = normals(P, I); P = P - N * .007; Z = snip(P, I, q['uv'][F], np.minimum(at - t, (BODY[b.p]['y'][2] - .03 - P[:, 1]) * 4)); P, I, uv = turned(*Z, thick=.0012, deep=.006); return dict(name='under', P=P, I=I, C=np.tile(lin(colour), (len(P), 1)), rough=.9, W=body_weights(b, P))
ARMS = dict(t=[-.1, .15, .35, .6, .85, 1.0, 1.15, 1.35, 1.6, 1.82, 1.95, 2.05], front=[.046, .0465, .0455, .0430, .0375, .0355, .0375, .0355, .0300, .0245, .0222, .0215], back=[.046, .0470, .0450, .0405, .0365, .0365, .0365, .0335, .0285, .0235, .0218, .0215], outer=[.046, .0475, .0440, .0395, .0370, .0385, .0405, .0385, .0320, .0268, .0262, .0265], inner=[.044, .0420, .0405, .0385, .0365, .0370, .0365, .0340, .0300, .0258, .0252, .0255])
def arm(b, side, tops):
    """A bare arm: rings from inside the sleeve down over the wrist, where it takes the shape of the hand that is there."""
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    from skin import keep
    k = 1 if side == 'Left' else -1; A, E, H = [b.at[side + q].copy() for q in ('Arm', 'ForeArm', 'Hand')]; z = {'robin': 1.0, 'pixels': 1.10, 'jade': .97, 'd': 1.2}[b.p]; n = 64; a = -math.pi + np.arange(n) / n * 2 * math.pi; fore = np.linalg.norm(H - E); dh = (H - E) / fore; b.kept = own = b.kept if hasattr(b, 'kept') else keep(b); hand = own & (b.P[:, 0] * k > .1) & (limb(b, ('Hand', 'ForeArm')) > .5) & (limb(b, ('Thumb', 'Index', 'Middle', 'Ring', 'Little')) < .3); X = b.P[hand]; th = (X - E) @ dh / fore; start = np.percentile(th, 1) if b.p != 'jade' else 1.0; last = 1 + max(.02, start - 1 + .055) if b.p != 'jade' else 2.10 - 1; T = np.concatenate([np.linspace(-.05, .8, 22)[:-1], np.linspace(.8, 1.2, 25)[:-1], np.linspace(1.2, 1 + last, 34)])
    p = lambda x: np.where((x < 1)[:, None], A + (E - A) * x[:, None], E + (H - E) * (x - 1)[:, None]); w = np.linspace(-.14, .14, 9); line = lambda t: sum(p(np.asarray(t, 'f8') + q) for q in w) / 9; C = line(T); d = unit(line(T + .01) - line(T - .01))
    f0 = np.array([0, 0, 1.]); ring = X[np.abs(th - (start + .03)) < .035] if b.p != 'jade' else X[:0]
    if len(ring) > 30: R0 = ring - ring.mean(0); R0 = R0 - (R0 @ dh)[:, None] * dh; thin = np.linalg.svd(R0, full_matrices=False)[2][1]; thin = thin - (thin @ dh) * dh; thin *= np.sign(thin @ f0) or 1; f1 = unit(thin[None])[0]
    else: f1 = unit((f0 - (f0 @ dh) * dh)[None])[0]
    g = step((T - 1.15) / .75)[:, None]; f = f0 * (1 - g) + f1 * g; f = unit(f - (f * d).sum(1, keepdims=True) * d); o = np.cross(d, f); o *= np.sign((o[:20] @ np.array([k, 0, 0.])).sum()); c, q = np.cos(a), np.sin(a); G = lambda K: (curve(T, ARMS['t'], ARMS[K]) * z)[:, None]; rx = np.where(q > 0, G('outer'), G('inner')); ry = np.where(c > 0, G('front'), G('back')); B = lambda t0, w_, a0, wa, h: h * np.exp(-((T[:, None] - t0) / w_) ** 2 - (np.angle(np.exp(1j * (a[None] - a0))) / wa) ** 2)
    r = 1 / np.sqrt((c / ry) ** 2 + (q / rx) ** 2) + B(.25, .22, 1.5, .7, .0026) + B(.55, .22, .1, .6, .0022) + B(.5, .25, math.pi, .6, .0016) + B(1.0, .05, 2.75, .32, .0040) - B(.99, .06, .1, .5, .0022) + B(1.18, .14, .95, .6, .0026) + B(1.93, .045, 2.3, .4, .0022)
    if len(ring) > 30:   # around the hand's own edge
        near = X[(th > start - .02) & (th < start + .075)]; V = near - C[-1]; aa = np.arctan2((V @ o[-1]), (V @ f[-1])); rr = np.hypot(V @ o[-1], V @ f[-1]); want = np.array([np.percentile(rr[m], 70) if (m := np.abs(np.angle(np.exp(1j * (aa - x)))) < .22).any() else np.nan for x in a]); ok = ~np.isnan(want); want = np.interp(a, a[ok], want[ok], period=2 * math.pi); w9 = np.exp(-np.arange(-5, 6) ** 2 / 10); w9 /= w9.sum(); want = sum(w9[i + 5] * np.roll(want, i) for i in range(-5, 6)); h = step((T - (1 + start - .16)) / .17)[:, None]; r = r * (1 - h) + (want + .0010) * h; r[-1] = want - .0022
    top = tops; tree = BVHTree.FromPolygons(top['P'].tolist(), top['I'].tolist()); R = np.empty((len(T), n, 3))
    for i in range(len(T)):
        D = np.cos(a)[:, None] * f[i] + np.sin(a)[:, None] * o[i]
        if T[i] < .85:
            lim = np.array([h_[3] if (h_ := tree.ray_cast(Vector(C[i]), Vector(x), .12))[0] else 9. for x in D]) - .0035; lim = np.minimum.reduce([np.roll(lim, s_) for s_ in (-2, -1, 0, 1, 2)]); r[i] = np.minimum(r[i], np.maximum(lim, .012))
        R[i] = C[i] + D * r[i][:, None]
    P = R.reshape(-1, 3); I, uv = rows(R); I, uv = outward(P, I, uv, lambda m: C[np.linalg.norm(m[:, None] - C[None], axis=-1).argmin(1)]); tt, an = np.repeat(T, n), np.tile(a, len(T)); base = tone(b); nn = noise3(P, 42, 6) - .5; col = np.tile(base, (len(P), 1)) * (1 + .10 * nn)[:, None]; col = col * (1 + (.10 * np.exp(-((tt - 1.0) / .07) ** 2) * (np.cos(an) < 0))[:, None] * np.array([.3, -.8, -.7]))
    if len(ring) > 30:   # and in its colour there
        c1 = np.clip(np.median(b.C[hand][(th > start) & (th < start + .12)], 0), 0, 1) ** 2.2; g = step((tt - (1 + start - .30)) / .28)[:, None]; col = col * (1 - g) + c1 * g
    m = b.P[:, 0] * k > .05; m &= limb(b, ARM) > .5; i = np.where(m)[0]; i = i[::max(1, len(i) // 30000)]; t_ = KDTree(len(i)); [t_.insert(b.P[j], q_) for q_, j in enumerate(i)]; t_.balance(); W = np.zeros((len(T), n, len(b.names)))
    for u in range(len(T)):
        for v_ in range(0, n, 4):
            for _, j, _ in t_.find_n(R[u, v_], 6): np.add.at(W[u, v_ // 4 * 4], b.J[i[j]], b.W[i[j]] / 6.)
    for v_ in range(n): lo_ = v_ // 4 * 4; W[:, v_] = W[:, lo_] if v_ % 4 == 0 else W[:, v_]
    for v_ in range(n):
        lo_, e_ = v_ // 4 * 4, v_ % 4 / 4
        if e_: W[:, v_] = W[:, lo_] * (1 - e_) + W[:, (lo_ + 4) % n] * e_
    for _ in range(4): W[1:-1] = (W[:-2] + 2 * W[1:-1] + W[2:]) / 4; W = (np.roll(W, 1, 1) + 2 * W + np.roll(W, -1, 1)) / 4
    return dict(name='arm', P=P, I=I, C=np.clip(col, 0, 1), rough=.62, skin=True, W=W.reshape(len(P), -1))
def arms(b, folder, bodies):
    """Bare arms, with the shape of real ones, in the colour of this person's skin."""
    d = np.load(f'{folder}/../cut/bare.npz'); a = bodies.get('d') or bodies.setdefault('d', Body('d', False)); a.C = a.C if hasattr(a, 'C') else Body('d').C; P, I, own = d['P'], d['I'], d['own']; f = fit('bare', b, f'{folder}/../cut', .0, bodies=bodies)
    C = np.clip(a.C[own], 0, 1) ** 2.2; C = C / np.maximum(np.median(C, 0), .02); C = np.clip(1 + (C - 1) * .8, .45, 1.5) * tone(b); q = dict(a=a, own=own); return dict(name='arms', P=f['P'], I=I, C=np.clip(C, 0, 1), rough=.62, skin=True, a=a, own=own)
def socks(b, Q, L, o):
    """Knitted, a little thicker than the leg. o: { top: how high (1 knee, 2 ankle), cols: [ground, stripes], bars: [[from, to], ...] measured from the top in cm }"""
    out = []; n = 96; a = -math.pi + np.arange(n) / n * 2 * math.pi; shoe = next((Q[g] for g in ('dshoe', 'sneak', 'boots') if g in Q), None); top = o['top']
    for sd in SIDES:
        l = Limb(b, sd); long_ = np.linalg.norm(l.A - l.K); t = np.concatenate([[top, top - .004, top - .002, top + .004, top + .010], np.linspace(top + .02, 2, max(12, int((2 - top) * 70)))]); off = np.concatenate([[.0002, .0012, .0026, .0034, .0034], np.full(len(t) - 5, .0026)]); off = off + .0010 * step((top + .035 / long_ - t) / .01); 
        if shoe is None: t = np.concatenate([t, np.linspace(2, 3, 22)[1:], np.linspace(3, 4, 26)[1:]]); off = np.concatenate([off, np.full(46, .0018)])
        if o.get('shod'): off = off + (.0004 - off) * step((t - 1.95) / .15); k_ = t < 3.5; t, off = t[k_], off[k_]
        rib = np.cos(a * 48)[None] * np.where(t < top + .16, .00030, .00018)[:, None]; heel = .0055 * step((t - 2.06) / .10)[:, None] * step((.25 - np.cos(a)) / .5)[None] if o.get('shod') else 0.; R = l.at(t[:, None], a[None], off[:, None] + rib - heel)
        if shoe is not None: R = L_into(b, sd, shoe, R, t); R = R[:, :]
        P = R.reshape(-1, 3); I, uv = rows(R); c = l.line(np.linspace(0, 2, 40)); I, uv = outward(P, I, uv, lambda m: c[np.abs(m[:, None, 1] - c[None, :, 1]).argmin(1)]); T = np.repeat(t, n); cm = (T - top) * long_ * 100; C = np.tile(lin(o['cols'][0]), (len(P), 1))
        for x, y in o.get('bars', []): m = (cm > x) & (cm < y); C[m] = lin(o['cols'][1])
        C = C * (1 + .16 * np.tile(np.cos(a * 48), len(t)))[:, None] * (.93 + .14 * noise3(P, 60, 9))[:, None]; out.append(dict(name='sock', P=P, I=I, C=np.clip(C, 0, 1), rough=.95))
    return out
SKINLESS = {}
def sewn(b, Q, spec, folder, bodies):
    """Everything on the skin and on the feet: a list of pieces with colours of their own. Q gets the light shoes' shape for what comes after."""
    out = []; o = spec.get('legs')
    if o is not None:
        cut = next((spec[g]['cut'] for g in ('slim', 'jeans', 'cargo') if g in spec and spec[g].get('cut')), 0); P, I, uv, t, a, side = legs(b, Q, dict({'from': max(.10, cut - .48)}, **o, shod='shoes' in spec)); base = tone(b); tint = o.get('tights')
        if tint:   # thin cloth lets the skin through where one looks straight at it; how much: o.thin
            c = lin(tint); thin = o.get('thin', 0); stretch = np.exp(-((t - .98) / .10) ** 2) * (np.cos(a) > 0) + .5 * np.exp(-((t - 1.32) / .2) ** 2); C = c + (leg_colour(b, P, t, a, base) - c) * (thin * (1 + .35 * stretch))[:, None]; C = C * (.94 + .12 * noise3(P, 70, 4))[:, None]
        else: C = leg_colour(b, P, t, a, base)
        out.append(dict(name='legs', P=P, I=I, C=np.clip(C, 0, 1), rough=.80 if tint else .58, skin=not tint, W=body_weights(b, P)))
        if o.get('socks'): out += [dict(x, W=body_weights(b, x['P'])) for x in socks(b, Q, None, dict(o['socks'], shod='shoes' in spec))]
        if 'skirt' in spec: out.append(under(b, folder, bodies, o.get('under', '#141417')))
    if 'shoes' in spec:
        k = spec['shoes']; P, I, uv, part = footwear(b, k); c, s_ = lin(k.get('col', '#17161a')), lin(k.get('sole', '#0d0c0d')); C = np.where(part[:, None] > .5, s_, np.where(np.abs(part - .3)[:, None] < .1, c * .25, c)); C = C * (.90 + .20 * noise3(P, 55, 2))[:, None] * (1 - .35 * np.exp(-((P[:, 1] - .012) / .004) ** 2) * (part < .5))[:, None]; out.append(dict(name='shoes', P=P, I=I, C=np.clip(C, 0, 1), rough=k.get('rough', .34), W=body_weights(b, P)))
        if k.get('buckle'):
            for sd in SIDES: l = Limb(b, sd); F = l.F / .25; c0 = np.array([l.A[0], 0, l.A[2]]) + l.v * .056 * F; box = []
    if 'arms' in spec: out += [arms(b, folder, bodies)] if b.p == 'd' else [arm(b, sd, next(Q[g] for g in ('vest', 'tee') if g in Q)) for sd in SIDES]
    if 'skirt' in Q:   # what is below the cloth stays below it, in the deepest fold too
        i = Q['skirt']['info']; X, A = i['X'], i['lean'] or i['A']; m, n = X.shape[:2]; a, r = A.polar(X.reshape(-1, 3)); a, r, y = a.reshape(m, n), r.reshape(m, n), X[..., 1]; NA, NY = 60, 40; ys = np.linspace(y.min(), y.max(), NY); G = np.full((NY, NA), 9.); np.minimum.at(G, (np.clip(((y - ys[0]) / (ys[1] - ys[0]) + .5).astype(int), 0, NY - 1), ((a + math.pi) / (2 * math.pi) * NA).astype(int) % NA), r)
        for _ in range(4): G = np.where(G < 9, G, np.minimum(np.minimum(np.roll(G, 1, 0), np.roll(G, -1, 0)), np.minimum(np.roll(G, 1, 1), np.roll(G, -1, 1))))
        for ax in (0, 1): G = np.minimum(G, np.minimum(np.roll(G, 1, ax), np.roll(G, -1, ax))) if ax else np.minimum(G, np.minimum(np.concatenate([G[:1], G[:-1]]), np.concatenate([G[1:], G[-1:]])))
        for e in out:
            if e['name'] not in ('under', 'legs'): continue
            P = e['P']; a, r = A.polar(P); most = G[np.clip(((P[:, 1] - ys[0]) / (ys[1] - ys[0]) + .5).astype(int), 0, NY - 1), ((a + math.pi) / (2 * math.pi) * NA).astype(int) % NA] - (.011 if e['name'] == 'under' else .013); low_ = step((P[:, 1] - ys[0]) / .05); f = np.where(P[:, 1] < y.max() - .004, np.minimum(1, most / np.maximum(r, .01)), 1); f = 1 + (f - 1) * low_
            for _ in range(3): f = np.minimum(f, soften(np.stack([f, f, f], 1), e['I'], np.full(len(f), .6), 2)[:, 0])
            u, c = A(P[:, 1]) if i['lean'] else (0., np.interp(P[:, 1], A.y, A.c)); e['P'] = np.stack([u + (P[:, 0] - u) * f, P[:, 1], c + (P[:, 2] - c) * f], 1)
    return out
# ---- the grid a skirt hangs on: src/outfit/drape.js moves it
COLS = 24
def hanger(b, q, info, top):
    """Places on the cloth, in rows from the upper edge of the band to the hem, and how the joints would carry them."""
    X, U, m, n = info['X'], info['U'], info['m'], info['n']; long_ = np.linalg.norm(np.diff(X, axis=0), axis=2).mean(1).sum(); R = int(np.clip(round(long_ / .085) + 1, 4, 9)); V = np.linspace(0, 1, m); G = np.empty((R + 1, COLS, 3)); wide = np.empty((R + 1, COLS)); a_, r1, r0 = info['band']; A = info['A']; seg = np.linalg.norm(np.diff(X, axis=1, append=X[:, :1]), axis=2)
    for c in range(COLS): a = -math.pi + c / COLS * 2 * math.pi; r = np.interp(a, a_, r1, period=2 * math.pi); G[0, c] = [np.sin(a) * r, info['y1'], np.interp(info['y1'], A.y, A.c) + np.cos(a) * r]
    for k in range(R):
        v = k / (R - 1); wv = np.exp(-((V - v) / (.35 / (R - 1))) ** 2) if 0 < k < R - 1 else np.exp(-((V - v) / .02) ** 2); wv /= wv.sum(); ring = (X * wv[:, None, None]).sum(0); sg = (seg * wv[:, None]).sum(0)
        for c in range(COLS): d = np.abs((U - c / COLS + .5) % 1 - .5) * COLS; w = np.clip(1.1 - d, 0, None) * (np.concatenate([np.diff(np.append(U, U[0] + 1))]) + 1e-6); G[k + 1, c] = (ring * w[:, None]).sum(0) / w.sum(); s_ = ((U - c / COLS) % 1) * COLS; wide[k + 1, c] = sg[s_ < 1].sum()
    wide[0] = np.linalg.norm(np.roll(G[0], -1, 0) - G[0], axis=1); P = G.reshape(-1, 3); W = np.zeros((len(P), len(b.names))); low = body = None
    for k in (1, -1):
        Y = P.copy(); s_ = step((P[:, 0] * k / .075 + 1) / 2); Y[:, 0] = np.where(Y[:, 0] * k < .03, .03 * k, Y[:, 0]); W += body_weights(b, Y) * s_[:, None]
    D = np.zeros((len(P), len(b.names))); i = nearest_of(top['P'], P[:2 * COLS]); np.add.at(D, (np.arange(2 * COLS)[:, None], top['J'][i]), top['W'][i] / 255.); W = W.reshape(R + 1, COLS, -1); W[:2] = D[:2 * COLS].reshape(2, COLS, -1)
    for _ in range(3): Z = W.copy(); Z[2:-1] = (W[1:-2] + 2 * W[2:-1] + W[3:]) / 4; Z[2:] = (np.roll(Z[2:], 1, 1) + 2 * Z[2:] + np.roll(Z[2:], -1, 1)) / 4; W = Z
    u, v = q['around'] % 1, q['along']; cloth_ = q['part'] != 1; band_ = q['band']; x = u * COLS; c0 = np.floor(x).astype(int) % COLS; f = x - np.floor(x); y = np.where(band_, 1 - v, 1 + np.clip(v, 0, 1) * (R - 1)); r0_ = np.clip(np.floor(y).astype(int), 0, R - 1); g = np.clip(y - r0_, 0, 1); J = np.stack([r0_ * COLS + c0, r0_ * COLS + (c0 + 1) % COLS, (r0_ + 1) * COLS + c0, (r0_ + 1) * COLS + (c0 + 1) % COLS], 1); w = np.stack([(1 - f) * (1 - g), f * (1 - g), (1 - f) * g, f * g], 1); wi = np.round(w * 255).astype(int); wi[np.arange(len(wi)), wi.argmax(1)] += 255 - wi.sum(1)
    return dict(rows=R + 1, cols=COLS, P=P, W=W.reshape(len(P), -1), wide=wide), J, wi
def crevices(P, I, at, N, rays=20, far=.10, seed=3):
    """How much light reaches every place: rays into the open."""
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    T = BVHTree.FromPolygons(P.tolist(), I.tolist()); g = np.random.default_rng(seed); D = unit(g.normal(size=(rays, 3))); out = np.empty(len(at))
    for i, (p, n) in enumerate(zip(at, N)): d = unit(D * .98 + n); o = Vector((p + n * .0015).tolist()); hit = 0; [hit := hit + (1 - (h[3] / far)) for x in d if (h := T.ray_cast(o, Vector(x.tolist()), far))[0]]; out[i] = 1 - hit / rays
    return out
