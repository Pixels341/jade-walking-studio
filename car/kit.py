"""Shared by the newer cars: smooth skin from a net of control points, cuts seen from any direction, lamps, wheels, doors."""
from geo import *
from mathutils.bvhtree import BVHTree
from mathutils import Vector
def unit(v): v=np.array(v,float); return v/np.linalg.norm(v)
def net(cols,step=.02,ref=4,mid=None):
    """cols: control points from the front centre line round to the rear centre line, each from the sill up to the middle of the car"""
    C=np.array(cols).transpose(1,0,2); nv,nu=C.shape[:2]; mid=mid or nu//2
    m=V(-1,1,1); C=np.concatenate([C[:,1:2]*m,C,C[:,-2:-1]*m],1); C=np.concatenate([2*C[:1]-C[1:2],C,C[-2:-1]*m],0)
    basis=lambda t:np.array([(1-t)**3,3*t**3-6*t**2+4,-3*t**3+3*t**2+3*t+1,t**3])/6
    def params(n,dens): return [(i,j/dens[i]) for i in range(n-1) for j in range(dens[i])]+[(n-2,1.)]
    du=[max(2,int(round(l/step))) for l in np.linalg.norm(np.diff(C[ref,1:-1],axis=0),axis=1)]; dv=[max(2,int(round(l/step))) for l in np.linalg.norm(np.diff(C[1:-1,mid],axis=0),axis=1)]
    pu=params(nu,du); pv=params(nv,dv); Bu=np.zeros((len(pu),nu+2)); Bv=np.zeros((len(pv),nv+2))
    for r,(i,t) in enumerate(pu): Bu[r,i:i+4]=basis(t)
    for r,(i,t) in enumerate(pv): Bv[r,i:i+4]=basis(t)
    S=np.einsum('vi,uj,ijk->vuk',Bv,Bu,C); S[:,0,0]=S[:,-1,0]=0; S[-1,:,0]=0; q=grid(S,'paint'); return q,S
class Curve:
    """signed distance to an open curve in two coordinates: positive on its right"""
    def __init__(s,c,ax=(0,1)): s.c=np.array(c,float); s.ax=list(ax)
    def __call__(s,P):
        q=np.asarray(P)[:,s.ax]; c=s.c; best=np.full(len(q),9.); sg=np.ones(len(q))
        for p,r in zip(c[:-1],c[1:]):
            d=r-p; L=d@d
            if L<1e-14: continue
            t=np.clip(((q-p)@d)/L,0,1); e=q-(p+t[:,None]*d); D=np.hypot(e[:,0],e[:,1]); k=D<best-1e-9; best=np.where(k,D,best); sg=np.where(k,np.sign(d[0]*(q[:,1]-p[1])-d[1]*(q[:,0]-p[0])),sg)
        return -best*sg
class Outline:
    """signed distance to a closed outline in two coordinates: negative inside"""
    def __init__(s,pts,ax=(1,2)): s.p=np.array(pts,float); s.ax=list(ax)
    def __call__(s,P):
        q=np.asarray(P)[:,s.ax]; p=s.p; r=np.roll(p,-1,0); d=r-p; L=(d*d).sum(1); k=L>=1e-14; p,r,d,L=p[k],r[k],d[k],L[k]; up=d[:,1]!=0; dy=np.where(up,d[:,1],1.); out=[]
        for a in range(0,len(q),2048):
            x,y=q[a:a+2048,0,None],q[a:a+2048,1,None]; ex,ey=x-p[:,0],y-p[:,1]; t=np.minimum(np.maximum((ex*d[:,0]+ey*d[:,1])/L,0),1); ex=ex-t*d[:,0]; ey=ey-t*d[:,1]; best=np.minimum(np.sqrt((ex*ex+ey*ey).min(1)),9.)
            ins=(up&((p[:,1]>y)!=(r[:,1]>y))&(x<(y-p[:,1])/dy*d[:,0]+p[:,0])).sum(1)%2==1; out.append(np.where(ins,-best,best))
        return np.concatenate(out) if out else np.zeros(0)
class View:
    """coordinates as seen from a direction: a = to the right, b = up, for cutting shapes that wrap round a corner"""
    def __init__(s,frm,up=(0,0,1)): s.n=unit(frm); s.a=unit(np.cross(up,s.n)); s.b=np.cross(s.n,s.a)
    def flat(s,P): P=np.asarray(P,float); return np.stack([P@s.a,P@s.b,P@s.n],-1)
    def outline(s,pts,n=6,sharp=False):
        q=s.flat(pts)[:,:2]; q=q if sharp else crom(q,n,True); o=Outline(q,(0,1)); return lambda P:o(s.flat(P))
class Skin3:
    """finds the bodywork along a ray"""
    def __init__(s,m): s.t=BVHTree.FromPolygons([tuple(p) for p in m.P],[list(f) for f in m.F if len(f)>2])
    def hit(s,o,d,far=9.):
        h=s.t.ray_cast(Vector(o),Vector(unit(d)),far); return None if h[0] is None else (np.array(h[0]),np.array(h[1]))
    def near(s,p): h=s.t.find_nearest(Vector(p)); return np.array(h[0]),np.array(h[1])
    def front(s,x,z,off=0): h=s.hit((x,-6,z),(0,1,0)); return V(x,h[0][1]-off,z) if h else V(x,-2,z)
    def rear(s,x,z,off=0): h=s.hit((x,6,z),(0,-1,0)); return V(x,h[0][1]+off,z) if h else V(x,2,z)
    def side(s,y,z,off=0): h=s.hit((3,y,z),(-1,0,0)); return V(h[0][0]+off,y,z) if h else V(.8,y,z)
    def top(s,x,y,off=0): h=s.hit((x,y,4),(0,0,-1)); return V(x,y,h[0][2]+off) if h else V(x,y,.9)
    def snap(s,pts,off=0):
        o=[]
        for p in pts: a,n=s.near(p); o.append(a+n*off*(1 if n@(np.array(p)-V(0,0,.5))>0 else -1))
        return np.array(o)
def dense(pts,n=5): return np.array([lerp(np.array(a,float),np.array(b,float),t) for a,b in zip(pts[:-1],pts[1:]) for t in np.arange(n)/n]+[np.array(pts[-1],float)])
def arch(m,yc,R,rad,lip=.010,deep=.045,m1='paint'):
    """round wheel opening with a rolled lip"""
    s=m.where(lambda c:(c[:,0]>.45)&(np.hypot(c[:,1]-yc,c[:,2]-R)<rad+.12)&(c[:,2]<R+rad+.12)); i,_=m.split(lambda P:np.hypot(P[:,1]-yc,P[:,2]-R)-rad,s); on=lambda a:abs(math.hypot(m.P[a][1]-yc,m.P[a][2]-R)-rad)<2e-3
    e=[(a,b) for a,b in m.boundary(i) if on(a) and on(b)]; m.drop(i); mp={}
    for a,b in e:
        for v in (a,b):
            if v not in mp: p=m.P[v]; d=V(0,yc-p[1],R-p[2]); d/=np.linalg.norm(d); m.P.append(p+V(-.010,0,0)+d*lip); m.P.append(p+V(-deep,0,0)+d*lip); mp[v]=(len(m.P)-2,len(m.P)-1)
        for k,mt in ((0,m1),(1,'liner')):
            A,B=(a,b) if k==0 else (mp[a][0],mp[b][0]); m.F.append([B,A,mp[a][k],mp[b][k]][::-1]); m.M.append(mt)
def well(q,yc,R,rad,x0,x1):
    a=np.linspace(-.25,math.pi+.25,40); q.merge(grid(np.array([[(x,yc+rad*math.cos(t),R+rad*math.sin(t)) for t in a] for x in (x0,(x0+x1)/2,x1)]),'liner')); d=Mesh(); d.P=[V(x0,yc,R)]+[V(x0,yc+rad*math.cos(t),R+rad*math.sin(t)) for t in a]; d.F=[[0,i+1,i+2] for i in range(len(a)-1)]; d.M=['liner']*len(d.F); q.merge(d)
def cut(m,sd,cond,eps=0):
    """faces inside a signed-distance shape, cut exactly on its edge"""
    s=m.where(cond); s=[i for i in s]; c=m.cen(s) if s else np.zeros((0,3)); k=sd(c)<.10 if s else []; s=[i for i,b in zip(s,k) if b]; return m.split(lambda P:sd(P)-eps,s)[0]
def groove(m,sd,cond,w=.0055,depth=.009,mat='shut',d=None):
    """shut line that follows a shape's edge"""
    s=m.where(cond); c=m.cen(s); s=[i for i,b in zip(s,np.abs(sd(c))<.06) if b]; a,_=m.split(lambda P:sd(P)-w/2,s); a,_=m.split(lambda P:-sd(P)-w/2,a)
    if a: m.recess(a,(lambda P:P-np.array(d)*depth) if d is not None else (lambda P:P-V(depth,0,0)),mat,mat)
    return a
def edge(m,ids,sd,off):
    """edges of a patch that run along an outline"""
    e=m.boundary(ids); A=np.array([m.P[a] for a,b in e]); C=np.array([m.P[b] for a,b in e]); k=(np.abs(sd(A)-off)<9e-4)&(np.abs(sd(C)-off)<9e-4); return np.stack([A[k],C[k]],1)
def lamp(q,c,n,r,kind='projector',ring='chrome',n_=30,depth=1.):
    """round lamp unit at c looking along n"""
    n=unit(n); u=unit(np.cross((0,0,1),n)) if abs(n[2])<.95 else V(1,0,0); v=np.cross(n,u); R=np.stack([u,v,n],1); put=lambda A:A@R.T+np.array(c)
    q.merge(revolve([(r,-.020*depth),(r,-.004),(r*.93,.004),(r*.75,.0095),(r*.45,.0135),(.0005,.0150)],n_,kind,'z').moved(put)); q.merge(revolve([(r*1.32,-.030*depth),(r*1.32,.002),(r*1.24,.006),(r*1.08,.004),(r*1.02,-.004),(r*1.0,-.022*depth)],n_,ring,'z').moved(put))
def reflector(q,c,n,r,bulb='projector',bowl='chrome',n_=30):
    n=unit(n); u=unit(np.cross((0,0,1),n)); v=np.cross(n,u); R=np.stack([u,v,n],1); put=lambda A:A@R.T+np.array(c)
    q.merge(revolve([(r,.004),(r*.94,.006),(r*.90,0),(r*.72,-.018),(r*.45,-.030),(r*.22,-.035),(.0005,-.036)],n_,bowl,'z').moved(put)); q.merge(revolve([(r*.24,-.036),(r*.24,-.012),(r*.18,-.004),(.0005,-.002)],20,bulb,'z').moved(put))
def tread(q,R,hw,r0,blocks=44):
    prof=[(r0-.004,-hw+.012),(r0+.016,-hw-.002),(lerp(r0,R,.45),-hw-.009),(R-.030,-hw-.004),(R-.010,-hw+.012)]; tr=[(-hw+.028,0)]
    for g in (-.60,-.2,.2,.60): c=g*hw; tr+=[(c-.005,0),(c-.004,-.008),(c+.004,-.008),(c+.005,0)]
    tr+=[(hw-.028,0)]; prof+=[(R+d-.0035*(x/hw)**2,x) for x,d in tr]+[(R-.010,hw-.012),(R-.030,hw+.004),(lerp(r0,R,.45),hw+.009),(r0+.016,hw+.002),(r0-.004,hw-.012)]; q.merge(revolve(prof,72,'tyre'))
    for k in range(blocks):
        for s in (-1,1): q.merge(box((0,0,0),(.028,.008,.004),'shut',.001,1).moved(lambda A:(A+V(s*(hw-.046),0,R-.0038))@rx(k/blocks*2*math.pi).T))
def brake(q,hw,r0,r=.150):
    q.merge(revolve([(.062,hw-.118),(r,hw-.118),(r,hw-.140),(.062,hw-.140)],52,'steel',close=True)); q.merge(revolve([(.001,hw-.112),(.078,hw-.112),(.080,hw-.146)],36,'satin')); q.merge(revolve([(.001,-.03),(r0-.03,-.03)],40,'liner'))
def caliper(r=.150,x=.0,mat='gloss'):
    a=np.linspace(-.45,.45,9)+math.pi*.5; P=[[(x+u,(r+w)*math.cos(t),(r+w)*math.sin(t)) for u,w in ((-.048,-.050),(-.048,.010),(-.034,.019),(.010,.019),(.022,.010),(.022,-.050))] for t in a]; q=grid(np.array(P),mat,closeu=True,flip=True); n=6; q.F+=[list(range(n)),[8*n+i for i in range(n)][::-1]]; q.M+=[mat]*2; return q.moved(lambda A:A@rx(-1.25).T)
