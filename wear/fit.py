# Fits a garment that was cut off one person to another one: along the joints, as wide as the other body is there, its own folds kept.
# blender -b -P wear/fit.py -- person cut-folder out-folder garment[,garment...]
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from body import *
from cut import *
# heights: crotch, hips, top of the trousers, waist, ribs, chest, joint of the arm, joint of the neck, chin. Of each: half width, front, back (cm)
BODY = {
 'd': dict(y=[.885, 1.00, 1.135, 1.20, 1.30, 1.40, 1.463, 1.561, 1.64], w=[21, 19.6, 15.6, 15.0, 16.6, 17.5, 20, 20, 20], f=[11, 13, 13.3, 12.9, 13, 12.9, 11.5, 4.2, 4.2], b=[14.5, 16.8, 12.5, 12.8, 15.2, 16.8, 17.7, 14.8, 14.8], arm=[.062, .052, .046, .034], leg=[.115, .098, .072, .076, .058]),
 'pixels': dict(y=[.765, .865, 1.02, 1.08, 1.18, 1.28, 1.34, 1.398, 1.475], w=[20.3, 19.2, 15.2, 14.4, 14.6, 15.8, 18.6, 18.6, 18.6], f=[10, 12.4, 12.6, 12.2, 12.2, 12.2, 9.8, 5.6, 5.6], b=[10.6, 12.5, 11.8, 11.8, 12.4, 13.6, 14.6, 11.6, 11.6], arm=[.052, .043, .039, .030], leg=[.110, .092, .070, .070, .056]),
 'robin': dict(y=[.83, .90, .985, 1.07, 1.17, 1.27, 1.385, 1.418, 1.50], w=[21.6, 21.2, 18.4, 14.4, 13.8, 15.2, 16.6, 16.6, 16.6], f=[8.6, 11.3, 12.4, 12.6, 13.2, 16.2, 8.6, 3.4, 3.4], b=[13.5, 15.6, 14.2, 11.6, 11.0, 12.0, 12.6, 11.6, 11.6], arm=[.046, .039, .035, .027], leg=[.120, .090, .064, .064, .054]),
 'jade': dict(y=[.90, 1.00, 1.14, 1.215, 1.30, 1.38, 1.447, 1.53, 1.625], w=[21.5, 20.8, 16.8, 14.6, 14.4, 15.4, 17.2, 17.2, 17.2], f=[4.6, 6.0, 7.0, 5.4, 8.0, 10.6, 7.6, 3.6, 3.6], b=[19, 20.6, 16.4, 12.9, 13.6, 15.4, 16.6, 13.8, 13.8], arm=[.046, .039, .036, .028], leg=[.112, .090, .068, .068, .056]) }
SIDES = ('Left', 'Right')
def ankle(b, s, h=.10): k, f = b.at[s + 'Leg'], b.at[s + 'Foot']; return k + (f - k) * (k[1] - h) / (k[1] - f[1])
def group(n):
    s = 'Left' if 'Left' in n else 'Right' if 'Right' in n else ''
    if n.startswith('Arm '): return {s + ('Fore' if 'fore' in n else 'Upper'): 1}
    if n.startswith('Leg '): return {s + 'Thigh': .5, s + 'Shin': .5} if 'knee' in n else {'T': .5, s + 'Thigh': .5}
    if 'Hand' in n: return {s + 'Hand': 1}
    if 'ForeArm' in n: return {s + 'Fore': 1}
    if 'Shoulder' in n: return {'T': 1}
    if 'Arm' in n: return {s + 'Upper': 1}
    if 'UpLeg' in n: return {s + 'Thigh': 1}
    if 'Foot' in n or 'Toe' in n: return {s + 'Shin': 1}
    if 'Leg' in n: return {s + 'Shin': 1}
    return {'T': 1}
NAMES = ['T'] + [s + x for s in SIDES for x in ('Upper', 'Fore', 'Hand', 'Thigh', 'Shin')]
def shares(b, own, P, I, rounds=14):
    M = np.zeros((len(b.names), len(NAMES)))
    for i, n in enumerate(b.names):
        for k, v in group(n).items(): M[i, NAMES.index(k)] = v
    W = (b.W[own][:, :, None] * M[b.J[own]]).sum(1); return smooth(W, P, I, rounds)
def smooth(W, P, I, rounds, k=.6): return soften(np.asarray(W, 'f8'), I, np.full(len(P), k), rounds) if rounds else W
def turn(a, b): a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def rod(P, a, b, a2, b2, r, r2, ease, roll=0):
    """Along one bone. r: how thick the limb is at both ends here, r2 there; ease: how much room the cloth leaves."""
    u, u2 = b - a, b2 - a2; L, L2 = np.linalg.norm(u), np.linalg.norm(u2); e = u / L; t = (P - a) @ e; q = P - a - t[:, None] * e; R = turn(u, u2); f = np.clip(t / L, -.1, 1.15)[:, None]; k = (r2[0] + (r2[1] - r2[0]) * f + ease) / (r[0] + (r[1] - r[0]) * f + ease); q = q @ R.T * k
    if roll: g = roll * np.clip(f, 0, 1); x = u2 / L2; q = q * np.cos(g) + np.cross(x, q) * np.sin(g)
    return a2 + (t / L)[:, None] * u2 + q
def trunk(P, A, B, ease):
    y, ya, yb = P[:, 1], A['y'], B['y']; slope = lambda i: (yb[i + 1] - yb[i]) / (ya[i + 1] - ya[i]); Y = np.interp(y, ya, yb); Y = np.where(y < ya[0], yb[0] + (y - ya[0]) * 1.0, Y); Y = np.where(y > ya[-1], yb[-1] + (y - ya[-1]), Y); g = lambda T, k: np.interp(y, ya, T[k]) / 100
    k = (g(B, 'w') + ease) / (g(A, 'w') + ease); X = P[:, 0] * k; fa, ba, fb, bb = g(A, 'f'), g(A, 'b'), g(B, 'f'), g(B, 'b'); ca, cb = (fa - ba) / 2, (fb - bb) / 2; ha, hb = (fa + ba) / 2 + ease, (fb + bb) / 2 + ease; z = P[:, 2] - ca; Z = cb + z * hb / ha; return np.stack([X, Y, Z], 1)
def calm(T):
    """The tables as gentle curves."""
    y = np.array(T['y'], 'f8'); n = np.linspace(y[0], y[-1], 121); w = np.exp(-np.arange(-20, 21) ** 2 / (2 * (.022 / (n[1] - n[0])) ** 2)); w /= w.sum(); f = lambda v: np.convolve(np.pad(np.interp(n, y, v), 20, 'edge'), w, 'valid'); return f
def tables(a, b):
    A, B = BODY[a], BODY[b]; n = np.linspace(0, 8, 161); at = lambda T, k: np.interp(n, np.arange(9), T[k]); w = np.exp(-np.arange(-24, 25) ** 2 / (2 * 7. ** 2)); w /= w.sum(); f = lambda v: np.convolve(np.pad(v, 24, 'reflect', reflect_type='odd'), w, 'valid'); return [{k: f(at(T, k)) for k in ('y', 'w', 'f', 'b')} for T in (A, B)]
def fit(name, b, folder, ease=None, legs=1, bodies={}):
    d = np.load(f'{folder}/{name}.npz'); P, I, own = d['P'], d['I'], d['own']; p = G[name][0]
    if p == b.p: return dict(P=P, I=I, own=own, W=None)
    a = bodies.get(p) or bodies.setdefault(p, Body(p, False)); A, B = BODY[p], BODY[b.p]; ta, tb = tables(p, b.p); S = shares(a, own, P, I); e = {'hoodie': .020, 'jeans': .010, 'cargo': .016}.get(name, .004) if ease is None else ease
    out = trunk(P, ta, tb, e) * S[:, :1]
    for s in SIDES:
        X = [a.at[s + 'Arm'], a.at[s + 'ForeArm'], a.at[s + 'Hand']]; Y = [b.at[s + 'Arm'], b.at[s + 'ForeArm'], b.at[s + 'Hand']]; r, q = A['arm'], B['arm']; g = lambda n: S[:, [NAMES.index(s + n)]]
        out = out + rod(P, X[0], X[1], Y[0], Y[1], r[:2], q[:2], e) * g('Upper') + rod(P, X[1], X[2], Y[1], Y[2], r[2:], q[2:], e) * (g('Fore') + g('Hand'))
        X = [a.at[s + 'UpLeg'], a.at[s + 'Leg'], ankle(a, s)]; Y = [b.at[s + 'UpLeg'], b.at[s + 'Leg'], ankle(b, s)]; r, q = A['leg'], B['leg']; out = out + rod(P, X[0], X[1], Y[0], Y[1], [r[0], r[2]], [q[0], q[2]], e) * g('Thigh') + rod(P, X[1], X[2], Y[1], Y[2], [r[3], r[4]], [q[3], q[4]], e) * g('Shin')
    return dict(P=out / S.sum(1, keepdims=True), I=I, own=own, W=None)
def soles(b):
    out = {}
    for s in SIDES: m = (b.P[:, 1] < .055) & (b.P[:, 0] * (1 if s == 'Left' else -1) > 0); q = b.P[m][:, [0, 2]]; c = (q.max(0) + q.min(0)) / 2; v = np.linalg.eigh(np.cov((q - q.mean(0)).T))[1][:, 1]; v = v * np.sign(v[1]); t = (q - c) @ v; c = c + v * (t.max() + t.min()) / 2; w = (q - c) @ np.array([v[1], -v[0]]); out[s] = (c + np.array([v[1], -v[0]]) * (w.max() + w.min()) / 2, v, (t.max() - t.min()), w.max() - w.min(), b.P[m][:, 1].min())
    return out
def shoes(name, b, folder, long=None, bodies={}):
    d = np.load(f'{folder}/{name}.npz'); P, I = d['P'], d['I']; p = G[name][0]; a = bodies.get(p) or bodies.setdefault(p, Body(p, False)); 
    if p == b.p: return dict(P=P, I=I, own=d['own'], W=None)
    A, B = soles(a), soles(b); Q = P.copy()
    for s in SIDES: m = P[:, 0] * (1 if s == 'Left' else -1) > 0; c, v, L, w, y = A[s]; c2, v2, L2, w2, y2 = B[s]; k = (long or L2) / L; q = P[m][:, [0, 2]] - c; f, r = q @ v * k, q @ np.array([v[1], -v[0]]) * k; h = c2[None] + f[:, None] * v2 + r[:, None] * np.array([v2[1], -v2[0]]); Q[m] = np.stack([h[:, 0], (P[m][:, 1] - y) * k + y2, h[:, 1]], 1)
    return dict(P=Q, I=I, own=d['own'], W=None)
if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--') + 1:]; b = Body(A[0], False); os.makedirs(A[2], exist_ok=True)
    print('SOLES', b.p, {s: [np.round(x, 3).tolist() for x in v] for s, v in soles(b).items()})
    for g in A[3].split(','): r = (shoes if g in ('dshoe', 'sneak', 'boots') else fit)(g, b, A[1]); np.savez(f'{A[2]}/{b.p}-{g}.npz', P=r['P'], I=r['I'], own=r['own']); print('FIT', b.p, g, np.round(r['P'].min(0), 3).tolist(), np.round(r['P'].max(0), 3).tolist())
