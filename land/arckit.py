"""Shared by everything in the arcade Neon Alley (arcade.py, arcfurn.py, arcsnack.py, arcmach.py, arcwash.py, arcfood.py): sizes, colours, glowing tubes, prints, upholstery, metal edges.
x right, y up, z towards the road; the front wall ends at z=0."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from homein import *; import homein,homekit,kit
homekit.NEON[0]=True; homekit.HOT=8.; homein.BLOCKS.clear()
H=12.; D=30.; F0=.15; T1=4.2; TOP_=5.3; IX=11.8; IB=-29.8; IF=-.2; SIZE['arccarpet']=2.6; SIZE['arclane']=1.2
PINK='#ff2f8e'; CYAN='#1fd0ff'; VIOLET='#7d45ff'; AMBER='#ffb340'; LIME='#7dff4a'; WHITE_='#fff3e0'; INK='#15131f'; STEEL='#a9afb8'; BLACK='#121216'
LANES=(-10.55,-8.65,-6.75,-4.85); FOUL=-10.; HEAD=18.288; DECK=19.16; BACK=19.72; HALF_=.527; GUT=.235
HOCKEY=[(3.,-5.2),(3.,-8.4)]; POOL=[(3.,-13.2),(3.,-17.4)]; HOOPS=[(9.05,-16.6),(9.05,-17.95)]
KINDS=('trails','blocks','stars'); CABS=[(11.36,-6.2-1.25*i,-PI/2,KINDS[i%3]) for i in range(6)]+[(7.92,-6.8-1.25*i,PI/2,KINDS[(i+1)%3]) for i in range(3)]+[(7.06,-6.8-1.25*i,-PI/2,KINDS[(i+2)%3]) for i in range(3)]
HUE={'trails':(PINK,CYAN),'blocks':(AMBER,VIOLET),'stars':(LIME,PINK)}
G='glow'
def step(k,w,d,h,x,y,z):
    """something low that nobody walks onto but shots pass over"""
    n=len(homein.BLOCKS); block(k,w,d,h,x,y,z)
    if len(homein.BLOCKS)>n: homein.BLOCKS[-1].append('step')
def solid_(k,w,d,h,x,y,z):
    n=len(homein.BLOCKS); block(k,w,d,h,x,y,z)
    if len(homein.BLOCKS)>n: homein.BLOCKS[-1].append(1)
def neon(k,path,col,w=5.,r=.013,off=(0,.12,0),each=1.3,near=False):
    """a glowing tube; its light: w watts every so many metres, a little in front of it"""
    P=np.array(path,float); k.tube(P,r,G,col,7,near=near); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; n=max(1,round(d[-1]/each)) if w else 0
    for i in range(n): q=[np.interp((i+.5)/n*d[-1],d,P[:,j]) for j in range(3)]; lamp(k,*(V(*q)+V(*off)),w,.06,col)
def arc(cx,cy,r,a0,a1,n=12): t=np.linspace(a0,a1,n); return [(cx+r*math.cos(q),cy+r*math.sin(q)) for q in t]
def slab(k,outline,y,h,mat,col,each=0,uvs=None):
    """a flat plate seen from above, with corners inside so that light falls on it unevenly; outline: x, z"""
    from mathutils.geometry import delaunay_2d_cdt; from mathutils import Vector
    p=np.array(outline,float); ar=(p[:,0]*np.roll(p[:,1],-1)-np.roll(p[:,0],-1)*p[:,1]).sum(); p=p if ar>0 else p[::-1]; m=len(p); Q=[Vector(q) for q in p]; e=each*(1 if k.lod==0 else 3)
    if e:
        lo,hi=p.min(0),p.max(0); gx=np.linspace(lo[0],hi[0],int((hi[0]-lo[0])/e)+2)[1:-1]; gy=np.linspace(lo[1],hi[1],int((hi[1]-lo[1])/e)+2)[1:-1]
        for a in gx:
            for b in gy:
                on=False
                for i in range(m):
                    (x0,y0),(x1,y1)=p[i],p[(i+1)%m]
                    if (y0>b)!=(y1>b) and a<(x1-x0)*(b-y0)/(y1-y0)+x0: on=not on
                if on and np.min(np.hypot(p[:,0]-a,p[:,1]-b))>e*.3: Q.append(Vector((a,b)))
    v,_,f,*_=delaunay_2d_cdt(Q,[(i,(i+1)%m) for i in range(m)],[],1,1e-6); P=np.array([(q[0],y+h,q[1]) for q in v]); F=[]
    for t in f:
        for j in range(1,len(t)-1):
            a,b,c=t[0],t[j],t[j+1]; n=np.cross(P[b]-P[a],P[c]-P[a])[1]; F.append((a,b,c) if n>0 else (a,c,b))
    k.raw(P,np.tile(V(0,1,0),(len(P),1)),F,P[:,[0,2]]/SIZE.get(mat,1.),k.tint(col,.0),mat)
    if h:
        for i in range(m): a,b=p[i],p[(i+1)%m]; n=(b[1]-a[1],0,a[0]-b[0]); k.quad((*a[:1],y,a[1]),(b[0],y,b[1]),(b[0],y+h,b[1]),(a[0],y+h,a[1]),mat,col,n=n)


# ---------------------------------------------------------------- prints, upholstery, edges
SIZE.update(arcvinyl=.42,arcsteel=.8,arctile=1.2,chrome=1.); DO=33.4      # DO: how far back the building reaches outside; the washrooms are behind the hall
SHEET=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'arcprints.json'))); SEATS=[]; SPOTS={}
def puv(name,u,v): x,y,w,h=SHEET[name]; return np.stack([(x+1+(w-2)*np.asarray(u,float))/4096,1-(y+1+(h-2)*(1-np.asarray(v,float)))/4096],-1)
def pr(k,name,w,h,x=0,y=0,z=0,ry=0,rx=0,rz=0,lit=False,each=.30,part=(0,0,1,1),tone='#ffffff'):
    """a print; x, y, z: its middle; it looks along +z. part: only this piece of it, from left, bottom to right, top"""
    a=max(1,math.ceil(w/each)) if k.lod==0 else 1; b=max(1,math.ceil(h/each)) if k.lod==0 else 1; U,W=np.meshgrid(np.linspace(0,1,a+1),np.linspace(0,1,b+1)); U,W=U.ravel(),W.ravel(); i=(np.arange(b)[:,None]*(a+1)+np.arange(a)).ravel()
    with k.at(x,y,z,ry,rx,rz): k.raw(np.stack([(U-.5)*w,(W-.5)*h,0*U],1),np.tile(V(0,0,1),(len(U),1)),np.r_[np.stack([i,i+1,i+a+2],1),np.stack([i,i+a+2,i+a+1],1)],puv(name,part[0]+(part[2]-part[0])*U,part[1]+(part[3]-part[1])*W),tone,'printlit' if lit else 'print')
def prwrap(k,name,prof,x=0,y=0,z=0,a0=-PI,a1=PI,n=24,part=(0,0,1,1),rx=0,rz=0,ry=0,tone='#ffffff',lit=False):
    """a print round a turned shape: (radius, height) from below; angle 0 looks along +z"""
    if a0==-PI and a1==PI and name.rstrip('0123456789') in ('tub','cup','can','water'): a0,a1=-PI/2,1.5*PI      # two pictures side by side: one of them looks forward
    p=np.array(prof,float); n=n if k.lod==0 else max(5,n//3); a=np.linspace(a0,a1,n+1); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; d/=d[-1]; g=np.gradient(p,axis=0); g/=np.linalg.norm(g,axis=1)[:,None]+1e-9
    P=np.stack([p[:,0:1]*np.sin(a),np.repeat(p[:,1:2],n+1,1),p[:,0:1]*np.cos(a)],-1).reshape(-1,3); N=np.stack([g[:,1:2]*np.sin(a),np.repeat(-g[:,0:1],n+1,1),g[:,1:2]*np.cos(a)],-1).reshape(-1,3); U=np.tile((a-a0)/(a1-a0),len(p)); W=np.repeat(d,n+1); i=(np.arange(len(p)-1)[:,None]*(n+1)+np.arange(n)).ravel()
    with k.at(x,y,z,ry,rx,rz): k.raw(P,N,np.r_[np.stack([i,i+1,i+n+2],1),np.stack([i,i+n+2,i+n+1],1)],puv(name,part[0]+(part[2]-part[0])*U,part[1]+(part[3]-part[1])*W),tone,'printlit' if lit else 'print')
def prshape(k,name,pts,x=0,y=0,z=0,ry=0,flip=False,each=.22):
    """a print cut to an outline (x, y), looking along +z"""
    from mathutils.geometry import delaunay_2d_cdt; from mathutils import Vector
    p=np.array(pts,float); ar=(p[:,0]*np.roll(p[:,1],-1)-np.roll(p[:,0],-1)*p[:,1]).sum(); p=p if ar>0 else p[::-1]; m=len(p); lo,hi=p.min(0),p.max(0); Q=[Vector(q) for q in p]
    if k.lod==0:
        for a in np.arange(lo[0]+each/2,hi[0],each):
            for b in np.arange(lo[1]+each/2,hi[1],each):
                on=False
                for i in range(m):
                    (x0,y0),(x1,y1)=p[i],p[(i+1)%m]
                    if (y0>b)!=(y1>b) and a<(x1-x0)*(b-y0)/(y1-y0)+x0: on=not on
                if on and np.min(np.hypot(p[:,0]-a,p[:,1]-b))>each*.3: Q.append(Vector((a,b)))
    v,_,f,*_=delaunay_2d_cdt(Q,[(i,(i+1)%m) for i in range(m)],[],1,1e-6); q=np.array([tuple(a) for a in v]); u=(q-lo)/(hi-lo)
    with k.at(x,y,z,ry): k.raw(np.c_[q,0*q[:,0]],np.tile(V(0,0,1),(len(q),1)),[(t[0],t[j],t[j+1]) for t in f for j in range(1,len(t)-1)],puv(name,1-u[:,0] if flip else u[:,0],u[:,1]),'#ffffff','print')
def surf(k,P,mat,col,out,uv=None,vary=.0):
    """a net of points with smooth normals; out: a point inside, or a direction as (x,y,z,0)"""
    P=np.asarray(P,float); a=np.gradient(P,axis=0); b=np.gradient(P,axis=1); N=np.cross(b,a); L=np.linalg.norm(N,axis=2)[...,None]; N/=L+1e-12; o=np.asarray(out,float); w=(N*(o[:3] if len(o)==4 else P-o)).sum(); N=-N if w<0 else N; r,c=P.shape[:2]; i=(np.arange(r-1)[:,None]*c+np.arange(c-1)).ravel(); F=np.r_[np.stack([i,i+1,i+c+1],1),np.stack([i,i+c+1,i+c],1)]; Q=P.reshape(-1,3); n=N.reshape(-1,3); f=np.cross(Q[F[:,1]]-Q[F[:,0]],Q[F[:,2]]-Q[F[:,0]])
    if (f*n[F[:,0]]).sum()<0: F=F[:,::-1]
    if uv is None: s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P[:,c//2],axis=0),axis=1))]; t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P[r//2],axis=0),axis=1))]; uv=np.stack(np.meshgrid(t,s),-1).reshape(-1,2)/SIZE.get(mat,1.)
    k.raw(Q,n,F,uv,k.tint(col,vary),mat)
def pad(k,w,h,d,x=0,y=0,z=0,r=.04,puff=.015,mat='arcvinyl',col='#8f2566',faces=('y',1),ry=0,rx=0,rz=0,n=6,tufts=(),deep=.018,vary=.03,lean=False):
    """upholstery: a block with round edges whose main side swells. y: its underside; faces: the axis and side that swell; tufts: places (-1..1, -1..1) where a button pulls it in"""
    S=V(w,h,d)/2; r=min(r,S.min()*.98); A='xyz'.index(faces[0]); col=k.tint(col,vary)
    def ticks(s):
        e=np.array([0,.45,1.] if lean else [0,.30,.65,1.])*r if k.lod==0 else np.array([0,1.])*r; m=n if k.lod==0 else 2; inner=np.linspace(-s+r,s-r,m+1)[1:-1] if s-r>1e-4 else []; return np.unique(np.round(np.r_[-s+e,inner,s-e[::-1]],6))
    with k.at(x,y+h/2,z,ry,rx,rz):
        for a in range(3):
            e,f=[q for q in range(3) if q!=a]; X,Y=np.meshgrid(ticks(S[e]),ticks(S[f]),indexing='ij')
            for g in (-1,1):
                if lean and a==A and g==-faces[1]: continue      # against a wall
                P=np.zeros((*X.shape,3)); P[...,a]=g*S[a]; P[...,e]=X; P[...,f]=Y; Q=np.clip(P,-(S-r),S-r); D=P-Q; P=Q+r*D/(np.linalg.norm(D,axis=-1)[...,None]+1e-12)
                if puff:
                    s=V(0,0,0); s[A]=1; i,j=[q for q in range(3) if q!=A]; b=np.clip(1-(P[...,i]/S[i])**2,0,1)**.7*np.clip(1-(P[...,j]/S[j])**2,0,1)**.7; up=np.clip(P[...,A]*faces[1]/S[A],0,1); P[...,A]+=faces[1]*puff*b*up
                    for u,v in tufts: P[...,A]-=faces[1]*deep*np.exp(-((P[...,i]-u*S[i])**2+(P[...,j]-v*S[j])**2)/(.035**2))*up
                way=[0,0,0,0]; way[a]=g; surf(k,P,mat,col,way)
def rrect(w,d,r,n=5):
    """a rectangle with round corners as (x, z), against the clock seen with z up"""
    o=[]
    for sx,sz,a in ((1,1,0),(-1,1,PI/2),(-1,-1,PI),(1,-1,1.5*PI)): o+=[(sx*(w/2-r)+r*math.cos(q),sz*(d/2-r)+r*math.sin(q)) for q in np.linspace(a,a+PI/2,n+1)]
    return o
RIB=[(0,0),(.007,.0015),(.007,.009),(.004,.0115),(.007,.014),(.007,.0215),(.004,.024),(.007,.0265),(.007,.034),(0,.0355)]
def edge(k,outline,y,prof=RIB,mat='chrome',col='#dfe3e8',h=None,closed=True,vary=0.,smooth=False):
    """a metal edge along an outline (x, z): prof: (how far out, height); h stretches it to this height"""
    o=np.array(outline,float); o=np.r_[o,o[:1]] if closed else o; t=np.gradient(o,axis=0)
    if closed: t[0]=t[-1]=o[1]-o[-2]
    t/=np.linalg.norm(t,axis=1)[:,None]+1e-12; n=np.stack([t[:,1],-t[:,0]],1); c=o.mean(0); n=n if ((o-c)*n).sum()>0 else -n; p=np.array(prof if k.lod==0 else [prof[0],prof[1],prof[-2],prof[-1]],float); s=(h/p[-1,1]) if h else 1.
    if smooth: surf(k,np.stack([np.stack([o[:,0]+n[:,0]*q[0],0*o[:,0]+y+q[1]*s,o[:,1]+n[:,1]*q[0]],1) for q in p]),mat,col,(c[0],y+p[:,1].mean()*s,c[1]),vary=vary); return
    for i in range(len(p)-1):       # every ridge keeps its sharp line
        P=np.stack([np.stack([o[:,0]+n[:,0]*q[0],0*o[:,0]+y+q[1]*s,o[:,1]+n[:,1]*q[0]],1) for q in p[i:i+2]]); surf(k,P,mat,col,(c[0],y+(-9 if p[i+1,0]<p[i,0] and i==len(p)-2 else 9 if i==0 else h/2 if h else .017),c[1]) if closed else (*(-n.mean(0)[:1]),0,-n.mean(0)[1],0),vary=vary)
def plank(k,outline,y,h,mat,col,bev=.004,vary=.0):
    """a flat plate from an outline (x, z), y: its underside"""
    k.shape(outline,h,0,y+h/2,0,mat,col,bev,rx=PI/2,vary=vary)
def screw(k,x,y,z,r=.006,rx=PI/2,ry=0): k.turn([(r,0),(r*.9,.0018),(0,.0024)],x,y,z,'chrome','#c9cdd2',8,rx=rx,ry=ry,cap=False,near=True)
def ring(k,x,y,z,R,r,mat='chrome',col='#dfe3e8',n=36,m=8): c=np.linspace(0,2*PI,n+1 if k.lod==0 else 13); k.tube(np.stack([x+R*np.cos(c),0*c+y,z+R*np.sin(c)],1),r,mat,col,m,cap=False)
def vents(k,w,h,x,y,z,n,ry=0,col='#0e0e12',mat='dark',each=None):
    """slits side by side"""
    with k.at(x,y,z,ry): [k.box(w,h/n*.45,.004,0,-h/2+(i+.27)*h/n,0,mat,col,.0,near=True,vary=0) for i in range(n)]
def mark(name,x,z,**v):
    """remembers a place for the app, in the frame of the building"""
    q=dict(x=round(float(x),4),z=round(float(z),4),**{a:(round(float(b),4) if isinstance(b,(int,float,np.floating)) else b) for a,b in v.items()}); L=SPOTS.setdefault(name,[])
    if q not in L: L.append(q)      # the simpler model says the same again
def place(k,name,x=0,y=0,z=0,ry=0,**v):
    """the same from inside a piece of furniture: x, y, z in its own frame, ry: which way somebody there looks (0: along its +z)"""
    if k.lod: return
    A,b=k.M[-1]; p=A@V(x,y,z)+b; d=A@V(math.sin(ry),0,math.cos(ry)); mark(name,p[0],p[2],y=p[1],a=math.atan2(d[0],d[2]),**v)
def panorama(names,eye,path,w=1024):
    """everything around a point with its light, for reflections: u from -x through -z.. as three.js reads it; the colours are cube roots of light / HOT"""
    from mathutils.bvhtree import BVHTree; from mathutils import Vector; im=bpy.data.images.load(os.path.join(os.path.dirname(path),'..','arcprints.png')); im.scale(1024,1024); art=np.empty(1024*1024*4,np.float32); im.pixels.foreach_get(art); art=art.reshape(1024,1024,4)[...,:3]; bpy.data.images.remove(im)
    P=[];F=[];K=[];o=0; lin=lambda c:np.where(c<=.04045,c/12.92,((np.maximum(c,0)+.055)/1.055)**2.4); MEAN={'arccarpet':.10,'arclane':1.,'arcvinyl':.86,'arcsteel':.8,'arctile':.85}
    for n in names:
        for m,q in kit.MODELS[n][-1].items():
            b=m.rstrip('*!+')
            if b=='glass': continue
            p,N,f,U,C,A,X=q; f=np.asarray(f); c=lin(np.asarray(C,float)); x=np.asarray(X); x=x**2 if x.ndim==2 else np.repeat((x**2)[:,None],3,1); u=np.asarray(U,float); t=art[(np.clip(u[:,1]%1,0,.9999)*1024).astype(int),(np.clip(u[:,0]%1,0,.9999)*1024).astype(int)]
            c=c*.42 if b=='glow' else lin(t)*.20 if b=='printlit' else (lin(t) if b=='print' else c*(.02 if b=='dark' else MEAN.get(b,1.)))*(x+.012); K.append(c[f].mean(1)); P.append(np.asarray(p)); F.append(f+o); o+=len(p)
    P=np.concatenate(P); F=np.concatenate(F); K=np.concatenate(K); T=BVHTree.FromPolygons(P.tolist(),F.tolist(),all_triangles=True); h=w//2; a=((np.arange(w)+.5)/w-.5)*2*PI; e=((np.arange(h)+.5)/h-.5)*PI; out=np.zeros((h,w,3)); E=Vector(eye)
    for j in range(h):
        y,c=math.sin(e[j]),math.cos(e[j])
        for i in range(w):
            k=T.ray_cast(E,(c*math.cos(a[i]),y,c*math.sin(a[i])))[2]
            if k is not None: out[j,i]=K[k]
            else: out[j,i]=(.05,.06,.09)
    out=np.cbrt(np.clip(out,0,1)); im=bpy.data.images.new('pan',w,h); im.colorspace_settings.name='Non-Color'; im.pixels.foreach_set(np.c_[out.reshape(-1,3),np.ones(w*h)].astype(np.float32).ravel()); s=bpy.context.scene.render.image_settings; im.filepath_raw=path; im.file_format='WEBP'; im.save(quality=94); print('panorama',path,round(float(out.mean()),3))
