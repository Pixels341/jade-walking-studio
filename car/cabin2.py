"""Interiors of the roadster and the gullwing coupe, from the same small parts as the convertible's."""
from kit import *; from parts import ell
from scene import PLANES,control,WHEELC
from controls import door_control,wheel_controls,window,softtop
import cabin as C; from cabin import RIGHT,UP,Plane,knob,stitch,piping,text,vent,shell_loops,crom_at
IN=V(-1,0,0)
def bucket(x0,out,H,lean=19,floor=.19,top_=.80,W=None,S=None,pleat=.066,insert='perf',main='leather',pl_to=.50,horizontal=True,W2=None,S2=None,ribs=None,tuft=None,wing=None,name='JADE',belt=True,deep=.0135,sewn=False,pipe='leather',thread='stitch'):
    """one-piece sports seat with a built-in headrest. out: +1 when the door is on its left. tuft: size of the diamonds, deep: how far they stand out, sewn: thread along their edges"""
    q=Mesh(); stitch=lambda *a:C.stitch(*a,m=thread); B=rx(-math.radians(lean)); O=V(x0,H[1]+.165,H[2]-.115); back=lambda A:np.asarray(A)@B.T+O; tilt=rx(math.radians(-7)); base=V(x0,H[1]-.055,H[2]-.165); n_=46
    L=np.concatenate([[.012],np.linspace(.03,top_-.03,86),[top_-.014,top_-.004,top_]]); cap=lambda v:min(1,math.sqrt(max(0,1-(max(0,v-top_+.05)/.0525)**2)),math.sqrt(max(0,1-(max(0,.05-v)/.052)**2)))
    W=W or pch([0,.12,.30,.46,.56,.64,.72,.80],[.222,.238,.254,.236,.190,.140,.128,.118]); S=S or pch([0,.12,.30,.48,.58,.66,.80],[.020,.056,.070,.046,.012,.004,.008]); T=pch([0,.2,.45,.62,.70,.80],[.150,.140,.115,.085,.100,.085])
    pl=(lambda v:.0075*abs(math.sin(math.pi*(v-.085)/pleat))**.45*smooth((v-.085)/.01)*(1-smooth((v-pl_to+.01)/.01))) if horizontal else (lambda v:.004*smooth((v-.085)/.01)*(1-smooth((v-pl_to+.01)/.01)))
    f=72 if ribs or tuft else 36; soft=lambda a,v,lo,hi,w:(1-smooth((abs(a)-.50)/.07))*smooth((v-lo)/.02)*(1-smooth((v-hi+.02)/.02))*(.0085*abs(math.sin(math.pi*a*w/ribs))**.5 if ribs else deep*(abs(math.cos(math.pi*(a*w/tuft+v/tuft)))*abs(math.cos(math.pi*(a*w/tuft-v/tuft))))**.42)
    G=shell_loops(L,lambda v:float(W(v))*(.55+.45*cap(v)),lambda v:float(T(v))*cap(v),lambda v:float(S(v)),.030,pl,n=f); n=G.shape[1]
    if ribs or tuft:
        for i,v in enumerate(L):
            for u in range(f): a=math.sin(-math.pi/2+math.pi*u/(f-1)); G[i,u,1]-=soft(a,v,.085,pl_to,float(W(v)))
    g=grid(G,main,closeu=True,flip=True); X=np.sin(np.linspace(-math.pi/2,math.pi/2,f)); col=lambda a:int(np.argmin(np.abs(X-a))); fwd=B@V(0,-1,0)
    for i in range(len(g.F)):
        u=i%n; v=L[i//n]
        if u<f-1:
            a=abs(math.sin(-math.pi/2+math.pi*(u+.5)/(f-1)))
            if a<.57 and (.075<v<pl_to or pl_to+.10<v<top_-.035): g.M[i]=insert
            elif wing and a>.60 and .06<v<pl_to+.06: g.M[i]=wing
        elif v>.03: g.M[i]='plastic'
    g.F+=[[k for k in range(n)][::-1],[(len(L)-1)*n+k for k in range(n)]]; g.M+=[main]*2; q.merge(g.moved(back))
    for s in (-1,1):
        c=col(s*.60); q.merge(piping(back(G[3:-6,c]+V(0,.0022,0)),.0030,pipe))
        for a in (.665,.535): q.merge(stitch(back(G[5:-9,col(s*a)]),fwd))
        q.merge(stitch(back(np.array([G[k,col(s*.93)] for k in range(4,len(L)-7)])),B@V(s*.7,-.7,0)))
    for v in (.079,pl_to,pl_to+.095,top_-.036): k=int(np.argmin(np.abs(L-v))); q.merge(piping(back(G[k,col(-.58):col(.58)+1]+V(0,.002,0)),.0026,pipe)); q.merge(stitch(back(G[k+(1 if v>.3 else -1),col(-.55):col(.55)+1]),fwd))
    def diamonds(G,L,width,lo,hi,put,nrm):
        """thread along the edges of the quilting"""
        def on(a,v): i=np.interp(v,L,np.arange(len(L))); j=np.interp(a,X,np.arange(f)); i0,j0=min(int(i),len(L)-2),min(int(j),f-2); s_,t_=i-i0,j-j0; return (G[i0,j0]*(1-s_)+G[i0+1,j0]*s_)*(1-t_)+(G[i0,j0+1]*(1-s_)+G[i0+1,j0+1]*s_)*t_
        for s in (-1,1):
            for m in range(-14,15):
                r=[(a,v) for v in np.linspace(lo,hi,60) for a in [((m+.5)-s*v/tuft)*tuft/float(width(v))] if abs(a)<.515]
                if len(r)>3: q.merge(stitch(put(np.array([on(a,v)+V(0,-.0008,0) for a,v in r])),nrm,.0115))
    if sewn: diamonds(G,L,W,.090,pl_to-.006,back,fwd)
    k=int(np.argmin(np.abs(L-(pl_to+top_+.06)/2)))
    if name: q.merge(text(name,.022,thread,back(G[k,col(0)][None]+V(0,-.0012,0))[0],V(1,0,0),B@UP,depth=.0006))
    gx=.205 if float(W(.565))<.2 else float(W(.565))+.014
    if belt!='lap': q.merge(box(back(V(out*gx,-.006,.565)[None])[0],(.050,.030,.016),'plastic',.006,3,B))
    q.merge(box(back(V(0,.095,.26)[None])[0],(.320,.012,.270),'fabric',.006,3,B))
    # cushion
    K_=np.concatenate([[.006],np.linspace(.02,.485,58),[.497,.504,.507]]); cc=lambda v:min(1,math.sqrt(max(0,1-(max(0,v-.445)/.0635)**2)),math.sqrt(max(0,1-(max(0,.03-v)/.031)**2))); W2=W2 or pch([0,.2,.4,.507],[.235,.258,.258,.232]); S2=S2 or pch([0,.1,.3,.45,.507],[.018,.044,.050,.032,.010]); pl2=lambda v:(.0065*abs(math.sin(math.pi*(v-.100)/pleat))**.45 if horizontal else .004)*smooth((v-.10)/.01)*(1-smooth((v-.430)/.01))
    K=shell_loops(K_,lambda v:float(W2(v))*(.6+.4*cc(v)),lambda v:.135*cc(v),lambda v:float(S2(v)),0,pl2,n=f)
    if ribs or tuft:
        for i,v in enumerate(K_):
            for u in range(f): a=math.sin(-math.pi/2+math.pi*u/(f-1)); K[i,u,1]-=soft(a,v,.10,.430,float(W2(v)))
    def lay(A): A=np.asarray(A); P=np.stack([A[:,0],.250-A[:,2],-A[:,1]],1)@tilt.T+base; P[:,2]=np.maximum(P[:,2],floor+.012); return P
    g=grid(K,main,closeu=True); n=K.shape[1]; upw=tilt@UP
    for i in range(len(g.F)):
        u=i%n; v=K_[i//n]
        if u<f-1 and abs(math.sin(-math.pi/2+math.pi*(u+.5)/(f-1)))<.57 and .09<v<.44: g.M[i]=insert
        elif wing and u<f-1 and abs(math.sin(-math.pi/2+math.pi*(u+.5)/(f-1)))>.60 and v>.03: g.M[i]=wing
    g.F+=[list(range(n)),[(len(K_)-1)*n+k for k in range(n)]]; g.M+=[main]*2; q.merge(g.moved(lay))
    for s in (-1,1): q.merge(piping(lay(K[4:-4,col(s*.60)]+V(0,.0022,0)),.0030,pipe)); q.merge(stitch(lay(K[5:-5,col(s*.665)]),upw)); q.merge(stitch(lay(K[5:-5,col(s*.535)]),upw))
    k=int(np.argmin(np.abs(K_-.437))); q.merge(piping(lay(K[k,col(-.58):col(.58)+1]+V(0,.002,0)),.0026,pipe)); q.merge(stitch(lay(K[k+2,col(-.55):col(.55)+1]),upw))
    if sewn: diamonds(K,K_,W2,.104,.426,lay,upw)
    if not belt: return q
    # frame, lever, rails, buckle, belt
    h=max(.03,H[2]-.215-floor); h=h if H[2]-.215-floor>.03 else H[2]-.180-floor
    if h>.012: q.merge(box((x0,H[1]-.045,floor+h/2),(.430,.430,h),'plastic',min(.012,h*.4),4))
    P=Plane((x0+out*.250,H[1]-.06,floor+.050),(0,out,0),UP); q.merge(P.box(0,0,.300,.060,.026,'plastic',.012)); _n='' if out>0 else '_p'; control('seatmove'+_n,P.box(-.035,.004,.080,.014,.012,'steel',.005,.016),P.at(-.035,.004,.016),P.v,'push',.004); control('seatmove_2'+_n,P.turn([(.014,.011),(.014,.018),(.0005,.019)],.080,.004,24,'steel'),P.at(.080,.004,.011),-P.n)
    for s in (-1,1): q.merge(box((x0+s*.165,H[1]-.03,floor+.012),(.030,.480,.014),'steel',.004))
    bx=x0-out*.262; q.merge(tube([(bx,H[1]+.10,floor+.03),(bx-out*.004,H[1]+.075,H[2]-.10),(bx-out*.004,H[1]+.055,H[2]-.045)],[.010,.010,.011],10,'plastic')); q.merge(box((bx-out*.004,H[1]+.048,H[2]-.022),(.022,.046,.060),'plastic',.007,4,rx(.3))); q.merge(box((bx-out*.004,H[1]+.040,H[2]+.008),(.014,.030,.006),'red',.002,2,rx(.3)))
    if belt=='lap': q.merge(tube(crom([(x0+out*.262,H[1]+.10,floor+.04),(x0+out*.258,H[1]+.05,H[2]-.075),(x0+out*.215,H[1]+.005,H[2]-.066),(x0+out*.110,H[1]-.020,H[2]-.074)],6),.0032,6,'belt',sq=(1,6.5))); q.merge(box((x0+out*.095,H[1]-.022,H[2]-.074),(.044,.050,.010),'chrome',.003,3)); return q
    t_=back(V(out*(gx+.027),.004,.568)[None])[0]; low=V(x0+out*.285,H[1]+.155,floor+.05); strap=crom([low,lerp(low,t_,.45)+V(out*.010,-.015,0),t_+V(out*.004,-.006,-.02),t_+V(-out*.004,.03,.012),t_+V(out*.014,.12,-.06)],8); T1=np.gradient(strap,axis=0); T1/=np.linalg.norm(T1,axis=1)[:,None]; wd=np.cross(T1,V(out,0,0)); wd/=np.linalg.norm(wd,axis=1)[:,None]; th=np.cross(wd,T1)
    q.merge(grid(np.array([[p+w*a+t*b for a,b in ((-.023,-.0008),(.023,-.0008),(.023,.0008),(-.023,.0008))] for p,w,t in zip(strap,wd,th)]),'belt',closeu=True)); m=strap[12]; R=np.stack([wd[12],T1[12],th[12]],1); q.merge(box(m,(.054,.030,.005),'steel',.002,2,R)); q.merge(box(m+T1[12]*.030,(.030,.036,.0035),'chrome',.0015,2,R)); q.merge(box(low,(.045,.040,.030),'plastic',.008)); return q
# ---------------------------------------------------------------- steering wheels, flat, then tilted into place
def rimmed(q,mark=None,perf=True):
    N=112; a=np.arange(N)/N*2*math.pi; WR=.183; P=np.array([[((WR+.0158*math.cos(b))*math.sin(t),(WR+.0158*math.cos(b))*math.cos(t),.0165*math.sin(b)) for b in np.arange(20)/20*2*math.pi] for t in a]); g=grid(P,'leather',closeu=True,closev=True)
    for i in range(len(g.F)):
        d=abs(((a[i//20]+math.pi)%(2*math.pi))-math.pi)
        if perf and .85<d<2.05: g.M[i]='perf'
        if mark and d<.05: g.M[i]=mark
    q.merge(g)
    for t in np.arange(0,2*math.pi,.036): f=lambda b,u:V((WR+.0163*math.cos(b))*math.sin(u),(WR+.0163*math.cos(b))*math.cos(u),.0170*math.sin(b)); q.merge(tube([f(math.pi+.26,t),f(math.pi,t+.010),f(math.pi-.26,t+.018)],.00075,4,'stitch',cap=False))
def sport_wheel():
    q=Mesh(); rimmed(q); pad=crom([(.050,.040),(.0,.054),(-.050,.040),(-.062,.0),(-.044,-.044),(0,-.060),(.044,-.044),(.062,.0)],6,True); rows=[[(x*sc,y*sc,z) for x,y in pad] for sc,z in ((1.10,-.030),(1.12,-.004),(1.05,.014),(.93,.0235),(.75,.0280),(.40,.0305),(.05,.0312))]; g=grid(np.array(rows),'leather',closeu=True); g.F.append([6*len(pad)+k for k in range(len(pad))]); g.M.append('leather'); q.merge(g); q.merge(stitch(np.array([(x*.80,y*.80,.0268) for x,y in pad]+[(pad[0][0]*.8,pad[0][1]*.8,.0268)]),(0,0,1),.007)); q.merge(text('J',.030,'chrome',(0,0,.0316),(1,0,0),(0,1,0),depth=.0008))
    for a in (math.pi/2-.10,-math.pi/2+.10,math.pi):
        M=rz(-a); w0,w1=(.026,.017) if a!=math.pi else (.024,.018); sp=[(-w0,.045),(-w1,.110),(-w1-.004,.174),(w1+.004,.174),(w1,.110),(w0,.045)]; q.merge(prism(sp,(0,1,2),-.012,.004,'satin',.004).moved(lambda A:A@M.T)); q.merge(prism([(x*.72,y) for x,y in sp],(0,1,2),.002,.0070,'steel',.0018).moved(lambda A:A@M.T)); [q.merge(revolve([(.0085-.0014*k,.0066),(.0085-.0014*k,.0080),(.0005,.0076)],20,'shut','z').moved(lambda A:(A+V(0,.088+.026*k,0))@M.T)) for k in range(3)]
    q.merge(tube([(0,0,-.02),(0,0,-.06)],[.048,.042],24,'plastic')); return q
def classic_wheel():
    q=Mesh(); rimmed(q,None,False); pad=crom([(.086,.030),(.050,.046),(-.050,.046),(-.086,.030),(-.086,-.034),(-.050,-.058),(.050,-.058),(.086,-.034)],5,True); rows=[[(x*sc,y*sc,z) for x,y in pad] for sc,z in ((1.02,-.026),(1.04,-.004),(1.0,.010),(.93,.017),(.80,.0205),(.40,.0215),(.05,.0218))]; g=grid(np.array(rows),'leather',closeu=True); g.F.append([6*len(pad)+k for k in range(len(pad))]); g.M.append('leather'); q.merge(g); q.merge(stitch(np.array([(x*.88,y*.88,.0190) for x,y in pad]+[(pad[0][0]*.88,pad[0][1]*.88,.0190)]),(0,0,1),.007)); q.merge(text('JADE',.018,'chrome',(0,-.004,.0222),(1,0,0),(0,1,0),depth=.0008))
    for s in (-1,1): sp=[(s*.080,.016),(s*.174,.006),(s*.174,-.034),(s*.080,-.030)]; q.merge(prism(sp,(0,1,2),-.012,.006,'leather',.005)); q.merge(prism([(s*(abs(x)*.94+.008),y*.70-.004) for x,y in sp],(0,1,2),.004,.0085,'steel',.0018))
    q.merge(tube([(0,0,-.02),(0,0,-.06)],[.050,.044],24,'plastic')); return q
def tilt_in(w,WC,WT):
    ax=V(0,math.cos(WT),math.sin(WT)); M=np.stack([V(-1,0,0),V(0,-math.sin(WT),math.cos(WT)),ax],1); w=w.moved(lambda A:A@M.T+WC); return w.flip() if np.linalg.det(M)<0 else w
def column(one,WC,WT,length=.30,levers=((-1,'AUTO'),(1,'WIPE'))):
    ax=V(0,math.cos(WT),math.sin(WT)); R=np.stack([RIGHT,np.cross(ax,RIGHT),ax],1); one.merge(box(WC-ax*.140,(.108,.092,.130),'plastic',.024,5,R)); one.merge(tube([WC-ax*.075,WC-ax*length],[.038,.050],18,'plastic'))
    for s,t in levers: c=WC-ax*.105; A0,A1,A2=c+R@V(s*.050,.004,0),c+R@V(s*.100,.010,.004),c+R@V(s*.148,.014,.010); B=tube(crom([A0,A1,A2],5),np.interp(np.linspace(0,1,11),[0,.55,.62,1],[.0064,.0070,.0094,.0086]),14,'satin'); B.merge(text(t,.0056,'ink',A1+(A2-A1)*.55+ax*.0092,RIGHT,R[:,1])); control('signal' if s<0 else 'wipers',B,c,ax,'lever',.13)
def pedals(one,x,y,floor,ang=32,two=False):
    """two: an automatic has a wide brake pedal and a rest for the left foot in place of the clutch"""
    for dx,wd,h,hh in ((-.115,.050,.135,.125),(.010,.116,.155,.072),(.172,.070,.095,.190)) if two else ((-.115,.050,.135,.125),(0,.080,.155,.070),(.150,.078,.110,.150)):
        R=rx(math.radians(-ang)); c=V(x+dx,y,floor+h); one.merge(box(c,(wd,.012,hh),'steel',.004,4,R)); one.merge(tube([c+V(0,-.010,.01),c+V(0,-.055,.18)],.0080,10,'satin')); P=Plane(c+R@V(0,.006,0),RIGHT,R@UP)
        for i in range(max(2,int(wd/.018))):
            for j in range(int(hh/.018)): one.merge(P.turn([(.0048,0),(.0044,.0022),(.0005,.0024)],(i-(max(2,int(wd/.018))-1)/2)*.0175,(j-(int(hh/.018)-1)/2)*.0172,10,'rubber'))
class Lining:
    """one skin round the cabin, following the opening downwards; the part inside the door outline becomes the door panel"""
    def __init__(s,ck,levels,mats,topz,floor,DO,GAP,arm,flare=.35):
        G=[]
        for dz,dx,up in levels:
            r=[]
            for x,y in ck: z=topz(x,y)-dz+up; n=V(x,y*flare,0); n/=max(1e-6,np.linalg.norm(n)); a=arm(x,y); d=dx*(.35+.65*a); r.append((max(0,x+n[0]*d),y+n[1]*d,max(floor,z)))
            G.append(r)
        g=grid(np.array(G),'leather',flip=True); w=len(ck)-1
        for i in range(len(g.F)): g.M[i]=mats[i//w]
        sl=g.where(lambda c:(c[:,0]>.50)&(np.abs(c[:,1])<1.05)); ins,rest=g.split(lambda P:DO(P)+GAP,sl); strip,_=g.split(lambda P:DO(P)-GAP,rest); s.card=g.copy(ins); g.drop(ins); g.drop(strip); s.rest=g.clean(); F=[tuple(p) for p in s.card.P]+[tuple(p) for p in g.P]; s.tree=BVHTree.FromPolygons(F,[list(f) for f in s.card.F]+[[i+len(s.card.P) for i in f] for f in g.F])
    def x(s,y,z,o=.36):
        h=s.tree.ray_cast((o,float(y),float(z)),(1,0,0))[0]
        if h: return h.x
        for d in (.004,-.004,.010,-.010,.02,-.02,.04):
            h=s.tree.ray_cast((o,float(y)+d,float(z)+abs(d)*.3),(1,0,0))[0]
            if h: return h.x
        return s.tree.find_nearest((.7,float(y),float(z)))[0].x
    def wall(s,edges,steps,out):
        for a,b in edges:
            xs=(s.x(a[1],a[2]),s.x(b[1],b[2])); prev=[b,a]
            for f,off,mt in steps: w=[lerp(b[0],xs[1],f)+off,lerp(a[0],xs[0],f)+off]; nxt=[V(w[0],b[1],b[2]),V(w[1],a[1],a[2])]; out.add([prev[0],prev[1],nxt[1],nxt[0]],[[0,1,2,3]],mt); prev=nxt
def grille(m,x,y,z,r): P=Plane((x,y,z),(0,1,0),UP); P.n=IN; P.R=np.stack([P.u,P.v,P.n],1); m.merge(revolve([(r,-.006),(r,.004),(r-.004,.007),(r-.008,.004)],44,'steel','z').moved(lambda A:A@P.R.T+P.o)); m.merge(revolve([(r-.007,.003),(r*.55,.0065),(.0005,.0085)],40,'speaker','z').moved(lambda A:A@P.R.T+P.o))
class Dashboard:
    """profile points (y, z, droop) from the windscreen down to the footwell, swept across the car"""
    def __init__(s,ctrl,half,bow=.045,droop=.022): s.c=ctrl; s.h=half; s.b=bow; s.d=droop
    def __call__(s,x,t,off=0):
        f=lambda t:crom_at([(y-s.b*(x/s.h)**2,z-s.d*k*(x/s.h)**2) for y,z,k in s.c],t); n=len(s.c)-1; y,z=f(min(t,n-1e-6)); a=f(min(n-1e-6,t+.02)); b=f(max(0,t-.02)); d=V(a[0]-b[0],a[1]-b[1]); d/=np.linalg.norm(d); return V(x,y+off*-d[1],z+off*d[0])
    def skin(s,mat,x1=None): 
        n=len(s.c)-1; tt=np.linspace(0,n,n*6+1); X=np.concatenate([np.linspace(0,(x1 or s.h)*.95,28),np.array([.98,1.0])*(x1 or s.h)]); g=grid(np.array([[s(x,t) for x in X] for t in tt]),'leather',flip=True); w=len(X)-1
        for i in range(len(g.F)): g.M[i]=mat((tt[i//w]+tt[i//w+1])/2)
        return g
    def seam(s,t,x0,x1,off=0,n=50): return np.array([s(x,t,off) for x in np.linspace(x0,x1,n)])
    def nrm(s,t,x0,x1,n=50): return np.array([s(x,t,1)-s(x,t) for x in np.linspace(x0,x1,n)])
def shifter(one,y,z,h=.10,style='ball'):
    one.merge(prism([(.046*math.copysign(abs(math.cos(t))**.5,math.cos(t)),y+.054*math.copysign(abs(math.sin(t))**.5,math.sin(t))) for t in np.arange(40)/40*2*math.pi],(0,1,2),z-.004,z+.0035,'chrome',.0015)); rows=[[(r*.045*math.copysign(abs(math.cos(t))**(.55+.4*k/.06),math.cos(t))*(1+.03*math.sin(6*t)),y+r*.052*math.copysign(abs(math.sin(t))**(.55+.4*k/.06),math.sin(t)),z+k) for t in np.arange(40)/40*2*math.pi] for k,r in ((.002,.90),(.008,.93),(.014,.80),(.020,.83),(.026,.68),(.033,.70),(.040,.52),(.048,.52),(.056,.32),(.060,.26))]; one.merge(grid(np.array(rows),'leather',closeu=True))
    K=lambda pr,m,n=30:one.merge(revolve(pr,n,m,'z').moved(lambda A:A+V(0,y,z))); K([(.0062,.055),(.0062,h-.02)],'chrome'); mt='steel' if style=='ball' else 'leather'; K([(.0085,h-.028),(.0150,h-.018),(.0225,h),(.0235,h+.012),(.0215,h+.024),(.0150,h+.033),(.0005,h+.0365)],mt,36); p=Plane((0,y,z+h+.0368),RIGHT,V(0,-1,0)); [one.merge(p.text(t,a,b,.0060)) for t,a,b in (('1',-.0085,.0072),('3',0,.0072),('5',.0085,.0072),('2',-.0085,-.0072),('4',0,-.0072),('6',.0085,-.0072))]; [one.merge(p.box(a,0,.0008,.0080,.0005,'ink',.0002,.0002,1)) for a in (-.0085,0,.0085)]; one.merge(p.box(0,0,.0178,.0008,.0005,'ink',.0002,.0002,1))
def door_card(d,words,Z,arm_z,arm_y,pull_y,lever,speaker,belt,y0,y1,HOLD):
    """panel furniture shared by both cars. Z: Lining. Everything sits on the panel itself"""
    px=Z.x; run=lambda z,a,b,off=0,n=50:np.array([(px(y,z)-off,y,z) for y in np.linspace(a,b,n)]); ar=lambda y:px(y,arm_z-.008); a0,a1=arm_y
    pad=np.array([[(ar(y)+a,y,arm_z+b) for a,b in ((.016,-.016),(-.006,-.004),(-.014,.004),(-.010,.0135),(.010,.0165),(.040,.0165))] for y in np.linspace(a0,a1,30)]); d.merge(grid(pad,'leather')); d.merge(stitch(np.array([(ar(y)-.004,y,arm_z+.0152) for y in np.linspace(a0+.02,a1-.02,40)]),UP))
    sw=Plane((ar(a0-.09)-.004,a0-.09,arm_z+.009),(-1,0,0),(0,-1,0)); d.merge(sw.box(-.018,0,.058,.150,.016,'gloss',.007,-.004))
    for b,n,o in ((.030,'win_l','win_r'),(-.006,'win_r','win_l')): B=box(sw.at(-.020,b,.0062),(.022,.026,.007),'button',.0025,3,sw.R@rx(-.16)); B.merge(sw.box(-.020,b-.0085,.008,.0012,.0012,'ink',.0003,.0095,1)); door_control(n,B,sw.at(-.020,b,.0062),-sw.n,other=o)
    B=sw.box(-.020,-.046,.034,.017,.006,'button',.0025,.0055); B.merge(sw.box(-.020,-.0560,.012,.0014,.0012,'lampr',.0004,.0052,1)); door_control('lock',B,sw.at(-.020,-.046,.0055),-sw.n,words=sw.text('LOCK',-.020,-.046,.0062,c=.0088)); p0,p1=pull_y; z0=arm_z+.012; m=(p0+p1)/2; xs=px(m,z0)
    d.merge(tube(crom([(px(p0,z0-.03)+.004,p0-.012,z0-.030),(px(p0,z0)-.030,p0+.004,z0-.004),(xs-.040,lerp(p0,p1,.32),z0),(xs-.040,lerp(p0,p1,.68),z0),(px(p1,z0)-.030,p1-.004,z0-.004),(px(p1,z0-.03)+.004,p1+.012,z0-.030)],6),.0108,14,'leather')); HOLD['pull']=(round(xs-.040,4),round(z0,4),round(-m,4))
    ly,lz=lever; d.merge(ell((px(ly,lz)+.002,ly,lz),(.010,.060,.024),'gloss',32,12,3)); door_control('release',box((px(ly,lz)-.010,ly+.008,lz+.002),(.009,.076,.015),'chrome',.0044,4,rz(-.10)),(px(ly,lz)-.004,ly-.030,lz+.002),UP,'lever',.34); sy,sz,sr=speaker; grille(d,px(sy,sz)-.004,sy,sz,sr)
def finish(L,Z,q,d,words,obj,car,O,rim='paint'):
    if hasattr(car,'hind'): car.hind.walls(L,Z,q,d)
    else: Z.wall(L['body_rim'],((0,-.022,'paint'),(1,.026,rim),(1,0,'rubber')),q); Z.wall(L['door_rim'],((0,-.014,'paint'),(1,.018,rim),(1,0,'plastic')),d)
    O.append(obj('door_R',d.mirrored(),loc=tuple(car.HINGE*V(-1,1,1)))); d.merge(words); O.append(obj('door_L',d,loc=tuple(car.HINGE))); q.merge(Z.rest)
def floor_mats(q,one,x0,x1,y0,y1,z):
    q.merge(box(((x0+x1)/2*.5+.17,(y0+.95)/2,z-.012),(.70,.95-y0,.024),'carpet',.004)); mat=[(x0,y0),(x1-.05,y0),(x1,y0+.07),(x1,y1-.02),(x1-.02,y1),(x0+.02,y1),(x0,y1-.03)]; q.merge(prism(mat,(0,1,2),z,z+.0085,'carpet',.003)); e=np.array([(x,y,z+.0085) for x,y in mat+mat[:1]]); q.merge(piping(e,.0040,'leather')); c=V((x0+x1)/2,(y0+y1)/2,0); q.merge(stitch((e-c)*V(.95,.96,1)+c,UP)); n=11
    for k in range(n): q.merge(box(((x0+x1)/2,y0+.10+.021*k,z+.0105),(.22,.0072,.0035),'rubber',.0014,2))
    for s in (-1,1): one.merge(text('JADE',.036,'stitch',(s*(x0+x1)/2,y1-.085,z+.0092),(-1,0,0),(0,-1,0),depth=.0005))
def roadster(car,L,obj):
    H,WC,WT,DO,GAP,CK=car.H,car.WC,car.WT,car.DO,car.GAP,car.CK; K=L['skin']; hx=H[0]; q=Mesh(); one=Mesh(); O=[]; d=Mesh(); words=Mesh(); FL=.180; HOLD=L['hold']={}
    zt={}; 
    def topz(x,y):
        k=(round(x,4),round(y,4)); zt[k]=zt[k] if k in zt else K.top(x,y)[2]+.004; return zt[k]
    lv=[(0,0,0),(.010,-.006,-.001),(.022,-.014,0),(.045,-.018,0),(.072,-.020,0),(.098,-.022,0),(.104,-.028,0),(.138,-.036,0),(.170,-.052,0),(.196,-.066,0),(.212,-.068,0),(.224,-.058,0),(.26,-.042,0),(.34,-.032,0),(.44,-.034,0),(.54,-.038,0),(.62,-.042,0),(.72,-.046,0)]
    arm=lambda x,y:smooth((x-.50)/.15)*smooth((y+.34)/.18)*(1-smooth((y-.58)/.16)); Z=Lining(CK,lv,['leather']*5+['steel']+['carbon']*2+['leather']*4+['plastic']*3+['carpet']*2,topz,FL,DO,GAP,arm)
    d.merge(L['door']); d.merge(L['door_parts']); d.merge(Z.card); zb=lambda y,dz:topz(.690,y)-dz; follow=lambda dz,y0,y1,off=0,n=54:np.array([(Z.x(y,zb(y,dz))-off,y,zb(y,dz)) for y in np.linspace(y0,y1,n)])
    for dz in (.028,.036): d.merge(stitch(follow(dz,-.30,.75),(-.6,0,.8)))
    d.merge(tube(follow(.109,-.30,.76,.0016),.0020,6,'ambient')); d.merge(stitch(follow(.222,-.24,.62,.002),(-.7,0,.7)))
    door_card(d,words,Z,.672,(.12,.62),(.19,.36),(.060,.760),(-.190,.360,.066),None,-.3,.75,HOLD)
    pk=np.array([[(Z.x(y,z)-o*smooth((y+.10)/.06)*(1-smooth((y-.52)/.06)),y,z) for z,o in ((.262,.002),(.272,.028),(.330,.042),(.386,.046),(.392,.042),(.386,.038),(.340,.032),(.30,.016))] for y in np.linspace(-.10,.58,40)]); d.merge(grid(pk,'plastic')); d.merge(box((Z.x(.60,.31)-.004,.600,.310),(.010,.050,.020),'red',.004)); d.merge(box((.770,.796,.64),(.050,.012,.080),'steel',.003)); q.merge(box((.770,.816,.64),(.040,.012,.056),'steel',.003)); [q.merge(box((.765,-.378,z),(.060,.028,.064),'steel',.006)) for z in (.40,.70)]
    finish(L,Z,q,d,words,obj,car,O); floor_mats(q,one,.120,.560,-.44,.13,FL+.006)
    # ---- dashboard
    D=Dashboard([(-.475,.872,1),(-.40,.884,.9),(-.31,.885,.8),(-.235,.869,.6),(-.195,.838,.4),(-.180,.795,.3),(-.190,.740,.2),(-.205,.685,.1),(-.240,.600,0),(-.310,.530,0),(-.40,.49,0)],.690,.040,.016); q.merge(D.skin(lambda t:'suede' if t<2.4 else 'leather' if t<4.35 else 'carbon' if t<5.6 else 'leather' if t<7.6 else 'plastic',.672))
    for t in (2.36,2.54): q.merge(stitch(D.seam(t,0,.66),D.nrm(t,0,.66)))
    q.merge(piping(D.seam(2.45,0,.665,-.0012),.0026,'leather')); [q.merge(tube(D.seam(t,.02,.668,.0008),r,6,m)) for t,r,m in ((4.35,.0024,'chrome'),(5.62,.0024,'chrome'),(5.74,.0019,'ambient'))]; vent(q,D(.612,4.95,.012),.0300); one.merge(box((0,-.452,.8825),(.90,.028,.008),'gloss',.003)); [q.merge(box((x,-.452,.8870),(.0032,.023,.0032),'satin',.001,1)) for x in np.arange(.006,.44,.0115)]
    # screen, radio panel, three climate knobs
    SC=Plane((0,-.1600,.800),RIGHT,V(0,-.16,1)); one.merge(SC.box(0,-.002,.192,.118,.018,'gloss',.008,-.011,4)); one.add([SC.at(-.085,-.0420,.0002),SC.at(.085,-.0420,.0002),SC.at(.085,.0504,.0002),SC.at(-.085,.0504,.0002)],[[0,1,2,3]],'screen'); PLANES['screen']=(SC.at(-.085,-.0420),SC.u*.170,SC.v*.0924); 
    for k,t in enumerate(('MAP','<<','>>','VOL')): B=SC.box(-.060+.040*k,-.0505,.033,.0110,.0040,'button',.0015,-.0008); B.merge(SC.text(t,-.060+.040*k,-.0505,.0062,c=.0014)); control(('map','prev','next','volume')[k],B,SC.at(-.060+.040*k,-.0505,0),-SC.n,'push',.0016)
    ST=Plane((0,-.1870,.655),RIGHT,V(0,.10,1)); q.merge(prism([(-.200,.735),(-.190,.655),(-.170,.575),(-.30,.56),(-.32,.73)],(1,2,0),0,.112,'plastic',.004)); one.merge(ST.box(0,-.004,.204,.150,.006,'gloss',.004,.0014))
    for k,t in enumerate(('TEMP','FAN','MODE')): a=-.062+.062*k; B=Mesh(); knob(Plane(ST.at(a,-.036,.0045),ST.u,ST.v),0,0,.0195,.0175,B); control(('temp_l','fan','mode')[k],B,ST.at(a,-.036,.0045),ST.n,'turn',.45); one.merge(ST.text(t,a,-.0665,.0064,c=.0046))
    for s in (-1,1): vent(one,ST.at(s*.056,.036,.004),.0285)
    # red start button and light switch, digital cluster
    p=Plane(D(hx+.193,4.95,.004),RIGHT,UP); one.merge(p.turn([(.0215,-.004),(.0215,.004),(.0190,.0066),(.0168,.0050)],0,0,36,'chrome')); B=p.turn([(.0166,.0054),(.0150,.0076),(.0005,.0082)],0,0,32,'lampr'); B.merge(p.text('ENGINE',0,.0036,.0058,'ink',.0084)); B.merge(p.text('START',0,-.0044,.0058,'ink',.0084)); control('start',B,p.at(0,0,.005),-p.n)
    PZ=.872; ps=lambda t,a,c:(a*math.copysign(abs(math.sin(t))**.80,math.sin(t)),c*(math.copysign(abs(math.cos(t))**.80,math.cos(t)) if math.cos(t)>0 else .74*math.copysign(abs(math.cos(t))**.55,math.cos(t)))); TT=np.linspace(-math.pi,math.pi,73); F0=-.190
    hood=np.array([[(hx+ps(t,a,c)[0],y-.016*math.cos(t),PZ+ps(t,a,c)[1]) for t in TT] for a,c,y in ((.100,.040,-.42),(.138,.068,-.36),(.158,.084,-.28),(.165,.089,-.18),(.166,.090,-.125),(.163,.087,-.115),(.158,.082,-.115),(.154,.078,-.124),(.151,.075,F0+.001))]); one.merge(grid(hood,'leather',flip=True)); r1=(hood[3]+hood[4]*2)/3; one.merge(stitch(r1[10:-10]+V(0,0,.0006),r1[10:-10]-V(hx,-.15,PZ),.009)); one.merge(tube(hood[6]+V(0,.001,0),.0015,6,'red')); one.merge(prism([(hx+ps(t,.153,.077)[0],PZ+ps(t,.153,.077)[1]) for t in TT[:-1]],(0,2,1),F0-.008,F0,'dial'))
    GP=Plane((hx,F0+.0008,PZ+.004),RIGHT,UP); one.add([GP.at(-.122,-.0455,.0005),GP.at(.122,-.0455,.0005),GP.at(.122,.0575,.0005),GP.at(-.122,.0575,.0005)],[[0,1,2,3]],'info'); PLANES['info']=(GP.at(-.122,-.0455),GP.u*.244,GP.v*.103)
    # ---- tunnel
    sec=pch([-.42,-.2,.10,.5,.97],[.565,.560,.560,.590,.610]); Yc=np.linspace(-.40,.95,34); T=np.array([[(0,y,sec(y)),(.058,y,sec(y)),(.070,y,sec(y)-.003),(.080,y,sec(y)-.014),(.085,y,sec(y)-.034),(.088,y,sec(y)-.060),(.096,y,.38),(.102,y,.30),(.110,y,FL)] for y in Yc]); g=grid(T,'leather'); 
    for i in range(len(g.F)): g.M[i]=('plastic','plastic','leather','leather','leather','leather','carpet','carpet')[i%8]
    q.merge(g); side=lambda k,off=0:np.array([T[j,k]+V(off,0,0) for j in range(3,34)]); q.merge(stitch(side(3,.0005),(.7,0,.7))); q.merge(tube(side(5,.0008),.0020,6,'chrome')); q.merge(tube(side(6,.0006),.0016,6,'ambient')); zc=lambda y:float(sec(y))
    one.merge(prism([(-.062,-.17),(.062,-.17),(.062,.215),(-.062,.215)],(0,1,2),.556,.5665,'steel',.002).moved(lambda A:A+np.stack([0*A[:,0],0*A[:,0],np.maximum(0,sec(A[:,1])-.560)],1))); shifter(one,.040,zc(.04)+.0075,.105)
    p=Plane((0,-.105,zc(-.105)+.0075),RIGHT,V(0,-1,0)); one.merge(p.ring(0,0,.0345,.0400,.0035,'chrome',44)); one.merge(p.turn([(.0345,.002),(.0335,-.004),(.0005,-.004)],0,0,40,'rubber')); [one.merge(p.ring(0,0,r-.001,r+.001,-.0022,'rubber',30)) for r in (.010,.018,.026)]
    for k,t in enumerate(('TOP','VSA','!')): p=Plane((-.034+.034*k,.158,zc(.158)+.0085),RIGHT,V(0,-1,0)); B=p.box(0,0,.026,.030,.006,'button',.003,.002); B.merge(p.text(t,0,.004,.0085 if t!='!' else .012,'lampr' if t=='!' else 'ink',.0055)); B.merge(p.box(0,-.008,.011,.0017,.0006,'lampr' if t=='!' else 'lampb',.0002,.0052,1)); control(('top','esc','hazard')[k],B,p.at(0,0,.002),-p.n)
    # hand brake with a stitched boot, lidded box behind it
    one.merge(prism([(-.024,.235),(.024,.235),(.024,.420),(-.024,.420)],(0,1,2),zc(.3)-.01,zc(.42)+.006,'satin',.003)); one.merge(ell((0,.360,zc(.36)+.012),(.022,.060,.022),'leather',28,12,2.4)); hb=np.array([(0,.375,zc(.37)+.012),(0,.300,zc(.30)+.044),(0,.215,zc(.21)+.074)]); B=tube(crom([hb[0],hb[1],hb[2]],6),np.interp(np.linspace(0,1,13),[0,.35,.45,1],[.0085,.0095,.0145,.0135]),16,'leather'); B.merge(tube([hb[2],hb[2]+V(0,-.012,.0045)],.0075,14,'chrome')); B.merge(stitch(np.array([lerp(hb[1],hb[2],t)+V(0,.004,.0142) for t in np.linspace(.1,.95,10)]),UP)); control('park',B,hb[0],(1,0,0),'lever',-.34)
    one.merge(ell((0,.650,zc(.65)+.006),(.076,.170,.026),'leather',52,16,4.0)); [one.merge(stitch(np.array([(s*.054,y,zc(.65)+.0312-.003*(abs(y-.65)/.15)**6) for y in np.linspace(.515,.785,28)]),UP)) for s in (-1,1)]; one.merge(box((0,.483,zc(.48)+.008),(.034,.010,.012),'chrome',.004))
    # ---- footwell, knee panel, glove box, pedals
    X=np.linspace(0,.66,18); q.merge(grid(np.array([[(x,-.40,.49) for x in X],[(x,-.49,.40) for x in X],[(x,-.56,.28) for x in X],[(x,-.44,FL+.004) for x in X]]),'carpet',flip=True)); pedals(one,hx,-.475,FL)
    for s in (1,-1):
        k0=np.array([[D(x,t,.006*smooth((x-.145)/.02)*(1-smooth((x-.56)/.02)))*V(s,1,1) for x in np.linspace(.140,.580,24)] for t in np.linspace(6.0,8.6,14)]); one.merge(grid(k0,'plastic' if s>0 else 'leather',flip=s>0)); e=np.concatenate([k0[1,1:-1],k0[1:-1,-2],k0[-2,1:-1][::-1],k0[1:-1,1][::-1]]); one.merge(tube(e,.0012,5,'shut'))
        if s<0: one.merge(box(k0[4,11]+V(0,.007,.002),(.086,.012,.016),'chrome',.005,4)); one.merge(text('JADE',.026,'chrome',D(-.385,4.95,.0016),RIGHT,UP,depth=.0009)); one.merge(text('AIRBAG',.009,'shut',D(-.50,3.3,.0012),RIGHT,UP))
    # ---- header: visors, lamp, roof catches
    for x in (.115,.290): pass
    R_=rx(-.36); c=V(.265,.150,1.246); q.merge(box(c,(.290,.110,.015),'suede',.006,4,R_)); q.merge(tube([c+V(-.145,-.042,.004),c+V(.150,-.042,.004)],.0040,8,'plastic')); one.merge(box((0,.130,1.262),(.130,.090,.020),'plastic',.007,4,R_)); B=Mesh(); [B.merge(ell((s*.034,.134,1.2525),(.016,.013,.005),'domelens',20,8)) for s in (-1,1)]; control('dome',B,(0,.134,1.2525),UP,'push',.0015); q.merge(box((.470,.150,1.236),(.055,.030,.015),'steel',.005,3,R_))
    # ---- behind the seats: hoops, wind deflector, folded roof
    for s in (1,):
        t=np.linspace(-1,1,33); w=.128; U=np.array([(hx+w*(np.sign(a)*(1-(1-min(1,abs(a)*1.35))**2.2)),.930+.030*(1-b),lerp(.86,1.122,b)) for a,b in [(a,(1-max(0,(abs(a)-.42)/.58)**1.15)) for a in t]]); q.merge(tube(U,.0215,16,'satin')); q.merge(prism([(p[0]*1.0,p[2]) for p in U[3:-3]],(0,2,1),.936,.946,'speaker')); q.merge(box((hx,.945,.905),(.330,.060,.060),'plastic',.014,4))
    one.merge(box((0,.955,.955),(.400,.006,.150),'glass',.002)); q.merge(box((.325,.955,.880),(.650,.040,.050),'plastic',.010)); xs=np.linspace(0,.640,24); rows=[]
    for k,(y,h) in enumerate(((.965,-.02),(.968,.030),(.985,.050),(1.005,.046),(1.012,.034),(1.022,.050),(1.045,.062),(1.070,.058),(1.080,.044),(1.092,.056),(1.120,.060),(1.150,.050),(1.176,.028),(1.186,-.004))): rows.append([(x,y-.045*(x/.64)**3,K.top(min(x,.62),y-.045*(x/.64)**3 if y<.99 else y)[2]*0+car.top(x,1.05)+h*(1-.85*smooth((x-.57)/.07))+.004*math.sin(x*31+k)) for x in xs])
    q.merge(grid(np.array(rows),'fabric',flip=True)); q.merge(tube(crom([(.622,.890,.894),(.622,.945,.918),(.598,1.02,.944),(.555,1.10,.952)],6),.013,10,'satin'))
    sp=Plane((.752,.20,.2235),(0,1,0),(-1,0,0)); q.merge(sp.box(0,0,.500,.050,.003,'steel',.0014)); [one.merge(Plane((s*.752,.20,.2235),(0,s,0),(-s,0,0)).text('J A D E',0,-.002,.028,'ink',.0018)) for s in (-1,1)]
    O.append(obj('cabin',q,True))
    W=pch([0,.12,.30,.46,.58,.68,.78,.90],[.222,.236,.250,.232,.188,.138,.128,.114]); S=pch([0,.12,.30,.48,.60,.70,.90],[.020,.056,.070,.046,.012,.004,.008])
    one.merge(bucket(hx,1,H,19,FL,.90,W,S,pl_to=.52)); one.merge(bucket(-hx,-1,H,19,FL,.90,W,S,pl_to=.52)); column(one,WC,WT,.27); O.append(obj('cabin_driver',one)); O.append(obj('steering',tilt_in(sport_wheel(),WC,WT),loc=tuple(WC)))
    c_=np.array(CK); m_=c_[:,0]>.60; o_=np.argsort(c_[m_][:,1]); xb=lambda y:float(np.interp(y,c_[m_][o_,1],c_[m_][o_,0])); belt=lambda y:topz(xb(y),y)+.001; pil=[lerp(V(.668,-.430,.868),V(.594,.100,1.238),a)+V(.004,-.010,.026)*math.sin(math.pi*a) for a in np.linspace(0,.94,16)]
    window(lambda y:xb(y)+.003,belt,pil,.760,1.222,.604,(.030,0,-.350)); tz=lambda x,y:float(K.top(x,y)[2]); cx=lambda y:float(car.crest_x(y))-.020; softtop([(.070,1.310,1.256,.602),(.30,1.332,1.266,.616),(.62,1.322,1.250,.620),(.86,1.276,1.198,.624),(1.04,1.130,1.085,.645),(1.20,tz(0,1.20)+.012,tz(.655,1.20)+.006,.660)],tz(0,1.20),lambda y:(cx(y),y,tz(cx(y),y)+.003),.775,(.92,1.135,9)); return O
def dials(one,O,GP,obj,sets,R0=.0500):
    """round instruments: (offset, marks, small steps, unit, needle name, red from)"""
    for cx,marks,per,unit,name,red in sets:
        one.merge(GP.turn([(R0+.0055,-.002),(R0+.0055,.008),(R0+.0035,.0105),(R0+.0010,.0095),(R0,.002)],cx,0,60,'satin')); one.merge(GP.turn([(R0,.0015),(.0005,.0015)],cx,0,48,'dial')); one.merge(GP.turn([(R0*.985,.0020),(R0*.985,.0026),(R0*.970,.0026)],cx,0,60,'ink')); n=(len(marks)-1)*per
        for k in range(n+1):
            a=math.radians(lerp(-128,128,k/n)); big=k%per==0; r=R0*(.875 if big else .905); one.merge(box(GP.at(cx+r*math.sin(a),r*math.cos(a),.0024),(.0017 if big else .0008,R0*(.155 if big else .085),.0009),'needle' if red and k/n>=red else 'ink',.0003,1,GP.R@rz(-a)))
            if big: r=R0*.705; one.merge(GP.text(marks[k//per],cx+r*math.sin(a),r*math.cos(a),.0105 if len(marks[0])<2 and len(marks)<11 else .0088,'ink',.0024))
        one.merge(GP.text(unit,cx,-R0*.50,.0070,'ink',.0024)); k=Mesh(); k.merge(GP.turn([(.0085,.0030),(.0085,.0070),(.0068,.0085),(.0005,.0089)],cx,0,24,'gloss')); k.merge(prism([(-.0014,-.010),(.0014,-.010),(.0006,R0*.88),(-.0006,R0*.88)],(0,1,2),.0046,.0060,'needle').moved(lambda A:A@GP.R.T+GP.at(cx,0))); O.append(obj(name,k,loc=tuple(GP.at(cx,0))))
def coupe(car,L,obj):
    H,WC,WT,DO,GAP,CK=car.H,car.WC,car.WT,car.DO,car.GAP,car.CK; K=L['skin']; hx=H[0]; q=Mesh(); one=Mesh(); O=[]; d=Mesh(); words=Mesh(); FL=.205; HOLD=L['hold']={}; g1='greyleather'; g2='greycloth'; zt={}
    def topz(x,y):
        k=(round(x,4),round(y,4)); zt[k]=zt[k] if k in zt else K.top(x,y)[2]+.003; return zt[k]
    lv=[(0,0,0),(.010,-.006,-.001),(.022,-.014,0),(.050,-.018,0),(.085,-.020,0),(.120,-.024,0),(.150,-.036,0),(.180,-.056,0),(.205,-.070,0),(.222,-.072,0),(.234,-.060,0),(.27,-.044,0),(.35,-.034,0),(.45,-.036,0),(.55,-.040,0),(.63,-.044,0),(.72,-.048,0)]
    arm=lambda x,y:smooth((x-.52)/.15)*smooth((y+.50)/.18)*(1-smooth((y-.52)/.14)); Z=Lining(CK,lv,[g1]*6+['satin']+[g1]*4+[g2]*3+['carpet']*2,topz,FL,DO,GAP,arm)
    [d.merge(L[k]) for k in ('door','door_parts')]; door_control('window',L['door_glass'],(0,0,0),(.120,0,-.262),'window',1); d.merge(Z.card); zb=lambda y,dz:topz(.700,y)-dz; follow=lambda dz,y0,y1,off=0,n=54:np.array([(Z.x(y,zb(y,dz))-off,y,zb(y,dz)) for y in np.linspace(y0,y1,n)])
    for dz in (.030,.038): d.merge(stitch(follow(dz,-.48,.68),(-.6,0,.8)))
    for dz in (.105,): d.merge(stitch(follow(dz,-.44,.66),IN))
    d.merge(tube(follow(.150,-.46,.68,.0012),.0020,6,'chrome')); door_card(d,words,Z,.672,(-.02,.52),(.10,.30),(-.100,.765),(-.330,.390,.076),None,-.45,.68,HOLD)
    pk=np.array([[(Z.x(y,z)-o*smooth((y+.22)/.06)*(1-smooth((y-.46)/.06)),y,z) for z,o in ((.312,.002),(.322,.028),(.380,.040),(.432,.044),(.438,.040),(.432,.036),(.390,.030),(.35,.016))] for y in np.linspace(-.22,.52,40)]); d.merge(grid(pk,g1)); d.merge(stitch(np.array([(Z.x(y,.432)-.0445,y,.428) for y in np.linspace(-.14,.44,44)]),IN))
    # ---- lining of roof, pillars and window frames; the part inside the door outline belongs to the door
    TH=.036; Q,T,_=car.house(TH); Q.drop(Q.where(lambda c:c[:,2]<car.crest_z(c[:,1])-.012)); Q.clean(); rv=[]
    for w in (car.WIN,car.QWIN):
        o=Outline(w); s=Q.where(lambda c:np.ones(len(c),bool)); i,r=Q.split(lambda P:o(P)-.010,s); e=[(np.array(Q.P[a]),np.array(Q.P[b])) for a,b in Q.boundary(i)]; e=[(a,b) for a,b in e if abs(o(a[None])[0]-.010)<9e-4 and abs(o(b[None])[0]-.010)<9e-4]; Q.drop(i); rv.append((e,o))
    Q.clean(); T.drop(T.where(lambda c:c[:,1]>.925)); T.clean(); s=Q.where(lambda c:c[:,1]>.925); 
    T.split(lambda P:car.TB-P[:,0],T.where(lambda c:(c[:,1]<.80)&(c[:,0]<.30))); iq,_=Q.split(lambda P:DO(P)+GAP,Q.where(lambda c:(c[:,1]>-.62)&(c[:,1]<.85))); sT=lambda P:np.maximum(np.maximum(.050-P[:,1],P[:,1]-.738),car.TB+.002-P[:,0]); it,_=T.split(lambda P:sT(P)+GAP,T.where(lambda c:(c[:,0]>car.TB)&(c[:,1]<.85))); inner=Mesh(); inner.merge(Q.copy(iq,m=g1)); inner.merge(T.copy(it,m=g2)); Q.drop(iq); T.drop(it); fixed=Mesh(); Q.paint(range(len(Q.F)),g1); T.paint(range(len(T.F)),g2); fixed.merge(Q.clean()); fixed.merge(T.clean())
    d.merge(inner.flip()); q.merge(fixed.flip())
    for (e,o),tgt in zip(rv,(d,q)):
        out=V(.9,0,.3)*(TH-.004)
        for a,b in e: car.shellwall([(a,b)],lambda p:out,'gloss',tgt,False,tuple(np.mean(o.p,0)))
    e1,e2,e3,e4=L['house_rims']; side=lambda p:-V(.9,0,.3)*TH; up=lambda p:V(-.6*TH*p[0],0,-TH)
    keep=lambda E:[e for e in E if min(e[0][2],e[1][2])>.86]
    car.shellwall(keep(e1),side,'satin',d,True); car.shellwall(keep(e2),side,'rubber',q,False); car.shellwall(e3,up,'satin',d,True); car.shellwall(e4,up,'rubber',q,False)
    d.merge(box((.300,.390,1.2215),(.040,.300,.014),'plastic',.006,3)); q.merge(box((0,.390,1.2350),(.390,.690,.020),g2,.008,3)); [one.merge(box((0,y,1.2235),(.110,.060,.010),'plastic',.004,3)) for y in (.20,)]; B=Mesh(); [B.merge(ell((s*.026,.20,1.2180),(.015,.018,.004),'domelens',20,8)) for s in (-1,1)]; control('dome',B,(0,.20,1.218),UP,'push',.0015)
    finish(L,Z,q,d,words,obj,car,O); floor_mats(q,one,.135,.580,-.66,.06,FL+.006)
    # ---- dashboard: flat top, square face
    D=Dashboard([(-.745,.893,1),(-.62,.903,.9),(-.46,.901,.7),(-.350,.889,.5),(-.312,.862,.4),(-.302,.805,.3),(-.310,.745,.2),(-.335,.680,.1),(-.390,.600,0),(-.480,.535,0),(-.58,.49,0)],.700,.030,.012); q.merge(D.skin(lambda t:g1 if t<4.2 else 'bumper' if t<5.5 else g1 if t<7.6 else 'plastic',.690))
    for t in (3.1,3.28): q.merge(stitch(D.seam(t,0,.67),D.nrm(t,0,.67)))
    [q.merge(tube(D.seam(t,.02,.684,.0004),.0016,6,'shut')) for t in (4.2,5.52)]; one.merge(box((0,-.700,.9035),(.98,.030,.008),'gloss',.003)); [q.merge(box((x,-.700,.9080),(.0032,.024,.0032),'satin',.001,1)) for x in np.arange(.006,.48,.0115)]
    def slot(c,w,h):                                 # square air vent
        P=Plane(c,RIGHT,UP); one.merge(P.box(0,0,w+.018,h+.018,.012,'gloss',.004,-.004)); one.merge(P.box(0,0,w,h,.004,'shut',.002,.0012)); [one.merge(box(P.at(0,b,.0045),(w-.004,.0040,.011),'satin',.0014,2,P.R@rx(-.4))) for b in np.linspace(-h/2+.007,h/2-.007,4)]; one.merge(P.box(0,0,.008,h*.6,.005,'chrome',.0015,.009))
    slot(D(.612,4.85,.006),.092,.044); slot(D(-.612,4.85,.006),.092,.044)
    import timecabin; timecabin.fit(car,L,q,one,O,obj,D,FL)
    # ---- footwells, knee panels, pedals
    X=np.linspace(0,.665,18); q.merge(grid(np.array([[(x,-.56,.49) for x in X],[(x,-.66,.41) for x in X],[(x,-.745,.30) for x in X],[(x,-.64,FL+.004) for x in X]]),'carpet',flip=True)); pedals(one,hx,-.650,FL)
    for s in (1,-1):
        k0=np.array([[D(x,t,.006*smooth((x-.155)/.02)*(1-smooth((x-.60)/.02)))*V(s,1,1) for x in np.linspace(.150,.620,24)] for t in np.linspace(5.9,8.6,14)]); one.merge(grid(k0,g1,flip=s>0)); e=np.concatenate([k0[1,1:-1],k0[1:-1,-2],k0[-2,1:-1][::-1],k0[1:-1,1][::-1]]); one.merge(tube(e,.0013,5,'shut'))
        if s<0: one.merge(box(k0[4,11]+V(0,.007,.002),(.070,.012,.020),'chrome',.004,4))
    # ---- visors, mirror, back panel with its little window
    R_=rx(-.12); c=V(.345,-.005+.075,1.2130); q.merge(box((.375,.120,1.2050),(.260,.110,.012),g2,.005,4,R_)) if False else None
    one.merge(box((0,-.005,1.182),(.220,.030,.062),'satin',.014)); one.merge(box((0,.0125,1.182),(.200,.006,.047),'mirror',.002)); one.merge(tube([(0,-.018,1.196),(0,-.035,1.226)],.010,8,'satin'))
    yb=.915; xt=lambda z:float(car.side_at(np.array(yb),np.array(np.clip((z-car.Bz(yb))/(float(car.E_(yb)[1])-car.Bz(yb)),0,1)),TH)[0]); zs=np.linspace(.86,1.195,12); q.merge(grid(np.array([[(lerp(0,xt(z),u),yb+.03*(1-u*u),z) for u in np.linspace(0,1,14)] for z in zs]),g1,flip=True)); q.merge(box((.20,yb+.022,1.045),(.42,.010,.150),'gloss',.004)); q.merge(tube(np.array([(x,yb+.016,z) for x,z in ((0,1.124),(.405,1.120),(.412,1.112),(.412,.978),(.405,.970),(0,.970))]),.005,8,'satin',cap=False))
    q.merge(box((.33,.905,.885),(.66,.06,.05),g1,.014,4)); sp=Plane((.800,.10,.2865),(0,1,0),(-1,0,0)); q.merge(sp.box(0,0,.540,.050,.003,'steel',.0014)); [one.merge(Plane((s*.800,.10,.2865),(0,s,0),(-s,0,0)).text('J A D E',0,-.002,.028,'ink',.0018)) for s in (-1,1)]
    O.append(obj('cabin',q,True)); W=pch([0,.12,.30,.46,.56,.66,.76,.87],[.222,.238,.250,.234,.196,.146,.134,.122]); S=pch([0,.12,.30,.48,.60,.70,.87],[.020,.050,.060,.040,.012,.004,.008])
    for s in (1,-1): one.merge(bucket(s*hx,s,H,22,FL,.87,W,S,.098,g1,g1,.52))
    column(one,WC,WT,.29); O.append(obj('cabin_driver',one)); O.append(obj('steering',tilt_in(timecabin.wheel(),WC,WT),loc=tuple(WC))); wheel_controls(WHEELC,WC,WT); return O
