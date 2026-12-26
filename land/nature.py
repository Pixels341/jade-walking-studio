"""Trees that grow towards the light, bushes, ferns, reeds, flowers, blades of grass, rocks, stumps and logs."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
from mathutils.kdtree import KDTree
CELL={'oak1':0,'oak2':1,'birch':2,'dense':3,'pine1':4,'pine2':5,'spruce':6,'bare':7,'fern':8,'tuft':9,'seed':10,'reed':11,'daisy':12,'violet':13,'bush':14,'plant':15}
def cell(i,u,v): i=CELL[i] if isinstance(i,str) else i; e=.006; u=np.clip(u,e,1-e); v=np.clip(v,e,1-e); return np.stack([((i%4)+u)/4,((3-i//4)+v)/4],-1)
def cards(k,at,out,up,size,cells,centre,radius,mat='leaf',wide=1.,fold=.16,shade=None,col=None,soft=.62,bend=.12,flat=False):
    """leafy twigs: at: where the stem starts, out: which way the twig points, up: which way its face looks"""
    n=len(at); at,out,up=(np.asarray(a,float) for a in (at,out,up)); size=np.broadcast_to(np.asarray(size,float),(n,)); out=out/np.linalg.norm(out,axis=1)[:,None]; side=np.cross(out,up); side/=np.linalg.norm(side,axis=1)[:,None]+1e-9; nn=np.cross(side,out); rows=3 if k.lod==0 and not flat else 2; cols=3 if not flat or k.lod==0 else 2; v=np.linspace(0,1,rows); u=np.linspace(-1,1,cols); P=[];U=[]
    for j in v:
        for i in u: P.append(at+out*(size*j)[:,None]+side*(size*wide*.5*i)[:,None]+nn*(size*(fold*(abs(i)-.5)*(k.lod<2)-bend*j*j))[:,None]); U.append(np.stack([np.full(n,(i+1)/2),np.full(n,j)],1))
    P=np.stack(P,1); U=np.stack(U,1); c=np.asarray(cells)[k.r.integers(0,len(cells),n)] if len(cells)>1 else np.full(n,cells[0]); uv=np.stack([cell(c[i],U[i,:,0],U[i,:,1]) for i in range(n)]); q=len(u); b=np.arange(n)[:,None]*rows*q; F=[]
    for j in range(rows-1):
        for i in range(q-1): a=b+j*q+i; F+=[np.concatenate([a,a+1,a+q+1],1),np.concatenate([a,a+q+1,a+q],1)]
    F=np.concatenate(F); w=(P-np.asarray(centre,float)); w/=np.linalg.norm(w,axis=2)[...,None]+1e-9; N=w*soft+nn[:,None]*(1-soft)*np.sign((nn*w[:,0]).sum(1)+1e-9)[:,None,None]+np.array([0,.28,0]); N/=np.linalg.norm(N,axis=2)[...,None]; d=np.linalg.norm((P-np.asarray(centre))/np.asarray(radius),axis=2); sh=np.clip(.30+.72*d**1.5,.22,1) if shade is None else np.broadcast_to(shade,d.shape); C=(1+.16*k.r.normal(size=(n,1,1))+.06*k.r.normal(size=(n,1,3)))*np.array([.88,.88,.88]) if col is None else np.asarray(col)*(1+.10*k.r.normal(size=(n,1,1)))
    k.raw(P.reshape(-1,3),N.reshape(-1,3),F,uv.reshape(-1,2),np.clip(np.broadcast_to(C,P.shape).reshape(-1,3),0,1),mat,sh.reshape(-1))
def grow(seed,H,start,crown,n=700,step=.26,reach=2.2,kill=.42,lean=0.,droop=0.):
    """branches reach for points in the crown (Runions). crown(p) says whether a point is inside"""
    r=np.random.default_rng(seed); A=[]
    while len(A)<n:
        p=(r.random((400,3))*2-1)*np.array([6,H/2,6])+np.array([0,H/2,0]); A+=list(p[crown(p)])
    A=np.array(A[:n]); node=[np.array([0,0,0.])]; par=[-1]; d=np.array([lean,1,0.]); y=0
    while y<start: q=node[-1]+step*(d+r.normal(size=3)*.10*np.array([1,.2,1]))/1.; node.append(q); par.append(len(node)-2); y=q[1]
    alive=np.ones(len(A),bool); last=0
    for it in range(150):
        t=KDTree(len(node)); [t.insert(p,i) for i,p in enumerate(node)]; t.balance(); pull={}
        for i in np.nonzero(alive)[0]:
            _,j,dist=t.find(A[i]); 
            if dist<(reach if it>4 else 9): pull.setdefault(j,[]).append((A[i]-node[j])/dist)
        if not pull: break
        new=[]
        for j,L in pull.items():
            v=np.sum(L,0)+r.normal(size=3)*.30+np.array([0,-droop,0]); v/=np.linalg.norm(v)+1e-9; new.append((j,node[j]+v*step))
        old=len(node)
        for j,p in new: node.append(p); par.append(j)
        P=np.array(node[old:]); 
        for i in np.nonzero(alive)[0]:
            if (np.linalg.norm(P-A[i],axis=1)<kill).any(): alive[i]=False
        if old==last or not alive.any() or len(node)>5200: break
        last=old
    P=np.array(node); par=np.array(par); kids=[[] for _ in P]; [kids[p].append(i) for i,p in enumerate(par) if p>=0]; return P,par,kids
def limbs(P,par,kids,tip=.010,trunk=.25,power=2.35):
    """thickness by what a branch carries, then runs of branch from thick to thin"""
    n=len(P); R=np.zeros(n)
    for i in range(n-1,-1,-1): R[i]=tip if not kids[i] else sum(R[j]**power for j in kids[i])**(1/power)
    R=tip+(R-tip)*(trunk-tip)/max(R[0]-tip,1e-9); runs=[]; stack=[(0,None)]
    while stack:
        i,b=stack.pop(); run=[] if b is None else [b]
        while True:
            run.append(i)
            if not kids[i]: break
            k=sorted(kids[i],key=lambda j:-R[j]); stack+=[(j,i) for j in k[1:]]; i=k[0]
        runs.append(run)
    return R,runs
def soften(Q,m=2):
    Q=Q.copy()
    for _ in range(m): Q[1:-1]=.25*Q[:-2]+.5*Q[1:-1]+.25*Q[2:]
    return Q
_g={}
def broad(k,seed=1,H=9.,start=2.4,R=(3.3,3.1),trunk=.27,cells=(0,1),bark='bark',size=.78,count=2600,droop=.0,n=720,skin='#ffffff',open_=.55,wide=1.02):
    if seed not in _g:
        c=np.array([0,start+(H-start)*.52,0]); rad=np.array([R[0],(H-start)*.52,R[1]]); r=np.random.default_rng(seed+50); bumps=[(c+r.normal(size=3)*rad*.42,rad*(.42+.24*r.random())) for _ in range(9)]
        taper=lambda p: 1-.34*np.clip((p[:,1]-c[1])/rad[1],0,1)**1.4+.10*np.sin(np.arctan2(p[:,2],p[:,0])*3+seed)+.08*np.sin(np.arctan2(p[:,2],p[:,0])*5+p[:,1]*.9+seed*2); far=lambda p: (((p-c)/(rad*np.stack([taper(p),np.ones(len(p)),taper(p)],1)))**2).sum(1)
        inside=lambda p:((far(p)<.62)|np.any([(((p-b)/q)**2).sum(1)<1 for b,q in bumps],0))&(p[:,1]>start*.8)&(far(p)<1.02)&(p[:,1]<H*.985)
        P,par,kids=grow(seed,H,start*.72,inside,n,droop=droop); _g[seed]=(P,*limbs(P,par,kids,.011,trunk),kids,c,rad)
    P,Rr,runs,kids,c,rad=_g[seed]; least=(.0,.030,.075)[k.lod]; tips=[]; dirs=[]
    for run in runs:
        Q=soften(P[run]); q=Rr[run].copy(); 
        if run[0]!=0: q[0]=min(q[0],q[1]*1.25)
        t=np.gradient(Q,axis=0) if len(Q)>1 else np.zeros_like(Q); thin=np.nonzero(q<.034)[0]; tips+=list(Q[thin]); dirs+=list(t[thin])
        if q.max()<least or len(run)<2: continue
        e=q>=least*.6; m=max(2,int(e.sum())); Q,q=Q[:m],q[:m]; s=1 if k.lod==0 else 2 if k.lod==1 else 3; ix=np.unique(np.r_[np.arange(0,m,s),m-1]); big=q[0]; sides=14 if run[0]==0 else 9 if big>.09 else 6 if big>.03 else 4; d=np.linalg.norm((Q-c)/rad,axis=1); k.tube(Q[ix],q[ix],bark,skin,sides,cap=False,shade=np.clip(.42+.55*np.maximum(d,1-Q[:,1]/start),.35,1)[ix],flare=1.05 if run[0]==0 else 0)
    T=np.array(tips); D=np.array(dirs); r=k.r; m=(count,count//4,count//14)[k.lod]; grow_=(1.,1.75,3.0)[k.lod]; pick=r.integers(0,len(T),m); at=T[pick]+r.normal(size=(m,3))*.10; w=(at-c)/rad; w/=np.linalg.norm(w,axis=1)[:,None]+1e-9; dd=D[pick]/(np.linalg.norm(D[pick],axis=1)[:,None]+1e-9); out=dd*.55+w*.55+r.normal(size=(m,3))*open_+np.array([0,-.12-droop,0]); up=w*.4+np.array([0,.8,0])+r.normal(size=(m,3))*.45; s=size*grow_*(.72+.5*r.random(m)); at=at-out/np.linalg.norm(out,axis=1)[:,None]*(s*.12)[:,None]; cards(k,at,out,up,s,cells,c,rad*1.12,wide=wide)
def conifer(k,seed=3,H=12.,trunk=.24,base=1.3,R=2.5,cells=(4,5),bark='bark_pine',droop=.32,each=.42,size=.72,dead=True,sparse=1.,col=None):
    r=np.random.default_rng(seed); y=np.linspace(0,H*.985,26); path=np.stack([.05*np.sin(y*.5+seed),y,.05*np.cos(y*.43+seed)-.05*math.cos(seed)],1); k.tube(path[::(1,2,4)[k.lod]] if k.lod else path,(trunk*(1-y/H)**.85+.014)[::(1,2,4)[k.lod]] if k.lod else trunk*(1-y/H)**.85+.014,bark,'#ffffff',13,cap=False,shade=np.clip(.35+.9*np.exp(-y/1.4)+.5*(y/H)**2,.35,1)[::(1,2,4)[k.lod]] if k.lod else np.clip(.35+.9*np.exp(-y/1.4)+.5*(y/H)**2,.35,1),flare=.8)
    if dead and k.lod==0:
        for i in range(12): a=r.random()*6.28; h=.7+(base-.4)*r.random()*1.3; L=.3+.7*r.random(); d=np.array([math.cos(a),-.12,math.sin(a)]); k.tube([V(0,h,0)+d*u*L+V(0,-.10*u*u,0) for u in (0,.4,.75,1)],[.018,.013,.008,.003],bark,'#d8d0c8',4,shade=.6)
    at=[];out=[];up=[];sz=[]; h=base; a0=0
    while h<H-.25:
        t=(h-base)/(H-base); L=R*((1-t)**.82)*(.80+.35*r.random())+.16; n=int(round((7 if t<.7 else 6)*sparse)); a0+=.7+r.random()*.3
        for i in range(n):
            a=a0+i*6.283/n+r.normal()*.10; l=L*(.82+.3*r.random()); rise=lerp_(-.10,.55,t)+.10*r.normal(); d=np.array([math.cos(a),rise,math.sin(a)]); m=7; u=np.linspace(0,1,m); B=np.array([0,h+r.normal()*.05,0])+d*(u*l)[:,None]+np.array([0,-1,0])*(droop*l*u**1.8)[:,None]+np.array([0,1,0])*(droop*.45*l*u**4)[:,None]
            if k.lod==0 or k.lod==1 and l>1: k.tube(B[::(1,3)[k.lod]] if k.lod else B,np.linspace(.013+.012*l,.004,m)[::(1,3)[k.lod]] if k.lod else np.linspace(.013+.012*l,.004,m),bark,'#c8beb4',5 if k.lod==0 else 3,cap=False,shade=np.clip(.35+.6*u,.3,1)[::(1,3)[k.lod]] if k.lod else np.clip(.35+.6*u,.3,1))
            c=max(2,int(l/(.20 if k.lod==0 else .45 if k.lod==1 else 1.1))); e=np.cross(d,[0,1,0]); e/=np.linalg.norm(e)
            for j in range(c):
                f=(j+.6*r.random())/c; f=.12+.88*f; p=np.array([np.interp(f,u,B[:,q]) for q in range(3)]); tn=B[min(m-1,int(f*(m-1))+1)]-B[int(f*(m-1)*.999)]; tn/=np.linalg.norm(tn)+1e-9
                for g in ((-1,1) if j<c-1 else (0,)): at.append(p); out.append(tn*(.75 if g else 1.)+e*g*(.85+.2*r.random())+np.array([0,-.12+.16*r.random(),0])); up.append(np.array([0,1,0])+r.normal(size=3)*.30); sz.append(1.12*size*(.62+.42*(1-f))*(.75+.4*r.random())*(1,1.5,2.5)[k.lod]*(1-.42*t))
                q=1 if r.random()<.5 else -1; at.append(p); out.append(tn*.75+e*q*.25*r.random()+np.array([0,-.62-.3*r.random(),0])); up.append(e*q+r.normal(size=3)*.35); sz.append(size*(.66+.30*(1-f))*(.75+.4*r.random())*(1,1.5,2.4)[k.lod]*(1-.42*t))
        h+=each*(1-.45*t)*(1,1.35,2.2)[k.lod]*(.85+.3*r.random())
    for i in range(5 if k.lod<2 else 3): a=i*1.256; at.append([0,H-.35,0]); out.append([.32*math.cos(a),1,.32*math.sin(a)]); up.append([math.cos(a),.2,math.sin(a)]); sz.append(.62*size*(1,1.3,1.7)[k.lod])
    at=np.array(at); y=at[:,1]; rr=np.hypot(at[:,0],at[:,2]); edge=R*(1-np.clip((y-base)/(H-base),0,1))**.82+.2; sh=np.clip(.30+.66*rr/edge+.16*(y/H),.28,1); n=len(at); centre=np.array([0,H*.40,0]); cards(k,at,out,up,sz,cells,centre,(R*1.2,H*.62,R*1.2),wide=.92,fold=.10,shade=np.repeat(sh[:,None],(9 if k.lod==0 else 6),1),soft=.5,bend=.16,col=col)
lerp_=lambda a,b,t:a+(b-a)*t
def bush(k,seed=1,R=.85,H=1.1,count=240,cells=(14,3),size=.42,col=None):
    r=k.r; c=np.array([0,H*.42,0]); 
    if k.lod<2:
        for i in range(9 if k.lod==0 else 4): a=i*.7+r.random()*.4; d=V(math.cos(a)*R*.7,H*.75,math.sin(a)*R*.7); k.tube([V(0,-.05,0)+d*u+V(0,.12*math.sin(3*u),0) for u in (0,.35,.7,1)],[.018,.013,.008,.004],'bark','#cfc4b6',4,cap=False,shade=.45)
    m=(count,count//3,count//9)[k.lod]; w=r.normal(size=(m,3)); w[:,1]=abs(w[:,1])*.9-.15; w/=np.linalg.norm(w,axis=1)[:,None]; bump=1+.22*np.sin(w[:,0]*4+seed)*np.sin(w[:,2]*5+2*seed); at=c+w*np.array([R,H*.60,R])*(bump*(.45+.5*r.random(m)**.6))[:,None]; at[:,1]=np.maximum(at[:,1],.05); out=w+r.normal(size=(m,3))*.45+np.array([0,.25,0]); s=size*(.7+.5*r.random(m))*(1,1.6,2.7)[k.lod]; cards(k,at-out*.10,out,np.array([0,1,0])+r.normal(size=(m,3))*.6,s,cells,c,(R*1.25,H*.8,R*1.25),col=col)
def fern(k,n=11,L=.95):
    r=k.r; n=(n,8,5)[k.lod]; seg=(7,4,3)[k.lod]
    for i in range(n):
        a=i*6.283/n+r.random()*.35; l=L*(.72+.4*r.random()); up=1.05+.25*r.random(); u=np.linspace(0,1,seg); d=np.array([math.cos(a),0,math.sin(a)]); e=np.array([-d[2],0,d[0]]); ang=up-1.75*u; st=l/(seg-1); X=np.concatenate([[0],np.cumsum(np.cos(ang[:-1])*st)]); Y=np.concatenate([[0],np.cumsum(np.sin(ang[:-1])*st)]); w=l*.24*(1 if k.lod<2 else 1.3); P=np.concatenate([d*X[:,None]+np.array([0,1,0])*Y[:,None]+e*(g*w)+np.array([0,-.05*abs(g)*l,0])*u[:,None] for g in (-1,0,1)]); uv=np.concatenate([cell('fern',np.full(seg,(g+1)/2),u) for g in (-1,0,1)]); q=np.arange(seg-1); F=np.concatenate([np.stack([q+o*seg,q+(o+1)*seg,q+(o+1)*seg+1],1) for o in (0,1)]+[np.stack([q+o*seg,q+(o+1)*seg+1,q+o*seg+1],1) for o in (0,1)]); N=np.stack([d*np.sin(1-u)[:,None]*-.3+np.array([0,1,0])]*1)[0]; N=np.broadcast_to(np.array([0,1,0])+.35*d,(len(P),3)); k.raw(P,N/np.linalg.norm(N,axis=1)[:,None],F,uv,np.clip(np.array([.92,.92,.92])*(1+.1*r.normal()),0,1),'leaf',np.tile(np.clip(.45+.6*u,0,1),3))
def clump(k,cells=('tuft',),n=7,w=.75,h=.75,spread=.28,col='#ebebeb'):
    """upright pictures of grass, reeds or flowers, crossing each other"""
    r=k.r; n=(n,max(3,n//2),3)[k.lod]
    for i in range(n):
        a=i*2.4+r.random(); p=V(r.normal()*spread*.6,0,r.normal()*spread*.6) if i else V(0,0,0); s=.75+.4*r.random(); d=V(math.cos(a),0,math.sin(a)); f=V(-d[2],0,d[0])*(.10*r.normal()); c=cells[i%len(cells)]; X=[-1,0,1] if k.lod==0 else [-1,1]; P=[];uv=[]
        for v in (0,1):
            for x in X: P.append(p+d*(x*w*s/2)+V(0,h*s*v,0)+f*v*h+np.cross(d,[0,1,0])*(.05*w*(1-abs(x)))); uv.append(cell(c,np.array((x+1)/2),np.array(float(v))))
        m=len(X); F=[]
        for j in range(m-1): F+=[[j,j+1,m+j+1],[j,m+j+1,m+j]]
        k.raw(P,np.tile(V(0,1,0),(len(P),1)),F,uv,np.clip(rgb(col)*(1+.10*r.normal()),0,1),'leaf',[.55]*m+[1.]*m)
def patch(k,n=170,side=1.,h=(.07,.17),kind=0):
    """a square of real blades for right in front of you"""
    r=k.r; G=np.array([rgb(x) for x in ('#6b8a33','#5d7c2c','#7c9640','#8ba04a','#4f6e28','#a49a5c')]); p=(r.random((n,2))-.5)*side; a=r.random(n)*6.283; L=(h[0]+(h[1]-h[0])*r.random(n)**1.4)*(1+.5*(kind==1)); w=.0055+.0045*r.random(n); lean=.25+.8*r.random(n); seg=3; u=np.linspace(0,1,seg+1); ang=lean[:,None]*(.45+1.1*u[None]); X=np.cumsum(np.sin(ang)*(L/seg)[:,None],1)-np.sin(ang[:,:1])*(L/seg)[:,None]; Y=np.cumsum(np.cos(ang)*(L/seg)[:,None],1)-np.cos(ang[:,:1])*(L/seg)[:,None]; d=np.stack([np.cos(a),0*a,np.sin(a)],1); e=np.stack([-d[:,2],0*a,d[:,0]],1); b=np.stack([p[:,0],0*a-.012,p[:,1]],1); C0=b[:,None]+d[:,None]*X[...,None]+np.array([0,1,0])*Y[...,None]; hw=(w[:,None]*(1-u[None]**1.8))[...,None]; l,rr=C0[:,:seg]-e[:,None]*hw[:,:seg],C0[:,:seg]+e[:,None]*hw[:,:seg]; P=np.concatenate([np.stack([l,rr],2).reshape(n,-1,3),C0[:,seg:seg+1]],1); m=2*seg+1; F=[]
    for j in range(seg-1): F+=[[2*j,2*j+1,2*j+3],[2*j,2*j+3,2*j+2]]
    F.append([2*seg-2,2*seg-1,2*seg]); F=(np.array(F)[None]+np.arange(n)[:,None,None]*m).reshape(-1,3); c=G[np.minimum((r.random(n)**1.3*6).astype(int),5)]*(.80+.40*r.random((n,1))); N=np.broadcast_to(np.array([0,1,0])+.42*d[:,None],P.shape); N=N/np.linalg.norm(N,axis=2)[...,None]; t=np.r_[np.repeat(u[:seg],2),1.]; k.raw(P.reshape(-1,3),N.reshape(-1,3),F,np.stack([np.broadcast_to(t,(n,m)).reshape(-1),0*np.zeros(n*m)],1),np.clip(np.repeat(c[:,None],m,1).reshape(-1,3)*np.tile(.72+.45*t,n)[:,None],0,1),'blade',np.tile(.42+.58*t,n))
def rock(k,seed=1,size=(1.,.62,.8),cuts=9,rough=.10,mat='rock',col='#ffffff',flat=0.):
    import bmesh; b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=(5,3,2)[k.lod],radius=1); P=np.array([v.co[:] for v in b.verts]); F=np.array([[v.index for v in f.verts] for f in b.faces]); b.free(); r=np.random.default_rng(seed); Q=P.copy()
    for i in range(cuts): n=r.normal(size=3); n/=np.linalg.norm(n); d=.62+.30*r.random(); h=Q@n-d; Q=Q-np.where(h>0,h*.93,0)[:,None]*n
    Q=Q*(1+rough*noise3(P,seed,2.2)+.35*rough*noise3(P,seed+7,6.)+.14*rough*noise3(P,seed+9,17.)*(k.lod==0))[:,None]*np.array(size); Q[:,1]=np.where(Q[:,1]<0,Q[:,1]*.5,Q[:,1]); N=np.zeros_like(Q); f=np.cross(Q[F[:,1]]-Q[F[:,0]],Q[F[:,2]]-Q[F[:,0]]); [np.add.at(N,F[:,i],f) for i in range(3)]; N/=np.linalg.norm(N,axis=1)[:,None]+1e-12; ax=np.argmax(np.abs(f),1); T=Q[F].reshape(-1,3); a=np.repeat(ax,3); uv=np.stack([np.where(a==0,T[:,2],T[:,0]),np.where(a==1,T[:,2],T[:,1])],1)/2.; k.raw(T,N[F].reshape(-1,3),np.arange(len(T)).reshape(-1,3),uv,col,mat)
def log(k,L=3.4,R=.20):
    r=k.r; n=14; u=np.linspace(-.5,.5,n)*L; P=np.stack([u,R*.82+.03*np.sin(u*2),.06*np.sin(u*1.3)],1); k.tube(P,R*(1-.18*(u/L+.5))*(1+.05*np.sin(u*5)),'bark','#ffffff',16,cap=False)
    for e in (-1,1): c=P[0 if e<0 else -1]; a=np.linspace(0,6.283,17); rr=R*(1 if e<0 else .82); q=np.stack([0*a+c[0]+e*(.02+.03*np.sin(7*a)),c[1]+rr*np.sin(a),c[2]+rr*np.cos(a)],1); q=np.r_[q,[c+V(e*.01,0,0)]]; k.raw(q,np.tile(V(e,0,0),(18,1)),[[17,i,i+1] if e<0 else [17,i+1,i] for i in range(16)],np.stack([q[:,2],q[:,1]],1)/1.6,'#c9ab7c','wood')
    for i in range(4): x=(r.random()-.5)*L*.7; a=.5+1.8*r.random(); d=V(.2*r.normal(),math.sin(a),math.cos(a)); l=.25+.5*r.random(); c=V(x,R*.82,0); k.tube([c+d*R*.7,c+d*(R+l*.5),c+d*(R+l)+V(0,.05,0)],[.045,.032,.02],'bark','#ffffff',7,near=False)
    for i in range(16): x=(r.random()-.5)*L*.9; g=1 if r.random()<.5 else -1; k.turn([(.004,0),(.05,.004),(.055,.016),(.02,.026),(0,.028)],x,R*(.7+.7*r.random()),g*R*.92,'plaster','#c8a878',9,rx=.35*g,near=True)
def stump(k,R=.30,H=.45):
    y=np.linspace(-.1,H,7); k.tube(np.stack([0*y,y,0*y],1),R*(1-.1*y),'bark','#ffffff',18,cap=False,flare=.9); a=np.linspace(0,6.283,25); k.raw(np.r_[np.stack([R*.955*np.cos(a),0*a+H,R*.955*np.sin(a)],1),[[0,H-.01,0]]],np.tile(V(0,1,0),(26,1)),[[25,i+1,i] for i in range(24)],np.r_[np.stack([np.cos(a),np.sin(a)],1),[[0,0]]]*.25,'#cbb084','wood')
    if k.lod==0:
        for j in range(1,7): q=np.stack([R*.13*j*(1+.04*np.sin(3*a+j))*np.cos(a),0*a+H+.0015-.01*(1-j/7),R*.13*j*(1+.04*np.sin(3*a+j))*np.sin(a)],1); k.tube(q,.0022,'wood','#8a6a42',3,cap=False)
def all_():
    model('oak_a',broad,(0,1,2),1,False,seed=11,H=9.2,start=2.5,R=(3.5,3.3),trunk=.27)if 0 else None
    T=[('oak_a',dict(seed_=11,H=9.4,start=2.6,R=(3.6,3.3),trunk=.28)),('oak_b',dict(seed_=23,H=8.4,start=2.2,R=(3.8,3.6),trunk=.27,count=2500)),('birch',dict(seed_=37,H=10.2,start=2.8,R=(2.3,2.2),trunk=.17,cells=(2,2,3),bark='bark_birch',size=.62,count=2500,droop=.22,n=560,open_=.45))]
    for n,a in T: a=dict(a); q=a.pop('seed_'); model(n,lambda k,q=q,a=a:broad(k,q,**a),(0,1,2),q,False)
    model('pine',lambda k:conifer(k,3,12.4,.25,2.2,2.35),(0,1,2),3,False); model('spruce',lambda k:conifer(k,8,13.2,.24,.55,2.6,(6,6,5),'bark_pine',.40,.36,.66,False,1.05),(0,1,2),8,False)
    model('bush_a',lambda k:bush(k,1),(0,1,2),1,False); model('bush_b',lambda k:bush(k,2,.7,1.5,230,(2,14),.40),(0,1,2),2,False); model('bush_c',lambda k:bush(k,4,1.15,.75,260,(3,14),.38),(0,1,2),4,False)
    model('fern',fern,(0,1,2),1,False); model('reeds',lambda k:clump(k,('reed',),11,1.0,1.75,.55),(0,1),2,False); model('daisies',lambda k:clump(k,('daisy',),6,.55,.52,.35),(0,1),3,False); model('violets',lambda k:clump(k,('violet',),6,.55,.50,.35),(0,1),4,False); model('tallgrass',lambda k:clump(k,('tuft','seed'),8,.80,.85,.40),(0,1),5,False); model('tuft',lambda k:clump(k,('tuft',),5,.62,.42,.24),(0,1),6,False)
    def plant(k):
        for i in range(5): x,z=k.r.normal(size=2)*.22; s=.20+.14*k.r.random(); a=k.r.random()*6; c,q=math.cos(a)*s,math.sin(a)*s; k.raw([(x-c,.02,z-q),(x+q,.05,z-c),(x+c,.03,z+q),(x-q,.05,z+c)],np.tile(V(0,1,0),(4,1)),[[0,2,1],[0,3,2]],[cell('plant',np.array(u),np.array(v)) for u,v in ((0,0),(1,0),(1,1),(0,1))],'#e6e6e6','leaf',.75)
    model('plants',plant,(0,),7,False)
    for i in range(3): model('blades%d'%i,lambda k,i=i:patch(k,(190,150,210)[i],1.,((.06,.15),(.07,.22),(.05,.12))[i],i),(0,),20+i,False)
    for i,(s,c) in enumerate([((1.,.62,.8),9),((.8,.95,.7),11),((1.35,.45,1.),8),((.7,.5,.66),12)]): model('rock%d'%i,lambda k,i=i,s=s,c=c:rock(k,5+i,s,c),(0,1,2),1,True)
    model('log',log,(0,1),4); model('stump',stump,(0,1),5)
if __name__=='__main__':
    A=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.read_factory_settings(use_empty=True); all_(); write(A[0],A[1] if len(A)>1 else None)
