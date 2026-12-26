"""Wheels for the shop: the nine wheels of the cars and eight new ones, each without its tyre.  blender -b --factory-startup -P wheels.py [-- preview folder]
In every wheel: x = outside, hub in the origin. r0 (where the tyre starts) and hw (half the width) are kept, so the app can fit any wheel to any car."""
import sys,os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from kit2 import *; from geo import *; import scene; from scene import *
from kit import *
R0,HW=.215,.112; TAU=2*math.pi
scene.MATS.update({'face':((.50,.505,.515),1,.27,.4,1,0),'lip':((.70,.71,.72),1,.12,0,1,0),'bolt':((.52,.36,.12),1,.28,0,1,0),'dark':((.012,.012,.013),.3,.5,0,1,0),'cap':((.02,.02,.022),.2,.25,1,1,0),'pin':((.62,.10,.25),.2,.3,1,1,0)})
def ring(q,prof,m,n=96): q.merge(revolve(prof,n,m))
def barrel(q,back=.052,m='face',lip='lip'):
    r0,hw=R0,HW; ring(q,[(r0-.002,hw-.012),(r0+.004,hw-.001),(r0-.002,hw+.004),(r0-.008,hw+.001),(r0-.011,hw-.012),(r0-.014,hw-back)],lip); ring(q,[(r0-.014,hw-back),(r0-.026,hw-back-.018),(r0-.032,-hw+.02)],m,72)
def hub(q,x,r=.030,m='face',cap='cap',nuts=5,at=.047,flat=.066,nm='bolt',depth=.05):
    ring(q,[(.0005,x+.006),(r-.004,x+.006),(r,x+.002),(r+.001,x-.004)],cap,40); ring(q,[(r,x),(flat,x-.003),(flat+.005,x-.010),(flat+.007,x-depth)],m,48)
    for k in range(nuts): q.merge(revolve([(.0005,.010),(.0065,.010),(.0080,.003),(.0080,-.01)],6,nm).moved(lambda A:(A+V(x-.002,0,at))@rx(k/nuts*TAU+.3).T))
def spoke(q,n,w,f,d,m,ri=.034,ro=None,c=lambda t:0,k0=0.,steps=14,crown=.0,pair=None):
    """n bars from the hub to the rim. w,f,d,c: half width, how far out, depth and sideways shift along the way (t 0..1)"""
    ro=ro or R0-.012
    for k in range(n):
        for s in (pair or (0,)):
            P=[]
            for t in np.linspace(0,1,steps):
                r=lerp(ri,ro,t); a=w(t); x=f(t); e=d(t); y=c(t)+s; P.append([(x-e,y-a*.86,r),(x-e*.3,y-a,r),(x-.0022,y-a*.93,r),(x,y-a*.70,r),(x+crown,y,r),(x,y+a*.70,r),(x-.0022,y+a*.93,r),(x-e*.3,y+a,r),(x-e,y+a*.86,r)])
            q.merge(grid(np.array(P),m,closeu=True,flip=True).moved(lambda A:A@rx(k/n*TAU+k0).T))
def polar(pts,a): return [(r*math.cos(t+a),r*math.sin(t+a)) for r,t in pts]
# ---------------------------------------------------------------- new wheels
def blossom():
    """five petals, like the flowers on the plate"""
    q=Mesh(); barrel(q,.030); hw,r0=HW,R0; dish=pch([0,.030,.060,.120,r0-.016],[hw-.030,hw-.031,hw-.040,hw-.020,hw-.026]); H=[]; e=[(.066,0),(.085,.050),(.110,.088),(.135,.120),(.158,.185),(.174,.290),(.186,.385)]
    side=crom(np.array(e),5); side=[(r,max(t,.0)) for r,t in side]; out=[(.187,t) for t in np.linspace(.385,-.385,12)[1:-1]]
    for k in range(5):
        a=k/5*TAU; H.append(polar(side+out+[(r,-t) for r,t in side[::-1][:-1]],a))
        n=[(.160,0),(.172,.030),(.187,.075),(.187,0),(.187,-.075),(.172,-.030)]; H.append(polar(n,a+TAU/10))
    holed(q,.33,hw,r0-.016,dish,H,'face',.034,.005,(9,26),240)
    for k in range(5):
        for s in (-.17,0,.17):
            a=k/5*TAU+TAU/10; P=[(float(dish(r))+.0012,r*math.cos(a+s*u),r*math.sin(a+s*u)) for u,r in zip(np.linspace(.2,1.25,14),np.linspace(.070,.128 if s else .140,14))]; q.merge(tube(np.array(P),np.linspace(.0026,.0009,14),6,'pin'))
        a=k/5*TAU+TAU/10; q.merge(box((0,0,0),(.004,.011,.011),'pin',.002,2).moved(lambda A:(A+V(float(dish(.044))+.002,0,.044))@rx(-a+math.pi/2).T))
    ring(q,[(.0005,hw-.018),(.021,hw-.018),(.026,hw-.023),(.028,hw-.034)],'bolt',40); return q
def mesh():
    """deep polished lip, two sets of crossing bars, small bolts round the edge"""
    q=Mesh(); hw,r0=HW,R0; barrel(q,.060); f=pch([0,.35,1],[hw-.044,hw-.050,hw-.058]); ro=r0-.018
    for s in (-1,1):
        for k in range(18):
            P=[]
            for t in np.linspace(0,1,12): r=lerp(.050,ro,t); a=k/18*TAU+s*.36*t; P.append((float(f(t))+.0014*s,r*math.cos(a),r*math.sin(a)))
            q.merge(tube(np.array(P),.0052,8,'face',cap=False,sq=(1.5,.8)))
    ring(q,[(r0-.034,hw-.050),(r0-.032,hw-.047),(r0-.018,hw-.047),(r0-.014,hw-.052)],'face')
    for k in range(36): q.merge(revolve([(.0004,.0045),(.0030,.0045),(.0040,.0025),(.0040,-.004)],6,'bolt').moved(lambda A:(A+V(hw-.047,0,r0-.025))@rx(k/36*TAU).T))
    hub(q,hw-.032,.031,flat=.060,at=.046,nm='lip'); return q
def blades():
    """fifteen thin blades, hollowed towards the hub"""
    q=Mesh(); hw=HW; barrel(q,.034); spoke(q,15,lambda t:.0052+.0030*(1-smooth(t/.25))+.0040*smooth((t-.85)/.15),lambda t:lerp(hw-.052,hw-.008,t**1.7),lambda t:.026,'face'); hub(q,hw-.050,.027,flat=.056,at=.042,nm='lip'); return q
def star():
    """five broad spokes with a hollow down the middle"""
    q=Mesh(); hw=HW; barrel(q,.044); spoke(q,5,lambda t:.034-.010*math.sin(math.pi*min(1,t*1.1))+.026*smooth((t-.62)/.38),lambda t:lerp(hw-.050,hw-.012,t**1.5),lambda t:.040,'face',crown=-.008); hub(q,hw-.046,.028,flat=.064,at=.046,nm='dark'); return q
def deep():
    """deep polished dish, five round-shouldered spokes set far back"""
    q=Mesh(); hw,r0=HW,R0; ring(q,[(r0-.002,hw-.012),(r0+.004,hw-.001),(r0-.002,hw+.004),(r0-.008,hw+.001),(r0-.012,hw-.014),(r0-.020,hw-.050),(r0-.030,hw-.074),(r0-.036,hw-.080)],'lip'); ring(q,[(r0-.036,hw-.080),(r0-.040,-hw+.02)],'face',72)
    spoke(q,5,lambda t:.030-.012*t+.010*smooth((t-.8)/.2),lambda t:hw-.062-.014*t**1.5,lambda t:.026-.006*t,'face',ro=r0-.034,crown=.007); hub(q,hw-.052,.030,flat=.060,at=.044,nm='lip'); return q
def wire():
    """seventy-two wires in two layers, held by one big nut with two ears"""
    q=Mesh(); hw,r0=HW,R0; barrel(q,.050,'lip'); H=[(hw-.020,.030),(hw-.098,.036)]
    for i,(x0,rh) in enumerate(H):
        for k in range(36):
            s=1 if k%2 else -1; a=(k//2)/18*TAU+(.17 if s>0 else 0)+i*.09; b=a+s*.42; x1=hw-.054-.010*(k%2)-.012*i; q.merge(tube(np.array([(x0-.004*(k%2),rh*math.cos(a),rh*math.sin(a)),(x1,(r0-.020)*math.cos(b),(r0-.020)*math.sin(b))]),.0019,5,'lip',cap=False))
    ring(q,[(.0005,hw-.004),(.018,hw-.004),(.024,hw-.010),(.029,hw-.018),(.034,hw-.022),(.034,hw-.030),(.030,hw-.034),(.036,hw-.100)],'lip',48); ring(q,[(.0005,hw-.0030),(.013,hw-.0030),(.0145,hw-.0045)],'cap',32)
    for s in (-1,1): q.merge(box((hw-.009,s*.036,0),(.012,.034,.013),'lip',.005,3))
    return q
def turbine():
    """twenty curved fins that all sweep the same way"""
    q=Mesh(); hw=HW; barrel(q,.030); spoke(q,20,lambda t:.0050+.0025*math.sin(math.pi*t),lambda t:lerp(hw-.024,hw-.010,t),lambda t:.030,'face',ri=.058,c=lambda t:.052*t**1.6); ring(q,[(.0005,hw-.006),(.022,hw-.006),(.040,hw-.012),(.058,hw-.018),(.066,hw-.026),(.068,hw-.060)],'face',56); ring(q,[(.0005,hw-.0045),(.017,hw-.0045),(.019,hw-.0062)],'cap',36); ring(q,[(R0-.022,hw-.030),(R0-.040,hw-.034),(R0-.040,hw-.042)],'dark'); return q
def disc():
    """smooth cover with a ring of slots"""
    q=Mesh(); hw,r0=HW,R0; barrel(q,.016); dish=pch([0,.05,.12,r0-.013],[hw+.002,hw+.001,hw-.004,hw-.014]); H=[]
    for k in range(12): c=k/12*TAU; H.append(polar([(.150,-.020),(.186,-.110),(.189,-.060),(.189,.0),(.186,.045),(.150,.030),(.144,.004)],c))
    holed(q,.33,hw,r0-.013,dish,H,'face',.020,.004,(9,22),240); ring(q,[(.118,float(dish(.118))+.0002),(.1185,float(dish(.1185))+.0016),(.1215,float(dish(.1215))+.0016),(.122,float(dish(.122))+.0002)],'lip'); ring(q,[(.0005,hw+.0065),(.024,hw+.0065),(.028,hw+.004),(.029,hw-.002)],'cap',44); return q
NEW=dict(blossom=blossom,mesh=mesh,blades=blades,star=star,deep=deep,wire=wire,turbine=turbine,disc=disc)
S=bpy.context.scene; made=[]
for n,f in NEW.items(): o=obj('rim_'+n,f(),angle=35); o['r0']=R0; o['hw']=HW; made.append(o)
# ---------------------------------------------------------------- the wheels of the cars
scene.MATS.update({'rimblack':((.012,.012,.013),.2,.24,1,1,0),'caliper':((.52,.012,.010),0,.30,1,1,0)})
SKIP={'coupe':('hoverg','wirew')}
for n in ('convertible','coupe','roadster','sedan','midship','gt','fins','shark','burgundy','fastback','muscle','hatch'):
    was=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE,n+'.glb')); new=[o for o in bpy.data.objects if o not in was]; w=next(o for o in new if o.name.split('.')[0]=='wheel_FL'); parts=[o for o in [w,*w.children_recursive] if o.type=='MESH']
    P=[];F=[];M=[];tyre=[]
    for o in parts:
        me=o.data; rel=w.matrix_world.inverted()@o.matrix_world; off=len(P); P+=[tuple(rel@v.co) for v in me.vertices]
        for p in me.polygons: m=me.materials[p.material_index].name.split('.')[0]; F.append([off+i for i in p.vertices]); M.append(m); (tyre.extend(off+i for i in p.vertices) if m=='tyre' else None)
    A=np.array(P); T=A[tyre]; hw=T[:,0].max()-.009; r0=np.hypot(T[:,1],T[:,2]).min()+.004; q=Mesh(); keep=[]
    for f,m in zip(F,M):
        c=A[f].mean(0); r=math.hypot(c[1],c[2])
        if m in ('tyre','liner',*SKIP.get(n,())) or r>r0+.008 or (c[0]<hw-.10 and m in('steel','satin')): continue
        keep.append((f,m))
    ids=sorted({i for f,_ in keep for i in f}); at={i:k for k,i in enumerate(ids)}; q.P=[A[i] for i in ids]; q.F=[[at[i] for i in f] for f,_ in keep]; q.M=[m if m in scene.MATS else 'gloss' for _,m in keep]
    src={m.name.split('.')[0]:m for o in parts for m in o.data.materials}
    for m in set(q.M):                                                          # colours as they are on that car
        b=next(x for x in src[m].node_tree.nodes if x.type=='BSDF_PRINCIPLED') if m in src else None
        if b: scene.MATS[m+'|'+n]=(tuple(b.inputs['Base Color'].default_value)[:3],b.inputs['Metallic'].default_value,b.inputs['Roughness'].default_value,0,1,0)
    q.M=[m+'|'+n if m+'|'+n in scene.MATS else m for m in q.M]
    for o in new: bpy.data.objects.remove(o,do_unlink=True)
    o=obj('rim_'+n,q,angle=35); o['r0']=float(r0); o['hw']=float(hw); made.append(o); print('WHEEL',n,'r0 %.3f hw %.3f'%(r0,hw),len(q.F),sorted(set(q.M)))
a=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
tr=0
for o in made:
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.calc_loop_triangles(); tr+=len(o.data.loop_triangles); print('PART',o.name,len(o.data.loop_triangles))
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in made]; p=os.path.join(HERE,'wheels.glb')
bpy.ops.export_scene.gltf(filepath=p,export_format='GLB',use_selection=True,export_yup=True,export_extras=True,export_texcoords=False,export_materials='EXPORT',export_animations=False); print('TRIS',tr,'MB',round(os.path.getsize(p)/1e6,1))
if a:
    studio(); [bpy.data.objects.remove(o) for o in list(S.objects) if o.name.startswith('floor')]
    for i,o in enumerate(made): o.location=((0,(i%6)*.50,-(i//6)*.50)); o.rotation_euler=(0,0,0)
    c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); S.collection.objects.link(c); c.data.lens=70; c.location=(6.0,.35,.0); c.rotation_euler=(Vector((0,1.25,-.50))-c.location).to_track_quat('-Z','Y').to_euler(); S.camera=c; S.render.resolution_x,S.render.resolution_y=1500,820; S.render.filepath=os.path.join(a[0],'wheels.png'); bpy.ops.render.render(write_still=True)
