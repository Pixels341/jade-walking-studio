import sys
"""Burgundy two-door coupe of the seventies: long bonnet, two upright grilles, four square lamps, sloping roof, chrome bumpers.
Car frame: x to the driver's left, y backwards, z up (metres)."""
from kit2 import *; from parts import ell
AX=1.40; R=.335; YF,YR=-AX,AX
H=V(.390,.290,.470); WC=V(.390,.025,.852); WT=math.radians(22)
wide=pch([-2.25,-1.9,-1.4,-.9,-.3,.4,.9,1.4,1.9,2.45],[.872,.902,.922,.910,.905,.908,.916,.930,.918,.874])
crest_z=pch([-2.25,-2.0,-1.7,-1.4,-1.0,-.6,0,.6,1.0,1.35,1.7,2.1,2.45],[.800,.838,.872,.896,.918,.932,.948,.958,.972,.980,.966,.928,.872])
mid_z=pch([-2.25,-2.0,-1.7,-1.4,-1.1,-.8,-.5,.3,1.2,1.6,1.80,2.1,2.42],[.822,.862,.902,.934,.962,.986,.994,.99,1.03,1.046,1.036,.978,.898])
sill=pch([-2.3,-1.2,-1.0,1.0,1.2,2.45],[.290,.262,.240,.240,.265,.330])
crest_x=lambda y:wide(y)-pch([-2.2,-1.4,-.7,0,.7,1.3,1.8,2.4],[.085,.095,.085,.080,.082,.100,.110,.095])(y)
def top(x,y): c=crest_z(y); m=mid_z(y); t=np.clip(np.abs(x)/np.maximum(.3,crest_x(y)),0,1); return c+(m-c)*(1-t**2.8)
F6=(.90,.74,.54,.32,.13,0)
def side_col(y):
    w=float(wide(y)); zc=float(crest_z(y)); xc=float(crest_x(y)); zb=float(sill(y)); P=[V(a,y,b) for a,b in ((w-.085,zb),(w-.038,zb+.030),(w-.016,.400),(w,.560),(w+.002,.680),(w-.014,zc-.135),(lerp(w-.022,xc,.42),zc-.045),(xc+.006,zc-.002))]
    return P+[V(xc*f,y,float(top(xc*f,y))) for f in F6]
FZ=[.300,.365,.450,.545,.640,.725,.785,.822]; FY=[-2.140,-2.176,-2.192,-2.202,-2.208,-2.210,-2.204,-2.150]
RZ=[.340,.390,.460,.545,.625,.705,.795,.866]; RY=[2.395,2.450,2.484,2.500,2.492,2.462,2.414,2.360]
def end_col(x,front):
    s=1 if front else -1; k=abs(x)/.74; z,yc=(FZ,FY) if front else (RZ,RY); P=[V(x*(1 if i<6 else 1-.008*(i-5)),yc[i]+s*(.030*k**2.2 if front else .055*k**2.6),z[i]-(.012*k**2 if i>6 else 0)) for i in range(8)]
    ys=({0:-1.88,.28:-1.87,.54:-1.84,.74:-1.76} if front else {0:2.08,.28:2.08,.54:2.06,.74:2.00})[x]; E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(ys-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def corner_col(front):
    if front: xs=[.810,.862,.888,.900,.902,.896,.876,.836]; ys=[-1.98,-2.05,-2.085,-2.105,-2.112,-2.112,-2.100,-2.040]; z=[.300,.365,.450,.545,.640,.725,.790,.830]; sp=-1.62
    else: xs=[.806,.858,.886,.896,.894,.886,.868,.830]; ys=[2.220,2.310,2.355,2.378,2.378,2.358,2.322,2.270]; z=[.340,.390,.460,.545,.625,.705,.800,.880]; sp=1.84
    P=[V(a,b,c) for a,b,c in zip(xs,ys,z)]; E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(sp-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def shell():
    cols=[end_col(x,True) for x in (0,.28,.54,.74)]+[corner_col(True)]+[side_col(y) for y in (-1.80,-1.42,-1.05,-.70,-.32,.06,.44,.80,1.10,1.40,1.70,1.98)]+[corner_col(False)]+[end_col(x,False) for x in (.74,.54,.28,0)]
    return net(cols)
HX=.462; GR=(.098,.446,.588,.826)                           # edge of the raised bonnet; one grille: x from, x to, z from, z to
def push(A):
    x,y,z=A.T; s=smooth((x-.60)/.10); o=np.zeros(len(A))
    for c in (YF,YR): r=np.hypot(y-c,z-R); a=smooth((z-.26)/.10); o+=a*(.017*(1-smooth((r-.398)/.050))+.012*np.exp(-((r-.47)/.07)**2))
    f=smooth((y+1.75)/.25)*(1-smooth((y-1.75)/.25)); zc=.660; o+=f*.009*np.where(z>zc,np.clip(1-(z-zc)/.07,0,1),np.clip(1-(zc-z)/.10,0,1)); door=smooth((y+.86)/.16)*(1-smooth((y-.72)/.16)); o-=door*.012*np.exp(-((z-.46)/.075)**2)
    x=x+o*s; ax=np.abs(x); up=smooth((z-.70)/.06); w=smooth((y+2.26)/.06)*(1-smooth((y+.98)/.16)); st=1-smooth((ax-HX)/.050); z=z+up*w*(.022*st+.012*np.exp(-(ax/.050)**2))
    n=(1-smooth((y+2.10)/.06))*smooth((z-.545)/.03); y=y-n*(.022*(1-smooth((ax-HX)/.030))+.020*np.exp(-(ax/.052)**2)); return np.stack([x,y,z],1)
#          belt x, belt z, edge y, x, z, centre y, z
ST=[(.770,.925,-.640,.745,.965,-.800,.985),(.782,.930,-.520,.714,1.058,-.680,1.078),(.792,.935,-.330,.670,1.190,-.470,1.214),(.800,.940,-.130,.632,1.306,-.250,1.340),(.804,.944,.060,.616,1.354,-.040,1.390),(.806,.948,.360,.612,1.374,.340,1.412),(.804,.955,.700,.610,1.364,.700,1.404),(.798,.962,1.000,.610,1.326,1.020,1.366),(.786,.968,1.270,.618,1.238,1.310,1.274),(.770,.968,1.500,.636,1.118,1.550,1.148),(.750,.962,1.690,.662,1.014,1.760,1.034)]
G=House(ST,.045,.018)
WIN=bend([(.10,.964),(.706,.974),(.676,1.12),(.590,1.306),(.30,1.316),(-.01,1.302),(-.115,1.258),(-.300,1.106),(-.446,.976),(-.42,.963),(.10,.964)],.016)[:-1]
WQ=bend([(.95,.990),(1.340,.992),(1.362,1.006),(1.250,1.112),(1.110,1.206),(.950,1.274),(.800,1.302),(.768,1.288),(.846,1.0),(.95,.990)],.014)[:-1]
DO=Outline(np.concatenate([crom([(-.712,.955),(-.722,.80),(-.722,.60),(-.712,.42),(-.688,.302)],5),crom([(-.62,.274),(-.10,.272),(.640,.276),(.716,.306),(.742,.400),(.750,.60),(.752,.80),(.750,.95)],5),[(.724,1.10),(.640,1.318)],crom([(.600,1.334),(.30,1.344),(0,1.330),(-.145,1.284),(-.330,1.134),(-.50,.992),(-.610,.952)],5)])); HINGE=V(.860,-.714,0); GAP=.0026
CK=crom([(0,-.665),(.32,-.655),(.56,-.618),(.700,-.550),(.752,-.42),(.764,-.10),(.766,.40),(.764,.90),(.742,1.16),(.655,1.262),(.34,1.286),(0,1.290)],6)
GV=View((0,-.80,.60)); PIPE=(.700,2.430,.268)
def body():
    m,S=shell(); L={'rows':S[:4].copy()}
    m.split(lambda P:P[:,2]-.660,m.where(lambda c:(c[:,0]>.62)&(np.abs(c[:,2]-.660)<.10)))
    for k in (0,.0125,.025,.0375,.050): m.split(lambda P:np.abs(P[:,0])-HX-k,m.where(lambda c:(c[:,2]>.50)&(c[:,1]<-.75)&(np.abs(c[:,0]-HX-k)<.12)))
    m.split(lambda P:np.abs(P[:,0])-.03,m.where(lambda c:(c[:,2]>.50)&(c[:,1]<-.75)&(c[:,0]<.10)))
    m.P=[p for p in push(m.arr())]; q0=Mesh(); q0.P=list(m.P); q0.F=[list(f) for f in m.F]; K=L['skin']=Skin3(q0)
    for y in (YF,YR): arch(m,y,R,.390,.009)
    front=lambda c:c[:,1]<-1.95; rear=lambda c:c[:,1]>2.15; side=lambda c:c[:,0]>.62; inw=V(0,1,0)
    # ---- two grilles that fold back over the top, lamp panels
    x0,x1,z0,z1=GR; yb=-2.150; tp=lambda x,y:tuple(K.top(x,y)); fr=lambda x,z:tuple(K.front(x,z)); g=L['grl']=GV.outline([fr(x0,z0),fr(x1,z0),tp(x1,yb),tp(x0,yb)],sharp=True); gc=lambda c:(c[:,1]<-2.05)&(c[:,2]>.52)&(c[:,2]<.93)&(c[:,0]<.52); rim(m,g,gc,0,.010,.005,'chrome'); pocket(m,g,gc,-GV.n,.034,'gloss','shut',.005)
    hp=L['hp']=Outline(bend([(.60,.662),(.878,.662),(.878,.806),(.486,.806),(.486,.662),(.60,.662)],.010)[:-1],(0,2)); hc=lambda c:front(c)&(c[:,2]>.60)&(c[:,2]<.86)&(c[:,0]>.43); rim(m,hp,hc,0,.009,.006,'chrome'); pocket(m,hp,hc,inw,.052,'gloss','satin',.006,.10)
    # ---- shut lines: bonnet, boot
    bn=Curve(crom([(0,-2.120),(.30,-2.116),(.56,-2.100),(.715,-2.050),(.766,-1.94),(.778,-1.5),(.784,-1.0),(.784,-.66)],6)); groove(m,bn,lambda c:(c[:,2]>.77)&(c[:,1]<-.72)&(c[:,0]<.84),d=(0,0,1)); lid=Curve(crom([(.655,2.40),(.665,2.25),(.672,2.0),(.668,1.86),(.62,1.815),(.40,1.835),(0,1.842)],6)); groove(m,lid,lambda c:(c[:,2]>.84)&(c[:,1]>1.78)&(c[:,1]<2.37)&(c[:,0]<.74),d=(0,0,1)); bt=Curve([(.655,.90),(.648,.75),(.640,.640),(.60,.622),(0,.622)],(0,2)); groove(m,bt,lambda c:rear(c)&(c[:,2]>.60)&(c[:,2]<.86)&(c[:,0]<.70),d=(0,1,0))
    # ---- body top under the glass; opening of the cabin
    s=m.where(lambda c:(c[:,2]>.86)&(c[:,1]>-.80)&(c[:,1]<1.78)&(c[:,0]<.83)); s,_=m.split(lambda P:P[:,0]-G.bx(np.clip(P[:,1],-.64,1.69))+.004,s); s,_=m.split(lambda P:-.790+.140*(np.abs(P[:,0])/.72)**2.5-P[:,1],s); s,_=m.split(lambda P:P[:,1]-1.752+.08*(np.abs(P[:,0])/.6)**2.5,s); m.paint(s,'satin')
    cko=Outline(whole([tuple(p) for p in CK],1),(0,1)); s=m.where(lambda c:(c[:,2]>.80)&(c[:,1]>-.80)&(c[:,1]<1.42)); hole,_=m.split(cko,s); m.drop(hole)
    # ---- glasshouse
    Q=G.mesh(); s,_=Q.split(lambda P:P[:,2]-(crest_z(P[:,1])-.004),[i for i,c in enumerate(Q.cen()) if c[2]<1.06 and c[0]>.62]); Q.drop(s); gl={}; L['panes']={}
    def pane(w,ax,cond,name,edgew=.013,mat='satin'):
        o=Outline(w,ax); i=cut(Q,lambda P:o(P)-edgew,cond); j,k=Q.split(o,i); Q.recess(k,lambda P:P+V(-.0010,0,-.0006),mat,mat); g=Q.copy(j,m='glass'); N=Q.normals(j,1); g.P=[p-n*.005 for p,n in zip(g.P,[N[a] for a in dict.fromkeys(a for f in j for a in Q.F[f])])]; Q.drop(j); gl[name]=g; L['panes'][name]=o; return o
    pane(WIN,(1,2),G.side,'door'); pane(WQ,(1,2),G.side,'quarter')
    L['ws']=ws=whole([(0,-.778),(.20,-.769),(.38,-.744),(.55,-.696),(.676,-.622),(.684,-.592),(.640,-.430),(.592,-.230),(.562,-.120),(.54,-.100),(.38,-.122),(.20,-.140),(0,-.146)]); pane(ws,(0,1),lambda c:(c[:,1]<.0)&(c[:,2]>.9)&(c[:,0]<G.xe(c[:,1])+.02),'screen',.014)
    L['rwo']=rw=whole([(0,1.150),(.20,1.146),(.38,1.134),(.515,1.116),(.540,1.130),(.552,1.300),(.580,1.500),(.590,1.620),(.570,1.646),(.38,1.690),(.20,1.710),(0,1.716)]); pane(rw,(0,1),lambda c:(c[:,1]>.98)&(c[:,2]>.9)&(c[:,0]<G.xe(c[:,1])+.02),'back',.014)
    # ---- doors
    s=m.where(lambda c:(c[:,0]>.62)&(c[:,1]>-.88)&(c[:,1]<.92)&(c[:,2]>.18)); ins,rest=m.split(lambda P:DO(P)+GAP,s); strip,rest=m.split(lambda P:DO(P)-GAP,rest); door=m.copy(ins); L['door_rim']=edge(m,ins,DO,-GAP); L['body_rim']=edge(m,rest,DO,GAP); m.drop(ins); m.drop(strip)
    s=Q.where(lambda c:G.side(c)&(c[:,1]<.90)); ins,rest=Q.split(lambda P:DO(P)+GAP,s); strip,rest=Q.split(lambda P:DO(P)-GAP,rest); door.merge(Q.copy(ins)); L['house_rims']=(edge(Q,ins,DO,-GAP),edge(Q,rest,DO,GAP)); Q.drop(ins); Q.drop(strip)
    L['door']=door; L['panes_glass']=gl; m.merge(Q.clean()); return m,{},L
def rally(hw,side,r0=.208):
    """painted wheel with five broad spokes, bright trim ring, thin white line and raised letters on the tyre"""
    import cabin as C_; q=Mesh(); tread(q,R,hw,r0); whitewall(q,R,hw,r0,r0+.0615,r0+.0650); g='paint'; q.merge(revolve([(r0-.002,hw-.012),(r0+.006,hw-.001),(r0+.001,hw+.005),(r0-.008,hw+.001),(r0-.016,hw-.012),(r0-.030,hw-.020),(r0-.040,hw-.032)],84,'chrome')); q.merge(revolve([(r0-.036,hw-.075),(r0-.040,-hw+.02)],64,'satin'))
    face=pch([0,.040,.056,.080,.120,r0-.036],[hw-.012,hw-.014,hw-.026,hw-.030,hw-.030,hw-.044]); H=[]
    for k in range(5):
        t=k/5*2*math.pi+.314; pts=bend([(.120,-.040),(.156,-.0560),(.163,0),(.156,.0560),(.088,.0170),(.088,-.0170),(.120,-.040)],.014)[:-1]; H.append([(a*math.cos(t)-b*math.sin(t),a*math.sin(t)+b*math.cos(t)) for a,b,*_ in pts])
        t+=.628; q.merge(prism([(.070,-.0085),(.150,-.0125),(.156,0),(.150,.0125),(.070,.0085)],(1,2,0),-.012,.003,g,.004).moved(lambda A,t=t:(A+V(hw-.034,0,0))@np.array([[1,0,0],[0,math.cos(t),-math.sin(t)],[0,math.sin(t),math.cos(t)]]).T))
    holed(q,R,hw,r0-.036,face,H,g,.040,.005); q.merge(revolve([(.0005,hw+.004),(.018,hw+.003),(.027,hw-.002),(.031,hw-.012),(.033,hw-.022)],36,'chrome')); q.merge(revolve([(.0005,hw+.0050),(.012,hw+.0046),(.0135,hw+.003)],28,'gloss'))
    for k in range(5): t=k/5*2*math.pi+.314; q.merge(revolve([(.0005,hw-.014),(.0066,hw-.014),(.0080,hw-.019),(.0080,hw-.034)],6,'chrome').moved(lambda A:A+V(0,.056*math.cos(t),.056*math.sin(t))))
    brake(q,hw,r0,.128); q=q if side>0 else q.mirrored()
    for up in (1,-1):
        for i,c in enumerate('JADE'): a=(.27*(1.5-i))*up*side*1.0+(0 if up>0 else math.pi); u=V(0,-math.sin(a),math.cos(a)); q.merge(C_.text(c,.024,'white',V(side*(hw+.0082),0,0)+u*(r0+.034),np.cross(V(-side,0,0),u),u,depth=.0016))
    return q
def trim(L):
    K=L['skin']; q=Mesh(); one=Mesh(); d=L['door_parts']=Mesh(); gl=L['panes_glass']; fr=lambda x,z,o=0:K.front(x,z,o); re=lambda x,z,o=0:K.rear(x,z,o); sd=lambda y,z,o=0:K.side(y,z,o); tp=lambda x,y,o=0:K.top(x,y,o); from controls import wiper; import cabin as C_
    # ---- grilles: upright bars that run over the top edge
    x0,x1,z0,z1=GR; 
    for i,x in enumerate(np.linspace(x0+.010,x1-.010,25)):
        p=[fr(x,z,-.006) for z in np.linspace(z0+.004,.800,9)]; e=p[-1]; bk=tp(x,-2.156,-.006); p+=[V(x,e[1]+.010,.818+.010),V(x,lerp(e[1],bk[1],.5),bk[2]-.001),bk]; big=i in (0,6,12,18,24); q.merge(tube(np.array(p),.0052 if big else .0032,6,'chrome' if big else 'steel' if i%2 else 'gloss',sq=(.7,1.3)))
    # ---- four square lamps, lamp strips beneath
    for x in (.586,.778): boxlamp(q,(x,fr(x,.734)[1]+.026,.734),.180,.126,.10)
    on=lambda a,b,o:fr(a,b,o); patch(q,on,.490,.700,.598,.644,'reverse_',.003,.005,11,6); patch(q,on,.706,.876,.598,.644,'amber',.003,.005,11,6); q.merge(tube(np.array([on(x,z,.004) for x,z in dense([(.484,.592),(.882,.592),(.882,.650),(.484,.650),(.484,.592)],10)]),.0046,6,'chrome',cap=False))
    # ---- bumpers: chrome with a black strip, slotted lower part
    P,N=around(K,.455,-1.2,far=74,n=90,stop=-1.900); N[-8:]=N[-8]; X=P[:,0]; e=lambda t:1-.50*smooth((t-.93)/.07); O_=.074
    def blade(i,t): o=O_*e(t)+.004; c=-.016*(1-smooth(X[i]/.62)); return [(o-.055,.108+c),(o-.012,.112+c),(o+.002,.098+c),(o+.007,.070+c),(o+.007,.010+c),(o,-.006+c),(o-.004,-.080+c*.6),(o-.014,-.122+c*.6),(o-.055,-.128+c*.6)]
    q.merge(sweep(P,N,blade,'chrome')); q.merge(sweep(P,N,lambda i,t:(lambda o,c:[(o+.002,.064+c),(o+.017,.058+c),(o+.020,.040+c),(o+.017,.020+c),(o+.002,.014+c)])(O_*e(t)+.004,-.016*(1-smooth(X[i]/.62))),'rubber'))
    at=lambda P,X,N,x:(np.array([np.interp(x,X,P[:,k]) for k in range(3)]),np.array([np.interp(x,X,N[:,k]) for k in range(3)])); on=lambda x,z,o:(lambda a,n:a+n*(O_+.0025+o)+V(0,0,z))(*at(P,X,N,x)); patch(q,on,.150,.440,-.078,-.030,'shut',.0014,.0004,12,5); q.merge(tube(np.array([on(x,z,.002) for x,z in dense([(.146,-.082),(.444,-.082),(.444,-.026),(.146,-.026),(.146,-.082)],8)]),.0032,6,'chrome',cap=False))
    P2,N2=around(K,.468,1.3,True,far=74,n=90,stop=2.150); N2[-8:]=N2[-8]; X2=P2[:,0]
    def blade2(i,t): o=O_*e(t)+.006; c=.0; h=.112-.040*(1-smooth((X2[i]-.215)/.035)); return [(o-.055,h-.004),(o-.012,h),(o+.002,h-.014),(o+.007,h-.040),(o+.007,.006),(o,-.008),(o-.004,-.076),(o-.014,-.112),(o-.055,-.116)]
    q.merge(sweep(P2,N2,blade2,'chrome')); q.merge(sweep(P2,N2,lambda i,t:(lambda o:[(o+.002,.056),(o+.017,.050),(o+.020,.034),(o+.017,.016),(o+.002,.010)])(O_*e(t)+.006),'rubber'))
    # ---- plate between two little white lamps, lock
    c=re(0,.602,.030); one.merge(box(c+V(0,-.012,0),(.356,.030,.150),'chrome',.008,3)); import tag; tag.tag(one,c+V(0,.0035,0),(0,1,0),'tag_b',.286,.004); tag.tag(one,on(0,-.052,.004),(0,-1,0),'tag_f',.262,.020); on=lambda a,b,o:re(a,b,o); patch(q,on,.192,.286,.584,.634,'reverse',.004,.006,9,6,True); q.merge(tube(np.array([on(x,z,.004) for x,z in dense([(.188,.579),(.290,.579),(.290,.639),(.188,.639),(.188,.579)],6)]),.0040,6,'chrome',cap=False)); one.merge(revolve([(.0005,.006),(.012,.005),(.014,0)],24,'chrome','y').moved(lambda A:A+re(0,.760,0)))
    # ---- tall lamps in the ends of the wings
    lp=[(.752,.622),(.862,.622),(.846,.846),(.764,.846)]; f=lambda u,v,o:(lambda a,b:re(lerp(a[0],b[0],v),lerp(a[1],b[1],v),o))(lerp(np.array(lp[0]),np.array(lp[1]),u),lerp(np.array(lp[3]),np.array(lp[2]),u)); patch(q,lambda a,b,o:f(a,b,o),.09,.53,.05,.95,'ledred',.004,.005,8,14,True); patch(q,lambda a,b,o:f(a,b,o),.58,.92,.05,.95,'red',.004,.005,7,14,True); q.merge(tube(np.array([f(u,v,.005) for u,v in dense([(0,0),(1,0),(1,1),(0,1),(0,0)],9)]),.0068,8,'chrome',cap=False)); q.merge(tube(np.array([f(.555,v,.006) for v in np.linspace(.02,.98,9)]),.0036,6,'chrome'))
    # ---- side markers, side strip, bright edges of arches and sill, handle
    patch(q,sd,-2.000,-1.905,.480,.522,'marker',.003,.003); patch(q,sd,2.060,2.150,.515,.552,'red',.003,.003)
    st=lambda M_,a,b,n:(M_.merge(tube(np.array([sd(y,.660,.004) for y in np.linspace(a,b,n)]),.0072,8,'chrome',sq=(.7,1.25))),M_.merge(tube(np.array([sd(y,.660,.0088) for y in np.linspace(a+.004,b-.004,n)]),.0040,6,'rubber',sq=(.7,1.1)))); st(q,-.985,-.727,8); st(d,-.717,.746,34); st(q,.756,.985,8)
    for y_ in (YF,YR): q.merge(tube(np.array([sd(y_-.396*math.cos(t),R+.396*math.sin(t),.001) for t in np.linspace(-.10,math.pi+.10,54)]),.0060,8,'chrome',sq=(.8,1.2)))
    q.merge(tube(np.array([sd(a,.286,.001) for a in np.linspace(-.985,.985,60)]),.0066,8,'chrome',sq=(.7,1.2)))
    c=np.array([sd(.625+.075*math.cos(a),.812+.030*math.sin(a),.0010) for a in np.arange(26)/26*2*math.pi]); d.add(c,[list(range(26))],'shut'); h=np.array([sd(y,.820,.014) for y in np.linspace(.548,.702,12)]); d.merge(tube(h,.0092,10,'chrome',sq=(.7,1.4))); d.merge(revolve([(.0005,.005),(.0100,.005),(.0115,0)],22,'chrome').moved(lambda A:A+sd(.640,.760,0)))
    # ---- bright strip and little stand-up mark on the bonnet, air slots before the windscreen
    q.merge(tube(np.array([tp(0,y,.002) for y in np.linspace(-2.135,-.93,60)]),np.interp(np.linspace(0,1,60),[0,.04,.9,1],[.005,.0085,.0085,.004]),8,'chrome',cap=False,sq=(1.0,.6))); a=tp(0,-2.080,.004); one.merge(box(a+V(0,0,.004),(.016,.050,.008),'chrome',.003)); one.merge(prism([(-.016,0),(.018,0),(.012,.046),(.004,.050)],(1,2,0),-.0022,.0022,'chrome',.001).moved(lambda A:A+a))
    for x in np.linspace(.085,.395,17): q.merge(tube(np.array([tp(x,y,.0004) for y in (-.905,-.888,-.870)]),.0052,6,'shut',sq=(1,.35)))
    # ---- mirrors in the car's colour
    d.merge(ell((.988,-.455,1.020),(.082,.078,.056),'paint',32,20,2.3).moved(lambda A:np.stack([A[:,0],np.where(A[:,1]>-.425,-.425+(A[:,1]+.425)*.12,A[:,1]),A[:,2]],1))); d.merge(ell((.988,-.4165,1.020),(.068,.004,.044),'mirror',28,8,2.4)); d.merge(tube([(.852,-.475,.944),(.884,-.470,.962),(.925,-.462,.990),(.955,-.458,1.005)],[.026,.021,.020,.024],12,'paint',sq=(.8,1.2)))
    # ---- bright window frames
    gp=lambda pts,o=.0032:np.array([G.at(y,z,o) for y,z in pts]); off=lambda w,k:(lambda c:[(c[0]+(p[0]-c[0])*(1+k/.35),c[1]+(p[1]-c[1])*(1+k/.14)) for p in w])(np.mean(w,0)); 
    d.merge(tube(gp([(y,float(G.bz(y))+.012) for y in np.linspace(-.520,.728,34)]),.0060,8,'chrome',sq=(.9,1))); q.merge(tube(gp([(y,z) for y,z in dense([(.83,.978),(1.385,.978),(1.385,1.004),(1.262,1.124),(1.116,1.219),(.954,1.288),(.798,1.316),(.754,1.298),(.830,.978)],7)]),.0056,8,'chrome',cap=False,sq=(.9,1)))
    q.merge(tube(np.array([G.at(y,float(G.ze(y))-.018,.004) for y in np.linspace(-.545,.660,46)]),.0052,8,'chrome',sq=(.9,1)))
    sk=G.skin()
    for w in (L['ws'],L['rwo']):
        h=w[w[:,0]>=0]; m0=h[:,1].mean(); h=h[np.argsort(np.arctan2(h[:,1]-m0,h[:,0]))]; h=np.array([(a*1.016,b+.011*np.clip((b-m0)/.25,-1,1)) for a,b in h]); q.merge(tube(np.array([V(a,b,sk.top(a,b)[2]+.0025) for a,b in h]),.0060,8,'chrome',cap=False,sq=(1,.8)))
    # ---- exhausts that come out behind the rear wheels
    dr=unit(V(.42,1,-.10)); M=np.stack([unit(np.cross(dr,(0,0,1))),dr,np.cross(unit(np.cross(dr,(0,0,1))),dr)],1); put=lambda A:A@M.T+V(*PIPE)
    g=Mesh(); g.merge(revolve([(.024,-.06),(.0285,-.06),(.0290,-.002),(.0315,.002),(.0335,-.004),(.0335,-.34)],28,'chrome','y')); g.merge(revolve([(.0005,-.05),(.0285,-.05)],26,'shut','y').flip()); g=g.moved(put); q.merge(g if np.linalg.det(M)>0 else g.flip())
    # ---- glass, wipers, inner mirror sits with the cabin; under-tray, wells
    glass=Mesh(); [glass.merge(gl[k]) for k in ('screen','quarter','back')]
    for a,b_ in (((.06,-.796),(.62,-.694)),((-.50,-.744),(.02,-.798))):
        p=np.array([(lerp(a[0],b_[0],s),lerp(a[1],b_[1],s)-.008-.012*math.sin(math.pi*s),0) for s in np.linspace(0,1,9)]); p[:,2]=[max(tp(abs(x_),y_)[2],sk.top(abs(x_),y_)[2])+.014 for x_,y_,_ in p]; wiper('wiper_1' if a[0]>0 else 'wiper_2',p+V(0,0,.004),(0,.80,.60),1.55)
    q.merge(box((.30,-.1,.250),(.60,3.7,.02),'liner',.004)); q.merge(box((.65,0,.246),(.42,1.84,.02),'liner',.004)); q.merge(prism([(0,.300),(.62,.305),(.62,.400),(0,.400)],(0,2,1),2.10,2.40,'liner',.005)); [well(q,y_,R,.396,.54,.900) for y_ in (YF,YR)]
    return q,one,glass
def build(part='all'):
    from scene import obj,controls
    m,parts,L=body()
    if part=='shell': O=[obj('body',m.clean(),True),obj('door_L',L['door'],loc=tuple(HINGE))]; g=Mesh(); [g.merge(x) for x in L['panes_glass'].values()]; return O+[obj('windscreen',g,True)]
    q,one,glass=trim(L); O=[obj('body',m.clean(),True),obj('trim',q,True),obj('extra',one),obj('windscreen',glass,True)]
    if part=='all':
        import cabin3; O+=cabin3.burgundy(sys.modules[__name__],L,obj); print('HOLD',L['hold'])
    else:
        dd=Mesh(); [dd.merge(L[k]) for k in ('door','door_parts')]; dd.merge(L['panes_glass']['door']); O.append(obj('door_R',dd.mirrored(),loc=tuple(HINGE*V(-1,1,1)))); O.append(obj('door_L',dd,loc=tuple(HINGE)))
    for n,x,y,wd in (('wheel_FL',.792,YF,.108),('wheel_FR',-.792,YF,.108),('wheel_RL',.796,YR,.108),('wheel_RR',-.796,YR,.108)):
        w=rally(wd,1 if x>0 else -1); O.append(obj(n,w.moved(lambda A:A+V(x,y,R)),angle=35,loc=(x,y,R))); c=caliper(.128,mat='satin'); c=c if x>0 else c.mirrored(); O.append(obj('caliper_'+n[-2:],c.moved(lambda A:A+V(x,y,R)),loc=(x,y,R)))
    return O+controls()
def swing(o,s,a): o.rotation_euler.z=-s*a
import scene; scene.MATS.update({'white':((.80,.80,.78),0,.6,0,1,0),'reverse_':((.80,.81,.82),0,.18,0,1,0),'marker':((.85,.22,.015),0,.25,.6,1,0)}); scene.MATS['amber']=((.76,.68,.58),0,.20,.6,1,0); scene.MATS['paint']=((.150,.006,.014),0,.25,1,1,0)
VIEWS={}
