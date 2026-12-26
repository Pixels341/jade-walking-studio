import sys
"""Yellow two-door fastback of today: long bonnet with two creases, six-cornered grille, three slanted light bars a side, black roof, black tail panel with three upright lamps a side.
Car frame: x to the driver's left, y backwards, z up (metres)."""
from kit2 import *; from parts import ell
AX=1.36; R=.343; YF,YR=-AX,AX
H=V(.375,.215,.455); WC=V(.375,-.048,.842); WT=math.radians(23)
wide=pch([-2.2,-1.9,-1.36,-.95,-.5,0,.5,.95,1.36,1.8,2.2,2.46],[.845,.886,.912,.906,.902,.902,.906,.918,.930,.904,.826,.792])
crest_z=pch([-2.2,-2.0,-1.7,-1.36,-1.0,-.7,-.2,.4,.8,1.15,1.5,1.9,2.2,2.46],[.775,.822,.876,.915,.937,.947,.956,.968,.985,1.014,1.044,1.062,1.060,1.054])
mid_z=pch([-2.2,-2.0,-1.7,-1.36,-1.05,-.8,-.4,.3,1.0,1.5,1.8,2.1,2.46],[.800,.846,.902,.948,.986,1.002,.99,.98,1.03,1.108,1.106,1.088,1.070])
sill=pch([-2.2,-1.2,-1.0,1.0,1.2,2.46],[.215,.205,.200,.200,.215,.290])
crest_x=lambda y:wide(y)-pch([-2.2,-1.5,-.9,0,.7,1.2,1.7,2.2,2.46],[.135,.112,.088,.082,.092,.132,.146,.092,.080])(y)
def top(x,y): c=crest_z(y); m=mid_z(y); t=np.clip(np.abs(x)/np.maximum(.3,crest_x(y)),0,1); return c+(m-c)*(1-t**2.5)
F6=(.90,.74,.54,.32,.13,0)
def side_col(y):
    w=float(wide(y)); zc=float(crest_z(y)); xc=float(crest_x(y)); zb=float(sill(y)); P=[V(a,y,b) for a,b in ((w-.092,zb),(w-.042,zb+.030),(w-.016,.375),(w-.002,.525),(w,.680),(w-.010-.034*smooth((y-1.0)/.45),zc-.145),(lerp(w-.020,xc,.42+.20*smooth((y-1.0)/.45)),zc-.054),(xc+.006,zc-.002))]
    return P+[V(xc*f,y,float(top(xc*f,y))) for f in F6]
FZ=[.205,.290,.385,.480,.575,.668,.742,.788]; FY=[-2.145,-2.178,-2.200,-2.206,-2.214,-2.224,-2.212,-2.140]; FB=[.15,.15,.155,.16,.17,.175,.18,.18]
RZ=[.270,.360,.470,.585,.700,.800,.930,1.070]; RY=[2.330,2.410,2.452,2.464,2.468,2.440,2.394,2.412]; RB=[.090,.088,.084,.080,.078,.076,.074,.088]; RX=.765
#          the back seen from the side: lip, black panel, ledge under it, sloping in to the plate, shelf, black lower part
BZ=[.270,.360,.470,.560,.598,.612,.634,.652,.668,.700,.745,.790,.800,.810,.822,.838,.850,.930,1.044,1.058,1.076]; BYY=[2.340,2.412,2.446,2.468,2.474,2.472,2.456,2.428,2.410,2.419,2.434,2.449,2.457,2.459,2.454,2.436,2.420,2.400,2.386,2.404,2.414]
CREASE=(.598,.612,.660,.795,.812,.846,1.050)
def back(z): z=np.clip(z,.27,1.076); return np.interp(z,BZ,BYY)-np.interp(z,np.linspace(.27,1.07,60),pch(RZ,RY)(np.linspace(.27,1.07,60)))
def end_col(x,front):
    z,yc,bow=(FZ,FY,FB) if front else (RZ,RY,RB); k=abs(x)/(.74 if front else RX); s=1 if front else -1; P=[V(x*((1 if i<5 else 1-.008*(i-4)) if front else (1,1,1,1,1,1,.985,.925)[i]),yc[i]+s*bow[i]*k**(2.3 if front else 2.9),z[i]+((.002 if front else -.010)*k**2 if i>5 else 0)) for i in range(8)]
    ys=({0:-1.78,.28:-1.76,.54:-1.70,.74:-1.60} if front else {0:2.12,.29:2.11,.56:2.07,RX:2.00})[x]; E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(ys-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def corner_col(front):
    if front: xs=[.800,.846,.864,.872,.874,.864,.840,.796]; ys=[-1.885,-1.918,-1.928,-1.928,-1.918,-1.896,-1.862,-1.810]; z=[.205,.290,.385,.480,.570,.655,.730,.788]; sp=-1.50
    else: xs=[.780,.812,.824,.828,.826,.818,.800,.742]; ys=[2.080,2.180,2.220,2.236,2.238,2.226,2.200,2.170]; z=[.270,.360,.470,.585,.700,.800,.930,1.050]; sp=1.86
    P=[V(a,b,c) for a,b,c in zip(xs,ys,z)]; E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(sp-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def shell():
    cols=[end_col(x,True) for x in (0,.28,.54,.74)]+[corner_col(True)]+[side_col(y) for y in (-1.66,-1.36,-1.05,-.70,-.32,.06,.44,.80,1.08,1.36,1.62,1.88)]+[corner_col(False)]+[end_col(x,False) for x in (RX,.56,.29,0)]
    return net(cols)
HX=pch([-2.15,-1.7,-1.3,-.88],[.262,.312,.372,.440])        # the two creases of the bonnet, wider apart towards the windscreen
def dome(x,y): a=np.abs(x); h=HX(y); w=smooth((y+1.98)/.22); return w*(.027*smooth((h+.018-a)/.030)+.014*np.exp(-((a-h-.19)/.06)**2)*smooth((y+1.9)/.3)-.006*np.exp(-((a-h-.06)/.05)**2))
CR=pch([-1.95,-1.0,0,.6,1.1,1.6,2.1],[.735,.792,.822,.846,.900,.918,.905]); CA=pch([-1.9,-1.4,-.6,.2,.6,1.1,1.7,2.1],[.000,.006,.013,.012,.011,.010,.007,.002]); LR=lambda y:.445+.060*y
EDGE=pch([.24,.34,.44,.54,.64,.72,.80],[.600,.535,.556,.590,.612,.572,.530])      # the raised middle of the nose, round the grille and the lower intake
def push(A):
    x,y,z=A.T; nose=(1-smooth((y+1.86)/.12))*(1-smooth((z-.755)/.045)); f=smooth((EDGE(np.clip(z,.24,.80))+.010-x)/.066); y=y-nose*(.022*f-.010*np.exp(-((x-EDGE(np.clip(z,.24,.80))-.10)/.09)**2)*smooth((z-.44)/.06)*(1-smooth((z-.62)/.05))); s=smooth((x-.58)/.12); o=np.zeros(len(A)); a=smooth((z-.22)/.12)
    o+=a*.044*(1-smooth((np.hypot(y-YF,z-R)-.37)/.23)); o+=a*.042*(1-smooth((np.hypot(y-YR,z-R)-.37)/.29))
    d=smooth((y+.95)/.14)*(1-smooth((y-.86)/.14)); zr=LR(y); o+=d*.019*np.where(z>zr,np.clip(1-(z-zr)/.13,0,1)**1.6,np.clip(1-(zr-z)/.040,0,1)); zc=CR(y); o+=CA(np.clip(y,-1.9,2.1))*np.where(z>zc,np.clip(1-(z-zc)/.055,0,1),np.clip(1-(zc-z)/.20,0,1)**1.4)
    x=x+o*s; a=np.abs(x); up=smooth((z-.70)/.05); z=z+up*dome(x,y)*(1-smooth((y+.93)/.05))
    z=z+smooth((z-1.0)/.05)*smooth((y-2.20)/.18)*.010*(1-smooth((a-.62)/.10)); b=back(z); r=smooth((y-2.10)/.16)*(1-smooth((y-2.10)*-10)); u=smooth((a-.700)/.075)      # u: 0 on the back, 1 on the side of the car
    out=np.maximum(b,0); inn=np.minimum(b,0)*(1-smooth((a-.728)/.034)); shelf=np.exp(-((np.maximum(0,z-.602))/.030)**2)*smooth((z-.36)/.10)*.012*smooth((y-1.80)/.30)*u; y=y+r*(out*(1-u)+inn); x=x+shelf; return np.stack([x,y,z],1)
#          belt x, belt z, edge y, x, z, centre y, z
ST=[(.762,.945,-.770,.738,.985,-.915,.994),(.778,.950,-.620,.702,1.085,-.765,1.102),(.788,.956,-.420,.660,1.200,-.555,1.226),(.795,.961,-.180,.618,1.296,-.300,1.332),(.800,.967,.060,.596,1.328,-.010,1.368),(.804,.976,.340,.588,1.328,.310,1.381),(.808,.990,.660,.586,1.294,.670,1.355),(.808,1.010,1.000,.592,1.226,1.040,1.299),(.800,1.030,1.300,.602,1.150,1.360,1.216),(.786,1.046,1.560,.624,1.088,1.640,1.134),(.766,1.052,1.720,.648,1.064,1.800,1.100)]
G=House(ST,.050,.018)
WIN=crom([(-.565,.978),(-.525,1.022),(-.380,1.118),(-.220,1.204),(-.060,1.258),(.080,1.276),(.300,1.278),(.436,1.270),(.458,1.256),(.470,1.150),(.482,1.012),(.466,.994),(.20,.986),(-.30,.975)],4,True)      # door glass
WQ=crom([(.574,1.012),(.560,1.130),(.552,1.240),(.568,1.258),(.680,1.238),(.800,1.194),(.900,1.138),(.968,1.084),(.964,1.060),(.900,1.044),(.740,1.026),(.592,1.000)],4,True)               # quarter glass, ending in a point
BP=[(.440,.985),(.590,.994),(.576,1.10),(.566,1.262),(.545,1.272),(.440,1.284)]
DO=Outline(np.concatenate([crom([(-.744,.958),(-.752,.80),(-.750,.60),(-.738,.42),(-.712,.300)],5),crom([(-.64,.270),(-.10,.262),(.520,.266),(.598,.296),(.632,.400),(.645,.60),(.645,.80),(.622,.930),(.560,1.010),(.532,1.120),(.518,1.262)],5),crom([(.498,1.292),(.28,1.301),(.06,1.297),(-.10,1.268),(-.26,1.205),(-.42,1.120),(-.58,1.012),(-.665,.966)],5)])); HINGE=V(.862,-.744,0); GAP=.0026
CK=crom([(0,-.780),(.32,-.768),(.56,-.728),(.692,-.655),(.742,-.52),(.756,-.15),(.758,.35),(.755,.80),(.735,1.06),(.655,1.160),(.34,1.185),(0,1.188)],6)
HEAD=View((.52,-.80,.16)); CHEEK=View((.42,-.90,0)); PIPE=(.602,2.338,.424)
HEADP=[('f',.690,.664),('f',.595,.660),('f',.566,.676),('f',.540,.726),('f',.560,.744),('f',.680,.762),('f',.790,.776),('s',-1.700,.786),('s',-1.690,.772),('s',-1.790,.726),('f',.830,.690)]
GRILL=[(-.02,.757),(.400,.757),(.438,.746),(.524,.656),(.530,.636),(.506,.588),(.484,.576),(-.02,.570)]
MOUTH=[(-.02,.474),(.452,.474),(.480,.460),(.432,.374),(.404,.360),(-.02,.360)]
CHK=[(.588,.470),(.606,.482),(.772,.488),(.792,.478),(.842,.392),(.830,.376),(.585,.370),(.566,.384)]
TP=[(-.02,1.048),(.200,1.047),(.400,1.043),(.560,1.032),(.668,1.018),(.731,.972),(.753,.908),(.747,.864),(.706,.846),(-.02,.846)]
def body():
    m,S=shell(); L={'rows':S[:4].copy()}
    m.split(lambda P:P[:,2]-LR(P[:,1]),m.where(lambda c:(c[:,0]>.62)&(np.abs(c[:,1])<1.05)&(np.abs(c[:,2]-.445)<.12))); m.split(lambda P:P[:,2]-CR(np.clip(P[:,1],-1.9,2.1)),m.where(lambda c:(c[:,0]>.62)&(c[:,1]>-1.5)&(c[:,1]<1.95)&(np.abs(c[:,2]-CR(np.clip(c[:,1],-1.9,2.1)))<.07)))
    for k in (-.030,-.012,-.002,.008,.018,.034,.048,.060): m.split(lambda P:np.abs(P[:,0])-HX(P[:,1])-k,m.where(lambda c:(c[:,2]>.68)&(c[:,1]<-.85)&(np.abs(c[:,0]-HX(c[:,1]))<.09)))
    for k in (-.060,-.046,-.032,-.018,-.004,.010): m.split(lambda P:P[:,0]-EDGE(np.clip(P[:,2],.24,.80))-k,m.where(lambda c:(c[:,1]<-1.70)&(c[:,2]<.80)&(np.abs(c[:,0]-EDGE(np.clip(c[:,2],.24,.80)))<.10)))
    for k in (.728,.745,.762): m.split(lambda P:np.abs(P[:,0])-k,m.where(lambda c:(c[:,1]>2.10)&(np.abs(c[:,0]-k)<.05)&(c[:,2]>.62)&(c[:,2]<.86)))
    for k in CREASE: m.split(lambda P:P[:,2]-k,m.where(lambda c:(c[:,1]>1.95)&(np.abs(c[:,2]-k)<.06)))
    m.P=[p for p in push(m.arr())]; q0=Mesh(); q0.P=list(m.P); q0.F=[list(f) for f in m.F]; K=L['skin']=Skin3(q0)
    for y in (YF,YR): arch(m,y,R,.384,.009,.05)
    front=lambda c:c[:,1]<-1.76; rear=lambda c:c[:,1]>2.02; side=lambda c:c[:,0]>.60; inw=V(0,1,0); f2=lambda p,r=.018:Outline(bend(p,r) if r else p,(0,2)); at=lambda p:tuple(K.front(p[1],p[2])) if p[0]=='f' else tuple(K.side(p[1],p[2]))
    # ---- head lamps: slim, running back into the wings
    L['hp']=hp=[at(p) for p in HEADP]; hs=L['hs']=HEAD.outline(bend(hp+[hp[0]],.016)[:-1],sharp=True); ids=cut(m,hs,lambda c:(c[:,1]<-1.62)&(c[:,2]>.62)&(c[:,2]<.83)&(c[:,0]>.46)); L['lampglass']=m.copy(ids,m='clear'); m.recess(ids,lambda P:P-HEAD.n*.062*np.clip((-hs(P))/.020,.15,1)[:,None],'gloss','gloss')
    # ---- grille and lower intake
    g=L['grill']=f2(GRILL,.012); fr=lambda c:front(c)&(c[:,2]>.50)&(c[:,2]<.80)&(c[:,0]<.60); rim(m,g,fr,0,.009,.004,'gloss'); pocket(m,g,fr,inw,.062,'gloss','shut',.006); g=L['mouth']=f2(MOUTH,.014); lo=lambda c:front(c)&(c[:,2]<.54)&(c[:,2]>.30)&(c[:,0]<.55); pocket(m,g,lo,inw,.070,'satin','shut',.010)
    ch=CHEEK.outline([tuple(K.front(x,z)) for x,z in CHK],2,False); L['cheek']=ch; cc=lambda c:front(c)&(c[:,0]>.50)&(c[:,2]<.56)&(c[:,2]>.30); pocket(m,ch,cc,-CHEEK.n,.050,'satin','satin',.014)
    # ---- tail panel, recess for the plate, black lower part
    p=L['tail']=Outline(bend(TP,.030),(0,2)); rc=lambda c:rear(c)&(c[:,2]>.80)&(c[:,2]<1.075)&(c[:,0]<.82)&(c[:,1]>2.14); rim(m,p,rc,0,.006,-.002,'gloss'); pocket(m,p,rc,-inw,.030,'gloss','gloss',.010,.15)
    p=f2([(-.02,.792),(.196,.792),(.226,.784),(.352,.666),(.175,.666),(.166,.620),(-.02,.620)],.012); i=cut(m,p,lambda c:rear(c)&(c[:,2]>.58)&(c[:,2]<.83)&(c[:,0]<.40)); m.recess(i,lambda P:np.stack([P[:,0],np.minimum(P[:,1],2.4045-.074*(np.abs(P[:,0])/RX)**2.9-.060*(P[:,2]-.67)),P[:,2]],1),'paint','paint')       # upright bed of the plate, cut into the ledge
    d=L['skirt']=f2([(-.02,.566),(.590,.566),(.660,.552),(.700,.516),(.752,.404),(.822,.366),(.860,.330),(.93,.10),(-.02,.10)],.034); i=cut(m,d,lambda c:(c[:,1]>1.74)&(c[:,2]<.62)); m.recess(i,lambda P:P+V(0,-.012,0),'satin','satin'); rim(m,d,lambda c:(c[:,0]>.742)&(c[:,1]>1.92)&(c[:,2]<.44)&(c[:,2]>.30),-.030,-.003,.013,'gloss')
    a_=np.arange(28)/28*2*math.pi; o=Outline([(PIPE[0]+.0475*math.cos(t),PIPE[2]+.0475*math.sin(t)) for t in a_],(0,2)); pocket(m,o,lambda c:rear(c)&(np.hypot(c[:,0]-PIPE[0],c[:,2]-PIPE[2])<.10),-inw,.10,'shut','shut',.004)
    # ---- shut lines: bonnet, boot, bumpers, black panel
    bn=Curve(crom([(0,-2.148),(.24,-2.136),(.420,-2.098),(.545,-2.034),(.655,-1.915),(.726,-1.740),(.752,-1.50),(.762,-1.20),(.768,-.90)],6)); groove(m,bn,lambda c:(c[:,2]>.745)&(c[:,1]<-.88)&(c[:,0]<.80),d=(0,0,1)); lid=Curve(crom([(.638,2.44),(.640,2.25),(.636,2.02),(.624,1.86),(.590,1.790)],6)); groove(m,lid,lambda c:(c[:,2]>1.00)&(c[:,1]>1.79)&(c[:,0]<.78),d=(0,0,1))
    ld=Curve([(.638,1.010),(.638,1.10)],(0,2)); groove(m,ld,lambda c:rear(c)&(c[:,2]>1.022)&(c[:,2]<1.12)&(c[:,0]<.70)&(c[:,1]>2.30),.0032,.007,d=(0,1,0))
    bu=Curve(crom([(1.640,.700),(1.76,.712),(1.90,.730),(2.03,.768),(2.13,.850),(2.19,.892),(2.27,.900),(2.36,.900)],6),(1,2)); groove(m,bu,lambda c:side(c)&(c[:,1]>1.66)&(c[:,1]<2.35)&(c[:,2]>.66)&(c[:,2]<.93)&(c[:,0]>.742)); bu=Curve([(-1.715,.600),(-1.745,.690),(-1.748,.745)],(1,2)); groove(m,bu,lambda c:side(c)&(c[:,1]>-1.80)&(c[:,1]<-1.69)&(c[:,2]>.60)&(c[:,2]<.742))
    for s0,s1 in ((-1.560,-1.270),):                          # slim outlets beside the creases
        A=[(HX(y_)+.0440+.012*smooth((y_-s0)/(s1-s0)),y_) for y_ in np.linspace(s0,s1,9)]; B=[(HX(y_)+.0520+.040*smooth((y_-s0)/(s1-s0)),y_) for y_ in np.linspace(s1,s0,9)]; o=Outline(A+B[:-1],(0,1)); pocket(m,o,lambda c:(c[:,2]>.75)&(c[:,1]<s1+.05)&(c[:,1]>s0-.05)&(c[:,0]>.2)&(c[:,0]<.55),V(0,0,-1),.016,'gloss','shut',.004)
    # ---- body top under the glass; opening of the cabin
    s=m.where(lambda c:(c[:,2]>.86)&(c[:,1]>-.92)&(c[:,1]<1.83)&(c[:,0]<.84)); s,_=m.split(lambda P:P[:,0]-G.bx(np.clip(P[:,1],-.77,1.72))+.004,s); s,_=m.split(lambda P:-.908+.140*(np.abs(P[:,0])/.72)**2.5-P[:,1],s); s,_=m.split(lambda P:P[:,1]-1.752+.08*(np.abs(P[:,0])/.6)**2.5,s); m.paint(s,'satin')
    cko=Outline(whole([tuple(p) for p in CK],1),(0,1)); s=m.where(lambda c:(c[:,2]>.80)&(c[:,1]>-.90)&(c[:,1]<1.34)); hole,_=m.split(cko,s); m.drop(hole)
    # ---- glasshouse
    Q=G.mesh(); s,_=Q.split(lambda P:P[:,2]-(crest_z(P[:,1])-.004),[i for i,c in enumerate(Q.cen()) if c[2]<1.12 and c[0]>.62]); Q.drop(s); gl={}; L['panes']={}
    b=Outline(BP); i=cut(Q,b,G.side); Q.paint(i,'gloss')
    def pane(w,ax,cond,name,edgew=.014,mat='gloss',see='glass'):
        o=Outline(w,ax); i=cut(Q,lambda P:o(P)-edgew,cond); j,k=Q.split(o,i); Q.recess(k,lambda P:P+V(-.0010,0,-.0008),mat,mat); g=Q.copy(j,m=see); N=Q.normals(j,1); g.P=[p-n*.005 for p,n in zip(g.P,[N[a] for a in dict.fromkeys(a for f in j for a in Q.F[f])])]; Q.drop(j); gl[name]=g; L['panes'][name]=o; return o
    pane(WIN,(1,2),G.side,'door'); pane(WQ,(1,2),G.side,'quarter',see='tglass')
    ws=L['ws']=whole([(0,-.893),(.20,-.885),(.38,-.863),(.54,-.825),(.668,-.757),(.676,-.726),(.638,-.540),(.592,-.320),(.552,-.170),(.528,-.150),(.38,-.176),(.20,-.196),(0,-.202)]); pane(ws,(0,1),lambda c:(c[:,1]<-.05)&(c[:,2]>.9)&(c[:,0]<G.xe(c[:,1])+.02),'screen',.022)
    rw=L['rwo']=whole([(0,.930),(.20,.922),(.38,.898),(.505,.864),(.538,.868),(.550,.930),(.546,1.150),(.533,1.350),(.521,1.520),(.503,1.554),(.38,1.590),(.20,1.612),(0,1.620)]); pane(rw,(0,1),lambda c:(c[:,1]>.78)&(c[:,2]>.9)&(c[:,0]<G.xe(c[:,1])+.02),'back',.024,see='tglass')
    # ---- black roof between the rails
    rf=Outline(whole([(0,-.150),(.38,-.126),(.520,-.096),(.545,-.070),(.532,.200),(.530,.550),(.528,.760),(.516,.796),(.484,.816),(.38,.846),(.20,.872),(0,.882)]),(0,1)); c_=lambda c:(c[:,1]>-.30)&(c[:,1]<1.05)&(c[:,2]>1.2)&(c[:,0]<G.xe(c[:,1])+.01); i=cut(Q,rf,c_); Q.paint(i,'gloss'); groove(Q,rf,c_,.0050,.005,d=(0,0,1))
    # ---- doors
    s=m.where(lambda c:(c[:,0]>.62)&(c[:,1]>-.90)&(c[:,1]<.82)&(c[:,2]>.18)); ins,rest=m.split(lambda P:DO(P)+GAP,s); strip,rest=m.split(lambda P:DO(P)-GAP,rest); door=m.copy(ins); L['door_rim']=edge(m,ins,DO,-GAP); L['body_rim']=edge(m,rest,DO,GAP); m.drop(ins); m.drop(strip)
    s=Q.where(lambda c:G.side(c)&(c[:,1]<.80)); ins,rest=Q.split(lambda P:DO(P)+GAP,s); strip,rest=Q.split(lambda P:DO(P)-GAP,rest); door.merge(Q.copy(ins)); L['house_rims']=(edge(Q,ins,DO,-GAP),edge(Q,rest,DO,GAP)); Q.drop(ins); Q.drop(strip)
    L['door']=door; L['panes_glass']=gl; m.merge(Q.clean()); return m,{},L
def forked(hw,r0=.248):
    """black wheel: ten thin spokes that fork towards the rim"""
    q=Mesh(); tread(q,R,hw,r0); g='gunmetal'; q.merge(revolve([(r0-.002,hw-.012),(r0+.004,hw-.001),(r0-.002,hw+.004),(r0-.008,hw+.001),(r0-.011,hw-.012),(r0-.018,hw-.034),(r0-.026,hw-.052),(r0-.032,-hw+.02)],88,g))
    def spoke(c0,c1,r1,r2,w0,w1,f0,f1,turn):
        P=[]
        for t in np.linspace(0,1,9): r=lerp(r1,r2,t); w=lerp(w0,w1,t)+.0035*smooth((t-.80)/.20); c=lerp(c0,c1,t); f=lerp(f0,f1,t**1.7)-.005*math.sin(math.pi*t); d=.020; P.append([(f-d,c-w*.9,r),(f-d*.3,c-w,r),(f-.0022,c-w*.72,r),(f,c-w*.30,r),(f,c+w*.30,r),(f-.0022,c+w*.72,r),(f-d*.3,c+w,r),(f-d,c+w*.9,r)])
        q.merge(grid(np.array(P),g,closeu=True,flip=True).moved(lambda A:A@rx(turn).T))
    for k in range(10):
        a=k/10*2*math.pi; mid=.128; spoke(0,0,.040,mid,.0105,.0085,hw-.036,hw-.026,a)
        for s in (-1,1): spoke(s*.0045,s*.0375,mid-.012,r0-.010,.0058,.0046,hw-.027,hw-.010,a)
    q.merge(revolve([(.0005,hw-.016),(.026,hw-.016),(.031,hw-.020),(.033,hw-.030),(.060,hw-.034),(.068,hw-.042),(.070,hw-.085)],48,g)); q.merge(revolve([(.0005,hw-.0140),(.0235,hw-.0140),(.0255,hw-.0165)],36,'gloss')); q.merge(revolve([(.0225,hw-.0140),(.0215,hw-.0126),(.0195,hw-.0138)],36,'chrome'))
    for k in range(5): q.merge(revolve([(.0005,.013),(.0078,.013),(.0092,.0),(.0092,-.01)],6,'chrome').moved(lambda A:(A+V(hw-.036,0,.0475))@rx(k/5*2*math.pi+.314).T))
    brake(q,hw,r0,.178); return q
BIRD=[(-1.0,.05),(-.89,.13),(-.76,.19),(-.62,.17),(-.48,.17),(-.32,.42),(-.08,.68),(.28,.88),(.20,.67),(.33,.64),(.17,.46),(.27,.41),(.06,.22),(.24,.13),(.50,.11),(.78,.19),(1.0,.17),(.81,.06),(1.0,-.06),(.70,-.06),(.40,-.11),(.10,-.25),(-.22,-.29),(-.52,-.21),(-.74,-.08),(-.88,.0)]    # a small finch in flight
def bird(q,on,s,mat='chrome',th=.004):
    """on(a, b, out): place on the car"""
    P=[(a*s,b*s) for a,b in BIRD]; k=len(P); A=[np.array(on(a,b,-.004)) for a,b in P]+[np.array(on(a,b,th)) for a,b in P]; F=[[i,(i+1)%k,k+(i+1)%k,k+i] for i in range(k)]+[[k+i for i in range(k)]]; g=Mesh(); g.add(A,F,mat); f=np.array([g.P[a] for a in g.F[-1]]); n=sum(np.cross(f[i],f[(i+1)%k]) for i in range(k)); out=np.array(on(0,0,1))-np.array(on(0,0,0)); g.F[-1]=g.F[-1] if n@out>0 else g.F[-1][::-1]; w=g.F[3]; c=np.mean([g.P[a] for a in w],0); n=np.cross(np.array(g.P[w[1]])-g.P[w[0]],np.array(g.P[w[2]])-g.P[w[0]]); e=np.array(P[4])-np.array(P[3]); o2=np.array(on(e[1]*1.0,-e[0]*1.0,0))-np.array(on(0,0,0)); o2=-o2 if sum(P[i][0]*P[(i+1)%k][1]-P[(i+1)%k][0]*P[i][1] for i in range(k))<0 else o2
    if n@o2<0: g.F[:k]=[a[::-1] for a in g.F[:k]]
    q.merge(g)
def trim(L):
    import cabin as C_; from controls import wiper; import tag
    K=L['skin']; q=Mesh(); one=Mesh(); d=L['door_parts']=Mesh(); gl=L['panes_glass']; q.merge(L['lampglass'])
    fr=lambda x,z,o=0:K.front(x,z,o); re=lambda x,z,o=0:K.rear(x,z,o); hd=lambda P,o:K.snap(P,o); put=lambda p,o:K.snap([p],o)[0]
    # ---- head lamp: three slanted bars, projector, amber end
    zt=lambda x:.738+.115*(x-.555); zb=lambda x:.664+.02*(x-.6)
    for i in range(3):
        x=.590+.0390*i; a=np.array([fr(lerp(x-.016,x+.014,t),lerp(zt(x)-.008,zb(x)+.012,t)) for t in np.linspace(0,1,7)]); q.merge(tube(hd(a,-.010),[.0066,.0098,.0104,.0104,.0104,.0098,.0066],10,'led',sq=(.62,1.25))); q.merge(tube(hd(a,-.026),.0150,8,'satin',sq=(.5,1.25)))
    F=V(.34,-.94,.02); c=put(tuple(fr(.742,.716)),-.030); lamp(q,c,F,.0285,'projector','gloss'); q.merge(revolve([(.0400,-.012),(.0420,.004),(.0440,.002),(.0440,-.014)],36,'chrome','z').moved(lambda A:A@np.stack([unit(np.cross((0,0,1),F)),np.cross(unit(F),unit(np.cross((0,0,1),F))),unit(F)],1).T+c))
    lo_=[tuple(fr(.800,.692)),tuple(fr(.834,.706)),tuple(K.side(-1.800,.738)),tuple(K.side(-1.725,.768))]; up_=[tuple(fr(.796,.762)),tuple(fr(.830,.770)),tuple(K.side(-1.800,.774)),tuple(K.side(-1.725,.779))]; P=np.array([[lerp(np.array(a),np.array(b),v) for a,b in zip(crom(lo_,4),crom(up_,4))] for v in np.linspace(.08,.92,6)]); g=np.array([hd(r,-.013) for r in P]); q.merge(__import__('trim3').orient(grid(g,'amber'),(0,-1.0,.7)))
    for v in (.2,.4,.6,.8): q.merge(tube(np.array([lerp(g[0][i],g[-1][i],v)+HEAD.n*.0012 for i in range(g.shape[1])]),.0009,4,'chrome',cap=False))
    q.merge(tube(hd(np.array([fr(x,zb(x)+.006) for x in np.linspace(.600,.800,12)]),-.014),.0040,6,'chrome',sq=(1,.6)))
    # ---- grille: honeycomb, upright blade at each end, finch
    lim=L['grill']; w=.052; hh=.0156
    for r in range(13):
        z=.574+r*hh; run=[]
        for i in range(72):
            x=i*w/4; up=((i+2*(r%2))//2)%2; p=(x,z+(hh*.42 if up else -hh*.42)); ok=lim(np.array([[p[0],0,p[1]]]))[0]<-.003 and p[0]<.436+.40*max(0,.70-p[1])
            if ok: run.append(fr(p[0],p[1],-.040))
            if (not ok or i==71) and run:
                if len(run)>1: q.merge(tube(np.array(run),.0028,5,'gloss',sq=(1.6,.9)))
                run=[]
    e=[(.418,.752),(.440,.700),(.470,.640),(.476,.610),(.462,.578)]; A=[fr(a,b,-.044) for a,b in crom(e,5)]; B=[fr(a-.004,b,-.004) for a,b in crom(e,5)]; fin(q,list(zip(A,B)),'bumper',.010); q.merge(tube(np.array([fr(a+.004,b,-.007) for a,b in crom(e,5)]),.0085,8,'bumper',sq=(1,1.6)))
    bird(one,lambda a,b,o:V(a,fr(abs(a),.652+b,-.034+o)[1],.652+b),.088,'chrome',.010)
    # ---- lower intake: flat bars; lamp pockets with a clear strip over a round fog lamp
    lim=L['mouth']
    for z in (.382,.404,.426,.448):
        xs=[x for x in np.linspace(0,.50,40) if lim(np.array([[x,0,z]]))[0]<-.004]; q.merge(tube(np.array([fr(x,z,-.036) for x in xs]),.0044,6,'gloss',sq=(1.9,.8)))
    for x in (0,.150,.300): q.merge(tube(np.array([fr(x,z,-.048) for z in np.linspace(.366,.468,6)]),.0050,6,'satin'))
    T=[fr(x,z) for x,z in crom([(.598,.468),(.690,.476),(.786,.474)],6)]; T2=[fr(x,z) for x,z in crom([(.594,.448),(.690,.455),(.797,.452)],6)]; g=grid(np.array([hd([lerp(a,b,v) for a,b in zip(T2,T)],-.004) for v in np.linspace(0,1,5)]),'chrome'); q.merge(__import__('trim3').orient(g,(0,-1.2,.46))); g=g.moved(lambda A:A+CHEEK.n*.006); g.M=['clear']*len(g.M); q.merge(g)
    for x in np.linspace(.606,.788,12): q.merge(tube(hd([fr(x,.4535),fr(x,.4705)],-.0015),.0012,4,'steel',cap=False))
    lamp(q,put(tuple(fr(.712,.412)),-.034),V(.22,-.97,0),.0265,'projector','gloss'); q.merge(tube(hd([fr(x,.392-.004*(x-.6)) for x in np.linspace(.590,.832,14)],-.028),.0050,6,'gloss',sq=(1.6,.8)))
    # ---- black splitter, side skirts
    def lipp(p): e=smooth((p[0]-.60)/.20); return [(-.05,.246),(.002,.246),(.012,.232),(.030+.012*e,.206+.010*e),(.058+.012*e,.190+.022*e),(.066+.012*e,.176+.022*e),(.052,.160+.012*e),(-.06,.160)]
    q.merge(lipsweep(L,lipp,'satin',-1.735))
    y=np.linspace(-.950,.945,62); sk=lambda y:float(K.side(y,.270)[0]); X=np.array([sk(max(-.88,min(.88,a))) for a in y]); e=np.minimum(smooth((y+.950)/.09),smooth((.945-y)/.09)); rows=[[(x-.030,a,.262),(x+.008,a,.258),(x+.034+.012*k,a,.226-.004*k),(x+.040+.012*k,a,.192),(x+.026,a,.170),(x-.060,a,.170)] for x,a,k in zip(X,y,e)]; g=grid(np.array(rows),'satin',closeu=True,flip=True); n=6; g.F+=[list(range(n)),[len(rows)*n-n+i for i in range(n)][::-1]]; g.M+=['satin']*2; q.merge(g)
    # ---- badge on the wing, handle, mirror, belt moulding
    patch(q,lambda y,z,o:K.side(y,z,o),-.932,-.838,.667,.713,'gloss',.0012,.0012,9,6)
    for s in (1,-1): c=V(*K.side(-.885,.690,.0040))*V(s,1,1); one.merge(C_.text('V8',.034,'chrome',tuple(c),(0,s,0),(0,0,1),depth=.0022))
    y0,z0=.455,.862; c=np.array([K.side(y0+.068*math.cos(a),z0+.026*math.sin(a),.0012) for a in np.arange(26)/26*2*math.pi]); d.add(c,[list(range(26))],'shut'); hp=np.array([K.side(y_,z0+.004,.017) for y_ in np.linspace(y0-.078,y0+.078,14)]); sh=np.sin(np.linspace(.12,math.pi-.12,14))**.5; hp[:,0]-=.017*(1-sh); d.merge(tube(hp,.004+.0100*sh,10,'paint',sq=(1,.8)))
    M0=V(.946,-.455,1.026); d.merge(ell((0,0,0),(.108,.072,.062),'paint',36,22,2.7).moved(lambda A:np.stack([A[:,0]*(1-.12*A[:,1]/.07),np.where(A[:,1]>.026,.026+(A[:,1]-.026)*.12,A[:,1])-.10*A[:,0],A[:,2]*(1+.14*A[:,0]/.1)+.07*A[:,0]],1)+M0)); d.merge(ell((0,0,0),(.092,.005,.049),'mirror',30,8,3.0).moved(lambda A:np.stack([A[:,0],A[:,1]+.0345-.10*A[:,0],A[:,2]*(1+.10*A[:,0]/.1)+.07*A[:,0]],1)+M0))
    d.merge(tube([(.800,-.505,.946),(.836,-.495,.958),(.868,-.482,.976),(.900,-.468,.994)],[.050,.046,.040,.036],14,'gloss',sq=(.42,1.3))); d.merge(tube(np.array([M0+V(.050+.052*t,-.066+.020*t*t,-.016+.006*t) for t in np.linspace(-1,1,7)]),.0042,6,'amber'))
    d.merge(tube(np.array([G.at(y_,float(G.bz(y_))+.018,.003) for y_ in np.linspace(-.590,.545,34)]),.0060,6,'gloss',sq=(.8,1.2))); q.merge(tube(np.array([G.at(y_,float(G.bz(y_))+.024+.018*smooth((y_-.80)/.15),.003) for y_ in np.linspace(.570,.930,18)]),.0056,6,'gloss',sq=(.8,1.2)))
    # ---- little hump of the aerial, high brake lamp in its black lid
    S_=G.skin(); tp=lambda x,y,o=0:V(x,y,S_.top(abs(x),y)[2]+o); one.merge(ell((0,.820,float(tp(0,.820)[2])+.004),(.034,.062,.017),'paint',28,14,2.2))
    a=np.linspace(-1,1,27); eye=lambda u,v,w,h,o:tp(w*u,.930-.016*abs(u)**2.6+o,0)+V(0,.012*(1-v),(.0135*(1-u**4)+.001)*v*h-.004*(1-v)); orient=__import__('trim3').orient       # stands up a little at the top of the window, so it is seen from behind
    for w,v0,v1,h,o,m_ in ((.250,0,1,.95,0,'gloss'),(.188,.18,.80,.95,.0035,'red')): one.merge(orient(grid(np.array([[eye(u*w/.25,v,.25,h,o) for v in np.linspace(v0,v1,6)] for u in a]),m_),(0,1,.4)))
    one.merge(orient(grid(np.array([[tp(.25*u,.880+.05*t-.016*abs(u)**2.6,0)*(1,1,0)+V(0,0,lerp(tp(.25*u,.880)[2]+.0005,eye(u,1,.25,.95,0)[2],t)) for t in np.linspace(0,1,5)] for u in a]),'gloss'),(0,.1,1)))
    # ---- tail: three upright lamps a side, seams of the black panel, lettering
    wide_=lambda x,z,o:V(x,re(min(abs(x),.752),z)[1]+o,z); orient=__import__('trim3').orient
    for n,(a,b,h1) in enumerate(((.450,.514,1.018),(.548,.622,1.011),(.648,.722,.997))):
        h0=.860; w=b-a; H_=h1-h0; far=lambda v:b-w*.40*np.clip((v-.62)/.38,0,1)**2.4-w*.30*np.clip((.13-v)/.13,0,1)**2.2; near=lambda v:a+w*.315+w*.045*np.clip((v-.86)/.14,0,1); hi=lambda s:H_*(1-.050*s)      # near: the fold; far: the rounded outer edge
        lens=lambda s0,s1,o,d: np.array([[wide_(lerp(near(v),far(v),s),h0+v*hi(s),o+d*math.sin(math.pi*min(1,max(0,s)))**.7*(1-(2*v-1)**8)) for s in np.linspace(s0,s1,9)] for v in np.linspace(0,1,22)])
        q.merge(orient(grid(lens(0,.30,-.011,.010),'tailglow'),(0,1,0))); q.merge(orient(grid(lens(.30,.70,-.011,.010),'seq'+'abc'[n]),(0,1,0))); q.merge(orient(grid(lens(.70,1,-.011,.010),'tailglow'),(0,1,0)))
        f=np.array([[wide_(lerp(a,near(v)-w*.055,s),h0+v*(H_-.004+.012*s*(1-s)),-.008-.006*s) for s in (0,.5,1)] for v in np.linspace(0,1,16)]); q.merge(orient(grid(f,'tailglow'),(0,1,0)))       # flat strip beside the fold
        g=np.array([[wide_(near(v)-w*.055*(1-s),h0+v*H_,-.013-.003*math.sin(math.pi*s)) for s in (0,.5,1)] for v in np.linspace(0,1,16)]); q.merge(orient(grid(g,'shut'),(0,1,0)))
        e=[wide_(a,h0+v*(H_-.004),-.009) for v in np.linspace(0,1,10)]+[wide_(lerp(near(1),far(1),s),h0+hi(s),-.011) for s in np.linspace(0,1,8)]+[wide_(far(v),h0+v*hi(1),-.011) for v in np.linspace(.97,0,18)]+[wide_(lerp(far(0),a,s),h0,-.011) for s in np.linspace(.1,1,8)]; c=np.mean(e,0); q.merge(orient(grid(np.array([e,[p+V(0,-.022,0) for p in e]]),'redlens2'),(0,1,0)))
        q.merge(tube(np.array([c+(p-c)*V(1.075,1,1.030)+V(0,-.010,0) for p in e]),.0030,6,'gloss',cap=False))
    for x,z0,z1,m_ in ((.412,.850,1.040,'shut'),(.424,.850,1.038,'shut'),(.418,.850,1.039,'gunmetal')): q.merge(tube(np.array([wide_(x,z,-.0285) for z in np.linspace(z0,z1,9)]),.0019,5,m_,cap=False,sq=(1,.6)))
    for z,m_ in ((.977,'shut'),(.984,'gunmetal'),(.991,'shut'),(.866,'shut')): q.merge(tube(np.array([wide_(x,z,-.0285) for x in np.linspace(0,.410,14)]),.0022,5,m_,cap=False,sq=(1,.7)))
    # wide bright letters in the middle: G F, for Goldfinch
    y_=float(re(0,.931)[1])-.0290; a,b=y_-.004,y_+.0075; k=lambda P:one.merge(prism([(.0835-u,.9125+v) for u,v in P],(0,2,1),a,b,'badge',.0012))
    k([(.006,0),(.076,0),(.076,.0225),(.036,.0225),(.036,.0150),(.0620,.0150),(.0620,.0090),(.0150,.0090),(.0150,.0280),(.076,.0280),(.076,.0370),(.0070,.0370),(0,.0300),(0,.0070)]); k([(.0800,.0280),(.0980,.0280),(.0980,0),(.1130,0),(.1130,.0135),(.1400,.0135),(.1400,.0205),(.1130,.0205),(.1130,.0290),(.1670,.0290),(.1670,.0370),(.0800,.0370)])
    # ---- plate, lower part: band in the car's colour, reversing lamp, reflectors, blades
    bed=lambda x,z,o=0:V(x,2.4045-.074*(abs(x)/RX)**2.9-.060*(z-.67)+o,z); tag.put(one,bed,.7025,.305,'tag_b',.004,.008,True); q.merge(box((.076,2.417,.7855),(.158,.026,.010),'gloss',.002)); [q.merge(box((.070,2.417,.7800),(.034,.012,.003),'clear',.001)) for _ in (0,)]; tag.put(one,fr,.494,.284,'tag_f',.002,.05)
    band=[re(x,z,.000) for x,z in bend([(.520,.345),(.456,.468),(.408,.511),(.196,.516),(.150,.478),(.112,.4385),(.092,.4335),(0,.4335)],.030)]; band[-1][0]=0; q.merge(tube(np.array(band),.0078,8,'paint',sq=(1,1)))
    rev=lambda x,z,o:re(lerp(.016,.092+.50*(z-.446),x),z,o); patch(q,rev,0,1,.447,.484,'reverse',-.005,.004,9,6,True); [q.merge(tube(np.array([rev(x,z,.0002) for z in (.449,.465,.482)]),.0010,4,'chrome',cap=False)) for x in np.linspace(.04,.96,13)]
    wedge=lambda x,t,o:re(x,lerp(.5265-.006*(x-.478)/.187+.0,.5370-.014*(x-.478)/.187,t),o); patch(q,wedge,.478,.665,0,1,'reflex',-.009,.004,12,4,True)
    for x,z in ((.2715,.5865),(.680,.5760)):                 # round parking sensors, painted over
        n=unit(np.array(re(x+.004,z))-np.array(re(x-.004,z))); n=unit(np.cross(np.array(re(x,z+.004))-np.array(re(x,z-.004)),n)); n=n if n[1]>0 else -n; c=np.array(re(x,z)); r_=unit(np.cross((0,0,1),n)); M_=np.stack([r_,np.cross(n,r_),n],1); q.merge(revolve([(.0005,.0012),(.0082,.0010),(.0086,.0002),(.0087,-.002)],26,'paint','z').moved(lambda A:A@M_.T+c)); q.merge(revolve([(.0086,.0004),(.0098,.0004),(.0100,-.002)],26,'shut','z').moved(lambda A:A@M_.T+c))
    for a in (.2755,.2905): q.merge(tube(np.array([re(a,z,-.0065) for z in np.linspace(.484,.330,7)]),.0026,6,'paint'))
    for a,m_,w_ in ((.283,'satin',.014),(.120,'satin',.010),(.400,'satin',.010)): fin(q,[(V(a,2.08,.330),V(a,2.10,.214)),(V(a,2.26,.360),V(a,2.27,.226)),(V(a,re(a,.400)[1]-.006,.486),V(a,re(a,.330)[1]-.004,.262))],m_,w_)
    q.merge(prism([(0,.232),(.52,.240),(.60,.275),(.62,.345),(0,.345)],(0,2,1),2.02,2.25,'satin',.006)); patch(q,lambda y,z,o:K.side(y+.10*(z-.548),z,o),2.150,2.206,.531,.566,'reflex',.002,.003,6,5); patch(q,lambda y,z,o:K.side(y,z,o),-1.838,-1.790,.560,.590,'marker',.002,.003,6,5)
    a,yy,zz=PIPE; q.merge(revolve([(.034,-.02),(.0385,-.02),(.0390,.050),(.0412,.055),(.0436,.049),(.0436,-.28)],40,'chrome','y').moved(lambda A:A+V(a,yy,zz))); q.merge(revolve([(.0005,0),(.0395,0)],34,'shut','y').moved(lambda A:A+V(a,yy-.030,zz)).flip())
    # ---- glass, wipers
    glass=Mesh(); [glass.merge(gl[k]) for k in ('screen','back','quarter')]
    for a,b_ in (((.08,-.884),(.63,-.760)),((-.48,-.842),(.04,-.884))):
        p=np.array([(lerp(a[0],b_[0],s),lerp(a[1],b_[1],s)-.012-.012*math.sin(math.pi*s),0) for s in np.linspace(0,1,9)]); p[:,2]=[max(K.top(abs(x_),y_)[2],S_.top(abs(x_),y_)[2])+.014 for x_,y_,_ in p]; wiper('wiper_1' if a[0]>0 else 'wiper_2',p+V(0,0,.004),(0,.86,.52),1.60)
    # ---- floor, wheel wells
    q.merge(box((.30,0,.205),(.60,3.5,.02),'liner',.004)); q.merge(box((.64,0,.196),(.42,1.78,.02),'liner',.004)); [well(q,y_,R,.392,.52,.905) for y_ in (YF,YR)]
    return q,one,glass
def calm(o,K):
    """the bonnet is cut into many slivers along its creases, which shade badly: here its shading follows the shape itself, a little softened"""
    import bpy
    for x in list(bpy.context.selected_objects): x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='normals'); me=o.data; h=.004; xs=np.arange(0,.801,h); ys=np.arange(-2.16,-.839,h); Z=np.array([[K.top(float(x),float(y))[2] for x in xs] for y in ys]); n=9; k=np.exp(-.5*(np.arange(-n+1,n)/1.7)**2); k/=k.sum()
    Z=np.concatenate([Z[:,1:n][:,::-1],Z,np.repeat(Z[:,-1:],n-1,1)],1); Z=np.array([np.convolve(r,k,'valid') for r in Z]); Z=np.concatenate([np.repeat(Z[:1],n-1,0),Z,np.repeat(Z[-1:],n-1,0)],0); Z=np.array([np.convolve(c,k,'valid') for c in Z.T]).T; gy,gx=np.gradient(Z,h); F=np.stack([-gx,-gy,np.ones_like(gx)],2); F/=np.linalg.norm(F,axis=2)[:,:,None]
    nl=len(me.loops); N=np.empty(nl*3); me.corner_normals.foreach_get('vector',N); N=N.reshape(-1,3); vi=np.empty(nl,int); me.loops.foreach_get('vertex_index',vi); P=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',P); P=P.reshape(-1,3)[vi]; np_=len(me.polygons); a=np.empty(np_,int); ct=np.empty(np_,int); mi=np.empty(np_,int); fn=np.empty(np_*3); me.polygons.foreach_get('loop_start',a); me.polygons.foreach_get('loop_total',ct); me.polygons.foreach_get('material_index',mi); me.polygons.foreach_get('normal',fn); ofp=np.repeat(np.arange(np_),ct); fn=fn.reshape(-1,3)[ofp]; paint=np.array([m.name=='paint' for m in me.materials])[mi][ofp]
    ax=np.abs(P[:,0]); u=np.clip(ax/h,0,len(xs)-1.001); v=np.clip((P[:,1]-ys[0])/h,0,len(ys)-1.001); i=u.astype(int); j=v.astype(int); u-=i; v-=j; T=(F[j,i].T*(1-u)*(1-v)+F[j,i+1].T*u*(1-v)+F[j+1,i].T*(1-u)*v+F[j+1,i+1].T*u*v).T; T[:,0]*=np.where(P[:,0]<0,-1,1); T/=np.linalg.norm(T,axis=1)[:,None]
    w=smooth((P[:,1]+2.075)/.05)*(1-smooth((P[:,1]+.93)/.03))*(1-smooth((ax-.690)/.035))*paint*(P[:,2]>.70)*(np.sum(fn*T,1)>.70); N=N*(1-w[:,None])+T*w[:,None]; N/=np.maximum(1e-9,np.linalg.norm(N,axis=1))[:,None]; me.normals_split_custom_set([tuple(x) for x in N]); me.update(); print('CALM',int((w>.5).sum()),'corners')
def build(part='all'):
    from scene import obj,controls
    m,parts,L=body()
    if part=='shell': O=[obj('body',m.clean(),True),obj('door_L',L['door'],loc=tuple(HINGE))]; g=Mesh(); [g.merge(x) for x in L['panes_glass'].values()]; return O+[obj('windscreen',g,True)]
    q,one,glass=trim(L); O=[obj('body',m.clean(),True)]; calm(O[0],L['skin']); O+=[obj('trim',q,True),obj('extra',one),obj('windscreen',glass,True)]
    if part=='all':
        import cabin3; O+=cabin3.fastback(sys.modules[__name__],L,obj); print('HOLD',L['hold'])
    else:
        dd=Mesh(); [dd.merge(L[k]) for k in ('door','door_parts')]; dd.merge(L['panes_glass']['door']); O.append(obj('door_R',dd.mirrored(),loc=tuple(HINGE*V(-1,1,1)))); O.append(obj('door_L',dd,loc=tuple(HINGE)))
    for n,x,y,wd in (('wheel_FL',.802,YF,.124),('wheel_FR',-.802,YF,.124),('wheel_RL',.808,YR,.130),('wheel_RR',-.808,YR,.130)):
        w=forked(wd); w=w if x>0 else w.mirrored(); O.append(obj(n,w.moved(lambda A:A+V(x,y,R)),angle=35,loc=(x,y,R))); c=caliper(.178,mat='satin'); c=c if x>0 else c.mirrored(); O.append(obj('caliper_'+n[-2:],c.moved(lambda A:A+V(x,y,R)),loc=(x,y,R)))
    return O+controls()
def swing(o,s,a): o.rotation_euler.z=-s*a
import scene; scene.SIDED=tuple(scene.SIDED)+('seqa','seqb','seqc'); RED=((.62,.010,.012),0,.16,1,1,.10)
scene.MATS.update({'tglass':((.012,.014,.016),0,.04,.5,.62,0),'badge':((.78,.79,.80),1,.16,.6,1,0),'tailglow':((.52,.006,.008),0,.16,1,1,.10),'seqa':RED,'seqb':RED,'seqc':RED,'redlens2':((.26,.004,.006),0,.14,1,1,0),'reflex':((.42,.010,.010),0,.25,.6,1,0),'marker':((.85,.22,.015),0,.25,.6,1,0),'gunmetal':((.016,.016,.018),.55,.30,.6,1,0)}); scene.MATS['paint']=((.940,.655,.003),0,.26,1,1,0)
VIEWS={'fcr':((2.6,-4.2,.75),(.62,-1.9,.45),88),'fcr2':((1.6,-4.6,.40),(.60,-2.0,.45),88),'ref':((0,10.96,1.05),(0,2.46,.745),176),'back':((0,9.5,.90),(0,0,.70),100),'photo':((2.9,-6.1,1.35),(.10,-.55,.60),52),'photob':((0,6.3,.86),(0,0,.78),62),'bonnet':((1.5,-4.2,2.2),(.05,-1.4,.85),46),'tailc':((1.7,4.3,1.35),(.55,2.2,.86),62),'badge':((2.6,-1.5,.95),(.95,-.85,.72),80),'emb':((.3,-3.6,.85),(0,-2.2,.66),70)}
