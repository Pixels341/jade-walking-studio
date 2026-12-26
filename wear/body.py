# The bodies as plain arrays (written by wear/body.mjs), with helpers to look at them. Used by every script of the clothes.
import bpy, json, math, os, numpy as np
RAW = os.environ.get('RAW', '')
def raw(p, k, t, c): a = np.fromfile(f'{RAW}/{p}/{k}.raw', t); return a.reshape(-1, c) if c > 1 else a
def picture(path):
    im = bpy.data.images.load(path, check_existing=True); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w * h * 4, 'f4'); im.pixels.foreach_get(a); return a.reshape(h, w, 4)[:, :, :3]
class Body:
    def __init__(s, p, colours=True):
        s.p = p; s.info = json.load(open(f'{RAW}/{p}/info.json')); s.P = raw(p, 'P', 'f4', 3).astype('f8'); s.N = raw(p, 'N', 'f4', 3); s.U = raw(p, 'U', 'f4', 2); s.J = raw(p, 'J', 'u2', 4); s.W = raw(p, 'W', 'f4', 4); s.I = raw(p, 'I', 'u4', 3).astype('i8'); s.K = raw(p, 'K', 'u1', 1); s.V = raw(p, 'C', 'f4', 3)
        s.lift = -s.P[:, 1].min(); s.P[:, 1] += s.lift; s.names = [short(j['name']) for j in s.info['joints']]; s.at = {n: np.array(j['at']) + [0, s.lift, 0] for n, j in zip(s.names, s.info['joints'])}; s.up = [j['up'] for j in s.info['joints']]
        s.dom = s.J[np.arange(len(s.P)), s.W.argmax(1)]
        if colours:
            s.C = np.ones((len(s.P), 3), 'f4')
            for i, q in enumerate(s.info['parts']):
                m = s.K == i
                if q['tex'] is None: s.C[m] = np.array(q['color'][:3] if q['color'] else [1, 1, 1]) ** (1 / 2.2); continue
                a = picture(f"{RAW}/{p}/{s.info['textures'][q['tex']]}"); h, w = a.shape[:2]; u = s.U[m] % 1; s.C[m] = a[np.minimum(h - 1, ((1 - u[:, 1]) * h).astype(int)), np.minimum(w - 1, (u[:, 0] * w).astype(int))]
def short(n): return n.replace('mixamorig:', '').replace('Pinky', 'Little').replace('Jade Left hip', 'Leg Left hip').replace('Jade Right hip', 'Leg Right hip')
def mesh(name, P, I, C=None, U=None, smooth=True):
    me = bpy.data.meshes.new(name); Q = np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1).astype('f4'); me.vertices.add(len(Q)); me.vertices.foreach_set('co', Q.ravel()); I = np.asarray(I); me.loops.add(I.size); me.loops.foreach_set('vertex_index', I.ravel().astype('i4')); me.polygons.add(len(I)); me.polygons.foreach_set('loop_start', np.arange(0, I.size, 3, dtype='i4')); me.polygons.foreach_set('loop_total', np.full(len(I), 3, 'i4')); me.polygons.foreach_set('use_smooth', np.full(len(I), smooth))
    if C is not None: a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([C, np.ones((len(C), 1))], 1).astype('f4').ravel())
    if U is not None: uv = me.uv_layers.new(); uv.data.foreach_set('uv', U[I.ravel()].astype('f4').ravel())
    me.update(); return me
def stage(size, bright=1.5, sun=2.6):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 8; sc.cycles.use_denoising = True; sc.cycles.device = 'CPU'; sc.render.resolution_x, sc.render.resolution_y = size; sc.view_settings.view_transform = 'Standard'; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = bright
    s = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); s.data.energy = sun; s.rotation_euler = (.9, .25, .5); sc.collection.objects.link(s); c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.type = 'ORTHO'; sc.render.image_settings.file_format = 'JPEG'; return sc, c
def paint(me, rough=.9, gamma=1):
    m = bpy.data.materials.new('v'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; a = m.node_tree.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'Col'; m.node_tree.links.new(a.outputs[0], b.inputs['Base Color']); me.materials.append(m); return m
