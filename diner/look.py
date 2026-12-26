"""Surfaces and objects of the diner: tiled textures made from noise, printed pictures, materials, and meshes with real-world texture sizes."""
import bpy,sys,os,json,math,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(HERE,'..','car'))
from geo import *
_turned=revolve
def revolve(prof,n,m,axis='x',close=False): return _turned(prof,n,m,axis,close).flip()      # outside faces out when the profile runs from the bottom up
RECT=json.load(open(os.path.join(HERE,'prints.json')))
srgb=lambda c:np.where(c<=.0031308,12.92*c,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
def noise(n,lo,hi,seed,fx=1.,fy=1.,p=.5):
    r=np.random.default_rng(seed); f=np.fft.fftfreq(n)*n; X,Y=np.meshgrid(f*fx,f*fy); R=np.hypot(X,Y); k=(R>=lo)&(R<=hi); a=np.fft.ifft2(np.fft.fft2(r.standard_normal((n,n)))*k/np.maximum(R,1)**p).real; return (a-a.mean())/a.std()
def cells(n,m,seed):
    r=np.random.default_rng(seed); P=r.random((m,2))*n; y,x=np.mgrid[0:n,0:n]; a=np.full((n,n),1e9); b=a.copy()
    for p in P:
        dx=np.abs(x-p[0]); dy=np.abs(y-p[1]); d=np.hypot(np.minimum(dx,n-dx),np.minimum(dy,n-dy)); b=np.minimum(b,np.maximum(a,d)); a=np.minimum(a,d)
    return b-a
def image(name,a,data=False):
    h,w=a.shape[:2]; i=bpy.data.images.new(name,w,h,alpha=False,is_data=data); q=np.ones((h,w,4),np.float32); q[...,:3]=np.clip(a if a.ndim==3 else a[...,None],0,1); i.pixels.foreach_set(q.ravel()); i.pack(); return i
def normal(name,h,s):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*s; n=np.stack([-gx,-gy,np.ones_like(h)],2); n/=np.linalg.norm(n,axis=2)[...,None]; return image(name,n*.5+.5,True)
def orm(name,rough,metal=0): r=np.clip(rough,.03,1); return image(name,np.stack([np.ones_like(r),r,np.ones_like(r)*metal],2),True)
def hexc(h): c=np.array([int(h[i:i+2],16)/255 for i in (1,3,5)]); return c      # stays in sRGB, for painting pictures
def lin(h): c=hexc(h); return tuple(np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4))
# ---- each: metres per repeat, and (colour, rough+metal, relief) pictures
SIZE={'floor':2.44,'tile':.61,'formica':.50,'vinyl':.16,'brushed':.60,'quilt':.40,'enamel':.9,'concrete':2.,'brick':.8,'crust':.12,'bread':.10,'meat':.09,'panel':1.2,'flute':.24}
_c={}
CACHE=os.environ.get('TEXCACHE')
def tex(kind):
    if kind in _c: return _c[kind]
    f=CACHE and os.path.join(CACHE,kind+'.blend')
    if f and os.path.exists(f):
        with bpy.data.libraries.load(f) as (a,b): b.images=list(a.images)
        d={i.name:i for i in b.images}; k=json.load(open(f+'.json')); _c[kind]=tuple(d[n] if n else None for n in k); return _c[kind]
    q=_tex(kind)
    if f: bpy.data.libraries.write(f,{i for i in q if i},fake_user=True); json.dump([i.name if i else None for i in q],open(f+'.json','w'))
    return q
def _tex(kind):
    n=1024; y,x=np.mgrid[0:n,0:n]; col=rm=nr=None
    if kind=='floor':
        n=2048; y,x=np.mgrid[0:n,0:n]; k=8; t=n//k; X,Y=x//t,y//t; fx=(x%t)/t; fy=(y%t)/t; edge=np.minimum(np.minimum(fx,1-fx),np.minimum(fy,1-fy))*t; r=np.random.default_rng(5); tone=r.normal(0,1,(k,k))[Y,X]
        dark=((X+Y)%2)==0; marble=noise(n,6,60,1); fine=noise(n,60,600,2); vein=np.clip(1-np.abs(noise(n,4,40,3))*3.2,0,1)**2; wear=noise(n,2,9,4); spots=np.clip(noise(n,1,5,9)*.5+.5,0,1)
        a=hexc('#24211f'); b=hexc('#e2d8c0'); c=np.where(dark[...,None],a,b)+(.010*tone+.016*marble+.012*fine)[...,None]+np.where(dark[...,None],.10,-.10)*vein[...,None]*np.array([1,.97,.9])
        scuff=np.clip(noise(n,30,400,6,1,.12)-2.1,0,1)*np.clip(noise(n,2,14,7),0,1); c=c+np.where(dark[...,None],.10,-.16)*np.clip(scuff,0,1)[...,None]; line=np.clip(1-edge/2.2,0,1); c=c*(1-.62*line[...,None])*(1-.045*spots[...,None])
        rough=.20+.035*wear+.022*fine+.30*np.clip(scuff,0,1)+.35*line+.05*spots; col=image('floor colour',c); rm=orm('floor shine',rough); nr=normal('floor relief',-2.6*line+.12*noise(n,3,20,8)+.03*fine,.55)
    elif kind=='tile':                          # wall tiles, 15 x 7.6 cm, laid like bricks
        rows=8; h=n//rows; w=n//4; Y=y//h; sx=(x+(Y%2)*w//2)%n; X=sx//w; fx=sx%w; fy=y%h; e=np.minimum(np.minimum(fx,w-fx),np.minimum(fy,h-fy)).astype(float); g=np.clip((5-e)/2,0,1); bev=np.clip((e-4)/9,0,1); r=np.random.default_rng(8); tone=r.normal(0,1,(rows,4))[Y,X]; tx=r.normal(0,1,(rows,4))[Y,X]; ty=r.normal(0,1,(rows,4))[Y,X]
        base=hexc('#e9efe8')+(.012*tone+.006*noise(n,2,30,3))[...,None]; c=base*(1-g[...,None])+(hexc('#a9a69b')+.03*noise(n,40,300,2)[...,None])*g[...,None]; col=image('tile colour',c); rm=orm('tile shine',.09+.70*g+.01*noise(n,3,20,5)); H=6*np.sin(bev*np.pi/2)+.022*(tx*(fx-w/2)+ty*(fy-h/2))+.35*noise(n,2,14,6); nr=normal('tile relief',H,.30)
    elif kind=='formica':                       # boomerangs on pale aqua
        c=np.ones((n,n,3))*hexc('#cfe0da')+.010*noise(n,60,400,1)[...,None]; r=np.random.default_rng(12); S=[]
        for i in range(400):
            p=r.random(2)*n
            if all(np.hypot(*(np.minimum(abs(p-q),n-abs(p-q))))>104 for q,_ in S): S.append((p,r.random()*6.283))
        for i,(p,a) in enumerate(S):
            dx=(x-p[0]+n/2)%n-n/2; dy=(y-p[1]+n/2)%n-n/2; u=dx*math.cos(a)+dy*math.sin(a); v=-dx*math.sin(a)+dy*math.cos(a); L=56; q=v-10*np.cos(np.clip(np.abs(u)/L,0,1)*np.pi)*2.0; wd=17*(1-(np.abs(u)/L)**2.4*.72); d=np.where(np.abs(u)<L,np.abs(q)-wd*.62,9.); m=np.clip(.5-d/1.6,0,1); ring=np.clip(.5-np.abs(d)/1.6+.4,0,1)*(np.abs(u)<L)
            k=[hexc('#3f8f8c'),hexc('#f7f3e6'),hexc('#33363a'),hexc('#d98f86')][i%4]; c=c*(1-m[...,None])+k*m[...,None] if i%4!=1 else c*(1-np.maximum(m,ring)[...,None])+k*np.maximum(m,ring)[...,None]
        scr=np.clip(noise(n,80,500,6,1,.05)-2.4,0,1)+np.clip(noise(n,80,500,7,.05,1)-2.4,0,1); col=image('counter colour',c); rm=orm('counter shine',.17+.02*noise(n,2,18,3)+.25*np.clip(scr,0,1)); nr=normal('counter relief',.10*noise(n,8,60,4)-.5*scr,.25)
    elif kind=='vinyl': n=512; g=np.clip(cells(n,1300,3)/6,0,1)**.6; rm=orm('vinyl shine',.34+.10*(1-g)+.03*noise(n,4,30,2)); nr=normal('vinyl grain',g+.08*noise(n,10,80,4),.42)
    elif kind=='brushed':
        n=512; h=noise(n,1,256,21,.03,1,.1); rm=orm('steel shine',.27+.035*h+.04*noise(n,1,6,4),1.); nr=normal('steel grain',h,.035)
    elif kind=='quilt':                         # pressed diamonds
        n=512; y,x=np.mgrid[0:n,0:n]; u=(x+y)/n*4%1; v=(x-y)/n*4%1; pil=(np.sin(np.pi*u)*np.sin(np.pi*v))**.55; rm=orm('quilt shine',.16+.10*(1-pil)+.02*noise(n,2,30,3),1.); nr=normal('quilt relief',30*pil,.16)
    elif kind=='flute':                         # rolled ribs, running along u
        n=512; y,x=np.mgrid[0:n,0:n]; v=(y/n*8)%1; rm=orm('flute shine',.20+.03*noise(n,1,200,5,.03,1),1.); nr=normal('flute relief',26*np.abs(np.sin(np.pi*v))**.7,.18)
    elif kind=='enamel': n=512; rm=orm('enamel shine',.16+.03*noise(n,1,14,3)); nr=normal('enamel relief',noise(n,1,14,5),.05)
    elif kind=='panel': n=512; rm=orm('panel shine',.38+.05*noise(n,1,14,3)); nr=normal('panel relief',noise(n,1,40,5),.05)
    elif kind=='concrete':
        c=hexc('#a7a398')+(.035*noise(n,1,12,1)+.03*noise(n,30,500,2))[...,None]; crack=np.clip(1-cells(n,7,4)/1.6,0,1)*np.clip(noise(n,1,6,8),0,1); c=c*(1-.5*crack[...,None]); col=image('concrete colour',c); rm=orm('concrete shine',.86+.05*noise(n,2,60,3)); nr=normal('concrete relief',.5*noise(n,30,400,5)-2*crack,.35)
    elif kind=='brick':
        rows=10; h=n/rows; w=n/4; Y=(y/h).astype(int); sx=(x+(Y%2)*w/2)%n; X=(sx/w).astype(int)%4; fx=sx%w; fy=y%h; e=np.minimum(np.minimum(fx,w-fx),np.minimum(fy,h-fy))+1.4*noise(n,20,120,4); g=np.clip((9-e)/4,0,1); r=np.random.default_rng(3); tone=r.normal(0,1,(rows,4))[Y,X]
        c=hexc('#7d4436')*(1+.13*tone+.07*noise(n,10,200,2))[...,None]; c=c*(1-g[...,None])+hexc('#a39a8a')*(1+.06*noise(n,40,300,6))[...,None]*g[...,None]; col=image('brick colour',c); rm=orm('brick shine',.88+0*g); nr=normal('brick relief',5*(1-g)+.8*noise(n,20,300,7),.35)
    elif kind=='crust': n=512; h=noise(n,2,90,3,p=.9); c=hexc('#c98a42')+(.075*h)[...,None]*np.array([1,.9,.6])+.03*noise(n,60,250,4)[...,None]; col=image('crust colour',c); rm=orm('crust shine',.55+.06*h); nr=normal('crust relief',2*h+.5*noise(n,30,200,6),.4)
    elif kind=='bread': n=512; h=noise(n,2,40,3,p=.9); c=hexc('#bd7434')+(.05*h)[...,None]*np.array([1,.9,.55]); col=image('bun colour',c); rm=orm('bun shine',.36+.05*h); nr=normal('bun relief',.8*h+.25*noise(n,40,200,6),.25)
    elif kind=='meat': n=512; h=noise(n,8,90,3,p=.6); c=hexc('#4a2a1b')+(.055*h)[...,None]*np.array([1,.75,.55]); col=image('meat colour',c); rm=orm('meat shine',.48-.09*h); nr=normal('meat relief',2.4*h,.45)
    _c[kind]=(col,rm,nr); return _c[kind]
_p=None
def prints():
    global _p
    if _p is None: _p=bpy.data.images.load(os.path.join(HERE,'prints.png')); _p.pack()
    return _p
#        colour, metal, rough, texture, (emission colour, strength), alpha
MATS={
 'floor':('#ffffff',0,.2,'floor'),'tile':('#ffffff',0,.1,'tile'),'formica':('#ffffff',0,.18,'formica'),'red':('#9c1118',0,.34,'vinyl'),'white':('#e9e1cd',0,.34,'vinyl'),'aqua':('#2f8f8c',0,.34,'vinyl'),
 'steel':('#c9cbcc',1,.27,'brushed'),'quilt':('#d6d8d9',1,.2,'quilt'),'flute':('#d3d5d7',1,.2,'flute'),'chrome':('#dcdedf',1,.06,None),'chromed':('#dcdedf',1,.06,None),
 'ered':('#a3141c',0,.16,'enamel'),'ecream':('#ece2c6',0,.18,'enamel'),'eaqua':('#4fa7a1',0,.16,'enamel'),'ceiling':('#efe8d6',0,.4,'panel'),'black':('#141414',0,.35,'enamel'),'rubber':('#17171a',0,.8,None),'dark':('#0b0b0c',0,.9,None),
 'china':('#f1ece0',0,.12,None),'chinared':('#a3141c',0,.12,None),'plasticred':('#b80f14',0,.25,None),'plasticyel':('#e2a410',0,.25,None),'salt':('#f4f2ec',0,.7,None),'pepper':('#3a3128',0,.8,None),'paper':('#f3efe6',0,.85,None),'straw':('#f2e9d8',0,.5,None),
 'concrete':('#ffffff',0,.9,'concrete'),'brick':('#ffffff',0,.9,'brick'),'wood':('#6a4020',0,.35,'panel'),'cork':('#b98f5e',0,.9,None),
 'iron':('#2b2a29',.6,.42,'brushed'),'print':('#ffffff',0,.35,'prints'),'printlit':('#ffffff',0,.35,'prints'),'printglow':('#ffffff',0,.4,'prints',('#ffffff',1.6)),
 'glass':('#dfeceb',0,.03,None,None,.10),'ware':('#eef5f4',0,.03,None,None,.16),'globe':('#fff3dc',0,.35,None,('#ffe0ae',5.)),'shade':('#fff0d6',0,.35,None,('#ffd9a0',6.)),'neonred':('#ff3a30',0,.4,None,('#ff2a1c',7.)),'neonaqua':('#5ff2ea',0,.4,None,('#2fe6dc',5.)),'heat':('#ff8a3a',0,.4,None,('#ff6a1a',7.)),'pilot':('#ff4a1a',0,.4,None,('#ff3a10',5.)),
 'bubble':('#ffb03a',0,.25,None,('#ff9a2a',2.6)),'plasticlit':('#ff5a3a',0,.25,None,('#ff4a24',2.0)),'greenlit':('#3fd07a',0,.25,None,('#2fd06a',1.6)),
 'bun':('#ffffff',0,.36,'bread'),'crumb':('#ecd9ac',0,.85,None),'patty':('#ffffff',0,.45,'meat'),'cheese':('#f0a21c',0,.38,None),'lettuce':('#5f9a2c',0,.45,None),'tomato':('#c42a1a',0,.18,None),'onion':('#efe6e2',0,.25,None),'fry':('#e3ab48',0,.5,None),'crust':('#ffffff',0,.55,'crust'),'apple':('#d9a24a',0,.25,None),'cola':('#2a0d06',0,.05,None),'coffee':('#1c0d06',0,.06,None),'pink':('#f0b3b4',0,.35,None),'cream':('#fbf6ea',0,.55,None),'cherry':('#a00a14',0,.10,None),'pickle':('#6d7f2a',0,.3,None),'greenb':('#3c9a4a',0,.2,None),'raw':('#b0524a',0,.4,'meat'),'record':('#0c0c0d',0,.22,None),
}
def material(n):
    if n in bpy.data.materials: return bpy.data.materials[n]
    c,metal,rough,t,*more=MATS[n.split('|')[0]]; em=more[0] if more else None; alpha=more[1] if len(more)>1 else 1
    m=bpy.data.materials.new(n); m.use_nodes=True; T=m.node_tree; b=next(x for x in T.nodes if x.type=='BSDF_PRINCIPLED'); I=b.inputs; k=lin(c); I['Base Color'].default_value=(*k,1); I['Metallic'].default_value=metal; I['Roughness'].default_value=rough; I['Alpha'].default_value=alpha
    if em: I['Emission Color'].default_value=(*lin(em[0]),1); I['Emission Strength'].default_value=em[1]
    if alpha<1: m.surface_render_method='BLENDED'
    if t:
        uv=T.nodes.new('ShaderNodeUVMap'); uv.uv_map='UV'
        def pic(im): q=T.nodes.new('ShaderNodeTexImage'); q.image=im; T.links.new(uv.outputs[0],q.inputs[0]); return q.outputs['Color']
        if t=='prints':
            o=pic(prints()); T.links.new(o,I['Base Color'])
            if em: T.links.new(o,I['Emission Color'])
        else:
            col,rm,nr=tex(t)
            if col: T.links.new(pic(col),I['Base Color'])
            if rm: s=T.nodes.new('ShaderNodeSeparateColor'); T.links.new(pic(rm),s.inputs[0]); T.links.new(s.outputs[1],I['Roughness']); T.links.new(s.outputs[2],I['Metallic'])
            if nr: q=T.nodes.new('ShaderNodeNormalMap'); q.uv_map='UV'; T.links.new(pic(nr),q.inputs['Color']); T.links.new(q.outputs[0],I['Normal'])
    m.diffuse_color=(*k,alpha); return m
PICS=[]        # flat pictures: they carry their own texture coordinates
def pic(name,o,r,u,mat='print',off=0.):
    """one of the prints on a flat rectangle: corner o, right r, up u"""
    X,Y,W,H=RECT[name]; o,r,u=(np.array(v,float) for v in (o,r,u)); q=Mesh(); q.add([o,o+r,o+r+u,o+u],[[0,1,2,3]],mat); e=.6; q.uv={0:[((X+e)/2048,1-(Y+H-e)/2048),((X+W-e)/2048,1-(Y+H-e)/2048),((X+W-e)/2048,1-(Y+e)/2048),((X+e)/2048,1-(Y+e)/2048)]}; return q
def disc(name,o,r,u,mat='print',n=40):
    """the round part of a print on a disc: centre, right and up as radii"""
    X,Y,W,H=RECT[name]; o,r,u=(np.array(v,float) for v in (o,r,u)); q=Mesh(); a=np.arange(n)/n*2*math.pi; q.add([o+r*math.cos(t)+u*math.sin(t) for t in a],[list(range(n))],mat); q.uv={0:[((X+W/2+W*.492*math.cos(t))/2048,1-(Y+H/2-H*.492*math.sin(t))/2048) for t in a]}; return q
class Pile:
    """collects meshes for one object, keeping the pictures' own texture coordinates"""
    def __init__(s): s.q=Mesh(); s.uv={}
    def __iadd__(s,o):
        for i in (o if isinstance(o,(list,tuple)) else [o]):
            if isinstance(i,Pile): k=len(s.q.F); s.uv.update({a+k:b for a,b in i.uv.items()}); s.q.merge(i.q)
            else: k=len(s.q.F); s.uv.update({a+k:b for a,b in getattr(i,'uv',{}).items()}); s.q.merge(i)
        return s
    def at(s,x=0,y=0,z=0,a=0,k=1.):
        R=rz(a); p=Pile(); p.q=s.q.moved(lambda A:(A*k)@R.T+V(x,y,z)); p.uv=dict(s.uv); return p
def obj(name,pile,angle=32,loc=None,weld=1e-5):
    q=pile.q; keep=[i for i,f in enumerate(q.F) if len(f)>2]; A=np.array(q.P); A=A if loc is None else A-np.array(loc); me=bpy.data.meshes.new(name); me.from_pydata(A.tolist(),[],[q.F[i] for i in keep]); M=[q.M[i] for i in keep]; names=sorted(set(M))
    for n in names: me.materials.append(material(n))
    ix={n:i for i,n in enumerate(names)}; me.polygons.foreach_set('material_index',[ix[m] for m in M]); me.update()
    nl=len(me.loops); vi=np.empty(nl,int); me.loops.foreach_get('vertex_index',vi); st=np.empty(len(keep),int); ct=st.copy(); me.polygons.foreach_get('loop_start',st); me.polygons.foreach_get('loop_total',ct); nm=np.empty(len(keep)*3); me.polygons.foreach_get('normal',nm); nm=nm.reshape(-1,3); ax=np.abs(nm).argmax(1)
    poly=np.repeat(np.arange(len(keep)),ct); P=np.array(q.P)[vi]; size=np.array([SIZE.get(MATS[n.split('|')[0]][3] or '',1.) for n in names])[[ix[m] for m in M]][poly]; a=ax[poly]; uv=np.stack([np.where(a==0,P[:,1],P[:,0]),np.where(a==2,P[:,1],P[:,2])],1)/size[:,None]
    for new,old in enumerate(keep):
        if old in pile.uv: uv[st[new]:st[new]+ct[new]]=pile.uv[old]
    me.uv_layers.new(name='UV').data.foreach_set('uv',uv.astype(np.float32).ravel()); me.validate(); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(angle))
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
    if loc is not None: o.location=loc
    w=o.modifiers.new('normals','WEIGHTED_NORMAL'); w.keep_sharp=True; w.weight=50; return o
def lathe(prof,m,n=32,at=(0,0,0)): return revolve(prof,n,m,'z').moved(lambda A:A+np.array(at,float))       # profile: (radius, height) from the bottom up
def rounded(w,d,r,n=6,at=(0,0)):
    P=[]
    for sx,sy,a0 in ((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
        for i in range(n+1): a=math.radians(a0+90*i/n); P.append((at[0]+sx*(w/2-r)+r*math.cos(a),at[1]+sy*(d/2-r)+r*math.sin(a)))
    return P
