# blender -b --factory-startup -P export.py     -> Jade-Convertible.blend + convertible.glb
import sys,os; here=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,here)
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from scene import *; import car
objs=car.build('all'); root=bpy.data.objects.new('Convertible',None); bpy.context.scene.collection.objects.link(root)
for o in objs: o.parent=root
studio(); s=bpy.context.scene; c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); s.collection.objects.link(c); l,t,f=VIEWS['tq']; c.data.lens=f; c.location=l; c.rotation_euler=(Vector(t)-Vector(l)).to_track_quat('-Z','Y').to_euler(); s.camera=c
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(here,'Jade-Convertible.blend'),compress=True)
for o in objs:                                   # bake the shading normals, then join what never moves
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='normals')
inside=[o for o in objs if o.name in ('cabin','cabin_driver')]; still=[o for o in objs if o not in inside and o.name.split('_')[0] not in ('wheel','caliper','steering','windscreen','door','needle','c')]
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in inside]; bpy.context.view_layer.objects.active=inside[0]; bpy.ops.object.join(); inside[0].name='interior'
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in still]; bpy.context.view_layer.objects.active=still[0]; bpy.ops.object.join(); still[0].name='body'
bpy.ops.object.select_all(action='DESELECT'); keep=[o for o in s.objects if o.type=='MESH' and o.name!='floor']; [o.select_set(True) for o in keep]; root.select_set(True)
p=os.path.join(here,'convertible.glb'); bpy.ops.export_scene.gltf(filepath=p,export_format='GLB',use_selection=True,export_yup=True,export_apply=False,export_extras=True,export_texcoords=True,export_image_format='AUTO',export_cameras=False,export_lights=False,export_animations=False)
tr=0
for o in keep: o.data.calc_loop_triangles(); tr+=len(o.data.loop_triangles); print('PART',o.name,len(o.data.loop_triangles),[round(v,3) for v in o.location])
print('TRIS',tr,'MB',round(os.path.getsize(p)/1e6,1))
