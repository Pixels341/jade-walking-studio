# blender -b -P wear/show.py -- out.jpg x y width turns file.npz[+file.npz...] ... : pictures of cut or fitted clothes, one row for every set
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from body import *
A = sys.argv[sys.argv.index('--') + 1:]; out, x, y, w = A[0], *map(float, A[1:4]); T = [float(t) for t in A[4].split(',')]; sets = A[5:]; bpy.ops.wm.read_factory_settings(use_empty=True); H = float(os.environ.get('TALL', 1.25)); px = int(os.environ.get('PX', 420)); sc, cam = stage((px * len(T) * len(sets), int(px * H)), .9, 2.4); W = w; n = 0
from cut import G
B = {}
def body(p): B[p] = B.get(p) or Body(p); return B[p]
for s in sets:
    objs = []
    for f in s.split('+'):
        if f.startswith('skin:'): # what stays of the person: skin:person:file with a mask
            _, p, m = f.split(':', 2); b = body(p); k = np.load(m)['keep']; I = b.I[k[b.I].all(1)]; me = mesh(f, b.P, I, np.clip(b.C, 0, 1) ** 2.2); paint(me); objs.append(me); continue
        d = np.load(f); name = os.path.basename(f).split('.')[0].split('-')[-1]; 
        if 'col' in d: C = d['col']
        elif 'own' in d: C = np.clip(body(G[name][0]).C[d['own']], 0, 1) ** (2.2 * float(os.environ.get('LIFT', .55)))
        else: C = np.full((len(d['P']), 3), .5)
        me = mesh(f, d['P'], d['I'], C); paint(me); objs.append(me)
    for t in T:
        a = math.radians(t)
        for me in objs: o = bpy.data.objects.new('o', me); sc.collection.objects.link(o); o.rotation_euler = (0, 0, -a); o.location = (n * W - x * math.cos(a), 0, 0)
        n += 1
cam.location = ((n - 1) * W / 2, -6, y); cam.rotation_euler = (math.pi / 2, 0, 0); cam.data.ortho_scale = max(n * W, W * H); sc.render.filepath = out; bpy.ops.render.render(write_still=True)
