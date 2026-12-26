"""Tools for the brick house: lamplight baked into the corners, garlands, wreaths, windows and curtains. Used by home.py and homein.py."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *; import kit; from parts import *; from nature import cards,conifer,broad,cell
SIZE['brickred']=1.6; FL=.99; TOP=6.68; EAVE=6.74; HOT=8.; POWER=2.3; LAMPS=[]; BULBS=[]; FLAMES=[]; NEON=[False]   # NEON[0]: lamps have colours, and every corner remembers three numbers instead of one
BRICK='#80433b'; WHITE='#ece9e0'; STONE='#c9c4b8'; WOOD='#5d3119'; RED='#980d16'; GOLD='#b8913f'
PIERS=(-4.6,-1.4,1.8,4.6); PZ=3.06; ST=DX=.20; SW=1.76   # brick posts, their middle in z; middle and width of the steps; the door is right behind them
class Home(Kit):
    """also remembers how warmly lit every corner is, where that is given by hand"""
    def __init__(s,lod=0,seed=1): super().__init__(lod,seed); s.ht=[]; s.hot=-1.
    def raw(s,P,N,F,uv,col,mat,shade=None):
        super().raw(P,N,F,uv,col,mat,shade); q=s.c[-1]
        s.ht.append(np.full(len(q[1]),float(s.hot)))
        return s
    def packed(s):
        r=super().packed(); b={}
        for (m,*_),y in zip(s.c,s.ht): b.setdefault(m,[]).append(y)
        return r,{m:np.concatenate(v) for m,v in b.items()}
class put:
    """for a while: warmth given by hand"""
    def __init__(s,k,**v): s.k=k; s.v=v
    def __enter__(s): s.was={n:getattr(s.k,n) for n in s.v}; [setattr(s.k,n,v) for n,v in s.v.items()]; return s.k
    def __exit__(s,*a): [setattr(s.k,n,v) for n,v in s.was.items()]
here=lambda k,x,y,z:k.M[-1][0]@V(x,y,z)+k.M[-1][1]
def lamp(k,x,y,z,w=10.,r=.05,col='#ffffff'):
    if k.lod==0 and not k.quiet: LAMPS.append((*here(k,x,y,z),w,r,*((rgb(col)**2.2).tolist() if NEON[0] else ())))
def bulb(k,x,y,z,s=1.,hue=0.):
    if k.lod==0 and not k.quiet: BULBS.append([*np.round(here(k,x,y,z),3).tolist(),round(float(s),2),round(float(hue),2)])
Kit.quiet=False
LEAFY=('leaf','petal'); UNLIT=('glass','sheer','glow','printlit'); NOBAKE=(*UNLIT,'leaf','petal'); INDOORS=set()    # INDOORS: models whose surfaces mirror the hall ('!')
def near_lamps(P,lamps,N=None):
    """light on leaves: what reaches a point from every lamp, without shadows"""
    v=np.zeros((len(P),3) if NEON[0] else len(P))
    for x,y,z,w,r,*c in lamps:
        d=V(x,y,z)-P; q=(d*d).sum(1)+.02; a=w/q*.0062*POWER; v+=a[:,None]*V(*c) if NEON[0] else a
    return v
def warm(p,lamps,given):
    if NEON[0]: given={m:np.repeat(np.asarray(v,float)[:,None],3,1) for m,v in given.items()}
    many=lambda v:np.asarray(v)[:,None] if NEON[0] else np.asarray(v)
    out={m:given[m].copy() for m in p}; L=np.array(lamps)
    for m in p:
        if m in LEAFY: w=out[m]<0; out[m]=np.where(w,near_lamps(p[m][0],[l for l in lamps if l[3]<60])*many(.35+.65*p[m][5]),out[m])
        elif m in UNLIT: out[m]=np.zeros_like(given[m])
    mats=[m for m in p if m not in NOBAKE]
    if not mats or not len(lamps): return {m:np.maximum(v,0) for m,v in out.items()}
    S=bpy.context.scene; P=np.concatenate([p[m][0] for m in mats]); N=np.concatenate([p[m][1] for m in mats]); g=np.concatenate([given[m] for m in mats]); o=0; F=[]
    for m in mats: F.append(p[m][2]+o); o+=len(p[m][0])
    F=np.concatenate(F); B=np.stack([P[:,0],-P[:,2],P[:,1]],1); N=np.stack([N[:,0],-N[:,2],N[:,1]],1); N/=np.linalg.norm(N,axis=1)[:,None]+1e-9; want=np.nonzero((g[:,0] if NEON[0] else g)<0)[0]
    def mesh(name,B,F):
        me=bpy.data.meshes.new(name); me.vertices.add(len(B)); me.vertices.foreach_set('co',B.astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,3).astype(np.int32)); me.polygons.foreach_set('loop_total',np.full(len(F),3,np.int32)); me.update(calc_edges=True); ob=bpy.data.objects.new(name,me); S.collection.objects.link(ob); return ob
    mt=bpy.data.materials.get('pale')
    if not mt: mt=bpy.data.materials.new('pale'); mt.use_nodes=True; b=[n for n in mt.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0]; b.inputs['Base Color'].default_value=(.45,.42,.38,1); b.inputs['Roughness'].default_value=1; b.inputs['Specular IOR Level'].default_value=0
    walls=mesh('w',B,F); walls.data.materials.append(mt); n=N[want]; c=B[want]+n*.014; e=np.cross(n,np.where(abs(n[:,2:3])<.9,V(0,0,1),V(1,0,0))); e/=np.linalg.norm(e,axis=1)[:,None]+1e-9; h=np.cross(n,e); q=.0008; T=np.stack([c+e*q,c-e*q*.5+h*q*.87,c-e*q*.5-h*q*.87],1).reshape(-1,3); ob=mesh('b',T,np.arange(len(T)).reshape(-1,3)); ob.data.materials.append(mt); a=ob.data.color_attributes.new('ao','FLOAT_COLOR','POINT'); ob.data.color_attributes.active_color=a
    ls=[]
    for i,(x,y,z,w,r,*c) in enumerate(lamps): l=bpy.data.lights.new('l%d'%i,'POINT'); l.energy=w*POWER; l.color=c or (1,1,1); l.shadow_soft_size=r; lo=bpy.data.objects.new('l%d'%i,l); lo.location=(x,-z,y); S.collection.objects.link(lo); ls.append(lo)
    S.world.use_nodes=True; S.world.node_tree.nodes['Background'].inputs[1].default_value=0. if 'Background' in S.world.node_tree.nodes else 0; was=S.cycles.samples; S.cycles.samples=160; S.cycles.max_bounces=4; S.cycles.diffuse_bounces=3; bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active=ob
    S.render.bake.use_pass_direct=True; S.render.bake.use_pass_indirect=True; S.render.bake.use_pass_color=False; bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},target='VERTEX_COLORS'); v=np.empty(len(T)*4,np.float32); ob.data.color_attributes['ao'].data.foreach_get('color',v); v=v.reshape(-1,4)[:,:3]; v=v.reshape(-1,3,3).mean(1) if NEON[0] else v.mean(1).reshape(-1,3).mean(1); S.cycles.samples=was
    for x in [walls,ob]: m_=x.data; bpy.data.objects.remove(x); bpy.data.meshes.remove(m_)
    for x in ls: l=x.data; bpy.data.objects.remove(x); bpy.data.lights.remove(l)
    g=g.copy(); g[want]=v; o=0
    for m in mats: n_=len(p[m][0]); out[m]=g[o:o+n_]; o+=n_
    say('warm: middle %.2f, 90%% %.2f, most %.2f'%(np.median(v),np.quantile(v,.9),v.max())); return out
def home(name,fn,lods=(0,1),seed=1,lamps=None,reach=1.2,floor=True,soft=(0.,0.),**kw):
    """soft: the least daylight and the least lamplight in any corner, for rooms, where light comes back from everywhere"""
    if ONLY and name not in ONLY: 
        q=Home(0,seed); fn(q,**kw); return     # its lamps still shine on the others
    out=[]
    for l in lods:
        q=Home(l,seed); fn(q,**kw); p,ht=q.packed(); out.append((l,p,ht))
    JOBS.append((name,out,lamps,floor,reach,soft))
JOBS=[]
def finish():
    for name,out,lamps,floor,reach,soft in JOBS:
        res=[]
        for l,p,ht in out:
            q=p; shade(q,floor,reach,1. if l==0 else .8); w=warm(q,LAMPS if lamps is None else lamps,ht)
            if soft[0]:
                for m,v in q.items(): v[5]=soft[0]+(1-soft[0])*np.asarray(v[5]); w[m]=w[m] if m in UNLIT else soft[1]+w[m]
            res.append({(m if m in UNLIT else m+(('!' if name in INDOORS else '*') if NEON[0] else '+')):[*v,np.sqrt(np.clip(w[m]/HOT,0,1))] for m,v in q.items()})
        MODELS[name]=res; say(name,[sum(len(v[2]) for v in p.values()) for p in res])
# ---------------------------------------------------------------- pieces
def sheet(k,P,mat,col,uv=2.,vary=.03,face=None,round_=None):
    """a surface through a net of points, rows by columns"""
    P=np.asarray(P,float); a=np.gradient(P,axis=0); b=np.gradient(P,axis=1); N=np.cross(b,a); N/=np.linalg.norm(N,axis=2)[...,None]+1e-12; w=(N*(P-np.asarray(round_,float) if round_ is not None else np.asarray(face if face is not None else (0,0,0),float))).sum(); N=-N if w<0 else N; r,c=P.shape[:2]; i=(np.arange(r-1)[:,None]*c+np.arange(c-1)).ravel(); F=np.r_[np.stack([i,i+1,i+c+1],1),np.stack([i,i+c+1,i+c],1)]; T=P.reshape(-1,3); f=np.cross(T[F[:,1]]-T[F[:,0]],T[F[:,2]]-T[F[:,0]]); n=N.reshape(-1,3)
    if (f*n[F[:,0]]).sum()<0: F=F[:,::-1]
    k.raw(T,n,F,T[:,:2]*uv,k.tint(col,vary),mat)
def pillar(k,w,h,d,x,y,z,mat='brickred',col=BRICK,step=.32,top=True,sides='fblr',cap=None):
    """a block with upright courses of brick on every side"""
    for q,(dx,dz,ry,ww) in dict(f=(0,d/2,0,w),b=(0,-d/2,PI,w),r=(w/2,0,PI/2,d),l=(-w/2,0,-PI/2,d)).items():
        if q in sides: k.wall(ww,h,x+dx,y,z+dz,mat,col,step=step,ry=ry)
    if top: k.quad((x-w/2,y+h,z+d/2),(x+w/2,y+h,z+d/2),(x+w/2,y+h,z-d/2),(x-w/2,y+h,z-d/2),mat,col,n=(0,1,0))
def flat(k,x0,x1,z0,z1,y,mat,col,up=True,step=.4):
    """a level floor or ceiling with enough corners for soft light"""
    X=np.linspace(x0,x1,max(2,int((x1-x0)/(step*(1 if k.lod==0 else 3)))+2)); Z=np.linspace(z0,z1,max(2,int((z1-z0)/(step*(1 if k.lod==0 else 3)))+2)); g=np.stack(np.meshgrid(X,Z),-1); P=np.stack([g[...,0],0*g[...,0]+y,g[...,1]],-1).reshape(-1,3); c=len(X); i=(np.arange(len(Z)-1)[:,None]*c+np.arange(c-1)).ravel(); F=np.r_[np.stack([i,i+c,i+c+1],1),np.stack([i,i+c+1,i+1],1)]
    if not up: F=F[:,::-1]
    k.raw(P,np.tile(V(0,1 if up else -1,0),(len(P),1)),F,P[:,[0,2]]/SIZE.get(mat,1.)+k.r.random(2),col,mat)
def slope(k,w0,w1,run,rise,x=0,y=0,z=0,ry=0,col='#4a4642',each=.17,left=None,right=None):
    """shingles on a roof side that gets narrower: w0 at the eaves, w1 at the top; rise: its angle"""
    with k.at(x,y,z,ry):
        with k.at(0,0,0,rx=rise):
            half=lambda t:(w0+(w1-w0)*t)/2; k.raw([(-half(0),.004,0),(half(0),.004,0),(half(1),.004,-run),(-half(1),.004,-run)],[(0,1,0)]*4,[[0,1,2],[0,2,3]],np.array([[0,0],[w0,0],[w0,run],[0,run]])/2.,col,'shingle')
            if k.lod:
                m=10; T=np.linspace(0,1,m); P=np.array([(s*half(t),.02,-t*run) for t in T for s in np.linspace(-1,1,14)]); i=(np.arange(m-1)[:,None]*14+np.arange(13)).ravel(); k.raw(P,np.tile(V(0,1,0),(len(P),1)),np.r_[np.stack([i,i+1,i+15],1),np.stack([i,i+15,i+14],1)],P[:,[0,2]]/2.,col,'shingle'); return
            n=max(1,round(run/each)); e=run/n; P=[];N=[];F=[];U=[];C=[]; q=0
            for i in range(n):
                H=half((i+.5)/n); X=-H-.3*k.r.random()
                while X<H:
                    b=.32*(.8+.4*k.r.random()); a0,a1=max(X,-H)+.002,min(X+b,H)-.002; X+=b
                    if a1-a0<.03: continue
                    zf=-i*e+.010*k.r.random(); zb=zf-e*1.15; t=.020; c=k.tint(col,.10); P+=[(a0,t,zf),(a1,t,zf),(a1,.008,zb),(a0,.008,zb),(a0,.0,zf),(a1,.0,zf),(a1,t,zf),(a0,t,zf)]; N+=[(0,1,.03)]*4+[(0,0,1)]*4; F+=[[q,q+1,q+2],[q,q+2,q+3],[q+4,q+5,q+6],[q+4,q+6,q+7]]; o=k.r.random(2); U+=[*(np.array([[0,0],[a1-a0,0],[a1-a0,e],[0,e]])/1.6+o),*(np.array([[0,0],[a1-a0,0],[a1-a0,.02],[0,.02]])+o)]; C+=[c]*8; q+=8
            k.raw(P,N,F,U,np.array(C),'shingle')
def ball(k,x,y,z,r,mat,col,n=10): a=np.linspace(-PI/2,PI/2,max(4,n//2+1) if k.lod==0 else 4); k.turn([(r*max(0,math.cos(t)),r*math.sin(t)) for t in a],x,y,z,mat,col,n,cap=False)
def bow(k,x,y,z,s=1.,ry=0,col=RED,tail=.42):
    """a velvet bow: two loops, a knot and two tails; s: its width"""
    with k.at(x,y,z,ry,k=s):
        m,c=(13,7) if k.lod==0 else (6,3); v=np.linspace(-1,1,c)
        for e in (-1,1):
            u=np.linspace(0,1,m); S=np.sin(PI*u); X=e*(.03+.47*S**.75); Z=.075*np.cos(PI*u)*S**.35+.05; H=.045+.125*S**.8; P=np.stack([np.stack([X+0*w,.045*S+w*H,Z+.030*np.sin(PI*w*1.6)*(1-S)-.03*w*w],1) for w in v],1); sheet(k,P,'cloth',col)
            t=np.linspace(0,1,m); P=np.stack([np.stack([e*(.03+.17*t+.02*np.sin(5*t))+w*(.035+.065*t),-tail*1.6*t-(t>.99)*(.055*(abs(w)-.5)),.055+.03*np.sin(7*t+e)-.045*t],1) for w in v],1); sheet(k,P,'cloth',col)
        k.turn([(.0,-.055),(.045,-.045),(.060,0),(.045,.045),(0,.055)],0,0,.085,'cloth',col,10,cap=False)
def cone(k,p,s=1.,col='#5c3a20'):
    """a pine cone, hanging any way"""
    if k.lod: return
    a,b=k.r.random(2)*6.28
    with k.at(*p,b,a*.4,k=s):
        k.turn([(.006,0),(.020,.02),(.022,.06),(.010,.10)],0,0,0,'wood','#2e1c10',6,cap=False)
        for i in range(7):
            t=i/6; R=.036*math.sin(PI*(.22+.68*t))**.8; n=7
            for j in range(n): q=(j+.5*(i%2))*2*PI/n; c,d=math.cos(q),math.sin(q); y=.008+.088*t; k.raw([(c*R*.35-d*.004,y+.004,d*R*.35+c*.004),(c*R-d*.013,y+.010,d*R+c*.013),(c*R*1.12,y+.017,d*R*1.12),(c*R+d*.013,y+.010,d*R-c*.013),(c*R*.35+d*.004,y+.004,d*R*.35-c*.004)],[(c*.4,.9,d*.4)]*5,[[0,1,2],[0,2,4],[4,2,3]],np.zeros((5,2)),k.tint('#8a6038' if (i+j)%3 else col,.15),'cloth')
def star(k,x,y,z,s=.16,ry=0,rx=0,col=RED):
    """a poinsettia"""
    with k.at(x,y,z,ry,rx):
        n=11; a=np.arange(n)*2.4; el=np.where(np.arange(n)<6,.18,.62); out=np.stack([np.cos(a)*np.cos(el),np.sin(a)*np.cos(el),np.sin(el)],1); cards(k,out*.012,out,np.tile(V(0,0,1),(n,1))+out*.1,s*np.where(np.arange(n)<6,1.,.72),(15,),V(0,0,-.2),1.,mat='petal',wide=.62,fold=.10,shade=1.,col=np.broadcast_to(rgb(col),(n,1,3)),soft=.2,bend=.18); [ball(k,.010*math.cos(q),.010*math.sin(q),.018,.007,'gloss','#d8b23a',5) for q in (0,2.1,4.2)] if k.lod==0 else None
def berries(k,p,n=3,r=.012,spread=.026,col='#b3101a'):
    if k.lod: return
    for _ in range(n): q=p+k.r.normal(size=3)*spread; ball(k,*q,r,'gloss',col,7)
def twigs(k,path,R,per,size,cells=(4,5,6),spread=.75):
    """evergreen twigs round a line. per: how many on a metre"""
    P=np.asarray(path,float); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; n=int(L[-1]*per*(1,.34)[min(k.lod,1)]); r=k.r; d=np.sort(r.random(n))*L[-1]; c=np.stack([np.interp(d,L,P[:,i]) for i in range(3)],1); t=np.stack([np.interp(np.minimum(d+.05,L[-1]),L,P[:,i])-np.interp(np.maximum(d-.05,0),L,P[:,i]) for i in range(3)],1); t/=np.linalg.norm(t,axis=1)[:,None]+1e-9; w=r.normal(size=(n,3)); w-=t*(w*t).sum(1)[:,None]; w/=np.linalg.norm(w,axis=1)[:,None]+1e-9; R_=np.interp(d,L,np.broadcast_to(R,(len(P),))); at=c+w*(R_*.30)[:,None]; g=np.where(r.random(n)<.5,1,-1); out=w*spread+t*g[:,None]*(.75+.3*r.random(n))[:,None]+r.normal(size=(n,3))*.22+V(0,-.10,0); s=size*(.7+.55*r.random(n))*(1,1.7)[min(k.lod,1)]*np.clip(R_/np.max(R),.55,1)
    m=len(c); 
    for a in range(0,m,400): j=slice(a,a+400); cc=c[j].mean(0); cards(k,at[j],out[j],w[j]+r.normal(size=(len(at[j]),3))*.25,s[j],cells,cc-V(0,0,.0),4.,wide=.62,fold=.12,shade=np.clip(.55+.45*np.repeat(r.random((len(at[j]),1)),9 if k.lod==0 else 4 if k.lod>1 else 6,1),0,1),soft=.0,bend=.10)
    return c,w,R_
def wreath(k,x,y,z,R=.27,ry=0,ribbon=1.,lights=16):
    """green ring, berries, cones, lights and a bow"""
    with k.at(x,y,z,ry):
        a=np.linspace(0,2*PI,25); ring=np.stack([R*.80*np.cos(a),R*.80*np.sin(a),0*a+.05],1); k.tube(ring,R*.13,'leaf' if False else 'bark','#2d3b22',6,mid=True); twigs(k,ring,R*.30,150 if R<.4 else 170,.42*R+.05,spread=.9)
        r=k.r
        for i in range(lights): q=i/lights*6.283+r.random()*.3; d=R*(.66+.34*r.random()); bulb(k,d*math.cos(q),d*math.sin(q),.115+.02*r.random(),.55)
        for i in range(9 if R>.35 else 6): q=r.random()*6.283; berries(k,V(R*.8*math.cos(q),R*.8*math.sin(q),.10),3,.013 if R>.35 else .010)
        for i in range(5 if R>.35 else 3): q=i*2.3+.6; cone(k,V(R*.8*math.cos(q),R*.8*math.sin(q),.10),.8)
        if ribbon: bow(k,0,R*.42*ribbon,.13,R*1.28*ribbon,tail=.62)
def candle(k,x,y,z,s=1.):
    k.rod(.011*s,.010*s,.13*s,x,y,z,'paint','#f3ead2',8,vary=0); k.turn([(0,0),(.008*s,.010*s),(.006*s,.022*s),(0,.042*s)],x,y+.132*s,z,'glow','#ffd37a',7,cap=False,vary=0); bulb(k,x,y+.15*s,z,1.0*s,.15)
def lantern2(k,x,y,z,s=1.,ry=0,col=GOLD):
    """a brass lantern with a candle"""
    with k.at(x,y,z,ry,k=s):
        w=.115; k.box(.29,.025,.29,0,0,0,'metal',col,.004); k.box(.25,.02,.25,0,.025,0,'metal',col,.004); [k.box(.018,.36,.018,a*w,.045,b*w,'metal',col,.003) for a in (-1,1) for b in (-1,1)]; [k.box(.23,.014,.012,0,q,b*w,'metal',col,.002) for q in (.05,.22,.39) for b in (-1,1)]; [k.box(.012,.014,.23,b*w,q,0,'metal',col,.002) for q in (.05,.22,.39) for b in (-1,1)]
        with k.at(0,0,0,PI/4): k.turn([(.205,.40),(.200,.42),(.085,.49),(.085,.52),(.095,.525),(.02,.575)],0,0,0,'metal',col,4,vary=0) if k.lod==0 else k.turn([(.205,.40),(.02,.57)],0,0,0,'metal',col,12,vary=0)
        a=np.linspace(0,2*PI,13); k.tube(np.stack([.05*np.cos(a),.62+.05*np.sin(a),0*a],1),.006,'metal',col,5,near=True); k.rod(.040,.040,.17,0,.045,0,'paint','#f4ecd6',14,vary=0); k.turn([(0,0),(.013,.014),(.010,.034),(0,.066)],0,.217,0,'glow','#ffdc8a',8,cap=False,vary=0); bulb(k,0,.245,0,2.6*s,.1); lamp(k,0,.27,0,7*s,.03)
def win(k,x,y,w,h,z=0,ry=0,grid=(3,2),double=True,case='#efece3',sill=True,frame=.07,back=-.10,cx=0,lintel=True):
    """white window in an opening: x middle, y underside, seen from +z"""
    t=.045; zf=back
    for e in (-1,1): k.box(frame,h,.05,x+e*(w/2-frame/2),y,zf+.02,'paint',case,.006)
    k.box(w-2*frame,frame,.05,x,y+h-frame,zf+.02,'paint',case,.006); k.box(w-2*frame,frame*.9,.05,x,y,zf+.02,'paint',case,.006); W=w-2*frame; H=h-1.9*frame; y0=y+frame*.9; half=H/2 if double else H
    for i,(a,b,d) in enumerate([(y0+half,y0+H,-.012),(y0,y0+half,-.040)] if double else [(y0,y0+H,-.02)]):
        z0=zf+d; [k.box(t,b-a,.028,x+e*(W/2-t/2),a,z0,'paint',case,.004) for e in (-1,1)]; [k.box(W-2*t,t,.028,x,q,z0,'paint',case,.004) for q in (a,b-t)]
        for c in range(1,grid[0]): k.box(.018,b-a-2*t,.018,x-W/2+W*c/grid[0],a+t,z0,'paint',case,.003,mid=True)
        for r in range(1,grid[1]): k.box(W-2*t,.018,.018,x,a+(b-a)*r/grid[1]-.009,z0,'paint',case,.003,mid=True)
        k.quad((x-W/2+t,a+t,z0-.004),(x+W/2-t,a+t,z0-.004),(x+W/2-t,b-t,z0-.004),(x-W/2+t,b-t,z0-.004),'glass')
    if sill: k.box(w+.20,.075,.20,x,y-.075,.02,'concrete',STONE,.010)
    if lintel and k.lod==0:
        n=int((w+.24)/.075); [k.box(.066,.21,.022,x-(w+.24)/2+(i+.5)*(w+.24)/n,y+h+.01,.006,'brickred',BRICK,.004,vary=.10) for i in range(n)]
def sheer(k,x,y,w,h,z):
    """a thin golden curtain over the whole window: from outside it shines, from inside you look through it"""
    n=max(4,round(w/.028)) if k.lod==0 else 1; X=np.linspace(x-w/2,x+w/2,n+1); d=np.array([.007*math.sin(i*1.9)+.004*math.sin(i*.7) for i in range(n+1)]); P=[];U=[]
    for a,b in zip(X,d): P+=[(a,y,z+b),(a,y+h,z+b)]; U+=[((a-x)/w+.5,0),((a-x)/w+.5,1)]
    q=np.arange(n)*2; k.raw(P,[(0,0,1)]*len(P),np.r_[np.stack([q,q+2,q+3],1),np.stack([q,q+3,q+1],1)],U,'#ffffff','sheer')
def drapes(k,x,y,w,h,z,col='#e8d6b0',open_=.45,hot=-1,mat='cloth'):
    """curtains on both sides; open_: 0 shut, 1 gone"""
    if k.lod>1: return
    m=26 if k.lod==0 else 6
    with put(k,hot=hot):
        for e in (-1,1):
            q=np.linspace(0,1,m); wide=w/2*(1-open_); X=e*(w/2-q*wide); Z=z-.018*np.sin(q*wide*46); rows=np.linspace(0,1,7 if k.lod==0 else 3); P=np.stack([np.stack([X if open_<=0 else e*(w/2-(w/2-abs(X))*(1-.28*math.sin(PI*min(1,r*1.15))**2)),0*X+y+h*(1-r),Z],1) for r in rows]); sheet(k,P,mat,col,2.,.02)
        k.rod(.012,.012,w+.1,x-w/2-.05,y+h,z,'metal',GOLD,7,rz=-PI/2,near=True) if False else None
# ---------------------------------------------------------------- a small decorated fir
def firtree(k,x,y,z,H=2.1,R=.62,n=560,lights=80,balls=30,size=.26,seed=2,dress=True,stem=.16):
    """a small decorated fir"""
    r=np.random.default_rng(seed); 
    with k.at(x,y,z):
        k.rod(.03,.008,H*.97,0,0,0,'bark','#6a4a32',7); m=(n,n//4)[min(k.lod,1)]; t=1-np.sqrt(r.random(m)*.985); a=r.random(m)*6.283; h=stem*H+t*H*(1-stem); rad=R*(1-t)**.9*(.86+.14*np.sin(h*22)); d=np.stack([np.cos(a),0*a,np.sin(a)],1); f=.35+.5*r.random(m)**.5; at=d*(rad*f)[:,None]+np.stack([0*a,h,0*a],1); out=d+np.stack([0*a,.10+.7*t-.25*(1-t),0*a],1)+r.normal(size=(m,3))*.28; s=size*(.55+.65*(1-t))*(.8+.4*r.random(m))*(1,1.9)[min(k.lod,1)]
        cards(k,at,out,V(0,1,0)+r.normal(size=(m,3))*.4,s,(4,5,6),V(0,H*.35,0),(R*1.1,H*.62,R*1.1),wide=.66,shade=np.clip(.45+.62*np.repeat(f[:,None],9 if k.lod==0 else 6,1),0,1),soft=.55); cards(k,np.tile(V(0,H*.93,0),(5,1)),np.stack([.35*np.cos(np.arange(5)*1.26),1+0*np.arange(5),.35*np.sin(np.arange(5)*1.26)],1),V(1,0,0)+r.normal(size=(5,3))*.5,size*.55,(4,5),V(0,H*.4,0),1.,wide=.6,shade=1.)
        for i in range(lights): t=1-math.sqrt(r.random()*.97); a=i*2.399; q=R*(1-t)**.9*.97; bulb(k,q*math.cos(a),stem*H+t*H*(1-stem),q*math.sin(a),.62)
        if dress and k.lod==0:
            for i in range(balls): t=1-math.sqrt(r.random()*.93); a=i*2.399+.5; q=R*(1-t)**.9*.90; ball(k,q*math.cos(a),stem*H+t*H*(1-stem)-.03,q*math.sin(a),.030,'gloss',(RED,'#c79a35',RED,'#d8d3c6')[i%4],9)
            star5=[(.075*(1 if j%2==0 else .42)*math.sin(j*PI/5),.075*(1 if j%2==0 else .42)*math.cos(j*PI/5)) for j in range(10)]; k.shape(star5,.018,0,H+.04,0,'glow','#ffd980',.0,vary=0); bulb(k,0,H+.04,.02,2.,.1)
