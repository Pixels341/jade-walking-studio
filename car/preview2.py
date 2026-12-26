# blender -b --factory-startup -P preview2.py -- <car> <out folder> <part: shell|body|trim|all> <views>      DOOR=degrees opens the doors
import sys,os,time; here=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,here)
import bpy; t=time.time(); bpy.ops.wm.read_factory_settings(use_empty=True)
from scene import *; import geo,importlib,math
name,out,part,views=sys.argv[sys.argv.index('--')+1:][:4]; car=importlib.import_module(name); objs=car.build(part); n=sum(len(o.data.polygons) for o in objs if o.data); print('built %.1fs faces %d'%(time.time()-t,n)); studio((900,560),12)
if os.environ.get('DOOR'):
    for k,s in (('door_L',1),('door_R',-1)):
        o=bpy.data.objects.get(k)
        if o: car.swing(o,s,math.radians(float(os.environ['DOOR'])))
for k,s in (('gate_L',1),('gate_R',-1)):
    o=bpy.data.objects.get(k); v=os.environ.get('GATE','0,0').split(',')
    if o: o.rotation_euler.z=-s*math.radians(float(v[0 if s>0 else 1]))
V2=dict(VIEWS); V2.update(car.VIEWS if hasattr(car,'VIEWS') else {})
V2.update({'flys':((3.4,-3.6,.95),(.70,-.35,.42),40),'flyw':((2.25,-2.35,.80),(.80,-1.30,.36),40),'flyu':((3.2,-1.6,-.55),(.5,-.2,.40),52),'word':((2.6,-1.75,.50),(.85,-1.25,.40),24),'sidep':((-3.1,-3.35,1.45),(-.80,-.75,.42),40),'fcorner':((-1.75,-3.1,.95),(-.80,-1.75,.50),40),'sill':((-3.0,-.2,1.0),(-.85,.35,.38),46),'deck':((-1.75,4.35,2.55),(-.05,1.45,.95),58),'deckt':((.001,1.5,3.4),(0,1.45,.9),62),'qs':((-3.6,2.2,1.35),(-.5,1.35,.95),62),'pic':((.52,.60,1.09),(.02,-.25,.72),21),'cons':((.34,.62,1.08),(-.01,.05,.60),24),'pass':((-.34,.42,1.05),(-.10,-.9,.72),20),'side':((14,0,.75),(0,0,.62),112),'q1':((3.6,-5.2,1.75),(0,-.15,.55),62),'q2':((3.7,5.3,1.75),(0,.15,.55),62),'front':((0,-9,.95),(0,0,.58),112),'back':((0,9,1.0),(0,0,.58),112),'q3':((-2.0,-5.6,.80),(-.05,-.5,.55),58),'nose':((1.5,-3.9,1.0),(.40,-1.8,.50),62),'tail':((1.5,3.9,1.15),(.35,1.8,.62),62),'top':((.01,0,9),(0,0,0),68),'wheel':((2.4,-1.7,.5),(.8,-1.26,.33),66),'lampl':((1.35,-2.75,.95),(.66,-1.72,.62),70),'taill':((1.3,2.95,1.0),(.55,1.95,.72),66),'cab':((1.7,1.9,2.1),(.05,.15,.70),44),'driver':((.36,.62,1.13),(.33,-1.0,.92),20),'dash':((0,.85,1.30),(.05,-.40,.70),26),'seats':((-.02,-.35,1.45),(0,.60,.60),22),'doorv':((3.4,1.8,1.5),(.70,.10,.55),40),'over':((.001,.2,3.0),(0,.2,.5),42)})
if name not in ('coupe','roadster') and hasattr(car,'WC'):      # cameras inside follow the driver's seat
    D_=np.array([0,car.H[1]-.20,car.H[2]-.43])
    for k in ('driver','dash','cons','pic','pass','cab','seats'): a,b,l=V2[k]; V2[k]=(tuple(np.array(a)+D_),tuple(np.array(b)+D_),l)
    if hasattr(car,'G'): hy,hz=float(car.H[1]),float(car.H[2]); V2['seats']=((-.02,hy-.62,hz+.62),(0,hy+.45,hz+.22),17); V2['dash']=((0,hy+.42,hz+.74),(.03,hy-.60,hz+.27),18); V2['roofin']=((-.10,hy+.10,hz+.42),(.45,hy-.35,hz+.80),15); V2['pilr']=((.15,hy-.05,hz+.52),(.62,hy-.55,hz+.60),24); V2['sider']=((-.15,hy-.30,hz+.62),(.70,hy+.55,hz+.42),20); V2['frame']=((.18,hy-.10,hz+.66),(.62,hy-.36,hz+.72),60); V2['frameb']=((.10,hy-.10,hz+.60),(.60,hy+.48,hz+.62),48); V2['foot']=((-.30,hy-.10,hz+.42),(-.60,hy-.85,hz-.10),24); V2['reari']=((-.02,hy+.05,hz+.68),(0,hy+1.0,hz+.20),17)
if name not in ('coupe','roadster') and hasattr(car,'WC'): V2['foot']=((-.30,car.H[1]-.10,car.H[2]+.42),(-.60,car.H[1]-.85,car.H[2]-.10),24)
for _o in bpy.data.objects:
    if not os.environ.get('TOP') and (_o.name=='c_softtop' or (_o.name.startswith('c_window') and name!='coupe')): _o.hide_render=True
if os.environ.get('FLY'):
    import timeside as TS
    for o in bpy.data.objects:
        for k in ('wheel_','caliper_'):
            if o.name.startswith(k): s=1 if o.location.x>0 else -1; o.location.x=s*TS.OUT[0]; o.location.z=TS.OUT[1]; o.rotation_euler.y=s*TS.TILT
        if o.name.startswith('c_strut'): s=1 if o.location.x>0 else -1; d=geo.V(TS.OUT[0]-TS.ANCHOR[0]-.03,0,TS.OUT[1]+.06-TS.ANCHOR[1]); o.rotation_euler.y=-s*math.atan2(d[0],-d[2]); o.scale.z=float(np.linalg.norm(d))/TS.ARM
for o in bpy.data.objects:
    if o.name.startswith('c_strut') and not os.environ.get('FLY'): o.hide_render=True
if os.environ.get('POP'):
    for o in bpy.data.objects:
        if o.name.startswith('c_popup'): o.rotation_mode='AXIS_ANGLE'; o.rotation_axis_angle=(float(os.environ['POP'])*float(o['amount']),*[float(v) for v in (o['axis'] if 'axis' in o else (-1,0,0))]); print('POP',o.name,dict(o.items()))
if os.environ.get('HIND'):
    for k,s in (('hind_L',1),('hind_R',-1)):
        o=bpy.data.objects.get(k)
        if o: car.swing(o,s,math.radians(float(os.environ['HIND'])))
import scene as S_c
if S_c.WARP:
    for k,(a,b,l) in list(V2.items()): d=float(S_c.WARP(b[1]))-b[1]; V2[k]=((a[0],a[1]+d,a[2]),(b[0],b[1]+d,b[2]),l)
files=[]
for v in views.split(','): shoot(f'{out}/{v}.png',*V2[v])
def sheet(name,vs,cols=2,w=900):
    im=[]
    for v in vs: i=bpy.data.images.load(f'{out}/{v}.png'); W,H=i.size; im.append(np.array(i.pixels[:],np.float32).reshape(H,W,4)[::-1])
    H,W=im[0].shape[:2]; r=-(-len(im)//cols); S=np.ones((H*r,W*cols,4),np.float32)
    for k,a in enumerate(im): y,x=divmod(k,cols); S[y*H:y*H+H,x*W:x*W+W]=a
    o=bpy.data.images.new('s',W*cols,H*r); o.pixels.foreach_set(S[::-1].ravel()); o.filepath_raw=f'{out}/{name}.png'; o.file_format='PNG'; o.save()
sheet('sheet',views.split(','),int(os.environ.get('COLS','2'))); print('done %.1fs'%(time.time()-t))
