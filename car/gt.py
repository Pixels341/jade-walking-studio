import sys
"""Blue rear-engined fastback of the seventies: V-shaped nose with four square lamps behind glass, black slats over the tail.
Car frame: x to the driver's left, y backwards, z up (metres)."""
from kit2 import *; from parts import ell
AX=1.18; R=.308; YF,YR=-AX,AX
H=V(.340,.240,.330); WC=V(.340,-.020,.716); WT=math.radians(22)
wide=pch([-1.9,-1.55,-1.18,-.7,0,.7,1.18,1.6,1.95],[.780,.812,.834,.830,.834,.842,.852,.842,.812])
crest_z=pch([-1.85,-1.70,-1.5,-1.18,-.8,-.5,.6,2.0],[.618,.662,.712,.764,.784,.786,.790,.79])
mid_z=pch([-1.85,-1.74,-1.5,-1.18,-.83,-.5,.6],[.640,.686,.768,.824,.866,.868,.868])
crest_x=lambda y:wide(y)-pch([-1.9,-1.4,-.8,0,.7],[.085,.082,.070,.060,.066])(y)
# roof and tail in one line: edge x, edge z, middle z
_ex=pch([.05,.18,.45,.75,1.03,1.32,1.60,1.86],[.560,.552,.547,.556,.580,.612,.648,.684]); _ez=pch([.05,.18,.45,.75,1.03,1.32,1.60,1.86],[1.186,1.200,1.206,1.184,1.130,1.050,.962,.868]); _cz=pch([.05,.15,.44,.75,1.04,1.33,1.61,1.86],[1.234,1.246,1.253,1.230,1.172,1.090,1.000,.904])
def top(x,y):
    if np.ndim(y)==0 and y>1.3: c=_ez(y); m=_cz(y); t=np.clip(np.abs(x)/_ex(y),0,1); return c+(m-c)*(1-t**2.4)
    c=crest_z(y); m=mid_z(y); t=np.clip(np.abs(x)/np.maximum(.3,crest_x(y)),0,1); return c+(m-c)*(1-t**2.2)
F6=(.93,.76,.54,.30,.12,0); ZL=.487
def low(w,zb): return [V(w-.066,0,zb),V(w-.040,0,zb+.030),V(w-.020,0,.360),V(w-.002,0,ZL),V(w,0,.590)]
def haunch(y):                                              # the side above the line, up over the roof edge to the middle
    w=float(wide(y)); xe,ze=float(_ex(y)),float(_ez(y)); a=V(w-.046,0,.800); E=V(xe,0,ze); s=lerp(a,E,.50)+V(.030,0,.022); zt=lambda f:float(_cz(y))+(ze-float(_cz(y)))*f**2.4; return [V(w-.010,0,.700),a,s,E+V(.006,0,-.004)]+[V(xe*f,0,zt(f)) for f in (.80,.55,.30,.12,0)]
def side_col(y):
    w=float(wide(y)); P=low(w,.196+.02*max(0,abs(y)-1))
    if y>.50: P=P+haunch(y)
    else: zc=float(crest_z(y)); xc=float(crest_x(y)); P=P+[V(w-.010,0,zc-.105),V(lerp(w-.016,xc,.40),0,zc-.034),V(xc+.006,0,zc-.002)]+[V(xc*f,0,float(top(xc*f,y))) for f in F6]
    return [p+V(0,y,0) for p in P]
FZ=[.200,.245,.300,.370,.432,.482,.545,.646]; FY=[-1.856,-1.866,-1.878,-1.916,-1.962,-1.990,-1.950,-1.782]; VEE=.155
RZ=[.236,.295,.370,.470,.565,.622,.730,.850]; RY=[1.930,1.950,1.978,2.034,2.086,2.098,2.022,1.920]
def end_col(x,front):
    s=1 if front else -1; k=abs(x)/.66; z,yc=(FZ,FY) if front else (RZ,RY); back=(lambda i:(VEE*abs(x)+.045*k**3)*(1 if i<7 else 1.02)) if front else (lambda i:.055*k**2.3); P=[V(x*(1 if i<6 else 1-.012*(i-5)),yc[i]+s*back(i),z[i]-(.010*k**2 if i>6 else 0)) for i in range(8)]
    ys={0:-1.50,.05:-1.50,.36:-1.47,.66:-1.40}[x] if front else {0:1.62,.05:1.62,.36:1.61,.66:1.56}[x]; E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(ys-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def corner_col(front):
    if front: xs=[.735,.752,.768,.790,.806,.812,.792,.742]; ys=[-1.655,-1.665,-1.675,-1.705,-1.730,-1.745,-1.710,-1.600]; z=[.200,.245,.300,.370,.432,.482,.555,.660]; sp=-1.28
    else: xs=[.752,.776,.796,.816,.816,.808,.768,.712]; ys=[1.790,1.815,1.840,1.880,1.915,1.920,1.870,1.800]; z=[.232,.290,.370,.470,.565,.622,.740,.838]; sp=1.44
    P=[V(a,b,c) for a,b,c in zip(xs,ys,z)]; E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(sp-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def shell():
    cols=[end_col(x,True) for x in (0,.05,.36,.66)]+[corner_col(True)]+[side_col(y) for y in (-1.44,-1.18,-.90,-.60,-.25,.08,.34,.52,.64,.78,.95,1.18,1.42,1.62)]+[corner_col(False)]+[end_col(x,False) for x in (.66,.36,.05,0)]
    return net(cols,ref=3,mid=9)
FL=.452
def push(A):
    x,y,z=A.T; s=smooth((x-.58)/.10); o=np.zeros(len(A))
    for c in (YF,YR): r=np.hypot(y-c,z-R); a=smooth((z-.20)/.10); o+=a*.036*np.clip((FL-r)/.075,0,1)**.62
    zl=ZL+.045*smooth((y-1.35)/.5); f=smooth((y+1.8)/.2)*(1-smooth((y-1.86)/.1)); o+=f*(.007*np.clip(1-(z-zl)/.16,0,1)*(z>=zl)+.007*np.clip(1-(zl-z)/.06,0,1)*(z<zl)); return np.stack([x+o*s,y,z],1)
#          belt x, belt z, edge y, x, z, centre y, z
def st(y): w=float(wide(y)); return (float(crest_x(y))-.004 if y<.6 else lerp(float(crest_x(.6))-.004,w-.046,smooth((y-.6)/.35)),.788 if y<.6 else .800,y,float(_ex(y)),float(_ez(y)),y,float(_cz(y)))
ST=[(.738,.776,-.745,.720,.812,-.860,.858),(.748,.780,-.600,.692,.898,-.722,.924),(.760,.782,-.400,.650,1.002,-.520,1.034),(.768,.784,-.200,.606,1.102,-.316,1.140),(.772,.785,-.040,.574,1.166,-.138,1.206)]+[st(y) for y in (.18,.45,.75,1.03,1.28)]
G=House(ST,.034,.016,2.5,.017)
SL=lambda z:np.interp(z,[.70,.800,1.110,1.160,1.30],[.640,.700,1.022,1.052,1.056])        # where the roof piece meets the tail piece: along the back of the last side window
DO=Outline(np.concatenate([crom([(-.712,.782),(-.746,.66),(-.754,.50),(-.740,.350),(-.700,.276)],5),crom([(-.62,.264),(-.10,.262),(.250,.264),(.330,.290),(.392,.380),(.460,.490),(.520,.600),(.540,.700),(.544,.790)],5),[(.632,1.146)],crom([(.606,1.164),(.35,1.166),(.10,1.154),(-.05,1.126),(-.20,1.060),(-.40,.955),(-.60,.842),(-.690,.792)],5)]))
WV=bend([(-.40,.806),(-.236,.806),(-.098,1.086),(-.190,1.042),(-.390,.936),(-.572,.832),(-.560,.806),(-.40,.806)],.012)[:-1]
WIN=bend([(.10,.806),(.508,.808),(.596,1.130),(.35,1.140),(.10,1.130),(-.035,1.106),(-.186,.806),(.10,.806)],.012)[:-1]
WQ=bend([(.64,.814),(.700,.814),(.985,1.098),(.80,1.122),(.664,1.134),(.582,.814),(.64,.814)],.012)[:-1]
HINGE=V(.794,-.748,0); GAP=.0026
CK=crom([(0,-.690),(.32,-.682),(.545,-.650),(.678,-.585),(.722,-.44),(.728,-.10),(.728,.30),(.728,.56),(.728,.66)],6)
def lamp_back(x): return -1.786+.19*np.maximum(0,x-.10)+.045*(np.maximum(0,x)/.66)**3
LAMPV=View((.10,-.70,.70))
def body():
    m,S=shell(); L={'rows':S[:4].copy()}
    for c in (YF,YR): m.split(lambda P:np.hypot(P[:,1]-c,P[:,2]-R)-FL,m.where(lambda q:(q[:,0]>.55)&(np.abs(np.hypot(q[:,1]-c,q[:,2]-R)-FL)<.05)&(q[:,2]>.15)&(q[:,2]<.90)))
    zl=lambda y:ZL+.045*smooth((y-1.35)/.5); m.split(lambda P:P[:,2]-zl(P[:,1]),m.where(lambda c:(c[:,0]>.55)&(np.abs(c[:,2]-zl(c[:,1]))<.05)&(np.abs(c[:,1])<1.98)))
    m.P=[p for p in push(m.arr())]; q0=Mesh(); q0.P=list(m.P); q0.F=[list(f) for f in m.F]; K=L['skin']=Skin3(q0)
    for y in (YF,YR): arch(m,y,R,.352,.007,.05)
    front=lambda c:c[:,1]<-1.50; rear=lambda c:c[:,1]>1.70; side=lambda c:c[:,0]>.55; inw=V(0,1,0)
    # ---- lamp cases behind sloping glass
    hp=[(.262,.516),(.735,.516),(.752,.530),(.722,.655),(.704,.666),(.302,.668),(.286,.656),(.250,.530)]; hs=L['hs']=Outline(hp,(0,2)); ids=cut(m,hs,lambda c:(c[:,1]<-1.45)&(c[:,2]>.48)&(c[:,2]<.71)&(c[:,0]>.20)); g=m.copy(ids,m='clear'); L['lampglass']=g; L['lamprim']=[(np.array(m.P[a]),np.array(m.P[b])) for a,b in m.boundary(ids)]; m.recess(ids,lambda P:np.stack([P[:,0],np.maximum(P[:,1]+.004,lamp_back(P[:,0])),P[:,2]],1),'satin','gloss')
    # ---- grille opening under the bumper
    gp=L['gr']=Outline([(-.02,.420),(.745,.420),(.722,.300),(.690,.286),(-.02,.286)],(0,2)); pocket(m,gp,lambda c:front(c)&(c[:,2]>.24)&(c[:,2]<.46)&(c[:,0]<.80),inw,.050,'satin','shut',.010)
    # ---- black tail panel
    tp=Outline([(-.02,.562),(.742,.562),(.752,.550),(.712,.352),(.694,.338),(-.02,.338)],(0,2)); pocket(m,tp,lambda c:rear(c)&(c[:,2]>.28)&(c[:,2]<.60)&(c[:,0]<.80),-inw,.012,'satin','satin',.004)
    # ---- shut lines: the long line round the car, bonnet with its raised panel
    ys=np.linspace(-1.74,1.90,50); groove(m,Curve([(y,float(zl(y))) for y in ys],(1,2)),lambda c:side(c)&(c[:,1]>-1.735)&(c[:,1]<1.885)&(np.abs(c[:,2]-zl(c[:,1]))<.04),.0050,.006)
    bn=Curve([(0,-1.590),(.30,-1.578),(.500,-1.562),(.506,-1.540),(.488,-1.20),(.466,-.86)]); groove(m,bn,lambda c:(c[:,2]>.64)&(c[:,1]>-1.70)&(c[:,1]<-.830)&(c[:,0]<.60),d=(0,0,1)); pn=Outline(whole([(0,-1.430),(.196,-1.424),(.206,-1.414),(.194,-.90),(.18,-.890),(0,-.896)],1),(0,1)); pocket(m,pn,lambda c:(c[:,2]>.70)&(c[:,1]>-1.5)&(c[:,1]<-.85)&(c[:,0]<.27),V(0,0,-1),.0085,'paint','paint',.007)
    # ---- tail: window and slats
    rw=L['rwo']=Outline(whole([(0,1.075),(.44,1.070),(.455,1.082),(.480,1.560),(.466,1.575),(0,1.580)],1),(0,1)); fr=Outline(whole([(0,1.050),(.500,1.046),(.516,1.056),(.560,1.800),(.548,1.816),(0,1.822)],1),(0,1)); uc=lambda c:(c[:,2]>.84)&(c[:,1]>1.0)&(c[:,1]<1.88)&(c[:,0]<.62)
    i=cut(m,fr,uc); m.paint(i,'satin'); j=cut(m,rw,uc); m.drop(j)
    # ---- body top under the windscreen; opening of the cabin; the tail starts behind the last window
    s=m.where(lambda c:(c[:,2]>.70)&(c[:,1]>-.92)&(c[:,1]<.46)&(c[:,0]<.79)); s,_=m.split(lambda P:P[:,0]-G.bx(np.clip(P[:,1],-.745,1.2))+.004,s); s,_=m.split(lambda P:-.845+.125*(np.abs(P[:,0])/.72)**2.5-P[:,1],s); m.paint(s,'satin')
    s=m.where(lambda c:(c[:,1]>.26)&(c[:,1]<1.12)&(c[:,2]>.76)); a,_=m.split(lambda P:.7885-P[:,2],s); a,_=m.split(lambda P:P[:,1]-SL(P[:,2])-.004,a); m.drop(a)
    ck=np.vstack([CK,[(.728,.80),(0,.80)]]); cko=Outline(whole([tuple(p) for p in CK]+[(.0,.66)],1),(0,1)); s=m.where(lambda c:(c[:,2]>.70)&(c[:,2]<.90)&(c[:,1]>-.86)&(c[:,1]<.95)); hole,_=m.split(cko,s); m.drop(hole)
    # ---- roof piece
    Q=G.mesh(); s,_=Q.split(lambda P:P[:,2]-(np.where(P[:,1]<.6,crest_z(P[:,1]),.788)-.004),[i for i,c in enumerate(Q.cen()) if c[2]<.95 and c[0]>.60]); Q.drop(s); a,_=Q.split(lambda P:SL(P[:,2])-P[:,1]-.002,Q.where(lambda c:c[:,1]>.6)); Q.drop(a); gl={}; L['panes']={}
    def pane(w,ax,cond,name,edgew=.013,mat='satin'):
        o=Outline(w,ax); i=cut(Q,lambda P:o(P)-edgew,cond); j,k=Q.split(o,i); Q.recess(k,lambda P:P+V(-.0012,0,-.0006),mat,mat); g=Q.copy(j,m='glass'); N=Q.normals(j,1); g.P=[p-n*.005 for p,n in zip(g.P,[N[a] for a in dict.fromkeys(a for f in j for a in Q.F[f])])]; Q.drop(j); gl[name]=g; L['panes'][name]=o; return o
    pane(WV,(1,2),G.side,'vent'); pane(WIN,(1,2),G.side,'door'); pane(WQ,(1,2),G.side,'quarter')
    L['ws']=ws=whole([(0,-.834),(.20,-.826),(.38,-.808),(.54,-.776),(.644,-.728),(.650,-.704),(.612,-.520),(.572,-.330),(.540,-.180),(.524,-.128),(.500,-.112),(.38,-.130),(.20,-.142),(0,-.146)]); pane(ws,(0,1),lambda c:(c[:,1]<-.03)&(c[:,2]>.83)&(c[:,0]<G.xe(c[:,1])+.02),'screen',.014)
    # ---- door
    s=m.where(lambda c:(c[:,0]>.55)&(c[:,1]>-.90)&(c[:,1]<.75)&(c[:,2]>.18)); ins,rest=m.split(lambda P:DO(P)+GAP,s); strip,rest=m.split(lambda P:DO(P)-GAP,rest); door=m.copy(ins); L['door_rim']=edge(m,ins,DO,-GAP); L['body_rim']=edge(m,rest,DO,GAP); m.drop(ins); m.drop(strip)
    s=Q.where(lambda c:G.side(c)&(c[:,1]<.70)); ins,rest=Q.split(lambda P:DO(P)+GAP,s); strip,rest=Q.split(lambda P:DO(P)-GAP,rest); door.merge(Q.copy(ins)); L['house_rims']=(edge(Q,ins,DO,-GAP),edge(Q,rest,DO,GAP)); Q.drop(ins); Q.drop(strip)
    L['door']=door; L['panes_glass']=gl; L['tail']=m; m.merge(Q.clean()); return m,{},L
def slots(hw,r0=.205):
    """grey alloy with eight windows and a deep polished lip"""
    q=Mesh(); tread(q,R,hw,r0); g='alloy'; q.merge(revolve([(r0-.002,hw-.012),(r0+.004,hw-.001),(r0-.003,hw+.003),(r0-.009,hw-.001),(r0-.013,hw-.016),(r0-.018,hw-.040),(r0-.026,hw-.052)],96,g)); q.merge(revolve([(r0-.024,hw-.088),(r0-.028,-hw+.02)],72,g))
    face=pch([0,.034,.050,.072,.090,.165,r0-.024],[hw-.020,hw-.022,hw-.034,hw-.038,hw-.040,hw-.050,hw-.054]); H=[]
    for k in range(8):
        t=k/8*2*math.pi+.39; pts=bend([(.128,-.0365),(.158,-.0480),(.158,.0480),(.092,.0245),(.092,-.0245),(.128,-.0365)],.010)[:-1]; H.append([(a*math.cos(t)-b*math.sin(t),a*math.sin(t)+b*math.cos(t)) for a,b,*_ in pts])
    holed(q,R,hw,r0-.024,face,H,g,.036,.004); q.merge(revolve([(.0005,hw-.006),(.022,hw-.006),(.0265,hw-.010),(.028,hw-.026)],36,'steel')); q.merge(revolve([(.0005,hw-.0050),(.013,hw-.0050),(.0142,hw-.0064)],28,'gloss'))
    for k in range(5): t=k/5*2*math.pi+.30; q.merge(revolve([(.0005,hw-.021),(.0066,hw-.021),(.0080,hw-.026),(.0080,hw-.048)],6,'chrome').moved(lambda A:A+V(0,.054*math.cos(t),.054*math.sin(t))))
    brake(q,hw,r0,.128); return q
def trim(L):
    K=L['skin']; q=Mesh(); one=Mesh(); d=L['door_parts']=Mesh(); gl=L['panes_glass']; fr=lambda x,z,o=0:K.front(x,z,o); re=lambda x,z,o=0:K.rear(x,z,o); sd=lambda y,z,o=0:K.side(y,z,o); from controls import wiper
    # ---- four square lamps behind their glass
    q.merge(L['lampglass'])
    for x in (.390,.612): boxlamp(q,(x,float(lamp_back(x))-.012,.590),.198,.112,.22)
    for x in np.linspace(.300,.710,16): 
        z=.527; q.merge(tube(np.array([fr(x,z,-.004),fr(x,z+.020,-.004)]),.0011,4,'steel',cap=False))
    e=L['lamprim']; [q.add([a,b,b*V(1,1,1)+V(0,-.0015,.0015),a+V(0,-.0015,.0015)],[[0,1,2,3],[3,2,1,0]],'shut') for a,b in e]
    loop=[(.262,.516),(.735,.516),(.752,.530),(.722,.655),(.704,.666),(.302,.668),(.286,.656),(.250,.530),(.262,.516)]; q.merge(tube(np.array([fr(x,z,.001) for x,z in dense(loop,8)]),.0044,6,'shut',cap=False))
    # ---- black bumper with pointed ends, slatted grille with lamps at its ends, painted lip
    P,N=around(K,.478,-1.0,far=70,n=60,stop=-1.640); N[-6:]=N[-6]; tp=lambda t:1-smooth((t-.90)/.10); q.merge(sweep(P,N,lambda i,t:[(-.010,.034*tp(t)+.002),(.008,.034*tp(t)+.001),(.034*tp(t)+.004,.006),(.034*tp(t)+.004,-.004),(.010,-.036*tp(t)-.001),(-.014,-.040*tp(t)-.002)],'satin')); q.merge(tube(P+N*(np.array([.0395*tp(i/59)+.004 for i in range(60)]))[:,None]+V(0,0,.001),.0022,5,'steel'))
    for z in np.linspace(.300,.408,7): xs=np.linspace(0,.715+(z-.30)*.10,34); q.merge(tube(np.array([fr(x,z,-.020) for x in xs]),.0042,6,'satin',sq=(1.7,.8)))
    for x in (.16,.34,.505): q.merge(tube(np.array([fr(x,z,-.026) for z in np.linspace(.290,.416,5)]),.0050,6,'gloss'))
    on=lambda a,b,o:fr(a,b,-.010+o); patch(q,on,.610,.722,.352,.404,'amber',0,.003,9,6); patch(q,on,.540,.600,.352,.404,'reverse_',0,.003,6,6); q.merge(tube(np.array([on(.605,z,.001) for z in (.350,.378,.406)]),.0048,6,'satin')); q.merge(tube(np.array([on(x,z,.002) for x,z in dense([(.535,.347),(.727,.347),(.727,.409),(.535,.409),(.535,.347)],6)]),.0034,6,'satin',cap=False))
    P,N=around(K,.262,-1.0,far=70,n=64,stop=-1.610); N[-9:]=N[-9]; lift=lambda t:.030*smooth((t-.62)/.38); q.merge(sweep(P,N,lambda i,t:[(-.030,.034),(.012,.030+.5*lift(t)),(.058,.006+lift(t)),(.088,-.014+1.2*lift(t)),(.087,-.038+lift(t)),(.064,-.066+.4*lift(t)),(-.030,-.066)],'paint'))
    # ---- tail: black bumper, lamps, blank plate
    P,N=around(K,.594,1.0,True,far=70,n=60,stop=1.790); q.merge(sweep(P,N,lambda i,t:[(-.012,.032*tp(t)+.002),(.010,.030*tp(t)+.001),(.030*tp(t)+.004,.004),(.030*tp(t)+.004,-.008),(.006,-.034*tp(t)-.001),(-.014,-.036*tp(t)-.002)],'satin'))
    ro=lambda a,b,o:re(a,b,-.010+o)
    for x0,x1,z0,z1,mt in ((.604,.706,.400,.462,'amber'),(.500,.598,.400,.462,'ledred'),(.420,.494,.400,.462,'reverse'),(.560,.690,.478,.514,'ledred')): patch(q,ro,x0,x1,z0,z1,mt,0,.004,9,6,True)
    for l in ([(.415,.395),(.711,.395),(.711,.467),(.415,.467),(.415,.395)],[(.555,.473),(.695,.473),(.695,.519),(.555,.519),(.555,.473)]): q.merge(tube(np.array([ro(x,z,.002) for x,z in dense(l,6)]),.0032,6,'shut',cap=False))
    one.merge(box(re(0,.432,-.012),(.560,.010,.140),'gloss',.005)); import tag; tag.put(one,re,.430,.284,'tag_b',-.002,.012,True); tag.put(one,fr,.352,.284,'tag_f',.002,.05); [q.merge(tube(np.array([ro(x,z,.001) for x,z in dense(l,5)]),.0032,5,'gloss',cap=False)) for l in ([(0,.350),(.330,.350),(.352,.515),(0,.515)],)]; one.merge(tube(np.array([re(x,.516,-.004) for x in np.linspace(-.09,.09,6)]),.006,6,'satin'))
    # ---- slats over the rear window
    zc=lambda x,y:float(K.top(x,y)[2])
    for i in range(6):
        y0=1.062+i*.106; wd=lambda y:.506+(y-1.05)*.060; rows=[]
        for y,o in ((y0,.006),(y0+.004,.013),(y0+.118,.040),(y0+.126,.037),(y0+.122,.026),(y0+.010,-.002)): rows.append([(x*wd(y),y+.003*(1-x*x),zc(x*wd(y0+.06),min(y,1.80))+o) for x in np.linspace(0,1,20)])
        g=grid(np.array(rows),'satin',closev=True); g.F.append([k*20+19 for k in range(6)]); g.M.append('satin'); f=g.F[25]; n=np.cross(g.P[f[1]]-g.P[f[0]],g.P[f[2]]-g.P[f[0]]); g=g if n[2]>0 else g.flip(); q.merge(g)
    y0=1.698; rows=[[(x*w,y,zc(x*w,y)+o) for x in np.linspace(0,1,20)] for y,o,w in ((y0,.006,.546),(y0+.004,.022,.546),(1.806,.022,.552),(1.818,.006,.556))]; g=grid(np.array(rows),'satin'); f=g.F[25]; n=np.cross(g.P[f[1]]-g.P[f[0]],g.P[f[2]]-g.P[f[0]]); q.merge(g if n[2]>0 else g.flip())
    q.merge(tube(np.array([(.506+(y-1.05)*.066,y,zc(.506+(y-1.05)*.066,y)+.006) for y in np.linspace(1.050,1.815,30)]),.0085,8,'satin')); q.merge(tube(np.array([(x,1.050-.004*(x/.5)**2,zc(x,1.056)+.006) for x in np.linspace(0,.506,16)]),.0085,8,'satin',cap=False))
    for x in (.0,.22): q.merge(tube(np.array([(x,y,zc(x,y)-.004) for y in np.linspace(1.07,1.69,12)]),.007,6,'shut'))
    # ---- bright window frames
    fm=lambda pts,o=.0035:np.array([G.at(y,z,o) for y,z in pts]); C1=[(-.625,.797),(-.45,.797),(0,.797),(.530,.799)]; rail='chrome'
    d.merge(tube(fm(dense(C1,8)),.0062,8,rail,sq=(1,.8))); d.merge(tube(fm(dense([(-.625,.800),(-.600,.822),(-.395,.946),(-.195,1.053),(-.045,1.119),(.10,1.143),(.35,1.153),(.600,1.147)],6)),.0060,8,rail,sq=(1,.8))); d.merge(tube(fm(dense([(.524,.800),(.612,1.146)],10)),.0060,8,rail,sq=(1,.8))); d.merge(tube(fm(dense([(-.211,.800),(-.062,1.108)],10)),.0060,8,rail,sq=(1,.8)))
    q.merge(tube(fm(dense([(.566,.800),(.652,1.146),(.80,1.136),(1.012,1.108),(.712,.801),(.566,.800)],8)),.0062,8,rail,cap=False,sq=(1,.8)))
    w=L['ws']; h=w[(w[:,0]>=0)]; h=h[np.argsort(np.arctan2(h[:,1]+.45,h[:,0]))]; sk=G.skin(); q.merge(tube(np.array([V(a*1.012,b+(.012 if b>-.2 else -.012 if b<-.75 else 0),0)*V(1,1,0)+V(0,0,sk.top(min(a*1.012,.70),b)[2]+.003) for a,b in h]),.0062,8,rail,cap=False,sq=(1,.8)))
    # ---- mirrors: black, round-cornered, on a slim foot
    d.merge(ell((.905,-.545,.875),(.082,.040,.050),'satin',32,18,2.7)); d.merge(ell((.905,-.5075,.875),(.070,.004,.040),'mirror',26,8,2.8)); d.merge(tube([(.782,-.560,.800),(.810,-.556,.818),(.842,-.550,.842),(.862,-.546,.858)],[.018,.014,.012,.013],10,'satin',sq=(.8,1.3)))
    # ---- door button, filler, wing-end detail
    d.merge(revolve([(.0005,.006),(.0085,.006),(.0100,.004),(.0125,.002),(.0130,-.002)],24,'steel').moved(lambda A:A+sd(.478,.700,0))); c=np.array([sd(.440+.030*math.cos(a),.700+.014*math.sin(a),.0010) for a in np.arange(20)/20*2*math.pi]); d.add(c,[list(range(20))],'shut')
    # ---- single exhaust, under-tray
    for x in (.330,): one.merge(revolve([(.030,-.02),(.038,-.02),(.0385,.085),(.0418,.090),(.0440,.082),(.0440,-.20)],32,'chrome','y').moved(lambda A:A+V(x,1.955,.278))); one.merge(revolve([(.0005,0),(.0385,0)],30,'shut','y').moved(lambda A:A+V(x,1.970,.278)).flip())
    q.merge(prism([(0,.206),(.58,.212),(.58,.300),(0,.300)],(0,2,1),1.55,1.86,'satin',.006))
    # ---- glass, wipers
    glass=Mesh(); [glass.merge(gl[k]) for k in ('screen','quarter')]; rw=L['rwo']; Y=np.linspace(1.066,1.590,14); glass.merge(grid(np.array([[(u*(.450+(y-1.066)*.055),y,zc(u*(.450+(y-1.066)*.055),y)-.010) for u in np.linspace(0,1,12)] for y in Y]),'glass',flip=True))
    d.merge(gl['vent'])
    for a,b_ in (((-.02,-.848),(.56,-.770)),((-.58,-.770),(-.06,-.848))):
        p=np.array([(lerp(a[0],b_[0],s),lerp(a[1],b_[1],s)-.008-.010*math.sin(math.pi*s),0) for s in np.linspace(0,1,9)]); p[:,2]=[max(K.top(abs(x_),y_)[2],sk.top(abs(x_),y_)[2])+.014 for x_,y_,_ in p]; wiper('wiper_1' if a[0]>-.1 else 'wiper_2',p+V(0,0,.004),(0,.86,.52),1.60)
    q.merge(box((.28,-.1,.196),(.56,3.0,.02),'liner',.004)); q.merge(box((.60,0,.190),(.38,1.52,.02),'liner',.004)); [well(q,y_,R,.362,.48,.845) for y_ in (YF,YR)]
    return q,one,glass
def build(part='all'):
    from scene import obj,controls
    m,parts,L=body()
    if part=='shell': O=[obj('body',m.clean(),True),obj('door_L',L['door'],loc=tuple(HINGE))]; g=Mesh(); [g.merge(x) for x in L['panes_glass'].values()]; return O+[obj('windscreen',g,True)]
    q,one,glass=trim(L); O=[obj('body',m.clean(),True),obj('trim',q,True),obj('extra',one),obj('windscreen',glass,True)]
    if part=='all':
        import cabin3; O+=cabin3.gt(sys.modules[__name__],L,obj); print('HOLD',L['hold'])
    else:
        dd=Mesh(); [dd.merge(L[k]) for k in ('door','door_parts')]; dd.merge(L['panes_glass']['door']); O.append(obj('door_R',dd.mirrored(),loc=tuple(HINGE*V(-1,1,1)))); O.append(obj('door_L',dd,loc=tuple(HINGE)))
    for n,x,y,wd in (('wheel_FL',.744,YF,.100),('wheel_FR',-.744,YF,.100),('wheel_RL',.752,YR,.112),('wheel_RR',-.752,YR,.112)):
        w=slots(wd); w=w if x>0 else w.mirrored(); O.append(obj(n,w.moved(lambda A:A+V(x,y,R)),angle=35,loc=(x,y,R))); c=caliper(.128,mat='steel'); c=c if x>0 else c.mirrored(); O.append(obj('caliper_'+n[-2:],c.moved(lambda A:A+V(x,y,R)),loc=(x,y,R)))
    return O+controls()
def swing(o,s,a): o.rotation_euler.z=-s*a
import scene; scene.MATS.update({'reverse_':((.80,.81,.82),0,.18,0,1,0)}); scene.MATS['alloy']=((.40,.405,.41),1,.34,0,1,0); scene.MATS['paint']=((.016,.150,.520),0,.27,1,1,0)
VIEWS={}
