# Pictures of dressed people. blender -b -P wear/view.py -- out.jpg baked cloth-folder outfits.json turns person:outfit [person:outfit ...]
import sys, os, json; sys.path.insert(0, os.path.dirname(__file__)); from dress import *
from extra import more
A = sys.argv[sys.argv.index('--') + 1:]; out, folder, cloth, spec = A[:4]; T = [float(t) for t in A[4].split(',')]; bpy.ops.wm.read_factory_settings(use_empty=True); O = json.load(open(spec, encoding='utf8')); n = 0; px = int(os.environ.get('PX', 420)); H = float(os.environ.get('TALL', 1.9)); W = float(os.environ.get('WIDE', 1.0)); y = float(os.environ.get('Y', .95)); x0 = float(os.environ.get('X', 0)); sc, cam = stage((px * len(T) * len(A[5:]), int(px * H)), .75, 3.0); sc.cycles.samples = 12; bodies = {}; mats = {}
def cloth_of(g, d):
    if (g, d) not in mats:
        m = bpy.data.materials.new(d); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f'{cloth}/{d}.webp'); i.image.alpha_mode = 'CHANNEL_PACKED'; t.links.new(i.outputs[0], b.inputs['Base Color']); t.links.new(i.outputs[1], b.inputs['Roughness']); nm = f'{folder}/{g}-n.png'
        if os.path.exists(nm): j = t.nodes.new('ShaderNodeTexImage'); j.image = bpy.data.images.load(nm); j.image.colorspace_settings.name = 'Non-Color'; k = t.nodes.new('ShaderNodeNormalMap'); t.links.new(j.outputs[0], k.inputs['Color']); t.links.new(k.outputs[0], b.inputs['Normal'])
        mats[g, d] = m
    return mats[g, d]
for who in A[5:]:
    p, o = who.split(':'); bodies[p] = b = bodies[p] if hasattr(bodies.get(p), 'C') else Body(p, True); s = O[p][o]; b.neck = p == 'jade' and s.get('neck', True); Q = outfit(b, {g: v for g, v in s['wear'].items()}, folder, bodies); objs = []; extra = more(b, Q, s, folder)
    for g, q in Q.items(): me = bpy.data.meshes.new(g); me = mesh(g, q['P'], q['I']); uv = me.uv_layers.new(); uv.data.foreach_set('uv', q['uv'].astype('f4').ravel()); me.materials.append(cloth_of(g, s['cloth'][g])); objs.append(me)
    for e in extra: me = mesh(e['name'], e['P'], e['I'], e['C']); paint(me, e.get('rough', .8)); objs.append(me)
    k = keep(b, arms=-.9 if s.get('bare') else .90); I = b.I[k[b.I].all(1)]; me = mesh('skin', b.P, I, np.clip(b.C, 0, 1) ** 2.2); paint(me); objs.append(me)
    for t in T:
        a = math.radians(t)
        for me in objs: ob = bpy.data.objects.new('o', me); sc.collection.objects.link(ob); ob.rotation_euler = (0, 0, -a); ob.location = (n * W - x0 * math.cos(a), 0, 0)
        n += 1
cam.location = ((n - 1) * W / 2, -6, y); cam.rotation_euler = (math.pi / 2, 0, 0); cam.data.ortho_scale = max(n * W, W * H); sc.render.filepath = out; bpy.ops.render.render(write_still=True)
