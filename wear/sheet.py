# The cloth of a skirt laid flat, so that the patterns of designs.py can be painted on it: the front half above, the back half below, each with its strip of band.
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from cloth import *
from sew import crevices, unit
from cut import normals
class Sheet(Flat):
    def __init__(s, b, q, size=1536):
        F = q['info']; o = F['o']; X, U, m, n = F['X'], F['U'], F['m'], F['n']; s.g = 'skirt'; s.b = b; s.p = b.p; s.n = size; c = (np.arange(size) + .5) / size; low = c < .5; w = c - np.where(low, 0, .5); band = w < .0575; al = np.clip((.494 - w) / .425, 0, 1); f = np.clip((w - .010) / .044, 0, 1); u = np.clip((c - .004) / .992, 0, 1); s.on = np.ones((size, size), bool); one = np.ones((size, size)); col = lambda v: np.broadcast_to(np.asarray(v)[:, None], (size, size)); half = lambda a, b_: np.where(low[:, None], a[None], b_[None])
        ar_f, ar_b = .25 + u / 2, np.where(u >= .5, (u - .5) / 2, .75 + u / 2); s.around = half(ar_b, ar_f); s.t = np.where(band[:, None], 0, col(al)); s.band = col(band); s.f = col(f); I, _ = grid_of(X); N = normals(X.reshape(-1, 3), I)
        ao = crevices(X.reshape(-1, 3), I, X.reshape(-1, 3), N).reshape(m, n); U2 = np.append(U, 1.); order = lambda Z: np.concatenate([Z, Z[:, :1]], 1)
        def lay(Z):
            """Values of the grid at every spot of the picture."""
            Z = order(Z); out = []
            for a in (ar_b, ar_f): i = np.clip(np.searchsorted(U2, a, 'right') - 1, 0, n - 1); d = U2[i + 1] - U2[i]; t = np.where(d > 1e-9, (a - U2[i]) / np.maximum(d, 1e-9), 0); t = t.reshape((1, -1) + (1,) * (Z.ndim - 2)); H = Z[:, i] * (1 - t) + Z[:, i + 1] * t; r = al * (m - 1); j = np.clip(r.astype(int), 0, m - 2); g = (r - j).reshape((-1, 1) + (1,) * (Z.ndim - 2)); out.append(H[j] * (1 - g) + H[j + 1] * g)
            k = low.reshape((-1, 1) + (1,) * (Z.ndim - 2)); return np.where(k, out[0], out[1])
        s.P = lay(X); s.P[..., 1] = np.where(s.band, F['y0'] + s.f * (F['y1'] - F['y0']), s.P[..., 1]); s.ao = np.where(s.band, 1, lay(ao[..., None])[..., 0]); s.ao = blur(s.ao, 3, s.on).astype('f8'); s.ao = np.clip(s.ao / np.percentile(s.ao, 80), 0, 1); s.long = F['long']; s.deep = s.t * s.long; s.high = F['y1'] - F['y0']
        full, gather, C0 = o.get('full', .55), o.get('gather', 1.), F['C0']; s.edge = np.full((size, size), 9.)
        if o['kind'] == 'drape' and not o.get('tiers'):   # cut from flat cloth in gores, so the pattern runs straight in each
            g = o.get('gores', 4); gc = np.round((s.around - .5) * g) / g; th = (s.around - .5 - gc) * 2 * math.pi * full; r0 = C0 * gather / (2 * math.pi * full); r = r0 + s.deep; s.u = r * np.sin(th) + gc * C0 * gather * 3; s.v = r0 - r * np.cos(th); s.edge = (.5 / g - np.abs(s.around - .5 - gc)) * 2 * math.pi * full * r
        else: s.u = lay(F['cu'][..., None])[..., 0]; s.v = -s.deep; s.edge = (.25 - np.abs(np.abs(s.around - .5) - .25)) * 0 + np.abs(np.abs(s.around - .5) - .25) * 1.1
        s.tiers = [a for a, _ in o.get('tiers', [])]; s.u = np.where(s.band, (s.around - .5) * F['cu'][0].ptp() if hasattr(F['cu'][0], 'ptp') else (s.around - .5) * (F['cu'][0].max() - F['cu'][0].min()), s.u); s.v = np.where(s.band, s.f * s.high, s.v); s.a = (s.around - .5) * 2 * math.pi; s.side = np.where(s.a > 0, 1, -1); no = np.zeros((size, size), bool); s.arm = s.leg = s.lining = no; s.torso = ~no; s.fine = one; s.wide = one; s.scale = q['scale']; s.px = 1 / (q['scale'] * size); s.x = s.u
def grid_of(X):
    from sew import rows
    I, uv = rows(X); P = X.reshape(-1, 3); N = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); d = P[I].mean(1) - P.mean(0); d[:, 1] = 0; return (I[:, [0, 2, 1]], uv) if (N * d).sum() < 0 else (I, uv)
