"""Light versions of my own cars, for the ones that are parked along the road."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *; import bmesh
HERE=os.path.dirname(os.path.abspath(__file__))
# material -> surface, colour, share of the triangles that stay
MAP={'band':('gloss','#1b1b1d',900),'brushed':('chrome','#8a8c90',200),'rimlite':('gloss','#c4211a',420),'barlite':('gloss','#d9dbde',160),'lampr':('gloss','#d8241a',120),'roof':('chrome','#a8a39a',1300),'rimsilver':('chrome','#c3c6ca',900),'rimblack':('gloss','#17171a',900),'brick':('gloss','#45474b',420),'caliper':('gloss','#a01a15',60),'tailglow':('gloss','#a01a15',160),'redlens2':('gloss','#5e1210',90),'reflex':('gloss','#9a1a15',40),'pinline':('gloss','#101113',420),'keys':('gloss','#141517',60),'screen':('gloss','#16455f',40),'info':('gloss','#123247',60),'paint':('coat','#ffffff',15000),'chrome':('chrome','#d9dde0',6000),'steel':('chrome','#a9adb0',1500),'alloy':('chrome','#b4b7b9',2600),'turned':('chrome','#c4c8ca',200),'mirror':('chrome','#dfe4e8',160),'sill':('chrome','#a9a7a2',160),'glass':('glass','#ffffff',900),'clear':('gloss','#dfe6ea',260),'projector':('chrome','#c4cad0',160),'reverse':('gloss','#e6e8ea',120),'reverse_':('gloss','#d8dadc',90),'red':('gloss','#9c1a16',300),'ledred_L':('gloss','#c4211a',160),'ledred_R':('gloss','#c4211a',160),'amber_L':('gloss','#d98a2a',90),'amber_R':('gloss','#d98a2a',90),'marker':('gloss','#d98a2a',90),**{'seq%s_%s'%(a,s):('gloss','#c4211a',90) for a in 'abc' for s in 'LR'},'tailglow':('gloss','#b51d16',420),'redlens2':('gloss','#4a0f0c',90),'reflex':('gloss','#8c1a16',60),'badge':('chrome','#d9dde0',120),
 'gloss':('gloss','#141416',900),'satin':('rubber','#232427',1800),'shut':('rubber','#121214',1500),'liner':('rubber','#141416',1600),'rubber':('rubber','#19191b',900),'tyre':('rubber','#1d1d1f',2600),'white':('gloss','#e6e2d6',700),'rimred':('coat','#ffffff',500),'tag_b':('gloss','#d8a648',34),'tag_f':('gloss','#d8a648',34),
 'leather':('rubber',None,2600),'leather2':('rubber',None,1800),'greycloth':('rubber',None,900),'fabric':('rubber',None,700),'plastic':('rubber',None,900),'rimplast':('rubber',None,400),'carpet':('rubber','#2a2725',160),'wood':('gloss','#7a5232',160),'teal':('gloss','#2f7f78',90),
 'grille':('rubber',None,700),'lampbowl':('chrome','#c9ced2',200),'tailbowl':('gloss','#7c1512',200),'lens':('gloss','#dfe6ea',200),'redlens':('gloss','#a01a15',240),'led_L':('gloss','#eef2f6',120),'led_R':('gloss','#eef2f6',120),'stripe':('gloss',None,2400),'rim':('gloss',None,300),'suede':('rubber',None,900),'perf':('rubber',None,900),'greyleather':('rubber',None,2600),'bumper':('gloss',None,1600),'gunmetal':('chrome','#5d6266',900),'pale':('rubber',None,900),'slate':('rubber',None,500),'tin':('chrome','#8f9498',900),'vent':('rubber',None,500),'tglass':('glass','#ffffff',300),'smoke':('gloss','#26282b',60),'caliper':('gloss',None,60),'amber':('gloss','#d98a2a',60),'conduit':('rubber',None,700),'copper':('chrome','#b87848',300),'hoverg':('gloss','#b8c4a0',160),'carbon':('rubber','#1c1d1f',200)}
def lin2(c): return '#'+''.join('%02x'%int(255*min(1,(12.92*v if v<=.0031308 else 1.055*v**(1/2.4)-.055))) for v in c)
def car(name,file):
    import kit; kit._ready=False; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=file); groups={}; dg=bpy.context.evaluated_depsgraph_get()
    for o in list(bpy.data.objects):
        w=o; 
        while w and not w.name.startswith('wheel_'): w=w.parent
        if o.type!='MESH' or o.name.startswith(('c_','needle')) or w and not w.name.startswith('wheel_FL'): continue
        w=np.array(w.matrix_world)[:3,3] if w else None
        me=o.data; me.calc_loop_triangles(); n=len(me.vertices); P=np.empty(n*3,np.float32); me.vertices.foreach_get('co',P); P=P.reshape(-1,3); M=np.array(o.matrix_world); P=P@M[:3,:3].T+M[:3,3]-(0 if w is None else w); t=len(me.loop_triangles); F=np.empty(t*3,np.int32); me.loop_triangles.foreach_get('vertices',F); F=F.reshape(-1,3); mi=np.empty(t,np.int32); me.loop_triangles.foreach_get('material_index',mi)
        for i,m in enumerate(me.materials):
            k=m.name.split('.')[0]
            if k not in MAP or (k in ("clear","glass") and name=="park_hatch" and w is None and o.name.startswith(("body","gate")) and k=="clear"): continue      # its lamps are open to look into
            f=F[mi==i]
            if len(f): u,inv=np.unique(f,return_inverse=True); c=m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value[:3]; groups.setdefault((k,c,w is not None),[]).append((P[u],inv.reshape(-1,3)))
    out={}
    for (k,c,w),L in groups.items():
        o=0; Ps=[];Fs=[]
        for p,f in L: Ps.append(p); Fs.append(f+o); o+=len(p)
        out[(k,w)]=(np.concatenate(Ps),np.concatenate(Fs),lin2(c))
    def build(k,wheel=False):
        r=[]; share={0:1.,1:.20}[k.lod]
        for (m,w),(P,F,c) in out.items():
            if w!=wheel: continue
            mat,col,want=MAP[m]; col='#e8e9e4' if name=='park_hatch' and m=='tag_f' else col; want={'leather2':3000,'gloss':2200,'satin':2600,'redlens':420,'redlens2':520,'tailglow':700,'red':420,'amber_L':160,'amber_R':160,'greyleather':1700}.get(m,want) if name=='park_hatch' else want      # seats and dashboard band share one leather
            if k.lod and m in ('leather2','teal','tag_f','tag_b','carpet','turned','reverse_','marker','liner'): continue
            want=max(24,int((want if not wheel else {'tyre':700}.get(m,1500 if mat in ('chrome','coat') else 260))*share)); me=bpy.data.meshes.new('d'); me.from_pydata(P.tolist(),[],F.tolist()); b=bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b,verts=b.verts,dist=.0006); b.to_mesh(me); b.free(); ob=bpy.data.objects.new('d',me); bpy.context.scene.collection.objects.link(ob)
            # small loose parts first: they are never seen from outside
            if len(me.polygons)>want: q=ob.modifiers.new('d','DECIMATE'); q.ratio=want/len(me.polygons); q.use_collapse_triangulate=True
            ev=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); e=bpy.data.meshes.new_from_object(ev); e.set_sharp_from_angle(angle=.62 if m!='paint' else .75); e.calc_loop_triangles(); n=len(e.vertices); p=np.empty(n*3,np.float32); e.vertices.foreach_get('co',p); p=p.reshape(-1,3); t=len(e.loop_triangles); f=np.empty(t*3,np.int32); e.loop_triangles.foreach_get('vertices',f); l=np.empty(t*3,np.int32); e.loop_triangles.foreach_get('loops',l); cn=np.empty(len(e.loops)*3,np.float32); e.corner_normals.foreach_get('vector',cn); cn=cn.reshape(-1,3); p=p[f]; nn=cn[l]; p=p[:,[0,2,1]]*V(1,1,-1); nn=nn[:,[0,2,1]]*V(1,1,-1); k.raw(p,nn,np.arange(len(p)).reshape(-1,3),p[:,[0,2]]*0,col or c,mat); bpy.data.objects.remove(ob)
    both=[model(name,build,(0,1),1,True,True),model(name.replace('park_','wheel_'),lambda k:build(k,True),(0,1),1,True,False)]
    # smooth panels: only their height and the way they face make them darker, so that they shine evenly
    for p in both[0]:
        for m in ('coat','chrome','gloss','glass'):
            if m in p: y,ny=p[m][0][:,1],p[m][1][:,1]; q=np.clip(y/.62,0,1); p[m][5]=np.clip(1-(1-q*q*(3-2*q))*.62-.30*np.clip(-ny,0,1),.12,1)
if __name__=='__main__':
    A=sys.argv[sys.argv.index('--')+1:]
    for n in A[1].split(','): car('park_'+n,os.path.join(HERE,'..','car',n+'.glb'))
    write(A[0])
