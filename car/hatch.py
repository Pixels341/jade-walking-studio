import sys
"""Small burgundy hatchback of today with four doors and two more at the back: round lamps in bright rings, wide six-cornered grille, scoop in the hood, black wheel arches, silver roof that floats on black pillars.
It is built 2.495 between the axles and made LONG longer when it is finished: WARP puts the extra length between the front seats and the bench.
Car frame: x to the driver's left, y backwards, z up (metres)."""
from kit2 import *; from parts import ell
from trim3 import orient
import gates,hind
AX=1.2475; R=.316; YF,YR=-AX,AX
H=V(.355,.190,.500); WC=V(.355,-.070,.887); WT=math.radians(24)
wide=pch([-2.02,-1.75,-1.50,-1.2475,-.95,-.5,0,.5,.95,1.2475,1.5,1.7,1.86],[.740,.815,.846,.857,.856,.855,.857,.860,.862,.862,.850,.815,.740])
crest_z=pch([-2.02,-1.90,-1.70,-1.45,-1.2475,-1.0,-.75,-.4,.2,.8,1.2475,1.45,1.60,1.75,1.86],[.735,.826,.898,.930,.941,.947,.950,.953,.959,.967,.972,.968,.958,.950,.940])
mid_z=pch([-2.02,-1.93,-1.80,-1.60,-1.35,-1.05,-.85,-.5,.3,1.0,1.5,1.75,1.86],[.750,.828,.886,.930,.962,.987,.999,.999,.990,.986,.984,.972,.956])
sill=pch([-2.02,-1.2,-1.0,1.0,1.2,1.86],[.200,.205,.205,.205,.210,.290])
crest_x=lambda y:wide(y)-pch([-2.02,-1.7,-1.35,-1.0,-.65,0,.6,1.0,1.25,1.45,1.6,1.75,1.86],[.150,.152,.130,.092,.052,.046,.052,.074,.100,.150,.215,.27,.27])(y)
def top(x,y): c=crest_z(y); m=mid_z(y); t=np.clip(np.abs(x)/np.maximum(.3,crest_x(y)),0,1); return c+(m-c)*(1-t**2.4)
F6=(.90,.74,.54,.32,.13,0)
def over(P,sp):
    """from the shoulder across the top to the middle of the car"""
    E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(sp-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def side_col(y):
    w=float(wide(y)); zc=float(crest_z(y)); xc=float(crest_x(y)); zb=float(sill(y)); k=smooth((-y-.75)/.4)
    return over([V(a,y,b) for a,b in ((w-.088,zb),(w-.040,zb+.030),(w-.014,.360),(w-.003,.490),(w,.630),(w-.012-.004*k,zc-.150),(lerp(w-.020,xc,.42),zc-.056),(xc+.006,zc-.002))],y)
FZ=[.200,.270,.360,.460,.560,.655,.738,.808]; FY=[-1.950,-1.984,-2.004,-2.012,-2.012,-2.004,-1.984,-1.934]
RZ=[.290,.370,.460,.560,.660,.760,.870,.952]; RY=[1.764,1.826,1.852,1.856,1.838,1.816,1.792,1.758]
def end_col(x,front):
    if front: k=x/.62; b=[.100,.098,.096,.096,.102,.120,.146,.166]; return over([V(x,FY[i]+b[i]*k**2.4,FZ[i]) for i in range(8)],{0:-1.74,.24:-1.72,.46:-1.67,.62:-1.60}[x])
    k=x/.62; b=[.070,.068,.066,.064,.062,.064,.078,.112]; return over([V(x,RY[i]-b[i]*k**2.6,RZ[i]-(.050*float(smooth((x-.24)/.24)) if i==0 else 0)) for i in range(8)],{0:1.64,.24:1.63,.45:1.60,.62:1.55}[x])
def corner_col(front,k):
    if front and k==0: xs=[.752,.778,.790,.796,.795,.784,.760,.722]; ys=[-1.720,-1.748,-1.760,-1.764,-1.760,-1.738,-1.692,-1.632]; z=FZ; sp=-1.50
    elif front: xs=[.785,.822,.838,.846,.846,.834,.805,.752]; ys=[-1.500,-1.520,-1.528,-1.530,-1.526,-1.510,-1.480,-1.440]; z=[.202,.265,.355,.465,.590,.735,.832,.900]; sp=-1.385
    elif k==0: xs=[.700,.752,.772,.780,.778,.762,.722,.645]; ys=[1.640,1.690,1.708,1.712,1.704,1.684,1.645,1.580]; z=[.242]+RZ[1:]; sp=1.46
    else: xs=[.770,.814,.834,.842,.842,.824,.778,.700]; ys=[1.480,1.500,1.508,1.510,1.506,1.494,1.470,1.440]; z=[.250,.305,.385,.490,.610,.780,.890,.958]; sp=1.36
    return over([V(a,b,c) for a,b,c in zip(xs,ys,z)],sp)
def shell():
    cols=[end_col(x,True) for x in (0,.24,.46,.62)]+[corner_col(True,0),corner_col(True,1)]+[side_col(y) for y in (-1.2475,-.95,-.62,-.28,.06,.42,.76,1.02,1.2475)]+[corner_col(False,1),corner_col(False,0)]+[end_col(x,False) for x in (.62,.45,.24,0)]
    return net(cols)
CR=pch([-1.95,-1.0,0,1.0,1.8],[.800,.836,.846,.858,.862]); LR=lambda y:.418+.020*y
def push(A):
    """swellings over the wheels, soft line under the windows, hollow low on the doors, the ledge of the rear bumper"""
    x,y,z=A.T; s=smooth((x-.55)/.12); o=np.zeros(len(A)); a=smooth((z-.22)/.12)
    o+=a*.016*(1-smooth((np.hypot(y-YF,z-R)-.42)/.22)); o+=a*.018*(1-smooth((np.hypot(y-YR,z-R)-.42)/.26))
    d=smooth((y+.86)/.16)*(1-smooth((y-.80)/.16)); zr=LR(y); o+=d*(.013*np.exp(-((z-zr)/.055)**2)-.007*np.exp(-((z-.60)/.10)**2)); zc=CR(np.clip(y,-1.9,1.8)); o+=.005*smooth((y+1.35)/.3)*(1-smooth((y-1.55)/.2))*np.where(z>zc,np.clip(1-(z-zc)/.05,0,1),np.clip(1-(zc-z)/.16,0,1)**1.4)
    w=lerp(.215,.430,np.clip((y+1.84)/.86,0,1)); z=z+.011*(1-smooth((np.abs(x)-w)/.055))*smooth((y+1.86)/.16)*(1-smooth((y+1.02)/.12))*smooth((z-.80)/.05)      # the raised middle of the hood
    x=x+o*s; t=smooth((np.abs(x)-.0)/.02)*0+1; r=smooth((y-1.40)/.25); y=y+r*(.013*(1-smooth((z-.594)/.012)))*(1-smooth((np.abs(x)-.86)/.02)); q=smooth((y-1.40)/.25)*(1-smooth((z-.594)/.012))*smooth((np.abs(x)-.62)/.16)*.007; x=x+q
    return np.stack([x,y,z],1)
#          belt x, belt z, edge y, x, z, centre y, z
ST=[(.795,.947,-.655,.760,.985,-.838,1.000),(.798,.950,-.585,.722,1.075,-.755,1.098),(.801,.954,-.490,.684,1.190,-.655,1.230),(.802,.957,-.395,.648,1.290,-.545,1.345),(.802,.960,-.200,.622,1.340,-.340,1.410),(.802,.963,.150,.612,1.352,.090,1.430),(.799,.967,.520,.606,1.350,.480,1.431),(.788,.971,.860,.596,1.338,.840,1.421),(.764,.974,1.140,.576,1.316,1.160,1.398),(.722,.975,1.330,.548,1.285,1.410,1.356),(.686,.975,1.450,.545,1.185,1.555,1.236),(.644,.973,1.540,.545,1.075,1.665,1.098),(.600,.971,1.600,.555,.990,1.735,.992)]
G=House(ST,.050,.016)
WIN=bend([(-.10,.991),(-.482,.987),(-.440,1.056),(-.345,1.178),(-.268,1.262),(-.150,1.291),(.050,1.297),(.210,1.300),(.371,1.297),(.381,1.140),(.389,1.002),(-.10,.991)],.026)[:-1]      # door glass
WQ=bend([(.80,1.007),(.527,1.005),(.519,1.142),(.511,1.298),(.660,1.296),(.860,1.287),(.985,1.270),(1.065,1.130),(1.125,1.010),(.80,1.007)],.026)[:-1]                             # quarter glass
DO=Outline(np.concatenate([crom([(-.668,.945),(-.712,.860),(-.744,.740),(-.752,.60),(-.744,.42),(-.716,.312)],5),crom([(-.64,.284),(-.10,.277),(.340,.282),(.412,.310),(.442,.410),(.454,.60),(.455,.80),(.438,.945),(.433,1.02),(.425,1.14),(.417,1.280)],5),crom([(.397,1.318),(.21,1.324),(.05,1.321),(-.13,1.314),(-.265,1.286),(-.365,1.204),(-.470,1.074),(-.545,.986)],5)])); HINGE=V(.832,-.742,0); GAP=.0026
CK=crom([(0,-.712),(.32,-.700),(.52,-.670),(.665,-.605),(.728,-.48),(.745,-.15),(.745,.35),(.738,.75),(.700,1.00),(.600,1.125),(.34,1.160),(0,1.165)],6)
LONG=.175; WARP=lambda y:y+LONG*(smooth((np.asarray(y,float)-.58)/.22)-.5)
DH=hind.outline(DO); DI,DHI=hind.inner(DO,DH)
HEAD=View((.50,-.83,.26)); LC=(.640,.782); LA,LB=.139,.135                                     # head lamp: where it looks, its middle seen from the front, half width and height
F_=gates.fil
GR=F_([(-.10,.7165,.001),(.10,.7165,.60),(.404,.707,.165),(.564,.474,.080),(.494,.401,.064),(-.10,.401,.001)],14)                       # the grille, half of it seen from the front
LOW=F_([(-.10,.400,.001),(.484,.398,.006),(.483,.254,.006),(-.10,.250,.001)],8); DUC=F_([(.494,.360,.012),(.566,.356,.020),(.654,.264,.018),(.642,.244,.014),(.492,.246,.012)],10)
FOG=F_([(.598,.556,.050),(.742,.562,.046),(.772,.522,.040),(.764,.404,.052),(.644,.396,.062),(.590,.452,.052)],9); FC=(.660,.478)
SCO=F_([(-.10,-1.918,.001),(.122,-1.913,.030),(.160,-1.874,.020),(.132,-1.832,.030),(-.10,-1.828,.001)],14); SLOT=F_([(-.10,-1.895,.001),(.110,-1.892,.014),(.128,-1.873,.010),(.112,-1.853,.014),(-.10,-1.851,.001)],12)      # scoop in the hood, seen from above
CHEEK=View((.42,-.90,0)); VENT=View((.74,.67,0)); fil_=gates.fil; PX,PZ,PR=.535,.350,.060                    # exhaust pipe: its middle, and how wide the opening round it is
OPEN=.366; ACZ={YF:R+.018,YR:R}; ARC={YF:.450,YR:.434}
def body():
    m,S=shell(); L={'rows':S[:4].copy()}
    m.split(lambda P:P[:,2]-.592,m.where(lambda c:(c[:,1]>1.40)&(np.abs(c[:,2]-.592)<.05))); m.split(lambda P:P[:,2]-.606,m.where(lambda c:(c[:,1]>1.40)&(np.abs(c[:,2]-.606)<.05)))
    m.P=[p for p in push(m.arr())]; q0=Mesh(); q0.P=list(m.P); q0.F=[list(f) for f in m.F]; K=L['skin']=Skin3(q0)
    front=lambda c:c[:,1]<-1.60; rear=lambda c:c[:,1]>1.55; side=lambda c:c[:,0]>.60; inw=V(0,1,0); f2=lambda p,r=.018:Outline(bend(p,r) if r else p,(0,2))
    # ---- black arches, standing out a little, with rounded edges
    for y in (YF,YR):
        far=lambda P,y=y:np.hypot(P[:,1]-y,P[:,2]-ACZ[y])-ARC[y]; i=cut(m,far,lambda c:(c[:,0]>.55)&(np.hypot(c[:,1]-y,c[:,2]-R)<.54)); a,b=m.split(lambda P:far(P)+.010,i); i=list(a)+list(b); N=m.normals(i,1); used=sorted({v for f in i for v in m.F[f]}); n=np.array([N[v]*V(1,.6,.3) for v in used]); m.recess(i,lambda P:P+n*(.004+.009*np.clip(-far(P)/.010,0,1)[:,None]),'satin','satin'); arch(m,y,R,OPEN,.010,.05,'satin')
    # ---- head lamps: the glass follows the wing, the bright ring round it hides the edge
    c0=HEAD.flat(K.front(*LC))[:2]; L['hc']=c0; el=lambda s,n=72:Outline([(c0[0]+LA*s*math.cos(t),c0[1]+LB*s*math.sin(t)) for t in np.arange(n)/n*2*math.pi],(0,1)); hs=lambda s:(lambda o:lambda P:o(HEAD.flat(P)))(el(s)); hc=lambda c:(c[:,1]<-1.36)&(c[:,2]>.55)&(c[:,2]<.99)&(c[:,0]>.38)
    s=hs(1.0); ids=cut(m,s,hc,-.010); L['lampglass']=m.copy(ids,m='clear'); m.recess(ids,lambda P:P-HEAD.n*.055*np.clip((-(s(P)+.010))/.012,.12,1)[:,None],'gloss','gloss')
    # ---- grille, opening below it, ducts in the corners, hollows of the fog lamps, scoop
    g=Outline(GR,(0,2)); fr=lambda c:front(c)&(c[:,2]>.20)&(c[:,2]<.78)&(c[:,0]<.70); L['gl']=lambda P:g(P)+.012; pocket(m,L['gl'],fr,inw,.085,'gloss','shut',.006)
    L['low']=Outline(LOW,(0,2)); pocket(m,L['low'],fr,inw,.070,'satin','shut',.006); L['duc']=Outline(DUC,(0,2)); pocket(m,lambda P:L['duc'](P)+.004,fr,inw,.060,'satin','satin',.005)
    i,_=m.split(lambda P:P[:,0]-.4955,m.where(lambda c:front(c)&(c[:,2]>.20)&(c[:,2]<.43)&(c[:,0]<.62))); i,_=m.split(lambda P:P[:,2]-.402,i); m.paint([k for k in i if m.M[k]=='paint'],'satin')
    ch=CHEEK.outline([tuple(K.front(x,z)) for x,z in FOG],2,True); cc=lambda c:front(c)&(c[:,0]>.50)&(c[:,2]<.62)&(c[:,2]>.33); pocket(m,ch,cc,-CHEEK.n,.046,'paint','paint',.034,.02)
    def lines(cond,ax,vs):
        ids=m.where(cond)
        for v in vs: a_,b_=m.split(lambda P:P[:,ax]-v,ids); ids=a_+b_
    lines(lambda c:(c[:,1]<-1.80)&(c[:,1]>-1.95)&(c[:,2]>.78)&(c[:,0]>.06)&(c[:,0]<.18),0,np.linspace(.070,.166,13)); lines(lambda c:(c[:,1]<-1.80)&(c[:,1]>-1.94)&(c[:,2]>.78)&(c[:,0]<.18),1,np.linspace(-1.918,-1.826,12))
    sc=Outline(SCO,(0,1)); hd_=lambda c:(c[:,1]<-1.70)&(c[:,2]>.78)&(c[:,0]<.25); pocket(m,sc,hd_,V(0,0,-1),.0045,'paint','paint',.004); pocket(m,Outline(SLOT,(0,1)),hd_,V(0,.30,-.95),.034,'gloss','shut',.005)
    i=cut(m,lambda P:P[:,2]-np.interp(P[:,1],[-1.92,-1.80,-1.70],[.266,.302,.425]),lambda c:front(c)&(c[:,2]<.50)&(c[:,1]<-1.60)); m.paint([k for k in i if m.M[k]=='paint'],'satin')
    # ---- tail: lamps, handles, bed of the plate; black lower part
    gates.prep(m,L)
    d=L['skirt']=Outline([(-.10,.374),(.340,.374),*crom([(.372,.3755),(.399,.3870),(.426,.4120),(.459,.4430),(.496,.4620),(.535,.4680),(.574,.4620),(.609,.4420),(.638,.4120),(.668,.3790),(.708,.3600)],6),(.90,.345),(.95,.10),(-.10,.10)],(0,2)); low=lambda c:(c[:,1]>1.46)&(c[:,2]<.50); far=lambda P:np.hypot(P[:,0]-PX,P[:,2]-PZ); i=cut(m,d,low)
    for r_ in (PR+.004,.074,.083,.092,.100,.108,.116): a,b=m.split(lambda P:far(P)-r_,i); i=a+b
    m.recess(i,lambda P:P+V(0,-.010,0)+V(.10,1,0)*(.034*smooth((.119-far(P))/.022)*(1-.42*smooth((.088-far(P))/.020))*smooth((P[:,2]-.246)/.05))[:,None],'satin','satin'); a,_=m.split(lambda P:far(P)-PR,m.where(low)); L['pipehole']=[(np.array(m.P[x]),np.array(m.P[y])) for x,y in m.boundary(a)]; m.drop(a)
    lines(lambda c:(c[:,1]>1.55)&(np.hypot(c[:,0]-PX+.104,c[:,2]-.4660)<.05),0,np.linspace(PX-.133,PX-.075,8)); lines(lambda c:(c[:,1]>1.55)&(np.hypot(c[:,0]-PX+.104,c[:,2]-.4660)<.05),2,np.linspace(.4375,.4935,8)); ey=Curve([(PX-.104+.027*math.cos(t),.4660+.027*math.sin(t)) for t in np.linspace(0,2*math.pi,40)],(0,2)); groove(m,ey,lambda c:(c[:,1]>1.55)&(np.hypot(c[:,0]-PX+.104,c[:,2]-.4660)<.05),.0030,.005,d=(0,1,0))
    ve=L['vent']=VENT.outline([tuple(p) for p in [K.side(y,z) for y,z in fil_([(1.700,.536,.014),(1.742,.532,.014),(1.728,.384,.014),(1.690,.392,.014)],6)]],2,True); pocket(m,ve,lambda c:(c[:,1]>1.60)&(c[:,0]>.55)&(c[:,2]>.34)&(c[:,2]<.57),-VENT.n,.020,'satin','shut',.004)
    # ---- black lower edge between the wheels
    i=cut(m,lambda P:P[:,2]-(.262+.012*smooth((np.abs(P[:,1])-.5)/.4)),lambda c:side(c)&(np.abs(c[:,1])<.95)&(c[:,2]<.36)); m.recess(i,lambda P:P+V(-.008,0,0),'satin','satin')
    # ---- shut lines: one line round the nose from the grille to the wheels, sides of the bonnet, tail gate, rear bumper
    nose=lambda P:P[:,2]-(.600+.008*smooth((np.abs(P[:,0])-.5)/.3)); groove(m,nose,lambda c:front(c)&(c[:,0]>.46)&(g(c)>.001)&(np.hypot(c[:,1]-YF,c[:,2]-ACZ[YF])>ARC[YF])&(c[:,2]>.54)&(c[:,2]<.64),.0050,.009,d=(.5,-.85,0))
    fe=Curve(crom([(-1.010,.690),(-.945,.790),(-.880,.880),(-.832,.945),(-.815,1.02)],6),(1,2)); groove(m,fe,lambda c:side(c)&(c[:,1]>-1.03)&(c[:,1]<-.78)&(c[:,2]>.64)&(c[:,2]<.96)&(np.hypot(c[:,1]-YF,c[:,2]-ACZ[YF])>ARC[YF]),.0042,.008)
    bu=Curve([(1.560,.592),(1.640,.592),(1.70,.592)],(1,2)); groove(m,bu,lambda c:side(c)&(c[:,1]>1.44)&(c[:,2]>.55)&(c[:,2]<.64)&(c[:,1]<1.80)&(np.hypot(c[:,1]-YR,c[:,2]-R)>ARC[YR]),.0042,.008)
    # ---- body top under the glass; opening of the cabin
    s=m.where(lambda c:(c[:,2]>.86)&(c[:,1]>-.90)&(c[:,1]<1.80)&(c[:,0]<.84)); s,_=m.split(lambda P:P[:,0]-G.bx(np.clip(P[:,1],-.65,1.595))+.004,s); s,_=m.split(lambda P:-.860+.128*(np.abs(P[:,0])/.76)**2.5-P[:,1],s); s,_=m.split(lambda P:P[:,1]-1.738+.120*(np.abs(P[:,0])/.6)**2.5,s); m.paint(s,'satin')
    cko=Outline(whole([tuple(p) for p in CK],1),(0,1)); s=m.where(lambda c:(c[:,2]>.80)&(c[:,1]>-.86)&(c[:,1]<1.36)); hole,_=m.split(cko,s); m.drop(hole)
    # ---- glasshouse: black all round, only the roof is white
    Q=G.mesh(mat='gloss'); s,_=Q.split(lambda P:P[:,2]-(crest_z(P[:,1])-.004),[i for i,c in enumerate(Q.cen()) if c[2]<1.06 and c[0]>.52]); Q.drop(s); gl={}; L['panes']={}
    ys=np.linspace(-.345,1.29,40); rf=Outline(whole([(0,-.420),(.30,-.404),(.46,-.382),(.590,-.348)]+[(float(G.xe(a))+.013,a) for a in ys[1:-1]]+[(.530,1.318),(.36,1.365),(0,1.384)],2),(0,1)); c_=lambda c:(c[:,2]>1.18)&(c[:,1]>-.56)&(c[:,1]<1.44); i=cut(Q,rf,c_); Q.paint(i,'roof'); groove(Q,rf,lambda c:c_(c)&(c[:,1]<1.27),.0040,.004,d=(0,0,1))
    def pane(w,ax,cond,name,edgew=.013,mat='gloss',see='glass'):
        o=Outline(w,ax); i=cut(Q,lambda P:o(P)-edgew,cond); j,k=Q.split(o,i); Q.recess(k,lambda P:P+V(-.0010,0,-.0008),mat,mat); g=Q.copy(j,m=see); N=Q.normals(j,1); g.P=[p-n*.005 for p,n in zip(g.P,[N[a] for a in dict.fromkeys(a for f in j for a in Q.F[f])])]; Q.drop(j); gl[name]=g; L['panes'][name]=o; return o
    pane(WIN,(1,2),G.side,'door'); pane(hind.WR,(1,2),G.side,'hind'); pane(hind.WQ,(1,2),G.side,'quarter')
    ws=L['ws']=whole([(0,-.818),(.20,-.810),(.40,-.785),(.56,-.742),(.692,-.662),(.708,-.630),(.686,-.540),(.644,-.434),(.608,-.372),(.582,-.358),(.40,-.404),(.20,-.430),(0,-.438)]); pane(ws,(0,1),lambda c:(c[:,1]<-.28)&(c[:,2]>.9)&(c[:,0]<G.xe(c[:,1])+.02),'screen',.020)
    pane(gates.WG,(0,2),lambda c:(c[:,1]>1.26)&(c[:,2]>.985)&(c[:,2]<1.315)&(c[:,0]<.52),'back',.010)
    # ---- doors
    both=lambda P:np.minimum(DO(P),DH(P))
    def doors_(M,ids):
        ins,rest=M.split(lambda P:DO(P)+GAP,ids); strip,rest=M.split(lambda P:DO(P)-GAP,rest); i2,rest=M.split(lambda P:DH(P)+GAP,rest); s2,rest=M.split(lambda P:DH(P)-GAP,rest); o=(M.copy(ins),M.copy(i2),edge(M,ins,DO,-GAP),edge(M,i2,DH,-GAP),edge(M,rest,both,GAP)); [M.drop(k) for k in (ins,strip,i2,s2)]; return o
    door,back,L['door_rim'],L['hind_rim'],L['body_rim']=doors_(m,m.where(lambda c:(c[:,0]>.60)&(c[:,1]>-.86)&(c[:,1]<1.05)&(c[:,2]>.18)))
    a,b,e1,L['hind_house'],e2=doors_(Q,Q.where(lambda c:G.side(c)&(c[:,1]<1.05))); door.merge(a); back.merge(b); L['house_rims']=(e1,e2); L['hind']=back
    gates.cut_gates(m,Q,L,G); L['door']=door; L['panes_glass']=gl; m.merge(Q.clean()); return m,{},L
def lap(hw,r0=.236):
    """bright wheel: five pairs of slim spokes, dark cap in a bright ring"""
    q=Mesh(); tread(q,R,hw,r0,40); g='rimsilver'; q.merge(revolve([(r0-.002,hw-.012),(r0+.004,hw-.001),(r0-.002,hw+.004),(r0-.008,hw+.001),(r0-.011,hw-.012),(r0-.017,hw-.030),(r0-.024,hw-.050),(r0-.030,-hw+.02)],88,g))
    dish=lambda r:hw-.034+.024*smooth((r-.045)/.15)+.004*math.exp(-((r-.045)/.02)**2); pol=lambda r,a:(r*math.cos(a),r*math.sin(a)); H_=[]
    for k in range(5):
        c=k/5*2*math.pi+.35; arc=lambda r,a,b,n:[pol(r,c+t) for t in np.linspace(a,b,n)]; H_.append(bend([pol(.150,c-.345),*arc(.086,-.250,.250,5),*arc(.2095,.392,-.392,9),pol(.150,c-.345)],.012)[:-1]); c+=math.pi/5; H_.append(bend([pol(.160,c-.082),*arc(.112,-.040,.040,3),*arc(.2095,.128,-.128,5),pol(.160,c-.082)],.008)[:-1])
    holed(q,R,hw,r0-.013,dish,H_,g,.030,.0050,(9,20),200)
    for k in range(5):
        for s in (-1,1): a=k/5*2*math.pi+.35+math.pi/5+s*.148; q.merge(tube(np.array([(dish(r)-.0012,*pol(r,a+s*.02*(1-(r-.10)/.11))) for r in np.linspace(.098,.214,10)]),np.linspace(.0062,.0050,10),6,g,cap=False,sq=(.6,1)))
    q.merge(revolve([(.031,hw-.024),(.0335,hw-.019),(.0380,hw-.0185),(.0410,hw-.022),(.0420,hw-.040)],48,'chrome')); q.merge(revolve([(.0005,hw-.0205),(.0225,hw-.0205),(.0310,hw-.0225)],36,'gloss')); mint(q,(hw-.0205,0,0),(0,1,0),(0,0,1),.0170,'chrome',.0008,'gloss')
    for k in range(5): q.merge(revolve([(.0005,.011),(.0072,.011),(.0086,.0),(.0086,-.01)],6,'gunmetal').moved(lambda A:(A+V(hw-.034,0,.0560))@rx(k/5*2*math.pi+.35).T))
    brake(q,hw,r0,.166); return q
def band(q,P,N,w,h,mat,off=0,closed=False,n=12,flat=.55,ends=False):
    """bright strip lying on the bodywork along P (N: the way it faces there): w half as wide, h high, rounded"""
    P,N=np.array(P,float),np.array(N,float); T=(np.roll(P,-1,0)-np.roll(P,1,0)) if closed else np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N-=T*(N*T).sum(1)[:,None]; N/=np.linalg.norm(N,axis=1)[:,None]; B=np.cross(T,N); sg=lambda v:math.copysign(abs(v)**flat,v)
    g=grid(np.array([[p+b*w*sg(math.cos(a))+k*(off+h*sg(math.sin(a))) for a in np.arange(n)/n*2*math.pi] for p,b,k in zip(P,B,N)]),mat,closeu=True,closev=closed); f=g.F[n//4]; c=P[0]; m_=np.mean([g.P[i] for i in f],0); u=np.cross(g.P[f[1]]-g.P[f[0]],g.P[f[2]]-g.P[f[0]]); g=g if u@(m_-c-N[0]*off)>0 else g.flip()
    if ends and not closed: e=(len(P)-1)*n; g.F+=[list(range(n)),list(range(e,e+n)),list(range(n))[::-1],list(range(e,e+n))[::-1]]; g.M+=[mat]*4
    q.merge(g)
def lay(K,pts,look,soft=3):
    """places on the bodywork below a line, and the smoothed way it faces there"""
    P=np.array(pts,float); N=np.array([K.near(p)[1] for p in P]); N=np.where((N@np.array(look,float))[:,None]<0,-N,N)
    for _ in range(soft): N=np.array([N[max(0,i-1)]+N[i]+N[min(len(N)-1,i+1)] for i in range(len(N))]); N/=np.linalg.norm(N,axis=1)[:,None]
    return P,N
LEAF=[(0,0),(.10,.17),(.30,.30),(.44,.27),(.52,.33),(.66,.31),(.74,.35),(.86,.30),(1.0,.30),(.95,.17),(.90,.12),(.86,.02),(.74,-.03),(.66,-.10),(.50,-.13),(.40,-.19),(.20,-.14)]
def mint(q,o,u,v,s,mat='chrome',th=.004,vein='shut'):
    """two mint leaves side by side; o: middle, u and v: to the right and up on the car"""
    o=np.array(o,float); u=unit(u); v=np.array(v,float); v=unit(v-u*(v@u)); n=np.cross(u,v); M=np.stack([u,v,n],1)
    for k in (-1,1): q.merge(prism([(k*(.10+x)*s,y*s) for x,y in LEAF],(0,1,2),-.004,th,mat,.0008).moved(lambda A:A@M.T+o)); q.merge(tube(np.array([(k*(.10+x)*s,y*s,th) for x,y in crom([(.06,.02),(.40,.06),(.88,.22)],4)]),.012*s,4,vein,cap=False).moved(lambda A:A@M.T+o))
    q.merge(revolve([(.075*s,-.004),(.075*s,th),(.05*s,th+.0016),(.0005,th+.002)],24,mat,'z').moved(lambda A:A@M.T+o))
def trim(L):
    import cabin as C_; from controls import wiper; import tag
    K=L['skin']; q=Mesh(); one=Mesh(); d=L['door_parts']=Mesh(); h=L['hind_parts']=Mesh(); gl=L['panes_glass']; q.merge(L['lampglass'])
    fr=lambda x,z,o=0:K.front(x,z,o); re=lambda x,z,o=0:K.rear(x,z,o); hd=lambda P,o:K.snap(P,o); S_=G.skin()
    # ---- head lamp: bright ring on the outside, a wide white one inside it, one projector in a dark bowl
    c0=L['hc']; look=(.3,-1,.2)
    def eye(a,b,o): p=HEAD.a*(c0[0]+a*LA)+HEAD.b*(c0[1]+b*LB); h_=K.hit(p+HEAD.n*6,-HEAD.n); return h_[0]+HEAD.n*o
    t_=np.arange(96)/96*2*math.pi; ring_=lambda s,o:np.array([eye(s*math.cos(t),s*math.sin(t),o) for t in t_]); P,N=lay(K,ring_(.925,0),look); band(q,P,N,.0118,.0075,'chrome',-.001,True)
    sheet=lambda L_,mat:orient(grid(np.array([ring_(s,o) for s,o in L_]),mat,closeu=True),tuple(eye(0,0,-1)))
    q.merge(sheet(((.86,-.013),(.815,-.016)),'gloss')); q.merge(sheet(((.815,-.017),(.800,-.0095),(.750,-.0065),(.700,-.0060),(.650,-.0065),(.605,-.0095),(.590,-.018)),'led')); q.merge(sheet(((.590,-.018),(.560,-.024),(.555,-.030)),'gloss')); q.merge(sheet([(s,-.030-.016*(1-(s/.555)**2)) for s in np.linspace(.555,.02,8)],'lampbowl'))
    n_=unit(HEAD.n*V(.6,1,.3)); lamp(q,eye(0,0,-.026),n_,.0365,'projector','gloss',36); u_=unit(np.cross((0,0,1),n_)); v_=np.cross(n_,u_); q.merge(tube(np.array([eye(0,0,-.030)+(u_*math.cos(t)+v_*math.sin(t))*.0575 for t in np.linspace(0,2*math.pi,61)]),.0030,7,'chrome',cap=False))
    for s in (-1,1): q.merge(tube(np.array([eye(0,0,-.026)+(u_*math.cos(t)+v_*math.sin(t))*.0680 for t in np.linspace(-.45,.45,13)+(0 if s>0 else math.pi)]),.0032,6,'steel',sq=(1,.7)))
    # ---- grille: bright frame, honeycomb above, a bar, a black panel with the plate below
    ln=lambda p,k=3:[(x,z) for x,z in dense(p,k) if x>=-1e-9]; path=[(0,.7165)]+[(x,z) for x,z in dense(GR,14) if x>.012]+[(0,.401)]; ctr=np.array([0,0,.55]); inset=lambda pts,e:[tuple(p) for p in (lambda A:A-np.stack([np.gradient(A[:,1]),-np.gradient(A[:,0])],1)/np.maximum(1e-9,np.hypot(np.gradient(A[:,0]),np.gradient(A[:,1])))[:,None]*e)(np.array(pts,float))]
    p_=inset(path,-.012); g_=Outline(GR,(0,2)); p_=p_ if g_(np.array([[p_[len(p_)//2][0],0,p_[len(p_)//2][1]]]))[0]<0 else inset(path,.012); p_=[(max(0,a),b) for a,b in p_]; p_[0]=(0,p_[0][1]); p_[-1]=(0,p_[-1][1]); p_=C_.resample([(a,0,b) for a,b in p_],.0065)[:,[0,2]]; p_[0][0]=p_[-1][0]=0; P,N=lay(K,[fr(a,b) for a,b in p_],(0,-1,0),9); N[0][0]=N[-1][0]=0; P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4; band(q,P,N,.0125,.0115,'chrome',-.002)
    lim=lambda x,z:g_(np.array([[x,0,z]]))[0]+.022; far=lambda z:float(max(x for x in np.linspace(.2,.56,361) if lim(x,z)<0)); D=.020
    pl=orient(grid(np.array([[fr(x,z,-D) for x in np.linspace(0,.545,50)] for z in np.linspace(.443,.572,16)]),'gloss'),(0,0,.45)); _,o=pl.split(lambda P:g_(P)+.018,range(len(pl.F))); pl.drop(o); q.merge(pl.clean()); q.merge(tube(np.array([fr(x,.443,-D-.004) for x in np.linspace(0,far(.443)+.004,40)]),.0058,7,'gloss',cap=False))
    zb=lambda x:.577-.006*(x/.5)**2; xb=far(.571)+.006; P,N=lay(K,[fr(x,zb(x),-.010) for x in np.linspace(0,xb,44)],(0,-1,0)); N[0][0]=0; band(q,P,N,.0062,.0070,'chrome')
    def honey(q,x0,z0,z1,w,hh,ok,at,r,mat):
        for i_ in range(int((z1-z0)/hh)+1):
            z=z0+i_*hh; run=[]
            for i in range(int(.62/w*4)+2):
                x=x0+i*w/4; up=((i+2*(i_%2))//2)%2; p=(x,z+(hh*.42 if up else -hh*.42)); k=ok(*p)
                if k: run.append(at(*p))
                if (not k or i==int(.62/w*4)+1) and run:
                    if len(run)>1: q.merge(tube(np.array(run),r,5,mat,sq=(1.5,.9)))
                    run=[]
    honey(q,0,.592,.700,.060,.0165,lambda x,z:lim(x,z)<.006 and z>.584,lambda x,z:fr(x,z,-D-.004),.0040,'brick'); honey(q,0,.4315,.436,.030,.008,lambda x,z:lim(x,z)<.006,lambda x,z:fr(x,z,-D-.008),.0026,'brick')
    a=.352; up=unit(fr(a,.655)-fr(a,.605)); ri=unit(fr(a+.02,.63)-fr(a-.02,.63)); ri=unit(ri+up*.0); sl=unit(up+ri*.20); one.merge(C_.text('P',.062,'chrome',tuple(fr(a,.630,-D+.0115)),ri,sl,depth=.0030)); one.merge(C_.text('P',.058,'caliper',tuple(fr(a,.630,-D+.0150)),ri,sl,depth=.0014))
    # ---- below: slats, a thin bright line, bright frames round the ducts
    for z in (.384,.363,.342,.321,.300,.279): q.merge(tube(np.array([fr(x,z,-.026) for x in np.linspace(0,.483,34)]),.0078,7,'satin',cap=False,sq=(1.5,.62)))
    for x in np.linspace(.04,.44,11): q.merge(tube([fr(x,.392,-.038),fr(x,.266,-.038)],.0030,5,'satin'))
    P,N=lay(K,[fr(x,.3335+.004*(x/.48)**2,-.006) for x in np.linspace(0,.482,40)],(0,-1,0)); N[0][0]=0; band(q,P,N,.0040,.0050,'chrome')
    P,N=lay(K,[fr(x,z) for x,z in dense(DUC,4)[:-1]],look); band(q,P,N,.0070,.0070,'chrome',-.001,True); g=grid(np.array([[fr(lerp(.500,.640,t),z,-.012-.030*(1-t)) for t in np.linspace(0,1,8)] for z in np.linspace(.250,.350,6)]),'gloss'); g=orient(g,(0,0,.3)); _,o=g.split(lambda P:L['duc'](P)+.004,range(len(g.F))); g.drop(o); q.merge(g.clean()); P,N=lay(K,[fr(x,.302,-.012) for x in np.linspace(.500,.606,14)],look); band(q,P,N,.0070,.0050,'satin')
    # ---- fog lamps in their hollows
    c=fr(*FC,-.034); n=unit((.42,-.90,.02)); q.merge(revolve([(.058,-.030),(.058,.012),(.0545,.0185),(.0470,.0175),(.0440,.006)],48,'gloss','z').moved(lambda A:A@np.stack([unit(np.cross((0,0,1),n)),np.cross(n,unit(np.cross((0,0,1),n))),n],1).T+c)); reflector(q,c+n*.006,n,.0430,'projector','chrome',40); M_=np.stack([unit(np.cross((0,0,1),n)),np.cross(n,unit(np.cross((0,0,1),n))),n],1); q.merge(revolve([(.0440,.012),(.0400,.0165),(.0280,.0215),(.0140,.0240),(.0005,.0248)],40,'clear','z').moved(lambda A:A@M_.T+c))
    for a in np.linspace(-.72,.72,7): w_=.0425*math.sqrt(1-a*a); q.merge(tube(np.array([c+M_@V(a*.0425,t*w_,.0245-.0095*(a*a+(t*w_/.0425)**2)) for t in np.linspace(-1,1,7)]),.0006,4,'chrome',cap=False))
    # ---- hood: badge, net in the scoop, washer jets, bright line at the foot of the windshield
    p=K.front(0,.773); n=K.near(p)[1]; n=n if n[1]<0 else -n; mint(one,p,(1,0,0),np.cross(n,(1,0,0)),.050,'chrome',.004,'gloss'); so=Outline(SLOT,(0,1)); honey(q,0,-1.892,-1.852,.030,.0090,lambda x,y:so(np.array([[x,y,0]]))[0]<-.001,lambda x,y:V(x,y+.004,K.top(x,y)[2]-.013),.0017,'brick')
    for x,y in ((.215,-1.045),): p=K.top(x,y); q.merge(ell(tuple(p+V(0,0,.004)),(.0125,.0085,.0070),'gloss',18,10)); q.merge(box(p+V(0,.004,.0095),(.010,.004,.003),'shut',.001,1))
    P=[tuple(K.top(x,-.866+.128*(x/.76)**2.5)) for x in np.linspace(0,.700,26)]+[tuple(K.top(.745,-.742)),tuple(K.top(.775,-.708))]+[tuple(G.at(y,float(G.bz(y))+.012,.002)) for y in (-.655,-.628,-.605)]; P=C_.resample(crom(P,6),.010); foot=np.array(P); P,N=lay(K,[V(*p) for p in P],(.2,-.3,1),5); N[0][0]=0; band(q,P,N,.0060,.0065,'chrome',.0005,ends=True)
    j=foot[(foot[:,0]>.60)&(foot[:,1]<-.632)]; q.merge(orient(grid(np.array([[p+V(-.55,.65,.10)*d+V(0,0,h) for d,h in ((-.002,-.006),(.002,.001),(.022,.005),(.052,.008),(.088,.006))] for p in j]),'satin'),(0,0,-1)))
    # ---- splitter with upturned ends, skirts
    def lipp(p): e=smooth((p[0]-.60)/.18); return [(-.05,.222+.030*e),(.000,.222+.030*e),(.006,.214+.034*e),(.016+.010*e,.204+.050*e),(.028+.014*e,.200+.058*e),(.032+.014*e,.192+.056*e),(.022,.182+.030*e),(-.06,.178)]
    q.merge(lipsweep(L,lipp,'satin',-1.60))
    y=np.linspace(-.880,.880,60); sk=lambda y:float(K.side(y,.262)[0]); X=np.array([sk(max(-.80,min(.80,a))) for a in y]); e=np.minimum(smooth((y+.880)/.08),smooth((.880-y)/.08)); rows=[[(x-.030,a,.285),(x+.004,a,.282),(x+.018+.008*k,a,.262),(x+.022+.010*k,a,.215),(x+.012+.006*k,a,.180),(x-.060,a,.172)] for x,a,k in zip(X,y,e)]; g=grid(np.array(rows),'satin',closeu=True,flip=True); n=6; g.F+=[list(range(n)),[len(rows)*n-n+i for i in range(n)][::-1]]; g.M+=['satin']*2; q.merge(g)
    # ---- small round sensor in the front arch; bright side badge with the turn signal in it; red reflector behind the rear arch
    a=.80; p=K.side(YF-.408*math.cos(a),R+.408*math.sin(a),.0135); q.merge(revolve([(.0005,.0035),(.0085,.0035),(.0100,.0015),(.0105,-.004)],20,'gloss').moved(lambda A:A+p)); sb=F_([(-.895,.822,.008),(-.785,.826,.010),(-.773,.784,.012),(-.881,.774,.010)],7); P,N=lay(K,[K.side(y,z,.0045) for y,z in dense(sb+sb[:1],3)[:-1]],(1,0,0)); band(q,P,N,.0056,.0060,'chrome',0,True); so=Outline(sb,(1,2)); g=orient(grid(np.array([[K.side(y,z,.0050) for y in np.linspace(-.897,-.771,30)] for z in np.linspace(.772,.828,16)]),'steel'),(0,-.83,.8)); _,o=g.split(so,range(len(g.F))); g.drop(o); g=g.clean(); i,_=g.split(lambda P:P[:,2]-.7875-(P[:,1]+.834)*.06,range(len(g.F))); g.paint(i,'amber'); q.merge(g); p=K.side(-.834,.806,.0050); u=unit(K.side(-.80,.806)-K.side(-.87,.806)); mint(q,p,u,(0,0,1),.0215,'gloss',.0012,'chrome')
    for z in np.linspace(.402,.522,9): q.merge(tube(np.array([K.side(y,z-.002,-.006) for y in np.linspace(float(np.interp(z,[.39,.53],[1.691,1.701])),float(np.interp(z,[.39,.53],[1.727,1.741])),6)]),.0044,6,'satin',sq=(1.4,.7)))
    # ---- black door handle, white mirror on a black foot
    for D_,y0,z0 in ((h,.850,.846),(d,.332,.838)):
      c=np.array([K.side(y0+.066*math.cos(a),z0+.024*math.sin(a),.0012) for a in np.arange(26)/26*2*math.pi]) ; D_.add(c,[list(range(26))],'shut'); hp=np.array([K.side(y_,z0+.003,.017) for y_ in np.linspace(y0-.076,y0+.076,14)]); sh=np.sin(np.linspace(.12,math.pi-.12,14))**.5; hp[:,0]-=.017*(1-sh); D_.merge(tube(hp,.004+.0100*sh,10,'gloss',sq=(1,.8)))
    M0=V(.872,-.330,1.034); cap=ell((0,0,0),(.142,.092,.076),'roof',40,26,2.5).moved(lambda A:np.stack([A[:,0]*(1-.10*A[:,1]/.07),np.where(A[:,1]>.036,.036+(A[:,1]-.036)*.10,A[:,1])-.10*A[:,0],A[:,2]],1)+M0)
    i,_=cap.split(lambda P:P[:,2]-M0[2]+.034,range(len(cap.F))); cap.paint(i,'gloss'); d.merge(cap); mg=lambda a,b,o,n=72:np.array([M0+V(x_,o-.10*x_,z_) for x_,z_ in ((a*math.copysign(abs(math.cos(t))**.8,math.cos(t)),b*math.copysign(abs(math.sin(t))**.8,math.sin(t))) for t in -np.arange(n)/n*2*math.pi)]); d.add(mg(.1165,.0595,.0440),[list(range(72))],'mirror'); e_=mg(.1180,.0610,.0420); d.merge(tube(np.vstack([e_,e_[:1]]),.0042,8,'gloss',cap=False)); d.merge(tube([(.770,-.505,.880),(.808,-.478,.905),(.842,-.440,.930),(.862,-.405,.956),(.874,-.365,.984)],[.034,.036,.038,.036,.032],16,'gloss',sq=(1.0,.75)))
    # ---- lines under the side windows
    d.merge(tube(np.array([G.at(y_,float(G.bz(y_))+.014,.003) for y_ in np.linspace(-.560,.446,34)]),.0066,8,'chrome',sq=(.9,1.2))); h.merge(tube(np.array([G.at(y_,float(G.bz(y_))+.014,.003) for y_ in np.linspace(.460,.956,26)]),.0066,8,'chrome',sq=(.9,1.2))); gates.trim(L,q,one,G)
    tag.put(one,lambda x,z:fr(x,z,-D),.4985,.262,'tag_f',.004,.014)
    # ---- lower part at the back: a round pipe on each side in its own opening, the silencer across the car between them
    q.merge(prism([(0,.262),(.36,.262),(.42,.285),(.44,.345),(0,.345)],(0,2,1),1.46,1.700,'satin',.010)); yy=float(re(PX,PZ)[1])+.030
    q.merge(revolve([(.0005,-.30),(.074,-.30),(.086,-.28),(.090,-.02),(.090,.40)],30,'gunmetal').moved(lambda A:np.stack([.30-A[:,0],1.560+A[:,1]*1.1,.285+A[:,2]*.72],1)).flip()); [q.merge(revolve([(.0912,-.004),(.0930,0),(.0912,.004)],30,'steel').moved(lambda A:np.stack([x_-A[:,0],1.560+A[:,1]*1.1,.285+A[:,2]*.72],1)).flip()) for x_ in (.10,.26,.42,.54)]
    e=L['pipehole']; out=V(PX,0,PZ)
    for a,b in e:
        if max(abs(math.hypot(p[0]-PX,p[2]-PZ)-PR) for p in (a,b))>2e-3: continue
        c_,d_=[V(PX+(p[0]-PX)*.985,p[1]-.120,PZ+(p[2]-PZ)*.985) for p in (a,b)]; c1,d1=[V(PX+(p[0]-PX)*.965,p[1]-.006,PZ+(p[2]-PZ)*.965) for p in (a,b)]; gates.quad(q,a,b,d1,c1,'satin'); gates.quad(q,c1,d1,d_,c_,'shut')
    q.merge(revolve([(.0005,0),(PR,0)],30,'shut','y').moved(lambda A:A+V(PX,yy-.125,PZ))); q.merge(revolve([(.0420,-.115),(.0420,-.004),(.0432,.0015),(.0458,.0035),(.0484,.0015),(.0494,-.005),(.0494,-.115)],56,'chrome','y').moved(lambda A:A+V(PX,yy,PZ))); q.merge(revolve([(.0418,-.010),(.0412,-.050),(.0400,-.112),(.0005,-.112)],40,'shut','y').moved(lambda A:A+V(PX,yy,PZ)).flip())
    # ---- white wing over the rear window with a black lip and the high brake lamp; small aerial; rear wiper
    xs=np.linspace(0,.548,26); rows=[]
    for x in xs:
        e=(x/.548); y1=1.500-.115*e**2.6; y0=1.200; z0=float(S_.top(min(x,.540),y0)[2])+.0015; ze=float(1.349-.036*e**2.2); zt=lambda t:lerp(z0,ze,t)+.014*math.sin(math.pi*t)*(1-.4*e); rows.append([V(x,lerp(y0,y1,t),zt(t)) for t in np.linspace(0,1,9)]+[V(x,y1+.003,ze-.006*(1-.5*e**4)),V(x,y1-.002,ze-.016*(1-.6*e**4)),V(x,lerp(y0,y1,.72),ze-.024),V(x,1.392-.03*e,float(S_.top(min(x,.535),1.392-.03*e)[2])-.003)])
    g=grid(np.array(rows),'roof'); w_=len(rows[0])-1
    for i in range(len(g.F)): g.M[i]='roof' if i%w_<8 else 'gloss'
    g=orient(g,(0,1.35,1.30),4); g.F.append([len(rows)*(w_+1)-w_-1+i for i in range(w_+1)]); g.M.append('gloss'); g.F.append(g.F[-1][::-1]); g.M.append('gloss'); q.merge(g)
    y_=lambda x:1.500-.115*(x/.548)**2.6+.0040; one.merge(orient(grid(np.array([[(x,y_(abs(x)),1.349-.036*(abs(x)/.548)**2.2+h) for x in np.linspace(-.150,.150,25)] for h in (-.0055,-.0105,-.0150)]),'red'),(0,1.1,1.35)))
    a=np.array([(1.020,-.004),(1.040,.022),(1.085,.050),(1.115,.056),(1.132,.048),(1.142,.018),(1.146,-.006)])-V(.06,0); one.merge(prism([(y,float(S_.top(0,y)[2])+z) for y,z in a],(1,2,0),-.013,.013,'gloss',.006))
    # ---- glass, wipers
    glass=Mesh(); [glass.merge(gl[k]) for k in ('screen','quarter')]
    for a,b_ in (((.08,-.812),(.620,-.700)),((-.47,-.765),(.04,-.814))):
        p=np.array([(lerp(a[0],b_[0],s),lerp(a[1],b_[1],s)-.010-.012*math.sin(math.pi*s),0) for s in np.linspace(0,1,9)]); p[:,2]=[max(K.top(abs(x_),y_)[2],S_.top(abs(x_),y_)[2])+.014 for x_,y_,_ in p]; wiper('wiper_1' if a[0]>0 else 'wiper_2',p+V(0,0,.004),(0,.80,.60),1.55)
    # ---- floor, wheel wells
    q.merge(box((.30,-.05,.205),(.60,3.2,.02),'liner',.004)); q.merge(box((.62,0,.196),(.40,1.60,.02),'liner',.004)); [well(q,y_,R,.374,.50,.850) for y_ in (YF,YR)]
    return q,one,glass
def build(part='all'):
    from scene import obj,controls; scene.WARP=WARP
    m,parts,L=body()
    if part=='shell': O=[obj('body',m.clean(),True),obj('door_L',L['door'],loc=tuple(HINGE)),obj('hind_L',L['hind'],loc=tuple(hind.HINGE))]; g=Mesh(); [g.merge(x) for x in L['panes_glass'].values()]; return O+[obj('windscreen',g,True)]
    q,one,glass=trim(L); O=[obj('body',m.clean(),True),obj('trim',q,True),obj('extra',one),obj('windscreen',glass,True)]
    if part=='all':
        import cabin3; O+=cabin3.hatch(sys.modules[__name__],L,obj); print('HOLD',L['hold'])
    else:
        dd=Mesh(); [dd.merge(L[k]) for k in ('door','door_parts')]; dd.merge(L['panes_glass']['door']); hh=Mesh(); [hh.merge(x) for x in (L['hind'],L['hind_parts'],L['panes_glass']['hind'])]; O+=[obj('hind_R',hh.mirrored(),loc=tuple(hind.HINGE*V(-1,1,1))),obj('hind_L',hh,loc=tuple(hind.HINGE))]; O.append(obj('door_R',dd.mirrored(),loc=tuple(HINGE*V(-1,1,1)))); O.append(obj('door_L',dd,loc=tuple(HINGE)))
    a,b=gates.doors(L,G,mint); O+=[obj('gate_L',a,loc=tuple(gates.HB)),obj('gate_R',b,loc=tuple(gates.HB*V(-1,1,1)))]
    for n,x,y in (('wheel_FL',.752,YF),('wheel_FR',-.752,YF),('wheel_RL',.754,YR),('wheel_RR',-.754,YR)):
        w=lap(.108); w=w if x>0 else w.mirrored(); O.append(obj(n,w.moved(lambda A:A+V(x,y,R)),angle=35,loc=(x,y,R))); c=caliper(.166,mat='caliper'); c=c if x>0 else c.mirrored(); O.append(obj('caliper_'+n[-2:],c.moved(lambda A:A+V(x,y,R)),loc=(x,y,R)))
    return O+controls()
def swing(o,s,a): o.rotation_euler.z=-s*a
import scene; scene.MATS.update({'roof':((.345,.330,.305),.50,.30,1,1,0),'rimsilver':((.56,.565,.575),.85,.26,.6,1,0),'brick':((.085,.086,.090),.55,.26,.8,1,0),'caliper':((.52,.012,.010),0,.30,1,1,0),'tailglow':((.52,.006,.008),0,.16,1,1,.10),'redlens2':((.16,.004,.006),0,.14,1,1,0),'reflex':((.42,.010,.010),0,.25,.6,1,0),'wire':((.30,.27,.24),0,.6,0,1,0),'red2':((.42,.02,.02),0,.8,0,1,0),'white':((.90,.90,.88),0,.50,0,1,0)}); scene.MATS['paint']=((.066,.0080,.0135),.45,.27,1,1,0); scene.TAGS.update(tag_f='tag-hatch-f.jpg',tag_b='tag-hatch-b.jpg'); scene.MATS['alloy']=((.62,.625,.64),1,.24,0,1,0)
VIEWS={'thorn':((1.5,3.2,1.35),(.60,1.60,.98),170),'topc':((.9,3.0,1.10),(.36,1.42,1.31),200),'p8':((1.95,4.05,1.62),(.02,1.55,.86),62),'p8b':((.01,4.4,1.05),(0,1.7,.80),62),'cargo':((-.75,3.3,1.55),(-.12,1.45,.80),46),'gin':((-.2,.3,1.15),(0,1.7,1.0),24),'glamp':((.75,3.0,1.05),(.44,1.80,.80),80),'gin2':((-.35,.55,1.30),(-1.02,1.95,.95),42),'gin3':((-.55,1.0,1.30),(.30,1.70,.80),26),'mini':((.050,.360,1.215),(.020,-.40,.915),17.5),'mstack':((.02,.16,1.16),(0,-.33,.80),30),'mwheel':((.355,.52,1.22),(.355,-.10,.90),30),'mcons':((.30,.42,1.20),(0,-.02,.58),24),'mseat':((-.10,-.30,1.25),(.36,.34,.72),22),'mpass':((-.05,.05,1.12),(-.52,-.40,.90),34),'photo':((-3.55,-5.55,1.02),(-.02,-.10,.66),62),'nose4':((-1.55,-5.3,1.02),(-.10,-1.75,.60),78),'eye':((1.35,-3.6,.95),(.62,-1.75,.78),105),'fog':((1.15,-3.7,.60),(.62,-1.85,.45),105),'scoop':((-.35,-3.2,1.65),(0,-1.80,.84),70),'sbadge':((2.4,-1.7,1.05),(.86,-.85,.75),70),'sided':((9,.02,1.05),(0,.02,.70),76),'rdoor':((3.2,2.9,1.45),(.80,.75,.72),46),'jamb':((2.6,-.55,1.25),(.70,.60,.75),40),'hcard':((-.35,.35,1.25),(.75,.75,.70),24),'jambf':((2.5,-1.6,1.15),(.78,.45,.80),52),'fcr':((-1.9,-4.2,.75),(-.40,-1.7,.48),80),'afoot':((1.75,-1.75,1.30),(.735,-.70,.985),150),'pipe':((1.55,4.1,.62),(.50,1.80,.36),130),'tailp':((-1.35,4.0,.95),(-.05,1.80,.42),62),'photob':((2.9,5.4,1.15),(.05,.35,.66),60),'lampc':((1.5,-3.6,.95),(.60,-1.85,.70),90),'tailc':((1.5,3.9,1.05),(.40,1.7,.72),62),'tl':((1.7,3.6,.95),(.62,1.72,.80),130),'gr':((-.9,-4.4,.62),(-.10,-1.98,.50),92),'mir':((2.6,-2.6,1.25),(.84,-.36,1.0),110),'wing':((1.6,3.6,1.75),(.30,1.35,1.30),80),'under':((1.6,3.4,.35),(.30,1.7,.38),70),'whl':((3.0,-2.0,.50),(.8,-1.2475,.32),75)}
