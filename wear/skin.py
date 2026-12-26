# What stays of a person under other clothes: head, neck and hands, or also the arms.
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from body import *
from cut import limb, parts, lum, warm, ARM, LEG
NECK = {'jade': 1.545, 'd': 1.572, 'pixels': 1.408, 'robin': 1.385}
step = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
def scar(b):
    """Low on the neck: where the picture shows something other than skin (the edge of their own shirt, a cord), and a finger's breadth around it."""
    if b.p not in ('d', 'pixels'): return np.zeros(len(b.P), bool)
    y = b.P[:, 1]; low = (y > NECK[b.p] - .03) & (y < NECK[b.p] + .055) & (np.hypot(b.P[:, 0], b.P[:, 2] - b.at['Neck'][2]) < .13) & (limb(b, ARM) < .3); bad = low & ~((warm(b.C) > .15) & (lum(b.C) > .30)); _, same = np.unique(np.round(b.P / 2e-5).astype('i8'), axis=0, return_inverse=True); same = same.ravel()
    for _ in range(3): w = np.zeros(same.max() + 1, bool); w[same[bad]] = True; bad = w[same]; bad[b.I[bad[b.I].any(1)]] = True; bad &= low
    return bad
# in a hood or a high collar the skin of D ends a little higher, where the neck is still whole
high = lambda b, Q, s: NECK['d'] + .036 if b.p == 'd' and ('hoodie' in Q or (s.get('collar') or [''])[0] == 'stand') else None
def keep(b, arms=.90, chest=None, top=None):
    """arms: from which part of the forearm on the skin is seen (0 elbow, 1 wrist)"""
    y = b.P[:, 1]; A = limb(b, ARM); head = (y > (NECK[b.p] + (.028 * step((b.at['Neck'][2] + .01 - b.P[:, 2]) / .03) if b.p == 'pixels' else 0) if chest is None else chest)) & (A < .3); r = np.hypot(b.P[:, 0], b.P[:, 2] - b.at['Neck'][2]); skin = (warm(b.C) > .10) & (lum(b.C) > .22); own = np.zeros(len(y), bool)
    if b.p == 'jade': head &= (r < .078) | (y > 1.625); head &= (not getattr(b, 'neck', False)) | skin | (y > 1.665) | (lum(b.C) > .42)   # with a neck of its own below, the black collar goes
    elif b.p == 'pixels': head &= skin | (y > 1.49)
    elif b.p == 'robin': head &= (r < .088) | (y > 1.46); head &= skin | (y > 1.47) | ~parts(b, 'Robin body')
    else: head &= skin | (y > 1.65)
    for s in ('Left', 'Right'):
        e, h = b.at[s + 'ForeArm'], b.at[s + 'Hand']; u = h - e; t = (b.P - e) @ u / (u @ u); side = b.P[:, 0] * (1 if s == 'Left' else -1) > .1; m = side & (A > .8) & (t > arms); own |= m & ((skin & ((lum(b.C) > .42) | (t > 1.25))) | (b.p == 'jade') | (t > 1.3))
    k = (head & ~scar(b)) | own; f = k[b.I].all(1); T = b.I[f]; root = np.arange(len(y)); _, same = np.unique(np.round(b.P / 2e-5).astype('i8'), axis=0, return_inverse=True); same = same.ravel(); lab = np.arange(same.max() + 1)   # scraps that hang in the air go
    T = same[T]
    for _ in range(400):
        m = lab[T].min(1); new = lab.copy()
        for c in range(3): np.minimum.at(new, T[:, c], m)
        new = new[new]
        if (new == lab).all(): break
        lab = new
    g = lab[T[:, 0]]; n = np.bincount(g, minlength=len(lab)); size = n[lab[same]]; return k & (size > (300 if b.p == 'jade' else 60))
if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--') + 1:]; b = Body(A[0]); np.savez(A[1], keep=keep(b))
