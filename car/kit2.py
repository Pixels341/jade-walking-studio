"""More shared pieces for the closed cars: a rounded glasshouse in one skin, raised frames, pockets, fins, five-door-gap tools."""
from kit import *
def bspline(C,ref,mid,step):
    """smooth skin through a padded net of control points (rows, columns, 3)"""
    nv,nu=C.shape[0]-2,C.shape[1]-2; basis=lambda t:np.array([(1-t)**3,3*t**3-6*t**2+4,-3*t**3+3*t**2+3*t+1,t**3])/6
    def params(n,dens): return [(i,j/dens[i]) for i in range(n-1) for j in range(dens[i])]+[(n-2,1.)]
    du=[max(2,int(round(l/step))) for l in np.linalg.norm(np.diff(C[ref,1:-1],axis=0),axis=1)]; dv=[max(3,int(round(l/step))) for l in np.linalg.norm(np.diff(C[1:-1,mid],axis=0),axis=1)]
    pu=params(nu,du); pv=params(nv,dv); Bu=np.zeros((len(pu),nu+2)); Bv=np.zeros((len(pv),nv+2))
    for r,(i,t) in enumerate(pu): Bu[r,i:i+4]=basis(t)
    for r,(i,t) in enumerate(pv): Bv[r,i:i+4]=basis(t)
    return np.einsum('vi,uj,ijk->vuk',Bv,Bu,C)
class House:
    """glasshouse. st: stations from the foot of the windscreen to the foot of the rear window, each
    (belt x, belt z, edge y, edge x, edge z, centre y, centre z); round_: how soft the roof edge is"""
    def __init__(s,st,round_=.045,bulge=.018,pw=2.5,step=.018,mid=None):
        s.st=np.array(st,float); cols=[]
        for bx,bz,ye,xe,ze,yc,zc in st:
            h=min(1,max(.02,(ze-bz)/.30)); B=V(bx,ye,bz); E=V(xe,ye,ze); L=np.linalg.norm(E-B); f=min(.42,round_/max(L,.05)); side=lambda t:lerp(B,E,t)+V(bulge*h*math.sin(math.pi*min(1,t))*1.0,0,0)
            tp=lambda u:V(xe*u,yc+(ye-yc)*u**pw,zc+(ze-zc)*u**pw); k=round_/xe
            cols.append([B,side(.33*(1-f)),side(.67*(1-f)),side(1-f),E,tp(1-k),tp(1-max(.24,2.4*k)),tp(.50),tp(.24),tp(0)])
        C=np.array(cols).transpose(1,0,2); m=V(-1,1,1); C=np.concatenate([2*C[:,:1]-C[:,1:2],C,2*C[:,-1:]-C[:,-2:-1]],1); C=np.concatenate([2*C[:1]-C[1:2],C,C[-2:-1]*m],0)
        s.S=bspline(C,6,mid or len(st)//2,step); s.S[-1,:,0]=0; dv=np.gradient(s.S,axis=0); du=np.gradient(s.S,axis=1); N=np.cross(du,dv); l=np.linalg.norm(N,axis=2); N/=np.maximum(l,1e-12)[...,None]; sg=np.where((N@V(0,0,1)+N[...,0])<0,-1,1); N*=sg[...,None]; N[l<1e-10]=V(1,0,0); N[-1,:,0]=0; s.N=N
        s.xe=pch(s.st[:,2],s.st[:,3]); s.ze=pch(s.st[:,2],s.st[:,4]); s.bx=pch(s.st[:,2],s.st[:,0]); s.bz=pch(s.st[:,2],s.st[:,1]); s.tree=None
    def mesh(s,off=0,mat='paint'):
        P=s.S-s.N*off; P[-1,:,0]=0; P[...,0]=np.maximum(P[...,0],0); q=grid(P,mat,flip=False); a=q.P[q.F[len(q.F)//2][0]]; f=q.F[len(q.F)//2]; n=np.cross(q.P[f[1]]-q.P[f[0]],q.P[f[2]]-q.P[f[0]])
        if n@(np.array(q.P[f[0]])-V(0,.3,.6))<0: q.flip()
        return q
    def skin(s):
        if s.tree is None: s.tree=Skin3(s.mesh())
        return s.tree
    def at(s,y,z,off=0):
        """point on the side at a place in the side view"""
        return s.skin().side(y,z,off)
    def side(s,c): return c[:,0]>s.xe(c[:,1])-.012
def pocket(m,sd,cond,dir_,depth,wall='gloss',bottom='gloss',ramp=.02,least=.15,lead=0):
    """faces inside a shape pushed in along a direction, with soft edges"""
    i=cut(m,sd,cond,lead)
    if i and ramp: a,b=m.split(lambda P:sd(P)-(lead-ramp),i); i=a+b
    if i: d=np.array(dir_,float); m.recess(i,lambda P:P+d*depth*np.clip((-(sd(P)-lead))/ramp,least,1)[:,None],wall,bottom)
    return i
def rim(m,sd,cond,a,b,lift,mat,bev=.004):
    """raised frame between two distances from a shape's edge (negative: inside it)"""
    i=cut(m,lambda P:sd(P)-b,cond); _,o=m.split(lambda P:sd(P)-a,i)
    if not o: return []
    N=m.normals(o,2); used=sorted({v for f in o for v in m.F[f]}); n=np.array([N[v] for v in used]); m.recess(o,lambda P:P+n*lift,mat,mat); return o
def follow(K,pts,off,view=None,n=6,closed=False):
    """a drawn line laid on the bodywork: pts in space, snapped to the skin"""
    return K.snap(crom(pts,n,closed),off)
def bar(q,path,r,mat,sq=(1,1),n=8,cap=True): q.merge(tube(np.array(path),r,n,mat,cap=cap,sq=sq))
def fin(q,pts,mat,th=.006):
    """thin blade: list of (root point, tip point) pairs"""
    A=np.array([p[0] for p in pts],float); B=np.array([p[1] for p in pts],float); d=B-A; t=np.gradient(A,axis=0); n=np.cross(t,d); n/=np.maximum(1e-9,np.linalg.norm(n,axis=1))[:,None]; h=n*th/2; G=np.array([A-h,B-h*.4,B+h*.4,A+h]); g=grid(G,mat,closev=True); k=len(A); g.F+=[[0,k,2*k,3*k],[k-1,4*k-1,3*k-1,2*k-1]]; g.M+=[mat]*2
    f=g.F[k//2]; nn=np.cross(g.P[f[1]]-g.P[f[0]],g.P[f[2]]-g.P[f[0]]); g=g.flip() if nn@(-n[k//2])<0 else g; q.merge(g)
def lipsweep(L,prof,mat,ylim,n=64,ends=None,row=0):
    """profile carried round the front (or rear) lower edge. prof(p, t): list of (outwards, height)"""
    r=L['rows'][row]; r=r[(r[:,1]<ylim if ylim<0 else r[:,1]>ylim)&(r[:,0]>=0)]; r=r if ylim<0 else r[::-1]; base=r[np.linspace(0,len(r)-1,n).astype(int)]; T=np.gradient(base,axis=0); N=np.stack([T[:,1],-T[:,0],0*T[:,0]],1); N/=np.maximum(1e-9,np.linalg.norm(N,axis=1))[:,None]; fw=V(.5,-1 if ylim<0 else 1,0); N=np.where(((N*fw).sum(1)<0)[:,None],-N,N); N[0]=fw*V(0,1,0); rows=[]
    for p,nn in zip(base,N): rows.append([p*V(1,1,0)+nn*a+V(0,0,z) for a,z in prof(p)])
    g=grid(np.array(rows),mat,closeu=True); k=len(rows[0]); e=len(g.P); g.F.append([e-k+i for i in range(k)]); g.M.append(mat); return g if ylim<0 else g.flip()
def bend(pts,r,n=4):
    """straight lines with small round corners"""
    P=np.array(pts,float); o=[P[0]]
    for a,b,c in zip(P[:-2],P[1:-1],P[2:]):
        u,v=a-b,c-b; k=min(r,np.linalg.norm(u)*.45,np.linalg.norm(v)*.45); p,q=b+u/np.linalg.norm(u)*k,b+v/np.linalg.norm(v)*k; o+=[lerp(lerp(p,b,t),lerp(b,q,t),t) for t in np.linspace(0,1,n)]
    o.append(P[-1]); return dense(o,3)
def whole(pts,n=5): return crom([*pts,*[(-x,y) for x,y in pts[-2:0:-1]]],n,True)          # half an outline, from the centre line round to the centre line, made whole
def patch(q,on,x0,x1,z0,z1,mat,off=0,dome=.004,nx=9,nz=6,flip=False,lip=.006):
    """flat lens on a curved panel: on(a, b, out) finds the surface; edges go back into the panel"""
    X=np.linspace(x0,x1,nx); Z=np.linspace(z0,z1,nz); P=np.array([[on(x,z,off+dome*(1-(2*i/(nx-1)-1)**6)*(1-(2*j/(nz-1)-1)**6)) for i,x in enumerate(X)] for j,z in enumerate(Z)]); q.merge(grid(P,mat,flip=flip))
    e=[(x,z0) for x in X]+[(x1,z) for z in Z[1:]]+[(x,z1) for x in X[::-1][1:]]+[(x0,z) for z in Z[::-1][1:-1]]; q.merge(grid(np.array([[on(a,b,off) for a,b in e],[on(a,b,off-lip-.010) for a,b in e]]),mat,closeu=True,flip=not flip))
def around(K,z,yc,rear=False,far=88,n=64,first=0,stop=None):
    """points round the end of the car at one height, from the middle to the side, and the outward direction at each"""
    o=[]; s=1 if rear else -1
    for a in np.radians(np.linspace(first,far,n)):
        d=V(math.sin(a),s*math.cos(a),0); h=K.hit(V(0,yc,z)+d*4,-d)
        if h is not None: o.append(h[0])
    P=np.array(o); P[0][0]=0 if first==0 else P[0][0]; P=P if stop is None else P[(P[:,1]>stop) if rear else (P[:,1]<stop)]; l=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]); t=np.linspace(0,l[-1],n); P=np.stack([np.interp(t,l,P[:,k]) for k in range(3)],1); T=np.gradient(P,axis=0); N=np.stack([-T[:,1],T[:,0],0*T[:,0]],1)*(-1 if rear else 1); N/=np.linalg.norm(N,axis=1)[:,None]
    if (N[len(N)//2]@V(.5,s,0))<0: N=-N
    if first==0: N[0]=V(0,s/max(.6,abs(N[1][1])),0)
    return P,N
def sweep(P,N,prof,mat,cap0=False):
    """profile carried along a path: prof(i, t) gives (outwards, up) pairs"""
    g=grid(np.array([[p+n*a+V(0,0,b) for a,b in prof(i,i/(len(P)-1))] for i,(p,n) in enumerate(zip(P,N))]),mat,closeu=True); k=len(prof(0,0)); e=len(g.P)
    g.F.append([e-k+i for i in range(k)]); g.M.append(mat)
    if cap0: g.F.append(list(range(k))[::-1]); g.M.append(mat)
    f=g.F[(len(P)//2)*k]; n=np.cross(g.P[f[1]]-g.P[f[0]],g.P[f[2]]-g.P[f[0]]); c=np.mean([g.P[(len(P)//2)*k+i] for i in range(k)],0); return g if n@(np.mean([g.P[a] for a in f],0)-c)>0 else g.flip()
def holed(q,R,hw,r0,dish,holes,g='alloy',wall=.030,bev=.0045,rows=(9,18),nseg=160):
    """wheel face with holes cut in it. dish(r): how far out the face lies; holes: closed outlines"""
    rr=np.concatenate([np.linspace(.0005,.060,rows[0]),np.linspace(.068,r0,rows[1])]); a=np.arange(nseg)/nseg*2*math.pi; d=grid(np.array([[(float(dish(r)),r*math.cos(t),r*math.sin(t)) for t in a] for r in rr]),g,closeu=True,flip=True); f=d.F[len(d.F)//2]
    if np.cross(np.array(d.P[f[1]])-d.P[f[0]],np.array(d.P[f[2]])-d.P[f[0]])[0]<0: d.flip()
    for pts in holes:
        c0=np.mean(pts,0); far=max(np.hypot(*(np.array(p)-c0)) for p in pts)+.03; o=Outline(pts); i=cut(d,lambda P:o(P)-bev,lambda c:np.hypot(c[:,1]-c0[0],c[:,2]-c0[1])<far); j,k=d.split(o,i); d.recess(k,lambda P:P-V(1,0,0)*bev*.9*np.clip(-(o(P)-bev)/bev,0,1)[:,None],g,g); e=[(np.array(d.P[a_]),np.array(d.P[b_])) for a_,b_ in d.boundary(j)]; d.drop(j)
        for a_,b_ in e: w=V(bev*.9,0,0); z=V(wall,0,0); q.add([a_-w,b_-w,b_-z,a_-z],[[0,1,2,3]],g)
    q.merge(d.clean())
def popups(L,LP,LH,POP,x0,x1,lamps,tall=.112,box_='satin'):
    """lamp pods under their lids, drawn lying down as when they are closed. lamps(q, f, w, h): what sits in the face"""
    K=L['skin']; q=Mesh(); lid=L['lid']; q.merge(lid); LH=np.array(LH,float); hy,hz=LH[1],LH[2]; turn=lambda A,a:(np.asarray(A)-LH)@rx(a).T+LH
    for a,b in L['lid_rim']: q.add([a,b,b-V(0,0,.012),a-V(0,0,.012)],[[0,1,2,3],[3,2,1,0]],'paint')
    P=turn(np.array(lid.P),-POP); lm=Mesh(); lm.P=[p for p in P]; lm.F=[list(f) for f in lid.F]; T_=Skin3(lm); up=Mesh(); e_=[p for p in P if x0-.01<p[0]<x1+.01]; yy=max(min(p[1] for p in e_ if abs(p[0]-x)<.03) for x in np.linspace(x0,x1,8))+.012; zt=min(T_.top(x,y_)[2] for x in np.linspace(x0,x1,9) for y_ in (yy+.004,yy+.03)); z1=zt-.024; z0=z1-tall
    up.merge(prism([(yy,z1+.012),(yy,z0-.010),(yy+.05,z0-.016),(hy-.02,hz-.034),(hy-.01,hz-.022)],(1,2,0),x0,x1,box_,.003)); o=(lerp(x0,x1,.5),yy-.001,(z0+z1)/2); lamps(up,lambda a,b,c:V(o[0]+a,o[1]-c,o[2]+b),x1-x0,tall); L['lamp_at']=(o[0],o[2],o[1]); q.merge(up.moved(lambda A:turn(A,POP))); return q
def lidcut(m,L,LP,cond):
    """cuts a lamp lid free from the bodywork and walls the hole"""
    lo=Outline(LP,(0,1)); s=m.where(cond); ins,rest=m.split(lambda P:lo(P)+.0024,s); strip,rest=m.split(lambda P:lo(P)-.0024,rest); L['lid']=m.copy(ins); L['lid_rim']=edge(m,ins,lo,-.0024); L['lid_hole']=edge(m,rest,lo,.0024); m.drop(ins); m.drop(strip)
def lidhole(q,L,LP,floor):
    for a,b in L['lid_hole']: q.add([a,b,b*V(1,1,0)+V(0,0,floor),a*V(1,1,0)+V(0,0,floor)],[[0,1,2,3],[3,2,1,0]],'shut')
    q.merge(prism([(p[0],p[1]) for p in LP],(0,1,2),floor-.006,floor,'shut'))
def sealed(q,c,r,n=(0,-1,0),ring='chrome',bezel=1.13,ribs=11):
    """round sealed-beam lamp with a ribbed lens"""
    n=unit(n); u=unit(np.cross((0,0,1),n)); v=np.cross(n,u); M=np.stack([u,v,n],1); put=lambda A:A@M.T+np.array(c,float)
    q.merge(revolve([(r*bezel,-.050),(r*bezel,.004),(r*(bezel-.04),.009),(r*1.0,.004),(r*.97,-.004)],44,ring,'z').moved(put)); q.merge(revolve([(r*.98,-.002),(r*.80,-.016),(r*.50,-.030),(r*.20,-.036),(.0005,-.037)],40,'chrome','z').moved(put)); q.merge(revolve([(r*.22,-.036),(r*.21,-.018),(r*.14,-.010),(.0005,-.008)],20,'projector','z').moved(put)); q.merge(revolve([(r*.985,0),(r*.80,.008),(r*.5,.014),(.0005,.0165)],40,'clear','z').moved(put))
    for x in np.linspace(-.86,.86,ribs): h=math.sqrt(max(0,1-x*x))*.95; q.merge(tube(np.array([put(np.array([V(x*r,t*h*r,.0168*(1-(x*x+t*t*h*h))+.0005)]))[0] for t in np.linspace(-1,1,7)]),.0007,4,'chrome',cap=False))
def screen(K,q,base,head,zt,arch_=.026,back=.010,frame='chrome',w=(.013,.012),n=26,lift=.004):
    """windscreen between a curve on the bodywork and a curve overhead (half, from the middle outwards); returns glass and its pillar and header lines"""
    t=np.linspace(0,1,n); rs=lambda c:(lambda c,l:np.stack([np.interp(t,l/l[-1],c[:,k]) for k in (0,1)],1))(c,np.concatenate([[0],np.cumsum(np.hypot(*np.diff(c,axis=0).T))])); b=rs(crom(base,8)); u=rs(crom(head,8)); zb=np.array([K.top(a,c)[2] for a,c in b])+lift; z1=np.array([zt(x) for x in u[:,0]]); G=[]
    for s in np.linspace(0,1,16): p=lerp(b,u,s); G.append(np.c_[p[:,0],p[:,1]-back*math.sin(math.pi*s),lerp(zb,z1,s)+arch_*math.sin(math.pi*s)*(1-.55*t**2)])
    G=np.array(G); glass=grid(G,'glass',flip=True); q.merge(tube(G[0]+V(0,0,.002),w[0],8,frame,sq=(1,.8))); pil=G[:,-1]; top_=G[-1][::-1]; path=np.concatenate([pil[:-1],top_]); path[-1][0]=0; q.merge(tube(path,w[1],12,frame,cap=False,sq=(1.0,1.2))); inn=path+np.array([V(-.010,.016,-.004) if i<len(pil)-1 else V(0,.018,-.004) for i in range(len(path))]); inn[:,0]=np.maximum(inn[:,0],0); q.merge(tube(inn,w[1]*1.0,12,'satin',cap=False,sq=(.9,1.2))); return glass,pil,top_
def whitewall(q,R,hw,r0,a,b,mat='white'):
    """light ring on the outside of a tyre, from radius a to b"""
    pr=pch([r0+.016,lerp(r0,R,.45),R-.030],[hw+.002,hw+.009,hw+.004]); q.merge(revolve([(a-.002,float(pr(a))-.002),*[(r,float(pr(r))+.0016) for r in np.linspace(a,b,6)],(b+.002,float(pr(b))-.002)],72,mat).flip())
def rrect(w,h,p=.24,n=44): return [(w/2*math.copysign(abs(math.cos(t))**p,math.cos(t)),h/2*math.copysign(abs(math.sin(t))**p,math.sin(t))) for t in np.arange(n)/n*2*math.pi]
def boxlamp(q,c,w,h,dirx=0,bulb='projector',ribs=9,clear=True):
    """square sealed-beam lamp looking forwards at c; dirx: how much it is swept back towards the side"""
    f=lambda a,b,o:V(c[0]+a,c[1]+dirx*a-o,c[2]+b); ring=lambda s,o:[f(a*s,b*s,o) for a,b in rrect(w,h)]
    q.merge(grid(np.array([ring(1.05,-.030),ring(1.05,.004),ring(.985,.006),ring(.955,.0)]),'gloss',closeu=True)); q.merge(grid(np.array([ring(.955,0),ring(.84,-.013),ring(.58,-.026),ring(.26,-.033),ring(.02,-.035)]),'chrome',closeu=True))
    q.merge(revolve([(.031,-.006),(.030,.005),(.019,.012),(.0005,.014)],24,bulb,'y').moved(lambda A:A*V(1,-1,1)+f(0,0,-.024)).flip())
    if clear: q.merge(grid(np.array([ring(.965,.003),ring(.6,.007),ring(.02,.0085)]),'clear',closeu=True)); [q.merge(tube(np.array([f(x*w/2,-h*.44,.0068),f(x*w/2,h*.44,.0068)]),.0006,4,'chrome',cap=False)) for x in np.linspace(-.82,.82,ribs)]
