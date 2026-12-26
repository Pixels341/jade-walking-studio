# blender -b --factory-startup -P export_copter.py -- copter     -> Jade-<Name>.blend + <name>.glb
import sys,os; here=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,here)
import bpy,importlib; bpy.ops.wm.read_factory_settings(use_empty=True)
from scene import *
name=sys.argv[sys.argv.index('--')+1]; car=importlib.import_module(name); objs=car.build('all'); root=bpy.data.objects.new(name.capitalize(),None); bpy.context.scene.collection.objects.link(root)
for o in objs: o.parent=root
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(here,'Jade-%s.blend'%name.capitalize()),compress=True); mesh=[o for o in objs if o.type=='MESH']
for o in mesh: bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='normals')
bpy.ops.object.select_all(action='DESELECT'); still=[o for o in mesh if o.name in ('body','trim','extra')]; [o.select_set(True) for o in still]; bpy.context.view_layer.objects.active=still[0]; bpy.ops.object.join()
bpy.ops.object.select_all(action='DESELECT'); keep=[o for o in bpy.context.scene.objects]; [o.select_set(True) for o in keep]; p=os.path.join(here,name+'.glb')
bpy.ops.export_scene.gltf(filepath=p,export_format='GLB',use_selection=True,export_yup=True,export_apply=False,export_extras=True,export_texcoords=True,export_image_format='AUTO',export_cameras=False,export_lights=False,export_animations=False); tr=0
for o in keep:
    if o.type=='MESH': o.data.calc_loop_triangles(); tr+=len(o.data.loop_triangles); print('PART',o.name,len(o.data.loop_triangles),[round(v,3) for v in o.location])
print('TRIS',tr,'MB',round(os.path.getsize(p)/1e6,1))
