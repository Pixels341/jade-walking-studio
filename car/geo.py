"""Small polygon-mesh toolkit used to model the car: exact cuts, recesses, lofts, sweeps."""
import numpy as np, math
V=lambda *a:np.array(a,float)
def smooth(t): t=np.clip(t,0,1); return t*t*(3-2*t)
def lerp(a,b,t): return a+(b-a)*t
def pch(xs,ys):
    """monotone-friendly smooth curve through key values"""
    xs=np.array(xs,float); ys=np.array(ys,float); h=np.diff(xs); d=np.diff(ys)/h; m=np.zeros(len(xs)); m[0]=d[0]; m[-1]=d[-1]
    for i in range(1,len(xs)-1):
        if d[i-1]*d[i]>0: w1=2*h[i]+h[i-1]; w2=h[i]+2*h[i-1]; m[i]=(w1+w2)/(w1/d[i-1]+w2/d[i])
    def f(x):
        x=np.asarray(x,float); i=np.clip(np.searchsorted(xs,x)-1,0,len(h)-1); t=np.clip((x-xs[i])/h[i],0,1); H=h[i]
        return (2*t**3-3*t**2+1)*ys[i]+(t**3-2*t**2+t)*H*m[i]+(-2*t**3+3*t**2)*ys[i+1]+(t**3-t**2)*H*m[i+1]
    return f
def crom(pts,n,closed=False):
    """dense Catmull-Rom curve through points"""
    P=np.array(pts,float); k=len(P); out=[]
    segs=k if closed else k-1
    for i in range(segs):
        g=lambda j:P[j%k] if closed else (P[j] if 0<=j<k else (2*P[0]-P[1] if j<0 else 2*P[-1]-P[-2]))
        a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for t in np.arange(n)/n: out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    if not closed: out.append(P[-1])
    return np.array(out)

class Mesh:
    def __init__(s): s.P=[]; s.F=[]; s.M=[]
    def add(s,P,F,m):
        o=len(s.P); s.P.extend(np.asarray(p,float) for p in P); ids=range(len(s.F),len(s.F)+len(F)); s.F.extend([i+o for i in f] for f in F); s.M.extend([m]*len(F)); return list(ids)
    def merge(s,o,m=None):
        k=len(s.P); s.P.extend(o.P); s.F.extend([i+k for i in f] for f in o.F); s.M.extend(o.M if m is None else [m]*len(o.F)); return s
    def moved(s,fn):
        q=Mesh(); A=fn(np.array(s.P)); q.P=[p for p in A]; q.F=[list(f) for f in s.F]; q.M=list(s.M); return q
    def flip(s): s.F=[f[::-1] for f in s.F]; return s
    def mirrored(s): return s.moved(lambda A:A*V(-1,1,1)).flip()
    def cen(s,ids=None):
        fs=s.F if ids is None else [s.F[i] for i in ids]; n=np.fromiter((len(f) for f in fs),int,len(fs)); P=s.arr(); k=np.fromiter((a for f in fs for a in f),int,int(n.sum())); st=np.concatenate([[0],np.cumsum(n)[:-1]]); return np.add.reduceat(P[k],st,axis=0)/n[:,None]
    def arr(s):
        c=getattr(s,'_c',None); n=len(s.P)
        if c is None or len(c)>n or (n and (c[-1]!=s.P[len(c)-1]).any()): s._c=np.array(s.P); return s._c
        if len(c)<n: s._c=np.concatenate([c,np.array(s.P[len(c):])])
        return s._c
    def where(s,cond,ids=None):
        ids=list(range(len(s.F))) if ids is None else list(ids); ids=[i for i in ids if len(s.F[i])]
        if not ids: return []
        c=s.cen(ids); k=cond(c); return [i for i,b in zip(ids,k) if b]
    # --- exact cut by an implicit function; returns (inside, outside) face ids of the selection
    def split(s,f,ids,eps=2e-5):
        ids=[i for i in ids if len(s.F[i])]
        if not ids: return [],[]
        used=np.unique(np.concatenate([s.F[i] for i in ids])); P=np.array([s.P[i] for i in used]); val=dict(zip(used.tolist(),f(P).tolist())); cut={}; ins=[]; out=[]
        def on(a,b):
            k=(a,b) if a<b else (b,a)
            if k not in cut:
                va,vb=val[k[0]],val[k[1]]; t=va/(va-vb); p=s.P[k[0]]*(1-t)+s.P[k[1]]*t
                for _ in range(3):   # refine on curved functions
                    v=float(f(p[None])[0])
                    if abs(v)<1e-6: break
                    if (v<0)==(va<0): va,t0=v,t; t=t+(1-t)*va/(va-vb) if va!=vb else t
                    else: vb=v; t=t*val[k[0]]/(val[k[0]]-v) if val[k[0]]!=v else t
                    t=min(max(t,1e-4),1-1e-4); p=s.P[k[0]]*(1-t)+s.P[k[1]]*t
                s.P.append(p); cut[k]=len(s.P)-1; val[cut[k]]=0.
            return cut[k]
        for i in ids:
            F=s.F[i]; v=[0. if abs(val[a])<eps else val[a] for a in F]
            if max(v)<=0: ins.append(i); continue
            if min(v)>=0: out.append(i); continue
            A=[];B=[]
            for j,a in enumerate(F):
                b=F[(j+1)%len(F)]; x,y=v[j],v[(j+1)%len(F)]
                if x<=0: A.append(a)
                if x>=0: B.append(a)
                if x*y<0: c=on(a,b); A.append(c); B.append(c)
            if len(A)<3: out.append(i); continue
            if len(B)<3: ins.append(i); continue
            s.F[i]=A; ins.append(i); s.F.append(B); s.M.append(s.M[i]); out.append(len(s.F)-1)
        if cut:
            touched={k[0] for k in cut}|{k[1] for k in cut}; done=set(ids)
            for i,F in enumerate(s.F):
                if touched.isdisjoint(F) or i in done: continue
                G=[]
                for j,a in enumerate(F):
                    b=F[(j+1)%len(F)]; G.append(a); k=(a,b) if a<b else (b,a)
                    if k in cut and cut[k] not in F: G.append(cut[k])
                s.F[i]=G
        return ins,out
    def poly(s,pts,ax,ids):
        """faces inside a convex polygon seen along one axis; cut exactly on its edges"""
        q=np.array(pts,float); area=sum(q[i][0]*q[(i+1)%len(q)][1]-q[(i+1)%len(q)][0]*q[i][1] for i in range(len(q)))
        if area<0: q=q[::-1]
        a,b=ax; lo=q.min(0)-.05; hi=q.max(0)+.05
        cur=s.where(lambda c:(c[:,a]>lo[0])&(c[:,a]<hi[0])&(c[:,b]>lo[1])&(c[:,b]<hi[1]),ids)
        for i in range(len(q)):
            p,r=q[i],q[(i+1)%len(q)]; d=r-p; L=math.hypot(*d)
            if L<1e-9: continue
            n=(d[1]/L,-d[0]/L); cur,_=s.split(lambda P,p=p,n=n:(P[:,a]-p[0])*n[0]+(P[:,b]-p[1])*n[1],cur)
        return cur
    def line(s,curve,ax,width,ids,reach=.0):
        """thin strip that follows a smooth curve seen along one axis"""
        a,b=ax; c=np.array(curve,float)
        def sd(P):
            q=P[:,[a,b]]; best=np.full(len(q),9.); sg=np.zeros(len(q))
            for p,r in zip(c[:-1],c[1:]):
                d=r-p; L=d@d
                if L<1e-12: continue
                t=np.clip(((q-p)@d)/L,0,1); e=q-(p+t[:,None]*d); D=np.hypot(e[:,0],e[:,1]); k=D<best-1e-9; best=np.where(k,D,best); sg=np.where(k,np.sign(d[0]*(q[:,1]-p[1])-d[1]*(q[:,0]-p[0])),sg)
            return best*np.where(sg==0,1,sg)
        lo=c.min(0)-.06; hi=c.max(0)+.06
        cur=s.where(lambda C:(C[:,a]>lo[0])&(C[:,a]<hi[0])&(C[:,b]>lo[1])&(C[:,b]<hi[1]),ids)
        # stop at the ends
        for p,r in ((c[0],c[1]),(c[-1],c[-2])):
            d=(r-p)/np.linalg.norm(r-p); near=s.where(lambda C:np.hypot(C[:,a]-p[0],C[:,b]-p[1])<.08,cur); rest=set(cur)-set(near)
            i,o=s.split(lambda P:-(P[:,a]-p[0])*d[0]-(P[:,b]-p[1])*d[1],near); cur=list(rest)+i
        cur,_=s.split(lambda P:sd(P)-width/2,cur); cur,_=s.split(lambda P:-sd(P)-width/2,cur)
        P=s.arr(); return [i for i in cur if abs(sd(P[s.F[i]].mean(0)[None])[0])<width/2+1e-4]
    def boundary(s,ids):
        cnt={}
        for i in ids:
            F=s.F[i]
            for j,a in enumerate(F):
                b=F[(j+1)%len(F)]; k=(min(a,b),max(a,b)); cnt.setdefault(k,[]).append((a,b))
        return [v[0] for v in cnt.values() if len(v)==1]
    def normals(s,ids,passes=6):
        """smoothed outward direction for every vertex of a patch"""
        N={}; nb={}
        for i in ids:
            f=s.F[i]; p=[s.P[a] for a in f]; n=np.zeros(3)
            for k in range(1,len(p)-1): n+=np.cross(p[k]-p[0],p[k+1]-p[0])
            for a in f: N[a]=N.get(a,0)+n; nb.setdefault(a,set()).update(f)
        N={a:v/max(1e-12,np.linalg.norm(v)) for a,v in N.items()}
        for _ in range(passes):
            Q={a:sum(N[b] for b in nb[a]) for a in N}; N={a:v/max(1e-9,np.linalg.norm(v)) for a,v in Q.items()}
        return N
    def recessn(s,ids,depth,wall,bottom=None,flat=.35):
        """push a patch in along its own smoothed normal"""
        ids=[i for i in ids if len(s.F[i])]; N=s.normals(ids); used=sorted({a for i in ids for a in s.F[i]}); D=np.array([N[a] for a in used])*V(1,1,flat); D/=np.linalg.norm(D,axis=1)[:,None]
        return s.recess(ids,lambda P:P-D*depth,wall,bottom)
    def recess(s,ids,move,wall,bottom=None,skipx0=True):
        """push faces in and close the sides"""
        ids=[i for i in ids if len(s.F[i])]; edge=s.boundary(ids); used=sorted({a for i in ids for a in s.F[i]}); P=np.array([s.P[i] for i in used]); Q=move(P); m={}
        for a,q in zip(used,Q): s.P.append(q); m[a]=len(s.P)-1
        for i in ids: s.F[i]=[m[a] for a in s.F[i]]; s.M[i]=bottom or s.M[i]
        new=[]
        for a,b in edge:
            if skipx0 and abs(s.P[a][0])<1e-5 and abs(s.P[b][0])<1e-5: continue
            s.F.append([a,b,m[b],m[a]]); s.M.append(wall); new.append(len(s.F)-1)
        return new
    def drop(s,ids):
        for i in ids: s.F[i]=[]
    def copy(s,ids,off=None,m=None):
        q=Mesh(); mp={}
        for i in ids:
            if not s.F[i]: continue
            for a in s.F[i]:
                if a not in mp: mp[a]=len(q.P); q.P.append(s.P[a].copy())
            q.F.append([mp[a] for a in s.F[i]]); q.M.append(m or s.M[i])
        if off is not None and q.P: q.P=[p for p in off(np.array(q.P))]
        return q
    def paint(s,ids,m):
        for i in ids: s.M[i]=m
    def clean(s):
        k=[i for i,f in enumerate(s.F) if len(f)>2]; s.F=[s.F[i] for i in k]; s.M=[s.M[i] for i in k]; return s

# ------------------------------------------------------------------ primitives
def grid(P,m,closeu=False,closev=False,flip=False):
    P=np.asarray(P); nv,nu=P.shape[:2]; F=[]
    for v in range(nv-(0 if closev else 1)):
        for u in range(nu-(0 if closeu else 1)):
            a=v*nu+u; b=v*nu+(u+1)%nu; c=((v+1)%nv)*nu+(u+1)%nu; d=((v+1)%nv)*nu+u; F.append([a,d,c,b] if flip else [a,b,c,d])
    q=Mesh(); q.add(P.reshape(-1,3),F,m); return q
def box(c,s,m,r=.008,seg=3,rot=None,taper=None):
    """rounded box: centre, full size, bevel radius"""
    s=np.array(s,float)/2; r=min(r,*(s*.98)); n=seg; q=Mesh(); idx={}
    t=np.concatenate([[-1-0j]*0,[]]) if False else None
    ax=[]
    for k in range(3):
        a=s[k]-r; ang=[math.radians(90*i/n) for i in range(n+1)]; ax.append((a,ang))
    def pt(d):  # direction grid on cube mapped to rounded box
        inner=np.clip(d,-1,1); return inner
    N=2*n+2; lin=[]
    for i in range(n+1): lin.append((-1,math.tan(math.radians(-45+45*i/n))))
    for i in range(n+1): lin.append((1,math.tan(math.radians(45*i/n))))
    faces=[(0,1,2,1),(0,1,2,-1),(1,2,0,1),(1,2,0,-1),(2,0,1,1),(2,0,1,-1)]
    for u,v,w,sg in faces:
        ids=[]
        for j in range(N):
            row=[]
            for i in range(N):
                d=np.zeros(3); core=np.zeros(3); d[u]=lin[i][1]; d[v]=lin[j][1]; d[w]=sg; d/=np.linalg.norm(d); core[u]=lin[i][0]*(s[u]-r); core[v]=lin[j][0]*(s[v]-r); core[w]=sg*(s[w]-r); p=core+d*r; key=tuple(np.round(p,6))
                if key not in idx: idx[key]=len(q.P); q.P.append(p)
                row.append(idx[key])
            ids.append(row)
        for j in range(N-1):
            for i in range(N-1):
                f=[ids[j][i],ids[j][i+1],ids[j+1][i+1],ids[j+1][i]]; f=[a for k,a in enumerate(f) if a!=f[k-1]]
                if len(f)>2: q.F.append(f if sg>0 else f[::-1]); q.M.append(m)
    A=np.array(q.P)
    if taper is not None: A=taper(A)
    if rot is not None: A=A@np.array(rot).T
    q.P=[p for p in A+np.array(c,float)]; return q
def rx(a): c,s=math.cos(a),math.sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(a): c,s=math.cos(a),math.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rz(a): c,s=math.cos(a),math.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def revolve(prof,n,m,axis='x',close=False):
    """profile of (radius, along) turned round an axis"""
    P=[]
    for r,h in prof:
        P.append([(h,r*math.cos(t),r*math.sin(t)) for t in np.arange(n)/n*2*math.pi])
    P=np.array(P)
    if axis=='y': P=P[...,[1,0,2]]*V(-1,1,1)
    if axis=='z': P=P[...,[1,2,0]]
    return grid(P,m,closeu=True,closev=close,flip=True)
def tube(path,r,n,m,cap=True,sq=None):
    """round (or flattened) bar along a path"""
    P=np.array(path,float); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; up=V(0,0,1) if abs(T[0][2])<.9 else V(1,0,0); R=[]; nrm=np.cross(np.cross(T[0],up),T[0]); r=np.broadcast_to(r,len(P))
    for i,(p,t) in enumerate(zip(P,T)):
        nrm=nrm-t*(nrm@t); nrm/=np.linalg.norm(nrm); b=np.cross(t,nrm); a,c=(1,1) if sq is None else sq; R.append([p+r[i]*(a*nrm*math.cos(k)+c*b*math.sin(k)) for k in np.arange(n)/n*2*math.pi])
    q=grid(np.array(R),m,closeu=True)
    if cap: q.F.append(list(range(n))[::-1]); q.M.append(m); o=(len(P)-1)*n; q.F.append([o+i for i in range(n)]); q.M.append(m)
    return q
def prism(pts,ax,lo,hi,m,bev=0):
    """flat outline pushed along an axis: ax = (a, b, push axis)"""
    pts=np.array(pts,float); n=len(pts); q=Mesh(); area=sum(pts[i][0]*pts[(i+1)%n][1]-pts[(i+1)%n][0]*pts[i][1] for i in range(n)); pts=pts if area>0 else pts[::-1]
    c=pts.mean(0); L=[(0,lo),(0,hi)] if not bev else [(bev,lo),(0,lo+bev),(0,hi-bev),(bev,hi)]
    nr=[]
    for i in range(n):
        e=pts[i]-pts[i-1]; f=pts[(i+1)%n]-pts[i]; a=V(e[1],-e[0])/max(1e-9,np.hypot(*e)); b=V(f[1],-f[0])/max(1e-9,np.hypot(*f)); h=a+b; nr.append(h/max(.35,h@h/2))
    nr=np.array(nr)
    for b,z in L:
        for p,k in zip(pts,nr): v=np.zeros(3); w=p-k*b; v[ax[0]],v[ax[1]],v[ax[2]]=w[0],w[1],z; q.P.append(v)
    right=np.linalg.det(np.eye(3)[list(ax)])>0; k=len(L)
    F=[[j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i] for j in range(k-1) for i in range(n)]+[list(range(n))[::-1],[(k-1)*n+i for i in range(n)]]
    q.F=[f if right else f[::-1] for f in F]; q.M=[m]*len(F); return q
