"""Pictures of the station with its lamps: blender -b --factory-startup -P land/staview.py -- folder name:x,y,z,tx,ty,tz,lens ..."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from station import *; from mathutils import Vector
A=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; k=Home(0,5); everything(k); P=k.packed()[0]; H_=os.path.dirname(os.path.abspath(__file__)); n=0
LOOKS=dict(gloss=(.25,0),chrome=(.12,1),metal=(.45,.6),coat=(.3,.3),cloth=(.95,0),plain=(.85,0),dark=(.9,0),rubber=(.8,0),arcvinyl=(.42,0),arctile=(.2,0),wood=(.7,0),solar=(.08,.2),glass=(.05,0)); PIC={}
for m in P:
    for d in ('arctex','tex'):
        f=os.path.join(H_,d,m+'.webp')
        if os.path.exists(f): PIC[m]=bpy.data.images.load(f); break
print('pictures',list(PIC))
for m,(p,N,F,U,C,sh) in P.items():
    if m=='glass': continue
    me=bpy.data.meshes.new(m); me.vertices.add(len(p)); me.vertices.foreach_set('co',np.stack([p[:,0],-p[:,2],p[:,1]],1).astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,3).astype(np.int32)); me.polygons.foreach_set('loop_total',np.full(len(F),3,np.int32)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth',np.ones(len(F),bool))
    a=me.color_attributes.new('c','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[np.where(C<=.04045,C/12.92,((np.maximum(C,0)+.055)/1.055)**2.4),np.ones(len(C))].astype(np.float32).ravel()); u=me.uv_layers.new(name='u'); u.data.foreach_set('uv',U[F.ravel()].astype(np.float32).ravel()); me.normals_split_custom_set_from_vertices(np.stack([N[:,0],-N[:,2],N[:,1]],1).tolist())
    o=bpy.data.objects.new(m,me); S.collection.objects.link(o); mt=bpy.data.materials.new(m); mt.use_nodes=True; T=mt.node_tree; b=[q for q in T.nodes if q.type=='BSDF_PRINCIPLED'][0]; r,q=LOOKS.get(m,(.75,0)); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=q; c=T.nodes.new('ShaderNodeVertexColor'); c.layer_name='c'; src=c.outputs[0]
    if m in PIC: t=T.nodes.new('ShaderNodeTexImage'); t.image=PIC[m]; mx=T.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; T.links.new(c.outputs[0],mx.inputs[6]); T.links.new(t.outputs[0],mx.inputs[7]); src=mx.outputs[2]
    T.links.new(src,b.inputs['Base Color'])
    if m in ('glow','signlit'): T.links.new(src,b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=2.5
    me.materials.append(mt); n+=len(F)
for i,(x,y,z,w,r,*c) in enumerate(LAMPS): l=bpy.data.lights.new('l','POINT'); l.energy=w*homekit.POWER; l.color=c; l.shadow_soft_size=r; lo=bpy.data.objects.new('l',l); lo.location=(x,-z,y); S.collection.objects.link(lo)
w=S.world=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.05,.08,.16,1); w.node_tree.nodes['Background'].inputs[1].default_value=.4
S.render.engine='CYCLES'; pr_=bpy.context.preferences.addons['cycles'].preferences; pr_.compute_device_type='OPTIX'; pr_.get_devices(); [setattr(d,'use',d.type=='OPTIX') for d in pr_.devices]; S.cycles.device='GPU'; S.cycles.samples=48; S.cycles.use_denoising=True; S.render.use_persistent_data=True; S.render.resolution_x,S.render.resolution_y=960,540; S.render.image_settings.file_format='JPEG'; S.view_settings.view_transform='AgX'; S.view_settings.exposure=1.6
c=bpy.data.cameras.new('c'); c.clip_start=.05; co=bpy.data.objects.new('c',c); S.collection.objects.link(co); S.camera=co; print('triangles',n)
for v in A[1:]:
    name,q=v.split(':'); f=[float(t) for t in q.split(',')]; c.lens=f[6]; co.location=(f[0],-f[2],f[1]); co.rotation_euler=Vector((f[3]-f[0],-(f[5]-f[2]),f[4]-f[1])).to_track_quat('-Z','Y').to_euler(); S.render.filepath=os.path.join(A[0],name+'.jpg'); bpy.ops.render.render(write_still=True); print('LOOK',name,flush=True)
