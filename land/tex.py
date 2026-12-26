"""Surfaces and leaves for the outdoors. Small things (blades, stones, needles, leaves) are modelled and photographed from above, so the tiles repeat without a seam.
blender -b --factory-startup -P tex.py -- <output folder> [names…]"""
import bpy,sys,os,math,time,numpy as np
A=sys.argv[sys.argv.index('--')+1:]; OUT=A[0]; WANT=set(A[1:]); os.makedirs(OUT,exist_ok=True); T0=time.time()
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
S.render.engine='CYCLES'; pr=bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type='OPTIX'; pr.get_devices()
for d in pr.devices: d.use=d.type=='OPTIX'
S.cycles.device='GPU'; S.cycles.use_denoising=False; S.cycles.samples=40; S.cycles.max_bounces=0; S.render.use_persistent_data=False; S.cycles.use_adaptive_sampling=True; S.cycles.adaptive_threshold=.02; S.cycles.pixel_filter_type='BLACKMAN_HARRIS'; S.cycles.filter_width=1.2; S.render.film_transparent=True
S.world=bpy.data.worlds.new('w'); S.view_settings.view_transform='Raw'; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_depth='16'; S.render.image_settings.color_mode='RGBA'
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); S.collection.objects.link(cam); S.camera=cam; cam.data.type='ORTHO'; cam.data.clip_end=50
def shader(name,kind,ao=.12,power=1.):
    m=bpy.data.materials.new(name); m.use_nodes=True; T=m.node_tree; T.nodes.clear(); o=T.nodes.new('ShaderNodeOutputMaterial'); e=T.nodes.new('ShaderNodeEmission'); T.links.new(e.outputs[0],o.inputs[0]); L=T.links.new; N=T.nodes.new
    if kind=='colour':
        a=N('ShaderNodeAttribute'); a.attribute_name='C'; q=N('ShaderNodeAmbientOcclusion'); q.inputs['Distance'].default_value=ao; q.samples=4; p=N('ShaderNodeMath'); p.operation='POWER'; L(q.outputs['AO'],p.inputs[0]); p.inputs[1].default_value=power; m2=N('ShaderNodeVectorMath'); m2.operation='SCALE'; L(a.outputs['Color'],m2.inputs[0]); L(p.outputs[0],m2.inputs['Scale']); L(m2.outputs[0],e.inputs[0])
    else:
        g=N('ShaderNodeNewGeometry'); k=N('ShaderNodeVectorMath'); k.operation='MULTIPLY_ADD'; L(g.outputs['Normal'],k.inputs[0]); k.inputs[1].default_value=(.5,.5,.5); k.inputs[2].default_value=(.5,.5,.5); L(k.outputs[0],e.inputs[0])
    return m
rgb=lambda h:np.array([int(h[i:i+2],16)/255 for i in (1,3,5)])
def noise(n,lo,hi,seed,fx=1.,fy=1.,p=.5):
    r=np.random.default_rng(seed); f=np.fft.fftfreq(n)*n; X,Y=np.meshgrid(f*fx,f*fy); R=np.hypot(X,Y); k=(R>=lo)&(R<=hi); a=np.fft.ifft2(np.fft.fft2(r.standard_normal((n,n)))*k/np.maximum(R,1)**p).real; return (a-a.mean())/a.std()
def cells(n,m,seed,sx=1.,sy=1.):
    """distance to the nearest and second nearest of m points, and which one is nearest; wraps round"""
    from mathutils.kdtree import KDTree
    r=np.random.default_rng(seed); P=r.random((m,2)); Q=[(p[0]+i,p[1]+j,k) for k,p in enumerate(P) for i in (-1,0,1) for j in (-1,0,1)]; t=KDTree(len(Q)); [t.insert((q[0]*sx,q[1]*sy,0),i) for i,q in enumerate(Q)]; t.balance(); g=n//2 if n>1024 else n; o=np.zeros((g,g,3))
    for y in range(g):
        for x in range(g): f=t.find_n(((x+.5)/g*sx,(y+.5)/g*sy,0),2); o[y,x]=f[0][2],f[1][2],Q[f[0][1]][2]
    if g!=n: o=o.repeat(n//g,0).repeat(n//g,1)
    return o[...,0],o[...,1],o[...,2].astype(int)
class Heap:
    """one big mesh, made of arrays; everything near the edge appears on the other side too"""
    def __init__(s,size): s.size=size; s.p=[];s.f=[];s.c=[];s.n=0
    def add(s,P,F,C,wrap=True):
        P=np.asarray(P,float); F=np.asarray(F); C=np.broadcast_to(np.asarray(C,float),P.shape); L=s.size
        for dx in (-L,0,L) if wrap else (0,):
            for dy in (-L,0,L) if wrap else (0,):
                q=P+np.array([dx,dy,0]); k=((q[F][...,0]>-.03*L)&(q[F][...,0]<1.03*L)&(q[F][...,1]>-.03*L)&(q[F][...,1]<1.03*L)).any(1)
                if not k.any(): continue
                u,i=np.unique(F[k],return_inverse=True); s.p.append(q[u]); s.c.append(C[u]); s.f.append(i.reshape(-1,F.shape[1])+s.n); s.n+=len(u)
    def grid(s,n,h,colour):
        """the soil itself: height and colour pictures (wrapping)"""
        L=s.size; m=n+9; i=np.arange(m)-4; X,Y=np.meshgrid(i/n*L,i/n*L); k=h.shape[0]; ix=((i%n)*k//n); H=h[np.ix_(ix,ix)]; C=colour[np.ix_(ix,ix)]; a=np.arange(m*m).reshape(m,m); F=np.stack([a[:-1,:-1],a[:-1,1:],a[1:,1:],a[1:,:-1]],-1).reshape(-1,4); s.add(np.stack([X,Y,H],-1).reshape(-1,3),F,C.reshape(-1,3),False)
    def build(s,smooth=True):
        P=np.concatenate(s.p); C=np.concatenate(s.c); me=bpy.data.meshes.new('m'); quads=[np.pad(f,((0,0),(0,4-f.shape[1])),constant_values=-1) for f in s.f]; F=np.concatenate(quads); ct=np.where(F[:,3]<0,3,4); me.vertices.add(len(P)); me.vertices.foreach_set('co',P.astype(np.float32).ravel()); li=F.ravel(); li=li[li>=0]; me.loops.add(len(li)); me.loops.foreach_set('vertex_index',li.astype(np.int32)); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.concatenate([[0],np.cumsum(ct)[:-1]]).astype(np.int32)); me.polygons.foreach_set('loop_total',ct.astype(np.int32)); me.update(calc_edges=True)
        lin=np.where(C<=.04045,C/12.92,((np.maximum(C,0)+.055)/1.055)**2.4); a=me.color_attributes.new('C','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([lin,np.ones((len(C),1))],1).astype(np.float32).ravel()); me.polygons.foreach_set('use_smooth',np.full(len(F),smooth)); o=bpy.data.objects.new('m',me); S.collection.objects.link(o); return o
def shoot(o,w,h,cx,cy,span,mat,samples):
    o.data.materials.clear(); o.data.materials.append(mat); cam.location=(cx,cy,20); cam.data.ortho_scale=span; S.render.resolution_x=w; S.render.resolution_y=h; S.cycles.samples=samples; f=os.path.join(OUT,'_t.png'); S.render.filepath=f; bpy.ops.render.render(write_still=True); i=bpy.data.images.load(f,check_existing=False); i.colorspace_settings.name='Non-Color'; a=np.empty(w*h*4,np.float32); i.pixels.foreach_get(a); bpy.data.images.remove(i); return a.reshape(h,w,4)
srgb=lambda c:np.where(c<=.0031308,12.92*c,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
def save(name,a,q=88):
    h,w=a.shape[:2]; a=a if a.ndim==3 else a[...,None].repeat(3,2); i=bpy.data.images.new(name,w,h,alpha=False,float_buffer=False); i.colorspace_settings.name='Non-Color'; p=np.ones((h,w,4),np.float32); p[...,:3]=np.clip(a[...,:3],0,1); i.pixels.foreach_set(p.ravel()); R=S.render.image_settings; R.file_format='WEBP'; R.quality=q; R.color_mode='RGB'; i.save_render(os.path.join(OUT,name+'.webp'),scene=S); R.file_format='PNG'; R.color_depth='16'; R.color_mode='RGBA'; bpy.data.images.remove(i)
def photo(name,heap,n=1024,ao=.1,power=1.,flat=1.,smooth=True):
    o=heap.build(smooth); L=heap.size; c=shoot(o,n,n,L/2,L/2,L,shader('c','colour',ao,power),40); m=shoot(o,n,n,L/2,L/2,L,shader('n','normal'),24); bpy.data.objects.remove(o); nn=m[...,:3]*2-1; nn[...,2]=np.maximum(nn[...,2],.2); nn[...,:2]*=flat; nn/=np.linalg.norm(nn,axis=2)[...,None]; save(name,srgb(c[...,:3]),88); save(name+'_n',nn*.5+.5,90); print('TEX %5.1f'%(time.time()-T0),name,srgb(c[...,:3]).mean((0,1)).round(3),flush=True)
def paint(name,c,h,s,n=None):
    """colour and height pictures"""
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*s; m=np.stack([-gx,-gy,np.ones_like(h)],2); m/=np.linalg.norm(m,axis=2)[...,None]; save(name,c); save(name+'_n',m*.5+.5,90); print('TEX %5.1f'%(time.time()-T0),name,np.clip(c,0,1).mean((0,1)).round(3),flush=True)
# ---------------------------------------------------------------- small things
def blades(H,r,n,length,width,cols,lean=(.5,1.1),seg=4,base=0,high=None,bend=.8):
    L=H.size; x,y=r.random(n)*L,r.random(n)*L; a=r.random(n)*6.283; l=length[0]+(length[1]-length[0])*r.random(n); w=width*(.6+.8*r.random(n)); up=lean[0]+(lean[1]-lean[0])*r.random(n); t=np.linspace(0,1,seg+1); ang=up[:,None]+bend*r.random(n)[:,None]*t; dx=np.cumsum(np.sin(ang)*(l/seg)[:,None],1)-np.sin(ang[:,:1])*(l/seg)[:,None]; dz=np.cumsum(np.cos(ang)*(l/seg)[:,None],1)-np.cos(ang[:,:1])*(l/seg)[:,None]; ca,sa=np.cos(a)[:,None],np.sin(a)[:,None]; px=x[:,None]+ca*dx; py=y[:,None]+sa*dx; pz=base+np.maximum(dz,.002)+(0 if high is None else high(x,y)[:,None]); hw=(w[:,None]*(1-t**2.2)[None,:]+.0004)/2
    P=np.stack([np.stack([px-sa*hw,py+ca*hw,pz],-1),np.stack([px,py,pz-.25*hw],-1),np.stack([px+sa*hw,py-ca*hw,pz],-1)],2).reshape(-1,3); k=np.arange(n)[:,None]*(seg+1)*3+np.arange(seg)[None,:]*3; F=np.concatenate([np.stack([k+o,k+o+1,k+o+4,k+o+3],-1).reshape(-1,4) for o in (0,1)]); C=np.array(cols)[r.integers(0,len(cols),n)]*(.78+.44*r.random((n,1))); C=(C[:,None,None,:]*(.62+.50*t)[None,:,None,None]).repeat(3,2).reshape(-1,3); H.add(P,F,C)
def ball(k=1):
    import bmesh; b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=k,radius=1); P=np.array([v.co[:] for v in b.verts]); F=np.array([[v.index for v in f.verts] for f in b.faces]); b.free(); return P,F
def stones(H,r,n,size,cols,sink=.35,flat=.7,k=2,high=None,power=1.6,rough=.18):
    B,F=ball(k); L=H.size; s=size[0]+(size[1]-size[0])*r.random(n)**power; x,y=r.random(n)*L,r.random(n)*L; P=[]
    q=np.stack([np.sin(B@np.array([3.1,1.7,2.3])+i)*.5+np.sin(B@np.array([-1.9,4.1,1.1])+2*i)*.3 for i in range(17)]); a=r.random(n)*6.283; m=q[r.integers(0,17,n)]; R=1+rough*m; e=.7+.6*r.random((n,3)); e[:,2]*=flat; G=B[None]*R[...,None]*e[:,None,:]*s[:,None,None]; ca,sa=np.cos(a)[:,None],np.sin(a)[:,None]; z=(0 if high is None else high(x,y)); P=np.stack([G[...,0]*ca-G[...,1]*sa+x[:,None],G[...,0]*sa+G[...,1]*ca+y[:,None],G[...,2]+np.broadcast_to(z,(n,))[:,None]+(s*e[:,2]*(1-2*sink))[:,None]],-1).reshape(-1,3); FF=(F[None]+(np.arange(n)*len(B))[:,None,None]).reshape(-1,3); C=np.array(cols)[r.integers(0,len(cols),n)]*(.75+.5*r.random((n,1))); H.add(P,FF,C[:,None,:].repeat(len(B),1).reshape(-1,3))
def field(h,L):
    k=h.shape[0]; return lambda x,y:h[(np.asarray(y)/L*k).astype(int)%k,(np.asarray(x)/L*k).astype(int)%k]
def leaf(l=1.,w=.55,seg=6,lobes=0,curl=.25,fold=.22,point=1.):
    """one leaf along +x, middle rib folded, tip bent down"""
    t=np.linspace(0,1,seg+1); half=w/2*np.sin(np.pi*np.clip(t,0,1)**.75)**(.8*point)*(1+(.32*np.cos(t*2*np.pi*lobes) if lobes else 0)); half[0]=.012; half[-1]=.004; z=-curl*t**2*l; x=t*l; P=np.concatenate([np.stack([x,half,z+fold*half],1),np.stack([x,0*x,z],1),np.stack([x,-half,z+fold*half],1)]); m=seg+1; i=np.arange(seg); F=np.concatenate([np.stack([i+m,i+m+1,i+1,i],1),np.stack([i+2*m,i+2*m+1,i+m+1,i+m],1)]); shade=np.concatenate([1+.10*np.cos(t*40),0*t+1.22,1-.10*np.cos(t*40)]); return P,F,shade
def turn(P,yaw,pitch,roll,at,s=1.):
    c,q=math.cos(roll),math.sin(roll); A=np.array([[1,0,0],[0,c,-q],[0,q,c]]); c,q=math.cos(pitch),math.sin(pitch); B=np.array([[c,0,q],[0,1,0],[-q,0,c]]); c,q=math.cos(yaw),math.sin(yaw); D=np.array([[c,-q,0],[q,c,0],[0,0,1]]); return (P*s)@(D@B@A).T+np.array(at)
def stem(H,pts,r0,r1,col,n=6):
    P=np.array(pts,float); k=len(P); t=np.gradient(P,axis=0); t/=np.linalg.norm(t,axis=1)[:,None]+1e-9; u=np.cross(t,[0,0,1.001]); u/=np.linalg.norm(u,axis=1)[:,None]+1e-9; v=np.cross(u,t); a=np.arange(n)/n*2*np.pi; R=np.linspace(r0,r1,k)[:,None,None]; Q=(P[:,None]+R*(u[:,None]*np.cos(a)[None,:,None]+v[:,None]*np.sin(a)[None,:,None])).reshape(-1,3); F=[[i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j] for i in range(k-1) for j in range(n)]; H.add(Q,F,rgb(col) if isinstance(col,str) else col,False)
# ---------------------------------------------------------------- tiles
def tile_grass():
    L=2.; r=np.random.default_rng(3); H=Heap(L); h=.020*noise(512,2,20,1,p=1.2)+.004*noise(512,20,200,2); c=rgb('#4a3b28')*(1+.10*noise(512,3,60,4))[...,None]+.02*noise(512,60,250,5)[...,None]; H.grid(512,h,c); f=field(h,L); G=[rgb(x) for x in ('#5f7a2c','#6f8a34','#4f6c26','#7d9440','#88994a')]; dry=[rgb('#a99a5e'),rgb('#8f8049')]
    stones(H,r,70,(.006,.022),[rgb('#8a8375'),rgb('#6f685c')],.5,high=f); blades(H,r,5200,(.05,.13),.0052,dry,(1.0,1.5),4,.003,f,.3); blades(H,r,22000,(.05,.12),.0058,G,(.35,1.15),4,.004,f,.9); blades(H,r,5000,(.03,.07),.010,[rgb('#6a8a3a'),rgb('#587a30')],(.6,1.2),4,.006,f,.7)
    for i in range(230):       # clover
        x,y=r.random(2)*L; a=r.random()*6.28; s=.008+.008*r.random(); g=rgb('#5c8238')*(.85+.4*r.random()); z=float(f(x,y))+.03+.02*r.random()
        for k in range(3): P,F,q=leaf(1.4,1.3,5,0,.1,.12,.7); H.add(turn(P,a+k*2.09,.1,0,(x,y,z),s),F,g*q[:,None])
    photo('grass',H,1024,.07,.85,.8)
def tile_soil():
    L=2.; r=np.random.default_rng(7); H=Heap(L); h=.022*noise(512,2,24,11,p=1.1)+.006*noise(512,24,240,12,p=.3); c=rgb('#6b5238')*(1+.13*noise(512,2,40,13))[...,None]+.035*noise(512,40,250,14)[...,None]; H.grid(512,h,c); f=field(h,L)
    stones(H,r,2600,(.003,.012),[rgb('#7d6a50'),rgb('#5c4731'),rgb('#90806a')],.35,high=f,k=1); stones(H,r,150,(.012,.040),[rgb('#8d8575'),rgb('#a0957f'),rgb('#746b5c')],.45,high=f)
    for i in range(420):       # fallen leaves
        x,y=r.random(2)*L; P,F,q=leaf(1,.5+.2*r.random(),6,int(r.integers(0,2))*3,.3-.6*r.random(),.3*r.random(),1.); g=[rgb('#8a6236'),rgb('#6b4526'),rgb('#a37a42'),rgb('#7a6a3a')][r.integers(0,4)]*(.7+.5*r.random()); H.add(turn(P,r.random()*6.28,(r.random()-.5)*.5,(r.random()-.5)*.6,(x,y,float(f(x,y))+.008),.03+.045*r.random()),F,g*q[:,None])
    for i in range(260): x,y=r.random(2)*L; a=r.random()*6.28; l=.03+.12*r.random(); z=float(f(x,y))+.006; stem_=np.array([[x,y,z],[x+math.cos(a)*l/2,y+math.sin(a)*l/2,z+.004],[x+math.cos(a+.3)*l,y+math.sin(a+.3)*l,z]]); stem(H,stem_,.0016,.0008,rgb('#5a4430')*(.7+.7*r.random()),5)
    blades(H,r,900,(.04,.10),.0045,[rgb('#7d8a42'),rgb('#94884e')],(.6,1.3),4,.003,f,.6); photo('soil',H,1024,.06,1.,.9)
def tile_rock():
    L=4.; n=1024; h=np.zeros((n,n)); a=.5*noise(n,1,6,21,1,.55,1.2)
    F1,F2,I=cells(n,34,5,1.,1.7); e=np.clip((F2-F1)*7,0,1); tone=np.random.default_rng(2).normal(0,1,34)[I]; F3,F4,J=cells(n,240,6,1.,1.5); e2=np.clip((F4-F3)*14,0,1); h=.16*e**.6+.05*e2**.7+.05*tone+.07*a+.018*noise(n,8,60,23,p=.8)+.006*noise(n,60,400,24)
    c=rgb('#837b6c')*(1+.10*tone[...,None]*.6+.10*noise(n,2,14,25)[...,None]+.07*noise(n,40,300,26)[...,None]); c=c*(1-.55*(1-e)[...,None]**3)*(1-.25*(1-e2)[...,None]**3); moss=np.clip(noise(n,2,20,27)*.6+.7*(h-h.mean())/h.std()*.3-.55,0,1)[...,None]; c=c*(1-.6*moss)+rgb('#5e6a34')*.6*moss; lich=np.clip(noise(n,4,60,28,p=1.)-1.5,0,1)[...,None]; c=c*(1-.7*lich)+rgb('#b7b49a')*.7*lich; paint('rock',c,h,38)
def tile_sand():
    L=2.; r=np.random.default_rng(9); H=Heap(L); h=.012*noise(512,1,9,31,1,.35,1.2)+.0035*noise(512,20,120,32,.5,1.6,.4); c=rgb('#a58f69')*(1+.05*noise(512,2,30,33))[...,None]+.03*noise(512,90,255,34)[...,None]; H.grid(512,h,c); f=field(h,L); stones(H,r,1500,(.003,.010),[rgb('#8d7b5e'),rgb('#c9bb99'),rgb('#6e6456')],.45,high=f,k=1); stones(H,r,330,(.012,.045),[rgb('#8b8378'),rgb('#a79c88'),rgb('#6d6963'),rgb('#9c8468')],.4,.55,high=f,rough=.08); photo('sand',H,1024,.06,1.,1.)
def tile_gravel():
    L=1.5; r=np.random.default_rng(10); H=Heap(L); h=.006*noise(256,2,20,41); c=rgb('#6f6455')*(1+.1*noise(256,2,60,42))[...,None]; H.grid(256,h,c); K=[rgb(x) for x in ('#9a9184','#857c6f','#aaa294','#716a60','#97876f','#8a8a86')]; stones(H,r,9000,(.004,.010),K,.2,k=1); stones(H,r,3300,(.009,.021),K,.15,rough=.24); stones(H,r,220,(.02,.034),K,.2,rough=.22); photo('gravel',H,1024,.035,1.1,1.)
def tile_asphalt():
    L=2.; r=np.random.default_rng(11); H=Heap(L); h=.0012*noise(1024,3,30,51)+.0011*noise(1024,60,400,52); c=rgb('#262826')*(1+.05*noise(1024,2,30,53))[...,None]; H.grid(1024,h,c); K=[rgb(x) for x in ('#3a3c3a','#343634','#40423e','#2f312f','#383a39','#44453f')]; stones(H,r,46000,(.0022,.0050),K,.62,.8,k=1,rough=.24); stones(H,r,9000,(.0045,.0075),K,.70,.8,k=1,rough=.24); stones(H,r,700,(.0022,.0040),[rgb(x) for x in ('#77766e','#66665f','#8a877c')],.6,.8,k=1,rough=.2); photo('asphalt',H,1024,.010,.7,.9)
def tile_thatch():
    L=1.5; r=np.random.default_rng(12); H=Heap(L); H.grid(64,np.zeros((64,64)),np.ones((64,64,3))*rgb('#3f321e')); n=9000; K=[rgb(x) for x in ('#b39a63','#9b8350','#c2ab74','#86703f','#a68f5c')]
    x,y=r.random(n)*L,np.sort(r.random(n))*L; row=np.floor(y/.25)*.25; l=.24+.22*r.random(n); a=-np.pi/2+(r.random(n)-.5)*.22; w=.0042; z0=.012+.03*r.random(n); d=np.stack([np.cos(a),np.sin(a)],1); s=np.stack([-d[:,1],d[:,0]],1); A0=np.stack([x,y],1); B0=A0+d*l[:,None]; P=np.stack([np.c_[A0-s*w,z0-.012],np.c_[A0+s*w,z0-.012],np.c_[B0+s*w,z0+.022],np.c_[B0-s*w,z0+.022]],1).reshape(-1,3); H.add(P,np.arange(4*n).reshape(-1,4),(np.array(K)[r.integers(0,5,n)]*(.7+.5*r.random((n,1))))[:,None,:].repeat(4,1).reshape(-1,3)); photo('thatch',H,1024,.03,1.,1.,False)
def tile_flat():
    n=1024; y,x=np.mgrid[0:n,0:n]
    # bare wood, grain along u: grey-white so that it can be tinted
    g=np.sin((y/n*2*np.pi*11)+2.4*noise(n,1,6,61,1,.55,1.)+.9*noise(n,2,14,62,1,.2,.8)); g=.6*g+.4*np.sin((y/n*2*np.pi*29)+3.1*noise(n,1,6,61,1,.55,1.)+1.2*noise(n,3,20,65,1,.15,.8)); fine=noise(n,10,500,63,1,.030,.25); knots=np.zeros((n,n)); rr=np.random.default_rng(4)
    for i in range(6): px,py=rr.random(2)*n; dx=(x-px+n/2)%n-n/2; dy=(y-py+n/2)%n-n/2; d=np.hypot(dx/1.9,dy); knots+=np.exp(-(d/9)**2)*.8+.35*np.exp(-((d-15)/3.5)**2)
    c=np.ones((n,n,3))*rgb('#cfc6b6')*(1+.050*g+.070*fine)[...,None]; c=c*(1-.55*np.clip(knots,0,1)[...,None]*np.array([.8,1,1.1])); crack=np.clip(noise(n,30,400,64,1,.018,.2)-2.2,0,1); c=c*(1-.6*crack[...,None]); paint('wood',c,.5*g+1.5*fine-5*crack-2*knots,.16)
    # paint on boards, a little worn
    p=noise(n,1,6,65,1,.4); f=noise(n,20,300,66,1,.05,.3); chip=np.clip(noise(n,8,120,67,1,.25)*.75+noise(n,1,4,68)*.35-1.95,0,1)*4; chip=np.clip(chip,0,1); c=np.ones((n,n,3))*rgb('#e6e4df')*(1+.02*p+.022*f)[...,None]; c=c*(1-chip[...,None])+rgb('#8f8069')*(1+.10*fine)[...,None]*chip[...,None]; paint('paint',c,.7*f-2.2*chip,.12)
    # concrete
    h=noise(n,1,12,71); q=noise(n,30,500,72,p=.3); F1,F2,I=cells(n,9,4); e=F2-F1+.006*noise(n,4,60,73); crack=0*e; pits=np.clip(noise(n,40,200,75)-2.2,0,1); c=np.ones((n,n,3))*rgb('#bab6ac')*(1+.045*h+.05*q)[...,None]*(1-.55*crack-.3*pits)[...,None]; paint('concrete',c,.8*q-6*crack-4*pits,.12)
    # plaster
    h=noise(n,14,120,76,p=.6); q=noise(n,120,500,77,p=.2); c=np.ones((n,n,3))*rgb('#dcd8cd')*(1+.022*noise(n,1,8,78)+.02*h+.02*q)[...,None]; paint('plaster',c,1.6*h+.8*q,.13)
    # bricks
    rows=16; hh=n//rows; w=n//5; k=5; Y=y//hh; sx=(x+(Y%2)*(n//10))%n; X=np.minimum(sx//(n/5),4).astype(int); fx=sx%(n/5); fy=y%hh; e=np.minimum(np.minimum(fx,n/5-fx),np.minimum(fy,hh-fy))+1.3*noise(n,20,160,81); g=np.clip((5.2-e)/3,0,1); r=np.random.default_rng(3); tone=r.normal(0,1,(rows,5))[Y,X]; hue=r.normal(0,1,(rows,5))[Y,X]; c=np.ones((n,n,3))*rgb('#a5644c')*(1+.12*tone+.06*noise(n,10,300,82))[...,None]+.028*hue[...,None]*np.array([1,-.2,-.6]); soot=np.clip(noise(n,2,20,83)-1.1,0,1)[...,None]; c=c*(1-.25*soot); c=c*(1-g[...,None])+rgb('#b4aa99')*(1+.06*noise(n,60,400,84))[...,None]*g[...,None]; paint('brick',c,6*(1-g)+.9*noise(n,20,300,85)+.8*tone,.22)
    # metal: brushed, with a little dirt
    h=noise(n,1,500,91,1,.03,.15); s=noise(n,1,5,92); sc=np.clip(noise(n,30,500,93,1,.04)-2.7,0,1)+np.clip(noise(n,30,500,94,.05,1)-2.7,0,1); c=np.ones((n,n,3))*rgb('#d6d8da')*(1+.022*h+.018*s+.10*sc)[...,None]; paint('metal',c,.4*h-1.2*sc,.05)
    # rust
    a=np.clip(noise(n,2,40,95)*.5+.5,0,1)[...,None]; c=rgb('#7a4326')*(1-a)+rgb('#a9683a')*a+.06*noise(n,40,400,96)[...,None]*np.array([1,.7,.4]); dark=np.clip(noise(n,4,60,97)-.9,0,1)[...,None]; c=c*(1-.55*dark); paint('rust',c,1.3*noise(n,30,300,98)-2*dark[...,0],.14)
    # panels of later times: 4 m, seams and small covers
    c=np.ones((n,n,3))*rgb('#dfe3e8')*(1+.012*noise(n,2,30,101)+.012*noise(n,60,400,102))[...,None]; H=np.zeros((n,n)); r=np.random.default_rng(6); cuts=[[0,0,512,340],[512,0,512,170],[512,170,256,170],[768,170,256,170],[0,340,256,342],[256,340,512,171],[256,511,512,171],[768,340,256,342],[0,682,340,342],[340,682,342,342],[682,682,342,171],[682,853,342,171]]
    for (X0,Y0,w,h) in cuts:
        dx=np.minimum(x-X0,X0+w-1-x); dy=np.minimum(y-Y0,Y0+h-1-y); m=(dx>=0)&(dy>=0); d=np.minimum(dx,dy); t=1+.035*r.normal(); c[m]*=t; H[m]=np.clip(d[m]/4,0,1)*4; c[m]*=(1-.42*np.clip(1-d[m]/2.6,0,1))[:,None]
        for u,v in ((14,14),(w-15,14),(14,h-15),(w-15,h-15)): q=np.hypot(x-X0-u,y-Y0-v); H-=1.6*np.clip(1-(q/5)**2,0,1); c*=(1-.28*np.clip(1-(q/5)**4,0,1))[...,None]
    paint('panel',c,H,.35)
    # paving stones: 2 m
    k=4; s=n//k; F=np.minimum(np.minimum(x%s,s-1-x%s),np.minimum(y%s,s-1-y%s))+1.5*noise(n,20,120,111); g=np.clip((6-F)/4,0,1); tone=np.random.default_rng(9).normal(0,1,(k,k))[y//s,x//s]; q=noise(n,40,500,112,p=.2); c=np.ones((n,n,3))*rgb('#a9a498')*(1+.05*tone+.05*q+.035*noise(n,1,10,113))[...,None]; c=c*(1-g[...,None])+rgb('#6a6353')*g[...,None]; paint('paving',c,5*(1-g)+.7*q,.2)
def tile_bark():
    for name,seed,col,m,sx,sy,deep in (('bark',5,'#7d6b58',300,1.,3.6,1.),('bark_pine',8,'#96705a',110,1.,1.9,1.25),('bark_birch',9,'#d9d4c8',0,1,1,0)):
        n=1024
        if m:
            F1,F2,I=cells(n,m,seed,sx,sy); e=np.clip((F2-F1)*(13 if name=='bark' else 8),0,1); w=np.random.default_rng(seed).normal(0,1,m)[I]; h=e**.55+.10*w+.10*noise(n,10,200,seed+100,.25,1,.4)+.05*noise(n,100,500,seed+101); c=rgb(col)*(1+.10*w[...,None]+.10*noise(n,10,300,seed+102,.3,1,.4)[...,None]); c=c*(.34+.66*e**.7)[...,None]; moss=np.clip(noise(n,2,10,seed+103)-.9,0,1)[...,None]*.5; c=c*(1-moss)+rgb('#66703c')*moss; paint(name,c,h,9*deep)
        else:
            c=np.ones((n,n,3))*rgb(col)*(1+.03*noise(n,2,30,121)+.02*noise(n,40,400,122,.1,1))[...,None]; l=np.clip(noise(n,8,220,123,.05,1.,.25)-1.65,0,1)*2.4; big=np.clip(noise(n,2,16,124,.35,1.)-1.9,0,1)*2.5; d=np.clip(l+big,0,1)[...,None]; c=c*(1-d)+rgb('#3a332c')*d; paint(name,c,.8*noise(n,20,200,125,.1,1)-3*d[...,0],.14)
# ---------------------------------------------------------------- leaves: 16 pictures of 512 on one sheet, twig coming from the lower edge
def sheet():
    r=np.random.default_rng(21); N=512; H=Heap(4.); GREEN=['#56702a','#647f30','#4a6424','#718a3a','#5c7a2e']
    def cell(i): return (i%4),(3-i//4)
    def put(i,P,F,C): H.add(np.asarray(P)+np.array([*cell(i),0.]),F,C,False)
    class At:       # draws into a cell
        size=1.
        def __init__(s,i): s.i=i
        def add(s,P,F,C,wrap=False): put(s.i,P,F,C)
    def twig(i,n,lf,cols,spread,size,curve=.1,side=.33,start=.16,woody='#5b4a35',droop=.2,count=1):
        c=At(i); path=np.array([[.5+curve*math.sin(t*2.2),.02+.86*t,.02+.03*math.sin(3*t)] for t in np.linspace(0,1,14)]); stem(c,path,.009,.003,rgb(woody))
        tw=[(path,1.)]
        for k in range(int(5*count)):
            t=.12+.13*k; b=path[int(t*13)]; s=1 if k%2 else -1; a=math.pi/2-s*(.75+.3*r.random()); l=side*(1.05-.55*t)*(.8+.4*r.random()); q=np.array([b+np.array([math.cos(a-s*.35*u)*l*u,math.sin(a-s*.35*u+.2*u)*l*u,.02*u]) for u in np.linspace(0,1,8)]); stem(c,q,.005,.002,rgb(woody)); tw.append((q,.85))
        for q,k in tw:
            m=int(n*k*(1 if q is path else .55))
            for j in range(m):
                t=start+(1-start)*(j+.5*r.random())/m; b=q[min(len(q)-1,int(t*(len(q)-1)))]; d=q[min(len(q)-1,int(t*(len(q)-1))+1)]-q[max(0,int(t*(len(q)-1))-1)]; a=math.atan2(d[1],d[0]); s=1 if j%2 else -1; P,F,sh=lf(); g=rgb(cols[r.integers(0,len(cols))])*(.72+.5*r.random()); yaw=a+s*(spread*(.7+.6*r.random()))*(1-.6*(t>.95)); put(i,turn(P,yaw,droop*(r.random()-.3),(r.random()-.5)*1.1,b+np.array([0,0,.03+.10*r.random()]),size*(.7+.5*r.random())),F,g*sh[:,None])
    oak=lambda:leaf(1,.52,14,3,.30*(r.random()-.2),.22,.8); ovate=lambda:leaf(1,.62,8,0,.3*(r.random()-.2),.2,1.); slim=lambda:leaf(1,.36,8,0,.35*(r.random()-.2),.2,1.)
    twig(0,22,oak,GREEN,.9,.185,.10); twig(1,24,oak,GREEN,.95,.170,-.12,.36); twig(2,30,ovate,['#647f30','#718a3a','#7f9640','#5c7a2e'],.95,.125,.08); twig(3,40,ovate,GREEN,1.,.135,-.06,.40)
    def needles(i,rows,l,cols,flat=.6,dens=60,curve=.05,sides=5):
        c=At(i); path=np.array([[.5+curve*math.sin(t*2.5),.02+.90*t,.03] for t in np.linspace(0,1,16)]); B=[(path,1.)]
        for k in range(sides):
            t=.10+.72*k/sides
            for s in (-1,1): b=path[int(t*15)]; a=math.pi/2-s*(.85+.15*r.random()); L=.44*(1-.80*t)*(.85+.3*r.random()); B.append((np.array([b+np.array([math.cos(a+s*.25*u)*L*u,math.sin(a+s*.25*u)*L*u,0]) for u in np.linspace(0,1,10)]),.8))
        for q,k in B:
            stem(c,q,.006*k,.002,rgb('#6b5138')); ln=np.linalg.norm(np.diff(q,axis=0),axis=1).sum(); m=int(ln*dens*rows); t=r.random(m); f=t*(len(q)-1); a0=np.minimum(f.astype(int),len(q)-2); b=q[a0]+(q[a0+1]-q[a0])*(f-a0)[:,None]; d=q[a0+1]-q[a0]; a=np.arctan2(d[:,1],d[:,0]); s=np.where(r.random(m)<.5,-1,1); yaw=a+s*(.35+flat*r.random(m)); LL=l*(.7+.5*r.random(m))*(1-.35*t); z=.02+.05*r.random(m); w=.0026; e=np.stack([np.cos(yaw),np.sin(yaw)],1); p=np.stack([-e[:,1],e[:,0]],1); tip=b[:,:2]+e*LL[:,None]; mid=b[:,:2]+e*LL[:,None]*.6; P=np.stack([np.c_[b[:,:2]-p*w,z],np.c_[b[:,:2]+p*w,z],np.c_[mid+p*w,z+.012],np.c_[tip,z],np.c_[mid-p*w,z+.012]],1).reshape(-1,3); g=np.array([rgb(x) for x in cols])[r.integers(0,len(cols),m)]*(.65+.6*r.random((m,1))); K=np.arange(m)[:,None]*5; put(i,P,np.concatenate([K+np.array([0,1,2,4]),K+np.array([4,2,3,3])]),g[:,None,:].repeat(5,1).reshape(-1,3))
    PINE=['#3f5a2c','#4a6733','#37502a','#577239']; needles(4,16,.085,PINE); needles(5,16,.10,PINE,.8,60,-.08,6); needles(6,22,.050,['#3a5434','#2f482c','#45603a'],.7,70,.03,7)
    twig(7,0,ovate,GREEN,1,.1,.1,.42,woody='#7d6f60',count=1.6)
    # fern
    for k in range(-1,2):
        q=np.array([[.5+.26*k*t**1.2,.02+(.92-.20*abs(k))*t,.05-.05*t*abs(k)] for t in np.linspace(0,1,34)]); c=At(8); stem(c,q,.005,.001,rgb('#7a8040'))
        for j in range(3,33):
            t=j/33; L=.20*math.sin(math.pi*(t*.86+.13))**.8*(1 if not k else .8)
            for s in (-1,1): P,F,sh=leaf(1,.23,8,4,.2,.15,.8); d=q[j]-q[j-1]; put(8,turn(P,math.atan2(d[1],d[0])+s*1.2,.05,0,q[j]+np.array([0,0,.01*(k+1)]),L),F,rgb(['#5d7c30','#6b8a38','#527029'][j%3])*(.8+.3*r.random())*sh[:,None])
    def tuft(i,n,l,w,cols,fan=.55,seeds=0):
        for j in range(n):
            x=.5+(r.random()-.5)*.36; L=l*(.45+.55*r.random()); b=(x-.5)*1.4+(r.random()-.5)*fan; t=np.linspace(0,1,9); px=x+b*t**1.7*L*.7; py=.01+L*(t-.16*abs(b)*t**2); hw=w*(1-t**2)*.5*(.7+.6*r.random())+.0006; z=.01+.08*r.random(); P=np.concatenate([np.stack([px-hw,py,0*t+z],1),np.stack([px,py,0*t+z+hw*.6],1),np.stack([px+hw,py,0*t+z],1)]); k=np.arange(8); F=np.concatenate([np.stack([k,k+9,k+10,k+1],1),np.stack([k+9,k+18,k+19,k+10],1)]); g=rgb(cols[r.integers(0,len(cols))])*(.72+.5*r.random()); put(i,P,F,(g*(.55+.6*t)[:,None])[None].repeat(3,0).reshape(-1,3))
            if j<seeds:
                for m in range(26): u=1-.013*m; e=np.array([np.interp(u,t,px),np.interp(u,t,py),.10]); P,F,sh=leaf(1,.34,3,0,0,.2); put(i,turn(P,math.pi/2+(.5 if m%2 else -.5),0,0,e,.034),F,rgb('#b9a566')*(.8+.4*r.random())*sh[:,None])
    tuft(9,70,.94,.020,['#6f8a34','#5f7a2c','#7d9440','#93a052']); tuft(10,46,.95,.014,['#8f9450','#7d8a42','#a69a5a'],.5,13)
    tuft(11,26,.97,.026,['#6a7f38','#7d8b48','#5e7434'],.22)
    for j in range(5): x=.36+.07*j; h=.72+.2*r.random(); stem(At(11),[[x,.0,.12],[x+.01,h,.12]],.004,.003,rgb('#8a8a4c')); stem(At(11),[[x+.01,h-.13,.13],[x+.011,h-.065,.13],[x+.012,h,.13]],.013,.012,rgb('#5b3d22'),8)
    def flowers(i,n,petal,mid,np_,s,pw):
        tuft(i,34,.55,.016,['#5f7a2c','#6f8a34','#4f6c26'],.9)
        for j in range(n):
            x=.16+.68*r.random(); h=.45+.48*r.random(); stem(At(i),[[.5+(x-.5)*.4,.02,.1],[.5+(x-.5)*.8,h*.6,.11],[x,h,.12]],.004,.003,rgb('#6b8038')); a0=r.random()*6
            for k in range(np_): P,F,sh=leaf(1,pw,5,0,-.1,.1,.7); put(i,turn(P,a0+k*6.283/np_,-.12,0,(x,h,.14),s),F,rgb(petal)*(.86+.2*r.random())*sh[:,None])
            B,F=ball(1); put(i,B*np.array([s*.34,s*.34,s*.2])+np.array([x,h,.15]),F,rgb(mid))
    flowers(12,11,'#f1efe6','#e0a92a',13,.052,.30); flowers(13,10,'#8d62b8','#e8c34a',6,.058,.62)
    twig(14,34,slim,['#54702c','#62802f','#4a6628','#768c3e'],.8,.15,.1,.42); 
    for j in range(15): a=j*2.4; P,F,sh=leaf(1,.42,10,2,.35,.25,.8); put(15,turn(P,a,-.1,0,(.5,.5,.03+.012*j),.46-.016*j),F,rgb(['#5e7a34','#6d8a3c','#527030'][j%3])*(.85+.3*r.random())*sh[:,None])
    o=H.build(); c=shoot(o,4*N,4*N,2,2,4,shader('c','colour',.10,.9),48); m=shoot(o,4*N,4*N,2,2,4,shader('n','normal'),24); al=c[...,3]; col=srgb(c[...,:3]/np.maximum(al,1e-3)[...,None]); nn=m[...,:3]/np.maximum(m[...,3],1e-3)[...,None]*2-1; ok=al>.5
    # colour runs on past the edge of each leaf
    col=np.where(ok[...,None],col,0); w=ok.astype(np.float32); nn=np.where(ok[...,None],nn,0); acc=col.copy(); an=nn.copy(); ww=w.copy()
    for k in range(9):
        d=2**k; bc=acc.copy(); bn=an.copy(); bw=ww.copy()
        for ax in (0,1):
            for sg in (-1,1): bc+=np.roll(acc,sg*d,ax); bn+=np.roll(an,sg*d,ax); bw+=np.roll(ww,sg*d,ax)
        fill=ww<1e-6; q=np.maximum(bw,1e-6)[...,None]; hit=fill&(bw>1e-6); acc=np.where(hit[...,None],bc/q,acc); an=np.where(hit[...,None],bn/q,an); ww=np.where(hit,1.,ww)
    rest=ww<1e-6; acc[rest]=rgb('#5c7434'); an[rest]=(0,0,1); an[...,2]=np.maximum(an[...,2],.25); an/=np.linalg.norm(an,axis=2)[...,None]+1e-9
    save('leaves',acc,90); save('leaves_n',an*.5+.5,86); save('leaves_a',al,86); print('TEX %5.1f'%(time.time()-T0),'leaves',flush=True); bpy.data.objects.remove(o)
for f in (tile_grass,tile_soil,tile_rock,tile_sand,tile_gravel,tile_asphalt,tile_thatch,tile_flat,tile_bark,sheet):
    if not WANT or f.__name__.replace('tile_','') in WANT: f()
t=os.path.join(OUT,'_t.png'); os.path.exists(t) and os.remove(t); print('DONE %.1f'%(time.time()-T0))
