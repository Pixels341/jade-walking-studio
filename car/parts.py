"""Everything bolted to the shell: lamps, grille, glass, mirrors, wing, exhausts, wheels."""
from geo import *; from body import YF,YR,R,top,sill,crest_z,HINGE
class Skin:
    """depth of the body surface at a point, looked up from the shell"""
    def __init__(s,a,sign): s.a=a; s.sign=sign
    def __call__(s,u,v,off=0):
        u=np.atleast_1d(np.asarray(u,float)); v=np.atleast_1d(np.asarray(v,float)); u,v=np.broadcast_arrays(u,v); o=[]
        for a,b in zip(u,v):
            d=np.hypot(s.a[:,0]-a,s.a[:,1]-b); k=np.argsort(d)[:6]; A=np.c_[np.ones(6),s.a[k,0]-a,s.a[k,1]-b]; w=1/(d[k]+.002); c=np.linalg.lstsq(A*w[:,None],s.a[k,2]*w,rcond=None)[0][0]; lo,hi=s.a[k,2].min()-.01,s.a[k,2].max()+.01; o.append(min(max(c,lo),hi)+off*s.sign)
        return np.array(o)
def ell(c,r,m,nu=28,nv=18,p=2.0,rot=None):
    """superellipsoid"""
    f=lambda t:np.sign(t)*np.abs(t)**(2/p); th=np.linspace(-math.pi/2,math.pi/2,nv); ph=np.arange(nu)/nu*2*math.pi
    P=np.array([[(r[0]*f(math.cos(t))*f(math.cos(a)),r[1]*f(math.cos(t))*f(math.sin(a)),r[2]*f(math.sin(t))) for a in ph] for t in th])
    if rot is not None: P=P@np.array(rot).T
    return grid(P+np.array(c),m,closeu=True)
def build(L,obj):
    S=L['surf']; fr=Skin(S['front'],-1); re=Skin(S['rear'],1); sd=Skin(S['side'],1); tp=Skin(S['top'],1); O=[]; q=Mesh()
    on=lambda pts,off:np.array([(x,float(fr(x,z,off)[0]),z) for x,z in pts]); onr=lambda pts,off:np.array([(x,float(re(x,z,off)[0]),z) for x,z in pts]); ons=lambda pts,off:np.array([(float(sd(y,z,off)[0]),y,z) for y,z in pts])
    def fine(pts,n=5): return np.array([lerp(np.array(a,float),np.array(b,float),t) for a,b in zip(pts[:-1],pts[1:]) for t in np.arange(n)/n]+[np.array(pts[-1],float)])
    # ---- grille: long honeycomb bars
    def mesh_bars(rows,w,lim,off,r):
        for k,(z0,amp) in enumerate(rows):
            pts=[]; x=0.; up=(k%2==0)
            xs=[0.]; 
            while x<.95: x+=w*.36 if len(xs)==1 else w*.72; xs.append(x); x+=w*.28; xs.append(x)
            for i,a in enumerate(xs): h=up if (i//2+i%2)%2==0 else not up; pts.append((a,z0+(amp if h else -amp)))
            p=fine(pts,4); keep=[lim(a,b) for a,b in p]; run=[]
            for a,ok in list(zip(p,keep))+[(None,False)]:
                if ok: run.append(a)
                else:
                    if len(run)>2: q.merge(tube(on(run,off),r,6,'gloss',sq=(1.0,1.7)))
                    run=[]
    zlo=lambda x:.292 if x<.605 else .296+(x-.605)*.10; zhi=lambda x:.522 if x<.45 else (.522-(x-.45)*.75 if x<.605 else .402+(x-.605)*.085)
    mesh_bars([(.296+.0385*i,.0165) for i in range(7)],.150,lambda x,z:x<.855 and zlo(x)<z<zhi(x),-.034,.0052)
    uhi=lambda x:.779; ulo=lambda x:.677 if x<.50 else .684
    mesh_bars([(.690,.0125),(.7195,.0125),(.749,.0125),(.778,.0125)],.18,lambda x,z:ulo(x)<z<uhi(x) and x<.472+(.782-z)*1.28,-.028,.0045)
    # ---- head lamps
    q.merge(tube(on(fine([(.250,.7765),(.476,.7765)],8),-.012),.0040,8,'gloss',sq=(1.0,1.3))); q.merge(tube(on(fine([(.488,.7690),(.612,.6905),(.846,.7215)],8),-.012),.0062,8,'led',sq=(1.0,1.5)))
    q.merge(tube(on(fine([(.505,.772),(.625,.700),(.822,.728),(.853,.744)],8),-.026),.0075,8,'chrome'))
    for x,z,r in ((.735,.758,.027),(.655,.742,.025)):
        y=float(fr(x,z,-.030)[0]); prof=[(.0004,-.0155),(r*.30,-.0145),(r*.58,-.0105),(r*.82,-.003),(r*.95,.007),(r*.99,.020)]; b=revolve(prof,30,'projector','y').moved(lambda A:A*V(1,1,1)+V(x,y,z)); q.merge(b)
        q.merge(revolve([(r,.02),(r*1.02,-.006),(r*1.22,-.008),(r*1.30,.0),(r*1.30,.03)],26,'chrome','y').moved(lambda A:A+V(x,y,z)))
    for k in range(5): x=.800+k*.013; q.merge(tube(on([(x,.742+.004*k),(x+.006,.786)],-.034),.0035,6,'chrome'))
    # ---- running-light blades in the cheeks
    q.merge(tube(on(fine([(.618,.5425),(.70,.5465),(.790,.5535)],5),-.006),.0078,8,'led',sq=(1.0,1.6)))
    # ---- front lip
    row=L['rows'][0]; row=row[(row[:,1]<-1.84)&(row[:,0]>=0)]; idx=np.linspace(0,len(row)-1,64).astype(int); base=row[idx]
    T=np.gradient(base,axis=0); N=np.stack([-T[:,1],T[:,0],0*T[:,0]],1); N/=np.linalg.norm(N,axis=1)[:,None]; N*=np.where((N@V(0,-1,0)+N@V(1,0,0))[:,None]>=0,1,-1); N[0]=V(0,-1,0)
    prof=[(-.07,.236),(-.006,.252),(.006,.240),(.034,.206),(.050,.196),(.052,.184),(.040,.170),(-.12,.160)]; rows=[]
    for p,n in zip(base,N):
        k=smooth((p[0]-.42)/.10)-smooth((p[0]-.70)/.10); e=smooth((p[0]-.80)/.07); rows.append([p*V(1,1,0)+n*(d*(1.25+.30*k))+V(0,0,z+.010*k*(z<.21)+.018*e*(d>0)) for d,z in prof])
    q.merge(grid(np.array(rows),'satin',flip=False)); q.F.append([len(q.P)-len(prof)+i for i in range(len(prof))]); q.M.append('satin')
    fen=base[-1]; q.merge(prism([(fen[1]-.09,.180),(fen[1]+.035,.180),(fen[1]+.035,.315),(fen[1]+.010,.315)],(1,2,0),fen[0]-.018,fen[0]+.020,'satin',.003))
    # ---- tail lamps: two hooked bars each, with smoked windows above
    for pts in ([(.404,.968),(.418,.893),(.560,.890),(.600,.915),(.622,.945)],[(.612,.893),(.640,.915),(.672,.892),(.835,.890),(.868,.930),(.862,.975)]):
        q.merge(tube(onr(crom(pts,7),-.014),.0085,8,'ledred',sq=(1,1.7)))
    q.merge(tube(onr(fine([(.400,.985),(.60,.994),(.80,1.002),(.862,.992)],5),-.014),.004,6,'ledred'))
    for a,b in ((.440,.592),(.662,.842)):
        P=[[ (x,float(re(x,z,-.022)[0]),z) for x in np.linspace(a+(0 if j else .012),b,9)] for j,z in enumerate((.915,.945,.972))]; q.merge(grid(np.array(P),'steel',flip=True))
    q.merge(tube(np.array([(x,float(re(0.02,1.040,.002)[0]),1.040) for x in np.linspace(0,.135,5)]),.0125,8,'red',sq=(1,.8)))
    q.merge(tube(onr(fine([(.505,.470),(.665,.468)],5),.000),.0125,8,'red',sq=(1,.7)))
    q.merge(tube(onr(fine([(.345,.470),(.470,.470)],5),.000),.0125,8,'reverse',sq=(1,.7)))
    # ---- exhausts and diffuser
    ex=revolve([(.030,-.02),(.046,-.02),(.0465,.115),(.052,.122),(.056,.112),(.056,-.12)],32,'chrome','y').moved(lambda A:A*V(1,1,1)+V(.640,2.215,.318)); q.merge(ex); q.merge(revolve([(.001,.0),(.0465,.0)],32,'shut','y').moved(lambda A:A+V(.640,2.228,.318)).flip())
    for x in (.0,.16,.32): q.merge(prism([(2.14,.222),(2.305,.246),(2.372,.345),(2.14,.30)],(1,2,0),x-.006,x+.006,'satin',.002))
    q.merge(tube(np.array([(x,float(re(x,.262,.006)[0]),.262) for x in np.linspace(0,.52,14)]),.010,8,'satin',sq=(1,1.4)))
    # ---- wing
    def wing(x):
        k=abs(x)/.80; t=1-.0*k; c=.170*(1-.35*smooth((k-.86)/.14)); y=2.300-.090*k**2; z=1.168-.012*k**2-.030*smooth((k-.88)/.12); up=.050
        s=[(0,.0),(.10,.010),(.45,.012),(.85,.008),(1,.002),(1,-.004),(.8,-.006),(.4,-.008),(.08,-.008)]; return [(x,y-c/2+c*a,z-up/2+up*a**1.5+b) for a,b in s]
    xs=[0,.043,.0431,.10,.18,.255,.2551,.34,.43,.52,.60,.66,.70,.735,.765,.785,.80]; W=np.array([wing(x) for x in xs]); g=grid(W,'paint',closeu=True); n=W.shape[1]
    for i in range(len(g.F)):
        r=i//n; xm=(xs[r]+xs[r+1])/2; g.M[i]='stripe' if .043<xm<.2551 else 'paint'
    g.F.append([ (len(xs)-1)*n+i for i in range(n)]); g.M.append('paint'); q.merge(g)
    for x,w in ((.0,.020),(.560,.036)):
        y=2.29-.09*(x/.8)**2; z0=float(tp(x+.001,y-.02)[0])-.012; q.merge(prism([(y-.075,z0),(y+.030,z0),(y+.040,1.166),(y-.045,1.150)],(1,2,0),x-w,x+w,'paint',.006) if x else prism([(y-.06,z0),(y+.03,z0),(y+.035,1.166),(y-.035,1.150)],(1,2,0),0,.022,'paint'))
    # ---- windscreen
    n=26; t=np.linspace(0,1,n); bx=crom([(0,-.905),(.30,-.888),(.55,-.835),(.690,-.752)],8); tx=crom([(0,-.150),(.28,-.143),(.50,-.122),(.612,-.095)],8); rs=lambda c:np.array([np.interp(t,np.linspace(0,1,len(c)),c[:,k]) for k in (0,1)]).T; b=rs(bx); u=rs(tx); G=[]
    for s in np.linspace(0,1,14):
        p=lerp(b,u,s); zb=np.array([float(tp(a,c)[0]) for a,c in b])+.004; zt=1.388-.030*(u[:,0]/.612)**2; z=lerp(zb,zt,s)+.030*math.sin(math.pi*s)*(1-.55*(t**2)); G.append(np.c_[p[:,0],p[:,1]-.012*math.sin(math.pi*s),z])
    G=np.array(G); glass=grid(G,'glass',flip=True); q2=glass
    for rr,mt in ((G[0],'gloss'),): q.merge(tube(rr+V(0,.0,.004),.016,8,mt,sq=(1,.8)))
    # frame: painted outside, black inside
    pil=np.array([lerp(V(.722,-.772,1.012),V(.640,-.100,1.352),a)+V(.004,-.012,.030)*math.sin(math.pi*a) for a in np.linspace(0,.94,16)]); arc=crom([pil[-2],pil[-1],(.612,-.088,1.378),(.52,-.112,1.396),(.28,-.140,1.408),(0,-.148,1.410)],7)[7:]; path=np.r_[pil,arc[1:]]; path[-1][0]=0
    w=np.interp(np.linspace(0,1,len(path)),[0,.12,.6,.75,1],[.046,.037,.033,.030,.028]); q.merge(tube(path,w,14,'paint',cap=False,sq=(.62,1.15)))
    inn=path+np.array([V(-.016,.030,-.014)*(1 if p[2]<1.34 else 1) if p[0]>.55 else V(0,.034,-.012) for p in path]); inn[:,0]=np.maximum(inn[:,0],0); q.merge(tube(inn,w*1.10,14,'satin',cap=False,sq=(.75,1.25)))
    hd=np.array([[(x,-.150+.012*(x/.6)**2+a,1.396-.028*(x/.6)**2+b) for x in np.linspace(0,.60,14)] for a,b in ((0,.012),(.055,.006),(.108,-.022),(.126,-.044),(.116,-.058),(.07,-.044),(.02,-.030))]); q.merge(grid(hd,'satin',flip=True))
    q.merge(prism([(-.62,1.030),(-.03,1.320),(.030,1.300),(-.30,1.030)],(1,2,0),.668,.690,'satin',.004).moved(lambda A:A+np.stack([-(A[:,2]-1.03)*.19+.045,0*A[:,0],0*A[:,0]],1)))
    q.merge(box((0,-.196,1.300),(.250,.035,.075),'satin',.016)); q.merge(box((0,-.176,1.300),(.226,.006,.058),'mirror',.002)); q.merge(tube([(0,-.215,1.315),(0,-.235,1.372)],.012,8,'satin'))
    for a,b in (((.05,-.905),(.60,-.848)),((-.52,-.862),(-.02,-.900))):
        p=np.array([(lerp(a[0],b[0],s),lerp(a[1],b[1],s)-.010-.010*math.sin(math.pi*s),0) for s in np.linspace(0,1,9)]); p[:,2]=[float(tp(abs(x),y)[0])+.020 for x,y,_ in p]
        from controls import wiper; wiper('wiper_1' if a[0]>0 else 'wiper_2',p+V(0,0,.006),(0,.87,.50),1.65)
    # ---- mirrors (they ride on the doors)
    body_trim=q; q=L['door_parts']=Mesh()
    mr=ell((0,0,0),(.108,.090,.066),'paint',32,20,2.6).moved(lambda A:np.stack([A[:,0]*(1-.10*A[:,1]/.09),np.where(A[:,1]>.030,.030+(A[:,1]-.030)*.12,A[:,1]),A[:,2]*(1+.12*A[:,0]/.1)+.10*A[:,0]],1)+V(1.000,-.330,1.098)); q.merge(mr)
    q.merge(ell((1.000,-.288,1.098),(.092,.006,.052),'mirror',28,8,2.8).moved(lambda A:A+np.stack([0*A[:,0],0*A[:,0],.10*(A[:,0]-1.0)],1)))
    q.merge(tube([(.800,-.455,1.010),(.862,-.425,1.016),(.925,-.380,1.034),(.965,-.345,1.055)],[.040,.034,.030,.028],12,'paint',sq=(.55,1.1)))
    # ---- door handles
    hp=ons([(y,.905+.004*(y-.55)) for y in np.linspace(.445,.665,12)],.020); sh=np.sin(np.linspace(.12,math.pi-.12,12))**.5; hp[:,0]-=.018*(1-sh); q.merge(tube(hp,.004+.0135*sh,10,'paint',sq=(1.0,.75)))
    c=ons([(.555+.048*math.cos(a),.903+.021*math.sin(a)) for a in np.arange(20)/20*2*math.pi],.0012); q.P.extend(c); k=len(q.P); q.F.append([k-20+i for i in range(20)]); q.M.append('shut')
    q=body_trim
    # ---- below: floor pan, wells
    q.merge(box((.30,-.10,.172),(.60,4.0,.02),'liner',.004)); q.merge(box((.70,0,.160),(.36,2.02,.02),'liner',.004))
    for yc in (YF,YR):
        a=np.linspace(-.20,math.pi+.20,40); P=np.array([[(x,yc+.424*math.cos(t),R+.424*math.sin(t)) for t in a] for x in (.56,.72,.895)]); q.merge(grid(P,'liner',flip=False)); d=Mesh(); d.P=[V(.56,yc,R)]+[V(.56,yc+.424*math.cos(t),R+.424*math.sin(t)) for t in a]; d.F=[[0,i+1,i+2] for i in range(len(a)-1)]; d.M=['liner']*len(d.F); q.merge(d)
    import tag; one=Mesh(); at=lambda f:(lambda x,z:V(x,float(f(x,z)[0]),z)); tag.put(one,at(fr),.600,.290,'tag_f'); tag.put(one,at(re),.648,.304,'tag_b',-.028,.010,True); O.append(obj('tags',one))
    O.append(obj('trim',q,True)); O.append(obj('windscreen',q2,True))
    if 'right' in L:
        z=Mesh(); [z.merge(a) for a in L.pop('right')]; O.append(obj('wiper',z))
    for n,x,y,wd in (('wheel_FL',.800,YF,.125),('wheel_FR',-.800,YF,.125),('wheel_RL',.805,YR,.138),('wheel_RR',-.805,YR,.138)):
        w=wheel(wd); w=w if x>0 else w.mirrored(); w=w.moved(lambda A:A+V(x,y,R)); O.append(obj(n,w,angle=35,loc=(x,y,R)))
        c=caliper(); c=c if x>0 else c.mirrored(); O.append(obj('caliper_'+n[-2:],c.moved(lambda A:A+V(x,y,R)),loc=(x,y,R)))
    return O
# ---------------------------------------------------------------- wheels (outside = +x)
def wheel(hw):
    q=Mesh(); r0=.268
    prof=[(r0-.004,-hw+.012),(r0+.018,-hw-.002),(r0+.050,-hw-.010),(.338,-hw-.004),(.360,-hw+.012)]
    tr=[(-hw+.030,0)]
    for g in (-.62,-.21,.21,.62): c=g*hw; tr+=[(c-.0055,0),(c-.004,-.009),(c+.004,-.009),(c+.0055,0)]
    tr+=[(hw-.030,0)]; prof+=[(R+d-.0035*(x/hw)**2,x) for x,d in tr]+[(.360,hw-.012),(.338,hw+.004),(r0+.050,hw+.010),(r0+.018,hw+.002),(r0-.004,hw-.012)]
    q.merge(revolve(prof,72,'tyre'))
    for k in range(48):                              # shoulder blocks
        a=k/48*2*math.pi
        for s in (-1,1): q.merge(box((0,0,0),(.030,.0085,.004),'shut',.001,1).moved(lambda A:(A+V(s*(hw-.050),0,R-.0040))@rx(a).T))
    q.merge(revolve([(r0-.002,hw-.012),(r0+.004,hw-.002),(r0-.004,hw+.002),(r0-.012,hw-.006),(r0-.018,hw-.030),(r0-.030,hw-.055),(r0-.036,-hw+.02)],72,'rim'))
    # five pairs of slim spokes, dished towards the hub
    for k in range(5):
        a=k/5*2*math.pi
        for s in (-1,1):
            P=[]
            for t in np.linspace(0,1,9):
                r=lerp(.040,r0-.010,t); off=s*lerp(.0165,.0510,smooth(t*.9+.05)); w=lerp(.0190,.0165,t)+.005*smooth((t-.84)/.16); f=lerp(hw-.062,hw-.012,t**1.5); d=lerp(.044,.030,t); P.append([(f-d,off-w*.75,r),(f-d*.25,off-w,r),(f-.002,off-w*.72,r),(f,off-w*.45,r),(f,off+w*.45,r),(f-.002,off+w*.72,r),(f-d*.25,off+w,r),(f-d,off+w*.75,r)])
            q.merge(grid(np.array(P),'rim',closeu=True,flip=True).moved(lambda A:A@rx(a).T))
        q.merge(revolve([(.001,.014),(.0085,.014),(.0095,.0),(.0095,-.01)],8,'steel').moved(lambda A:(A+V(hw-.060,0,.047))@rx(a+math.pi/5).T))
    q.merge(revolve([(.001,hw-.044),(.026,hw-.044),(.031,hw-.049),(.033,hw-.056),(.062,hw-.060),(.070,hw-.070),(.072,hw-.110)],40,'rim')); q.merge(revolve([(.001,hw-.0425),(.0225,hw-.0425),(.0240,hw-.0445)],32,'steel'))
    q.merge(revolve([(.072,hw-.120),(.182,hw-.120),(.182,hw-.146),(.072,hw-.146)],56,'steel',close=True)); q.merge(revolve([(.001,hw-.112),(.090,hw-.112),(.092,hw-.150)],40,'satin')); q.merge(revolve([(.001,-.03),(r0-.03,-.03)],40,'liner'))
    return q
def caliper():
    a=np.linspace(-.42,.42,9)+math.pi*.5; P=[]
    for t in a: P.append([(x,r*math.cos(t),r*math.sin(t)) for x,r in ((-.050,.128),(-.050,.196),(-.036,.205),(.012,.205),(.024,.196),(.024,.128))])
    q=grid(np.array(P),'gloss',closeu=True,flip=True); n=6; q.F+=[list(range(n)),[8*n+i for i in range(n)][::-1]]; q.M+=['gloss']*2; return q.moved(lambda A:A@rx(-1.25).T)
