"""Light for the diner. blender -b -P bake.py -- <work folder> <lamps|day|sun|save> [samples]
lamps, day and sun can run at the same time; each writes the light that falls on every surface. save puts everything into one file for the app."""
import sys,os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import bpy,time,json,struct; bpy.ops.wm.read_factory_settings(use_empty=True)
from look import *; import look, scene2, shell, furn, kitchen, extra, food; from mathutils import Vector; from mathutils.geometry import tessellate_polygon
a=sys.argv[sys.argv.index('--')+1:]; OUT,MODE=a[0],a[1]; SAMPLES=int(a[2]) if len(a)>2 and a[2].isdigit() else 256; T0=time.time(); say=lambda *x:print('%5.1f'%(time.time()-T0),*x,flush=True)
MAP=2048; EYE=(0,-.75,1.45)
# ---- cut large flat faces into small squares, so that light stored at the corners can change across them
def dice(p,far=.085,fine={'formica':.034}):
    q=p.q; P=np.array(q.P); new=Mesh(); uv={}; new.P=list(q.P)
    for i,f in enumerate(q.F):
        if len(f)<3: continue
        m=q.M[i]; L=fine.get(m,far)
        if i in p.uv: uv[len(new.F)]=p.uv[i]; new.F.append(f); new.M.append(m); continue
        A=P[f]; e=A.max(0)-A.min(0)
        if e.max()<L*1.5: new.F.append(f); new.M.append(m); continue
        n=np.zeros(3)
        for k in range(1,len(A)-1): n+=np.cross(A[k]-A[0],A[k+1]-A[0])
        n/=max(1e-12,np.linalg.norm(n)); parts=[A]
        if len(A)>4:
            t=[np.cross(A[(k+1)%len(A)]-A[k],A[(k+2)%len(A)]-A[(k+1)%len(A)])@n for k in range(len(A))]
            if min(t)<-1e-9:
                parts=[]
                for t3 in tessellate_polygon([[Vector(v) for v in A]]):
                    B=A[list(t3)]; B=B if np.cross(B[1]-B[0],B[2]-B[0])@n>0 else B[::-1]; parts.append(B)
        for ax in np.argsort(np.abs(n))[:2]:
            done=[]
            for B in parts:
                lo,hi=B[:,ax].min(),B[:,ax].max(); k=int(math.ceil((hi-lo)/L)); 
                for j in range(1,k):
                    c=lo+(hi-lo)*j/k; d=B[:,ax]-c; X_=[];Y_=[]
                    for u in range(len(B)):
                        w=(u+1)%len(B)
                        if d[u]<=1e-7: X_.append(B[u])
                        if d[u]>=-1e-7: Y_.append(B[u])
                        if d[u]*d[w]<0 and abs(d[u])>1e-7 and abs(d[w])>1e-7: s=d[u]/(d[u]-d[w]); v=B[u]+(B[w]-B[u])*s; X_.append(v); Y_.append(v)
                    if len(X_)>2: done.append(np.array(X_))
                    if len(Y_)<3: B=None; break
                    B=np.array(Y_)
                if B is not None: done.append(B)
            parts=done
        for B in parts: o=len(new.P); new.P.extend(B); new.F.append(list(range(o,o+len(B)))); new.M.append(m)
    r=Pile(); r.q=new; r.uv=uv; return r
def merge(*ps):
    p=Pile()
    for x in ps: p+=x
    return p
S=shell.build(); FU=furn.build(); K=kitchen.build(); E=extra.build(); FO=food.build()
nodes={}
static=merge(S['props'],*FU.values(),K['back'],K['cook'],K['boards'],K['till'],E['props'])
nodes['room']=obj('room',S['room'])
st=dice(static); 
if MODE!='save' or True: nodes['static']=obj('static',st,weld=1e-5)
nodes['panes']=obj('panes',merge(S['glass'],K['case'],E['glass'])); nodes['lit']=obj('lit',merge(S['glow'],E['lit'],K['warm'])); nodes['juke']=obj('juke',E['jukelit']); nodes['out']=obj('out',S['out'])
for n,(p,loc) in (('door',S['door']),('doorglass',S['doorglass']),*((k,E[k]) for k in ('fan0','fan1','hour','minute','second'))): nodes[n]=obj(n,p); nodes[n].location=loc
rec=food.record(); nodes['record']=obj('record',rec); nodes['record'].location=(extra.JUKE[0],extra.JUKE[1]+.30-.02,1.03)
for k,p in FO.items(): nodes['food_'+k]=obj('food_'+k,p); nodes['food_'+k].location=(0,0,-30)
say('built',{k:len(o.data.polygons) for k,o in nodes.items()})
bpy.context.view_layer.update()
def lightmap_uv(o):
    me=o.data; l=me.uv_layers.new(name='LIGHT'); me.uv_layers.active=l; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(50),island_margin=.0022,area_weight=0,correct_aspect=True,scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
lightmap_uv(nodes['room']); say('room unwrapped')
if MODE!='save':
    s=bpy.context.scene; scene2.light(False); scene2.setup(SAMPLES); s.cycles.use_denoising=False; s.cycles.sample_clamp_indirect=4; s.cycles.max_bounces=7; s.cycles.diffuse_bounces=6; s.cycles.blur_glossy=1.
    if hasattr(s.cycles,'use_light_tree'): s.cycles.use_light_tree=True
    sun=bpy.data.objects['sun']; W_=s.world.node_tree.nodes; bg=next(n for n in W_ if n.type=='BACKGROUND')
    GLOW={'globe':17.,'shade':75.,'neonred':9.,'neonaqua':8.,'heat':26.,'bubble':4.5,'plasticlit':3.5,'greenlit':3.,'printglow':2.2,'printlit':.0,'pilot':8.}
    for m in bpy.data.materials:
        b=next((x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'),None)
        if not b: continue
        n=m.name.split('|')[0]; on=GLOW.get(n,0.) if MODE=='lamps' else 0.; b.inputs['Emission Strength'].default_value=on
        b['metal']=b.inputs['Metallic'].default_value
    if MODE!='day': bg.inputs['Strength'].default_value=0
    for l in list(s.world.node_tree.links) if MODE=='sun' or MODE=='lamps' else []: 
        if l.to_node==bg: s.world.node_tree.links.remove(l)
    if MODE!='day': bg.inputs['Color'].default_value=(0,0,0,1)
    if MODE=='lamps': sun.hide_render=True
    for n in ('panes','doorglass'): nodes[n].hide_render=True
    # panorama for reflections and for the light on people, seen from the middle of the aisle
    if MODE!='sun' and 'try' not in a:
        c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); s.collection.objects.link(c); c.data.type='PANO'; c.data.panorama_type='EQUIRECTANGULAR'; c.location=EYE; c.rotation_euler=(math.pi/2,0,0); s.camera=c; s.render.resolution_x,s.render.resolution_y=768,384; s.cycles.use_denoising=True; s.render.image_settings.file_format='OPEN_EXR'; s.render.image_settings.color_depth='32'; s.render.filepath=os.path.join(OUT,'pano_'+MODE+'.exr'); s.cycles.samples=192; bpy.ops.render.render(write_still=True); s.cycles.samples=SAMPLES; s.cycles.use_denoising=False; say('panorama')
        i=bpy.data.images.load(s.render.filepath); q=np.empty(768*384*4,np.float32); i.pixels.foreach_get(q); np.save(os.path.join(OUT,'pano_'+MODE+'.npy'),q.reshape(384,768,4)[...,:3])
    # metal takes no soft light: measured as if it were grey paint
    for m in bpy.data.materials:
        b=next((x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'),None)
        if not b: continue
        for l in list(m.node_tree.links):
            if l.to_node==b and l.to_socket.name in('Metallic','Roughness'): m.node_tree.links.remove(l)
        if MATS[m.name.split('|')[0]][1]>.5: b.inputs['Metallic'].default_value=0; b.inputs['Base Color'].default_value=(.42,.42,.42,1); b.inputs['Roughness'].default_value=.6
    s.render.use_persistent_data=False
    img=bpy.data.images.new('map',MAP,MAP,float_buffer=True,is_data=True); room=nodes['room']
    for m in room.data.materials: t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=img; m.node_tree.nodes.active=t; t.select=True
    st=nodes['static']; ca=st.data.color_attributes.new('light','FLOAT_COLOR','CORNER'); st.data.color_attributes.active_color=ca
    P={'DIRECT','INDIRECT'} if MODE!='sun' else {'DIRECT'}; b=s.render.bake; b.use_pass_direct=True; b.use_pass_indirect=MODE!='sun'; b.use_pass_color=False; b.margin=6; b.margin_type='EXTEND'
    room.data.uv_layers.active=room.data.uv_layers['LIGHT']
    if 'try' in a:
        bpy.ops.object.select_all(action='DESELECT'); room.select_set(True); bpy.context.view_layer.objects.active=room; s.cycles.samples=24; q=np.empty(MAP*MAP*4,np.float32); k=2048/950
        for ty,pf in (('DIFFUSE',{'INDIRECT'}),('DIFFUSE',{'DIRECT'}),('DIFFUSE',{'DIRECT','INDIRECT','COLOR'}),('COMBINED',{'DIRECT','INDIRECT','DIFFUSE','GLOSSY','EMIT'})):
            b.use_pass_direct='DIRECT' in pf; b.use_pass_indirect='INDIRECT' in pf; b.use_pass_color='COLOR' in pf; bpy.ops.object.bake(type=ty,pass_filter=pf,target='IMAGE_TEXTURES',use_clear=True); img.pixels.foreach_get(q); r=q.reshape(MAP,MAP,4); say(ty,pf,[np.round(r[2047-int(y*k)-20:2047-int(y*k)+20,int(x*k)-20:int(x*k)+20,:3].mean((0,1)),4).tolist() for x,y in ((450,300),(450,600),(312,500),(100,500),(230,500))])
        sys.exit(0)
    for o,t in ((room,'IMAGE_TEXTURES'),(st,'VERTEX_COLORS')):
        if 'room' in a and o is st: continue
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; s.cycles.samples=SAMPLES*(2 if t[0]=='I' else 3) if MODE!='sun' else 32
        bpy.ops.object.bake(type='DIFFUSE',pass_filter=P,target=t,use_clear=True); say('baked',o.name)
    q=np.empty(MAP*MAP*4,np.float32); img.pixels.foreach_get(q); say('room mean',q.mean(),'max',q.max()); np.save(os.path.join(OUT,'room_'+MODE+'.npy'),q.reshape(MAP,MAP,4)[...,:3].astype(np.float16))
    if 'room' in a: sys.exit(0)
    n=len(st.data.loops); q=np.empty(n*4,np.float32); ca.data.foreach_get('color',q); q=q.reshape(-1,4)[:,:3]; np.save(os.path.join(OUT,'static_'+MODE+'.npy'),q.astype(np.float16)); say('mean on static',q.mean(0),'median',np.median(q,0))
elif 'stats' in a:
    st=nodes['static'].data; mi=np.empty(len(st.polygons),int); st.polygons.foreach_get('material_index',mi); ct=np.empty(len(st.polygons),int); st.polygons.foreach_get('loop_total',ct); M=np.repeat(mi,ct); Lm=np.load(OUT+'/static_lamps.npy').astype(float); D=np.load(OUT+'/static_day.npy').astype(float); Q=np.load(OUT+'/static_sun.npy').astype(float)
    for i,m in enumerate(st.materials):
        k=M==i
        if k.any(): print('%-12s %7d lamps mean %s med %.4f p90 %.3f zero %.2f | day %s med %.4f | sun %.3f'%(m.name,k.sum(),np.round(Lm[k].mean(0),3),np.median(Lm[k][:,1]),np.percentile(Lm[k][:,1],90),(Lm[k][:,1]<1e-3).mean(),np.round(D[k].mean(0),3),np.median(D[k][:,1]),Q[k].mean()))
    for n in ('lamps','day','sun'): r=np.load(OUT+'/room_%s.npy'%n).astype(float); g=r[r.sum(2)>1e-4]; print('room',n,g.mean(0),np.percentile(g[:,1],[10,50,90,99]))

else:
    LMAX=4.; enc=lambda v:np.clip(np.sqrt(np.clip(v,0,LMAX)/LMAX)*255+.5,0,255).astype(np.uint8); W8=np.array
    head={'lmax':LMAX,'nodes':[],'mats':{},'images':{},'half':[shell.X,shell.Y],'eye':EYE}; blob=bytearray()
    def put_(b):
        while len(blob)%4: blob.append(0)
        o=len(blob); blob.extend(b); return [o,len(b)]
    light={n:np.load(OUT+'/static_%s.npy'%n).astype(np.float32) for n in ('lamps','day','sun')}; light['day']=np.maximum(0,light['day']-light['sun'])
    dg=bpy.context.evaluated_depsgraph_get(); used=set(); total=0
    for name,o in nodes.items():
        me=o.evaluated_get(dg).data; me.calc_loop_triangles(); nl=len(me.loops); vi=np.empty(nl,np.int64); me.loops.foreach_get('vertex_index',vi); co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)[vi]; nr=np.empty(nl*3,np.float32); me.corner_normals.foreach_get('vector',nr); nr=nr.reshape(-1,3); uv=np.empty(nl*2,np.float32); me.uv_layers['UV'].data.foreach_get('uv',uv); uv=uv.reshape(-1,2)
        tl=np.empty(len(me.loop_triangles)*3,np.int64); me.loop_triangles.foreach_get('loops',tl); tm=np.empty(len(me.loop_triangles),np.int64); me.loop_triangles.foreach_get('material_index',tm); order=np.argsort(tm,kind='stable'); tl=tl.reshape(-1,3)[order]; tm=tm[order]
        lo=co.min(0); hi=co.max(0); sz=np.maximum(hi-lo,1e-6); q=np.round((co-lo)/sz*65535).astype(np.int64); qn=np.round(nr*127).astype(np.int64); second=None
        cols=[q,qn,np.round(uv*4096).astype(np.int64)]
        if name=='room': second=np.empty(nl*2,np.float32); me.uv_layers['LIGHT'].data.foreach_get('uv',second); second=second.reshape(-1,2); cols.append(np.round(second*65535).astype(np.int64))
        key=np.concatenate(cols,1); w=np.random.default_rng(1).integers(1,2**62,key.shape[1],dtype=np.int64); h=(key*w).sum(1); _,first,inv=np.unique(h,return_index=True,return_inverse=True); n=len(first); pq=np.zeros((n,4),np.uint16); pq[:,:3]=q[first]; nq=np.zeros((n,4),np.int8); nq[:,:3]=qn[first]; d={'name':name,'at':list(o.location) if o.location.z>-20 else [0,0,0],'min':lo.tolist(),'size':sz.tolist(),'count':n,'pos':put_(pq.tobytes()),'nor':put_(nq.tobytes()),'uv':put_(uv[first].astype(np.float32).tobytes())}
        if second is not None: d['map']=put_(np.round(np.clip(second[first],0,1)*65535).astype(np.uint16).tobytes())
        if name=='static':
            k2=(np.concatenate([q//3,np.round(nr*6).astype(np.int64)],1)*w[:6]).sum(1); _,i2=np.unique(k2,return_inverse=True); c=np.bincount(i2)      # one value for all corners that meet in a point and look the same way
            for n_ in ('lamps','day'): v=np.stack([np.bincount(i2,light[n_][:,e])/c for e in range(3)],1)[i2][first]; z=np.zeros((n,4),np.uint8); z[:,:3]=enc(v); d[n_]=put_(z.tobytes())
        ix=inv.reshape(-1)[tl].astype(np.uint32); bad=(ix[:,0]==ix[:,1])|(ix[:,1]==ix[:,2])|(ix[:,0]==ix[:,2]); ix=ix[~bad]; tm=tm[~bad]; d['index']=put_(ix.tobytes()); d['groups']=[]
        for i,m in enumerate(me.materials):
            k=np.flatnonzero(tm==i)
            if len(k): d['groups'].append([m.name,int(k[0])*3,len(k)*3]); used.add(m.name)
        head['nodes'].append(d); total+=len(ix); say(name,n,len(ix))
    for m in sorted(used):
        c,metal,rough,t,*more=MATS[m.split('|')[0]]; e=more[0] if more else None; head['mats'][m]={'color':list(map(float,lin(c))),'metal':metal,'rough':rough,'tex':t,'glow':[*map(float,lin(e[0])),e[1]] if e else None,'alpha':more[1] if len(more)>1 else 1}
    def jpeg(im,name,q=90):
        f=os.path.join(OUT,'t.jpg'); im.file_format='JPEG'; im.save(filepath=f,quality=q); head['images'][name]=put_(open(f,'rb').read())
    for t in sorted({MATS[m.split('|')[0]][3] for m in used if MATS[m.split('|')[0]][3]}):
        if t=='prints': jpeg(prints(),'prints',90); continue
        for im,n in zip(tex(t),('color','rough','relief')):
            if im:
                if t in ('brick','concrete','crust','bread'): im=im.copy(); im.scale(512 if t in ('brick','concrete') else 256,512 if t in ('brick','concrete') else 256)
                jpeg(im,t+'_'+n,{'color':86,'rough':72,'relief':82 if t=='floor' else 88}[n])
    for n in ('lamps','day'):
        v=np.load(OUT+'/room_%s.npy'%n).astype(np.float32)
        if n=='day': v=np.maximum(0,v-np.load(OUT+'/room_sun.npy').astype(np.float32))
        # calm the grain: single bright or dark dots go, then a very small blur
        for sh in ((0,1),(1,0)): v=np.median(np.stack([v,np.roll(v,1,sh.index(1)),np.roll(v,-1,sh.index(1))]),0)
        for ax in (0,1): v=.36*v+.23*(np.roll(v,1,ax)+np.roll(v,-1,ax))+.09*(np.roll(v,2,ax)+np.roll(v,-2,ax))
        jpeg(image('room '+n,enc(v)/255.,True),'room_'+n,95); p=np.load(OUT+'/pano_%s.npy'%n); head['pano_'+n]=[768,384,put_(np.minimum(p,60).astype(np.float16).tobytes())]
    j=json.dumps(head).encode(); j+=b' '*((4-len(j)%4)%4); open(os.path.join(HERE,'diner.bin'),'wb').write(struct.pack('<4sI',b'JDIN',len(j))+j+blob); say('TRIANGLES',total,'MB %.1f'%((len(j)+len(blob))/1e6))
