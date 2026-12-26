import sys
"""Black four-door sports sedan with a blown four. Car frame: x to the driver's left, y backwards, z up (metres)."""
from kit2 import *; from parts import ell
AX=1.325; R=.330; YF,YR=-AX,AX
H=V(.370,.010,.480); WC=V(.370,-.250,.868); WT=math.radians(23)
wide=pch([-2.0,-1.7,-1.325,-1.0,-.6,0,.6,1.0,1.325,1.7,2.0],[.838,.868,.884,.874,.866,.866,.870,.878,.890,.880,.848])
crest_z=pch([-2.15,-2.0,-1.75,-1.45,-1.1,-.8,-.4,.26,.8,1.25,1.6,1.9,2.12],[.712,.768,.842,.886,.912,.918,.930,.955,.980,1.004,1.022,1.034,1.036])
mid_z=pch([-2.15,-2.0,-1.75,-1.45,-1.12,-.8,-.3,.3,1.2,1.6,1.85,2.12],[.748,.812,.888,.934,.966,.966,.955,.965,1.010,1.050,1.066,1.064])
sill=pch([-2.15,-1.2,-1.0,1.0,1.2,2.15],[.215,.200,.190,.190,.205,.30])
crest_x=lambda y:wide(y)-pch([-2.1,-1.5,-.9,0,.9,1.4,2.1],[.150,.125,.092,.080,.088,.130,.150])(y)
def top(x,y): c=crest_z(y); m=mid_z(y); t=np.clip(np.abs(x)/np.maximum(.3,crest_x(y)),0,1); return c+(m-c)*(1-t**2.5)
F6=(.90,.74,.54,.32,.13,0)
def side_col(y):
    w=float(wide(y)); zc=float(crest_z(y)); xc=float(crest_x(y)); zb=float(sill(y)); P=[V(a,y,b) for a,b in ((w-.080,zb),(w-.030,zb+.030),(w-.008,.370),(w,.520),(w,.660),(w-.008,zc-.150),(lerp(w-.018,xc,.42),zc-.055),(xc+.006,zc-.002))]
    return P+[V(xc*f,y,float(top(xc*f,y))) for f in F6]
FZ=[.195,.285,.390,.485,.575,.650,.700,.738]; FY=[-2.150,-2.190,-2.204,-2.200,-2.190,-2.168,-2.140,-2.085]; FB=[.135,.135,.14,.15,.165,.175,.18,.18]
RZ=[.262,.350,.465,.580,.700,.830,.950,1.046]; RY=[2.050,2.135,2.176,2.184,2.160,2.118,2.092,2.070]; RB=[.13,.13,.13,.13,.125,.12,.12,.12]
def end_col(x,front):
    z,yc,bow=(FZ,FY,FB) if front else (RZ,RY,RB); k=abs(x)/.74; s=1 if front else -1; P=[V(x*(1 if i<5 else 1-.010*(i-4)),yc[i]+s*bow[i]*k**2.3,z[i]+((.002 if front else -.016)*k**2 if i>5 else 0)) for i in range(8)]
    ys=({0:-1.78,.28:-1.76,.54:-1.70,.74:-1.60} if front else {0:1.80,.28:1.79,.54:1.75,.74:1.68})[x]; E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(ys-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def corner_col(front):
    if front: xs=[.810,.852,.866,.870,.868,.852,.822,.778]; ys=[-1.870,-1.905,-1.915,-1.915,-1.905,-1.885,-1.855,-1.805]; z=[.205,.285,.390,.485,.575,.655,.722,.778]; sp=-1.46
    else: xs=[.800,.850,.872,.878,.870,.852,.822,.772]; ys=[1.850,1.925,1.955,1.962,1.950,1.925,1.905,1.880]; z=[.262,.350,.465,.580,.700,.830,.950,1.024]; sp=1.56
    P=[V(a,b,c) for a,b,c in zip(xs,ys,z)]; E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(sp-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def shell():
    cols=[end_col(x,True) for x in (0,.28,.54,.74)]+[corner_col(True)]+[side_col(y) for y in (-1.62,-1.325,-1.03,-.70,-.32,.06,.44,.80,1.08,1.325,1.60)]+[corner_col(False)]+[end_col(x,False) for x in (.74,.54,.28,0)]
    return net(cols)
FL0,FL1=.446,.458                                          # where the flares step down to the doors and wings
HX=pch([-2.1,-1.75,-1.4,-1.05],[.235,.262,.315,.385])       # edge of the raised middle of the bonnet
def dome(x,y): a=np.abs(x); h=HX(y); w=smooth((y+1.84)/.10); return w*(.017*smooth((h+.030-a)/.046)+.012*np.exp(-((a-h-.17)/.07)**2)*smooth((y+1.9)/.3))
def push(A):
    x,y,z=A.T; s=smooth((x-.60)/.10); o=np.zeros(len(A))
    for c in (YF,YR):
        r=np.hypot(y-c,z-R); a=smooth((z-.22)/.10); f=np.clip((FL1-r)/(FL1-FL0),0,1); o+=a*f*(.026+.014*np.clip((FL0-r)/.10,0,1))
    door=smooth((y+.92)/.10)*(1-smooth((y-.92)/.12)); zr=.372+.022*(y+.4); o+=door*.020*np.where(z>zr,np.clip(1-(z-zr)/.12,0,1)**1.6,np.clip(1-(zr-z)/.035,0,1)); sh=smooth((y+1.02)/.12)*(1-smooth((y-1.72)/.10)); zc=.800+.052*(y+.6)*.62; o+=sh*.012*np.where(z>zc,np.clip(1-(z-zc)/.055,0,1),np.clip(1-(zc-z)/.20,0,1)**1.4)
    far=smooth((np.abs(np.hypot(y-YR,z-R)-FL1))/.05); x=x+o*s; a=np.abs(x); up=smooth((z-.70)/.05)
    z=z+up*dome(x,y)*(1-smooth((y+1.16)/.05))
    # lid of the boot turns up into a small lip; crease under it
    z=z+smooth((z-.94)/.05)*smooth((y-1.86)/.20)*.022*(1-smooth((a-.66)/.12)); return np.stack([x,y,z],1)
#          belt x, belt z, edge y, x, z, centre y, z
ST=[(.752,.905,-1.010,.735,.945,-1.150,.955),(.768,.912,-.860,.708,1.048,-.985,1.064),(.778,.920,-.640,.668,1.190,-.745,1.222),(.784,.932,-.330,.622,1.336,-.420,1.376),(.788,.944,.000,.606,1.392,-.040,1.430),(.790,.958,.380,.604,1.408,.380,1.446),(.786,.975,.760,.600,1.392,.780,1.432),(.776,.990,1.060,.594,1.340,1.090,1.386),(.758,1.004,1.360,.598,1.216,1.410,1.262),(.738,1.014,1.600,.618,1.092,1.665,1.128),(.720,1.022,1.760,.640,1.024,1.850,1.054)]
G=House(ST,.050,.020)
WIN=crom([(-.690,.948),(-.640,1.000),(-.470,1.122),(-.290,1.222),(-.100,1.292),(.060,1.318),(.176,1.324),(.196,1.306),(.200,1.150),(.202,.990),(.186,.972),(-.10,.962),(-.45,.948)],4,True)      # front door glass
WI2=crom([(.330,1.000),(.330,1.150),(.332,1.304),(.348,1.324),(.560,1.320),(.760,1.300),(.900,1.262),(.918,1.240),(.922,1.120),(.924,1.020),(.910,1.004),(.62,.988),(.345,.982)],4,True)          # rear door glass
WI3=crom([(.968,1.226),(.985,1.232),(1.080,1.176),(1.170,1.096),(1.196,1.050),(1.180,1.030),(1.08,1.020),(.985,1.014),(.966,1.026),(.965,1.12)],4,True)      # little fixed pane
DO=Outline(np.concatenate([crom([(-.880,.915),(-.888,.80),(-.886,.60),(-.872,.42),(-.842,.300),(-.790,.262)],5),crom([(-.700,.256),(-.20,.254),(.160,.258),(.232,.282),(.256,.360),(.262,.60),(.264,.90),(.264,1.10),(.262,1.342),(.256,1.352)],5),crom([(.150,1.356),(-.040,1.342),(-.220,1.296),(-.400,1.212),(-.600,1.086),(-.760,.980),(-.850,.930)],5)]))
DR=Outline(np.concatenate([[(.272,.262),(.80,.268)],crom([(.835,.300),(.872,.420),(.930,.545),(1.030,.660),(1.150,.745),(1.215,.820),(1.236,.930),(1.232,1.030)],6),crom([(1.190,1.110),(1.090,1.206),(.960,1.290),(.800,1.334),(.560,1.352),(.272,1.357)],5)]))
HINGE=V(.835,-.880,0); GAP=.0026
CK=crom([(0,-.985),(.32,-.970),(.560,-.925),(.690,-.850),(.734,-.700),(.744,-.30),(.746,.30),(.742,.85),(.722,1.12),(.640,1.225),(.34,1.250),(0,1.252)],6)
HEAD=View((.50,-.80,.18)); TAIL=View((.62,.76,.08)); CHEEK=View((.42,-.90,0))
HEADP=bend([(.640,-2.05,.601),(.500,-2.108,.606),(.452,-2.118,.636),(.560,-2.045,.700),(.700,-1.920,.738),(.812,-1.750,.762),(.838,-1.700,.752),(.852,-1.760,.686),(.848,-1.860,.622),(.780,-1.970,.603),(.640,-2.05,.601)],.030)
TAILP=[(.545,2.085,.835),(.560,2.080,.900),(.600,2.060,.948),(.700,2.000,.968),(.800,1.900,.965),(.846,1.780,.945),(.852,1.745,.905),(.862,1.800,.858),(.850,1.920,.826),(.760,2.020,.812),(.640,2.080,.812),(.565,2.095,.818)]
GRILL=[(-.02,.700),(.330,.700),(.372,.690),(.428,.632),(.424,.612),(.372,.548),(.340,.538),(-.02,.534)]
MOUTH=[(-.02,.494),(.470,.494),(.500,.480),(.566,.276),(.548,.258),(-.02,.256)]; INNER=[(-.02,.408),(.400,.408),(.424,.396),(.462,.292),(.450,.280),(-.02,.280)]
CHK=[(.600,.500),(.620,.512),(.815,.520),(.838,.506),(.846,.330),(.826,.312),(.690,.300),(.668,.312)]
def body():
    m,S=shell(); L={'rows':S[:4].copy()}
    for c in (YF,YR):
        for r in (FL0,FL1): m.split(lambda P:np.hypot(P[:,1]-c,P[:,2]-R)-r,m.where(lambda q:(q[:,0]>.55)&(np.abs(np.hypot(q[:,1]-c,q[:,2]-R)-r)<.05)&(q[:,2]>.15)))
    m.split(lambda P:P[:,2]-(.372+.022*(P[:,1]+.4)),m.where(lambda c:(c[:,0]>.62)&(np.abs(c[:,1])<1.05)&(np.abs(c[:,2]-.375)<.08))); m.split(lambda P:P[:,2]-(.800+.03224*(P[:,1]+.6)),m.where(lambda c:(c[:,0]>.62)&(c[:,1]>-1.05)&(c[:,1]<1.85)&(np.abs(c[:,2]-.82)<.10)))
    for k in (-.016,.007,.030): m.split(lambda P:np.abs(P[:,0])-HX(P[:,1])-k,m.where(lambda c:(c[:,2]>.68)&(c[:,1]<-1.08)&(np.abs(c[:,0]-HX(c[:,1]))<.06)))
    m.P=[p for p in push(m.arr())]; q0=Mesh(); q0.P=list(m.P); q0.F=[list(f) for f in m.F]; K=L['skin']=Skin3(q0)
    for y in (YF,YR): arch(m,y,R,.366,.008,.05)
    front=lambda c:c[:,1]<-1.72; rear=lambda c:c[:,1]>1.72; side=lambda c:c[:,0]>.60
    # ---- lamps
    hs=L['hs']=HEAD.outline(HEADP[:-1],sharp=True); ids=cut(m,hs,lambda c:(c[:,1]<-1.66)&(c[:,2]>.55)&(c[:,2]<.80)&(c[:,0]>.38)); L['lampglass']=m.copy(ids,m='clear'); m.recess(ids,lambda P:P-HEAD.n*.070*np.clip((-hs(P))/.022,.15,1)[:,None],'gloss','gloss')
    ts=L['ts']=TAIL.outline(TAILP); ids=cut(m,ts,lambda c:(c[:,1]>1.66)&(c[:,2]>.74)&(c[:,2]<1.01)&(c[:,0]>.46)); L['tailglass']=m.copy(ids,m='clear'); m.recess(ids,lambda P:P-TAIL.n*.045*np.clip((-ts(P))/.018,.15,1)[:,None],'gloss','gloss')
    # ---- grille in a thin frame, lower intake in a wide one, cheek pockets
    f2=lambda p,n=3:Outline(crom(p,n,True) if n else p,(0,2)); inw=V(0,1,0)
    g=L['grill']=f2(GRILL,0); fr=lambda c:front(c)&(c[:,2]>.46)&(c[:,2]<.76)&(c[:,0]<.55); rim(m,g,fr,0,.013,.007,'gunmetal'); pocket(m,g,fr,inw,.060,'gloss','shut',.006)
    o=f2(MOUTH,0); lo=lambda c:front(c)&(c[:,2]<.56)&(c[:,0]<.68); rim(m,o,lo,0,.020,.008,'satin'); pocket(m,o,lo,inw,.020,'satin','satin',.026); g=L['mouth']=f2(INNER,0); pocket(m,g,lo,inw,.090,'satin','shut',.010)
    ch=CHEEK.outline([(x,-2.0 if x<.75 else -1.92,z) for x,z in CHK],2,False); L['cheek']=ch; cc=lambda c:front(c)&(c[:,0]>.50)&(c[:,2]<.58); rim(m,ch,cc,0,.014,.005,'gloss'); pocket(m,ch,cc,-CHEEK.n,.045,'gloss','satin',.012)
    # ---- tail: plate panel, smooth lower valance
    p=f2([(-.02,.880),(.400,.880),(.424,.862),(.345,.690),(.318,.676),(-.02,.672)],0); rc=lambda c:rear(c)&(c[:,2]>.6)&(c[:,2]<.95)&(c[:,0]<.55); pocket(m,p,rc,-inw,.024,'paint','paint',.018,.02)
    d=f2([(-.02,.395),(.42,.395),(.50,.372),(.86,.372),(.90,.10),(-.02,.10)],0); i=cut(m,d,lambda c:(c[:,1]>1.80)&(c[:,2]<.46)); m.recess(i,lambda P:P+V(0,-.010,0),'satin','satin')
    # ---- shut lines: boot, bumpers, bonnet
    bt=Curve(crom([(0,.640),(.36,.640),(.455,.655),(.505,.735),(.548,.822)],6),(0,2)); groove(m,bt,lambda c:rear(c)&(c[:,2]>.60)&(c[:,2]<.835)&(c[:,0]<.60),d=(0,1,0)); lid=Curve(crom([(.600,2.12),(.612,2.02),(.625,1.90),(.640,1.80)],6)); groove(m,lid,lambda c:(c[:,2]>.955)&(c[:,1]>1.80)&(c[:,0]<.72),d=(0,0,1))
    bu=Curve([(1.690,.565),(1.755,.700),(1.790,.830)],(1,2)); groove(m,bu,lambda c:side(c)&(c[:,1]>1.66)&(c[:,1]<1.83)&(c[:,2]>.56)&(c[:,2]<.835)); bu=Curve([(-1.690,.590),(-1.735,.625),(-1.765,.672)],(1,2)); groove(m,bu,lambda c:side(c)&(c[:,1]>-1.80)&(c[:,1]<-1.68)&(c[:,2]>.585)&(c[:,2]<.68))
    bn=Curve(crom([(0,-2.128),(.24,-2.112),(.400,-2.070),(.505,-2.010),(.625,-1.900),(.722,-1.720),(.752,-1.50),(.764,-1.25),(.770,-1.02)],6)); groove(m,bn,lambda c:(c[:,2]>.69)&(c[:,1]<-1.00)&(c[:,0]<.80),d=(0,0,1))
    for s0,s1 in ((-1.560,-1.200),):                          # slim outlets along the edge of the raised middle
        A=[(HX(y_)+.030,y_) for y_ in np.linspace(s0,s1,9)]; B=[(HX(y_)+.030+.026*smooth((y_-s0)/(s1-s0)),y_) for y_ in np.linspace(s1,s0,9)]; o=Outline(A+B[:-1],(0,1)); pocket(m,o,lambda c:(c[:,2]>.75)&(c[:,1]<s1+.05)&(c[:,1]>s0-.05)&(c[:,0]>.2)&(c[:,0]<.5),V(0,0,-1),.016,'gloss','shut',.004)
    # ---- vent behind the front wheel
    v=Outline([(-.905,.640),(-.905,.420),(-.925,.420),(-.955,.560),(-.950,.640)]); pocket(m,v,lambda c:side(c)&(c[:,1]<-.88)&(c[:,1]>-1.0)&(c[:,2]>.35)&(c[:,2]<.7),V(-1,0,0),.026,'gloss','shut',.008)
    # ---- body top under the glass; opening of the cabin
    s=m.where(lambda c:(c[:,2]>.86)&(c[:,1]>-1.14)&(c[:,1]<1.84)&(c[:,0]<.80)); bxs=lambda P:P[:,0]-G.bx(np.clip(P[:,1],-1.01,1.76))+.004; s,_=m.split(bxs,s); s,_=m.split(lambda P:-1.135+.13*(np.abs(P[:,0])/.72)**2.5-P[:,1],s); s,_=m.split(lambda P:P[:,1]-1.83+.10*(np.abs(P[:,0])/.6)**2.5,s); m.paint(s,'satin')
    ck=Curve(CK); s=m.where(lambda c:(c[:,2]>.82)&(c[:,1]>-1.12)&(c[:,1]<1.40)); hole,_=m.split(ck,s); m.drop(hole)
    # ---- glasshouse
    Q=G.mesh(); s,_=Q.split(lambda P:P[:,2]-(crest_z(P[:,1])-.004),[i for i,c in enumerate(Q.cen()) if c[2]<1.08 and c[0]>.60]); Q.drop(s); gl={}
    def pane(w,ax,cond,name,edgew=.018,mat='gloss'):
        o=Outline(w,ax); i=cut(Q,lambda P:o(P)-edgew,cond); j,k=Q.split(o,i); Q.recess(k,lambda P:P+V(-.0010,0,-.0008),mat,mat); g=Q.copy(j,m='glass'); N=Q.normals(j,1); g.P=[p-n*.005 for p,n in zip(g.P,[N[a] for a in dict.fromkeys(a for f in j for a in Q.F[f])])]; Q.drop(j); gl[name]=g; L.setdefault('panes',{})[name]=o; return o
    pane(WIN,(1,2),G.side,'door'); pane(WI2,(1,2),G.side,'rear'); pane(WI3,(1,2),G.side,'vent')
    ws=whole([(0,-1.128),(.20,-1.119),(.38,-1.094),(.54,-1.052),(.662,-.985),(.668,-.955),(.628,-.760),(.580,-.500),(.548,-.372),(.525,-.356),(.38,-.380),(.20,-.398),(0,-.404)]); pane(ws,(0,1),lambda c:(c[:,1]<-.25)&(c[:,2]>.9)&(c[:,0]<G.xe(c[:,1])+.02),'screen',.026)
    rw=whole([(0,1.120),(.20,1.117),(.38,1.106),(.505,1.092),(.528,1.106),(.540,1.300),(.560,1.560),(.566,1.690),(.545,1.716),(.38,1.758),(.20,1.782),(0,1.790)]); pane(rw,(0,1),lambda c:(c[:,1]>.95)&(c[:,2]>.9)&(c[:,0]<G.xe(c[:,1])+.02),'back',.026)
    # ---- rear door: shut lines only
    for M_,c_ in ((m,lambda c:side(c)&(c[:,1]>.20)&(c[:,1]<1.32)&(c[:,2]>.18)),(Q,lambda c:G.side(c)&(c[:,1]>.255)&(c[:,1]<1.32))): groove(M_,DR,c_,.005,.008)
    # ---- front door
    s=m.where(lambda c:(c[:,0]>.62)&(c[:,1]>-1.0)&(c[:,1]<.45)&(c[:,2]>.18)); ins,rest=m.split(lambda P:DO(P)+GAP,s); strip,rest=m.split(lambda P:DO(P)-GAP,rest); door=m.copy(ins); L['door_rim']=edge(m,ins,DO,-GAP); L['body_rim']=edge(m,rest,DO,GAP); m.drop(ins); m.drop(strip)
    s=Q.where(lambda c:G.side(c)&(c[:,1]<.45)); ins,rest=Q.split(lambda P:DO(P)+GAP,s); strip,rest=Q.split(lambda P:DO(P)-GAP,rest); door.merge(Q.copy(ins)); L['house_rims']=(edge(Q,ins,DO,-GAP),edge(Q,rest,DO,GAP)); Q.drop(ins); Q.drop(strip)
    L['door']=door; L['panes_glass']=gl; m.merge(Q.clean())
    ff=Outline(crom([(1.50,.880),(1.64,.884),(1.662,.866),(1.660,.760),(1.64,.742),(1.50,.740),(1.480,.756),(1.480,.862)],5,True)); return m,{},L
def twins(hw,r0=.232):
    """light alloy wheel with ten slim spokes in pairs"""
    q=Mesh(); tread(q,R,hw,r0); g='alloy'; q.merge(revolve([(r0-.002,hw-.012),(r0+.004,hw-.001),(r0-.002,hw+.004),(r0-.008,hw+.001),(r0-.012,hw-.012),(r0-.020,hw-.034),(r0-.028,hw-.052),(r0-.034,-hw+.02)],84,g))
    for k in range(5):
        for s in (-1,1):
            P=[]
            for t in np.linspace(0,1,12):
                r=lerp(.034,r0-.012,t); w=.0086-.0020*math.sin(math.pi*t)+.0045*smooth((t-.82)/.18)+.004*(1-smooth(t/.18)); c=s*lerp(.0165,.0600,t**1.05); f=lerp(hw-.034,hw-.010,t**2.0)-.006*math.sin(math.pi*t); d=.022; P.append([(f-d,c-w*.9,r),(f-d*.3,c-w,r),(f-.002,c-w*.8,r),(f,c-w*.45,r),(f,c+w*.45,r),(f-.002,c+w*.8,r),(f-d*.3,c+w,r),(f-d,c+w*.9,r)])
            q.merge(grid(np.array(P),g,closeu=True,flip=True).moved(lambda A:A@rx(k/5*2*math.pi).T))
    q.merge(revolve([(.0005,hw-.020),(.026,hw-.020),(.030,hw-.024),(.032,hw-.034),(.062,hw-.036),(.067,hw-.044),(.069,hw-.085)],44,g)); q.merge(revolve([(.0005,hw-.0180),(.0225,hw-.0180),(.0245,hw-.0205)],32,'gloss'))
    for k in range(5): q.merge(revolve([(.0005,.013),(.0078,.013),(.0092,.0),(.0092,-.01)],6,'gunmetal').moved(lambda A:(A+V(hw-.037,0,.0475))@rx(k/5*2*math.pi+.628).T))
    brake(q,hw,r0,.170); return q
def trim(L):
    K=L['skin']; q=Mesh(); one=Mesh(); d=L['door_parts']=Mesh(); gl=L['panes_glass']
    for k in ('lampglass','tailglass'): q.merge(L[k])
    fr=lambda x,z,o=0:K.front(x,z,o); re=lambda x,z,o=0:K.rear(x,z,o); hd=lambda P,o:K.snap(P,o)
    # ---- head lamp: white C round a projector, five short bars, amber corner
    C=bend([(.585,-2.085,.622),(.700,-2.020,.621),(.822,-1.890,.632),(.838,-1.795,.728),(.740,-1.870,.727),(.640,-1.975,.704)],.022); q.merge(tube(hd(C,-.012),.0098,8,'led',sq=(1,1.35)))
    put=lambda p,o:K.snap([p],o)[0]; F=V(.30,-.95,.02); lamp(q,put((.735,-1.945,.676),-.026),F,.030,'projector','gloss'); lamp(q,put((.662,-2.000,.664),-.030),V(.2,-1,.02),.019,'projector','gloss')
    for i in range(5): x=.520+.022*i; a=put((x,-2.09+.008*i,.634),-.014); b=put((x+.012,-2.07+.008*i,.660+.004*i),-.014); q.merge(tube(np.array([a,b]),.0052,6,'led',sq=(1,1.3)))
    q.merge(tube(hd(crom([(.846,-1.800,.690),(.842,-1.768,.715),(.834,-1.742,.738)],5),-.008),[.004,.007,.0085,.0095,.010,.011,.012,.012,.012,.011,.009][:11],8,'amber',sq=(.7,1.4)))
    # ---- tail lamp: hooked bright bar, red block, white reversing strip
    C=bend([(.572,2.095,.848),(.700,2.040,.842),(.806,1.945,.850),(.764,1.965,.936),(.680,2.020,.938),(.592,2.068,.932)],.024); q.merge(tube(hd(C,-.012),.0088,8,'ledred',sq=(1,1.3))); P=np.array([hd([(lerp(.600,.720,u),lerp(2.07,2.02,u),z) for u in np.linspace(0,1,7)],-.018) for z in (.872,.890,.908)]); q.merge(grid(P,'reverse',flip=True)); P=np.array([hd([(lerp(.838,.850,u),lerp(1.880,1.790,u),z) for u in np.linspace(0,1,6)],-.012) for z in (.885,.905,.925)]); q.merge(grid(P,'red',flip=True)); q.merge(tube(hd(crom([(.840,1.885,.858),(.848,1.835,.866),(.850,1.800,.876)],5),-.010),.0070,8,'amber',sq=(1,1.3)))
    # ---- grille mesh: rows of flat hexagons
    lim=L['grill']; w=.062; hh=.0185
    for r in range(9):
        z=.540+r*hh; run=[]
        for i in range(60):
            x=i*w/4; up=((i+2*(r%2))//2)%2; p=(x,z+(hh*.42 if up else -hh*.42)*(1 if r%2==0 else 1)); ok=lim(np.array([[p[0],0,p[1]]]))[0]<-.003
            if ok: run.append(fr(p[0],p[1],-.046))
            if (not ok or i==59) and run:
                if len(run)>1: q.merge(tube(np.array(run),.0030,5,'gloss',sq=(1.6,.9)))
                run=[]
    # ---- lower intake: bars and struts; LED strips and slats in the cheeks
    lim=L['mouth']
    for z in (.305,.335,.365,.393):
        xs=[x for x in np.linspace(0,.46,40) if lim(np.array([[x,0,z]]))[0]<-.002]; q.merge(tube(np.array([fr(x,z,-.045) for x in xs]),.0050,6,'gloss',sq=(1.7,.8)))
    for x in (.0,.150,.300): q.merge(tube(np.array([fr(x,z,-.060) for z in np.linspace(.284,.404,6)]),.0055,6,'satin'))
    lay=lambda pts,o:hd([(x,-2.02+.45*max(0,x-.62)**1.3,z) for x,z in pts],o); q.merge(tube(lay([(x,.4955+.006*(x-.64)/.17) for x in np.linspace(.640,.800,12)],-.006),.0085,8,'led',sq=(1,1.2)))
    for z in (.440,.395,.350): q.merge(tube(lay([(x,z) for x in np.linspace(.655+(.44-z)*.25,.828,12)],-.018),.0070,6,'satin',sq=(2.0,.8)))
    q.merge(tube(np.array([fr(x,.452,-.012) for x in np.linspace(0,.44,16)]),.0024,5,'shut')); 
    # ---- splitter with upturned ends, side skirts, rear corner blades
    def lipp(p): e=smooth((p[0]-.62)/.16); return [(-.05,.222),(.004,.222),(.012,.212+.022*e),(.040+.010*e,.186+.050*e),(.080+.012*e,.176+.066*e),(.084+.012*e,.164+.066*e),(.070,.152+.036*e),(-.06,.152)]
    q.merge(lipsweep(L,lipp,'gloss',-1.70)); 
    y=np.linspace(-.925,.925,60); sk=lambda y:float(K.side(y,.262)[0]); X=np.array([sk(max(-.88,min(.88,a))) for a in y]); e=np.minimum(smooth((y+.925)/.10),smooth((.925-y)/.10)); rows=[[(x-.030,a,.245),(x+.006,a,.240),(x+.030+.012*k,a,.205-.004*k),(x+.034+.012*k,a,.176),(x+.022,a,.160),(x-.060,a,.160)] for x,a,k in zip(X,y,e)]; g=grid(np.array(rows),'gloss',closeu=True,flip=True); n=6; g.F+=[list(range(n)),[len(rows)*n-n+i for i in range(n)][::-1]]; g.M+=['gloss']*2; q.merge(g)
    for z0,z1,ya,yb in ((.410,.372,-1.86,-1.735),(.335,.292,-1.88,-1.725)):                    # two small blades ahead of the front wheel
        t=np.linspace(0,1,9); A=[K.side(lerp(ya,yb,s),lerp(z1,z0,s**1.5),-.006) for s in t]; fin(q,[(a,a+V(.042*math.sin(math.pi*min(1,s*.62+.12)),0,.004)) for a,s in zip(A,t)],'gloss',.007)
    for z in (.470,.405): t=np.linspace(0,1,7); A=[K.side(lerp(1.80,1.94,s),z+.004*s,-.004) for s in t]; fin(q,[(a,a+V(.014,0,0)) for a in A],'gloss',.006)
    # ---- fender badge plates, handles of the doors
    q.merge(tube(np.array([K.side(y_,.602-.004*(y_+.95)/.05,.002) for y_ in np.linspace(-1.000,-.915,8)]),.0068,8,'chrome',sq=(1.0,.6)))
    def handle(M_,y0,z0):
        c=np.array([K.side(y0+.066*math.cos(a),z0+.026*math.sin(a),.0012) for a in np.arange(24)/24*2*math.pi]); M_.add(c,[list(range(24))],'shut'); hp=np.array([K.side(y_,z0+.004,.016) for y_ in np.linspace(y0-.074,y0+.074,14)]); sh=np.sin(np.linspace(.12,math.pi-.12,14))**.5; hp[:,0]-=.016*(1-sh); M_.merge(tube(hp,.004+.0095*sh,10,'paint',sq=(1,.8)))
    handle(d,.085,.812); handle(q,1.010,.848)
    # ---- mirrors on the doors
    d.merge(ell((0,0,0),(.108,.070,.066),'paint',34,20,2.8).moved(lambda A:np.stack([A[:,0]*(1-.10*A[:,1]/.07),np.where(A[:,1]>.024,.024+(A[:,1]-.024)*.12,A[:,1]),A[:,2]*(1+.10*A[:,0]/.1)+.05*A[:,0]],1)+V(.955,-.560,1.000))); d.merge(ell((.955,-.5275,1.000),(.092,.005,.052),'mirror',28,8,3.0).moved(lambda A:A+np.stack([0*A[:,0],0*A[:,0],.05*(A[:,0]-.955)],1)))
    d.merge(tube([(.800,-.590,.905),(.838,-.585,.918),(.872,-.575,.945),(.895,-.565,.962)],[.034,.030,.026,.026],12,'gloss',sq=(.6,1.2))); d.merge(tube(K.snap([(1.0,y_,.96) for y_ in ()],0) if 0 else np.array([(1.030-.02*abs(s),-.612+.02*abs(s),.985+.002*s) for s in np.linspace(-1,1,5)]),.004,6,'amber'))
    # ---- belt mouldings
    for a,b,M_ in ((-.700,.255,d),(.275,1.215,q)): M_.merge(tube(np.array([G.at(y_,float(G.bz(y_))+.018,.003) for y_ in np.linspace(a,b,30)]),.0060,6,'gloss',sq=(.8,1.2)))
    # ---- roof fin
    a=np.array([(1.010,0),(1.030,.022),(1.075,.052),(1.105,.058),(1.120,.050),(1.128,.020),(1.130,-.004),(1.0,-.012)]); one.merge(prism([(y_,1.402-.10*max(0,y_-1.0)**1.2-.15*(y_-1.0)+z) for y_,z in a],(1,2,0),-.012,.012,'gloss',.006))
    # ---- boot: lip spoiler, plate, emblem, fog lamp, diffuser, exhausts
    x=np.linspace(0,.640,30); rows=[]
    for a in x: b=K.rear(a,1.020)[1]; t=float(top(a,b-.02))+.020; e=1-smooth((a-.46)/.17); rows.append([(a,b-.170,t-.014),(a,b-.080,t+.001*e),(a,b-.010,t+.014*e),(a,b+.008,t+.014*e),(a,b+.011,t+.004*e),(a,b-.004,t-.040)])
    q.merge(grid(np.array(rows),'gloss',flip=False)); g=q; import tag; tag.put(one,re,.776,.300,'tag_b',-.018,.010,True); tag.put(one,fr,.440,.300,'tag_f',.002,.05); q.merge(tube(np.array([re(a_,.872,.004) for a_ in np.linspace(0,.40,16)]),.0085,8,'gloss',sq=(1.2,.8))); one.merge(box(re(0,.350,.000),(.092,.024,.066),'red',.008,3)); one.merge(box(re(0,.350,-.008),(.112,.024,.084),'gloss',.010,3))
    for a in (.150,.300,.420): fin(q,[(V(a,1.86,.335),V(a,1.86,.180)),(V(a,2.02,.345),V(a,2.02,.205)),(V(a,re(a,.350)[1]+.004,.360),V(a,re(a,.350)[1]+.004,.250))],'satin',.010)
    q.merge(prism([(0,.225),(.70,.235),(.70,.330),(0,.330)],(0,2,1),1.78,2.02,'satin',.006))
    for a in (.545,.650): q.merge(revolve([(.034,-.02),(.0455,-.02),(.046,.095),(.0500,.102),(.0535,.093),(.0535,-.20)],34,'chrome','y').moved(lambda A:A+V(a,1.972,.268))); q.merge(revolve([(.0005,0),(.046,0)],32,'shut','y').moved(lambda A:A+V(a,1.982,.268)).flip())
    # ---- glass, wipers, inner mirror
    glass=Mesh(); [glass.merge(gl[k]) for k in ('screen','back','rear','vent')]
    for a,b_ in (((.10,-1.118),(.64,-1.000)),((-.46,-1.082),(.06,-1.118))):
        p=np.array([(lerp(a[0],b_[0],s),lerp(a[1],b_[1],s)-.012-.012*math.sin(math.pi*s),0) for s in np.linspace(0,1,9)]); p[:,2]=[max(K.top(abs(x_),y_)[2],G.skin().top(abs(x_),y_)[2])+.014 for x_,y_,_ in p]; from controls import wiper; wiper('wiper_1' if a[0]>0 else 'wiper_2',p+V(0,0,.004),(0,.88,.50),1.62)
    # ---- floor, wheel wells
    q.merge(box((.30,-.1,.205),(.60,3.4,.02),'liner',.004)); q.merge(box((.64,0,.196),(.42,1.72,.02),'liner',.004)); [well(q,y_,R,.378,.52,.885) for y_ in (YF,YR)]
    return q,one,glass
def build(part='all'):
    from scene import obj
    m,parts,L=body()
    if part=='shell': O=[obj('body',m.clean(),True),obj('door_L',L['door'],loc=tuple(HINGE))]; g=Mesh(); [g.merge(x) for x in L['panes_glass'].values()]; return O+[obj('windscreen',g,True)]
    q,one,glass=trim(L); O=[obj('body',m.clean(),True),obj('trim',q,True),obj('extra',one),obj('windscreen',glass,True)]
    if part=='all':
        import cabin3; O+=cabin3.sedan(sys.modules[__name__],L,obj); print('HOLD',L['hold'])
    else:
        dd=Mesh(); [dd.merge(L[k]) for k in ('door','door_parts')]; dd.merge(L['panes_glass']['door']); O.append(obj('door_R',dd.mirrored(),loc=tuple(HINGE*V(-1,1,1)))); O.append(obj('door_L',dd,loc=tuple(HINGE)))
    for n,x,y,wd in (('wheel_FL',.782,YF,.122),('wheel_FR',-.782,YF,.122),('wheel_RL',.786,YR,.122),('wheel_RR',-.786,YR,.122)):
        w=twins(wd); w=w if x>0 else w.mirrored(); O.append(obj(n,w.moved(lambda A:A+V(x,y,R)),angle=35,loc=(x,y,R))); c=caliper(.170,mat='caliper'); c=c if x>0 else c.mirrored(); O.append(obj('caliper_'+n[-2:],c.moved(lambda A:A+V(x,y,R)),loc=(x,y,R)))
    from scene import controls; return O+controls()
def swing(o,s,a): o.rotation_euler.z=-s*a
import scene; scene.MATS.update({'caliper':((.52,.012,.010),0,.30,1,1,0)}); scene.MATS['alloy']=((.30,.305,.315),1,.32,0,1,0); scene.MATS['paint']=((.0065,.0066,.0072),0,.26,1,1,0)
VIEWS={}
