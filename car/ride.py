"""Shared shapes for the dirt bike and the four-wheeler. Everything here is in the car's frame: x left, y up, z forward."""
import numpy as np, math
from geo import *
TAU=2*math.pi
def world(q): return q.moved(lambda A:np.stack([A[:,0],-A[:,2],A[:,1]],1))
def at(q,p=(0,0,0),R=None): return q.moved(lambda A:(A@R.T if R is not None else A)+V(*p))
def both(q,o): q.merge(o); q.merge(o.mirrored()); return q
def curve(p,n=6): return crom(p,n) if len(p)>2 else np.array(p,float)
def bar(p,r,m,n=12,k=6,sq=None,cap=True): 
    c=curve(p,k); return tube(c,r if np.isscalar(r) else np.interp(np.linspace(0,1,len(c)),np.linspace(0,1,len(r)),r),n,m,cap,sq)
def loft(rings,m,cap=True):
    R=np.array(rings,float); q=grid(R,m,closeu=True); n=R.shape[1]
    if cap: o=(len(R)-1)*n; q.F+=[list(range(n))[::-1],[o+i for i in range(n)]]; q.M+=[m]*2
    return q
def sec(z,y,w,h,p=.5,n=36,low=None,lean=0):
    """a rounded cross-section at z: half width w, half height h; low: half width at the bottom"""
    out=[]
    for t in np.arange(n)/n*TAU:
        c,s=math.cos(t),math.sin(t); a=math.copysign(abs(c)**p,c); b=math.copysign(abs(s)**p,s); k=w if low is None else lerp(low,w,(b+1)/2); out.append((a*k,y+b*h,z+lean*b*h))
    return out
def shell(top,bot,m,th=.0045,nu=5,nv=9,bulge=0,out=(1,0,0),shape=1.):
    """a curved plate between an upper and a lower edge"""
    a,b=curve(top,nu),curve(bot,nu); k=max(len(a),len(b)); f=lambda c:np.stack([np.interp(np.linspace(0,1,k),np.linspace(0,1,len(c)),c[:,i]) for i in range(3)],1); a,b=f(a),f(b); o=np.array(out,float); o/=np.linalg.norm(o)
    P=np.array([[lerp(a[i],b[i],v)+o*bulge*math.sin(math.pi*v)**shape*(.35+.65*math.sin(math.pi*(.12+.76*i/(k-1)))) for v in np.linspace(0,1,nv)] for i in range(k)])
    du=np.gradient(P,axis=0); dv=np.gradient(P,axis=1); n=np.cross(du,dv); n/=np.maximum(1e-9,np.linalg.norm(n,axis=2))[...,None]
    if (n.reshape(-1,3)@o).mean()<0: n=-n
    Q=P-n*th; q=grid(P,m); q.merge(grid(Q,m,flip=True)); K,W=P.shape[:2]
    def rim(I): 
        s=len(q.P); q.P+=[P[i] for i in I]+[Q[i] for i in I]; c=len(I); q.F+=[[s+j,s+j+1,s+c+j+1,s+c+j] for j in range(c-1)]; q.M+=[m]*(c-1)
    rim([(i,0) for i in range(K)]); rim([(i,W-1) for i in range(K)][::-1]); rim([(0,j) for j in range(W)][::-1]); rim([(K-1,j) for j in range(W)]); return q
def disc(r0,r1,x0,x1,m,n=48,holes=0,hr=.006,hc=None):
    q=revolve([(r0,x0),(r1,x0),(r1,x1),(r0,x1)],n,m,close=True)
    if holes:
        for k in range(holes):
            for j,rr in enumerate(np.linspace(r0+.016,r1-.012,3)): a=(k+.33*j)/holes*TAU; q.merge(at(revolve([(.0005,-.0012),(hr*.72,-.0012),(hr*.72,x1-x0+.0012),(.0005,x1-x0+.0012)],10,'shut'),(x0,rr*math.cos(a),rr*math.sin(a))))
    return q
def bolt(p,ax='x',r=.007,h=.005,m='steel',s=1):
    q=revolve([(.0005,0),(r,0),(r,h*.8),(r*.86,h),(.0005,h)],6,m) if ax=='x' else revolve([(.0005,0),(r,0),(r,h*.8),(r*.86,h),(.0005,h)],6,m,ax); q=q if s>0 else q.moved(lambda A:-A); return at(q,p)
def spring(a,b,R,r,turns,m='paint',n=8):
    a,b=V(*a),V(*b); d=b-a; L=np.linalg.norm(d); d/=L; u=np.cross(d,V(1,0,0)); u/=np.linalg.norm(u); w=np.cross(d,u); t=np.linspace(0,1,int(turns*18)); return tube(np.array([a+d*L*k+R*(u*math.cos(TAU*turns*k)+w*math.sin(TAU*turns*k)) for k in t]),r,n,m)
def rod(a,b,r,m,n=18,r2=None): return tube(np.array([a,lerp(V(*a),V(*b),.5),b],float),[r,r if r2 is None else (r+r2)/2,r if r2 is None else r2],n,m)
def knobby(R,hw,r0,rows,count,h=.013,crown=.35,rim='alloy',side='tyre'):
    """tyre with separate rubber blocks. rows: (across -1..1, half width, half length, every other one)"""
    q=Mesh(); base=R-h; prof=[(r0,-hw*.62),(r0+.010,-hw*.80),(lerp(r0,base,.42),-hw*1.0),(lerp(r0,base,.76),-hw*.96)]
    top=lambda u:base-crown*hw*(1-math.sqrt(max(0,1-(u*.94)**2)))
    prof+=[(top(u),u*hw*.94) for u in np.linspace(-1,1,17)]+[(lerp(r0,base,.76),hw*.96),(lerp(r0,base,.42),hw*1.0),(r0+.010,hw*.80),(r0,hw*.62)]; q.merge(revolve(prof,96,'tyre',close=True))
    for u,w,l,phase in rows:
        tilt=math.asin(max(-1,min(1,u*.94)))*min(1,crown*1.25)
        for k in range(count):
            a=(k+phase)/count*TAU; b=box((0,0,0),(2*w,h*1.5,2*l),'tyre',.0018,1,taper=None); M=rx(a)@rz(-tilt)
            r=top(u)+h*.42; c=rx(a)@V(u*hw*.94,r,0); q.merge(b.moved(lambda A,M=M,c=c:A@M.T+c))
    return q
def spokes(r0,r1,x0,x1,n=36,r=.0019,m='steel'):
    q=Mesh()
    for k in range(n):
        s=1 if k%2 else -1; a=k/n*TAU; b=a+(.32 if k%4<2 else -.32); q.merge(tube(np.array([(s*x0,r0*math.cos(b),r0*math.sin(b)),(s*x1,r1*math.cos(a),r1*math.sin(a))]),r,5,m)); q.merge(at(revolve([(.0005,-.004),(.0034,-.004),(.0034,.010),(.0005,.010)],6,'steel','z').moved(lambda A:A@np.stack([V(1,0,0),V(0,0,-1),V(0,1,0)],0)),(s*x1,(r1-.006)*math.cos(a),(r1-.006)*math.sin(a))))
    return q
def rimring(r,hw,m='rim'): return revolve([(r-.010,-hw*.55),(r+.004,-hw),(r+.011,-hw),(r+.011,-hw+.004),(r-.001,-hw*.62),(r-.001,hw*.62),(r+.011,hw-.004),(r+.011,hw),(r+.004,hw),(r-.010,hw*.55),(r-.013,0)],72,m,close=True)
def fix(o):
    import bmesh; b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(o.data); b.free(); return o
