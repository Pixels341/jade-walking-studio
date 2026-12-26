# The cloth: colours and patterns painted on the flat pieces. blender -b -P wear/cloth.py -- baked-folder out-folder size design[,design...]|all
# Every design: garment, how it is painted. Out: a picture (colour, and how rough it is in the alpha) for each.
import sys, os, time; sys.path.insert(0, os.path.dirname(__file__)); from body import *
from cut import G
SIDES = ('Left', 'Right')
hexc = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
lin = lambda c: np.where(c <= .04045, c / 12.92, ((np.asarray(c) + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
L_ = lambda h: lin(hexc(h))
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * (t[..., None] if np.ndim(t) == 2 and np.ndim(a) != 2 else t)
def blur(a, r, on):
    """Soft, only from inside the pieces."""
    def box(x, k):
        for ax in (0, 1): c = np.cumsum(np.concatenate([np.zeros_like(np.take(x, [0], ax)), x], ax), ax, dtype='f8'); n = x.shape[ax]; i = np.arange(n); hi, lo = np.minimum(i + k + 1, n), np.maximum(i - k, 0); x = ((np.take(c, hi, ax) - np.take(c, lo, ax)) / (2 * k + 1)).astype('f4')
        return x
    w = on.astype('f4'); x = a.astype('f4') * w
    for _ in range(2): x, w = box(x, r), box(w, r)
    return x / np.maximum(w, 1e-4)
def hash3(i, j, k, s=0): h = (i * 374761393 + j * 668265263 + k * 2147483647 + s * 1274126177) & 0xffffffff; h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff; return ((h ^ (h >> 16)) & 0xffff) / 65535.
def noise(P, f, s=0):
    q = P * f + 100; i = np.floor(q).astype('i8'); t = q - i; t = t * t * (3 - 2 * t); out = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): out = out + hash3(i[..., 0] + a, i[..., 1] + b, i[..., 2] + c, s) * np.where(a, t[..., 0], 1 - t[..., 0]) * np.where(b, t[..., 1], 1 - t[..., 1]) * np.where(c, t[..., 2], 1 - t[..., 2])
    return out.astype('f4')
def fbm(P, f, s=0, n=4, g=.5): return sum(noise(P, f * 2 ** i, s + i) * g ** i for i in range(n)) / sum(g ** i for i in range(n))
def sides(P, b):
    """The plain sides of the sneakers, without what the scan has embossed there."""
    from fit import soles
    S = soles(b); k = np.zeros(P.shape[:2])
    for i, sd in enumerate(SIDES): q, v, L, w, _ = S[sd]; m = P[..., 0] * (1 - 2 * i) > 0; X, Z = P[..., 0] - q[0], P[..., 2] - q[1]; al = (X * v[0] + Z * v[1]) / L; r = np.abs(X * v[1] - Z * v[0]); k = np.where(m, step(.020, .028, r) * step(-.42, -.38, al) * step(.30, .26, al) * step(.040, .046, P[..., 1]), k)
    return k
class Flat:
    """One garment laid flat: for every spot where it is on the body, and what the scan saw there."""
    def __init__(s, folder, g, size, bodies={}):
        d = np.load(f'{folder}/{g}.npz'); k = d['on'].shape[0] // size; s.g = g; s.P = d['pos'][::k, ::k].astype('f8'); s.on = d['on'][::k, ::k]; s.ao = d['ao'][::k, ::k] / 255.; s.part = d['part'][::k, ::k] / 255.; s.own = d['own'][::k, ::k] / 255.; col = d['col'][::k, ::k] / 255.; s.n = size; s.px = 1 / (float(d['scale']) * size)
        l = lin(col) @ np.array([.3, .55, .15]) + .004; m = blur(l, max(2, size // 90), s.on); m = np.maximum(m, 1e-4); s.fine = np.clip(l / m, .55, 1.7); s.wide = np.clip(m / max(1e-4, float(np.median(m[s.on]))), .3, 3); s.lum = l; s.lining = s.part[..., 0] > .75; p = G[g][0]; s.p = p; b = bodies.get(p) or bodies.setdefault(p, Body(p, False)); s.b = b; s.ao = np.clip(blur(s.ao, 1, s.on) * 1.04, 0, 1); hid = np.maximum(1 - step(.18, .42, blur(s.ao, 3, s.on)), blur(((s.part[..., 0] > .2) & (s.part[..., 0] < .75)) * 1., max(2, size // 200), s.on)); s.ao = s.ao + hid * np.maximum(0, .62 - s.ao); s.fine = 1 + (s.fine - 1) * (1 - hid)
        # coordinates along the cloth: u around, v along, in meters
        x, y, z = s.P[..., 0], s.P[..., 1], s.P[..., 2]; s.u = np.arctan2(x, z + .02) * .155; s.v = y.copy(); s.a = np.arctan2(x, z + .02); s.side = np.where(x > 0, 1, -1); s.t = np.zeros_like(x); arm, leg = s.part[..., 1] > .5, (s.part[..., 2] > .5) & (g in ('slim', 'jeans', 'cargo')); s.arm, s.leg, s.torso = arm, leg, ~arm & ~leg
        for i, sd in enumerate(SIDES):
            for m, J, R in ((arm & (s.side == 1 - 2 * i), ('Arm', 'ForeArm', 'Hand'), .055), (leg & (s.side == 1 - 2 * i), ('UpLeg', 'Leg', 'Foot'), .085)):
                if not m.any(): continue
                A, B, C = [b.at[sd + j] for j in J]; q = s.P[m]; e, f = B - A, C - B; le, lf = np.linalg.norm(e), np.linalg.norm(f); t1 = (q - A) @ e / le ** 2; t2 = (q - B) @ f / lf ** 2; low = t1 > 1; c = np.where(low[:, None], B + t2[:, None] * f, A + t1[:, None] * e); w = q - c; ang = np.arctan2(w[:, 2], w[:, 0] * (1 - 2 * i)); s.a[m] = ang; s.u[m] = ang * R; s.t[m] = np.where(low, 1 + np.maximum(t2, 0), t1); s.v[m] = -np.where(low, le + np.maximum(t2, 0) * lf, t1 * le) + (1.40 if J[0] == 'Arm' else A[1])
        # a = 0 is the outer side of an arm or leg, +90 degrees the front
        if g == 'hoodie': low = s.torso & (y < .940); s.ao = np.where(low, np.maximum(s.ao, .86), s.ao); s.fine = np.where(low, 1 + (s.fine - 1) * .25, s.fine)
        if g == 'vest': end = step(.22, .40, s.t) * s.arm; s.ao = np.maximum(s.ao, .95 * end); s.fine = 1 + (s.fine - 1) * (1 - end)
        if g == 'sneak': k = sides(s.P, b); s.fine = 1 + (s.fine - 1) * (1 - k); s.ao = np.maximum(s.ao, .9 * k)
    def trunk(s, cell=.006, rounds=3):
        """Which part of the hoodie is its light trunk: the scan's colour, cleared of specks by asking everything within a few centimeters."""
        if s.g != 'hoodie': return np.zeros(s.on.shape)
        if not hasattr(s, 'light'):
            l = step(.075, .105, s.own @ np.array([.3, .55, .15])); P = s.P[s.on]; lo = P.min(0) - 5 * cell; n = tuple(((P.max(0) - lo) / cell).astype(int) + 8); f = (P - lo) / cell - .5; i = np.floor(f).astype(int); t = f - i; v, w = np.zeros(n), np.zeros(n); np.add.at(v, tuple(i.T), l[s.on]); np.add.at(w, tuple(i.T), 1.); v = np.where(w > 0, v / np.maximum(w, 1), 0); w = (w > 0) * 1.
            def soft(v, w):
                for _ in range(rounds):
                    for ax in (0, 1, 2): v, w = (sum(np.roll(q, k, ax) for k in (-2, -1, 0, 1, 2)) for q in (v, w))
                return v / np.maximum(w, 1e-9)
            full = w > 0; on = soft(v, w) > .5; ids = np.full(n, -1); at = np.argwhere(full); ids[full] = np.arange(len(at)); cls = on[full]; pairs = []   # connected areas: only the largest light one is the trunk
            for d in ((0, 0, 1), (0, 1, 0), (1, 0, 0), (0, 1, 1), (0, 1, -1), (1, 0, 1), (1, 0, -1), (1, 1, 0), (1, -1, 0)): o = ids[tuple((at + d).T)]; m = o >= 0; a = np.flatnonzero(m); b = o[m]; k = cls[a] == cls[b]; pairs.append(np.stack([a[k], b[k]], 1))
            E = np.concatenate(pairs); lab = np.arange(len(at))
            while 1:
                m = np.minimum(lab[E[:, 0]], lab[E[:, 1]]); new = lab.copy(); np.minimum.at(new, lab[E[:, 0]], m); np.minimum.at(new, lab[E[:, 1]], m); new = new[new]
                if (new == lab).all(): break
                lab = new
            size = np.bincount(lab, minlength=len(at)); big = np.argmax(np.where(np.bincount(lab, weights=cls, minlength=len(at)) > 0, size, 0)); now = lab == big; now |= ~cls & (size[lab] < .03 * len(at)) ; v = np.zeros(n); v[full] = now; w = full * 1.; rounds = 1; v = soft(v, w); r = 0
            for a in (0, 1):
                for b in (0, 1):
                    for c in (0, 1): r = r + v[i[:, 0] + a, i[:, 1] + b, i[:, 2] + c] * np.where(a, t[:, 0], 1 - t[:, 0]) * np.where(b, t[:, 1], 1 - t[:, 1]) * np.where(c, t[:, 2], 1 - t[:, 2])
            s.light = np.zeros(s.on.shape); s.light[s.on] = step(.47, .53, r); s.light = np.where(s.torso & (s.P[..., 1] < 1.21), 1., s.light)
        return s.light
    def base(s, c): return np.broadcast_to(L_(c) if isinstance(c, str) else c, s.P.shape).astype('f8').copy()
    def done(s, c, rough=.92, fine=.8, ao=.85, worn=0):
        """Folds, weave and crevices over the plain colour."""
        k = (1 + (s.fine - 1) * fine) * (1 - ao * (1 - s.ao)) * (.94 + .12 * fbm(s.P, 26, 91)); c = np.clip(c * k[..., None], 0, 1); c = np.where(s.lining[..., None], c * (1 if s.g == 'vest' else .74), c); r = np.clip(np.broadcast_to(rough, s.on.shape), .02, 1); return np.concatenate([np.clip(srgb(c), 0, 1), r[..., None]], 2)
# ---- patterns
def stripes(s, c, d, wide=.034, share=.5, wob=.0): v = s.v + wob * (noise(s.P, 14, 3) - .5); t = (v / wide) % 1; e = s.px / wide * 1.2 + 1e-4; k = step(0, e, t) * (1 - step(share, share + e, t)); return mix(c, L_(d), k)
def plaid(s, back, bands, size=.095, twill=.10):
    """bands: (place, width, colour, strength) along one repeat, the same both ways."""
    def yarn(t):
        t = (t / size) % 1; c = np.broadcast_to(L_(back), t.shape + (3,)).copy(); e = s.px / size
        for at, w, col, k in bands: d = np.abs((t - at + .5) % 1 - .5); c = mix(c, L_(col), k * (1 - step(w / 2 - e, w / 2 + e, d)))
        return c
    a, b = yarn(s.u), yarn(s.v); tw = .5 + twill * np.sin((s.u + s.v) * 2 * math.pi / .0042); return a * (1 - tw)[..., None] + b * tw[..., None]
def camo(s, cols, f=7., q=None, seed=0):
    P = s.P * [1, 1.5, 1]
    if q: P = np.stack([np.floor(s.u / q) * q, np.floor(s.v / q) * q * 1.4, np.where(s.arm | s.leg, s.side * .7, 0) + s.leg * 1.3], -1)
    c = s.base(cols[0])
    for i, h in enumerate(cols[1:]): n = fbm(P + 7 * i, f * (1 + .22 * i), seed + 10 * i, 3, .55 if not q else .8); th = [.53, .56, .60, .63][i]; k = step(th - .004, th + .004, n) if not q else (n > th).astype('f8'); c = mix(c, L_(h), k)
    return c
def denim(s, c='#2c4668', fade='#8fa9c4', much=.75, stitch='#b97a35', dirt=0):
    slub = (noise(np.stack([s.u * 900, s.v * 14, s.side * 3.], -1), 1, 5) - .5) * .5 + (noise(np.stack([s.u * 60, s.v * 420, s.side * 3.], -1), 1, 6) - .5) * .28; w = np.zeros(s.on.shape); y = s.P[..., 1]; front = np.sin(s.a); m = s.leg
    if s.leg.any(): t = s.t; w = m * step(-.1, .9, front) * (np.exp(-((t - .52) / .34) ** 2) * .85 + np.exp(-((t - 1.02) / .13) ** 2) * .55) + m * step(.1, 1, -front) * (np.exp(-((t - .18) / .20) ** 2) * .55 + np.exp(-((t - 1.15) / .25) ** 2) * .25)
    if s.torso.any() or s.arm.any(): w = w + (~m) * .16
    crest = np.clip((s.ao - .86) / .14, 0, 1); w = np.clip(w * (.75 + .5 * fbm(s.P, 18, 8)) + .16 * crest + .35 * (s.fine - 1), 0, 1); out = mix(s.base(c), L_(fade), np.clip(w * much, 0, 1)) * (1 + .55 * slub)[..., None]
    if stitch:
        for off in (.0055, .0095):
            if s.leg.any(): d = np.abs(np.abs(s.a) * .085 - off); dash = ((s.v / .0048) % 1 < .68); k = m * (d < .00075 + s.px * .3) * dash * (np.cos(s.a) > 0) * (s.t > .12); out = mix(out, L_(stitch), k * .8)
        if s.leg.any(): hem = s.v[m].min(); d = np.abs(s.P[..., 1] - s.P[..., 1][m].min() - .020); k = m * (d < .00085) * ((s.u / .0048) % 1 < .68); out = mix(out, L_(stitch), k * .8)
    if dirt: out = mix(out, L_('#6a5136'), dirt * step(.5, .8, fbm(s.P, 9, 12)) * .5)
    return out
def corduroy(s, c): k = .5 + .5 * np.cos(s.u * 2 * math.pi / .0052); return s.base(c) * (.62 + .5 * k)[..., None]
def leather(s, c, shine=.42): n = fbm(s.P, 160, 21, 3); cr = np.clip((s.ao - .8) / .2, 0, 1); return s.base(c) * (.82 + .30 * n)[..., None], np.clip(shine + .22 * (n - .5) + .18 * (1 - cr), .2, .9)
def blocks(poly, holes, X, Y):
    """How far inside a drawn shape: polygons in units."""
    def dist(p):
        p = np.array(p, 'f8'); ins = np.zeros(X.shape, bool); d = np.full(X.shape, 9.)
        for a, b in zip(p, np.roll(p, -1, 0)): e = b - a; w = (np.stack([X, Y], -1) - a); t = np.clip((w @ e) / (e @ e), 0, 1); d = np.minimum(d, np.hypot(w[..., 0] - t * e[0], w[..., 1] - t * e[1])); c = (a[1] > Y) != (b[1] > Y); ins ^= c & (X < (b[0] - a[0]) * (Y - a[1]) / (b[1] - a[1] + 1e-12) + a[0])
        return np.where(ins, d, -d)
    r = dist(poly)
    for h in holes: r = np.minimum(r, -dist(h))
    return r
# block letters and figures, five wide and seven high, with cut corners
def glyph(ch):
    c = .7
    if ch == 'D': return [(0, 0), (3.6, 0), (5, 1.4), (5, 5.6), (3.6, 7), (0, 7), (0, 5.7), (.6, 5.7), (.6, 1.3), (0, 1.3)], [[(2.1, 1.4), (3.0, 1.4), (3.4, 1.9), (3.4, 5.1), (3.0, 5.6), (2.1, 5.6)]]
    if ch == 'R': return [(0, 0), (2.4, 0), (2.4, 1.2), (2.0, 1.2), (2.0, 2.6), (2.6, 2.6), (3.2, 0), (5.1, 0), (5.1, 1.2), (4.7, 1.2), (4.2, 3.0), (5, 3.8), (5, 6), (4, 7), (0, 7), (0, 5.8), (.5, 5.8), (.5, 1.2), (0, 1.2)], [[(2.0, 3.9), (3.1, 3.9), (3.5, 4.3), (3.5, 5.3), (3.1, 5.7), (2.0, 5.7)]]
    if ch == 'J': return [(0, 1.4), (1.2, 0), (3.6, 0), (4.6, 1.2), (4.6, 5.8), (5.1, 5.8), (5.1, 7), (2.4, 7), (2.4, 5.8), (3.0, 5.8), (3.0, 1.9), (2.7, 1.5), (1.9, 1.5), (1.6, 1.9), (1.6, 2.7), (0, 2.7)], []
    if ch == 'P': return [(0, 0), (2.6, 0), (2.6, 1.2), (2.1, 1.2), (2.1, 2.5), (4, 2.5), (5, 3.5), (5, 6), (4, 7), (0, 7), (0, 5.8), (.5, 5.8), (.5, 1.2), (0, 1.2)], [[(2.1, 3.9), (3.0, 3.9), (3.4, 4.3), (3.4, 5.2), (3.0, 5.6), (2.1, 5.6)]]
    q, k = 1.5, .8; seg = {'0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg'}[ch]; return seg, None
def figure(ch, X, Y):
    p, h = glyph(ch)
    if h is not None: return blocks(p, h, X, Y)
    q = 1.45; B = {'a': (0, 7 - q, 5, 7), 'g': (0, 3.5 - q / 2, 5, 3.5 + q / 2), 'd': (0, 0, 5, q), 'f': (0, 3.5 - q / 2, q, 7), 'b': (5 - q, 3.5 - q / 2, 5, 7), 'e': (0, 0, q, 3.5 + q / 2), 'c': (5 - q, 0, 5, 3.5 + q / 2)}; r = np.full(X.shape, -9.)
    for g in p: x0, y0, x1, y1 = B[g]; r = np.maximum(r, np.minimum(np.minimum(X - x0, x1 - X), np.minimum(Y - y0, y1 - Y)))
    cut = np.minimum(np.minimum(X + Y - .8, 12 - .8 - X - Y), np.minimum(5 - X + Y - .8, X + 7 - Y - .8)) * .707; return np.minimum(r, cut)
def lettering(s, c, text, at=(0, 1.40), high=.12, col='#f4efe2', edge='#101010', wide=.35, front=True, slant=0, rough=None):
    x, y = s.P[..., 0], s.P[..., 1]; u = high / 7; n = len(text); W = (n * 5 + (n - 1) * 1.0) * u; X, Y = ((x if front else -x) - at[0] + W / 2) / u, (y - at[1] + high / 2) / u; X = X - slant * (Y - 3.5); d = np.full(x.shape, -9.)
    m = s.torso & ((s.P[..., 2] > 0) == front) & (np.abs(X - W / u / 2) < W / u) & (np.abs(Y - 3.5) < 6)
    for i, ch in enumerate(text): d[m] = np.maximum(d[m], figure(ch, X[m] - 6 * i, Y[m]))
    e = s.px / u; crack = .90 + .10 * step(.30, .5, fbm(s.P, 55, 31))
    if edge: c = mix(c, L_(edge), step(-wide - e, -wide + e, d) * crack)
    return mix(c, L_(col), step(-e, e, d) * crack)
def sprite(s, c, rows, cols, at=(0, 1.36), cell=.012, front=True, glow=None):
    x, y = s.P[..., 0], s.P[..., 1]; H, W = len(rows), len(rows[0]); i = np.floor(((x if front else -x) - at[0]) / cell + W / 2).astype(int); j = np.floor((at[1] - y) / cell + H / 2).astype(int); m = s.torso & ((s.P[..., 2] > 0) == front) & (i >= 0) & (i < W) & (j >= 0) & (j < H); idx = np.zeros(x.shape, int); T = np.array([[('.abcdefgh'.index(ch)) for ch in r] for r in rows]); idx[m] = T[j[m], i[m]]
    for k, h in enumerate(cols): c = np.where((idx == k + 1)[..., None], L_(h), c)
    return c
MONSTER = ['...a......a...', '....a....a....', '...aaaaaaaa...', '..aabbaabbaa..', '.aaabcaabcaaa.', '.aaaaaaaaaaaa.', 'aaaddddddddaaa', 'a.aadedededa.a'[:14], 'a.aaddddddaa.a', '...aa.aa.aa...', '..aa..aa..aa..']
HEART = ['..bbb...bbb..', '.baaab.baaab.', 'baccaabaaaaab', 'bacaaaaaaaaab', 'baaaaaaaaaaab', '.baaaaaaaaab.', '..baaaaaaab..', '...baaaaab...', '....baaab....', '.....bab.....', '......b......']
def cells(s, size, seed, share=1., keep=None):
    """Things scattered over the cloth: for every spot the nearest one, seen from its middle, turned by chance."""
    side = (s.arm | s.leg) * s.side * 40 + s.leg * 90; U, V = s.u / size + side, s.v / size; i, j = np.floor(U).astype('i8'), np.floor(V).astype('i8'); best = np.full(U.shape, 9.); X = np.full(U.shape, 9.); Y = np.full(U.shape, 9.); K = np.zeros(U.shape)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1): I, J = i + a, j + b; cx, cy = I + .2 + .6 * hash3(I, J, 1, seed), J + .2 + .6 * hash3(I, J, 2, seed); dx, dy = U - cx, V - cy; d = np.hypot(dx, dy); ok = (d < best) & (hash3(I, J, 3, seed) < share); an = hash3(I, J, 4, seed) * 6.283; X = np.where(ok, dx * np.cos(an) + dy * np.sin(an), X); Y = np.where(ok, dy * np.cos(an) - dx * np.sin(an), Y); K = np.where(ok, hash3(I, J, 5, seed), K); best = np.where(ok, d, best)
    return X, Y, K, best
def flowers(s, c, size=.055, seed=3, petals=('#e3647f', '#f0a0b4', '#d9455f'), heart='#f4cf62', leaf='#5d8a4e', share=.8, R=.42, five=5):
    X, Y, K, d = cells(s, size, seed + 9, share); a = np.arctan2(Y, X); e = s.px / size * 1.3; r = np.hypot(X, Y)
    if leaf: XL, YL, KL, dl = cells(s, size * .9, seed + 31, share); w = .11 * (1 - (np.abs(XL) / .42) ** 1.6); k = step(-e, e, w - np.abs(YL)) * (np.abs(XL) < .42); c = mix(c, L_(leaf) * (1 - .25 * step(0, .02, .02 - np.abs(YL)))[..., None], k)
    big = R * (.75 + .4 * K); edge = big * (.70 + .30 * np.abs(np.cos(a * five / 2)) ** .6); k = step(-e, e, edge - r); tone = np.stack([L_(p) for p in petals])[(K * len(petals)).astype(int) % len(petals)]; vein = 1 - .28 * step(.55, 1, np.abs(np.sin(a * five / 2))) * (r / np.maximum(big, 1e-3)); tone = tone * (vein * (.80 + .35 * r / np.maximum(big, 1e-3)))[..., None]; c = mix(c, tone, k); return mix(c, L_(heart), step(-e, e, big * .24 - r))
def palms(s, c, size=.17, seed=5, col='#1f6b57', col2='#2f8f6b', share=.9):
    X, Y, K, d = cells(s, size, seed, share); X = X + .32; r = np.clip(X / .78, 0, 1); bend = .10 * np.sin(r * 2.2) * np.where(K > .5, 1, -1); y = Y - bend; w = .30 * np.sin(np.clip(r, 0, 1) * math.pi) ** .7 * (1 - .25 * r); teeth = .5 + .5 * np.cos((r * 17 - np.abs(y) * 24) * 2 * math.pi / 1.6); e = s.px / size * 2; k = step(-e, e, w - np.abs(y)) * (X > 0) * (X < .78) * np.maximum(step(.18, .5, teeth), step(-e, e, .012 - np.abs(y))); return mix(c, mix(L_(col), L_(col2), (K * 1.0)), k * .95)
def night(s): n = fbm(s.P, 5, 41, 5, .55); m = fbm(s.P + 3, 7, 47, 5, .55); c = mix(s.base('#070a1c'), L_('#3a1c66'), step(.42, .68, n)); c = mix(c, L_('#0f4c74'), step(.50, .72, m) * .9); c = mix(c, L_('#c1558f'), step(.60, .78, n * .6 + m * .5) * .7); X, Y, K, d = cells(s, .0105, 51, .55); r = .05 + .13 * K ** 6; c = mix(c, np.array([1, .96, .88]), step(r + .06, r - .02, d) * (.35 + .65 * K)); X, Y, K, d = cells(s, .06, 57, .5); glow = np.exp(-(d / .05) ** 2) + .55 * np.exp(-np.abs(X) / .012) * np.exp(-(Y / .10) ** 2) + .55 * np.exp(-np.abs(Y) / .012) * np.exp(-(X / .10) ** 2); return mix(c, np.array([1., .97, .92]), np.clip(glow, 0, 1))
def tiedye(s, cols, at=(.0, 1.25)):
    dx, dy = np.where(s.torso, s.P[..., 0] - at[0], s.u * 1.2), np.where(s.torso, s.P[..., 1] - at[1], (s.v - 1.2)); r = np.hypot(dx, dy) + .001; a = np.arctan2(dy, dx); n = fbm(s.P, 12, 61) - .5; t = (a / (2 * math.pi) * 2 + r * 7.5 + n * .55) % 1 * len(cols); i = np.floor(t).astype(int); f = step(.55, .98, t - i); C = np.stack([L_(h) for h in cols]); c = mix(C[i % len(cols)], C[(i + 1) % len(cols)], f); white = step(.58, .74, fbm(s.P, 34, 66) * .5 + .5 * (.5 + .5 * np.sin(a * 22 + n * 8))); return mix(c, L_('#f5f2ec'), white * .55)
def checks(s, a, b, size=.022): k = (np.floor(s.u / size) + np.floor(s.v / size)) % 2; return mix(s.base(a), L_(b), k)
def seam(s, lo, hi): return step(lo, lo + .002, s.v) * (1 - step(hi - .002, hi, s.v))
def side_stripe(s, c, cols, wide=.011, gap=.004, legs=True):
    m = s.leg if legs else s.arm; r = .085 if legs else .055; d = np.abs(np.where(np.cos(s.a) > 0, s.a, 9.)) * r; x = np.where(np.cos(s.a) > 0, s.a, 9.) * r; n = len(cols); W = n * wide + (n - 1) * gap
    for i, h in enumerate(cols): x0 = -W / 2 + i * (wide + gap); k = m * step(x0 - s.px / 2, x0 + s.px / 2, x) * (1 - step(x0 + wide - s.px / 2, x0 + wide + s.px / 2, x)); c = mix(c, L_(h), k)
    return c
def raglan(s, body, arms, cuffs=None):
    """The hoodie in two colours: trunk and pocket, sleeves with hood; the ribs can have a third."""
    y = s.P[..., 1]; light = s.trunk(); c = mix(s.base(arms) if isinstance(arms, str) else arms, s.base(body) if isinstance(body, str) else body, light)
    if cuffs: rib = np.maximum(s.torso * (1 - step(.98, .984, y)) * (1 - light), s.arm * step(1.90, 1.93, s.t)); c = mix(c, L_(cuffs), rib)
    return c
def cuffs(s, c, col, frm=1.90): return mix(c, L_(col), s.arm * step(frm, frm + .03, s.t))
def placket(s, c, col, wide=.030, button='#e9e2d2', y=(1.10, 1.56), snap=False):
    """The front strip of a shirt with its buttons."""
    x, Y = s.P[..., 0], s.P[..., 1]; m = s.torso & (s.P[..., 2] > 0); e = s.px; k = m * step(wide / 2 + e, wide / 2 - e, np.abs(x)); c = mix(c, (c * .86 if col is None else L_(col)), k); c = mix(c, c * .45, m * step(.0016, .0004, np.abs(np.abs(x) - wide / 2)) * .8); c = mix(c, c * .7, m * (np.abs(np.abs(x) - wide / 2 + .004) < .0006) * ((Y / .004) % 1 < .6)); by = np.round((Y - .035) / .082) * .082 + .035; d = np.hypot(x, Y - by); c = mix(c, L_(button), m * step(.0060, .0050, d)); hole = np.minimum(np.hypot(np.abs(x) - .0013, np.abs(Y - by) - .0013), 9); return mix(c, L_('#2a2622'), m * step(.0008, .0004, hole))
def zipper(s, c, r, col='#8d8f94', tape='#141416', y0=0, y1=9):
    x, y = s.P[..., 0], s.P[..., 1]; m = s.torso & (s.P[..., 2] > 0) & (y > y0) & (y < y1); c = mix(c, L_(tape), m * step(.0105, .0095, np.abs(x))); t = ((y / .0034 + (x > 0) * .5) % 1 < .55); k = m * (np.abs(x) < .0032) * t; return mix(c, L_(col), k), np.where(m & (np.abs(x) < .0035), .3, r)
def pocket(s, c, x0=.075, y0=1.40, w=.105, h=.115, dark=.55, sides=(1,)):
    """A patch pocket on the chest, drawn as its seams and its shade."""
    x, y = s.P[..., 0], s.P[..., 1]; m = s.torso & (s.P[..., 2] > 0)
    for k in sides: X, Y = np.abs(x - k * x0) - w / 2, y - y0; low = np.maximum(0, np.abs(x - k * x0) * .22); d = np.maximum(X, np.maximum(Y - 0, -(Y + h - low))); c = mix(c, c * dark, m * step(.0022, .0006, np.abs(d))); c = mix(c, c * .75, m * (np.abs(d + .0045) < .0006) * (((x + y) / .0045) % 1 < .6)); c = mix(c, c * .75, m * (np.abs(Y + .022) < .0007) * (X < 0))
    return c
# ---- shoes
def shoe(s, upper, sole='#eceae4', lace=None, toe=None, heel=None, line=None, high=.046, rough=.62):
    y = s.P[..., 1]; x = s.P[..., 0]; c = s.base(upper) if isinstance(upper, str) else upper; al = np.zeros(y.shape)
    from fit import soles
    S = soles(s.b); r = np.zeros(y.shape)
    for i, sd in enumerate(SIDES): q, v, L, w, _ = S[sd]; m = s.side == 1 - 2 * i; X, Z = x - q[0], s.P[..., 2] - q[1]; al = np.where(m, (X * v[0] + Z * v[1]) / L, al); r = np.where(m, (X * v[1] - Z * v[0]) * (1 - 2 * i), r)
    wob = high + .010 * step(-.25, -.45, al) + .004 * step(.25, .48, al)
    if toe: c = mix(c, L_(toe), step(.33, .335, al + .10 * np.abs(r / .06) ** 2) )
    if heel: c = mix(c, L_(heel), step(-.33, -.335, al) * step(.112, .110, y))
    if lace: lx = np.abs(r) < .024; k = (al > -.06) & (al < .22) & lx & (y > .055); c = mix(c, L_(lace), k * ((al * 330 / 13 + np.abs(r) * 18) % 1 < .55) * step(.05, .06, y)); c = mix(c, c * .55, k * ((al * 330 / 13 + np.abs(r) * 18) % 1 >= .55))
    k = 1 - step(wob, wob + .0015, y); c = mix(c, L_(sole), k)
    if line: c = mix(c, L_(line), step(wob * .52, wob * .52 + .0008, y) * (1 - step(wob * .52 + .0052, wob * .52 + .006, y)))
    ground = step(.006, .001, y); c = mix(c, L_('#4a463f'), ground * .6); return c, np.where(k > .5, .72, rough)
