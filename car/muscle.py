import sys
"""Yellow two-door muscle coupe of today: long bonnet with two inlets, wide black slot with round lamps in pairs, short deck with a black lip, ringed tail lamps in a full-width black panel, black bands round the tail.
Car frame: x to the driver's left, y backwards, z up (metres)."""
from kit2 import *; from parts import ell
AX=1.475; R=.362; YF,YR=-AX,AX
H=V(.385,.180,.480); WC=V(.385,-.085,.872); WT=math.radians(23)
wide=pch([-2.42,-2.15,-1.80,-1.475,-1.0,-.5,0,.5,.95,1.475,1.95,2.30,2.55],[.862,.916,.946,.958,.946,.938,.936,.940,.954,.970,.960,.926,.888])
crest_z=pch([-2.42,-2.2,-1.9,-1.475,-1.1,-.8,-.2,.4,.75,1.1,1.45,1.9,2.25,2.55],[.782,.838,.888,.928,.952,.964,.974,.986,1.008,1.056,1.094,1.104,1.098,1.078])
mid_z=pch([-2.42,-2.2,-1.9,-1.6,-1.3,-1.0,-.5,.3,1.0,1.55,1.9,2.25,2.55],[.806,.868,.922,.964,.996,1.020,1.01,1.0,1.06,1.140,1.138,1.128,1.098])
sill=pch([-2.42,-1.3,-1.1,1.1,1.3,2.55],[.215,.215,.205,.205,.215,.290])
crest_x=lambda y:wide(y)-pch([-2.42,-1.8,-1.475,-1.0,0,.7,1.2,1.7,2.25,2.55],[.120,.122,.118,.104,.098,.104,.138,.158,.122,.100])(y)
def top(x,y): c=crest_z(y); m=mid_z(y); t=np.clip(np.abs(x)/np.maximum(.3,crest_x(y)),0,1); return c+(m-c)*(1-t**2.5)
F6=(.90,.74,.54,.32,.13,0)
def side_col(y):
    w=float(wide(y)); zc=float(crest_z(y)); xc=float(crest_x(y)); zb=float(sill(y)); k=smooth((y-1.0)/.45); P=[V(a,y,b) for a,b in ((w-.096,zb),(w-.044,zb+.032),(w-.018,.395),(w-.003,.555),(w,.715),(w-.010-.030*k,zc-.142),(lerp(w-.018,xc,.42+.18*k),zc-.052),(xc+.006,zc-.002))]
    return P+[V(xc*f,y,float(top(xc*f,y))) for f in F6]
FZ=[.205,.300,.395,.490,.590,.690,.770,.812]; FY=[-2.375,-2.402,-2.418,-2.430,-2.438,-2.436,-2.428,-2.340]; FB=[.120,.114,.110,.108,.108,.110,.112,.118]; FX=.84
RZ=[.275,.360,.470,.590,.710,.810,.960,1.092]; RY=[2.385,2.440,2.482,2.514,2.542,2.548,2.526,2.462]; RB=[.086,.082,.078,.075,.073,.072,.072,.074]; RX=.86
def end_col(x,front):
    z,yc,bow=(FZ,FY,FB) if front else (RZ,RY,RB); k=abs(x)/(FX if front else RX); s=1 if front else -1; P=[V(x*((1 if i<6 else 1-.010*(i-5)) if front else (1,1,1,1,1,1,.992,.955)[i]),yc[i]+s*bow[i]*k**3,z[i]-.008*k**2*(i>5)) for i in range(8)]
    ys=({0:-2.12,.30:-2.095,.60:-2.03,FX:-1.94} if front else {0:2.37,.30:2.36,.62:2.31,RX:2.21})[x]; E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(ys-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def corner_col(front):
    if front: xs=[.880,.914,.930,.936,.936,.930,.910,.866]; ys=[-2.110,-2.158,-2.180,-2.192,-2.196,-2.186,-2.156,-2.075]; z=[.205,.300,.395,.490,.588,.685,.762,.806]; sp=-1.82
    else: xs=[.892,.922,.936,.944,.944,.938,.916,.868]; ys=[2.262,2.326,2.362,2.386,2.404,2.406,2.384,2.318]; z=[.275,.360,.470,.590,.708,.806,.948,1.074]; sp=2.10
    P=[V(a,b,c) for a,b,c in zip(xs,ys,z)]; E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(sp-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def shell():
    return net([end_col(x,True) for x in (0,.30,.60,FX)]+[corner_col(True)]+[side_col(y) for y in (-1.74,-1.475,-1.18,-.82,-.42,0,.42,.80,1.14,1.45,1.74,1.98)]+[corner_col(False)]+[end_col(x,False) for x in (RX,.62,.30,0)])
HX=pch([-2.2,-1.7,-1.3,-.9],[.400,.470,.520,.560])           # the raised middle of the bonnet
SY=-1.640                                                       # the two inlets
def dome(x,y):
    a=np.abs(x); w=smooth((y+2.02)/.34); o=w*.017*smooth((HX(y)+.030-a)/.060); u=np.clip((y-SY)/.55,0,1); k=smooth((y-SY+.004)/.030)*(1-smooth(u)); return o+k*.026*smooth((a-.165)/.050)*(1-smooth((a-.440)/.055))
CR=pch([-2.1,-1.7,-1.475,-1.0,-.5,.1,.55,.95,1.3,1.8,2.4],[.770,.835,.858,.868,.862,.830,.828,.884,.912,.918,.922]); CA=pch([-2.1,-1.7,-1.0,-.5,.1,.50,.95,1.6,2.1,2.4],[.000,.007,.010,.007,.002,.003,.013,.013,.006,.000])   # crease along the wings, sinking into the door and rising again over the rear wheel
def push(A):
    x,y,z=A.T; s=smooth((x-.62)/.12); a=smooth((z-.22)/.12); o=np.zeros(len(A)); o+=a*.034*(1-smooth((np.hypot(y-YF,z-R)-.40)/.20))*(1-smooth((z-.80)/.10)); o+=a*.034*(1-smooth((np.hypot(y-YR,z-R)-.40)/.24))*(1-smooth((z-.86)/.10))
    d=smooth((y+1.00)/.16)*(1-smooth((y-.96)/.16)); o-=d*.012*np.exp(-((z-.40)/.11)**2)                                  # the doors draw in above the sill
    zc=CR(np.clip(y,-2.1,2.4)); e=smooth((y+2.10)/.25)*(1-smooth((y-1.95)/.35)); o+=e*CA(np.clip(y,-2.1,2.4))*np.where(z>zc,np.clip(1-(z-zc)/.050,0,1),np.clip(1-(zc-z)/.22,0,1)**1.4)
    x=x+o*s; up=smooth((z-.76)/.05); z=z+up*dome(x,y)*(1-smooth((y+1.02)/.06)); return np.stack([x,y,z],1)
#          belt x, belt z, edge y, x, z, centre y, z
ST=[(.786,.974,-.800,.762,1.012,-.985,1.030),(.798,.980,-.640,.724,1.116,-.810,1.144),(.806,.984,-.430,.682,1.232,-.580,1.272),(.812,.988,-.190,.642,1.330,-.310,1.380),(.816,.992,.060,.618,1.372,-.010,1.428),(.820,1.000,.360,.610,1.384,.330,1.450),(.824,1.016,.700,.606,1.366,.700,1.438),(.826,1.044,1.000,.612,1.322,1.010,1.404),(.824,1.074,1.230,.636,1.254,1.260,1.340),(.814,1.098,1.470,.676,1.164,1.530,1.220),(.800,1.106,1.640,.720,1.102,1.720,1.126)]
G=House(ST,.052,.018)
WIN=bend([(-.30,.998),(-.632,1.000),(-.560,1.046),(-.410,1.136),(-.240,1.220),(-.080,1.280),(.080,1.306),(.280,1.314),(.478,1.310),(.496,1.160),(.512,1.006),(.20,1.003),(-.30,.998)],.020)[:-1]
WQ=bend([(.578,1.160),(.566,1.304),(.690,1.302),(.782,1.280),(.880,1.216),(1.022,1.112),(.830,1.058),(.590,1.016),(.578,1.160)],.022)[:-1]
BP=[(.460,1.006),(.610,1.018),(.596,1.16),(.584,1.296),(.565,1.308),(.436,1.316)]
DO=Outline(np.concatenate([crom([(-.738,.985),(-.800,.900),(-.846,.770),(-.858,.620),(-.840,.440),(-.795,.306)],5),crom([(-.72,.266),(-.10,.256),(.430,.260),(.510,.290),(.560,.400),(.588,.600),(.594,.800),(.586,.930),(.564,1.030),(.546,1.150),(.534,1.292)],5),crom([(.514,1.326),(.30,1.336),(.06,1.328),(-.10,1.298),(-.26,1.232),(-.42,1.148),(-.58,1.050),(-.676,.994)],5)])); HINGE=V(.898,-.848,0); GAP=.0026
CK=crom([(0,-.852),(.32,-.840),(.56,-.798),(.712,-.720),(.766,-.57),(.780,-.15),(.782,.35),(.780,.78),(.760,1.06),(.676,1.180),(.34,1.212),(0,1.216)],6)
SLOT=[(-.02,.776),(.884,.776),(.884,.592),(-.02,.592)]
MOUTH=[(-.02,.472),(.616,.472),(.652,.460),(.604,.372),(.560,.344),(-.02,.330)]
TAIL=[(-.02,1.040),(.894,1.040),(.894,.806),(-.02,.806)]
FOG=(.782,.350); PIPE=(.572,.312); LAMPS=((.606,.684),(.766,.684)); BZ=pch([1.86,2.10,2.36,2.44],[.318,.372,.452,.476])       # BZ: where the black lower part of the tail begins
FUEL=(1.560,1.004)
def body():
    m,S=shell(); L={'rows':S[:4].copy()}; A_=np.array(m.P); zc=CR(np.clip(A_[:,1],-2.1,2.4)); k_=(np.abs(A_[:,2]-zc)<.0045)&(A_[:,0]>.62)&(A_[:,1]>-1.95)&(A_[:,1]<2.36); A_[k_,2]=zc[k_]; m.P=[p for p in A_]          # corners close to the crease go onto it, so that no slivers are cut
    m.split(lambda P:P[:,2]-CR(np.clip(P[:,1],-2.1,2.4)),m.where(lambda c:(c[:,0]>.62)&(c[:,1]>-1.95)&(c[:,1]<2.36)&(np.abs(c[:,2]-CR(np.clip(c[:,1],-2.1,2.4)))<.07)))
    for k in (-.030,-.010,.010,.030): m.split(lambda P:np.abs(P[:,0])-HX(P[:,1])-k,m.where(lambda c:(c[:,2]>.78)&(c[:,1]<-.95)&(np.abs(c[:,0]-HX(c[:,1]))<.09)))
    for k in (SY-.004,SY+.010,SY+.026): m.split(lambda P:P[:,1]-k,m.where(lambda c:(c[:,2]>.78)&(np.abs(c[:,1]-k)<.05)&(c[:,0]<.55)))
    for k in (.165,.190,.215,.440,.468,.495): m.split(lambda P:P[:,0]-k,m.where(lambda c:(c[:,2]>.78)&(c[:,1]>SY-.05)&(c[:,1]<SY+.60)&(np.abs(c[:,0]-k)<.05)))
    m.P=[p for p in push(m.arr())]; q0=Mesh(); q0.P=list(m.P); q0.F=[list(f) for f in m.F]; K=L['skin']=Skin3(q0)
    for y in (YF,YR): arch(m,y,R,.402,.010,.05)
    front=lambda c:c[:,1]<-1.98; rear=lambda c:c[:,1]>2.16; side=lambda c:c[:,0]>.60; inw=V(0,1,0); f2=lambda p,r=.018:Outline(bend(p,r) if r else p,(0,2))
    # ---- black slot with the lamps, lower intake, fog lamps
    g=L['slot']=f2(SLOT,.085); fr=lambda c:front(c)&(c[:,2]>.55)&(c[:,2]<.82); rim(m,g,fr,0,.010,-.002,'paint'); pocket(m,g,fr,inw,.080,'gloss','satin',.012)
    g=L['mouth']=f2(MOUTH,.022); pocket(m,g,lambda c:front(c)&(c[:,2]<.53)&(c[:,2]>.29)&(c[:,0]<.72),inw,.070,'satin','shut',.012)
    F=K.front(*FOG); n=unit((.30,-.95,0)); VW=View(n); a_=np.arange(32)/32*2*math.pi; ring=lambda r:[F+VW.a*r*math.cos(t)+VW.b*r*math.sin(t) for t in a_]; L['fog']=F; fo=VW.outline(ring(.058),2); pocket(m,fo,lambda c:front(c)&(np.linalg.norm(c-F,axis=1)<.16),-n,.050,'gloss','satin',.006)
    # ---- tail: panel, black lower part, bed of the plate, exhaust openings
    p=L['tail']=f2(TAIL,.095); rc=lambda c:rear(c)&(c[:,2]>.76)&(c[:,2]<1.085); rim(m,p,rc,0,.008,-.002,'paint'); pocket(m,p,rc,-inw,.022,'gloss','gloss',.010)
    s=m.where(lambda c:(c[:,1]>1.84)&(c[:,2]<.60)); i,_=m.split(lambda P:P[:,2]-BZ(np.clip(P[:,1],1.86,2.44)),s); m.recess(i,lambda P:P+(P*V(1,0,0)*-.008+V(0,-.010,0)*smooth((P[:,1]-2.2)/.1)[:,None]),'satin','satin')
    p=f2([(-.02,.612),(.196,.612),(.214,.600),(.262,.4775),(-.02,.4775)],.012); i=cut(m,p,lambda c:rear(c)&(c[:,2]>.476)&(c[:,2]<.66)&(c[:,0]<.40)); m.recess(i,lambda P:np.stack([P[:,0],np.minimum(P[:,1],2.488+.10*(P[:,2]-.5)-.076*(np.abs(P[:,0])/RX)**3),P[:,2]],1),'paint','paint')
    PX=[(PIPE[0]+a,PIPE[1]+b) for a,b in rrect(.262,.092,.34)]; pocket(m,Outline(PX,(0,2)),lambda c:rear(c)&(c[:,2]<.42)&(np.abs(c[:,0]-PIPE[0])<.20),-inw,.12,'shut','shut',.004)
    # ---- black bands round the tail
    lean=lambda y0:(lambda P:P[:,1]-y0-.160*(np.minimum(P[:,2],1.09)-1.09)); band=[]
    for a,b in ((2.150,2.186),(2.212,2.385)):
        s=m.where(lambda c:(c[:,1]>2.0)&(c[:,1]<2.46)&(c[:,2]>.52)); s=[i for i in s if m.M[i]=='paint']; e=(lambda P,b=b:np.maximum(lean(b)(P),P[:,1]-b+.55*np.clip(.70-P[:,2],0,1)**1.35)) if b>2.3 else lean(b); i,_=m.split(e,s); i,_=m.split(lambda P:-lean(a)(P),i); i,_=m.split(lambda P:.602-P[:,2],i); c=m.cen(i); band+=[k for k,v in zip(i,c) if (v[2]<1.06 and v[0]>.60) or v[2]>1.02]
    m.paint(band,'band')
    # ---- shut lines
    bn=Curve(crom([(0,-2.262),(.30,-2.252),(.55,-2.215),(.715,-2.158),(.786,-2.090),(.806,-1.98),(.816,-1.60),(.812,-1.20),(.798,-.95)],6)); groove(m,bn,lambda c:(c[:,2]>.80)&(c[:,1]<-.94)&(c[:,0]<.87),d=(0,0,1)); lid=Curve(crom([(.752,2.52),(.754,2.25),(.748,2.02),(.724,1.86),(.678,1.755)],6)); groove(m,lid,lambda c:(c[:,2]>1.045)&(c[:,1]>1.755)&(c[:,0]<.84),d=(0,0,1))
    bu=Curve(crom([(1.862,.585),(2.02,.588),(2.20,.590),(2.33,.602),(2.400,.660),(2.425,.76),(2.43,.81)],6),(1,2)); groove(m,bu,lambda c:side(c)&(c[:,1]>1.87)&(c[:,1]<2.44)&(c[:,2]>.55)&(c[:,2]<.80)&(c[:,0]>.80)); bu=Curve(crom([(-1.84,.560),(-1.98,.572),(-2.08,.590),(-2.14,.622)],6),(1,2)); groove(m,bu,lambda c:side(c)&(c[:,1]>-2.13)&(c[:,1]<-1.86)&(c[:,2]>.52)&(c[:,2]<.66)&(c[:,0]>.84))
    o=Outline(bend([(.206,SY-.044),(.452,SY-.038),(.474,SY-.004),(.434,SY+.012),(.194,SY+.008),(.206,SY-.044)],.010)[:-1],(0,1)); pocket(m,o,lambda c:(c[:,2]>.80)&(np.abs(c[:,1]-SY)<.09)&(c[:,0]>.12)&(c[:,0]<.55),V(0,.35,-1),.040,'gloss','shut',.003)
    # ---- body top under the glass; opening of the cabin
    s=m.where(lambda c:(c[:,2]>.88)&(c[:,1]>-1.00)&(c[:,1]<1.80)&(c[:,0]<.86)); s,_=m.split(lambda P:P[:,0]-G.bx(np.clip(P[:,1],-.80,1.64))+.004,s); s,_=m.split(lambda P:-.978+.178*(np.abs(P[:,0])/.745)**2.5-P[:,1],s); s,_=m.split(lambda P:P[:,1]-1.690+.08*(np.abs(P[:,0])/.66)**2.5,s); m.paint(s,'satin')
    cko=Outline(whole([tuple(p) for p in CK],1),(0,1)); s=m.where(lambda c:(c[:,2]>.82)&(c[:,1]>-.98)&(c[:,1]<1.36)); hole,_=m.split(cko,s); m.drop(hole)
    # ---- glasshouse
    Q=G.mesh(); s,_=Q.split(lambda P:P[:,2]-(crest_z(P[:,1])-.004),[i for i,c in enumerate(Q.cen()) if c[2]<1.14 and c[0]>.62]); Q.drop(s); gl={}; L['panes']={}
    b=Outline(BP); i=cut(Q,b,G.side); Q.paint(i,'gloss')
    def pane(w,ax,cond,name,edgew=.014,mat='gloss',see='glass'):
        o=Outline(w,ax); i=cut(Q,lambda P:o(P)-edgew,cond); j,k=Q.split(o,i); Q.recess(k,lambda P:P+V(-.0010,0,-.0008),mat,mat); g=Q.copy(j,m=see); N=Q.normals(j,1); g.P=[p-n*.005 for p,n in zip(g.P,[N[a] for a in dict.fromkeys(a for f in j for a in Q.F[f])])]; Q.drop(j); gl[name]=g; L['panes'][name]=o; return o
    pane(WIN,(1,2),G.side,'door',.016); pane(WQ,(1,2),G.side,'quarter',.016,see='tglass')
    ws=L['ws']=whole([(0,-.962),(.20,-.953),(.38,-.928),(.56,-.880),(.688,-.802),(.698,-.770),(.662,-.580),(.618,-.360),(.578,-.190),(.554,-.166),(.40,-.198),(.20,-.222),(0,-.230)]); pane(ws,(0,1),lambda c:(c[:,1]<-.05)&(c[:,2]>.9)&(c[:,0]<G.xe(c[:,1])+.02),'screen',.022)
    rw=L['rwo']=whole([(0,1.176),(.20,1.170),(.40,1.152),(.540,1.128),(.574,1.142),(.586,1.24),(.608,1.39),(.638,1.52),(.656,1.590),(.634,1.624),(.47,1.660),(.22,1.680),(0,1.686)]); pane(rw,(0,1),lambda c:(c[:,1]>.95)&(c[:,2]>.9)&(c[:,0]<G.xe(c[:,1])+.02),'back',.022,see='tglass')
    # ---- glass sunroof
    rf=Outline(whole([(0,-.030),(.28,-.022),(.385,-.006),(.412,.024),(.418,.22),(.414,.402),(.388,.430),(.28,.442),(0,.448)]),(0,1)); c_=lambda c:(c[:,1]>-.15)&(c[:,1]<.60)&(c[:,2]>1.3)&(c[:,0]<.50); i=cut(Q,rf,c_); Q.paint(i,'gloss'); groove(Q,rf,c_,.0065,.007,d=(0,0,1))
    # ---- doors
    s=m.where(lambda c:(c[:,0]>.62)&(c[:,1]>-1.0)&(c[:,1]<.78)&(c[:,2]>.18)); ins,rest=m.split(lambda P:DO(P)+GAP,s); strip,rest=m.split(lambda P:DO(P)-GAP,rest); door=m.copy(ins); L['door_rim']=edge(m,ins,DO,-GAP); L['body_rim']=edge(m,rest,DO,GAP); m.drop(ins); m.drop(strip)
    s=Q.where(lambda c:G.side(c)&(c[:,1]<.78)); ins,rest=Q.split(lambda P:DO(P)+GAP,s); strip,rest=Q.split(lambda P:DO(P)-GAP,rest); door.merge(Q.copy(ins)); L['house_rims']=(edge(Q,ins,DO,-GAP),edge(Q,rest,DO,GAP)); Q.drop(ins); Q.drop(strip)
    L['door']=door; L['panes_glass']=gl; m.merge(Q.clean()); return m,{},L
def paired(hw,r0=.256):
    """dark wheel: five pairs of straight, parallel spokes"""
    q=Mesh(); tread(q,R,hw,r0); g='gunmetal'; q.merge(revolve([(r0-.002,hw-.012),(r0+.004,hw-.001),(r0-.002,hw+.004),(r0-.009,hw+.001),(r0-.013,hw-.010),(r0-.018,hw-.030),(r0-.026,hw-.050),(r0-.032,-hw+.02)],88,g))
    def spoke(c0,c1,r1,r2,w0,w1,f0,f1,turn):
        P=[]
        for t in np.linspace(0,1,10): r=lerp(r1,r2,t); w=lerp(w0,w1,t)+.0040*smooth((t-.82)/.18); c=lerp(c0,c1,t); f=lerp(f0,f1,t**1.5)-.004*math.sin(math.pi*t); d=.026; P.append([(f-d,c-w*.8,r),(f-d*.30,c-w,r),(f-.0016,c-w*.90,r),(f,c-w*.74,r),(f,c+w*.74,r),(f-.0016,c+w*.90,r),(f-d*.30,c+w,r),(f-d,c+w*.8,r)])
        q.merge(grid(np.array(P),g,closeu=True,flip=True).moved(lambda A:A@rx(turn).T))
    for k in range(5):
        for s in (-1,1): spoke(s*.0400,s*.0420,.044,r0-.008,.0172,.0128,hw-.032,hw-.008,k/5*2*math.pi)
    q.merge(revolve([(.0005,hw-.020),(.030,hw-.020),(.034,hw-.023),(.036,hw-.032),(.062,hw-.034),(.071,hw-.040),(.074,hw-.090)],52,g)); q.merge(revolve([(.0005,hw-.0180),(.0270,hw-.0180),(.0292,hw-.0205)],40,'gloss')); stamp(q,flower,lambda a,b,o:V(hw-.0180+o,a,b),.0210,'steel',.0012)
    for k in range(5): q.merge(revolve([(.0005,.015),(.0076,.015),(.0090,.004),(.0090,-.01)],6,'steel').moved(lambda A:(A+V(hw-.036,0,.0520))@rx((k+.5)/5*2*math.pi).T))
    brake(q,hw,r0,.186); return q
def flower():
    """a dandelion from above: a round heart with two rings of thin petals. List of outlines"""
    o=[[(.24*math.cos(t),.24*math.sin(t)) for t in np.arange(18)/18*2*math.pi]]
    for k in range(16): t=k/16*2*math.pi; r1=1.0 if k%2==0 else .80; w=.115 if k%2==0 else .10; c,s=math.cos(t),math.sin(t); o.append([(c*a-s*b,s*a+c*b) for a,b in ((.31,-.030),(r1*.80,-w*.62),(r1*.95,-w*.42),(r1,0),(r1*.95,w*.42),(r1*.80,w*.62),(.31,.030))])
    return o
def stamp(q,shape,on,s,mat='chrome',th=.004):
    """raised outlines on a surface. on(a, b, out): place on the car"""
    for P in shape():
        k=len(P); lo=[np.array(on(a*s,b*s,-.004)) for a,b in P]; hi=[np.array(on(a*s,b*s,th)) for a,b in P]; c=np.mean(hi,0); out=np.mean(hi,0)-np.mean(lo,0); n=sum(np.cross(hi[i]-c,hi[(i+1)%k]-c) for i in range(k)); F=[[i,(i+1)%k,k+(i+1)%k,k+i] for i in range(k)]+[[k+i for i in range(k)]]; q.add(lo+hi,F if n@out>0 else [f[::-1] for f in F],mat)
def bird(q,on,s,mat='chrome',th=.004): stamp(q,flower,on,s,mat,th)
def trim(L):
    import cabin as C_; from controls import wiper; import tag; from trim3 import orient
    K=L['skin']; q=Mesh(); one=Mesh(); d=L['door_parts']=Mesh(); gl=L['panes_glass']; S_=G.skin()
    fr=lambda x,z,o=0:K.front(x,z,o); re=lambda x,z,o=0:K.rear(x,z,o); hd=lambda P,o:K.snap(P,o); put=lambda p,o:K.snap([p],o)[0]
    # ---- two round lamps a side, each in a wide bright ring
    for i,(x,z) in enumerate(LAMPS):
        F=unit((.10+.14*i,-1,0)); c=fr(x,z)+V(0,.030,0); u=unit(np.cross((0,0,1),F)); M=np.stack([u,np.cross(F,u),F],1); at=lambda A:A@M.T+c
        q.merge(revolve([(.0790,-.045),(.0790,.004),(.0770,.0100),(.0735,.0110),(.0700,.0080)],56,'gloss','z').moved(at)); q.merge(revolve([(.0702,.0080),(.0688,.0100),(.0650,.0060),(.0610,-.004),(.0580,-.012)],56,'chrome','z').moved(at)); q.merge(revolve([(.0585,-.0115),(.0565,-.0080),(.0525,-.0080),(.0505,-.0120)],56,'led','z').moved(at)); q.merge(revolve([(.0508,-.012),(.0480,-.022),(.0430,-.030),(.0385,-.031)],52,'chrome','z').moved(at)); q.merge(revolve([(.0390,-.030),(.0385,-.018),(.0330,-.016),(.0320,-.024)],44,'gloss','z').moved(at)); q.merge(revolve([(.0322,-.024),(.0300,-.012),(.0220,-.005),(.0110,-.002),(.0005,-.0012)],36,'projector','z').moved(at)); q.merge(revolve([(.0700,.0075),(.0560,.0105),(.0300,.0130),(.0005,.0138)],48,'clear','z').moved(at))
        for t in (-.5,.5): q.merge(tube(np.array([at(np.array([V(r*math.sin(t+k),r*math.cos(t+k)*-1,.004)]))[0] for r,k in ((.061,0),(.0665,0))]),.0016,5,'gloss'))
    # ---- grille: two framed bays with fine slats, name on the right one, V8 on the left one
    for r_,w_ in ((.0062,1),):
        P=bend([(.030,.628),(.505,.628),(.515,.742),(.030,.742),(.030,.628)],.014); P=np.array([*P[2:],*P[:3]]); q.merge(tube(np.array([fr(a,b,-.040) for a,b in P]),r_,8,'gloss',cap=False,sq=(1.3,.8)))
    for z in np.linspace(.640,.730,9): q.merge(tube(np.array([fr(x,z,-.058) for x in np.linspace(.036,.508,24)]),.0032,5,'satin',sq=(1.7,.8)))
    for x in np.linspace(.115,.430,5): q.merge(tube(np.array([fr(x,z,-.063) for z in (.632,.685,.738)]),.0030,5,'satin'))
    q.merge(tube(np.array([fr(x,.605+.004*(x/.5)**2,-.030) for x in np.linspace(0,.80,40)]),.0070,8,'satin',sq=(1.4,.8)))
    n=0
    for t in 'DANDELION': x=-.455+.0265*n; n+=1; one.merge(C_.text(t,.0200,'chrome',tuple(V(x+.010,fr(abs(x),.700)[1]+.032,.700)),(1,0,0),(0,0,1),depth=.0030))
    one.merge(C_.text('V8',.0340,'red',tuple(V(.435,fr(.435,.690)[1]+.030,.690)),(1,0,.0),(.24,0,.97),depth=.0036))
    # ---- lower intake: honeycomb of flat bars; fog lamps
    lim=L['mouth']
    for r in range(8):
        z=.344+r*.0182; run=[]
        for i in range(80):
            x=i*.0125; up=((i+2*(r%2))//2)%2; p=(x,z+(.0068 if up else -.0068)); ok=lim(np.array([[p[0],0,p[1]]]))[0]<-.004
            if ok: run.append(fr(p[0],p[1],-.040))
            if (not ok or i==79) and run:
                if len(run)>1: q.merge(tube(np.array(run),.0026,5,'gloss',sq=(1.6,.9)))
                run=[]
    F=unit((.30,-.95,0)); lamp(q,L['fog']-F*.026,F,.0290,'projector','gloss'); u=unit(np.cross((0,0,1),F)); M=np.stack([u,np.cross(F,u),F],1); q.merge(revolve([(.0570,-.030),(.0560,-.004),(.0510,-.010),(.0400,-.030)],44,'satin','z').moved(lambda A:A@M.T+L['fog']))
    # ---- black splitter curling up at its ends, sills
    def lipp(p): e=smooth((p[0]-.62)/.24); return [(-.06,.262),(.002,.262),(.010,.244),(.036,.214+.016*e),(.072,.200+.030*e),(.082,.188+.034*e),(.074,.176+.032*e),(.040,.160+.018*e),(-.06,.156)]
    q.merge(lipsweep(L,lipp,'bumper',-1.905))
    y=np.linspace(-1.050,1.048,64); sk=lambda y:float(K.side(y,.275)[0]); X=np.array([sk(max(-.98,min(.98,a))) for a in y]); e=np.minimum(smooth((y+1.050)/.06),smooth((1.048-y)/.06)); rows=[[(x-.030,a,.268),(x+.003,a,.266),(x+.008+.004*k,a,.250),(x+.010+.004*k,a,.205),(x+.002,a,.182),(x-.060,a,.178)] for x,a,k in zip(X,y,e)]; g=grid(np.array(rows),'satin',closeu=True,flip=True); n=6; g.F+=[list(range(n)),[len(rows)*n-n+i for i in range(n)][::-1]]; g.M+=['satin']*2; q.merge(g)
    # ---- flower on the wing, handle, mirror, belt moulding, markers
    for s in (1,-1): stamp(one,flower,lambda a,b,o:K.side(-1.005+a*s,.640+b,o)*V(s,1,1),.0300,'chrome',.0045)
    y0,z0=.425,.868; c=np.array([K.side(y0+.070*math.cos(a),z0+.026*math.sin(a),.0012) for a in np.arange(26)/26*2*math.pi]); d.add(c,[list(range(26))],'paint'); hp=np.array([K.side(y_,z0+.004,.019) for y_ in np.linspace(y0-.084,y0+.084,14)]); sh=np.sin(np.linspace(.12,math.pi-.12,14))**.5; hp[:,0]-=.019*(1-sh); d.merge(tube(hp,.004+.0095*sh,10,'chrome',sq=(1,.75)))
    M0=V(.985,-.500,1.062); d.merge(ell((0,0,0),(.112,.076,.066),'gloss',36,22,2.6).moved(lambda A:np.stack([A[:,0]*(1-.12*A[:,1]/.07),np.where(A[:,1]>.028,.028+(A[:,1]-.028)*.12,A[:,1])-.10*A[:,0],A[:,2]*(1+.12*A[:,0]/.1)+.05*A[:,0]],1)+M0)); d.merge(ell((0,0,0),(.095,.005,.052),'mirror',30,8,2.8).moved(lambda A:np.stack([A[:,0],A[:,1]+.0365-.10*A[:,0],A[:,2]*(1+.08*A[:,0]/.1)+.05*A[:,0]],1)+M0))
    d.merge(tube([(.822,-.548,.972),(.862,-.538,.986),(.900,-.526,1.004),(.936,-.512,1.024)],[.052,.046,.040,.036],14,'gloss',sq=(.42,1.3))); d.merge(tube(np.array([M0+V(.050+.054*t,-.070+.020*t*t,-.018+.005*t) for t in np.linspace(-1,1,7)]),.0042,6,'amber'))
    d.merge(tube(np.array([G.at(y_,float(G.bz(y_))+.014,.003) for y_ in np.linspace(-.640,.530,34)]),.0060,6,'gloss',sq=(.8,1.2)))
    patch(q,lambda y,z,o:K.side(y,z,o),-2.100,-1.930,.440,.468,'marker',.001,.003,10,5); patch(q,lambda y,z,o:K.side(y+.10*(z-.54),z,o),2.050,2.255,.522,.548,'reflex',.001,.003,10,5)
    # ---- round black filler door, on the driver's side only
    c,n=K.near(K.side(*FUEL)); n=n if n[0]>0 else -n; u=unit(np.cross((0,0,1),n)); M=np.stack([u,np.cross(n,u),n],1); at=lambda A:A@M.T+c
    one.merge(revolve([(.0740,-.020),(.0740,.0060),(.0715,.0090),(.0650,.0095),(.0625,.0070)],64,'satin','z').moved(at)); one.merge(revolve([(.0626,.0072),(.0610,.0094),(.0400,.0104),(.0385,.0088),(.0005,.0090)],56,'bumper','z').moved(at)); one.merge(tube(at(np.array([V(-.024,0,.0100),V(.024,0,.0100)])),.0022,6,'shut'))
    for k in range(8): one.merge(revolve([(.0005,.0112),(.0030,.0110),(.0034,.0090)],10,'steel','z').moved(lambda A:at(A+V(.0682*math.cos((k+.5)/8*2*math.pi),.0682*math.sin((k+.5)/8*2*math.pi),0))))
    # ---- fin of the aerial, high brake lamp
    tp=lambda x,y,o=0:V(x,y,S_.top(abs(x),y)[2]+o); a=np.linspace(0,1,14); f_=[[tp(s*w*(1-.55*t),1.010+.118*u-(0)*t,0)*(1,1,0)+V(0,.030*t*(1-u)+.012*t*u,float(tp(0,1.010+.118*u)[2])-.004+(.062*u**.85+.004)*t) for s,w,t in ((1,.017*math.sin(math.pi*min(1,.06+.90*u))**.6,0),(1,.012*math.sin(math.pi*min(1,.06+.90*u))**.6,.5),(1,.0035,1),(-1,.0035,1),(-1,.012*math.sin(math.pi*min(1,.06+.90*u))**.6,.5),(-1,.017*math.sin(math.pi*min(1,.06+.90*u))**.6,0))] for u in a]; g=grid(np.array(f_),'paint',closeu=True); g.F+=[list(range(6)),[len(a)*6-6+i for i in range(6)][::-1]]; g.M+=['paint']*2; one.merge(fix(g))
    e_=lambda u,v:tp(.150*u,1.206-.006*u*u,0)+V(0,.0,.0)+V(0,.014*(1-v)+.004,-.002+.014*v); one.merge(orient(grid(np.array([[e_(u,v) for v in np.linspace(0,1,5)] for u in np.linspace(-1,1,21)]),'red'),(0,1,.4))); one.merge(tube(np.array([e_(u,1)+V(0,.001,.001) for u in np.linspace(-1.03,1.03,21)]),.0034,6,'gloss'))
    # ---- tail: a ring of red light round a bright bar, in two parts
    P=[]; sk_=lambda x,z,o:V(x,re(min(abs(x),.895),z)[1]+o,z); xa,xb,z0,z1=.196,.856,.852,.974; cx,cz=(xa+xb)/2,(z0+z1)/2; W_,H_=xb-xa,z1-z0
    def rr(e,r,n=9): a,b=W_/2-e,H_/2-e; r=max(.004,r-e); return [(cx+sx*(a-r)+r*math.cos(t),cz+sy*(b-r)+r*math.sin(t)) for sx,sy,t0 in ((1,1,0),(-1,1,.5),(-1,-1,1),(1,-1,1.5)) for t in np.linspace(t0*math.pi,(t0+.5)*math.pi,n)]
    def thick(p,n=5): p=[*p,p[0]]; return [tuple(lerp(np.array(a),np.array(b),t)) for a,b in zip(p[:-1],p[1:]) for t in (np.arange(24)/24 if np.hypot(b[0]-a[0],b[1]-a[1])>.2 else np.arange(2)/2)]
    X0=.532; half={}
    def halo(e0,e1,r,o0,o1,mat,dome=.004,lens=5):
        A,B=thick(rr(e0,r)),thick(rr(e1,r)); g=grid(np.array([[sk_(*lerp(np.array(a),np.array(b),t),lerp(o0,o1,t)+dome*math.sin(math.pi*t)) for a,b in zip(A,B)] for t in np.linspace(0,1,lens)]),mat,closeu=True); return orient(g,(0,1,0))
    g=halo(.0035,.0260,.050,-.0070,-.0070,'tailglow',.0065,7); c=g.cen(); g.M=['tailglow' if a>X0 else 'seqa' if a>X0-.115 else 'seqb' if a>X0-.23 else 'seqc' for a in c[:,0]]; q.merge(g); q.merge(halo(-.0020,.0036,.050,-.0080,-.0068,'rimlite',.0040,4)); q.merge(halo(.0260,.0330,.050,-.0070,-.0150,'redlens2',0,3)); q.merge(halo(-.010,-.002,.055,-.0190,-.0085,'gloss',0,3)); q.merge(halo(.0330,.0600,.050,-.0150,-.0170,'gloss',0,3))
    for a,b in ((xa+.030,X0-.008),(X0+.008,xb-.030)):
        g=np.array([[sk_(x,cz+.0160*v*(1-.35*smooth((abs(2*(x-cx)/(W_-.06))-.94)/.06)),-.0125+.0085*math.cos(v*math.pi/2)) for v in np.linspace(-1,1,9)] for x in np.linspace(a,b,26)]); q.merge(orient(grid(g,'reverse' if b<X0 else 'barlite'),(0,1,0)))
    for x,m_,w_ in ((X0,'shut',.0034),): q.merge(tube(np.array([sk_(x,z,-.0060) for z in np.linspace(.818,1.028,13)]),w_,6,m_,sq=(1,1)))
    # dark plate with the name between the lamps
    g=np.array([[sk_(x,lerp(.846+.006*(x<-1),.980,v)+0*x,-.0130+.0060*math.sin(math.pi*v)**.4*(1-(x/.180)**8)) for v in np.linspace(0,1,9)] for x in np.linspace(-.176,.176,29)]); one.merge(orient(grid(g,'darkplate'),(0,1,0)))
    for n,t in enumerate('DANDELION'): x=.1240-.0310*n; one.merge(C_.text(t,.0165,'badge',tuple(sk_(x,.913,-.0062)),(-1,0,0),(0,0,1),depth=.0030))
    for z in (.822,1.022): one.merge(tube(np.array([sk_(x,z,-.0215) for x in np.linspace(-.84,.84,60)]),.0016,5,'gunmetal',cap=False))
    # ---- black lip on the boot lid
    n=34; rows=[]
    for i in range(n):
        u=i/(n-1); x=.876*u; yr=2.516-.128*u**3.4; k=1-.62*smooth((u-.72)/.28)**1.4; zt=1.090+.066*k-.006*u*u; yf=yr-.240-.030*u**2; tz=lambda y,x=x:float(K.top(min(x,.83),y)[2]); zf=tz(yf); zb=tz(yr-.030)
        rows.append([(x,yf,zf+.0015),(x,lerp(yf,yr,.35),lerp(tz(lerp(yf,yr,.35)),zt,.16)+.006*k),(x,lerp(yf,yr,.70),lerp(tz(lerp(yf,yr,.70)),zt,.55)+.006*k),(x,yr-.012,zt-.003),(x,yr,zt),(x,yr+.006,zt-.007),(x,yr+.003,zt-.016),(x,yr-.014,lerp(zt,zb,.55)),(x,yr-.036,zb-.012),(x,yf+.02,zf-.016)])
    g=grid(np.array(rows),'satin',closeu=True); k=len(rows[0]); g.F.append([(n-1)*k+i for i in range(k)]); g.M.append('satin'); q.merge(fix(g)); one.merge(C_.text('V8',.0260,'badge',tuple(V(-.655,2.516-.128*(.655/.876)**3.4+.001,1.118)),(-1,0,0),(-.20,-.30,.93),depth=.0046))
    # ---- plate, reflectors, exhaust, lower edge
    bed=lambda x,z,o=0:V(x,2.4885+.10*(z-.5)-.076*(abs(x)/RX)**3+o,z); tag.put(one,bed,.514,.305,'tag_b',.012,.020,True); tag.put(one,fr,.532,.292,'tag_f',.004,.05); [q.merge(box((.070,2.503,.6060),(.040,.016,.005),'clear',.001)) for _ in (0,)]
    patch(q,lambda x,z,o:re(x,z,o),.468,.712,.440,.470,'reflex',-.010,.006,14,5,True)
    a,zz=PIPE; yy=float(re(a,.36)[1])-.020; sq_=lambda w,h,y,:[(a+u,y+.05*0,zz+v) for u,v in rrect(w,h,.34)]
    q.merge(orient(grid(np.array([sq_(.216,.060,yy-.20),sq_(.216,.060,yy+.012),sq_(.214,.058,yy+.018),sq_(.206,.050,yy+.017),sq_(.202,.046,yy+.006),sq_(.202,.046,yy-.10)]),'chrome',closeu=True),(0,1,0),44*2+3)); q.merge(orient(grid(np.array([sq_(.203,.047,yy-.040),sq_(.10,.02,yy-.040),sq_(.002,.001,yy-.040)]),'shut',closeu=True),(0,1,0)))
    q.merge(prism([(0,.262),(.52,.262),(.60,.270),(.70,.300),(.70,.36),(0,.36)],(0,2,1),2.10,2.36,'satin',.006)); q.merge(tube(np.array([re(x,.335,-.006) for x in np.linspace(0,.40,20)]),.0060,6,'satin',sq=(1,1.4)))
    # ---- glass, wipers
    glass=Mesh(); [glass.merge(gl[k]) for k in ('screen','back','quarter')]
    for a,b_ in (((.10,-.955),(.66,-.805)),((-.50,-.900),(.05,-.955))):
        p=np.array([(lerp(a[0],b_[0],s),lerp(a[1],b_[1],s)-.012-.012*math.sin(math.pi*s),0) for s in np.linspace(0,1,9)]); p[:,2]=[max(K.top(abs(x_),y_)[2],S_.top(abs(x_),y_)[2])+.014 for x_,y_,_ in p]; wiper('wiper_1' if a[0]>0 else 'wiper_2',p+V(0,0,.004),(0,.86,.52),1.60)
    # ---- floor, wheel wells
    q.merge(box((.31,0,.205),(.62,3.7,.02),'liner',.004)); q.merge(box((.66,0,.196),(.44,1.96,.02),'liner',.004)); [well(q,y_,R,.412,.54,.905) for y_ in (YF,YR)]
    return q,one,glass
def fix(g):
    """turns a closed shape the right way out"""
    P=g.arr(); c=P.mean(0); v=0.
    for f in g.F:
        p=P[f]-c
        for k in range(1,len(p)-1): v+=np.dot(p[0],np.cross(p[k],p[k+1]))
    return g if v>0 else g.flip()
def build(part='all'):
    from scene import obj,controls
    m,parts,L=body()
    if part=='shell': O=[obj('body',m.clean(),True),obj('door_L',L['door'],loc=tuple(HINGE))]; g=Mesh(); [g.merge(x) for x in L['panes_glass'].values()]; return O+[obj('windscreen',g,True)]
    q,one,glass=trim(L); O=[obj('body',m.clean(),True)]; O+=[obj('trim',q,True),obj('extra',one),obj('windscreen',glass,True)]
    if part=='all':
        import cabin3; O+=cabin3.muscle(sys.modules[__name__],L,obj); print('HOLD',L['hold'])
    else:
        dd=Mesh(); [dd.merge(L[k]) for k in ('door','door_parts')]; dd.merge(L['panes_glass']['door']); O.append(obj('door_R',dd.mirrored(),loc=tuple(HINGE*V(-1,1,1)))); O.append(obj('door_L',dd,loc=tuple(HINGE)))
    for n,x,y,wd in (('wheel_FL',.820,YF,.128),('wheel_FR',-.820,YF,.128),('wheel_RL',.826,YR,.134),('wheel_RR',-.826,YR,.134)):
        w=paired(wd); w=w if x>0 else w.mirrored(); O.append(obj(n,w.moved(lambda A:A+V(x,y,R)),angle=35,loc=(x,y,R))); c=caliper(.186,mat='satin'); c=c if x>0 else c.mirrored(); O.append(obj('caliper_'+n[-2:],c.moved(lambda A:A+V(x,y,R)),loc=(x,y,R)))
    return O+controls()
def swing(o,s,a): o.rotation_euler.z=-s*a
import scene; scene.SIDED=tuple(scene.SIDED)+('seqa','seqb','seqc'); RED=((.62,.010,.012),0,.16,1,1,.10)
scene.MATS.update({'tglass':((.012,.014,.016),0,.04,.5,.62,0),'badge':((.78,.79,.80),1,.16,.6,1,0),'tailglow':((.52,.006,.008),0,.16,1,1,.10),'seqa':RED,'seqb':RED,'seqc':RED,'redlens2':((.26,.004,.006),0,.14,1,1,0),'reflex':((.42,.010,.010),0,.25,.6,1,0),'marker':((.55,.030,.012),0,.25,.6,1,0),'gunmetal':((.030,.030,.033),.60,.34,.5,1,0),'band':((.012,.012,.013),0,.42,.4,1,0),'barlite':((.62,.63,.64),0,.20,1,1,0),'rimlite':((.60,.42,.42),0,.18,1,1,0),'darkplate':((.022,.022,.024),.30,.26,1,1,0)}); scene.MATS['paint']=((.940,.560,.004),0,.26,1,1,0)
VIEWS={'pside':((-14*-1,0,.95),(0,.06,.66),100),'pfront':((2.35,-6.9,1.75),(.10,-.75,.62),50),'pback':((0,8.6,1.55),(0,.6,.70),76),'fcr':((2.6,-4.6,.85),(.62,-2.1,.50),80),'tailc':((1.7,4.6,1.35),(.55,2.4,.86),62),'bonnet':((1.5,-4.5,2.2),(.05,-1.6,.85),46),'wheelc':((2.9,-1.475,.45),(.8,-1.475,.36),82),'quarter':((3.6,3.4,1.5),(.7,1.7,.85),60),'emb':((2.2,-1.4,.75),(.95,-1.0,.64),90),'nosec':((0,-5.2,.80),(0,-2.4,.60),62),'tailn':((0,5.2,1.0),(0,2.5,.80),62)}
