# blender -b -P wear/zoom.py -- out.jpg person x y width turns(degrees,comma) : close-ups with a height scale, brightened
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from body import *
A = sys.argv[sys.argv.index('--') + 1:]; out, p, x, y, w = A[0], A[1], *map(float, A[2:5]); T = [float(t) for t in A[5].split(',')]; bpy.ops.wm.read_factory_settings(use_empty=True)
b = Body(p); C = np.clip(b.C, 0, 1) ** 2.2; k = float(os.environ.get('LIFT', .45)); C = np.clip(C, 0, 1) ** k; me = mesh(p, b.P, b.I, C); paint(me); sc, cam = stage((560 * len(T), 700), .9, 2.2); W = w; D = 4 * W + 2
for i, t in enumerate(T):
    a = math.radians(t); o = bpy.data.objects.new('o', me); sc.collection.objects.link(o); o.rotation_euler = (0, 0, -a); cx = x * math.cos(a) - 0 * math.sin(a); o.location = (i * W - cx, 0, 0)
    lines = []
    n = int(math.ceil(W * 1.25 / .02)); y0 = round((y - W * .625) / .02) * .02
    for j in range(n + 1):
        h = y0 + j * .02; big = round(h * 100) % 10 == 0; q = bpy.data.objects.new('l', bpy.data.meshes.new('l')); r = .0011 if big else .0005; L = .5 * W if big else .06 * W; q.data.from_pydata([(i * W - W / 2, -1.5, h - r), (i * W - W / 2 + L, -1.5, h - r), (i * W - W / 2 + L, -1.5, h + r), (i * W - W / 2, -1.5, h + r)], [], [(0, 1, 2, 3)]); m = bpy.data.materials.get('line') or bpy.data.materials.new('line'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (1, 0, .1, 1); q.data.materials.append(m); sc.collection.objects.link(q)
        if big: t3 = bpy.data.objects.new('t', bpy.data.curves.new('t', 'FONT')); t3.data.body = f'{h:.2f}'; t3.data.size = .035 * W / .7 * .7; t3.location = (i * W - W / 2 + .07 * W, -1.5, h + .003); t3.rotation_euler = (math.pi / 2, 0, 0); t3.data.materials.append(m); sc.collection.objects.link(t3)
cam.location = ((len(T) - 1) * W / 2, -4, y); cam.rotation_euler = (math.pi / 2, 0, 0); cam.data.ortho_scale = len(T) * W if len(T) * 560 >= 700 else W * 1.25; sc.render.filepath = out; bpy.ops.render.render(write_still=True)
