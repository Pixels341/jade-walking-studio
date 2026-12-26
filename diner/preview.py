"""blender -b --factory-startup -P preview.py -- <out folder> <parts,comma> <view,view..> [samples] [night]"""
import sys,os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import bpy,time; bpy.ops.wm.read_factory_settings(use_empty=True)
from look import *; from mathutils import Vector
import scene2
a=sys.argv[sys.argv.index('--')+1:]; out,parts,views=a[0],a[1].split(','),a[2].split(','); samples=int(a[3]) if len(a)>3 else 48; night='night' in a; t=time.time()
scene2.make(parts); print('MADE %.1f'%(time.time()-t)); scene2.light(night); scene2.setup(samples)
tr=0
for o in bpy.data.objects:
    if o.type=='MESH': o.data.calc_loop_triangles(); n=len(o.data.loop_triangles); tr+=n; print('  ',o.name,n)
print('TRIS',tr)
for v in views: scene2.shoot(os.path.join(out,v+'.png'),v); print('SHOT',v,'%.1f'%(time.time()-t),flush=True)
