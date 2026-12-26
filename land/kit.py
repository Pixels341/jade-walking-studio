"""Builds detailed models from planks, tubes, turned parts and leaves. Metres; x right, y up, z towards the viewer. Every model has versions for near (0), middle (1) and far (2)."""
import bpy,sys,os,math,json,struct,time,numpy as np
V=lambda *a:np.array(a,float); PI=math.pi; T0=time.time()
def say(*x): print('LAND %5.1f'%(time.time()-T0),*x,flush=True)
rgb=lambda h:np.array([int(h[i:i+2],16)/255 for i in (1,3,5)]) if isinstance(h,str) else np.asarray(h,float)
def smooth(t): t=np.clip(t,0,1); return t*t*(3-2*t)
def rot(rx=0,ry=0,rz=0):
    a,b=math.cos(rx),math.sin(rx); X=np.array([[1,0,0],[0,a,-b],[0,b,a]]); a,b=math.cos(ry),math.sin(ry); Y=np.array([[a,0,b],[0,1,0],[-b,0,a]]); a,b=math.cos(rz),math.sin(rz); Z=np.array([[a,-b,0],[b,a,0],[0,0,1]]); return Y@X@Z
def noise3(P,seed=0,f=1.):
    """soft random field from a few waves"""
    r=np.random.default_rng(seed); s=0
    for i in range(9): k=r.normal(size=3)*f*(1+.35*i); s=s+np.sin(P@k+r.random()*6.28)/(1+.35*i)
    return s/3.2
SIZE={'wood':1.6,'paint':1.8,'concrete':3.,'plaster':2.5,'brick':1.1,'metal':1.2,'rust':1.2,'panel':4.,'paving':2.,'bark':1.1,'bark_pine':1.1,'bark_birch':1.2,'rock':3.,'thatch':1.5,'gravel':1.5,'asphalt':2.,'soil':2.,'grass':2.,'sand':2.}
# faces of a box: normal axis, sign, the two others
_S=[(0,1),(0,-1),(1,1),(1,-1),(2,1),(2,-1)]
class Kit:
    def __init__(s,lod=0,seed=1): s.lod=lod; s.c=[]; s.r=np.random.default_rng(seed); s.M=[(np.eye(3),np.zeros(3))]; s.fine=True; s.push=.004
    # ---- where things go
    def at(s,x=0,y=0,z=0,ry=0,rx=0,rz=0,k=1.):
        A,b=s.M[-1]; s.M.append((A@rot(rx,ry,rz)*k,A@V(x,y,z)+b)); return s
    def __enter__(s): return s
    def __exit__(s,*a): s.M.pop()
    def raw(s,P,N,F,uv,col,mat,shade=None):
        """points, normals, triangles, texture coordinates"""
        P=np.asarray(P,float).reshape(-1,3); N=np.asarray(N,float).reshape(-1,3); A,b=s.M[-1]; k=np.linalg.norm(A[:,0]); Q=P@A.T+b; n=N@A.T/k; C=np.broadcast_to(rgb(col),P.shape); s.c.append((mat,Q,n,np.asarray(F,int).reshape(-1,3),np.asarray(uv,float).reshape(-1,2),C.copy(),np.full(len(P),-1-s.push*10) if shade is None else np.broadcast_to(np.asarray(shade,float),(len(P),)).copy())); return s
    def tint(s,col,by=.06): return np.clip(rgb(col)*(1+by*s.r.normal())*(1+.25*by*s.r.normal(size=3)),0,1)
    # ---- blocks
    def box(s,w,h,d,x=0,y=0,z=0,mat='wood',col='#ffffff',bev=.006,rx=0,ry=0,rz=0,vary=.05,near=False,mid=False,cut=0):
        """x, z: middle; y: underside. near: left out from further away. cut: longest face without a corner in between"""
        if near and s.lod>0 or mid and s.lod>1: return s
        S=V(w,h,d)/2; u=SIZE.get(mat,1.); L=int(np.argmax(S)); col=s.tint(col,vary); o=s.r.random(2)*7; P=[];N=[];U=[];F=[]; b=min(bev,S.min()*.45) if s.lod==0 else 0; ix={}
        for f,(a,g) in enumerate(_S):
            e,k=[q for q in range(3) if q!=a]; e,k=(e,k) if S[e]>=S[k] else (k,e)
            ne=max(1,math.ceil(2*S[e]/cut)) if cut else 1; nk=max(1,math.ceil(2*S[k]/cut)) if cut else 1; te=np.linspace(-1,1,ne+1); tk=np.linspace(-1,1,nk+1); q0=len(P)
            for i in te:
                for j in tk:
                    p=np.zeros(3); p[a]=g*S[a]; p[e]=i*(S[e]-b); p[k]=j*(S[k]-b); n=np.zeros(3); n[a]=g; P.append(p); N.append(n); U.append(((p[e]+S[e])/u+o[0]+.37*f,(p[k]+S[k])/u+o[1]+.21*f))
                    if abs(i)==1 and abs(j)==1: c=np.zeros(3,int); c[a]=g; c[e]=int(i); c[k]=int(j); ix[(a,tuple(c))]=len(P)-1
            up=np.cross(np.eye(3)[e],np.eye(3)[k])[a]*g>0; m=nk+1
            for i in range(ne):
                for j in range(nk): A,B,C_,D=q0+i*m+j,q0+(i+1)*m+j,q0+(i+1)*m+j+1,q0+i*m+j+1; F+=[[A,B,C_],[A,C_,D]] if up else [[A,C_,B],[A,D,C_]]
        if b:
            P_=np.array(P); N_=np.array(N)
            def tri(q):
                n=np.cross(P_[q[1]]-P_[q[0]],P_[q[2]]-P_[q[0]]); return q if n@N_[q].sum(0)>0 else [q[0],q[2],q[1]]
            for a,e in ((0,1),(0,2),(1,2)):
                k=3-a-e
                for g1 in (-1,1):
                    for g2 in (-1,1):
                        c=[0,0,0]; c[a]=g1; c[e]=g2; lo=c.copy(); hi=c.copy(); lo[k]=-1; hi[k]=1; q=[ix[(a,tuple(lo))],ix[(a,tuple(hi))],ix[(e,tuple(hi))],ix[(e,tuple(lo))]]; F+=[tri([q[0],q[1],q[2]]),tri([q[0],q[2],q[3]])]
            for g in [(i,j,k) for i in (-1,1) for j in (-1,1) for k in (-1,1)]: F.append(tri([ix[(a,g)] for a in range(3)]))
        R=rot(rx,ry,rz) if rx or ry or rz else None; P=np.array(P); N=np.array(N)
        if R is not None: P=P@R.T; N=N@R.T
        return s.raw(P+V(x,y+h/2,z),N,F,U,col,mat)
    def bar(s,a,b,w,h=None,mat='wood',col='#ffffff',up=(0,1,0),bev=.004,**k):
        """a beam from a to b, w wide and h high"""
        a,b=V(*a),V(*b); d=b-a; L=np.linalg.norm(d); d/=L; u=V(*up); r=np.cross(u,d)
        if np.linalg.norm(r)<1e-4: r=np.cross(V(1,0,0),d)
        r/=np.linalg.norm(r); u=np.cross(d,r); A,t=s.M[-1]; s.M.append((A@np.stack([r,u,d],1),A@((a+b)/2)+t)); s.box(w,h or w,L,0,-(h or w)/2,0,mat,col,bev,**k); s.M.pop(); return s
    def wall(s,w,h,x=0,y=0,z=0,mat='plaster',col='#ffffff',holes=(),step=.7,ry=0,deep=.0,gable=0):
        """a flat wall facing +z with openings (x from, x to, y from, y to), measured from the middle and the floor; deep: thickness seen in the openings"""
        xs=sorted({-w/2,w/2,*[q for o in holes for q in o[:2]]}); ys=sorted({0,h,*[q for o in holes for q in o[2:4]]}); f=lambda q:[v for a,b in zip(q,q[1:]) for v in np.linspace(a,b,max(1,math.ceil((b-a)/(step*(1 if s.lod==0 else 3))))+1)[:-1]]+[q[-1]]; X,Y=np.array(f(xs)),np.array(f(ys)); P=np.stack(np.meshgrid(X,Y),-1).reshape(-1,2); F=[]; m=len(X); u=SIZE.get(mat,1.); o=s.r.random(2)
        for j in range(len(Y)-1):
            for i in range(m-1):
                cx,cy=(X[i]+X[i+1])/2,(Y[j]+Y[j+1])/2
                if any(q[0]<cx<q[1] and q[2]<cy<q[3] for q in holes): continue
                a=j*m+i; F+=[[a,a+1,a+m+1],[a,a+m+1,a+m]]
        with s.at(x,y,z,ry):
            s.raw(np.c_[P,0*P[:,0]],np.tile(V(0,0,1),(len(P),1)),F,P/u+o,col,mat)
            if gable: n=max(2,int(w/step)) if s.lod==0 else 2; t=np.linspace(-1,1,n*2+1); top=np.c_[t*w/2,h+gable*(1-abs(t)),0*t]; low=np.c_[t*w/2,0*t+h,0*t]; Q=np.r_[low,top]; k=len(t); G=[[i,i+1,i+1+k] for i in range(k-1)]+[[i,i+1+k,i+k] for i in range(k-1)]; s.raw(Q,np.tile(V(0,0,1),(len(Q),1)),G,Q[:,:2]/u+o,col,mat)
            if deep:
                for a,b,c,d in [q[:4] for q in holes]:
                    for p,q,n in (((a,c),(a,d),(1,0,0)),((b,d),(b,c),(-1,0,0)),((a,d),(b,d),(0,-1,0)),((b,c),(a,c),(0,1,0))): s.quad((*p,0),(*q,0),(*q,-deep),(*p,-deep),mat,col,n=n)
        return s
    def quad(s,a,b,c,d,mat,col='#ffffff',uv=None,n=None,shade=None):
        P=np.array([a,b,c,d],float); m=np.cross(P[1]-P[0],P[2]-P[0]); m/=np.linalg.norm(m)+1e-12; F=[[0,1,2],[0,2,3]]
        if n is not None and m@V(*n)<0: m=-m; F=[[0,2,1],[0,3,2]]
        u=SIZE.get(mat,1.)
        if uv is None: L1,L2=np.linalg.norm(P[1]-P[0]),np.linalg.norm(P[3]-P[0]); uv=np.array([[0,0],[L1,0],[L1,L2],[0,L2]])/u+s.r.random(2)
        return s.raw(P,np.tile(m,(4,1)),F,uv,col,mat,shade)
    def plate(s,name,w,h,x=0,y=0,z=0,ry=0,mat='sign'):
        """a painted sign; its picture is drawn by the app. x, y: middle"""
        i=SIGNS.setdefault(name,len(SIGNS)); 
        with s.at(x,y,z,ry): return s.quad((-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0),mat,uv=[[0,i+.02],[1,i+.02],[1,i+.98],[0,i+.98]])
    # ---- round things
    def rod(s,r0,r1,h,x=0,y=0,z=0,mat='metal',col='#ffffff',n=16,rx=0,rz=0,ry=0,cap=True,near=False,mid=False,vary=.03): return s.turn([(r0,0),(r1,h)],x,y,z,mat,col,n,rx,rz,cap,near,mid,False,vary,ry)
    def turn(s,prof,x=0,y=0,z=0,mat='metal',col='#ffffff',n=16,rx=0,rz=0,cap=True,near=False,mid=False,soft=True,vary=.03,ry=0):
        """a turned part: (radius, height) from the bottom up; corners sharper than 35 degrees stay sharp"""
        if near and s.lod>0 or mid and s.lod>1: return s
        n=max(5,n if s.lod==0 else n//2 if s.lod==1 else n//3); p=np.array(prof,float); d=np.diff(p,axis=0); L=np.maximum(np.linalg.norm(d,axis=1),1e-9); d/=L[:,None]; u=SIZE.get(mat,1.); a=np.linspace(0,2*PI,n+1); rows=[];nr=[];br=[]; at=np.concatenate([[0],np.cumsum(L)]); vs=[]
        for i in range(len(d)):
            m=V(d[i][1],-d[i][0]); s0=m if i==0 or d[i]@d[i-1]<.82 else (m+V(d[i-1][1],-d[i-1][0])); s1=m if i==len(d)-1 or d[i]@d[i+1]<.82 else (m+V(d[i+1][1],-d[i+1][0])); rows+=[p[i],p[i+1]]; nr+=[s0/np.linalg.norm(s0),s1/np.linalg.norm(s1)]; vs+=[at[i],at[i+1]]
        rows=np.array(rows); nr=np.array(nr); ca,sa=np.sin(a),np.cos(a); P=np.stack([rows[:,0:1]*ca,np.repeat(rows[:,1:2],n+1,1),rows[:,0:1]*sa],-1).reshape(-1,3); N=np.stack([nr[:,0:1]*ca,np.repeat(nr[:,1:2],n+1,1),nr[:,0:1]*sa],-1).reshape(-1,3); R=max(rows[:,0].max(),.01); wrap=max(1,round(2*PI*R/u)); uv=np.stack(np.broadcast_arrays(np.array(vs)[:,None]/u,a[None]/(2*PI)*wrap),-1).reshape(-1,2)+s.r.random(2); F=[]; m=n+1
        for i in range(0,len(rows),2):
            for j in range(n): q=i*m+j; F+=[[q,q+1,q+m+1],[q,q+m+1,q+m]]
        F=np.array(F); k=len(P)
        if cap:
            for r_,y_,g in ((p[0][0],p[0][1],-1),(p[-1][0],p[-1][1],1)):
                if r_>1e-4: c=np.stack([r_*ca,0*a+y_,r_*sa],1); c=np.r_[c,[[0,y_,0]]]; P=np.r_[P,c]; N=np.r_[N,np.tile(V(0,g,0),(len(c),1))]; uv=np.r_[uv,c[:,[0,2]]/u]; F=np.r_[F,[[k+j,k+j+1,k+m] if g>0 else [k+j+1,k+j,k+m] for j in range(n)]]; k+=len(c)
        R_=rot(rx,ry,rz); return s.raw(P@R_.T+V(x,y,z),N@R_.T,F,uv,s.tint(col,vary),mat)
    def tube(s,path,r,mat='metal',col='#ffffff',n=8,near=False,mid=False,cap=True,flat=None,shade=None,flare=0):
        """a pipe along points; r: one radius or one per point"""
        if near and s.lod>0 or mid and s.lod>1: return s
        P=np.array(path,float); k=len(P); n=max(3,n if s.lod==0 else (n+1)//2+1); t=np.gradient(P,axis=0); t/=np.linalg.norm(t,axis=1)[:,None]+1e-12; u=np.zeros((k,3)); q=np.cross(t[0],V(0,0,1) if abs(t[0][2])<.9 else V(1,0,0)); u[0]=q/np.linalg.norm(q)
        for i in range(1,k): q=u[i-1]-t[i]*(u[i-1]@t[i]); u[i]=q/(np.linalg.norm(q)+1e-12)
        v=np.cross(t,u); a=np.linspace(0,2*PI,n+1); R=np.broadcast_to(np.asarray(r,float),(k,))[:,None]*np.ones(n+1); U=SIZE.get(mat,1.)
        if flare: R=R*(1+flare*np.exp(-np.maximum(P[:,1]-P[0,1],0)/.28)[:,None]*(1+.75*np.cos(5*a+1)[None]))
        d=u[:,None]*np.cos(a)[None,:,None]+v[:,None]*np.sin(a)[None,:,None]; Q=P[:,None]+R[...,None]*d*(1 if flat is None else np.array(flat)); L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]); wrap=max(1,round(2*PI*float(R.max())/U)); uv=np.stack(np.broadcast_arrays(L[:,None]/U,a[None]/(2*PI)*wrap),-1); m=n+1; i=np.arange(k-1)[:,None]*m+np.arange(n)[None]; F=np.concatenate([np.stack([i,i+m+1,i+1],-1).reshape(-1,3),np.stack([i,i+m,i+m+1],-1).reshape(-1,3)]); e=np.cross(Q[0,1]-Q[0,0],Q[1,0]-Q[0,0]); 
        if e@d[0,0]>0: F=F[:,::-1]
        if cap: c=(k-1)*m; F=np.r_[F,[[c,c+j,c+j+1] if ((np.cross(Q[-1,j]-Q[-1,0],Q[-1,j+1]-Q[-1,0]))@t[-1]>0) else [c,c+j+1,c+j] for j in range(1,n-1)]]
        return s.raw(Q.reshape(-1,3),d.reshape(-1,3),F,uv.reshape(-1,2)+(s.r.random(2) if not flare else 0),col,mat,None if shade is None else np.repeat(np.broadcast_to(shade,(k,)),m))
    def shape(s,pts,depth,x=0,y=0,z=0,mat='wood',col='#ffffff',bev=.006,ry=0,rx=0,rz=0,near=False,mid=False,vary=.04):
        """an outline (x, y), stretched along z around the middle"""
        if near and s.lod>0 or mid and s.lod>1: return s
        from mathutils.geometry import tessellate_polygon
        from mathutils import Vector
        p=np.array(pts,float); ar=(p[:,0]*np.roll(p[:,1],-1)-np.roll(p[:,0],-1)*p[:,1]).sum()
        if ar<0: p=p[::-1]
        k=len(p); b=0 if s.lod else bev; d=np.roll(p,-1,0)-p; d/=np.linalg.norm(d,axis=1)[:,None]+1e-12; nn=np.stack([d[:,1],-d[:,0]],1); mm=nn+np.roll(nn,1,0); mm/=np.maximum((mm*mm).sum(1)/2,.35)[:,None]; inn=p-mm*b; T=[list(q) for q in tessellate_polygon([[Vector((*q,0)) for q in inn]])]; u=SIZE.get(mat,1.); h=depth/2; P=[];N=[];U=[];F=[]
        for g in (1,-1):
            o=len(P); P+=[(*q,g*h) for q in inn]; N+=[(0,0,g)]*k; U+=[tuple(q/u) for q in inn]
            for q in T: a,b_,c=[inn[i] for i in q]; w=(b_[0]-a[0])*(c[1]-a[1])-(b_[1]-a[1])*(c[0]-a[0]); q=q if w*g>0 else q[::-1]; F.append([o+i for i in q])
        L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.roll(p,-1,0)-p,axis=1))])
        for i in range(k):
            j=(i+1)%k; o=len(P); q=[(*p[i],h-b),(*p[j],h-b),(*p[j],b-h),(*p[i],b-h)]; P+=q; n0=(nn[i][0],nn[i][1],0); soft0=nn[i]@nn[i-1]>.8; soft1=nn[i]@nn[j]>.8; A=(nn[i]+nn[i-1])/2 if soft0 else nn[i]; B=(nn[i]+nn[j])/2 if soft1 else nn[i]; N+=[(*A,0),(*B,0),(*B,0),(*A,0)]; U+=[(L[i]/u,h/u),(L[i+1]/u,h/u),(L[i+1]/u,-h/u),(L[i]/u,-h/u)]; F+=[[o,o+3,o+2],[o,o+2,o+1]]
            if b: F+=[[i,o,o+1],[i,o+1,j],[k+i,k+j,o+2],[k+i,o+2,o+3]]
        R=rot(rx,ry,rz); N=np.array(N); N=N/(np.linalg.norm(N,axis=1)[:,None]+1e-12); return s.raw(np.array(P)@R.T+V(x,y,z),N@R.T,F,np.array(U)+s.r.random(2),s.tint(col,vary),mat)
    # ---- parts of houses
    def boards(s,w,h,x=0,y=0,z=0,ry=0,mat='paint',col='#ffffff',each=.17,holes=(),thick=.022,lap=.018,upright=False,vary=.035,gable=0,slope=0):
        """weatherboards on a wall facing +z, cut around openings; gable: extra height in the middle. upright: boards stand"""
        if s.lod: return s.wall(w,h,x,y,z+.02 if not ry else z,mat,col,holes,ry=ry,gable=gable)
        old=s.push; s.push=.055
        with s.at(x,y,z,ry):
            n=max(1,round((w if upright else h+gable)/each)); e=(w if upright else h+gable)/n
            for i in range(n):
                if upright:
                    X=-w/2+(i+.5)*e; top=h+(gable*(1-abs(X)/(w/2)) if gable else 0); cuts=sorted([(o[2],o[3]) for o in holes if o[0]-e*.45<X<o[1]+e*.45]); y0=0
                    for a,b in cuts+[(top,top)]:
                        if a-y0>.03: s.box(e-.006,a-y0,thick,X,y0,thick/2+.004*s.r.random(),mat,col,.004,vary=vary)
                        y0=b
                    if each>.18: s.box(.045,top-(cuts[-1][1] if cuts and cuts[-1][1]>top*.6 else 0),.018,X+e/2,cuts[-1][1] if cuts and cuts[-1][1]>top*.6 else 0,thick+.006,mat,col,.003,vary=vary) if not any(o[0]-.05<X+e/2<o[1]+.05 for o in holes) and i<n-1 else None
                else:
                    Y=i*e; half=w/2 if Y<h or not gable else w/2*(1-(Y-h)/gable); half=min(half,w/2); cuts=sorted([(o[0],o[1]) for o in holes if o[2]-e*.6<Y+e*.2<o[3]-e*.2]); x0=-half
                    for a,b in cuts+[(half,half)]:
                        a=min(a,half)
                        while a-x0>.04:
                            l=min(a-x0,3.2+1.6*s.r.random()); l=a-x0 if a-x0-l<.5 else l; s.box(l-.002,e+lap,thick,x0+l/2,Y,thick/2+.004,mat,col,.004,rx=-.05,vary=vary,cut=1.7); x0+=l
                        x0=max(x0,b)
        s.push=old; return s
    def window(s,w,h,x,y,z,ry=0,frame='#efe9da',cols=2,rows=2,inside='curtain',sill=True,mat='paint',lit=True,head=True,shut=None,deep=.10,cloth='#d9cfb8'):
        """a window in an opening: x middle, y underside; frame, bars, glass and what is seen behind it"""
        with s.at(x,y,z,ry):
            t=.075; s.box(t,h,.06,-w/2+t/2,0,.012,mat,frame); s.box(t,h,.06,w/2-t/2,0,.012,mat,frame); s.box(w,t,.06,0,0,.012,mat,frame); s.box(w,t,.06,0,h-t,.012,mat,frame); g=.03
            if head: s.box(w+.24,.11,.05,0,h,.035,mat,frame,near=False); s.box(w+.30,.035,.09,0,h+.11,.045,mat,frame,near=True); [s.box(.10,h,.035,e*(w/2+.05),0,.030,mat,frame) for e in (-1,1)]
            if sill: s.box(w+.28,.05,.13,0,-.05,.06,mat,frame); s.box(w+.16,.07,.04,0,-.12,.03,mat,frame,near=True)
            for i in range(1,cols): s.box(g,h-2*t,.035,-w/2+w*i/cols,t,.004,mat,frame,.004)
            for j in range(1,rows): s.box(w-2*t,g*(1.6 if rows==2 else 1),.040,0,h*j/rows-g/2,.004,mat,frame,.004)
            a,b=w/2-t,h-t; s.quad((-a,t,-.004),(a,t,-.004),(a,b,-.004),(-a,b,-.004),'glass','#ffffff')
            d=.55 if inside!='shop' else 1.5
            s.quad((-a,t,-d),(a,t,-d),(a,b,-d),(-a,b,-d),'room' if lit else 'dark','#8a7a62' if inside!='shop' else '#7d725f'); 
            for e in (-1,1): s.quad((e*a,t,0),(e*a,t,-d),(e*a,b,-d),(e*a,b,0),'room' if lit else 'dark','#6b5c48',n=(-e,0,0))
            s.quad((-a,t,0),(a,t,0),(a,t,-d),(-a,t,-d),'room' if lit else 'dark','#5a4632',n=(0,1,0)); s.quad((-a,b,0),(a,b,0),(a,b,-d),(-a,b,-d),'room' if lit else 'dark','#8a8172',n=(0,-1,0))
            if inside=='curtain' and s.lod<2:
                for e in (-1,1):
                    m=14 if s.lod==0 else 5; q=np.linspace(0,1,m); X=e*(a-q*a*.52); Z=-.07-.022*np.sin(q*PI*2*(4.5 if s.lod==0 else 1)); rows_=[]; pinch=[1,.93,.62,.80]; ys=[b,b-.45*(b-t),t+.38*(b-t),t]
                    P=np.array([[e*(a-q_*a*.52*pc),Y,z_] for Y,pc in zip(ys,pinch) for q_,z_ in zip(q,Z)]); F=[[i*m+j,i*m+j+1,(i+1)*m+j+1] for i in range(3) for j in range(m-1)]+[[i*m+j,(i+1)*m+j+1,(i+1)*m+j] for i in range(3) for j in range(m-1)]; dz=np.gradient(Z,X); N=np.stack([-dz,0*dz,0*dz+1],1); N/=np.linalg.norm(N,axis=1)[:,None]; s.raw(P,np.tile(N,(4,1)),F,P[:,:2]*2,s.tint(cloth,.05),'cloth')
                s.rod(.012,.012,2*a,-a,b-.03,-.05,'metal','#8a6a3a',8,rz=-PI/2,near=True)
            if shut is not None:
                for e in (-1,1): s.shutter(w/2,h,e*(w/2+w/4+.06),0,.035,shut)
        return s
    def shutter(s,w,h,x,y,z,col,ry=0):
        with s.at(x,y,z,ry):
            t=.055; [s.box(t,h,.032,e*(w/2-t/2),0,0,'paint',col) for e in (-1,1)]; [s.box(w-2*t,.07,.032,0,q,0,'paint',col) for q in (0,h/2-.035,h-.07)]; n=int((h-.2)/.055)
            if s.lod: s.box(w-2*t,h-.1,.012,0,.05,0,'paint',col)
            else: [s.box(w-2*t,.05,.008,0,.075+i*(h-.17)/n,0,'paint',col,.002,rx=-.6) for i in range(n) if abs(.075+i*(h-.17)/n+.02-h/2)>.05]
        return s
    def door(s,w,h,x,y,z,ry=0,col='#5a3a2a',frame='#efe9da',panels=(2,3),glass=0,mat='paint',knob='#b89a5a',leaf2=False,trim=True):
        with s.at(x,y,z,ry):
            if trim:
                for e in (-1,1): s.box(.11,h+.06,.06,e*(w/2+.055),0,.02,mat,frame)
                s.box(w+.34,.13,.07,0,h+.06,.022,mat,frame); s.box(w+.42,.035,.11,0,h+.19,.035,mat,frame,near=True); s.box(w+.1,.035,.26,0,-.035,.06,'wood','#8a7458')
            for e in ((-1,1) if leaf2 else (0,)):
                W=w/2-.004 if leaf2 else w; X=e*w/4
                with s.at(X,0,-.03):
                    st=.11; [s.box(st,h,.042,g*(W/2-st/2),0,0,mat,col) for g in (-1,1)]; nx,ny=panels if not leaf2 else (1,panels[1]); ys=np.linspace(.2,h-.13,ny+1)
                    s.box(W-2*st,.2,.042,0,0,0,mat,col); [s.box(W-2*st,.11,.042,0,q-(.055 if 0<i<ny else 0),0,mat,col) for i,q in enumerate(ys) if i]
                    if nx==2: s.box(.09,h-.25,.042,0,.15,0,mat,col)
                    for i in range(ny):
                        a,b=ys[i]+(.055 if i else 0),ys[i+1]-(.055 if i<ny-1 else 0)
                        if glass and i>=ny-glass: s.quad((-W/2+st,a,0),(W/2-st,a,0),(W/2-st,b,0),(-W/2+st,b,0),'glass'); s.quad((-W/2-.1,a-.5,-.35),(W/2+.1,a-.5,-.35),(W/2+.1,b+.45,-.35),(-W/2-.1,b+.45,-.35),'room','#7a6a52'); continue
                        for j in range(nx): pw=(W-2*st-(.09 if nx==2 else 0))/nx; px=0 if nx==1 else (j-.5)*(pw+.09); s.box(pw,b-a,.016,px,a,-.006,mat,col,.002); s.box(pw-.07,b-a-.07,.022,px,a+.035,.000,mat,col,.010,near=True)
                    if knob: kx=(-e if leaf2 else 1)*(W/2-.055); s.turn([(.026,0),(.026,.006),(.010,.010),(.010,.030),(.024,.040),(.027,.052),(.018,.064),(0,.067)],kx,h*.46,.021,'metal',knob,12,rx=PI/2,near=True); s.box(.05,.16,.004,kx,h*.46-.09,.022,'metal',knob,.002,near=True)
        return s
    def shingles(s,w,run,x,y,z,rise,ry=0,col='#6b5a48',each=.20,mat='wood',thick=.014,wide=.16,vary=.13,over=0):
        """one side of a roof: eaves at (y, z) on the +z side, going up and back; run: length along the slope, rise: its angle"""
        with s.at(x,y,z,ry):
            with s.at(0,0,0,rx=rise):
                # local: x along the eaves, -z up the slope, y out of the roof
                s.box(w,.045,run,0,-.05,-run/2,'wood','#7a6a55',vary=.02,cut=2. if s.lod==0 else 0)
                if s.lod: s.quad((-w/2,.012,0),(w/2,.012,0),(w/2,.012,-run),(-w/2,.012,-run),'shingle',col,n=(0,1,0),uv=np.array([[0,0],[w,0],[w,run],[0,run]])/2.); return s
                n=max(1,round(run/each)); e=run/n; P=[];N=[];F=[];U=[];C=[]; k=0
                for i in range(n):
                    X=-w/2-wide*s.r.random()*.8
                    while X<w/2:
                        b=wide*(.7+.6*s.r.random()); a0,a1=max(X,-w/2)+.0025,min(X+b,w/2)-.0025; X+=b
                        if a1-a0<.02: continue
                        d=e*(1+.06*s.r.random())+.0; zf=-i*e+.012*s.r.random(); zb=zf-e*1.32; hf=thick*(1.7+.4*s.r.random()); q=np.array([[a0,hf,zf],[a1,hf,zf],[a1,.006,zb],[a0,.006,zb],[a0,0,zf],[a1,0,zf]]); c=s.tint(col,vary); o=s.r.random(2)
                        P+=[*q[[0,1,2,3]],*q[[4,5,1,0]]]; N+=[[0,1,.04]]*4+[[0,0,1]]*4; F+=[[k,k+1,k+2],[k,k+2,k+3],[k+4,k+5,k+6],[k+4,k+6,k+7]]; U+=[*(np.array([[0,0],[0,a1-a0],[d,a1-a0],[d,0]])/1.6+o),*(np.array([[0,0],[a1-a0,0],[a1-a0,.02],[0,.02]])+o)]; C+=[c]*8; k+=8
                s.push=.05; s.raw(P,N,F,U,np.array(C),mat); s.push=.004
        return s
    def tin(s,w,run,x,y,z,rise,ry=0,col='#b9bec2',mat='metal',pitch=.076,amp=.012):
        """corrugated iron on one side of a roof"""
        with s.at(x,y,z,ry):
            with s.at(0,0,0,rx=rise):
                m=int(w/pitch*(6 if s.lod==0 else .5))+1; X=np.linspace(-w/2,w/2,m); Y=amp*np.cos(X/pitch*2*PI) if s.lod==0 else 0*X; sl=-amp*2*PI/pitch*np.sin(X/pitch*2*PI) if s.lod==0 else 0*X; k=5 if s.lod==0 else 2; Z=np.linspace(.03,-run,k); P=np.stack([np.tile(X,k),np.tile(Y,k)+.02,np.repeat(Z,m)],1); N=np.stack([-sl,0*sl+1,0*sl],1); N/=np.linalg.norm(N,axis=1)[:,None]; i=(np.arange(k-1)[:,None]*m+np.arange(m-1)).ravel(); F=np.r_[np.stack([i,i+1,i+m+1],1),np.stack([i,i+m+1,i+m],1)]; s.raw(P,np.tile(N,(k,1)),F,np.stack([P[:,2],P[:,0]],1)/1.2,col,mat)
        return s
    def rail(s,a,b,h=.9,col='#efe9da',each=.13,mat='paint',post=.09,turned=False):
        """a balustrade from a to b"""
        a,b=V(*a),V(*b); L=np.linalg.norm(b-a); s.bar(a+V(0,h-.03,0),b+V(0,h-.03,0),.07,.05,mat,col); s.bar(a+V(0,.12,0),b+V(0,.12,0),.05,.045,mat,col); n=max(1,int(L/each))
        for i in range(1,n):
            p=a+(b-a)*i/n
            if turned and s.lod==0: s.turn([(.016,0),(.016,.10),(.026,.20),(.014,.34),(.020,.5),(.016,.62)],*(p+V(0,.13,0)),mat,col,8)
            elif i%2 or s.lod==0: s.box(.032,h-.17,.032,p[0],p[1]+.14,p[2],mat,col,.003)
        return s
    # ---- finish
    def packed(s,off=0):
        out={}
        for mat,P,N,F,U,C,sh in s.c: out.setdefault(mat,[]).append((P,N,F,U,C,sh))
        r={}
        for m,L in out.items():
            o=0; Fs=[]
            for q in L: Fs.append(q[2]+o); o+=len(q[0])
            r[m]=[np.concatenate([q[0] for q in L]),np.concatenate([q[1] for q in L]),np.concatenate(Fs),np.concatenate([q[3] for q in L]),np.concatenate([q[4] for q in L]),np.concatenate([q[5] for q in L])]
        return r
SIGNS={}; MODELS={}; ONLY=os.environ.get('ONLY','').split(',') if os.environ.get('ONLY') else None
def model(name,fn,lods=(0,1),seed=1,bake=True,floor=True,far=(.35,),reach=1.2,**k):
    """builds every version of a model. bake: soft light from the sky, stored at the corners. floor: the ground darkens it"""
    if ONLY and not any(name==o or o.endswith('*') and name.startswith(o[:-1]) for o in ONLY): return
    out=[]
    for l in lods:
        q=Kit(l,seed); fn(q,**k); p=q.packed(); 
        if bake: shade(p,floor,reach,1. if l==0 else .8)
        out.append(p)
    MODELS[name]=out; say(name,[sum(len(v[2]) for v in p.values()) for p in out]); return out
_ready=False
def shade(p,floor,reach,power=1.):
    """how much of the sky each corner sees, by the graphics card"""
    global _ready
    S=bpy.context.scene
    if not _ready:
        _ready=True; S.render.engine='CYCLES'; pr=bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type='OPTIX'; pr.get_devices()
        for d in pr.devices: d.use=d.type=='OPTIX'
        S.cycles.device='GPU'; S.cycles.samples=48; S.cycles.use_denoising=False; S.render.bake.target='VERTEX_COLORS'; S.world=S.world or bpy.data.worlds.new('w')
    S.world.light_settings.distance=reach; mats=[m for m in p if m not in ('glass','sheer','leaf','needle','glow','printlit','light','holo','dome','screen')]
    if not mats: return
    P=np.concatenate([p[m][0] for m in mats]); o=0; F=[]
    for m in mats: F.append(p[m][2]+o); o+=len(p[m][0])
    F=np.concatenate(F); B=np.stack([P[:,0],-P[:,2],P[:,1]],1); N=np.concatenate([p[m][1] for m in mats]); N=np.stack([N[:,0],-N[:,2],N[:,1]],1); N/=np.linalg.norm(N,axis=1)[:,None]+1e-9; sh=np.concatenate([p[m][5] for m in mats]); want=np.nonzero(sh<0)[0]
    if not len(want): return
    away=(-1-sh[want])/10; walls=bpy.data.meshes.new('w'); walls.vertices.add(len(B)); walls.vertices.foreach_set('co',B.astype(np.float32).ravel()); walls.loops.add(F.size); walls.loops.foreach_set('vertex_index',F.astype(np.int32).ravel()); walls.polygons.add(len(F)); walls.polygons.foreach_set('loop_start',np.arange(0,F.size,3).astype(np.int32)); walls.polygons.foreach_set('loop_total',np.full(len(F),3,np.int32)); walls.update(calc_edges=True); wo=bpy.data.objects.new('w',walls); S.collection.objects.link(wo)
    # a tiny patch in front of every corner, so that corners hidden behind the next board still know how light it is there
    n=N[want]; c=B[want]+n*away[:,None]; e=np.cross(n,np.where(abs(n[:,2:3])<.9,V(0,0,1),V(1,0,0))); e/=np.linalg.norm(e,axis=1)[:,None]+1e-9; g_=np.cross(n,e); q=.0008; B=np.stack([c+e*q,c-e*q*.5+g_*q*.87,c-e*q*.5-g_*q*.87],1).reshape(-1,3); F=np.arange(len(B)).reshape(-1,3)
    me=bpy.data.meshes.new('b'); me.vertices.add(len(B)); me.vertices.foreach_set('co',B.astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,3).astype(np.int32)); me.polygons.foreach_set('loop_total',np.full(len(F),3,np.int32)); me.update(calc_edges=True); a=me.color_attributes.new('ao','FLOAT_COLOR','POINT'); me.color_attributes.active_color=a; ob=bpy.data.objects.new('b',me); S.collection.objects.link(ob); mt=bpy.data.materials.get('bk') or bpy.data.materials.new('bk'); me.materials.append(mt)
    extra=None
    if floor: L=max(6,abs(P[:,[0,2]]).max()*1.6); g=bpy.data.meshes.new('g'); y=0.; g.from_pydata([(-L,-L,y),(L,-L,y),(L,L,y),(-L,L,y)],[],[(0,1,2,3)]); extra=bpy.data.objects.new('g',g); S.collection.objects.link(extra)
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active=ob; bpy.ops.object.bake(type='AO',target='VERTEX_COLORS'); v=np.empty(len(B)*4,np.float32); me.color_attributes['ao'].data.foreach_get('color',v); v=np.clip(v.reshape(-1,4)[:,0],0,1).reshape(-1,3).mean(1)**power; full=np.ones(len(sh)); full[want]=v; v=full; bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); bpy.data.objects.remove(wo); bpy.data.meshes.remove(walls); extra and bpy.data.objects.remove(extra); o=0
    for m in mats: n=len(p[m][0]); q=p[m][5]; p[m][5]=np.where(q<0,v[o:o+n],q); o+=n
def write(path,textures=None,more=None):
    """one file: 'LAND', length, a list in JSON, then everything in a row"""
    blob=bytearray(); head={'models':{},'pictures':{},'signs':[k for k,_ in sorted(SIGNS.items(),key=lambda q:q[1])],**(more or {})}
    def put(b):
        while len(blob)%4: blob.append(0)
        a=len(blob); blob.extend(b); return [a,len(b)]
    for n,L in MODELS.items():
        out=[]
        for p in L:
            parts=[]; lo=np.min([q[0].min(0) for q in p.values()],0); hi=np.max([q[0].max(0) for q in p.values()],0)
            for m,(P,N,F,U,C,A,*X) in p.items():
                X=np.clip(np.round(X[0]*65535),0,65535) if X else np.zeros(len(P)); L3=X if X.ndim==2 else None; X=X.reshape(len(P),-1)   # how much lamplight falls there; three numbers: in colour
                # shared corners once
                key=np.concatenate([np.round(P,4),np.round(N,2),np.round(U,4),np.round(C,2),np.round(np.maximum(A,-1),2)[:,None],np.round(X/300)],1); _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); F=inv.reshape(-1)[F]; P,N,U,C,A,X=P[ix],N[ix],U[ix],C[ix],A[ix],X[ix]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
                d=np.maximum(hi-lo,1e-6); q=np.round((P-lo)/d*65535).astype('<u2'); n8=np.clip(np.round(N/np.maximum(np.linalg.norm(N,axis=1),1e-9)[:,None]*127),-127,127).astype(np.int8); lin=np.where(C<=.04045,C/12.92,((np.maximum(C,0)+.055)/1.055)**2.4); c8=np.clip(np.round(np.sqrt(np.clip(lin,0,1))*255),0,255).astype(np.uint8); a8=np.clip(np.round(np.where(A<0,1,A)*255),0,255).astype(np.uint8)
                parts.append({'mat':m,**({'x':1} if m.endswith('+') else {}),'n':len(P),'i':int(F.size),'p':put(np.c_[q,(X[:,0] if L3 is None else 0*X[:,0]).astype('<u2')].tobytes()),**({'l':put(np.c_[X,0*X[:,0]].astype('<u2').tobytes())} if L3 is not None else {}),'nr':put(np.c_[n8,np.zeros(len(n8),np.int8)].tobytes()),'c':put(np.c_[c8,a8].tobytes()),'u':put(U.astype('<f4').tobytes()),'f':put(F.astype('<u4').tobytes())})
            out.append({'lo':lo.round(5).tolist(),'hi':hi.round(5).tolist(),'parts':parts})
        head['models'][n]=out
    if textures:
        for f in sorted(os.listdir(textures)):
            if f.endswith('.webp'): head['pictures'][f[:-5]]=put(open(os.path.join(textures,f),'rb').read())
    j=json.dumps(head,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); open(path,'wb').write(b'LAND'+struct.pack('<I',len(j))+j+bytes(blob)); say('written',os.path.basename(path),round((len(j)+len(blob))/1e6,1),'MB')
