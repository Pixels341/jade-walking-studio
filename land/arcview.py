"""A quick look at pieces of the arcade: blender -b --factory-startup -P land/arcview.py -- out.jpg "python that builds with k" x y z tx ty tz lens [width height]"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
A=sys.argv[sys.argv.index('--')+1:]
from arckit import *; import homein; from mathutils import Vector
import importlib
for m in ('arcfurn','arcsnack','arcmach','arcwash','arcfood'):
    if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)),m+'.py')): exec('from %s import *'%m)
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; k=Home(0,3); exec(A[1]); P=k.packed()[0]; n=0
LOOKS=dict(gloss=(.25,0),chrome=(.12,1),metal=(.38,.7),arcsteel=(.35,.8),cloth=(.95,0),plain=(.85,0),dark=(.9,0),rubber=(.8,0),arcvinyl=(.42,0),arctile=(.2,0),wood=(.7,0)); sheet_=bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'arcprints.png'))
tex={m:bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'arctex',m+'.webp')) for m in ('arcvinyl','arcsteel','arctile') if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)),'arctex',m+'.webp'))}
for m,(p,N,F,U,C,sh) in P.items():
    me=bpy.data.meshes.new(m); me.vertices.add(len(p)); me.vertices.foreach_set('co',np.stack([p[:,0],-p[:,2],p[:,1]],1).astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,3).astype(np.int32)); me.polygons.foreach_set('loop_total',np.full(len(F),3,np.int32)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth',np.ones(len(F),bool))
    a=me.color_attributes.new('c','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[np.where(C<=.04045,C/12.92,((np.maximum(C,0)+.055)/1.055)**2.4),np.ones(len(C))].astype(np.float32).ravel()); u=me.uv_layers.new(name='u'); u.data.foreach_set('uv',U[F.ravel()].astype(np.float32).ravel()); me.normals_split_custom_set_from_vertices(np.stack([N[:,0],-N[:,2],N[:,1]],1).tolist())
    o=bpy.data.objects.new(m,me); S.collection.objects.link(o); mt=bpy.data.materials.new(m); mt.use_nodes=True; T=mt.node_tree; b=[q for q in T.nodes if q.type=='BSDF_PRINCIPLED'][0]; r,q=LOOKS.get(m,(.6,0)); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=q; c=T.nodes.new('ShaderNodeVertexColor'); c.layer_name='c'; src=c.outputs[0]
    im=sheet_ if m in ('print','printlit') else tex.get(m)
    if im:
        t=T.nodes.new('ShaderNodeTexImage'); t.image=im; mx=T.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; T.links.new(c.outputs[0],mx.inputs[6]); T.links.new(t.outputs[0],mx.inputs[7]); src=mx.outputs[2]
    T.links.new(src,b.inputs['Base Color'])
    if m in ('glow','printlit'): T.links.new(src,b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=1.6 if m=='printlit' else 4; 
    if m=='dark': b.inputs['Base Color'].default_value=(.01,.01,.01,1); T.links.remove(b.inputs['Base Color'].links[0])
    if m=='glass': b.inputs['Alpha'].default_value=.10; b.inputs['Roughness'].default_value=.02
    me.materials.append(mt); n+=len(F)
f=[float(v) for v in A[2:]]; e,t=V(*f[:3]),V(*f[3:6]); g=bpy.data.meshes.new('g'); g.from_pydata([(-20,-60,F0-.001),(20,-60,F0-.001),(20,60,F0-.001),(-20,60,F0-.001)],[],[(0,1,2,3)]); go=bpy.data.objects.new('g',g); S.collection.objects.link(go); w=S.world=bpy.data.worlds.new('w'); w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.60,.75,1); w.node_tree.nodes['Background'].inputs[1].default_value=.55
for dx,dy,dz,p_,c_ in ((1.6,2.2,.6,90,(1,.92,.84)),(-1.8,1.6,1.0,50,(.8,.88,1))):
    d=(e-t)/np.linalg.norm(e-t); s=np.cross(V(0,1,0),d); q=t+s*dx+V(0,dy,0)+d*dz; l=bpy.data.lights.new('l','AREA'); l.energy=p_*np.linalg.norm(e-t)**.6; l.size=.9; l.color=c_; lo=bpy.data.objects.new('l',l); lo.location=(q[0],-q[2],q[1]); lo.rotation_euler=Vector((t[0]-q[0],-(t[2]-q[2]),t[1]-q[1])).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(lo)
c=bpy.data.cameras.new('c'); c.lens=f[6]; c.clip_start=.02; co=bpy.data.objects.new('c',c); co.location=(e[0],-e[2],e[1]); co.rotation_euler=Vector((t[0]-e[0],-(t[2]-e[2]),t[1]-e[1])).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(co); S.camera=co
S.render.engine='CYCLES'; pr_=bpy.context.preferences.addons['cycles'].preferences; pr_.compute_device_type='OPTIX'; pr_.get_devices(); [setattr(d,'use',d.type=='OPTIX') for d in pr_.devices]; S.cycles.device='GPU'; S.cycles.samples=40; S.cycles.use_denoising=True; S.render.resolution_x,S.render.resolution_y=[int(v) for v in f[7:9]] if len(f)>7 else (960,600); S.render.image_settings.file_format='JPEG'; S.view_settings.view_transform='AgX'; S.render.filepath=A[0]; bpy.ops.render.render(write_still=True); print('LOOK',A[0],'triangles',n,{m:len(v[2]) for m,v in P.items()})
