# What somebody has on over the clothes: a sweater tied around the waist, a necktie, rolled-up sleeves, a bag over one shoulder.
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from extra import *
from extra import grid, outwards, blob, calm_grid, patch, lin
from sew import noise3
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
TAU = 2 * math.pi
S_ = lambda x, p: np.sign(x) * np.abs(x) ** p

class Cloth:
    """The outside of a skirt, over all its folds: places are given by angle (0 in front) and height."""
    def __init__(s, q):
        i = q['info']; s.A = i['A']; s.y1, s.y0, s.hem = i['y1'], i['y0'], i['hem']; s.a, s.r1, s.r0 = i['band']; X = i['X']; m, n = X.shape[:2]; a, r = s.A.polar(X.reshape(-1, 3)); a, r = a.reshape(m, n), r.reshape(m, n); s.N = 96; R = np.zeros((m, s.N)); j = ((a + math.pi) / TAU * s.N).astype(int) % s.N
        for k in range(m): np.maximum.at(R[k], j[k], r[k])
        for _ in range(4): R = np.where(R > 0, R, np.maximum(np.roll(R, 1, 1), np.roll(R, -1, 1)))
        R = np.maximum(R, np.maximum(np.roll(R, 1, 1), np.roll(R, -1, 1)))
        for _ in range(3): R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4
        s.R = R; s.Y = X[..., 1].mean(1)
    def r(s, a, y):
        a, y = np.broadcast_arrays(a, y); a = np.angle(np.exp(1j * a)); f = np.clip((y - s.y0) / (s.y1 - s.y0), 0, 1); up = np.interp(a, s.a, s.r1, period=TAU) * f + np.interp(a, s.a, s.r0, period=TAU) * (1 - f); u = (a + math.pi) / TAU * s.N - .5; i = np.floor(u).astype(int); g = u - i; v = np.interp(-y, -s.Y, np.arange(len(s.Y))); k = np.minimum(v.astype(int), len(s.Y) - 2); h = v - k; q = lambda k, i: s.R[k, i % s.N]; lo = (q(k, i) * (1 - g) + q(k, i + 1) * g) * (1 - h) + (q(k + 1, i) * (1 - g) + q(k + 1, i + 1) * g) * h; w = step((s.y0 + .004 - y) / .02); return up * (1 - w) + np.maximum(lo, up * .9) * w
    def at(s, a, y, off): a, y, off = np.broadcast_arrays(a, y, off); r = s.r(a, y) + off; return np.stack([np.sin(a) * r, y, np.interp(y, s.A.y, s.A.c) + np.cos(a) * r], -1)
    def hold(s, P):
        """How the grid of the skirt carries a point: around, along, and whether it is on the band."""
        a, _ = s.A.polar(P); on = P[:, 1] >= s.y0; return (a + math.pi) / TAU, np.where(on, (P[:, 1] - s.y0) / (s.y1 - s.y0), (s.y0 - P[:, 1]) / (s.y0 - s.hem)), on
def cable(u, v, col=.046, turn=.052):
    """Cable stitch: u across, v along, metres. Height 0..1."""
    x = (u / col + .5) % 1 - .5; k = np.sin(v / turn * TAU); a = np.exp(-((x - .15 * k) / .105) ** 2); b_ = np.exp(-((x + .15 * k) / .105) ** 2); over = np.cos(v / turn * TAU) > 0; h = np.where(over, np.maximum(a, b_ * .72), np.maximum(a * .72, b_)); rib = .55 * np.exp(-((np.abs(x) - .40) / .045) ** 2); return np.maximum(h, rib)
def ribs(u, w=.0062): return .5 + .5 * np.cos(u / w * TAU)
def wool(c, P, h):
    """Heather grey: light on the stitches, dark between them."""
    return c * ((.50 + .55 * h) * (.88 + .24 * noise3(P, 420, 6)) * (.95 + .10 * noise3(P, 60, 8)))[:, None]
def tied(b, q, col):
    """A knitted sweater around the waist: the roll, its back, and two sleeves that hang down in front, tied once."""
    s = Cloth(q); c = lin(col); out = []; mid = np.array([0, (s.y1 + s.hem) / 2, float(np.interp(s.y1, s.A.y, s.A.c))]); z = {'robin': .97, 'jade': 1.0}.get(b.p, 1.03); add = lambda G, H, closed=True: (lambda P, I: out.append((P, I, wool(c, P, H.ravel()))))(*grid(G, closed))
    # the back of it hangs down behind
    m, n = 50, 150; L = min(.29 * z, (s.y0 - s.hem) * .84); v = np.linspace(0, 1, m)[:, None]; w = np.linspace(-1, 1, n)[None]; far = 1.18 + .10 * v; a = math.pi + w * far; r = .15; y = s.y1 - .040 - v * L - .012 * np.cos(w * 2.2) * v + .010 * np.abs(w) ** 6 * v; low = v * L > L - .050; x = w * far * r; H = np.where(low, .30 + .70 * ribs(x, .0075), .22 + .78 * cable(x, v * L, .060)); fold = .5 + .5 * np.sin(w * 8.5 + 1.1 + .6 * v); off = .0065 + .0100 * fold * v ** .7 - .0045 * low * step((v * L - L + .050) / .02) + .0030 * H - .004 * np.abs(w) ** 12; G = s.at(a, np.broadcast_to(y, (m, n)), off); P, I = patch(G, mid, .0050); C = np.concatenate([wool(c, G.reshape(-1, 3), (H * (.75 + .25 * fold)).ravel()), np.tile(c * .30, (m * n, 1))]); out.append((P, I, C))
    # rolled up around the waist
    n, k = 240, 26; a = np.arange(n)[None] / n * TAU - math.pi; f = (np.arange(k + 1) / k * TAU + math.pi)[:, None]; twist = .5 + .5 * np.sin(a * 13 + 2.6 * np.sin(f) + 1.4 * np.sin(a * 3)); knit = ribs(f * .020 + a * .035, .0085); H = (.35 + .65 * twist) * (.62 + .38 * knit); tall = .0285 * z * (1 + .10 * np.sin(a * 4 + 1)); y = s.y1 - .034 - .010 * np.exp(-(a / .7) ** 2) + tall * S_(np.sin(f), .85); off = .0140 + .0118 * S_(np.cos(f), .8) + (.0062 * twist + .0010 * knit) * step((np.cos(f) + .5) / .6); add(s.at(a, y, off), H)
    # the sleeves
    for a0, a1, long_, wide, lift in ((-.045, -.13, (s.y0 - s.hem) * .97, .074, .000), (.06, .62, (s.y0 - s.hem) * .93, .070, .0035)):
        m, k = 130, 56; L = long_; t = np.linspace(0, 1, m); f = np.arange(k)[None] / k * TAU; ac = a0 + (a1 - a0) * t ** .85; yc = s.y1 - .046 - t * L; rc = s.r(ac, yc); d = np.stack([np.gradient(ac) * rc, np.gradient(yc)], 1); d /= np.linalg.norm(d, axis=1)[:, None]; cuff = step((t * L - L + .062) / .012); W = wide * z * (.62 + .38 * step(t / .16)) * (1 - .20 * cuff) * (1 + .05 * np.sin(t * 9)); T_ = (.0085 + .0015 * np.sin(t * 7)) * (1 - .15 * cuff); T_ = T_ * np.sqrt(np.clip(1 - ((t * L - L + .006) / .0062).clip(0, 1) ** 2, .0004, 1)); u = S_(np.cos(f), .82) * W[:, None] / 2; h = S_(np.sin(f), .70); v_ = (t * L)[:, None]; H = np.where(cuff[:, None] > .5, .28 + .72 * ribs(u, .0070), .20 + .80 * cable(u, v_, .046)) * (.35 + .65 * step((h + .6) / .9)); fold = .5 + .5 * np.sin(u / W[:, None] * 5 + 1.5 * np.sin(t * 5)[:, None]); off = lift + .0030 + T_[:, None] * (1 + h) + (.0030 * H + .0025 * fold) * (h > 0) * (T_ / .0085)[:, None]; G = s.at(ac[:, None] - d[:, 1:] * u / rc[:, None], yc[:, None] + d[:, :1] * u, off); add(G, H * (.8 + .2 * fold)); e = G[-1:]; add(np.concatenate([e, e * .02 + e.mean(1, keepdims=True) * .98]), np.full((2, k), .25))
    # the knot
    k0 = s.at(np.array(.012), np.array(s.y1 - .042), np.array(.0300)); f, g = np.linspace(-1, 1, 44)[:, None] * math.pi / 2, np.arange(80)[None] / 80 * TAU; X, Y = S_(np.cos(f), .8) * np.cos(g), np.sin(f) * np.ones_like(g); Z = S_(np.cos(f), .8) * np.sin(g); H = .30 + .70 * ribs(X * .030 + Y * .012 + .004 * np.sin(Y * 3), .0088); add(np.stack([X * .033 * z * (1 - .18 * Y), Y * .033 * z, Z * .0165], -1) * (1 + .05 * H[..., None]) + k0, H * (.55 + .45 * step((Z + .2) / .8)))
    P = np.concatenate([o[0] for o in out]); at = np.cumsum([0] + [len(o[0]) for o in out]); I = []
    for i, o in enumerate(out):   # every piece looks outwards
        J = o[1]; N = np.cross(o[0][J[:, 1]] - o[0][J[:, 0]], o[0][J[:, 2]] - o[0][J[:, 0]]); c_ = o[0].mean(0) if i != 1 else None
        if i == 1: M = o[0][J].mean(1); ax = s.at(np.arctan2(M[:, 0], M[:, 2] - mid[2]), np.full(len(M), s.y1 - .036), np.full(len(M), .014)); e = M - ax
        elif i == 0: e = N * 0 + N
        else: e = o[0][J].mean(1) - (c_ if len(out) - 1 == i or len(o[0]) < 200 else (np.repeat(o[0].reshape(-1, 56, 3).mean(1), 56, 0))[J[:, 0]])
        I.append((J[:, [0, 2, 1]] if (N * e).sum() < 0 else J) + at[i])
    ar, al, on = s.hold(P); return dict(P=P, I=np.concatenate(I), C=np.clip(np.concatenate([o[2] for o in out]), 0, 1), around=ar, along=al, band=on, part=on * 1.)

def striped(u, v, base, red, white, gold):
    """The cloth of a school tie: pairs of diagonal stripes, small crests between them."""
    d = (v * .76 + u * .65) / .034; x = (d + .5) % 1 - .5; c = np.tile(lin(base), (len(u), 1)); c = np.where((np.abs(np.abs(x) - .115) < .062)[:, None], lin(red), c); c = np.where((np.abs(x) < .030)[:, None], lin(white), c); e = (-v * .65 + u * .76) / .024; row = np.floor(d); px, py = (d % 1 - .5) * .034, ((e + .5 * (row % 2)) % 1 - .5) * .024; r = np.hypot(px, py); return np.where((r < .0030)[:, None], lin(gold), c)
def necktie(b, q, cols, f, end, loose=.030):
    """Loosened: the knot sits a little below the collar, the blade hangs down from the chest."""
    from mathutils import Vector
    out = []; z = f.size; yk = f.low - loose * z; L = yk - end; m, n = 170, 30; t = np.linspace(0, 1, m); u = np.linspace(-1, 1, n); W = np.interp(t, [0, .10, .82, .885, 1], [.030, .038, .074, .074, .001]) * z; cx = .012 * step(t) ; X = cx[:, None] + u[None] * W[:, None] / 2; Y = yk - .010 - t[:, None] * L * np.ones(n)[None]; Z = np.empty((m, n)); cz = f.c[2]
    for i in range(0, m, 3):
        for j in range(0, n, 3): h = f.tree.ray_cast(Vector((X[i, j], Y[i, j], cz + .4)), Vector((0, 0, -1)), .5); Z[i, j] = h[0][2] if h[0] else np.nan
    ii, jj = np.arange(0, m, 3), np.arange(0, n, 3); K = Z[np.ix_(ii, jj)]; K = np.where(np.isnan(K), np.nanmean(K, 1, keepdims=True), K); K = np.stack([np.interp(np.arange(n), jj, r) for r in K]); Z = np.stack([np.interp(np.arange(m), ii, K[:, j]) for j in range(n)], 1); Z = np.maximum(Z, Z.max(1, keepdims=True) - .010); dy = L / (m - 1)
    for i in range(1, m): Z[i] = np.maximum(Z[i], Z[i - 1] - dy * .10)     # it hangs, it does not cling
    Z = Z + .0050 + .0030 * np.cos(u * math.pi / 2)[None] - .0045 * np.exp(-(u / .22) ** 2)[None] * np.exp(-(t / .12) ** 2)[:, None] + .0020 * np.sin(t * 7)[:, None]; G = calm_grid(np.stack([X, Y, Z], -1), 6); P, I = patch(G, np.array([0, yk - L / 2, cz - .1]), .0032); C = striped((u[None] * W[:, None] / 2).ravel(), (t[:, None] * L * np.ones(n)[None]).ravel(), *cols); C = C * (.80 + .20 * np.cos(np.tile(u, m) * 1.4))[:, None] * (1 - .35 * np.exp(-(np.repeat(t, n) / .03) ** 2))[:, None]; out.append((P, I, np.concatenate([C, np.tile(lin(cols[0]) * .6, (m * n, 1))])))
    for k in (1, -1): G, w = ribbon(f, [(k * .003, yk + .004), (k * .011 * z, yk + .028 * z), (k * .034 * z, yk + .064 * z)], [.012 * z, .020 * z, .027 * z], .0040, n=60, m=22, folds=.5); P, I = patch(G, f.O); g = np.repeat(np.linspace(0, .08, 60), 22); out.append((P, I, np.concatenate([striped(np.tile(np.linspace(-.014, .014, 22), 60) * k, g, *cols) * .92, np.tile(lin(cols[0]) * .6, (60 * 22, 1))])))
    p = G[0].mean(0) * [0, 0, 1] + [0, yk - .003, 0]; h = f.tree.ray_cast(Vector((0, yk, cz + .4)), Vector((0, 0, -1)), .5); p = np.array([0, yk - .003, (h[0][2] if h[0] else p[2]) + .0095]); v, a = np.linspace(-1, 1, 40)[:, None], np.arange(64)[None] / 64 * TAU; e = np.sqrt(np.clip(1 - np.abs(v) ** 5, 0, 1)); G = np.stack([S_(np.cos(a), .7) * e * (.0145 + .0050 * v) * z, v * .0170 * z * np.ones_like(a), S_(np.sin(a), .8) * e * .0088], -1) + p; P, I = grid(G); out.append((P, outwards(P, I, p), striped(P[:, 0] - p[0], (P[:, 1] - p[1]) * -.6 + .011, *cols) * (.86 + .14 * (a * 0 + v)).ravel()[:, None])); return out

def cuffs(b, q, col, high_=.046):
    """Sleeves rolled up: a turned-over band around the edge of each short sleeve."""
    out = []; P = q['P'][:q['outer']]; NA = 72; c = lin(col)
    for sd in SIDES:
        k = 1 if sd == 'Left' else -1; u, v = b.at[sd + 'Arm'], b.at[sd + 'ForeArm']; L = v - u; n = np.linalg.norm(L); e = L / n; x = np.cross(e, [0, 0, 1.]); x /= np.linalg.norm(x); y = np.cross(e, x); X = P[P[:, 0] * k > .05]; d = X - u; t = d @ e; d = d - t[:, None] * e; a, r = np.arctan2(d @ y, d @ x), np.linalg.norm(d, axis=1); m = (t > -.01) & (r < .13); t, a, r = t[m], a[m], r[m]; i = ((a + math.pi) / TAU * NA).astype(int) % NA; edge = np.full(NA, -9.); np.maximum.at(edge, i, t); edge = np.where(edge < 0, np.median(edge[edge > 0]), edge); far = np.zeros(NA); near_ = t > edge[i] - .035; np.maximum.at(far, i[near_], r[near_]); far = np.where(far > 0, far, np.median(far[far > 0]))
        for _ in range(3): far = np.maximum(far, (np.roll(far, 1) + np.roll(far, -1)) / 2)
        for _ in range(14): far = (np.roll(far, 1) + 2 * far + np.roll(far, -1)) / 4; edge = (np.roll(edge, 1) + 2 * edge + np.roll(edge, -1)) / 4
        edge = edge * .3 + np.median(edge) * .7; q_ = high_; prof = [(-.45, -.0010), (-.47, .0016), (-.455, .0040), (-.38, .0056), (-.25, .0062), (-.10, .0062), (.02, .0060), (.10, .0054), (.13, .0040), (.15, .0062), (.24, .0074), (.36, .0070), (.44, .0058), (.475, .0034), (.47, .0008), (.44, -.0008), (.30, -.0012), (.05, -.0012)]; pa = np.arange(NA * 2) / (NA * 2) * TAU - math.pi; F = np.interp(pa, (np.arange(NA) + .5) / NA * TAU - math.pi, far, period=TAU); E = np.interp(pa, (np.arange(NA) + .5) / NA * TAU - math.pi, edge, period=TAU); wob = np.sin(pa * 5 + k) * .0012 + np.sin(pa * 9 + 2 * k) * .0007
        G = np.stack([u + (E + g * q_ + wob * .6)[:, None] * e + (F + o + wob * (o > .002))[:, None] * (np.cos(pa)[:, None] * x + np.sin(pa)[:, None] * y) for g, o in prof]); P_, I = grid(G); ax = u + np.median(edge) * e; h = np.array([.55, .7, .9, 1, 1, 1, 1, .95, .72, .95, 1, 1, .98, .85, .7, .5, .4, .35]); w = P_ - u; w = w - (w @ e)[:, None] * e; N = np.cross(P_[I[:, 1]] - P_[I[:, 0]], P_[I[:, 2]] - P_[I[:, 0]]); mid_ = I.min(1) < NA * 2 * 11; o = (N[mid_] * w[I[mid_, 0]]).sum(); I = I[:, [0, 2, 1]] if o < 0 else I; out.append((P_, I, c * (np.repeat(h, NA * 2) * (.93 + .12 * noise3(P_, 90, 3)))[:, None]))
    return out

def strap(X, N, wide, thick, col, seam=None):
    """A flat band along points (n, 3) with their outward directions."""
    n = len(X); T = np.gradient(X, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; B = np.cross(T, N); B /= np.linalg.norm(B, axis=1)[:, None]; N = np.cross(B, T); f = np.arange(20)[None] / 20 * TAU; G = X[:, None] + B[:, None] * (S_(np.cos(f), .35) * wide / 2)[..., None] + N[:, None] * (S_(np.sin(f), .5) * thick / 2 + thick / 2)[..., None]; P, I = grid(G); c = np.tile(lin(col), (len(P), 1)); u = np.tile(S_(np.cos(f[0]), .35), n); c = c * (.86 + .14 * np.cos(np.tile(f[0], n) - math.pi / 2))[:, None]; c = np.where((np.abs(np.abs(u) - .82) < .07)[:, None], c * 1.35, c); J = I; Q = np.repeat(X + N * thick / 2, 20, 0); K = np.cross(P[J[:, 1]] - P[J[:, 0]], P[J[:, 2]] - P[J[:, 0]]); return P, (J[:, [0, 2, 1]] if (K * (P[J[:, 0]] - Q[J[:, 0]])).sum() < 0 else J), c
def smoothway(K, n):
    """A calm curve through points."""
    K = np.array(K, float); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(K, axis=0), axis=1))]); t = np.linspace(0, d[-1], n); X = np.stack([np.interp(t, d, K[:, i]) for i in range(3)], 1)
    for _ in range(int(n * .9)): X[1:-1] = (X[:-2] + 2 * X[1:-1] + X[2:]) / 4
    return X
def bag(b, q, f, skirt, col='#1c2442'):
    """A school bag on the back, both handles over the right shoulder."""
    from mathutils import Vector
    z = f.size; cz = f.c[2]; behind = lambda x, y, tree=f.tree: (lambda h: h[0][2] if h[0] else None)(tree.ray_cast(Vector((x, y, cz - .5)), Vector((0, 0, 1)), .7)); s = Cloth(skirt) if skirt else None; hx, hy, hz = .150 * z, .175 * z, .058; x0, top = -.060, f.back - .150 * z; yc = top - hy; B = []
    for y in np.linspace(top, yc - hy, 9):
        w = [behind(x, y) for x in (x0 - .09, x0 - .04, x0, x0 + .05)]; w = [v for v in w if v is not None]
        if s and y < s.y1: w = [float(s.at(np.array(math.pi + a), np.array(y), np.array(.030))[2]) for a in (-.3, 0, .3)]
        B.append(min(w))
    Y = np.linspace(top, yc - hy, 9); B = np.array(B) - .006; sl = np.linspace(-.05, .45, 26); fit = min(((np.abs(B - g).mean(), k, o) for k in sl for g, o in [(lambda o: (o + (Y - top) * k, o))((B - (Y - top) * k).min())]), key=lambda v: v[0]); _, k, o = fit; tilt = math.atan(k); c0 = np.array([x0, yc, o + (yc - top) * k - hz / math.cos(tilt)]); R = np.array([[1, 0, 0], [0, math.cos(tilt), -math.sin(tilt)], [0, math.sin(tilt), math.cos(tilt)]]); put = lambda V_: V_ @ R.T + c0
    m, n = 80, 180; v = np.linspace(-1, 1, m)[:, None] * math.pi / 2; a = np.arange(n)[None] / n * TAU; cv = S_(np.cos(v), .22); y = S_(np.sin(v), .55) * np.ones_like(a); x = cv * S_(np.cos(a), .30); d = cv * S_(np.sin(a), .42); full = 1 + .10 * step((.4 - y) / 1.2) - .22 * step((y - .55) / .45); sag = .010 * (1 - x ** 2) * np.minimum(0, y) ; V_ = np.stack([x * hx * (1 + .02 * np.sin(y * 7)), y * hy + sag, d * hz * full], -1).reshape(-1, 3); r = noise3(V_, 9, 2) - .5; r2 = noise3(V_ * [1, .4, 1], 26, 5) - .5; V_ = V_ + unit(V_ / [hx, hy, hz]) * (.010 * r + .0045 * r2)[:, None] * np.minimum(1, (1 - np.abs(y.ravel())) * 4)[:, None]
    X, Yy, Z = x.ravel() * hx, y.ravel() * hy, d.ravel(); C = np.tile(lin(col), (len(V_), 1)) * (.80 + .30 * r2 + .22 * r)[:, None]; back = Z < -.25; line = lambda e, w: step((w - np.abs(e)) / (w * .5))[:, None]; dark = lambda C, k: C * (1 - .55 * k)
    C = dark(C, line(np.abs(X) - hx * .86, .0022) * back[:, None]); C = dark(C, line(Yy + hy * .10, .0050) * (back & (np.abs(X) < hx * .84))[:, None]); C = dark(C, line(np.hypot(np.maximum(0, np.abs(X) - hx * .52), np.maximum(0, np.abs(Yy + hy * .52) - hy * .20)) - .02, .0016) * back[:, None]); C = dark(C, line(Yy - hy * .93, .0040)); P, I = grid(V_.reshape(m, n, 3)); I = outwards(P, I, np.zeros(3)); out = [(put(P), I, np.clip(C, 0, 1), 1)]
    p = np.array([hx * .60, -hy * .10 - .017, -hz * 1.10 - .003]); P, I = blob(p, (.0042, .0150, .0026)); out.append((put(P), I, np.tile(lin('#d2bd78'), (len(P), 1)), 1)); p = np.array([-hx * .30, hy * .28, -hz * 1.07]); P, I = blob(p, (.019, .023, .0022), 14, 40); g = np.hypot((P[:, 0] - p[0]) / .019, (P[:, 1] - p[1]) / .023); out.append((put(P), I, np.where((g > .80)[:, None], lin('#d2bd78'), np.where((np.abs(P[:, 0] - p[0]) < .0035)[:, None] | (np.abs(P[:, 1] - p[1] - .004) < .0035)[:, None], lin('#d2bd78'), lin('#7c1f2e'))), 1))
    n2 = 121; x_ = np.linspace(-.80, .80, n2) * hx; j = np.argmin(np.abs(Yy - (-hy * .10)) + (Z > -.5) * 9 + 0 * X); Vz = V_.reshape(m, n, 3); row = np.argmin(np.abs(y[:, 0] + .10)); lie = Vz[row]; lie = lie[lie[:, 2] < 0]; lie = lie[np.argsort(lie[:, 0])]; zz = np.interp(x_, lie[:, 0], lie[:, 2]) - .0022
    for w, e, cc in ((.0060, 0., None), (.0019, .0012, '#c6b272')): G = np.stack([np.stack([x_, np.full(n2, -hy * .10 + o), zz - e], 1) for o in (-w, 0, w)]); P, I = grid(G, False); N = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); I = I[:, [0, 2, 1]] if N[:, 2].sum() > 0 else I; c_ = np.tile(lin(col) * .45, (len(P), 1)) if cc is None else np.where((np.tile(np.arange(n2), 3) % 2 == 0)[:, None], lin(cc), lin(cc) * .30); out.append((put(P), I, c_, 1))
    # the handles: from the top of the bag over the shoulder, down in front of the arm and back below it
    O = np.array([-.02, f.low - .02, cz]); 
    def on(x, y, z_, lift=.0060, inside=True):
        p = np.array([x, y, z_]); g = p - O; l = np.linalg.norm(g); g = g / l; h = f.tree.ray_cast(Vector(O), Vector(g), .4) if inside else f.tree.ray_cast(Vector(O + g * .40), Vector(-g), .40); return (np.array(h[0]) if h[0] else p) + g * (lift + (.004 if inside else 0)), g
    for i, sh in enumerate((0., .036)):
        xs = -.082 * z - sh; ring = [on(xs, f.back - .055, cz - .13), on(xs, f.back - .010, cz - .085), on(xs, f.back + .04, cz - .02), on(xs - .004, f.low + .03, cz + .06), on(xs - .010, f.low - .035, cz + .10), on(xs - .020, f.low - .090, cz + .10), on(xs - .040, f.low - .135, cz + .070, inside=True), on(xs - .060, f.low - .165, cz + .010, inside=True), on(xs - .050, f.low - .190, cz - .055, inside=True)]; a0, a1 = put(np.array([[-hx * .35 - sh, hy * .97, hz * .3]]))[0], put(np.array([[-hx * .96, hy * .30 - sh, hz * .2]]))[0]; K = [a0] + [r[0] for r in ring] + [a1]; X = smoothway(K, 90)
        for go in range(3):   # calm, and on the cloth again
            for r in range(14, 78): X[r] = max(on(*X[r])[0], X[r], key=lambda p: np.linalg.norm(p - O))
            for _ in range((8, 4, 1)[go]): X[1:-1] = (X[:-2] + 2 * X[1:-1] + X[2:]) / 4
        N = np.concatenate([[[0, .3, -1]], [r[1] for r in ring], [[-1, 0, -.3]]]); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.array(K), axis=0), axis=1))]); t = np.linspace(0, d[-1], 90); N = np.stack([np.interp(t, d, N[:, j]) for j in range(3)], 1); N /= np.linalg.norm(N, axis=1)[:, None]; e = np.linspace(0, 1, 90); P, I, C = strap(X, N, .030, .0042, '#1a2140'); out.append((P, I, C, 0)); out[-1] = (P, I, C, np.repeat(np.maximum(step((.13 - e) / .12), step((e - .85) / .13)), 20))
    pin = np.array([x0, top - .02, behind(x0, top - .02) or cz - .1]); return [dict(name='bag', P=P, I=I, C=np.clip(C, 0, 1), rough=.62, fixed=np.broadcast_to(w, (len(P),)) * 1., pin=pin) for P, I, C, w in out]
