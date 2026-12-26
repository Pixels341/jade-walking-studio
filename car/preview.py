import sys,os,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy; t=time.time(); bpy.ops.wm.read_factory_settings(use_empty=True)
from scene import *; import geo
out,part,views=sys.argv[sys.argv.index('--')+1:][:3]
import car; objs=car.build(part); n=sum(len(o.data.polygons) for o in objs); print('built %.1fs faces %d'%(time.time()-t,n))
import math as _m
for _n,_s in (('door_L',-1),('door_R',1)):
    if os.environ.get('DOOR') and _n in bpy.data.objects: bpy.data.objects[_n].rotation_euler.z=_s*_m.radians(float(os.environ['DOOR']))

for _o in bpy.data.objects:
    if not os.environ.get('TOP') and (_o.name=='c_softtop' or _o.name.startswith('c_window')): _o.hide_render=True
studio(); [shoot(f'{out}/{v}.png',*VIEWS[v]) for v in views.split(',')]; 
def sheet(name,vs,cols=2,w=950):
    im=[]
    for v in vs:
        i=bpy.data.images.load(f'{out}/{v}.png'); W,H=i.size; a=np.array(i.pixels[:],np.float32).reshape(H,W,4)[::-1]; h=int(H*w/W); im.append(a[(np.arange(h)*H/h).astype(int)][:,(np.arange(w)*W/w).astype(int)])
    h=max(a.shape[0] for a in im); r=-(-len(im)//cols); S=np.ones((h*r,w*cols,4),np.float32)
    for k,a in enumerate(im): y,x=divmod(k,cols); S[y*h:y*h+a.shape[0],x*w:x*w+w]=a
    o=bpy.data.images.new('s',w*cols,h*r); o.pixels.foreach_set(S[::-1].ravel()); o.filepath_raw=f'{out}/{name}.png'; o.file_format='PNG'; o.save()
sheet('sheet',views.split(',')); print('done %.1fs'%(time.time()-t))
