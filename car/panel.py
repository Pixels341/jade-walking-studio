"""Plastic panels with printed graphics. A panel is an outline in two coordinates, a surface that carries it, and polygons
printed on it. Everything is cut exactly along the edges of the print, so the graphics stay sharp at any distance."""
import numpy as np, math
from geo import Mesh, V, crom
def rnd(P,r=.012,n=5):
    """rounds the corners of an outline; r: one radius, or one for every corner"""
    P=[np.array(p[:2],float) for p in P]; k=len(P); R=[r]*k if np.isscalar(r) else r; out=[]
    for i,p in enumerate(P):
        a,b=P[i-1]-p,P[(i+1)%k]-p; la,lb=np.linalg.norm(a),np.linalg.norm(b); d=min(R[i],la*.45,lb*.45)
        if d<1e-4: out.append(p); continue
        A,B=p+a/la*d,p+b/lb*d; out+=[(1-t)**2*A+2*t*(1-t)*p+t*t*B for t in np.linspace(0,1,n)]
    return out
def fine(P,step):
    """points along the edge, always counter-clockwise: the cutting below needs that"""
    if sum(P[i-1][0]*P[i][1]-P[i][0]*P[i-1][1] for i in range(len(P)))<0: P=list(P)[::-1]
    out=[]; k=len(P)
    for i in range(k):
        a,b=np.array(P[i],float),np.array(P[(i+1)%k],float); m=max(1,int(math.ceil(np.linalg.norm(b-a)/step))); out+=[a+(b-a)*j/m for j in range(m)]
    return np.array(out)
def inside(P,q):
    c=np.zeros(len(q),bool); n=len(P)
    for i in range(n):
        a,b=P[i],P[i-1]; k=(a[1]>q[:,1])!=(b[1]>q[:,1])
        if abs(b[1]-a[1])>1e-12: c^=k&(q[:,0]<(b[0]-a[0])*(q[:,1]-a[1])/(b[1]-a[1])+a[0])
    return c
def far(P,q):
    d=np.full(len(q),9.)
    for i in range(len(P)):
        a,b=P[i-1],P[i]; e=b-a; L=max(1e-12,e@e); t=np.clip(((q-a)@e)/L,0,1); d=np.minimum(d,np.linalg.norm(q-a-t[:,None]*e,axis=1))
    return d
def panel(out,surf,m,dec=(),th=.004,step=.014,curl=.0035,r=.011,face=(1,0,0),back=None):
    """out: outline [(a,b)], surf(a,b) -> points, dec: [(polygon, material)], later ones on top, face: roughly where the outside looks"""
    from mathutils.geometry import delaunay_2d_cdt; from mathutils import Vector
    O=fine(out,step); lo,hi=O.min(0),O.max(0); A,B=np.meshgrid(np.arange(lo[0],hi[0],step),np.arange(lo[1],hi[1],step*.87)); A=A+(np.arange(A.shape[0])%2)[:,None]*step/2; G=np.stack([A.ravel(),B.ravel()],1); G=G[inside(O,G)]; G=G[far(O,G)>step*.45]
    pts=[*O]; faces=[list(range(len(O)))]; mats=[]
    for poly,c in dec:
        P=fine(poly,step*1.4); 
        if not (inside(O,P).any() or inside(P,O).any()): continue
        faces.append(list(range(len(pts),len(pts)+len(P)))); pts+=[*P]; mats.append(c)
    # rows of extra points along the edge, so that it can curl in
    pts+=[*G]; v,_,F,_,_,of=delaunay_2d_cdt([Vector((float(p[0]),float(p[1]))) for p in pts],[],faces,1,1e-6,True); q=np.array([[p[0],p[1]] for p in v]); K=[(f,ids) for f,ids in zip(F,of) if 0 in ids]
    h=1e-4; P=surf(q[:,0],q[:,1]); da=surf(q[:,0]+h,q[:,1])-surf(q[:,0]-h,q[:,1]); db=surf(q[:,0],q[:,1]+h)-surf(q[:,0],q[:,1]-h); n=np.cross(da,db); n/=np.maximum(1e-12,np.linalg.norm(n,axis=1))[:,None]; f=np.array(face,float)
    if (n@f).mean()<0: n=-n
    d=np.clip(1-far(O,q)/r,0,1); P=P-n*(curl*d*d)[:,None]; N=len(P); s=Mesh(); tri=[]; T=[]
    for f_,ids in K:
        a,b,c=[P[i] for i in f_[:3]]; w=np.cross(b-a,c-a); f_=list(f_) if w@n[f_[0]]>=0 else list(f_)[::-1]; k=max(ids); tri.append(f_); T.append(m if k==0 else mats[k-1])
    s.P=[*P]+[*(P-n*th)]; s.F=[list(f) for f in tri]+[[i+N for i in f[::-1]] for f in tri]; s.M=T+[back or m]*len(tri); E={}
    for f_ in tri:
        for i,a in enumerate(f_): b=f_[(i+1)%len(f_)]; E[(a,b)]=E.get((a,b),0)+1
    for (a,b) in E:
        if (b,a) not in E: s.F.append([b,a,a+N,b+N]); s.M.append(back or m)
    return s
def seg(p,q,w):
    p,q=np.array(p,float),np.array(q,float); d=(q-p)/max(1e-9,np.linalg.norm(q-p)); n=np.array([-d[1],d[0]])*w/2; p=p-d*w/2; q=q+d*w/2; return [p+n,q+n,q-n,p-n]
GLYPH={'M':[(0,0,0,1.4),(0,1.4,.55,.55),(.55,.55,1.1,1.4),(1.1,1.4,1.1,0)],'U':[(0,1.4,0,0),(0,0,1,0),(1,0,1,1.4)],'D':[(0,0,0,1.4),(0,1.4,.72,1.4),(.72,1.4,1,1.12),(1,1.12,1,.28),(1,.28,.72,0),(.72,0,0,0)],'L':[(0,1.4,0,0),(0,0,.85,0)],'A':[(0,0,.42,1.4),(.42,1.4,.62,1.4),(.62,1.4,1.04,0),(.22,.48,.82,.48)],'R':[(0,0,0,1.4),(0,1.4,.95,1.4),(.95,1.4,.95,.72),(.95,.72,0,.72),(.45,.72,1,0)],'K':[(0,0,0,1.4),(.05,.62,.95,1.4),(.32,.86,1,0)],'1':[(.45,0,.45,1.4),(.45,1.4,.1,1.1)],'2':[(0,1.4,1,1.4),(1,1.4,1,.7),(1,.7,0,.7),(0,.7,0,0),(0,0,1,0)],'5':[(1,1.4,0,1.4),(0,1.4,0,.75),(0,.75,1,.75),(1,.75,1,0),(1,0,0,0)]}
def text(s,at,high,m,way=1,turn=0,slant=.28,bold=.30,gap=.42):
    """letters as polygons. way: 1 when reading goes along +a, -1 when it goes along -a; turn: how the line rises, radians"""
    u=high/1.4; x=0; out=[]; c,k=math.cos(turn),math.sin(turn)
    for ch in s:
        g=GLYPH.get(ch); wide=max(max(a[0],a[2]) for a in g) if g else .6
        for a in g or []:
            P=[(p[0]+x+p[1]*slant,p[1]) for p in seg(a[:2],a[2:],bold)]; out.append(([(at[0]+way*u*(p[0]*c-p[1]*k),at[1]+u*(p[0]*k+p[1]*c)) for p in P],m))
        x+=wide+gap
    return out
def wide(s,high,gap=.42): return high/1.4*sum((max(max(a[0],a[2]) for a in GLYPH[c]) if c in GLYPH else .6)+gap for c in s)
def checks(a,b,c,d,nu,nv,m,odd=0):
    """a chequered field between four corners (a-b along the bottom, d-c along the top)"""
    a,b,c,d=[np.array(p,float) for p in (a,b,c,d)]; f=lambda u,v:(a*(1-u)+b*u)*(1-v)+(d*(1-u)+c*u)*v
    return [([f(i/nu,j/nv),f((i+1)/nu,j/nv),f((i+1)/nu,(j+1)/nv),f(i/nu,(j+1)/nv)],m) for i in range(nu) for j in range(nv) if (i+j+odd)%2==0]
def hatch(a,b,c,d,n,m,k0=.75,k1=.15):
    """lines from a-b to d-c that get thinner: k0 and k1 are how much of the gap the first and the last one fill"""
    a,b,c,d=[np.array(p,float) for p in (a,b,c,d)]; out=[]
    for i in range(n): t=i/n; w=(k0+(k1-k0)*i/max(1,n-1))/n; out.append(([a+(b-a)*t,a+(b-a)*(t+w),d+(c-d)*(t+w),d+(c-d)*t],m))
    return out
