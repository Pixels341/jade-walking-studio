# Light versions of the people, for opponents and passers-by: blender -b --factory-startup -P people/lite.py -- in.glb out.glb [picture.png]
import bpy, sys, math
src, out, *pic = sys.argv[sys.argv.index('--') + 1:]
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
bpy.ops.import_scene.gltf(filepath=src, bone_heuristic='BLENDER')
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
# how many triangles each kind of surface may keep
GOAL = {'under-layer': 15000, 'body': 24000, 'skin': 2500, 'face': 9000, 'hands': 9000, 'eye': 900, 'cornea': 0, 'lens': 200, 'frame': 1600, 'strands': 0, 'lid edge': 0, 'mouth': 500, 'oral': 0, 'underarm': 1500, 'cloth inside': 0, 'hair': 1500, 'lash': 600}
def goal(ob, mat, n):
    name = (ob.name + ' ' + mat).lower()
    for k in ('strands', 'cornea', 'lid edge', 'oral', 'cloth inside'):
        if k in name: return 0
    if 'under-layer' in name: return 15000
    if 'finger skin' in name or 'glove' in name: return 5000
    if 'nails' in name: return 700
    if 'lash' in name: return 700
    if 'face hair' in name: return 2200
    if 'eyelid' in name or 'lids' in name: return 700
    if 'lens' in name: return 200
    if 'frame' in name: return 1600
    if 'eye' in mat.lower(): return 900
    if 'mouth' in name: return 500
    if 'underarm' in name or 'sleeve' in name: return 6000 if n > 20000 else 1400
    if 'face' in name: return 8000
    if mat.lower().endswith('skin'): return 1500
    return 26000 if n > 60000 else min(n, 3000)
keep = []
for ob in [o for o in bpy.data.objects if o.type == 'MESH']:
    if not ob.vertex_groups: bpy.data.objects.remove(ob); continue
    ob.shape_key_clear() if ob.data.shape_keys else None
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    if len(ob.data.materials) > 1:
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
    keep += [o for o in bpy.context.selected_objects if o.type == 'MESH']
done = []
for ob in keep:
    ob.data.calc_loop_triangles(); n = len(ob.data.loop_triangles); mat = ob.active_material.name if ob.active_material else ''; g = goal(ob, mat, n)
    if not g or not n: bpy.data.objects.remove(ob); continue
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.00002); bpy.ops.object.mode_set(mode='OBJECT')
    if g < n:
        m = ob.modifiers.new('less', 'DECIMATE'); m.ratio = g / n; m.use_collapse_triangulate = True
        while ob.modifiers.find('less') > 0: bpy.ops.object.modifier_move_up(modifier='less')
        bpy.ops.object.modifier_apply(modifier='less')
    ob.data.calc_loop_triangles(); print('LITE', ob.name, '|', mat, n, '->', len(ob.data.loop_triangles)); done.append(ob)
for im in bpy.data.images:
    if im.size[0] > 1024: im.scale(1024, max(1, im.size[1] * 1024 // im.size[0]))
for m in bpy.data.materials:
    if not m.use_nodes: continue
    for l in list(m.node_tree.links):
        if l.to_socket.name in ('Normal', 'Roughness', 'Metallic') and l.to_node.type in ('BSDF_PRINCIPLED',): m.node_tree.links.remove(l)
    for n in m.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED': n.inputs['Roughness'].default_value = .78; n.inputs['Metallic'].default_value = 0
print('LITE TOTAL', sum(len(o.data.loop_triangles) for o in done))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_morph=False, export_animations=False, export_image_format='AUTO', export_jpeg_quality=86, export_apply=False, export_yup=True, export_skins=True, export_def_bones=False, export_all_influences=False)
if pic:
    sc = bpy.context.scene; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.location = (0.9, -3.3, 1.35); cam.rotation_euler = (math.radians(86.5), 0, math.radians(15)); cam.data.lens = 62
    for r, e in (((50, 0, 30), 3.2), ((60, 0, -60), 1.4)): l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); l.data.energy = e; l.rotation_euler = [math.radians(a) for a in r]; sc.collection.objects.link(l)
    sc.world = bpy.data.worlds.new('w'); sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x = 520; sc.render.resolution_y = 760; sc.render.filepath = pic[0]; bpy.ops.render.render(write_still=True)
