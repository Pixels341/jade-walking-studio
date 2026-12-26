import bpy,math,numpy as np,os
HERE=os.path.dirname(os.path.abspath(__file__))
from mathutils import Vector
#            colour (linear)        metal rough coat  alpha emit
MATS={
 'paint':((.80,.795,.770),0,.32,1,1,0),'stripe':((.012,.012,.013),0,.30,1,1,0),'gloss':((.010,.010,.011),0,.22,.5,1,0),'satin':((.016,.016,.017),0,.55,0,1,0),
 'shut':((.010,.010,.010),0,.9,0,1,0),'liner':((.012,.012,.012),0,.95,0,1,0),'grille':((.014,.014,.015),0,.42,0,1,0),'lampbowl':((.05,.052,.055),.6,.30,0,1,0),'tailbowl':((.16,.006,.006),0,.35,0,1,0),
 'lens':((.9,.95,1.0),0,.03,0,.16,0),'clear':((.82,.88,.94),0,.02,0,.07,0),'redlens':((.55,.008,.010),0,.05,0,.45,0),'red':((.42,.010,.010),0,.25,.6,1,0),'amber':((.85,.16,.015),0,.25,.6,1,0),
 'led':((1,1,1),0,.3,0,1,1.0),'ledred':((1,.03,.02),0,.3,0,1,.9),'chrome':((.78,.79,.80),1,.10,0,1,0),'steel':((.42,.42,.43),1,.34,0,1,0),'rim':((.055,.056,.060),.75,.34,.3,1,0),
 'alloy':((.50,.505,.515),1,.30,0,1,0),'greyleather':((.120,.123,.128),0,.55,0,1,0),'greycloth':((.150,.153,.158),0,.95,0,1,0),'bumper':((.052,.054,.058),0,.52,0,1,0),'gunmetal':((.105,.108,.115),.85,.36,.3,1,0),
 'tyre':((.012,.012,.012),0,.86,0,1,0),'glass':((.55,.66,.70),0,.03,0,.20,0),'leather':((.020,.020,.022),0,.58,0,1,0),'leather2':((.050,.050,.054),0,.62,0,1,0),'plastic':((.018,.018,.020),0,.70,0,1,0),
 'carpet':((.010,.010,.011),0,1,0,1,0),'fabric':((.013,.013,.014),0,.95,0,1,0),'screen':((.015,.03,.06),0,.15,0,1,.25),'gauge':((.55,.75,1),0,.4,0,1,.8),'mirror':((.85,.87,.9),1,.03,0,1,0),'plate':((.75,.75,.74),0,.5,0,1,0),
 'tag_f':((.8,.8,.8),0,.34,.5,1,0),'tag_b':((.8,.8,.8),0,.34,.5,1,0),
 'projector':((.42,.47,.54),0,.04,0,1,0),'reverse':((.86,.87,.88),0,.22,0,1,0),
 'perf':((.020,.020,.022),0,.60,0,1,0),'carbon':((.03,.03,.03),.15,.28,1,1,0),'speaker':((.02,.02,.02),.3,.5,0,1,0),'suede':((.016,.016,.018),0,.95,0,1,0),'rubber':((.013,.013,.014),0,.82,0,1,0),'stitch':((.62,.62,.60),0,.75,0,1,0),
 'lampr':((1,.03,.015),0,.3,0,1,.5),'lampy':((1,.62,.02),0,.3,0,1,.5),'lampg':((.05,1,.12),0,.3,0,1,.5),'lampb':((.25,.60,1.0),0,.3,0,1,.5),'domelens':((.86,.84,.78),0,.35,0,1,.3),'climate':((.02,.05,.10),0,.2,0,1,.3),'tuner':((.02,.05,.10),0,.2,0,1,.3),
 'ambient':((.30,.62,1.0),0,.4,0,1,.9),'ink':((.70,.71,.72),0,.6,0,1,.12),'needle':((1,.05,.02),0,.4,0,1,1.0),'dial':((.004,.004,.005),0,.5,0,1,0),'info':((.02,.05,.10),0,.2,0,1,.3),'button':((.022,.022,.024),0,.42,0,1,0),'belt':((.022,.022,.024),0,.8,0,1,0),
}
COATR={}           # how soft the clear coat of a material is; .04 is mirror-like
def material(n):
    if n[-2:] in ('_L','_R'):
        m=bpy.data.materials.get(n)
        if not m: m=material(n[:-2]).copy(); m.name=n
        return m
    if n in bpy.data.materials: return bpy.data.materials[n]
    c,metal,rough,coat,alpha,em=MATS[n]; m=bpy.data.materials.new(n); m.use_nodes=True; b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'); I=b.inputs
    I['Base Color'].default_value=(*c,1); I['Metallic'].default_value=metal; I['Roughness'].default_value=rough; I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=COATR.get(n,.04); I['Alpha'].default_value=alpha
    if em: I['Emission Color'].default_value=(*c,1); I['Emission Strength'].default_value=em*3
    if alpha<1:
        try: m.surface_render_method='BLENDED'
        except Exception: pass
    if n.startswith('tag_'):       # the license plate picture, with a little light of its own
        f=TAGS.get(n,'tag.jpg'); im=bpy.data.images.get(f) or bpy.data.images.load(os.path.join(HERE,f)); t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=im; m.node_tree.links.new(t.outputs['Color'],I['Base Color']); m.node_tree.links.new(t.outputs['Color'],I['Emission Color']); I['Emission Strength'].default_value=.22; im.pack()
    import tex
    if n in tex.TILE and (n!="paint" or n in BRUSH):
        col,nrm=tex.get(n); N=m.node_tree.nodes; L=m.node_tree.links
        if col: t=N.new('ShaderNodeTexImage'); t.image=col; L.new(t.outputs['Color'],I['Base Color'])
        if nrm: t=N.new('ShaderNodeTexImage'); t.image=nrm; k=N.new('ShaderNodeNormalMap'); k.inputs['Strength'].default_value=1; L.new(t.outputs['Color'],k.inputs['Color']); L.new(k.outputs['Normal'],I['Normal'])
    m.diffuse_color=(*c,alpha); return m
TAGS={}            # another picture for a car's plates: {'tag_f': file, 'tag_b': file}
BRUSH=set()        # materials whose grain runs along the car
V_=lambda o:np.array([o[0],float(WARP(o[1])),o[2]])
PLANES={}          # material -> (origin, right, up) for flat pictures such as the screen; right/up lengths are the picture size
def unwrap(me,q,names,still=False):
    """box-mapped texture coordinates in real-world size, or a flat picture mapping"""
    import tex
    if not any((n in tex.TILE and (n!="paint" or n in BRUSH)) or n in PLANES for n in names): return
    P=np.array(q.P); nl=len(me.loops); vi=np.empty(nl,int); me.loops.foreach_get('vertex_index',vi); np_=len(me.polygons); st=np.empty(np_,int); ct=np.empty(np_,int); mi=np.empty(np_,int); nm=np.empty(np_*3); me.polygons.foreach_get('loop_start',st); me.polygons.foreach_get('loop_total',ct); me.polygons.foreach_get('material_index',mi); me.polygons.foreach_get('normal',nm); nm=np.abs(nm.reshape(-1,3)); ax=nm.argmax(1)
    fa=np.repeat(np.arange(np_),ct); order=np.concatenate([np.arange(a,a+c) for a,c in zip(st,ct)]) if np_ else np.arange(0); poly=np.empty(nl,int); poly[order]=fa; co=np.empty(nl*3); vs=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',vs); V3=vs.reshape(-1,3)[vi]; A=ax[poly]; uv=np.stack([np.where(A==0,V3[:,1],V3[:,0]),np.where(A==2,V3[:,1],V3[:,2])],1); size=np.array([tex.TILE.get(n,.1) for n in names])[mi[poly]]; uv=uv/size[:,None]
    for k,n in enumerate(names):
        if n in BRUSH: s=(mi[poly]==k)&(A==2); uv[s]=uv[s][:,::-1]
        if n in PLANES: o,r,u=[np.array(v,float) for v in PLANES[n]]; o=V_(o) if WARP and still else o; s=mi[poly]==k; d=V3[s]-o; uv[s]=np.stack([d@r/(r@r),d@u/(u@u)],1)
    me.uv_layers.new(name='UV').data.foreach_set('uv',uv.astype(np.float32).ravel())
WARP=None         # a car can be made longer when it is finished: function from y to the new y, for everything that is built
SWAP={}            # material names to exchange for a whole car
CONTROLS=[]        # parts that move or light by themselves: (name, mesh, centre, direction, kind, amount, what they sit on)
WHEELC=[]          # the ones on the steering wheel, before it is tilted
def control(name,q,at,axis,kind='push',amount=.003,on=''): CONTROLS.append((name,q,np.array(at,float),np.array(axis,float),kind,amount,on))
def controls():
    O=[]
    for name,q,at,axis,kind,amount,on in CONTROLS: o=obj('c_'+name,q,loc=tuple(at)); o['kind']=kind; o['axis']=[float(axis[0]),float(axis[2]),float(-axis[1])]; o['amount']=float(amount); o['on']=on; O.append(o)
    CONTROLS.clear(); return O
SIDED=('led','ledred','amber')          # lamps that can light on one side only
def obj(name,q,mirror=False,angle=32,parent=None,loc=None,weld=1e-5):
    if SWAP: q.M=[SWAP.get(m,m) for m in q.M]
    if mirror:
        k=q.mirrored(); from geo import Mesh; r=Mesh(); k.M=[m+'_R' if m in SIDED else m for m in k.M]; q.M=[m+'_L' if m in SIDED else m for m in q.M]
        r.merge(q); r.merge(k); q=r
    A=np.array(q.P); at=loc
    if WARP: A=np.stack([A[:,0],WARP(A[:,1]),A[:,2]],1); loc=None if loc is None else (loc[0],float(WARP(loc[1])),loc[2])
    if loc is not None: A=A-np.array(loc)
    me=bpy.data.meshes.new(name); me.from_pydata(A.tolist(),[],q.F); names=sorted(set(q.M)); 
    for n in names: me.materials.append(material(n))
    ix={n:i for i,n in enumerate(names)}; me.polygons.foreach_set('material_index',[ix[m] for m in q.M]); me.validate(); me.update()
    import bmesh; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=weld); bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=1e-6); bm.to_mesh(me); bm.free()
    if loc is None or name.startswith(('door','hind','gate','steering','c_')): unwrap(me,q,names,at is None)
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(angle))
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
    if loc is not None: o.location=loc
    w=o.modifiers.new('normals','WEIGHTED_NORMAL'); w.keep_sharp=True; w.weight=50
    if parent: o.parent=parent
    return o
def studio(res=(1100,640),samples=24):
    s=bpy.context.scene; s.render.engine='BLENDER_EEVEE'; s.render.resolution_x,s.render.resolution_y=res; s.render.image_settings.file_format='PNG'; s.eevee.taa_render_samples=samples; s.view_settings.view_transform='AgX'; s.view_settings.look='None'
    try: s.eevee.use_raytracing=False
    except Exception: pass
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; nt=w.node_tree; bg=next(n for n in nt.nodes if n.type=='BACKGROUND'); t=nt.nodes.new('ShaderNodeTexCoord'); sx=nt.nodes.new('ShaderNodeSeparateXYZ'); mr=nt.nodes.new('ShaderNodeMapRange'); r=nt.nodes.new('ShaderNodeValToRGB'); mr.inputs['From Min'].default_value=-1
    nt.links.new(t.outputs['Generated'],sx.inputs['Vector']); nt.links.new(sx.outputs['Z'],mr.inputs['Value']); nt.links.new(mr.outputs['Result'],r.inputs['Fac']); nt.links.new(r.outputs['Color'],bg.inputs['Color'])
    e=r.color_ramp.elements; e[0].position=0; e[0].color=(.30,.30,.30,1); e[1].position=1; e[1].color=(.92,.96,1,1)
    for q,c in ((.49,(.16,.16,.17,1)),(.515,(.85,.88,.92,1)),(.60,(.55,.62,.72,1)),(.78,(.30,.36,.46,1))): k=e.new(q); k.color=c
    bg.inputs['Strength'].default_value=.8
    def area(loc,size,power,tgt=(0,0,.5)):
        d=bpy.data.lights.new('a','AREA'); d.energy=power; d.shape='RECTANGLE'; d.size,d.size_y=size; o=bpy.data.objects.new('a',d); s.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
    area((-.5,0,6),(1.6,7),300); area((7,-3,4),(5,1.2),330); area((-6,-5,3),(4,1.0),200); area((4,7,3.2),(4,1.0),220)
    me=bpy.data.meshes.new('floor'); me.from_pydata([(-30,-30,0),(30,-30,0),(30,30,0),(-30,30,0)],[],[(0,1,2,3)]); m=bpy.data.materials.new('floorm'); m.use_nodes=True; p=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'); p.inputs['Base Color'].default_value=(.55,.55,.54,1); p.inputs['Roughness'].default_value=.8; me.materials.append(m); o=bpy.data.objects.new('floor',me); s.collection.objects.link(o); return o
def shoot(path,loc,tgt,lens=60,res=None):
    s=bpy.context.scene; c=bpy.data.objects.get('cam')
    if not c: c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); s.collection.objects.link(c)
    c.data.lens=lens; c.data.clip_start=.02; c.location=loc; c.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); s.camera=c
    if res: s.render.resolution_x,s.render.resolution_y=res
    s.render.filepath=path; bpy.ops.render.render(write_still=True)
VIEWS={'dash':((.02,.62,1.33),(.03,-.42,.78),24),'gauge':((.37,.330,1.185),(.37,-.36,.985),44),'stack':((.02,.22,1.12),(.0,-.38,.72),36),'seats':((-.02,-.30,1.36),(.03,.42,.66),19),'console':((.18,.62,1.35),(.0,-.02,.56),42),'card':((-.42,.30,1.22),(.76,.0,.76),24),'over':((.001,-.02,3.1),(0,-.05,.5),48),'door':((3.9,2.3,1.75),(.75,-.05,.62),42),'doorf':((3.0,-3.4,1.5),(.85,-.1,.6),46),'doorin':((2.2,1.15,1.5),(.85,-.35,.62),34),'tq':((3.75,-6.35,2.30),(-.02,-.10,.60),58),'rear':((4.3,6.7,1.75),(-.02,.12,.60),58),'front':((-2.35,-7.6,1.05),(.02,-.4,.62),66),'side':((15,.03,.95),(0,.03,.66),108),
 'top':((0.01,0,11),(0,0,0),70),'nose':((1.3,-4.6,1.1),(.25,-2.0,.60),60),'tail':((1.5,4.9,1.25),(.2,2.2,.72),60),'cab':((1.9,1.9,2.1),(.1,-.1,.75),45),'cabf':((-1.1,.9,1.75),(.35,-.55,.8),32),'wheel':((2.7,-1.9,.6),(.9,-1.46,.37),60),'driver':((.37,.42,1.22),(.33,-1.0,.95),22),'top3':((2.2,-4.2,3.6),(0,-.9,.8),50)}
